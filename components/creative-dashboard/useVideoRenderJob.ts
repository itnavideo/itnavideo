"use client";

import { useCallback, useEffect, useRef, useState } from "react";

export type RenderJobStatus = "idle" | "uploading" | "queued" | "rendering" | "completed" | "failed";

export interface UseVideoRenderJobOptions {
  pollIntervalMs?: number;
}

export interface StartRenderResult {
  jobId: string;
}

/**
 * Central React hook for managing S3 presigned media uploads, render job creation,
 * and status polling across all Itnavideo studios.
 */
export function useVideoRenderJob(options: UseVideoRenderJobOptions = {}) {
  const { pollIntervalMs = 2500 } = options;

  const [status, setStatus] = useState<RenderJobStatus>("idle");
  const [progress, setProgress] = useState<number>(0);
  const [statusMessage, setStatusMessage] = useState<string>("");
  const [jobId, setJobId] = useState<string | null>(null);
  const [outputUrl, setOutputUrl] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [elapsedSeconds, setElapsedSeconds] = useState<number>(0);

  const pollTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const elapsedTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const isMountedRef = useRef<boolean>(true);

  const clearTimers = useCallback(() => {
    if (pollTimerRef.current) {
      clearTimeout(pollTimerRef.current);
      pollTimerRef.current = null;
    }
    if (elapsedTimerRef.current) {
      clearInterval(elapsedTimerRef.current);
      elapsedTimerRef.current = null;
    }
  }, []);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
      clearTimers();
    };
  }, [clearTimers]);

  const uploadMediaToS3 = useCallback(async (file: File, folder = "uploads/raw"): Promise<string> => {
    setStatus("uploading");
    setProgress(5);
    setStatusMessage(`Uploading ${file.name}…`);
    setError(null);

    const presignRes = await fetch("/api/media/presign", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        fileName: file.name,
        contentType: file.type || "application/octet-stream",
        fileSize: file.size,
        folder,
      }),
    });

    if (!presignRes.ok) {
      const errData = await presignRes.json().catch(() => ({}));
      throw new Error(errData?.error || `Failed to get upload URL (${presignRes.status})`);
    }

    const { uploadUrl, readUrl, publicUrl, key } = await presignRes.json();
    const putRes = await fetch(uploadUrl, {
      method: "PUT",
      headers: { "Content-Type": file.type || "application/octet-stream" },
      body: file,
    });

    if (!putRes.ok) {
      throw new Error(`Upload to storage failed (${putRes.status})`);
    }

    return readUrl || publicUrl || key;
  }, []);

  const pollJobStatus = useCallback(
    async (targetJobId: string) => {
      if (!isMountedRef.current) return;
      try {
        const res = await fetch(`/api/videos/jobs/status?jobId=${encodeURIComponent(targetJobId)}`);
        if (!res.ok) {
          throw new Error(`Status check failed (${res.status})`);
        }
        const data = await res.json();
        if (!isMountedRef.current) return;

        const jobState = String(data.status || "").toLowerCase();
        if (typeof data.progress === "number") {
          setProgress(Math.round(data.progress));
        }

        if (jobState === "completed" || jobState === "done") {
          clearTimers();
          setStatus("completed");
          setProgress(100);
          setOutputUrl(data.outputUrl || data.videoUrl || data.downloadUrl || null);
          setStatusMessage("Render complete!");
          return;
        }

        if (jobState === "failed" || jobState === "error") {
          clearTimers();
          setStatus("failed");
          setError(data.error || "Video render failed.");
          return;
        }

        setStatus(jobState === "queued" ? "queued" : "rendering");
        if (data.message) setStatusMessage(data.message);
        pollTimerRef.current = setTimeout(() => pollJobStatus(targetJobId), pollIntervalMs);
      } catch (err: any) {
        clearTimers();
        if (!isMountedRef.current) return;
        setStatus("failed");
        setError(err?.message || "Failed to poll render status.");
      }
    },
    [clearTimers, pollIntervalMs]
  );

  const startRender = useCallback(
    async (payload: Record<string, unknown>): Promise<StartRenderResult | null> => {
      clearTimers();
      setError(null);
      setOutputUrl(null);
      setElapsedSeconds(0);
      setStatus("queued");
      setProgress(10);
      setStatusMessage("Starting cloud render…");

      elapsedTimerRef.current = setInterval(() => {
        setElapsedSeconds((s) => s + 1);
      }, 1000);

      try {
        const res = await fetch("/api/videos/jobs", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
          throw new Error(data?.error || `Render request failed (${res.status})`);
        }

        const newJobId = data.jobId || data.id;
        if (!newJobId) {
          throw new Error("Server did not return a jobId.");
        }
        setJobId(newJobId);
        pollTimerRef.current = setTimeout(() => pollJobStatus(newJobId), pollIntervalMs);
        return { jobId: newJobId };
      } catch (err: any) {
        clearTimers();
        setStatus("failed");
        setError(err?.message || "Failed to start render.");
        return null;
      }
    },
    [clearTimers, pollIntervalMs, pollJobStatus]
  );

  const reset = useCallback(() => {
    clearTimers();
    setStatus("idle");
    setProgress(0);
    setStatusMessage("");
    setJobId(null);
    setOutputUrl(null);
    setError(null);
    setElapsedSeconds(0);
  }, [clearTimers]);

  return {
    status,
    progress,
    statusMessage,
    jobId,
    outputUrl,
    error,
    elapsedSeconds,
    isWorking: status === "uploading" || status === "queued" || status === "rendering",
    uploadMediaToS3,
    startRender,
    reset,
  };
}

