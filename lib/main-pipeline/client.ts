import { supabase } from "@/lib/supabase/client";
import { uploadFileViaPresign } from "@/lib/media/presignedUpload";
import type {
  MainPipelineEntitlement,
  MainPipelineMediaMetadata,
  MainPipelineTranscriptResult,
  MainPipelineUploadResult,
  MainPipelineVideoMode,
} from "./types";

/**
 * Probes local audio or video file duration (and dimensions for video) in the browser.
 * Shared across studios to replace duplicated <video>/<audio> metadata probe blocks.
 */
export async function probeMediaMetadata(file: File): Promise<MainPipelineMediaMetadata> {
  if (typeof window === "undefined") {
    return { durationSeconds: 0 };
  }
  return new Promise((resolve) => {
    const objectUrl = URL.createObjectURL(file);
    const isAudio = file.type.startsWith("audio/");
    const el = document.createElement(isAudio ? "audio" : "video");
    el.preload = "metadata";
    el.onloadedmetadata = () => {
      const durationSeconds = Number.isFinite(el.duration) ? Math.round(el.duration) : 0;
      const width = !isAudio && "videoWidth" in el ? el.videoWidth || undefined : undefined;
      const height = !isAudio && "videoHeight" in el ? el.videoHeight || undefined : undefined;
      URL.revokeObjectURL(objectUrl);
      resolve({ durationSeconds, width, height });
    };
    el.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      resolve({ durationSeconds: 0 });
    };
    el.src = objectUrl;
  });
}

/**
 * Computes a deterministic SHA-256 fingerprint of an audio/video file in the browser
 * so re-uploading the same audio can reuse its recent backend transcription.
 */
export async function computeAudioFingerprint(file: File, spokenLanguage?: string): Promise<string> {
  const langSuffix = spokenLanguage && spokenLanguage !== "auto" ? `|lang:${spokenLanguage.trim().toLowerCase()}` : "";
  try {
    if (typeof window !== "undefined" && window.crypto?.subtle) {
      const buffer = await file.arrayBuffer();
      const digest = await window.crypto.subtle.digest("SHA-256", buffer);
      const hex = Array.from(new Uint8Array(digest))
        .map((b) => b.toString(16).padStart(2, "0"))
        .join("");
      return `${hex}${langSuffix}`;
    }
  } catch {
    // Fallback below if Web Crypto is unavailable
  }
  return `${file.name}:${file.size}:${file.lastModified}${langSuffix}`;
}

/**
 * Fetches and normalizes user billing entitlement & remaining credits from `/api/billing/entitlement`.
 * Shared across all studios connected to Main Pipeline.
 */
export async function fetchMainPipelineEntitlement(params: {
  userId?: string;
  email?: string;
}): Promise<MainPipelineEntitlement | null> {
  const query = new URLSearchParams();
  if (params.userId) query.set("userId", params.userId);
  if (params.email) query.set("email", params.email);

  const qs = query.toString();
  const res = await fetch(qs ? `/api/billing/entitlement?${qs}` : "/api/billing/entitlement");
  if (!res.ok) return null;

  const payload = await res.json().catch(() => null);
  if (!payload) return null;

  const ent = payload.entitlement || payload;
  const limit = Math.max(0, Math.round(Number(payload.usage?.limit ?? ent.monthlyVideoLimit ?? 0)));
  const used = Math.max(0, Math.round(Number(payload.usage?.used ?? 0)));
  const remaining = Math.max(0, Math.round(Number(payload.usage?.remaining ?? Math.max(0, limit - used))));

  return {
    active: Boolean(payload.active ?? ent.active),
    planId: String(ent.planId || payload.plan || "free"),
    planName: String(ent.planName || "Free"),
    monthlyVideoLimit: limit,
    expiresAt: ent.expiresAt,
    status: ent.status || (payload.active ? "active" : undefined),
    email: ent.email ?? params.email ?? null,
    userId: ent.userId ?? params.userId ?? null,
    usage: {
      used,
      limit,
      remaining,
    },
  };
}

/**
 * Unified presigned S3 upload helper for Main Pipeline.
 * Phase 2 pre-upload auth/credit gate will hook in here before presign is requested.
 */
export async function uploadViaMainPipeline(params: {
  file: File;
  mode: MainPipelineVideoMode | string;
  userId?: string;
  userEmail?: string;
  onProgress?: (percent: number) => void;
}): Promise<MainPipelineUploadResult> {
  const uploaded = await uploadFileViaPresign(
    params.file,
    params.mode,
    params.userId || "guest_user",
    params.userEmail,
    params.onProgress
  );
  const key = String(uploaded?.key || uploaded?.url || uploaded || "");
  return {
    key,
    url: String(uploaded?.url || key),
  };
}

/**
 * Unified transcription client for Main Pipeline (`/api/videos/transcribe`).
 * Supports either an already-uploaded `mediaKey` or a direct `File` upload.
 * Phase 2 backend transcription reuse will return `reusedFromCache: true` seamlessly here.
 */
