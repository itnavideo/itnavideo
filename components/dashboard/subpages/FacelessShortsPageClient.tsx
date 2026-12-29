"use client";
import { getAuthHeaders } from "@/lib/auth/getAuthHeaders";
import { toast } from "sonner";

import React, { useState, useEffect, useRef } from "react";
import Link from "next/link";
import StudioHeader from "@/components/dashboard/shared/StudioHeader";
import { useRouter } from "next/navigation";
import BrandLogo from "@/components/brand/BrandLogo";
import { FacelessShortsStudio } from "@/components/dashboard/FacelessShortsStudio";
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
} from "lucide-react";
import InteractiveRenderEngine from "@/components/render/InteractiveRenderEngine";
import { FeaturePaywall } from "@/components/dashboard/FeaturePaywall";
import { MainPipelineCancelModal, MainPipelineDraftBanner, useMainPipeline } from "@/components/dashboard/main-pipeline";


type ProductionStage = {
  id: number;
  name: string;
  detail: string;
  minProgress: number;
};

const PRODUCTION_STAGES: ProductionStage[] = [
  { id: 1, name: "Preparing scenes & script alignment", detail: "Structuring narrative beats and typography hierarchy", minProgress: 0 },
  { id: 2, name: "Assembling visual assets & B-roll", detail: "Matching high-definition footage and motion graphics", minProgress: 0.25 },
  { id: 3, name: "Rendering high-definition video", detail: "Composing 1080p vertical video frames and motion transitions", minProgress: 0.55 },
  { id: 4, name: "Final quality checks & audio mastering", detail: "Ducking background score and verifying synchronization", minProgress: 0.90 },
];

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

