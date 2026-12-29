"use client";
import { getAuthHeaders } from "@/lib/auth/getAuthHeaders";
import { toast } from "sonner";

import { supabase } from "@/lib/supabase/client";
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
  const [autoDucking, setAutoDucking] = useState<boolean>(true);
  const [duckingStrength, setDuckingStrength] = useState<"gentle" | "balanced" | "podcast">("balanced");
  const [editorialTranscript, setEditorialTranscript] = useState("");
  const [hasUserEditedTranscript, setHasUserEditedTranscript] = useState(false);
  const [persistedMedia, setPersistedMedia] = useState<{
    key: string;
    fileName: string;
    contentType: string;
  } | null>(null);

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
    initialAudio: { bgmTrackId: "none", bgmVolume: 0.12, enableSfx: true },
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
        autoDucking,
        duckingStrength,
        editorialTranscript,
        hasUserEditedTranscript,
        persistedMediaKey: persistedMedia?.key || null,
        persistedFileName: persistedMedia?.fileName || selectedFile?.name || null,
        persistedContentType: persistedMedia?.contentType || selectedFile?.type || null,
      },
    },
  });
  const { bgmTrackId, bgmVolume, customBgmFile, enableSfx } = audio;
  const { visualTheme } = visualStyle;
  const [isSubmitting, setIsSubmitting] = useState(false);

  const renderRequestInFlightRef = useRef(false);
  const statusPollInFlightRef = useRef(false);
  const pollAttemptRef = useRef(0);

  // Recursive setTimeout polling with in-flight guard, retry backoff, and max lifetime
  useEffect(() => {
    if (jobStatus.state !== "rendering" || !jobStatus.renderId) return;

    let isUnmounted = false;
    let timeoutId: ReturnType<typeof setTimeout> | null = null;
    let consecutiveErrors = 0;
    const pollStartTime = Date.now();
    const MAX_POLL_LIFETIME_MS = 15 * 60 * 1000; // 15 minutes max
    pollAttemptRef.current = 0;

    const scheduleNext = (delayMs: number) => {
      if (isUnmounted) return;
      timeoutId = setTimeout(pollOnce, delayMs);
    };

    const pollOnce = async () => {
      if (isUnmounted) return;
      if (Date.now() - pollStartTime > MAX_POLL_LIFETIME_MS) {
        setJobStatus((prev) => ({
          ...prev,
          state: "error",
          message: "Render status check timed out after 15 minutes. Please check Recent Renders or retry.",
        }));
        return;
      }
      if (statusPollInFlightRef.current) {
        scheduleNext(1000);
        return;
      }

      statusPollInFlightRef.current = true;
      pollAttemptRef.current += 1;

      try {
        const { data: sessionData } = await supabase.auth.getSession();
        const accessToken = sessionData?.session?.access_token;
        const params = new URLSearchParams({
          renderId: String(jobStatus.renderId),
          mode: "whiteboardVideo",
          attempt: String(pollAttemptRef.current),
        });
        if (jobStatus.bucketName) {
          params.set("bucketName", jobStatus.bucketName);
        }
        const res = await fetch(`/api/videos/jobs/status?${params.toString()}`, {
          headers: accessToken ? { Authorization: `Bearer ${accessToken}` } : undefined,
        });
        if (!res.ok) {
          if (res.status === 400 || res.status === 401 || res.status === 403) {
            const errBody = await res.json().catch(() => ({}));
            setJobStatus((prev) => ({
              ...prev,
              state: "error",
              message: errBody.error || `Render status check rejected (${res.status}). Please refresh or retry.`,
            }));
            return;
          }
          consecutiveErrors += 1;
          const backoffMs = Math.min(15000, Math.round(3000 * Math.pow(1.5, Math.min(consecutiveErrors, 5))));
          scheduleNext(backoffMs);
          return;
        }

        consecutiveErrors = 0;
        const data = await res.json();
        if (isUnmounted) return;

        const isCancelled = Boolean(data.state === "cancelled");
        const isDone = Boolean(!isCancelled && (data.done || data.state === "ready" || data.state === "completed" || data.outputFile));
        const isFailed = Boolean(!isCancelled && (data.state === "error" || data.state === "failed" || (data.done && !data.outputFile && data.errors?.length)));

        if (isCancelled) {
          toast.info(data.message || "Render job was cancelled.");
          setJobStatus({ state: "idle" });
          return;
        }
        if (isDone && data.outputFile) {
          setJobStatus((prev) => ({
            ...prev,
            state: "ready",
            progress: 1,
            outputFile: data.outputFile || data.url,
            message: "Render complete! Your Whiteboard Animation is ready to download.",
          }));
          return;
        }
        if (isFailed) {
          setJobStatus((prev) => ({
            ...prev,
            state: "error",
            message: data.error || data.errors?.[0]?.message || "Render encountered an error. Please try again.",
          }));
          return;
        }
        if (data.progress !== undefined) {
          setJobStatus((prev) => ({
            ...prev,
            progress: Math.max(0.4, Number(data.progress)),
            message: data.stageMessage || "Drawing whiteboard animation...",
          }));
        }
        scheduleNext(3000);
      } catch {
        consecutiveErrors += 1;
        const backoffMs = Math.min(15000, Math.round(3000 * Math.pow(1.5, Math.min(consecutiveErrors, 5))));
        scheduleNext(backoffMs);
      } finally {
        statusPollInFlightRef.current = false;
      }
    };

    scheduleNext(3000);

    return () => {
      isUnmounted = true;
      if (timeoutId) clearTimeout(timeoutId);
      statusPollInFlightRef.current = false;
    };
  }, [jobStatus.state, jobStatus.renderId, jobStatus.bucketName]);

  const handleStartRender = async (customScenes?: any[]) => {
    if (!user) {
      router.push("/login?returnUrl=/dashboard/whiteboard-video");
      return;
    }
    if (!selectedFile && !persistedMedia?.key) {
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

      // 1. Upload voiceover narration (or reuse restored storage key)
      let mediaKey = persistedMedia?.key || "";
      let activeFileName = selectedFile?.name || persistedMedia?.fileName || "voiceover.mp3";
      let activeContentType = selectedFile?.type || persistedMedia?.contentType || "audio/mpeg";
      if (selectedFile) {
        const mediaUpload = await uploadMedia(selectedFile);
        mediaKey = mediaUpload.key;
        setPersistedMedia({
          key: String(mediaKey),
          fileName: selectedFile.name,
          contentType: selectedFile.type || "audio/mpeg",
        });
      }

      // 2. Upload Custom BGM if provided (never attach default library tracks)
      let customBgmUrl: string | undefined = undefined;
      if (customBgmFile && bgmTrackId !== "none") {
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
        activeFileName.replace(/\.[^/.]+$/, "").replace(/[-_]/g, " ") ||
        "Whiteboard Explainer";

      const jobResponse = await fetch("/api/videos/jobs", {
        method: "POST",
        headers: { "Content-Type": "application/json", ...(await getAuthHeaders()) },
        body: JSON.stringify({
          mediaKey: String(mediaKey),
          sourceAudioUrl: String(mediaKey),
          fileName: activeFileName,
          contentType: activeContentType,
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
          bgmTrackId: customBgmUrl ? "custom" : "none",
          bgmVolume,
          bgmKey: customBgmUrl,
          customBgmUrl,
          enableSfx,
          autoDucking,
          duckingStrength,
          editorialTranscript: editorialTranscript.trim() || undefined,
          editedTranscript: hasUserEditedTranscript && editorialTranscript.trim() ? editorialTranscript.trim() : undefined,
          ...(customScenes && Array.isArray(customScenes) && customScenes.length > 0 && customScenes.every((s) => s && typeof s.startTime === "number" && typeof s.endTime === "number" && s.endTime > s.startTime && s.__userEdited === true)
            ? {
                planIsUserEdited: true,
                plan: {
                  title: plannedTitle,
                  scenes: customScenes,
                  durationSeconds: Math.round(customScenes[customScenes.length - 1]?.endTime || 60),
                },
              }
            : {}),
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
          <div className="px-4 pt-2 bg-white border-b border-slate-100">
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
                if (typeof s.autoDucking === "boolean") setAutoDucking(s.autoDucking);
                if (s.duckingStrength === "gentle" || s.duckingStrength === "balanced" || s.duckingStrength === "podcast") {
                  setDuckingStrength(s.duckingStrength);
                }
                if (typeof s.visualTheme === "string") updateVisualStyle({ visualTheme: s.visualTheme });
                if (typeof s.editorialTranscript === "string") {
                  setEditorialTranscript(s.editorialTranscript);
                  setHasUserEditedTranscript(Boolean(s.hasUserEditedTranscript ?? true));
                }
                if (typeof s.removeAiWatermark === "boolean") setRemoveAiWatermark(s.removeAiWatermark);
                if (typeof s.persistedMediaKey === "string" && s.persistedMediaKey) {
                  setPersistedMedia({
                    key: s.persistedMediaKey,
                    fileName: typeof s.persistedFileName === "string" && s.persistedFileName ? s.persistedFileName : "Restored Audio",
                    contentType: typeof s.persistedContentType === "string" && s.persistedContentType ? s.persistedContentType : "audio/mpeg",
                  });
                }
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
            restoredMedia={persistedMedia}
            onSelectFile={(file) => {
              setSelectedFile(file);
              if (file) {
                setPersistedMedia(null);
              } else {
                setPersistedMedia(null);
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
            autoDucking={autoDucking}
            onAutoDuckingChange={setAutoDucking}
            duckingStrength={duckingStrength}
            onDuckingStrengthChange={setDuckingStrength}
            visualTheme={visualTheme}
            onVisualThemeChange={(t) => updateVisualStyle({ visualTheme: t })}
            editorialTranscript={editorialTranscript}
            hasUserEditedTranscript={hasUserEditedTranscript}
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
