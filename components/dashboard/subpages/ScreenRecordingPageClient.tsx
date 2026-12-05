"use client";

import React, { useState } from "react";
import Link from "next/link";
import { ArrowLeft, Loader2 } from "lucide-react";
import StudioHeader from "@/components/dashboard/shared/StudioHeader";
import {
  ScreenRecordingStudio,
  type ScreenRecordingClipDraft,
} from "@/components/dashboard/ScreenRecordingStudio";
import { useAuth } from "@/components/auth/AuthContext";
import { uploadFileViaPresign } from "@/lib/media/presignedUpload";
import InteractiveRenderEngine from "@/components/render/InteractiveRenderEngine";
import { isFeatureLockedForUser } from "@/lib/billing/freeTierAccess";
import { FeaturePaywall } from "@/components/dashboard/FeaturePaywall";
import type { ScreenRecordingCategory } from "@/services/ai/screenRecordingCleaner";

async function probeVideoMeta(file: File): Promise<{
  durationSec: number;
  width?: number;
  height?: number;
}> {
  return new Promise((resolve) => {
    const url = URL.createObjectURL(file);
    const video = document.createElement("video");
    video.preload = "metadata";
    video.onloadedmetadata = () => {
      const durationSec = Number.isFinite(video.duration) ? video.duration : 15;
      const width = video.videoWidth || undefined;
      const height = video.videoHeight || undefined;
      URL.revokeObjectURL(url);
      resolve({ durationSec, width, height });
    };
    video.onerror = () => {
      URL.revokeObjectURL(url);
      resolve({ durationSec: 15 });
    };
    video.src = url;
  });
}

export default function ScreenRecordingPageClient() {
  const { user, loading: authLoading } = useAuth();
  const [clips, setClips] = useState<ScreenRecordingClipDraft[]>([]);
  const [topicTitle, setTopicTitle] = useState("");
  const [category, setCategory] = useState<ScreenRecordingCategory | "auto">("auto");
  const [aspectRatio, setAspectRatio] = useState<"16:9" | "9:16">("16:9");
  const [aiSmartTrim, setAiSmartTrim] = useState(true);
  const [aiSmartZoom, setAiSmartZoom] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [renderJob, setRenderJob] = useState<{
    renderId: string;
    bucketName: string;
    title: string;
  } | null>(null);

  if (authLoading) {
    return (
      <div className="min-h-screen bg-zinc-950 flex items-center justify-center">
        <Loader2 className="w-7 h-7 animate-spin text-orange-500" />
      </div>
    );
  }

  if (isFeatureLockedForUser("screenRecording", null, user?.email ?? undefined, user?.id)) {
    return <FeaturePaywall featureName="Screen Recording Studio" />;
  }

  const handleAddFiles = async (files: FileList | File[]) => {
    const arr = Array.from(files).filter((f) => f.type.startsWith("video/"));
    const probed = await Promise.all(
      arr.map(async (file, i) => {
        const meta = await probeVideoMeta(file);
        const sourceDevice: "desktop" | "mobile" =
          meta.width && meta.height && meta.height > meta.width ? "mobile" : "desktop";
        return {
          id: `${Date.now()}-${i}-${file.name}`,
          file,
          title: file.name.replace(/\.[^.]+$/, ""),
          durationSec: meta.durationSec,
          width: meta.width,
          height: meta.height,
          sourceDevice,
        };
      })
    );
    setClips((prev) => [...prev, ...probed]);
  };

  const handleMoveClip = (id: string, dir: -1 | 1) => {
    setClips((prev) => {
      const idx = prev.findIndex((c) => c.id === id);
      const nextIdx = idx + dir;
      if (idx < 0 || nextIdx < 0 || nextIdx >= prev.length) return prev;
      const copy = [...prev];
      const [item] = copy.splice(idx, 1);
      copy.splice(nextIdx, 0, item);
      return copy;
    });
  };

  const handleSubmit = async () => {
    if (clips.length === 0 || isSubmitting) return;
    setIsSubmitting(true);
    setErrorMsg(null);
    try {
      const uploadedClips = await Promise.all(
        clips.map(async (clip) => {
          const uploaded = await uploadFileViaPresign(clip.file, "screen-recording");
          return {
            src: uploaded.url,
            title: clip.title,
            durationSec: clip.durationSec,
            width: clip.width,
            height: clip.height,
            sourceDevice: clip.sourceDevice,
          };
        })
      );

      const res = await fetch("/api/videos/jobs", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode: "screenRecording",
          userId: user?.id,
          userEmail: user?.email,
          topicTitle: topicTitle.trim() || "Screen Recording Tutorial",
          screenCategory: category === "auto" ? undefined : category,
          aspectRatio,
          aiSmartTrim,
          aiSmartZoom,
          mediaUrl: uploadedClips[0]?.src,
          clips: uploadedClips,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data?.error || "Failed to start Screen Recording render.");
      }
      setRenderJob({
        renderId: data.renderId,
        bucketName: data.bucketName,
        title: topicTitle.trim() || "Screen Recording Tutorial",
      });
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Render failed.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-zinc-950 text-white">
      <StudioHeader studioName="Screen Recording Studio" />
      <main className="max-w-5xl mx-auto px-4 sm:px-6 py-8 space-y-6">
        <div className="flex items-center justify-between gap-4">
          <Link
            href="/dashboard"
            className="inline-flex items-center gap-2 text-sm text-slate-400 hover:text-white"
          >
            <ArrowLeft className="w-4 h-4" /> Back to Dashboard
          </Link>
        </div>

        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white">
            Screen Recording AI Studio
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Upload multiple desktop or mobile screen recordings. AI trims unwanted parts, applies semantic smart zoom, and renders in 16:9 or 9:16.
          </p>
        </div>

        {errorMsg && (
          <div className="rounded-xl border border-red-500/40 bg-red-500/10 px-4 py-3 text-sm text-red-300">
            {errorMsg}
          </div>
        )}

        {renderJob ? (
          <InteractiveRenderEngine
            mode={"screenRecording" as any}
            status={{
              state: "rendering",
              jobId: renderJob.renderId,
              bucketName: renderJob.bucketName,
              title: renderJob.title,
            } as any}
            title={renderJob.title}
            onRetry={() => setRenderJob(null)}
            onReset={() => setRenderJob(null)}
          />
        ) : (
          <ScreenRecordingStudio
            clips={clips}
            onAddFiles={handleAddFiles}
            onRemoveClip={(id) => setClips((p) => p.filter((c) => c.id !== id))}
            onMoveClip={handleMoveClip}
            topicTitle={topicTitle}
            onTopicTitleChange={setTopicTitle}
            category={category}
            onCategoryChange={setCategory}
            aspectRatio={aspectRatio}
            onAspectRatioChange={setAspectRatio}
            aiSmartTrim={aiSmartTrim}
            onAiSmartTrimChange={setAiSmartTrim}
            aiSmartZoom={aiSmartZoom}
            onAiSmartZoomChange={setAiSmartZoom}
            isSubmitting={isSubmitting}
            onSubmit={handleSubmit}
          />
        )}
      </main>
    </div>
  );
}