export default function FacelessShortsPageClient() {
  const router = useRouter();

  // Studio configuration states
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [facelessImageFiles, setFacelessImageFiles] = useState<File[]>([]);
  const [facelessVideoFiles, setFacelessVideoFiles] = useState<File[]>([]);
  const [topicTitle, setTopicTitle] = useState("");
  const [facelessBgmMood, setFacelessBgmMood] = useState<"lofi" | "tech" | "mystery" | "acoustic" | "none">("lofi");
  const [facelessPacingStyle, setFacelessPacingStyle] = useState<"clean" | "cinematic" | "documentary" | "dynamic">("cinematic");
  const [creatorHandle, setCreatorHandle] = useState<string>("");
  const [denoiseVoice, setDenoiseVoice] = useState<boolean>(true);

  // Job, billing and render history
  const [jobStatus, setJobStatus] = useState<JobStatus>({ state: "idle" });

  const {
    user,
    authLoading,
    entitlement: billingEntitlement,
    isLocked,
    uploadMedia,
    draft,
    audio,
    updateAudio,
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
  } = useMainPipeline({
    mode: "facelessShorts",
    initialRemoveAiWatermark: true,
    draft: {
      step: 1,
      title: topicTitle || "Faceless Short",
      enabled: jobStatus.state === "idle",
      state: {
        topicTitle,
        facelessBgmMood,
        facelessPacingStyle,
        creatorHandle,
        denoiseVoice,
      },
    },
  });
  const { bgmVolume: facelessBgmVolume, enableSfx: facelessEnableSfx } = audio;
  const { assetSourceMode, visualTheme, backgroundTheme, customBgUrl } = visualStyle;
  const { captionStyle: subtitleStyle, captionAnimationStyle, captionPosition } = captions;

  // Time tracker for accurate ETA
  const [elapsedSeconds, setElapsedSeconds] = useState(0);

  // Planning error and state
  const [isPlanningAudio, setIsPlanningAudio] = useState(false);
  const [planningMessage, setPlanningMessage] = useState("");
  const [planningError, setPlanningError] = useState<string | null>(null);

  const pollIntervalRef = useRef<NodeJS.Timeout | null>(null);
  const renderRequestInFlightRef = useRef(false);
  const cachedAudioKeyRef = useRef<string>("");
  const lastStoryboardPayloadRef = useRef<any>(null);

  // 1. Polling for render progress
  useEffect(() => {
    if (jobStatus.state === "rendering" && jobStatus.renderId) {
      pollIntervalRef.current = setInterval(async () => {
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
              message: "Render complete! Your 9:16 Faceless Short is ready to download.",
            }));
            if (pollIntervalRef.current) clearInterval(pollIntervalRef.current);
          } else if (data.status === "failed" || data.status === "error") {
            setJobStatus((prev) => ({
              ...prev,
              state: "error",
              message: data.error || "Render encountered an error. Please try again.",
            }));
            if (pollIntervalRef.current) clearInterval(pollIntervalRef.current);
          } else if (data.progress !== undefined) {
            setJobStatus((prev) => ({
              ...prev,
              progress: Math.max(0.4, data.progress),
              message: data.stageMessage || "Composing 9:16 vertical short on AWS Lambda...",
            }));
          }
        } catch {}
      }, 3000);
    }
    return () => {
      if (pollIntervalRef.current) clearInterval(pollIntervalRef.current);
    };
  }, [jobStatus.state, jobStatus.renderId]);

  // 4. Elapsed timer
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

  // Handle Start Render
  const handleStartRender = async (storyboardPayload?: any) => {
    if (!user) {
      router.push("/login?returnUrl=/dashboard/faceless-shorts");
      return;
    }
    if (!selectedFile) {
      toast.error("Please upload a voiceover audio file first.");
      return;
    }
    if (renderRequestInFlightRef.current) return;
    renderRequestInFlightRef.current = true;

    const isActualPayload =
      storyboardPayload &&
      typeof storyboardPayload === "object" &&
      !("nativeEvent" in storyboardPayload) &&
      !("_reactName" in storyboardPayload);

    if (isActualPayload) {
      lastStoryboardPayloadRef.current = storyboardPayload;
    }
    const activeStoryboard = (isActualPayload ? storyboardPayload : lastStoryboardPayloadRef.current) || {};

    try {
      if (typeof window !== "undefined") {
        window.scrollTo({ top: 0, behavior: "smooth" });
      }

      setJobStatus({
        state: "uploading",
        message: "Uploading narration audio to cloud storage...",
        progress: 0.1,
        startedAt: Date.now(),
      });

      // 1. Upload audio
      const mediaKey = cachedAudioKeyRef.current || (await uploadMedia(selectedFile)).key;
      cachedAudioKeyRef.current = mediaKey;

      // 2. Upload images & videos
      const uploadedImageKeys: string[] = [];
      if (facelessImageFiles.length > 0) {
        for (const img of facelessImageFiles) {
          const key = (await uploadMedia(img)).key;
          uploadedImageKeys.push(key);
        }
      }
      if (facelessVideoFiles.length > 0) {
        for (const vid of facelessVideoFiles) {
          const key = (await uploadMedia(vid)).key;
          uploadedImageKeys.push(key);
        }
      }

      // 3. Upload custom BGM if provided
      let customBgmKey: string | undefined = undefined;
      if (activeStoryboard?.customBgmFile) {
        customBgmKey = (await uploadMedia(activeStoryboard.customBgmFile)).key;
      }

      const plannedTitle =
        activeStoryboard?.topicTitle ||
        topicTitle.trim() ||
        (selectedFile?.name ? selectedFile.name.replace(/\.[^/.]+$/, "") : "Faceless Short");

      // Up to 90s max for 9:16 Shorts
      const audioDuration = Math.min(90, Math.max(5, activeStoryboard?.durationSeconds || 60));

      setJobStatus({
        state: "planning",
        message: "Aligning speech timestamps and generating Scene-by-Scene JSON blueprint...",
        progress: 0.35,
        startedAt: Date.now(),
      });

      // 4. Submit Render Job
      const jobResponse = await fetch("/api/videos/jobs", {
        method: "POST",
        headers: { "Content-Type": "application/json", ...(await getAuthHeaders()) },
        body: JSON.stringify({
          mediaKey,
          fileName: selectedFile.name,
          contentType: selectedFile.type || "audio/mpeg",
          mediaType: "audio",
          mode: "facelessShorts",
          removeAiWatermark: Boolean(removeAiWatermark),
          subtitleStyle: activeStoryboard?.subtitleStyle || subtitleStyle || "glow-viral",
          captionThemeId: activeStoryboard?.subtitleStyle || subtitleStyle || "glow-viral",
          captionAnimationStyle: activeStoryboard?.captionAnimationStyle || captionAnimationStyle,
          captionPosition: activeStoryboard?.captionPosition || captionPosition,
          uploadedImageKeys,
          assetMode: assetSourceMode,
          topicTitle: plannedTitle,
          creatorHandle: activeStoryboard?.creatorHandle || creatorHandle || undefined,
          denoiseVoice: activeStoryboard?.denoiseVoice ?? denoiseVoice,
          userId: user.id,
          userEmail: user.email || undefined,
          facelessBgmMood: activeStoryboard?.facelessBgmMood || facelessBgmMood,
          facelessBgmVolume: activeStoryboard?.facelessBgmVolume ?? facelessBgmVolume ?? 0.12,
          bgmVolume: activeStoryboard?.facelessBgmVolume ?? facelessBgmVolume ?? 0.12,
          bgmUrl: activeStoryboard?.selectedBgmPath || undefined,
          bgmKey: customBgmKey,
          facelessPacingStyle,
          facelessEnableSfx: activeStoryboard?.facelessEnableSfx ?? facelessEnableSfx,
          aspectRatio: "9:16",
          durationSeconds: audioDuration > 0 ? Math.min(90, audioDuration) : 60,
          sourceDurationSeconds: audioDuration > 0 ? Math.min(90, audioDuration) : 60,
          mediaAspect: "portrait",
          visualTheme: activeStoryboard?.visualTheme || visualTheme || "modern-saas",
          backgroundTheme: activeStoryboard?.backgroundTheme || backgroundTheme || "solid-white",
          customBgUrl: "",
          sceneBlueprint: activeStoryboard?.sceneBlueprint,
          brollUrls: activeStoryboard?.brollUrls,
          approvedCaptions: activeStoryboard?.approvedCaptions,
          transcript: activeStoryboard?.editableTranscript || activeStoryboard?.transcript,
          brandNamesHint: activeStoryboard?.brandNamesHint,
          frameRange: audioDuration > 0 ? [0, Math.min(2700, Math.round(audioDuration * 30)) - 1] : undefined,
        }),
      });

      const jobPayload = await jobResponse.json().catch(() => ({}));
      if (!jobResponse.ok || !jobPayload.ok || !jobPayload.renderId) {
        throw new Error(jobPayload.error || "Failed to start 9:16 Faceless Shorts render job.");
      }

      setJobStatus({
        state: "rendering",
        renderId: jobPayload.renderId,
        bucketName: jobPayload.bucketName,
        title: plannedTitle,
        progress: 0.45,
        message: "Rendering 1080×1920 MP4 on AWS Lambda...",
        startedAt: Date.now(),
      });
    } catch (err: any) {
      renderRequestInFlightRef.current = false;
      setJobStatus({
        state: "error",
        message: err.message || "Failed to process video render. Please retry.",
      });
    }
  };

  const handleCancelRender = async () => {
    await confirmCancelRender({
      renderId: jobStatus.renderId,
      onAfterCancel: () => {
        if (pollIntervalRef.current) clearInterval(pollIntervalRef.current);
        renderRequestInFlightRef.current = false;
        setJobStatus({ state: "idle" });
      },
    });
  };

  if (authLoading) {
    return (
      <div className="min-h-screen bg-white flex flex-col items-center justify-center text-slate-500 gap-3">
        <Loader2 className="h-8 w-8 animate-spin text-orange-600" />
        <p className="text-sm font-semibold text-slate-800">Loading Faceless Shorts Studio...</p>
      </div>
    );
  }

  return (
    <div className="h-dvh bg-white text-slate-900 flex flex-col selection:bg-orange-500/20 selection:text-orange-600 overflow-hidden font-sans">
      {/* Top Header: Unified Full Bleed Canvas */}
      <StudioHeader
        studioName="Faceless Video"
        aspectRatioLabel="9:16 Shorts"
        badgeLabel="Reels & Shorts"
        alternateFormat={{
          label: "Switch to 16:9 Cinema",
          href: "/dashboard/faceless-video",
        }}
        userRemainingCredits={billingEntitlement?.usage?.remaining ?? 0}
        isWorking={Boolean(jobStatus.state !== 'idle' && jobStatus.state !== 'ready')}
      />

      {/* Main Studio Workspace */}
      <main className="flex-1 w-full overflow-hidden flex flex-col">
        {draft.pendingDraft && jobStatus.state === "idle" && !isLocked && (
          <div className="px-4 pt-2 bg-zinc-950">
            <MainPipelineDraftBanner
              pendingDraft={draft.pendingDraft}
              saveStatus={draft.saveStatus}
              lastSavedAt={draft.lastSavedAt}
              onRestore={(d) => {
                const s = d.state as Record<string, unknown>;
                if (typeof s.topicTitle === "string") setTopicTitle(s.topicTitle);
                if (typeof s.assetSourceMode === "string") updateVisualStyle({ assetSourceMode: s.assetSourceMode as "library" | "upload" | "mix" });
                if (typeof s.facelessBgmMood === "string") setFacelessBgmMood(s.facelessBgmMood as "lofi" | "tech" | "mystery" | "acoustic" | "none");
                if (typeof s.facelessBgmVolume === "number") updateAudio({ bgmVolume: s.facelessBgmVolume });
                if (typeof s.facelessPacingStyle === "string") setFacelessPacingStyle(s.facelessPacingStyle as "clean" | "cinematic" | "documentary" | "dynamic");
                if (typeof s.facelessEnableSfx === "boolean") updateAudio({ enableSfx: s.facelessEnableSfx });
                if (typeof s.subtitleStyle === "string") updateCaptions({ captionStyle: s.subtitleStyle });
                if (typeof s.creatorHandle === "string") setCreatorHandle(s.creatorHandle);
                if (typeof s.denoiseVoice === "boolean") setDenoiseVoice(s.denoiseVoice);
                if (typeof s.captionAnimationStyle === "string") updateCaptions({ captionAnimationStyle: s.captionAnimationStyle as "mrbeast" | "handwriting" | "bouncy" | "smooth" | "capsule" | "decodingyt" });
                if (typeof s.captionPosition === "string") updateCaptions({ captionPosition: s.captionPosition as "bottom" | "center" | "top" });
                if (typeof s.visualTheme === "string") updateVisualStyle({ visualTheme: s.visualTheme });
                if (typeof s.backgroundTheme === "string") updateVisualStyle({ backgroundTheme: s.backgroundTheme });
                if (typeof s.customBgUrl === "string") updateVisualStyle({ customBgUrl: s.customBgUrl });
                if (typeof s.removeAiWatermark === "boolean") setRemoveAiWatermark(s.removeAiWatermark);
                draft.dismissDraftPrompt();
                toast.success("Resumed your saved draft.");
              }}
              onDiscard={draft.clearDraft}
            />
          </div>
        )}
        {billingEntitlement && isLocked ? (
          <FeaturePaywall
            featureName="Faceless Shorts"
            description="Turn voiceover into viral 9:16 faceless shorts. Free accounts can use Auto Captions and the YouTube Subtitles Generator — upgrade to render faceless shorts in 1080p on the cloud."
          />
        ) : jobStatus.state !== "idle" ? (
          <div className="max-w-4xl mx-auto py-6 px-4 overflow-y-auto w-full">
            <InteractiveRenderEngine
              mode="facelessShorts"
              status={{
                state: jobStatus.state as any,
                message: jobStatus.message || "Composing 9:16 vertical faceless short...",
                progress: jobStatus.progress,
                outputFile: jobStatus.outputFile,
                title: jobStatus.title || topicTitle || "Faceless Short",
              }}
              title={jobStatus.title || topicTitle || "Faceless Short"}
              fileName={selectedFile?.name}
              onRetry={() => handleStartRender()}
              onCancel={() => setShowCancelModal(true)}
              onReset={() => {
                if (typeof window !== "undefined") {
                  window.scrollTo({ top: 0, behavior: "smooth" });
                }
                setSelectedFile(null);
                setFacelessImageFiles([]);
                cachedAudioKeyRef.current = "";
                lastStoryboardPayloadRef.current = null;
                setPlanningError(null);
                setPlanningMessage("");
                setJobStatus({ state: "idle" });
              }}
            />
          </div>
        ) : (
          <FacelessShortsStudio
            selectedFile={selectedFile}
            onSelectFile={setSelectedFile}
            creatorHandle={creatorHandle}
            onCreatorHandleChange={setCreatorHandle}
            denoiseVoice={denoiseVoice}
            onDenoiseVoiceChange={setDenoiseVoice}
            topicTitle={topicTitle}
            onTopicTitleChange={setTopicTitle}
            subtitleStyle={subtitleStyle}
            onSubtitleStyleChange={(s) => updateCaptions({ captionStyle: s })}
            captionAnimationStyle={captionAnimationStyle}
            onCaptionAnimationStyleChange={(a) => updateCaptions({ captionAnimationStyle: a })}
            captionPosition={captionPosition}
            onCaptionPositionChange={(p) => updateCaptions({ captionPosition: p })}
            facelessBgmMood={facelessBgmMood}
            onBgmMoodChange={setFacelessBgmMood}
            facelessBgmVolume={facelessBgmVolume}
            onBgmVolumeChange={(v) => updateAudio({ bgmVolume: v })}
            facelessPacingStyle={facelessPacingStyle}
            onPacingStyleChange={setFacelessPacingStyle}
            facelessEnableSfx={facelessEnableSfx}
            onEnableSfxChange={(v) => updateAudio({ enableSfx: v })}
            visualTheme={visualTheme}
            onVisualThemeChange={(t) => updateVisualStyle({ visualTheme: t })}
            backgroundTheme={backgroundTheme}
            onBackgroundThemeChange={(t) => updateVisualStyle({ backgroundTheme: t })}
            customBgUrl={customBgUrl}
            onCustomBgUrlChange={(u) => updateVisualStyle({ customBgUrl: u })}
            onGenerate={handleStartRender}
            isGenerating={jobStatus.state !== "idle" && jobStatus.state !== "ready"}
            renderedVideoUrl={jobStatus.outputFile}
            assetSourceMode={assetSourceMode}
            onAssetSourceModeChange={(m) => updateVisualStyle({ assetSourceMode: m })}
            uploadedImageFiles={facelessImageFiles}
            onUploadedImageFilesChange={setFacelessImageFiles}
            uploadedVideoFiles={facelessVideoFiles}
            onUploadedVideoFilesChange={setFacelessVideoFiles}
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
