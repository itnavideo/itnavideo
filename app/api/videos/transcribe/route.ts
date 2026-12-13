import { NextResponse } from "next/server";
import { createReadUrl } from "@/lib/aws/mediaStorage";
import { createSupabaseServerClient, isSupabaseServerConfigured } from "@/lib/supabase/server";
import { getRenderAccessForUser } from "@/services/billing/renderAccess";
import { transcribeMediaUrlWithGroq, transcribeMediaBlobWithGroq } from "@/services/ai/groqTranscription";
import { transcribeMediaWithGeminiFallback, transcribeBlobWithGeminiFallback } from "@/services/ai/geminiTranscription";
import {
  computeAudioBufferFingerprint,
  getCachedTranscription,
  setCachedTranscription,
} from "@/services/ai/transcriptionCache";
import { checkRateLimit, getClientIp } from "@/services/rateLimit/inMemoryRateLimiter";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

async function resolveAuthenticatedCaller(
  request: Request,
  fallbackUserId?: string,
  fallbackEmail?: string
): Promise<{ userId: string; userEmail?: string }> {
  try {
    const token = request.headers.get("authorization")?.replace(/^Bearer\s+/i, "").trim();
    if (token && isSupabaseServerConfigured()) {
      const supabase = createSupabaseServerClient();
      const { data } = await supabase.auth.getUser(token);
      if (data?.user?.id) {
        return {
          userId: data.user.id,
          userEmail: data.user.email ?? fallbackEmail,
        };
      }
    }
  } catch {
    // Fallback to explicit userId if provided
  }
  const cleanFallback = String(fallbackUserId || "").trim();
  if (cleanFallback && cleanFallback !== "guest_user" && !cleanFallback.startsWith("guest_")) {
    return { userId: cleanFallback, userEmail: fallbackEmail };
  }
  return { userId: "", userEmail: fallbackEmail };
}

function isFreeCaptionMode(mode?: string): boolean {
  const clean = String(mode || "").trim();
  return clean === "autoCaption" || clean === "youtubeSubtitleGenerator";
}

