"use client";

import React, { useState } from "react";
import { YouTubeLinkInput } from "./YouTubeLinkInput";
import { getMaxWindowSecondsForAspectRatio } from "@/lib/media/durationPolicy";

export type SocialLinkExtractedMedia = {
  mediaKey: string;
  title: string;
  durationSeconds: number;
  startSeconds: number;
  endSeconds: number;
  platform: string;
  sourceUrl: string;
};

export interface SocialLinkImportCardProps {
  userId?: string;
  aspectRatio?: "9:16" | "16:9";
  onExtracted: (result: SocialLinkExtractedMedia) => void;
  className?: string;
}

/**
 * Self-contained social video link importer (YouTube, Instagram, TikTok, Facebook).
 * Calls `/api/media/youtube-audio`, extracts the selected 90s (9:16) or 5m (16:9)
 * audio window to S3, and returns `mediaKey` ready for any studio render job.
 */
export function SocialLinkImportCard({
  userId = "guest_user",
  aspectRatio = "9:16",
  onExtracted,
  className = "",
}: SocialLinkImportCardProps) {
  const [url, setUrl] = useState("");
  const [isImporting, setIsImporting] = useState(false);
  const [importedTitle, setImportedTitle] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const maxWindow = getMaxWindowSecondsForAspectRatio(aspectRatio);

  const handleImport = async () => {
    const cleanUrl = url.trim();
    if (!cleanUrl || isImporting) return;

    setIsImporting(true);
    setError(null);

    try {
      const res = await fetch("/api/media/youtube-audio", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          videoUrl: cleanUrl,
          userId,
          startSeconds: 0,
          endSeconds: maxWindow,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.ok || !data.mediaKey) {
        throw new Error(data.error || "Could not extract audio from this link.");
      }

      const title = String(data.title || "Imported Social Media");
      setImportedTitle(title);
      onExtracted({
        mediaKey: String(data.mediaKey),
        title,
        durationSeconds: Number(data.durationSeconds || maxWindow),
        startSeconds: 0,
        endSeconds: Number(data.durationSeconds || maxWindow),
        platform: String(data.platform || "social"),
        sourceUrl: cleanUrl,
      });
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to import link.");
    } finally {
      setIsImporting(false);
    }
  };

  return (
    <YouTubeLinkInput
      url={url}
      onUrlChange={(val) => {
        setUrl(val);
        if (error) setError(null);
      }}
      onImport={handleImport}
      isImporting={isImporting}
      importedTitle={importedTitle}
      error={error}
      className={className}
    />
  );
}

export default SocialLinkImportCard;
