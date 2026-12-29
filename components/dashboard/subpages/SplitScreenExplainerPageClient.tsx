"use client";
import { getAuthHeaders } from "@/lib/auth/getAuthHeaders";

import React, { useState, useEffect, useRef } from "react";
import Link from "next/link";
import StudioHeader from "@/components/dashboard/shared/StudioHeader";
import BrandLogo from "@/components/brand/BrandLogo";
import {
  SplitScreenExplainerStudio,
  type VisualUploadItem,
} from "@/components/dashboard/SplitScreenExplainerStudio";
import {
  ArrowLeft,
  Sparkles,
  Zap,
  Film,
  Download,
  CheckCircle2,
  AlertCircle,
  Loader2,
  RefreshCw,
  Upload,
  Layers,
  Tv,
  X,
  Play,
  HelpCircle,
  Clock,
  Split,
} from "lucide-react";
import InteractiveRenderEngine from "@/components/render/InteractiveRenderEngine";
import { FeaturePaywall } from "@/components/dashboard/FeaturePaywall";
import { MainPipelineCancelModal, useMainPipeline } from "@/components/dashboard/main-pipeline";


type JobStatus = {
  state: "idle" | "uploading" | "planning" | "rendering" | "ready" | "error" | "cancelled";
  message?: string;
  progress?: number;
  outputFile?: string;
  renderId?: string;
  bucketName?: string;
  title?: string;
  startedAt?: number;
  stageName?: string;
};

type RecentRender = {
  id: string;
  title: string;
  mode: string;
  outputFile: string;
  createdAt: number;
  expiresAt: number;
};

