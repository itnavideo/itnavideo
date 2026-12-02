"use client";

import React from "react";
import StudioDropzone from "@/components/dashboard/shared/StudioDropzone";
import { STUDIO_CARD_CLASS, STUDIO_SECTION_TITLE, STUDIO_SECTION_SUBTITLE } from "@/components/dashboard/shared/studioDesignSystem";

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
  subtitle = "MP3, WAV, M4A or AAC • Clear speech produces the best results",
  maxSizeMB = 200,
  maxDurationSeconds,
  className = "",
}: AudioFileUploadProps) {
  const handleSelect = async (file: File | null) => {
    if (!file) {
      onSelectFile(null, undefined);
      return;
    }
    const duration = await probeAudioDuration(file);
    onSelectFile(file, duration);
  };

  return (
    <div className={`${STUDIO_CARD_CLASS} ${className}`}>
      <div className="mb-3">
        <h3 className={STUDIO_SECTION_TITLE}>{title}</h3>
        <p className={STUDIO_SECTION_SUBTITLE}>
          {subtitle}
          {maxDurationSeconds ? ` • First ${Math.round(maxDurationSeconds)}s processed` : ""}
        </p>
      </div>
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

