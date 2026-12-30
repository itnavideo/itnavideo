import { NextRequest, NextResponse } from "next/server";
import { getAuthenticatedUser } from "@/lib/auth/serverAuth";
import { PLATFORM_MODE_CONFIG } from "@/lib/config/platformMode";
import { resolveServerOwnedVideo, verifyDownloadToken } from "@/lib/security/downloadToken";
import { validateSafePublicUrl } from "@/lib/security/ssrfValidator";
import { claimVideoDownload } from "@/services/supabase/downloadStore";

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

function sanitizeFileName(raw?: string | null): string {
  const cleaned = String(raw || "Itnavideo-Export.mp4")
    .replace(/[^\w.\-\s()]/g, "_")
    .trim();
  return cleaned || "Itnavideo-Export.mp4";
}

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const tokenParam = searchParams.get("token")?.trim() || "";
    const queryVideoId = searchParams.get("videoId")?.trim() || "";

    let authenticatedUserId = "";
    let resolvedVideoId = queryVideoId;
    let tokenFilename = "";

    if (tokenParam) {
      const tokenPayload = verifyDownloadToken(tokenParam);
      if (!tokenPayload) {
        return NextResponse.json(
          {
            error: "TOKEN_INVALID_OR_EXPIRED",
            message: "Download link has expired or is invalid. Please generate a new link.",
          },
          { status: 401 },
        );
      }
      if (queryVideoId && queryVideoId !== tokenPayload.vid) {
        return NextResponse.json(
          { error: "FORBIDDEN", message: "Download link does not match this video." },
          { status: 403 },
        );
      }
      authenticatedUserId = tokenPayload.uid;
      resolvedVideoId = tokenPayload.vid;
      tokenFilename = tokenPayload.fn;
    } else {
      const authUser = await getAuthenticatedUser(req);
      if (!authUser?.id) {
        return NextResponse.json(
          { error: "UNAUTHORIZED", message: "Please log in to download this video." },
          { status: 401 },
        );
      }
      authenticatedUserId = authUser.id;
    }

    if (!resolvedVideoId) {
      return NextResponse.json(
        { error: "MISSING_VIDEO_ID", message: "Video ID is required." },
        { status: 400 },
      );
    }

    // Always verify ownership & resolve file location from server records (never accept arbitrary URLs)
    const owned = await resolveServerOwnedVideo(authenticatedUserId, resolvedVideoId);
    if (owned.status === "forbidden") {
      return NextResponse.json(
        { error: "FORBIDDEN", message: "You do not have access to this video." },
        { status: 403 },
      );
    }
    if (owned.status === "not_found") {
      return NextResponse.json(
        { error: "NOT_FOUND", message: "Video not found." },
        { status: 404 },
      );
    }
    if (owned.status === "not_ready") {
      return NextResponse.json(
        { error: "NOT_READY", message: "This video file is not ready yet." },
        { status: 409 },
      );
    }

    const validation = validateSafePublicUrl(owned.outputUrl);
    if (!validation.isValid) {
      return NextResponse.json(
        { error: validation.error || "Invalid or restricted media URL" },
        { status: 403 },
      );
    }

    const filename = sanitizeFileName(
      searchParams.get("filename") || tokenFilename || `${owned.title || "Itnavideo-Export"}.mp4`,
    );

    // Count download ONLY when the file is actually downloaded
    if (PLATFORM_MODE_CONFIG.TEMPORARY_FREE_ACCESS) {
      const claimResult = await claimVideoDownload({
        userId: authenticatedUserId,
        videoId: resolvedVideoId,
        videoType: owned.videoType,
        outputUrl: owned.outputUrl,
        fileName: filename,
      });

      if (!claimResult.allowed) {
        return NextResponse.json(
          {
            error: "DAILY_LIMIT_EXCEEDED",
            message: `Daily free download limit reached (${claimResult.limit} videos/day).`,
            used: claimResult.used,
            limit: claimResult.limit,
            remaining: claimResult.remaining,
            resetsAt: claimResult.resetsAt,
            resetsInFormatted: claimResult.resetsInFormatted,
          },
          { status: 429 },
        );
      }
    }

    const response = await fetch(owned.outputUrl);
    if (!response.ok || !response.body) {
      return NextResponse.json(
        { error: "UPSTREAM_FETCH_FAILED", message: "Failed to fetch video file from storage." },
        { status: 502 },
      );
    }

    const headers = new Headers();
    const contentType = response.headers.get("content-type") || "video/mp4";
    headers.set("Content-Type", contentType);
    headers.set("Content-Disposition", `attachment; filename="${filename}"`);
    headers.set("Cache-Control", "private, no-store");
    const contentLength = response.headers.get("content-length");
    if (contentLength) {
      headers.set("Content-Length", contentLength);
    }

    return new NextResponse(response.body, {
      status: 200,
      headers,
    });
  } catch (err: any) {
    console.error("Download proxy error:", err);
    return NextResponse.json(
      { error: "DOWNLOAD_FAILED", message: err?.message || "Failed to download video." },
      { status: 500 },
    );
  }
}
