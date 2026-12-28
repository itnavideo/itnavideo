import { supabase } from "@/lib/supabase/client";

/**
 * Centralized Presigned Direct S3 Media Uploader
 * Ensures exact Content-Type header matching between presign request and S3 PUT call.
 * Prevents "Failed to Upload" errors across Windows, Mac, and Mobile browsers.
 */

export function resolveSafeContentType(file: File): string {
  if (file.type && file.type.trim().length > 0) {
    return file.type.trim();
  }
  const ext = file.name.split('.').pop()?.toLowerCase();
  switch (ext) {
    case 'mp3': return 'audio/mpeg';
    case 'm4a': return 'audio/mp4';
    case 'wav': return 'audio/wav';
    case 'aac': return 'audio/aac';
    case 'ogg': return 'audio/ogg';
    case 'flac': return 'audio/flac';
    case 'mp4': return 'video/mp4';
    case 'mov': return 'video/quicktime';
    case 'webm': return 'video/webm';
    case 'mkv': return 'video/x-matroska';
    case 'png': return 'image/png';
    case 'jpg':
    case 'jpeg': return 'image/jpeg';
    case 'webp': return 'image/webp';
    case 'gif': return 'image/gif';
    default: return 'application/octet-stream';
  }
}

export async function uploadFileViaPresign(
  file: File,
  workflowMode: string | { prefix?: string } = "general",
  userId: string = "guest_user",
  userEmail?: string,
  onProgress?: (percent: number) => void
): Promise<string & { url: string; key: string }> {
  const contentType = resolveSafeContentType(file);

  const cleanMode = typeof workflowMode === 'object' && workflowMode !== null
    ? (workflowMode.prefix || 'general')
    : String(workflowMode || 'general');

  const headers: Record<string, string> = { "Content-Type": "application/json" };
  try {
    const { data } = await supabase.auth.getSession();
    const token = data?.session?.access_token;
    if (token) {
      headers.Authorization = `Bearer ${token}`;
    }
  } catch {
    // Non-fatal if session unavailable
  }

  const presignRes = await fetch("/api/media/presign", {
    method: "POST",
    headers,
    body: JSON.stringify({
      fileName: file.name,
      contentType,
      mode: cleanMode,
      userId: userId || "guest_user",
      userEmail: userEmail || undefined,
      fileSize: file.size,
    }),
  });

  const presign = await presignRes.json().catch(() => ({}));
  if (!presignRes.ok || !presign.ok || !presign.uploadUrl || !presign.key) {
    throw new Error(presign.error || `Could not prepare cloud upload for ${file.name}`);
  }

  let finalKey = String(presign.key);

  const fallbackProxyUpload = async (): Promise<string> => {
    const fd = new FormData();
    fd.append("file", file);
    fd.append("contentType", contentType);
    fd.append("userId", userId || "guest_user");
    const proxyHeaders: Record<string, string> = {};
    if (headers.Authorization) {
      proxyHeaders.Authorization = headers.Authorization;
    }
    const proxyRes = await fetch("/api/media/upload", {
      method: "POST",
      headers: proxyHeaders,
      body: fd,
    });
    const proxyJson = await proxyRes.json().catch(() => ({}));
    if (!proxyRes.ok || !proxyJson.ok || !proxyJson.key) {
      throw new Error(proxyJson.error || `Fallback upload failed (${proxyRes.status}).`);
    }
    onProgress?.(100);
    return String(proxyJson.key);
  };

  // Direct PUT upload to S3/R2 presigned URL with automatic same-origin fallback on CORS/network failure
  if (onProgress) {
    try {
      await new Promise<void>((resolve, reject) => {
        const xhr = new XMLHttpRequest();
        xhr.open("PUT", presign.uploadUrl, true);
        xhr.setRequestHeader("Content-Type", contentType);
        if (xhr.upload) {
          xhr.upload.onprogress = (e) => {
            if (e.lengthComputable) {
              onProgress(Math.min(100, Math.round((e.loaded / e.total) * 100)));
            }
          };
        }
        xhr.onload = () => {
          if (xhr.status >= 200 && xhr.status < 300) {
            resolve();
          } else {
            reject(new Error(`Direct cloud upload failed (${xhr.status}). Please check network connectivity.`));
          }
        };
        xhr.onerror = () => reject(new Error(`Network error during upload of ${file.name}`));
        xhr.ontimeout = () => reject(new Error(`Upload timed out for ${file.name}`));
        xhr.send(file);
      });
    } catch {
      finalKey = await fallbackProxyUpload();
    }
  } else {
    try {
      const uploadRes = await fetch(presign.uploadUrl, {
        method: "PUT",
        headers: {
          "Content-Type": contentType,
        },
        body: file,
      });

      if (!uploadRes.ok) {
        throw new Error(`Direct cloud upload failed (${uploadRes.status}). Please check network connectivity.`);
      }
    } catch {
      finalKey = await fallbackProxyUpload();
    }
  }

  const key = finalKey;
  // Return a string primitive wrapper that also allows .url and .key access
  const result = Object.assign(new String(key), {
    url: key,
    key: key,
  });

  return result as any;
}
