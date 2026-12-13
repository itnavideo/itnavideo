"use client";
import { toast } from "sonner";

import { WatermarkRemoverToggle } from "@/components/dashboard/WatermarkRemoverToggle";
import React, { useState, useEffect, useRef } from "react";
import Link from "next/link";
import StudioHeader from "@/components/dashboard/shared/StudioHeader";
import { useRouter } from "next/navigation";
import { MainPipelineCancelModal, MainPipelineDraftBanner, useMainPipeline } from "@/components/dashboard/main-pipeline";
import {
  Sparkles,
  ArrowLeft,
  Upload,
  Layers3,
  Columns,
  Film,
  Clapperboard,
  CheckCircle2,
  AlertCircle,
  Download,
  RefreshCw,
  Loader2,
  Clock,
  History,
  PenTool,
} from "lucide-react";
import BrandLogo from "@/components/brand/BrandLogo";
import { WhiteboardStudio } from "@/components/dashboard/WhiteboardStudio";
import InteractiveRenderEngine from "@/components/render/InteractiveRenderEngine";
import { FeaturePaywall } from "@/components/dashboard/FeaturePaywall";


type JobStatus = {
  state: "idle" | "uploading" | "starting" | "rendering" | "ready" | "error";
  message?: string;
  progress?: number;
  outputFile?: string;
  renderId?: string;
  bucketName?: string;
  title?: string;
  diagnostics?: string[];
};

type RecentRender = {
  id: string;
  title: string;
  mode: string;
  outputFile: string;
  createdAt: number;
  expiresAt: number;
};

