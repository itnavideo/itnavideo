"use client";

import React, { useState } from "react";
import StudioDropzone from "@/components/dashboard/shared/StudioDropzone";
import { STUDIO_CARD_CLASS, STUDIO_SECTION_TITLE, STUDIO_SECTION_SUBTITLE } from "@/components/dashboard/shared/studioDesignSystem";
import { MAX_LONG_UPLOAD_SECONDS } from "@/lib/media/durationPolicy";

export interface AudioFileUploadProps {
  selectedFile: File | null;
  onSelectFile: (file: File | null, durationSeconds?: number) => void;
  title?: string;
  subtitle?: string;
  maxSizeMB?: number;
  maxDurationSeconds?: number;
  className?: string;
}

function probeAudioDuration(file: File): Promise<number | undefined> {
  return new Promise((resolve) => {
    try {
      const url = URL.createObjectURL(file);
      const audio = document.createElement("audio");
      audio.preload = "metadata";
      audio.onloadedmetadata = () => {
        const dur = Number.isFinite(audio.duration) ? audio.duration : undefined;
        URL.revokeObjectURL(url);
        resolve(dur);
      };
      audio.onerror = () => {
        URL.revokeObjectURL(url);
        resolve(undefined);
      };
      audio.src = url;
    } catch {
      resolve(undefined);
    }
  });
}

/**
 * Reusable audio file upload card for any Itnavideo studio.
 * Probes audio duration automatically and enforces unified studio styling.
 */
export function AudioFileUpload({
  selectedFile,
  onSelectFile,
  title = "Upload Voiceover Audio",
  subtitle = "MP3, WAV, M4A or AAC • Uploads up to 50 min supported (select any 90s / 5m section)",
  maxSizeMB = 300,
  maxDurationSeconds,
  className = "",
}: AudioFileUploadProps) {
  const [durationError, setDurationError] = useState<string | null>(null);

  const handleSelect = async (file: File | null) => {
    setDurationError(null);
    if (!file) {
      onSelectFile(null, undefined);
      return;
    }
    const duration = await probeAudioDuration(file);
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
        accept="audio/*,.mp3,.wav,.m4a,.aac,.ogg,.flac"
        mediaType="audio"
        selectedFile={selectedFile}
        onSelectFile={handleSelect}
        maxSizeMB={maxSizeMB}
        label="Drop your voiceover audio here"
        helperText={`MP3, WAV, M4A, AAC • Max ${maxSizeMB}MB`}
      />
    </div>
  );
}

export default AudioFileUpload;