export async function POST(request: Request) {
  try {
    const ip = getClientIp(request.headers);
    const limit = checkRateLimit({ key: `transcribe:${ip}`, limit: 20, windowMs: 60_000 });
    if (!limit.allowed) {
      return NextResponse.json(
        { ok: false, error: "Too many transcription requests. Please wait a moment." },
        { status: 429 }
      );
    }

    const contentTypeHeader = request.headers.get("content-type") || "";

    if (contentTypeHeader.includes("multipart/form-data")) {
      const formData = await request.formData();
      const file = formData.get("file") as File | null;
      const fileName = String(formData.get("fileName") || file?.name || "uploaded_media.mp4");
      const spokenLanguageRaw = String(formData.get("spokenLanguage") || "auto").trim().toLowerCase();
      const spokenLanguage = spokenLanguageRaw === "auto" ? undefined : spokenLanguageRaw;
      const maxSecondsRaw = Number(formData.get("maxSeconds"));
      const maxSeconds = Number.isFinite(maxSecondsRaw) && maxSecondsRaw > 0 ? maxSecondsRaw : undefined;
      const mode = String(formData.get("mode") || "").trim();
      const clientFingerprint = String(formData.get("audioFingerprint") || "").trim();

      const caller = await resolveAuthenticatedCaller(
        request,
        String(formData.get("userId") || ""),
        String(formData.get("userEmail") || "") || undefined
      );

      if (!caller.userId) {
        return NextResponse.json(
          { ok: false, error: "Please sign in or create an account before transcribing audio." },
          { status: 401 }
        );
      }

      const access = await getRenderAccessForUser(caller.userId, {
        mode: isFreeCaptionMode(mode) ? "autoCaption" : undefined,
        userEmail: caller.userEmail,
      });
      if (!access.allowed) {
        return NextResponse.json(
          { ok: false, error: access.reason || "Available credits or an active plan are required before transcribing audio." },
          { status: 402 }
        );
      }

      if (!file || file.size === 0) {
        return NextResponse.json(
          { ok: false, error: "Missing audio or video file in request." },
          { status: 400 }
        );
      }

      const fileBuffer = Buffer.from(await file.arrayBuffer());
      const fingerprint =
        clientFingerprint || computeAudioBufferFingerprint(fileBuffer, spokenLanguage);

      const cached = await getCachedTranscription({
        userId: caller.userId,
        fingerprint,
      });
      if (cached) {
        return NextResponse.json({
          ok: true,
          transcript: cached.transcript,
          words: cached.words,
          segments: cached.segments,
          warning: cached.warning,
          reusedFromCache: true,
        });
      }

      console.log(`[Transcribe API] In-memory Groq transcription for direct file upload: ${fileName} (${(file.size / 1024 / 1024).toFixed(2)} MB)`);

      let result;
      try {
        result = await transcribeMediaBlobWithGroq({
          blob: file,
          fileName,
          contentType: file.type || undefined,
          language: spokenLanguage,
          maxSeconds,
        });
      } catch (groqErr: any) {
        console.warn("[Transcribe API] Direct Groq transcription failed, trying Gemini fallback:", groqErr?.message);
        result = await transcribeBlobWithGeminiFallback({
          blob: file,
          fileName,
          contentType: file.type || undefined,
        });
      }

      if (!result) {
        throw new Error("Both Groq Whisper and Gemini transcription failed.");
      }

      await setCachedTranscription({
        userId: caller.userId,
        fingerprint,
        transcript: result.transcript || "",
        words: result.words || [],
        segments: result.segments || [],
        warning: result.warning,
      });

      return NextResponse.json({
        ok: true,
        transcript: result.transcript || "",
        words: result.words || [],
        segments: result.segments || [],
        warning: result.warning,
        reusedFromCache: false,
      });
    }

    // JSON body with mediaKey
    const body = await request.json().catch(() => ({}));
    const mediaKey = String(body.mediaKey || "").trim();
    const spokenLanguageRaw = String(body.spokenLanguage || "auto").trim().toLowerCase();
    const spokenLanguage = spokenLanguageRaw === "auto" ? undefined : spokenLanguageRaw;
    const fileName = String(body.fileName || "uploaded_media.mp4").trim();
    const mode = String(body.mode || "").trim();
    const clientFingerprint = String(body.audioFingerprint || "").trim();

    const caller = await resolveAuthenticatedCaller(
      request,
      typeof body.userId === "string" ? body.userId : undefined,
      typeof body.userEmail === "string" ? body.userEmail : undefined
    );

    if (!caller.userId) {
      return NextResponse.json(
        { ok: false, error: "Please sign in or create an account before transcribing audio." },
        { status: 401 }
      );
    }

    const access = await getRenderAccessForUser(caller.userId, {
      mode: isFreeCaptionMode(mode) ? "autoCaption" : undefined,
      userEmail: caller.userEmail,
    });
    if (!access.allowed) {
      return NextResponse.json(
        { ok: false, error: access.reason || "Available credits or an active plan are required before transcribing audio." },
        { status: 402 }
      );
    }

    if (!mediaKey) {
      return NextResponse.json(
        { ok: false, error: "Missing mediaKey or file for transcription." },
        { status: 400 }
      );
    }

    const fingerprint =
      clientFingerprint ||
      `${mediaKey}${spokenLanguage ? `|lang:${spokenLanguage}` : ""}`;

    const cached = await getCachedTranscription({
      userId: caller.userId,
      fingerprint,
    });
    if (cached) {
      return NextResponse.json({
        ok: true,
        transcript: cached.transcript,
        words: cached.words,
        segments: cached.segments,
        warning: cached.warning,
        reusedFromCache: true,
      });
    }

    const mediaUrl = await createReadUrl(mediaKey);
    const maxSecondsRaw = Number(body.maxSeconds);
    const maxSeconds = Number.isFinite(maxSecondsRaw) && maxSecondsRaw > 0 ? maxSecondsRaw : undefined;
    let result;
    try {
      result = await transcribeMediaUrlWithGroq({
        mediaUrl,
        fileName,
        language: spokenLanguage,
        maxSeconds,
      });
    } catch (groqError: any) {
      console.warn("[Transcribe API] Groq Whisper URL transcription failed, trying Gemini fallback:", groqError?.message);
      result = await transcribeMediaWithGeminiFallback({
        mediaUrl,
        fileName,
      });
    }

    if (!result) {
      throw new Error("Both Groq Whisper and Gemini transcription failed.");
    }

    await setCachedTranscription({
      userId: caller.userId,
      fingerprint,
      transcript: result.transcript || "",
      words: result.words || [],
      segments: result.segments || [],
      warning: result.warning,
    });

    return NextResponse.json({
      ok: true,
      transcript: result.transcript || "",
      words: result.words || [],
      segments: result.segments || [],
      warning: result.warning,
      reusedFromCache: false,
    });
  } catch (error: any) {
    console.error("[Transcribe API Error]:", error);
    return NextResponse.json(
      { ok: false, error: error?.message || "Failed to transcribe media." },
      { status: 500 }
    );
  }
}