export default function SplitScreenExplainerPageClient() {
  const {
    user,
    authLoading,
    entitlement: billingEntitlement,
    isLocked,
    uploadMedia,
    audio,
    updateAudio,
    uploadCustomBgm,
    visualStyle,
    updateVisualStyle,
    captions,
    updateCaptions,
    removeAiWatermark,
    setRemoveAiWatermark,
    showCancelModal,
    setShowCancelModal,
    isCancelling,
    confirmCancelRender,
  } = useMainPipeline({ mode: "splitScreenExplainer", initialRemoveAiWatermark: true });

  // Studio configuration states
  const [creatorVideoFile, setCreatorVideoFile] = useState<File | null>(null);
  const [explanationItems, setExplanationItems] = useState<VisualUploadItem[]>([]);
  const [topicTitle, setTopicTitle] = useState("ATOMIC HABITS: The 1% Rule");
  const { captionStyle: subtitleStyle } = captions;
  const { visualTheme } = visualStyle;
  const { bgmTrackId, bgmVolume, customBgmFile, enableSfx } = audio;
  const [editorialTranscript, setEditorialTranscript] = useState(
    "If you get one percent better each day for one year, you will end up thirty-seven times better by the time you're done."
  );

  // Job, billing and render history
  const [jobStatus, setJobStatus] = useState<JobStatus>({ state: "idle" });

  // Time tracker for accurate ETA
  const [elapsedSeconds, setElapsedSeconds] = useState(0);

  // Poll for render progress if rendering
  useEffect(() => {
    let interval: NodeJS.Timeout | null = null;
    if (jobStatus.state === "rendering" && jobStatus.renderId) {
      interval = setInterval(async () => {
        try {
          const res = await fetch(`/api/videos/jobs/status?renderId=${encodeURIComponent(String(jobStatus.renderId))}${jobStatus.bucketName ? `&bucketName=${encodeURIComponent(jobStatus.bucketName)}` : ""}`, { headers: await getAuthHeaders() });
          if (!res.ok) return;
          const data = await res.json();
          if (data.state === "cancelled") {
            setJobStatus({ state: "idle", message: data.message || "Render cancelled." });
            return;
          }
          if (data.status === "completed" || data.status === "ready") {
            setJobStatus((prev) => ({
              ...prev,
              state: "ready",
              progress: 1,
              outputFile: data.outputFile || data.url,
              message: "Render complete! Your 50/50 explainer is ready to download.",
            }));
          } else if (data.status === "failed" || data.status === "error") {
            setJobStatus((prev) => ({
              ...prev,
              state: "error",
              message: data.error || "Render encountered an error. Please try again.",
            }));
          } else if (data.progress !== undefined) {
            setJobStatus((prev) => ({
              ...prev,
              progress: Math.max(0.4, data.progress),
              message: data.stageMessage || "Composing dual 50/50 video on AWS Lambda...",
            }));
          }
        } catch { }
      }, 3000);
    }
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [jobStatus.state, jobStatus.renderId]);

  // Elapsed timer
  useEffect(() => {
    let timer: NodeJS.Timeout | null = null;
    if (jobStatus.state === "uploading" || jobStatus.state === "planning" || jobStatus.state === "rendering") {
      timer = setInterval(() => {
        setElapsedSeconds((prev) => prev + 1);
      }, 1000);
    } else {
      setElapsedSeconds(0);
    }
    return () => {
      if (timer) clearInterval(timer);
    };
  }, [jobStatus.state]);

  // Handle adding visual files
  const handleAddExplanationFiles = (files: File[]) => {
    const newItems: VisualUploadItem[] = files.map((file, idx) => ({
      id: `visual-${Date.now()}-${idx}-${Math.random().toString(36).substring(2, 6)}`,
      file,
      previewUrl: URL.createObjectURL(file),
      type: file.type.startsWith("video/") ? "video" : "image",
    }));
    setExplanationItems((prev) => [...prev, ...newItems]);
  };

  const handleRemoveExplanationItem = (id: string) => {
    setExplanationItems((prev) => {
      const target = prev.find((item) => item.id === id);
      if (target) {
        URL.revokeObjectURL(target.previewUrl);
      }
      return prev.filter((item) => item.id !== id);
    });
  };

  // Main generation handler
  const handleGenerate = async () => {
    if (!creatorVideoFile || explanationItems.length === 0) return;

    try {
      setJobStatus({
        state: "uploading",
        message: "Uploading creator video and explanation visuals to secure cloud storage...",
        progress: 0.05,
        startedAt: Date.now(),
      });

      // 1. Upload Creator Video
      const creatorUpload = await uploadMedia(creatorVideoFile);
      if (!creatorUpload?.url) {
        throw new Error("Failed to upload creator talking-head video. Please check connection.");
      }

      setJobStatus({
        state: "uploading",
        message: "Uploading explanation visuals (images & video clips)...",
        progress: 0.15,
        startedAt: Date.now(),
      });

      // 2. Upload Explanation Visuals in parallel
      const visualUploadPromises = explanationItems.map(async (item) => {
        const res = await uploadMedia(item.file);
        return {
          url: res.url,
          type: item.type,
        };
      });
      const uploadedVisuals = await Promise.all(visualUploadPromises);

      // 3. Upload Custom BGM if provided
      let customBgmUrl: string | undefined = undefined;
      if (customBgmFile) {
        setJobStatus({
          state: "uploading",
          message: "Uploading custom background audio track...",
          progress: 0.25,
          startedAt: Date.now(),
        });
        customBgmUrl = await uploadCustomBgm();
      }

      setJobStatus({
        state: "planning",
        message: "Structuring dual 50/50 timeline and aligning Groq Whisper subtitles...",
        progress: 0.35,
        startedAt: Date.now(),
      });

      // 4. Submit Job to /api/videos/jobs
      const response = await fetch("/api/videos/jobs", {
        method: "POST",
        headers: { "Content-Type": "application/json", ...(await getAuthHeaders()) },
        body: JSON.stringify({
          mediaKey: creatorUpload.key || creatorUpload.url,
          fileName: creatorVideoFile.name,
          contentType: creatorVideoFile.type || "video/mp4",
          mediaType: "video",
          mode: "splitScreenExplainer",
          removeAiWatermark: Boolean(removeAiWatermark),
          templateName: "SPLIT_SCREEN_EXPLAINER",
          aspectRatio: "9:16",
          mediaAspect: "portrait",
          sourceVideoUrl: creatorUpload.url,
          creatorVideoUrl: creatorUpload.url,
          explanationVisualUrls: uploadedVisuals.map((v) => v.url),
          topicTitle,
          subtitleStyle,
          visualTheme,
          bgmTrackId,
          bgmVolume,
          customBgmUrl,
          enableSfx,
          editorialTranscript,
          userEmail: user?.email,
          userId: user?.id,
        }),
      });

      const result = await response.json();
      if (!response.ok || !result.ok) {
        throw new Error(result.error || "Failed to start cloud render.");
      }

      setJobStatus({
        state: "rendering",
        renderId: result.renderId || result.jobId,
        bucketName: result.bucketName,
        title: topicTitle,
        progress: 0.45,
        message: "Rendering 1080p MP4 on AWS Lambda...",
        startedAt: Date.now(),
      });
    } catch (err: any) {
      setJobStatus({
        state: "error",
        message: err.message || "Failed to process video render. Please retry.",
      });
    }
  };

  const handleCancelRender = async () => {
    await confirmCancelRender({
      renderId: jobStatus.renderId,
      onAfterCancel: () => setJobStatus({ state: "idle" }),
    });
  };

  if (authLoading) {
    return (
      <div className="min-h-screen bg-white flex flex-col items-center justify-center text-slate-500 gap-3">
        <Loader2 className="h-8 w-8 animate-spin text-orange-600" />
        <p className="text-sm font-semibold text-slate-800">Loading Split-Screen Explainer Studio...</p>
      </div>
    );
  }

  return (
    <div className="h-dvh bg-white text-slate-900 flex flex-col selection:bg-orange-500/20 selection:text-orange-600 overflow-hidden font-sans">
      {/* Top Header: Unified Full Bleed Canvas */}
      <StudioHeader
        studioName="Split Screen Explainer"
        aspectRatioLabel="9:16 Shorts"
        badgeLabel="Creator Split"
        userRemainingCredits={billingEntitlement?.usage?.remaining ?? 0}
        isWorking={Boolean(jobStatus.state !== 'idle' && jobStatus.state !== 'ready')}
      />

      {/* Main Studio Workspace */}
      <main className="flex-1 w-full overflow-hidden flex flex-col">
        {billingEntitlement && isLocked ? (
          <FeaturePaywall featureName="Split Screen Explainer" description="Create 50/50 split-screen explainer videos with presenter + demo. Upgrade to access Split Screen Studio." />
        ) : jobStatus.state !== "idle" ? (
          <div className="max-w-4xl mx-auto py-6 px-4 overflow-y-auto w-full">
            <InteractiveRenderEngine
              mode="splitScreenExplainer"
              title={topicTitle || "Split-Screen Explainer"}
              fileName={creatorVideoFile?.name}
              status={{
                state: jobStatus.state as any,
                message: jobStatus.message || "Composing 50/50 split screen explainer...",
                progress: jobStatus.progress,
                outputFile: jobStatus.outputFile,
                title: topicTitle,
              }}
              onRetry={handleGenerate}
              onCancel={() => setShowCancelModal(true)}
              onReset={() => setJobStatus({ state: "idle" })}
            />
          </div>
        ) : (
          <SplitScreenExplainerStudio
            creatorVideoFile={creatorVideoFile}
            onCreatorVideoSelect={setCreatorVideoFile}
            explanationItems={explanationItems}
            onAddExplanationFiles={handleAddExplanationFiles}
            onRemoveExplanationItem={handleRemoveExplanationItem}
            topicTitle={topicTitle}
            onTopicTitleChange={setTopicTitle}
            subtitleStyle={subtitleStyle}
            onSubtitleStyleChange={(s) => updateCaptions({ captionStyle: s })}
            visualTheme={visualTheme}
            onVisualThemeChange={(t) => updateVisualStyle({ visualTheme: t })}
            bgmTrackId={bgmTrackId}
            onBgmTrackIdChange={(id) => updateAudio({ bgmTrackId: id })}
            bgmVolume={bgmVolume}
            onBgmVolumeChange={(v) => updateAudio({ bgmVolume: v })}
            customBgmFile={customBgmFile}
            onCustomBgmFileSelect={(f) => updateAudio({ customBgmFile: f })}
            enableSfx={enableSfx}
            onEnableSfxChange={(v) => updateAudio({ enableSfx: v })}
            editorialTranscript={editorialTranscript}
            onEditorialTranscriptChange={setEditorialTranscript}
            onGenerate={handleGenerate}
            isGenerating={jobStatus.state !== "idle" && jobStatus.state !== "ready"}
            renderedVideoUrl={jobStatus.outputFile}
            removeAiWatermark={removeAiWatermark}
            onRemoveAiWatermarkChange={setRemoveAiWatermark}
          />
        )}
      </main>

      <MainPipelineCancelModal
        open={showCancelModal}
        isCancelling={isCancelling}
        onClose={() => setShowCancelModal(false)}
        onConfirm={handleCancelRender}
      />
    </div>
  );
}