export async function transcribeViaMainPipeline(
  params:
    | {
        mediaKey: string;
        fileName?: string;
        spokenLanguage?: string;
        maxSeconds?: number;
        mode?: string;
        userId?: string;
        userEmail?: string;
        audioFingerprint?: string;
        signal?: AbortSignal;
      }
    | {
        file: File;
        fileName?: string;
        spokenLanguage?: string;
        maxSeconds?: number;
        mode?: string;
        userId?: string;
        userEmail?: string;
        audioFingerprint?: string;
        signal?: AbortSignal;
      }
): Promise<MainPipelineTranscriptResult> {
  const headers: Record<string, string> = {};
  try {
    const { data } = await supabase.auth.getSession();
    const token = data?.session?.access_token;
    if (token) {
      headers.Authorization = `Bearer ${token}`;
    }
  } catch {
    // Non-fatal if session lookup fails
  }

  let res: Response;

  if ("file" in params) {
    const fingerprint =
      params.audioFingerprint || (await computeAudioFingerprint(params.file, params.spokenLanguage));
    const formData = new FormData();
    formData.append("file", params.file);
    formData.append("fileName", params.fileName || params.file.name);
    if (params.spokenLanguage) formData.append("spokenLanguage", params.spokenLanguage);
    if (typeof params.maxSeconds === "number" && params.maxSeconds > 0) {
      formData.append("maxSeconds", String(params.maxSeconds));
    }
    if (params.mode) formData.append("mode", params.mode);
    if (params.userId) formData.append("userId", params.userId);
    if (params.userEmail) formData.append("userEmail", params.userEmail);
    if (fingerprint) formData.append("audioFingerprint", fingerprint);

    res = await fetch("/api/videos/transcribe", {
      method: "POST",
      headers,
      body: formData,
      signal: params.signal,
    });
  } else {
    res = await fetch("/api/videos/transcribe", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...headers,
      },
      signal: params.signal,
      body: JSON.stringify({
        mediaKey: params.mediaKey,
        fileName: params.fileName,
        spokenLanguage: params.spokenLanguage,
        maxSeconds: params.maxSeconds,
        mode: params.mode,
        userId: params.userId,
        userEmail: params.userEmail,
        audioFingerprint: params.audioFingerprint,
      }),
    });
  }

  const data = await res.json().catch(() => ({}));
  if (!res.ok || data?.ok === false) {
    throw new Error(data?.error || `Transcription failed (${res.status})`);
  }

  return {
    ok: true,
    transcript: String(data.transcript || ""),
    words: Array.isArray(data.words) ? data.words : [],
    segments: Array.isArray(data.segments) ? data.segments : [],
    warning: data.warning,
    reusedFromCache: Boolean(data.reusedFromCache),
  };
}

/**
 * Unified render job submission for Main Pipeline (`/api/videos/jobs` by default).
 */
export async function submitMainPipelineRenderJob<TResponse = Record<string, unknown>>(
  payload: Record<string, unknown>,
  endpoint = "/api/videos/jobs"
): Promise<TResponse> {
  const res = await fetch(endpoint, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok || data?.ok === false) {
    throw new Error(data?.error || `Failed to start render job (${res.status})`);
  }
  return data as TResponse;
}

/**
 * Unified render job status polling request for Main Pipeline.
 */
export async function fetchMainPipelineJobStatus<TResponse = Record<string, unknown>>(params: {
  jobId?: string;
  renderId?: string;
  bucketName?: string;
  userId?: string;
  title?: string;
  mode?: string;
  endpoint?: string;
}): Promise<TResponse> {
  const query = new URLSearchParams();
  if (params.jobId) query.set("jobId", params.jobId);
  if (params.renderId) query.set("renderId", params.renderId);
  if (params.bucketName) query.set("bucketName", params.bucketName);
  if (params.userId) query.set("userId", params.userId);
  if (params.title) query.set("title", params.title);
  if (params.mode) query.set("mode", params.mode);

  const endpoint = params.endpoint || "/api/videos/jobs/status";
  const res = await fetch(`${endpoint}?${query.toString()}`, { cache: "no-store" });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data?.error || `Status check failed (${res.status})`);
  }
  return data as TResponse;
}

/**
 * Unified render job cancellation helper for Main Pipeline.
 */
export async function cancelMainPipelineRenderJob(params: {
  jobId?: string;
  renderId?: string;
  bucketName?: string;
  userId?: string;
  endpoint?: string;
}): Promise<void> {
  const endpoint = params.endpoint || "/api/videos/jobs/cancel";
  const res = await fetch(endpoint, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      jobId: params.jobId,
      renderId: params.renderId,
      bucketName: params.bucketName,
      userId: params.userId,
    }),
  });
  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    throw new Error(data?.error || `Failed to cancel render (${res.status})`);
  }
}