export default function WhiteboardVideoPage() {
  const router = useRouter();

  // Studio Form Options
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [topicTitle, setTopicTitle] = useState("");
  const [markerColor, setMarkerColor] = useState<string>("auto");
  const [handStyle, setHandStyle] = useState<string>("right");
  const [fontPersonality, setFontPersonality] = useState<string>("balsamiq");
  const [editorialTranscript, setEditorialTranscript] = useState("");
  const [hasUserEditedTranscript, setHasUserEditedTranscript] = useState(false);

  // Job & render states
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
    uploadCustomBgm,
    visualStyle,
    updateVisualStyle,
    removeAiWatermark,
    setRemoveAiWatermark,
    showCancelModal,
    setShowCancelModal,
    isCancelling,
    confirmCancelRender,
  } = useMainPipeline({
    mode: "whiteboardVideo",
    initialRemoveAiWatermark: false,
    initialVisualStyle: { visualTheme: "educational" },
    draft: {
      step: 1,
      title: topicTitle || "Whiteboard Explainer",
      enabled: jobStatus.state === "idle",
      state: {
        topicTitle,
        markerColor,
        handStyle,
        fontPersonality,
        editorialTranscript,
      },
    },
  });
  const { bgmTrackId, bgmVolume, customBgmFile, enableSfx } = audio;
  const { visualTheme } = visualStyle;
  const [isSubmitting, setIsSubmitting] = useState(false);

  const renderRequestInFlightRef = useRef(false);

  // Poll for render progress if rendering
  useEffect(() => {
    let interval: NodeJS.Timeout | null = null;
    if (jobStatus.state === "rendering" && jobStatus.renderId) {
      interval = setInterval(async () => {
        try {
          const res = await fetch(`/api/videos/jobs/status?renderId=${jobStatus.renderId}`);
          if (!res.ok) return;
          const data = await res.json();
          const isDone = Boolean(data.done || data.state === "ready" || data.state === "completed" || data.outputFile);
          const isFailed = Boolean(data.state === "error" || data.state === "failed" || (data.done && !data.outputFile && data.errors?.length));

          if (isDone && data.outputFile) {
            setJobStatus((prev) => ({
              ...prev,
              state: "ready",
              progress: 1,
              outputFile: data.outputFile || data.url,
              message: "Render complete! Your Whiteboard Animation is ready to download.",
            }));
          } else if (isFailed) {
            setJobStatus((prev) => ({
              ...prev,
              state: "error",
              message: data.error || data.errors?.[0]?.message || "Render encountered an error. Please try again.",
            }));
          } else if (data.progress !== undefined) {
            setJobStatus((prev) => ({
              ...prev,
              progress: Math.max(0.4, Number(data.progress)),
              message: data.stageMessage || "Drawing whiteboard animation...",
            }));
          }
        } catch { }
      }, 3000);
    }
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [jobStatus.state, jobStatus.renderId]);

  const handleStartRender = async (customScenes?: any[]) => {
    if (!user) {
      router.push("/login?returnUrl=/dashboard/whiteboard-video");
      return;
    }
    if (!selectedFile) {
      toast.error("Please upload a voiceover audio file first.");
      return;
    }
    if (renderRequestInFlightRef.current) return;
    renderRequestInFlightRef.current = true;
    setIsSubmitting(true);

    try {
      if (typeof window !== "undefined") {
        window.scrollTo({ top: 0, behavior: "smooth" });
      }

      setJobStatus({
        state: "uploading",
        message: "Uploading voiceover audio...",
        progress: 0.10,
      });

      // 1. Upload voiceover narration
      const mediaUpload = await uploadMedia(selectedFile);
      const mediaKey = mediaUpload.key;

      // 2. Upload Custom BGM if provided
      let customBgmUrl: string | undefined = undefined;
      if (customBgmFile) {
        setJobStatus({
          state: "uploading",
          message: "Uploading background audio...",
          progress: 0.22,
        });
        customBgmUrl = await uploadCustomBgm();
      }

      // 3. Submit Render Job
      setJobStatus({
        state: "starting",
        message: "Planning whiteboard scenes & speech sync...",
        progress: 0.35,
      });

      const plannedTitle =
        topicTitle.trim() ||
        selectedFile.name.replace(/\.[^/.]+$/, "").replace(/[-_]/g, " ") ||
        "Whiteboard Explainer";

      const jobResponse = await fetch("/api/videos/jobs", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mediaKey: String(mediaKey),
          sourceAudioUrl: String(mediaKey),
          fileName: selectedFile.name,
          contentType: selectedFile.type || "audio/mpeg",
          mediaType: "audio",
          mode: "whiteboardVideo",
          removeAiWatermark: Boolean(removeAiWatermark),
          templateName: "WHITEBOARD_VIDEO",
          topicTitle: plannedTitle,
          userId: user.id,
          userEmail: user.email || undefined,
          fontPersonality,
          markerColor,
          handStyle,
          visualTheme,
          aspectRatio: "9:16",
          mediaAspect: "portrait",
          durationSeconds:
            customScenes && Array.isArray(customScenes) && customScenes.length > 0
              ? Math.min(90, Math.max(5, Math.round(customScenes[customScenes.length - 1]?.endTime || 60)))
              : 60,
          bgmTrackId,
          bgmVolume,
          customBgmUrl,
          enableSfx,
          editorialTranscript: editorialTranscript.trim() || undefined,
          editedTranscript: hasUserEditedTranscript && editorialTranscript.trim() ? editorialTranscript.trim() : undefined,
          plan: customScenes && Array.isArray(customScenes) && customScenes.length > 0 ? {
            title: plannedTitle,
            scenes: customScenes,
            durationSeconds: Math.round(customScenes[customScenes.length - 1]?.endTime || 60),
          } : undefined,
        }),
      });

      const jobPayload = await jobResponse.json().catch(() => ({}));
      if (!jobResponse.ok || !jobPayload.ok) {
        throw new Error(jobPayload.error || "Failed to start Whiteboard render job.");
      }

      const renderId = jobPayload.renderId || jobPayload.jobId;
      const bucketName = jobPayload.bucketName;

      // 4. Poll render status
      setJobStatus({
        state: "rendering",
        message: "Creating your 9:16 whiteboard video...",
        progress: 0.45,
        renderId,
        bucketName,
        title: plannedTitle,
      });
    } catch (err: any) {
      setJobStatus({
        state: "error",
        message: err.message || "Failed to process video render. Please retry.",
      });
    } finally {
      renderRequestInFlightRef.current = false;
      setIsSubmitting(false);
    }
  };

  const handleCancelRender = async () => {
    await confirmCancelRender({
      renderId: jobStatus.renderId,
      onAfterCancel: () => setJobStatus({ state: "idle" }),
    });
  };

  return (
    <div className="h-dvh bg-white text-slate-900 flex flex-col selection:bg-orange-500/20 selection:text-orange-600 overflow-hidden font-sans">
      {/* Top Navigation Bar (Clean White Surface - Full Bleed, matching Image to Video AI) */}
      <StudioHeader
        studioName="Whiteboard Explainer"
        aspectRatioLabel="9:16 Shorts"
        badgeLabel="Stickman Animation"
        userRemainingCredits={billingEntitlement?.usage?.remaining ?? 0}
        isWorking={Boolean(isSubmitting || (jobStatus.state !== 'idle' && jobStatus.state !== 'ready'))}
      />

      {/* Main Canvas - Full Screen Fluid Workspace */}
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
                if (typeof s.markerColor === "string") setMarkerColor(s.markerColor);
                if (typeof s.handStyle === "string") setHandStyle(s.handStyle);
                if (typeof s.fontPersonality === "string") setFontPersonality(s.fontPersonality);
                if (typeof s.bgmTrackId === "string") updateAudio({ bgmTrackId: s.bgmTrackId });
                if (typeof s.bgmVolume === "number") updateAudio({ bgmVolume: s.bgmVolume });
                if (typeof s.enableSfx === "boolean") updateAudio({ enableSfx: s.enableSfx });
                if (typeof s.visualTheme === "string") updateVisualStyle({ visualTheme: s.visualTheme });
                if (typeof s.editorialTranscript === "string") {
                  setEditorialTranscript(s.editorialTranscript);
                  setHasUserEditedTranscript(true);
                }
                if (typeof s.removeAiWatermark === "boolean") setRemoveAiWatermark(s.removeAiWatermark);
                draft.dismissDraftPrompt();
                toast.success("Resumed your saved draft.");
              }}
              onDiscard={draft.clearDraft}
            />
          </div>
        )}
        {billingEntitlement && isLocked ? (
          <FeaturePaywall featureName="Whiteboard Animation" description="Turn voiceover into hand-drawn whiteboard animations. Upgrade to access Whiteboard Studio." />
        ) : jobStatus.state !== "idle" ? (
          <div className="max-w-4xl mx-auto py-6 px-4 overflow-y-auto w-full">
            <InteractiveRenderEngine
              mode="whiteboardVideo"
              title={topicTitle || "Whiteboard Explainer"}
              fileName={selectedFile?.name}
              status={jobStatus}
              onRetry={() => handleStartRender()}
              onCancel={() => setShowCancelModal(true)}
              onReset={() => setJobStatus({ state: "idle" })}
            />
          </div>
        ) : (
          <WhiteboardStudio
            selectedFile={selectedFile}
            onSelectFile={(file) => {
              setSelectedFile(file);
              if (!file) {
                setEditorialTranscript("");
                setHasUserEditedTranscript(false);
              }
            }}
            topicTitle={topicTitle}
            onTopicTitleChange={setTopicTitle}
            fontPersonality={fontPersonality}
            onFontPersonalityChange={setFontPersonality}
            markerColor={markerColor}
            onMarkerColorChange={setMarkerColor}
            handStyle={handStyle}
            onHandStyleChange={setHandStyle}
            bgmTrackId={bgmTrackId}
            onBgmTrackIdChange={(id) => updateAudio({ bgmTrackId: id })}
            bgmVolume={bgmVolume}
            onBgmVolumeChange={(v) => updateAudio({ bgmVolume: v })}
            customBgmFile={customBgmFile}
            onCustomBgmFileSelect={(f) => updateAudio({ customBgmFile: f })}
            enableSfx={enableSfx}
            onEnableSfxChange={(v) => updateAudio({ enableSfx: v })}
            visualTheme={visualTheme}
            onVisualThemeChange={(t) => updateVisualStyle({ visualTheme: t })}
            editorialTranscript={editorialTranscript}
            onEditorialTranscriptChange={(text, isManual = false) => {
              setEditorialTranscript(text);
              if (isManual) {
                setHasUserEditedTranscript(true);
              }
            }}
            onGenerate={handleStartRender}
            isGenerating={isSubmitting || (jobStatus.state !== "idle" && jobStatus.state !== "ready")}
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
