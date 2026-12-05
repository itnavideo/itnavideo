"use client";

import React, { useState } from "react";
import StudioDropzone from "@/components/dashboard/shared/StudioDropzone";
import { STUDIO_CARD_CLASS, STUDIO_SECTION_TITLE, STUDIO_SECTION_SUBTITLE } from "@/components/dashboard/shared/studioDesignSystem";
import { MAX_LONG_UPLOAD_SECONDS } from "@/lib/media/durationPolicy";

export interface VideoFileUploadProps {
  selectedFile: File | null;
  onSelectFile: (file: File | null, durationSeconds?: number) => void;
  title?: string;
  subtitle?: string;
  maxSizeMB?: number;
  maxDurationSeconds?: number;
  className?: string;
}

function probeVideoDuration(file: File): Promise<number | undefined> {
  return new Promise((resolve) => {
    try {
      const url = URL.createObjectURL(file);
      const video = document.createElement("video");
      video.preload = "metadata";
      video.onloadedmetadata = () => {
        const dur = Number.isFinite(video.duration) ? video.duration : undefined;
        URL.revokeObjectURL(url);
        resolve(dur);
      };
      video.onerror = () => {
        URL.revokeObjectURL(url);
        resolve(undefined);
      };
      video.src = url;
    } catch {
      resolve(undefined);
    }
  });
}

/**
 * Reusable video file upload card for any Itnavideo studio.
 * Probes video duration automatically and enforces unified studio styling.
 */
export function VideoFileUpload({
  selectedFile,
  onSelectFile,
  title = "Upload Video File",
  subtitle = "MP4, MOV or WebM • Uploads up to 50 min supported (select any 90s / 5m section)",
  maxSizeMB = 1500,
  maxDurationSeconds,
  className = "",
}: VideoFileUploadProps) {
  const [durationError, setDurationError] = useState<string | null>(null);

  const handleSelect = async (file: File | null) => {
    setDurationError(null);
    if (!file) {
      onSelectFile(null, undefined);
      return;
    }
    const duration = await probeVideoDuration(file);
    if (duration && duration > MAX_LONG_UPLOAD_SECONDS) {
      setDurationError("Maximum upload duration is 50 minutes. Please upload a file under 50 minutes.");
      onSelectFile(null, undefined);
      return;
    }
    onSelectFile(file, duration);
  };

  return (
    <div className={`${STUDIO_CARD_CLASS} ${className}`}>
      <div className="mb-3">
        <h3 className={STUDIO_SECTION_TITLE}>{title}</h3>
        <p className={STUDIO_SECTION_SUBTITLE}>
          {subtitle}
          {maxDurationSeconds ? ` • Clip window ${Math.round(maxDurationSeconds)}s` : ""}
        </p>
      </div>
      {durationError && (
        <p className="mb-2 text-xs font-semibold text-red-600">{durationError}</p>
      )}
      <StudioDropzone
        accept="video/*,.mp4,.mov,.webm,.m4v"
        mediaType="video"
        selectedFile={selectedFile}
        onSelectFile={handleSelect}
        maxSizeMB={maxSizeMB}
        label="Drop your video file here"
        helperText={`MP4, MOV, WebM • Max ${maxSizeMB}MB`}
      />
    </div>
  );
}

export default VideoFileUpload;

