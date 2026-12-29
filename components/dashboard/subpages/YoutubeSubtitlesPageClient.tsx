"use client";
import { getAuthHeaders } from "@/lib/auth/getAuthHeaders";
import { toast } from "sonner";

import React, { useState, useEffect, useRef } from "react";
import Link from "next/link";
import StudioHeader from "@/components/dashboard/shared/StudioHeader";
import { useRouter } from "next/navigation";
import BrandLogo from "@/components/brand/BrandLogo";
import { YoutubeSubtitlesStudio } from "@/components/dashboard/YoutubeSubtitlesStudio";
import InteractiveRenderEngine from "@/components/render/InteractiveRenderEngine";
import { MainPipelineCancelModal, MainPipelineDraftBanner, useMainPipeline } from "@/components/dashboard/main-pipeline";
import { ArrowLeft, Loader2 } from "lucide-react";
import type { DraftPayload } from "@/lib/hooks/useProjectDraft";
import {
  DurationWindowModal,
  probeLocalMediaDurationSeconds,
} from "@/components/dashboard/shared/DurationWindowModal";


type JobStatus = {
  state: "idle" | "uploading" | "starting" | "rendering" | "ready" | "error";
  message?: string;
  progress?: number;
  outputFile?: string;
  renderId?: string;
  bucketName?: string;
  title?: string;
};

type RecentRender = {
  id: string;
  title: string;
  mode: string;
  outputFile: string;
  createdAt: number;
  expiresAt: number;
};

export default function YoutubeSubtitlesPageClient() {
  const router = useRouter();
  const [removeAiWatermark, setRemoveAiWatermark] = useState<boolean>(true);

  // Studio configuration states
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [importedMediaKey, setImportedMediaKey] = useState<string>("");
  const [selectedStartSeconds, setSelectedStartSeconds] = useState<number>(0);
  const [selectedEndSeconds, setSelectedEndSeconds] = useState<number | undefined>(undefined);
  const [durationModalFile, setDurationModalFile] = useState<File | null>(null);
  const [durationModalTotal, setDurationModalTotal] = useState<number>(0);

  const handleFileSelected = async (file: File | null) => {
    if (!file) {
      setSelectedFile(null);
      setSelectedStartSeconds(0);
      setSelectedEndSeconds(undefined);
      return;
    }
    const dur = await probeLocalMediaDurationSeconds(file);
    if (dur > 300) {
      setDurationModalFile(file);
      setDurationModalTotal(dur);
      return;
    }
    setSelectedStartSeconds(0);
    setSelectedEndSeconds(dur > 0 ? dur : undefined);
    setSelectedFile(file);
  };
  const [topicTitle, setTopicTitle] = useState("");
  const [youtubeSubtitleSafeZone, setYoutubeSubtitleSafeZone] = useState<"standard" | "scrubber" | "high">("scrubber");
  const [youtubeSubtitleCase, setYoutubeSubtitleCase] = useState<"natural" | "uppercase">("natural");

  // Job, billing and render history
  const [jobStatus, setJobStatus] = useState<JobStatus>({ state: "idle" });

  type YoutubeDraftState = {
    topicTitle: string;
    captionStyle: string;
    captionPosition: "top" | "center" | "bottom";
    captionFontSize: "small" | "medium" | "large" | "xlarge";
    youtubeSubtitleSafeZone: "standard" | "scrubber" | "high";
    youtubeSubtitleCase: "natural" | "uppercase";
    selectedBgmTrackId: string;
    selectedBgmUrl: string;
    bgmVolume: number;
    removeAiWatermark: boolean;
  };

  const {
    user,
    authLoading,
    entitlement: billingEntitlement,
    uploadMedia,
    transcribeMedia,
    computeFileFingerprint,
    draft,
    audio,
    updateAudio,
    captions,
    updateCaptions,
    showCancelModal,
    setShowCancelModal,
    isCancelling,
    confirmCancelRender,
  } = useMainPipeline<YoutubeDraftState>({
    mode: "youtubeSubtitleGenerator",
    initialAudio: { bgmTrackId: "none", bgmUrl: "", bgmVolume: 0 },
    initialCaptions: { captionStyle: "glow-viral", captionPosition: "bottom", captionFontSize: "large" },
    draft: {
      step: 1,
      title: topicTitle || undefined,
      enabled: jobStatus.state === "idle",
      state: {
        topicTitle,
        captionStyle: "glow-viral",
        captionPosition: "bottom",
        captionFontSize: "large",
        youtubeSubtitleSafeZone,
        youtubeSubtitleCase,
        selectedBgmTrackId: "none",
        selectedBgmUrl: "",
        bgmVolume: 0,
        removeAiWatermark,
      },
    },
  });
  const { captionStyle, captionPosition, captionFontSize } = captions;
  const { bgmTrackId: selectedBgmTrackId, bgmUrl: selectedBgmUrl, bgmVolume } = audio;

  const handleRestoreDraft = (d: DraftPayload<YoutubeDraftState>) => {
    const s = d.state;
    if (typeof s.topicTitle === "string") setTopicTitle(s.topicTitle);
    if (typeof s.captionStyle === "string") updateCaptions({ captionStyle: s.captionStyle });
    if (s.captionPosition) updateCaptions({ captionPosition: s.captionPosition });
    if (s.captionFontSize) updateCaptions({ captionFontSize: s.captionFontSize });
    if (s.youtubeSubtitleSafeZone) setYoutubeSubtitleSafeZone(s.youtubeSubtitleSafeZone);
    if (s.youtubeSubtitleCase) setYoutubeSubtitleCase(s.youtubeSubtitleCase);
    if (typeof s.selectedBgmTrackId === "string") updateAudio({ bgmTrackId: s.selectedBgmTrackId });
    if (typeof s.selectedBgmUrl === "string") updateAudio({ bgmUrl: s.selectedBgmUrl });
    if (typeof s.bgmVolume === "number") updateAudio({ bgmVolume: s.bgmVolume });
    if (typeof s.removeAiWatermark === "boolean") setRemoveAiWatermark(s.removeAiWatermark);
    draft.dismissDraftPrompt();
  };
  // Transcription states
  const [isTranscribing, setIsTranscribing] = useState(false);
  const [editedTranscript, setEditedTranscript] = useState<string>("");
  const [previewCaptions, setPreviewCaptions] = useState<Array<{ start: number; end: number; text: string }> | null>(null);

  const renderRequestInFlightRef = useRef(false);
  const pollIntervalRef = useRef<NodeJS.Timeout | null>(null);

  // 1. Auth check
  // 1. Auto-transcribe media on file selection
  useEffect(() => {
    if (!selectedFile) {
      setEditedTranscript("");
      setPreviewCaptions(null);
      return;
    }

    async function autoTranscribe() {
      if (!selectedFile) return;
      setIsTranscribing(true);
      try {
        const audioFingerprint = await computeFileFingerprint(selectedFile);
        const uploaded = await uploadMedia(selectedFile);
        const transcribeData = await transcribeMedia({
          mediaKey: uploaded.key,
          fileName: selectedFile.name,
          audioFingerprint,
        });
        if (transcribeData.transcript) {
          setEditedTranscript(transcribeData.transcript);
        }
        if (transcribeData.segments) {
          setPreviewCaptions(transcribeData.segments);
        }
      } catch (err: any) {
        console.warn("Auto transcribe notice:", err?.message);
      } finally {
        setIsTranscribing(false);
      }
    }

    autoTranscribe();
  }, [selectedFile, user?.id, removeAiWatermark]);

  // Start Render Handler
  const handleStartRender = async (overridePayload?: any) => {
    if (!user) {
      router.push("/login?returnUrl=/dashboard/youtube-subtitles");
      return;
    }
    if (!selectedFile && !importedMediaKey) {
      toast.error("Please upload a 16:9 video file first.");
      return;
    }
    if (renderRequestInFlightRef.current) return;
    renderRequestInFlightRef.current = true;

    try {
      setJobStatus({
        state: "uploading",
        message: "Uploading 16:9 widescreen video to cloud storage...",
        progress: 0.1,
      });

      const mediaKey = importedMediaKey || (await uploadMedia(selectedFile!)).key;
      const plannedTitle = topicTitle || selectedFile?.name.replace(/\.[^/.]+$/, "") || "Imported Social Video";
      const isAudio = !selectedFile || selectedFile.type.startsWith("audio/") || /\.(mp3|wav|m4a|aac)$/i.test(selectedFile.name);

      const jobResponse = await fetch("/api/videos/jobs", {
        method: "POST",
        headers: { "Content-Type": "application/json", ...(await getAuthHeaders()) },
        body: JSON.stringify({
          mediaKey,
          fileName: selectedFile?.name || `${plannedTitle}.mp3`,
          contentType: selectedFile?.type || (isAudio ? "audio/mpeg" : "video/mp4"),
          mediaType: isAudio ? "audio" : "video",
          mode: "youtubeSubtitleGenerator",
          topicTitle: plannedTitle,
          userId: user.id,
          userEmail: user.email || undefined,
          captionStyle: overridePayload?.captionStyle || captionStyle,
          captionPosition: overridePayload?.captionPosition || captionPosition,
          captionFontSize: overridePayload?.captionFontSize || captionFontSize,
          youtubeSubtitleSafeZone: overridePayload?.youtubeSubtitleSafeZone || youtubeSubtitleSafeZone,
          youtubeSubtitleCase: overridePayload?.youtubeSubtitleCase || youtubeSubtitleCase,
          removeAiWatermark: Boolean(removeAiWatermark),
          bgmUrl: selectedBgmUrl || undefined,
          bgmVolume: overridePayload?.bgmVolume ?? bgmVolume,
          selectedStartSeconds,
          selectedEndSeconds,
          aspectRatio: "16:9",
          mediaAspect: "landscape",
        }),
      });

      const jobPayload = await jobResponse.json().catch(() => ({}));
      if (!jobResponse.ok || !jobPayload.ok) {
        throw new Error(jobPayload.error || "Failed to start YouTube Subtitle render job.");
      }

      const jobId = jobPayload.jobId;
      const renderId = jobPayload.renderId;
      const bucketName = jobPayload.bucketName;

      setJobStatus({
        state: "rendering",
        message: "Burning 16:9 broadcast subtitles into 1080p Full HD video...",
        progress: 0.35,
        renderId,
        bucketName,
        title: plannedTitle,
      });

      let attempts = 0;
      const MAX_ATTEMPTS = 600;

      pollIntervalRef.current = setInterval(async () => {
        attempts++;
        if (attempts > MAX_ATTEMPTS) {
          if (pollIntervalRef.current) clearInterval(pollIntervalRef.current);
          renderRequestInFlightRef.current = false;
          setJobStatus({
            state: "error",
            message: "Render took longer than usual. Please check your Projects shortly.",
          });
          return;
        }

        try {
          const statusRes = await fetch(`/api/videos/jobs/status?jobId=${encodeURIComponent(jobId)}&renderId=${encodeURIComponent(
              renderId
            )}&bucketName=${encodeURIComponent(bucketName || "")}&userId=${encodeURIComponent(
              user.id
            )}&title=${encodeURIComponent(plannedTitle)}&mode=youtubeSubtitleGenerator`, { headers: await getAuthHeaders() });
          const statusPayload = await statusRes.json().catch(() => ({}));
          if (statusPayload.state === "cancelled") {
            setJobStatus({ state: "idle", message: statusPayload.message || "Render cancelled." });
            return;
          }

          if (statusPayload.ok) {
            const serverState = statusPayload.state;
            const currentProgress =
              typeof statusPayload.progress === "number" ? statusPayload.progress : 0.45;

            const isRenderComplete =
              (serverState === "ready" || serverState === "done" || Boolean(statusPayload.done)) &&
              Boolean(statusPayload.outputFile);

            if (isRenderComplete) {
              if (pollIntervalRef.current) clearInterval(pollIntervalRef.current);
              renderRequestInFlightRef.current = false;

              setJobStatus({
                state: "ready",
                message: "16:9 Widescreen video with burnt-in broadcast captions ready!",
                progress: 1,
                outputFile: statusPayload.outputFile,
                renderId,
                bucketName,
                title: plannedTitle,
              });

              fetch("/api/videos/history", {
        method: "POST",
        headers: { "Content-Type": "application/json", ...(await getAuthHeaders()) },
                body: JSON.stringify({
                  userId: user.id,
                  renderId,
                  bucketName,
                  mode: "youtubeSubtitleGenerator",
                  title: plannedTitle,
                  outputFile: statusPayload.outputFile,
                  createdAt: new Date().toISOString(),
                  expiresAt: new Date(Date.now() + 48 * 60 * 60 * 1000).toISOString(),
                }),
              }).catch((e) => console.warn("Could not save history:", e));
            } else if (serverState === "error") {
              if (pollIntervalRef.current) clearInterval(pollIntervalRef.current);
              renderRequestInFlightRef.current = false;
              setJobStatus({
                state: "error",
                message: statusPayload.message || "YouTube Subtitle render failed.",
              });
            } else {
              setJobStatus((prev) => ({
                ...prev,
                state: "rendering",
                message: statusPayload.message || "Remotion is rendering 1080p subtitle frames...",
                progress: Math.max(prev.progress || 0.35, currentProgress),
              }));
            }
          }
        } catch (pollErr) {
          console.warn("[YoutubeSubtitles] Polling error:", pollErr);
        }
      }, 3000);
    } catch (err: any) {
      renderRequestInFlightRef.current = false;
      setJobStatus({
        state: "error",
        message: err?.message || "Failed to submit YouTube Subtitle job.",
      });
    }
  };

  const handleCancelRender = async () => {
    if (!jobStatus.renderId) return;
    await confirmCancelRender({
      renderId: jobStatus.renderId,
      bucketName: jobStatus.bucketName,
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
        <Loader2 className="h-8 w-8 animate-spin text-orange-500" />
        <p className="text-sm font-semibold text-slate-800">Loading YouTube Subtitles Studio...</p>
      </div>
    );
  }

  return (
    <div className="h-dvh bg-white text-slate-900 flex flex-col selection:bg-orange-500/20 selection:text-orange-600 overflow-hidden font-sans">
      {/* Top Navigation Bar (Clean White Surface - Full Bleed, matching Image to Video AI) */}
      <StudioHeader
        studioName="YouTube Subtitles Generator"
        aspectRatioLabel="16:9 Cinema"
        badgeLabel="1 Credit / min"
        alternateFormat={{
          label: "Switch to 9:16 Shorts",
          href: "/dashboard/auto-caption",
        }}
        userRemainingCredits={billingEntitlement?.usage?.remaining ?? 0}
        isWorking={Boolean(jobStatus.state !== 'idle' && jobStatus.state !== 'ready')}
      />

      {/* Main Canvas - Full Screen Fluid Workspace */}
      <main className="flex-1 w-full overflow-hidden flex flex-col">
        <div className="px-4 pt-2 space-y-2">
          <MainPipelineDraftBanner
            pendingDraft={draft.pendingDraft}
            saveStatus={draft.saveStatus}
            lastSavedAt={draft.lastSavedAt}
            onRestore={handleRestoreDraft}
            onDiscard={draft.clearDraft}
          />
        </div>
        {jobStatus.state !== "idle" ? (
          <div className="max-w-4xl mx-auto py-6 px-4 overflow-y-auto w-full">
            <InteractiveRenderEngine
              mode="youtubeSubtitleGenerator"
              status={{
                state: jobStatus.state === "uploading" ? "uploading" : jobStatus.state === "starting" ? "starting" : jobStatus.state === "rendering" ? "rendering" : jobStatus.state === "ready" ? "ready" : "error",
                message: jobStatus.message || "Burning 16:9 broadcast subtitles...",
                progress: jobStatus.progress,
                outputFile: jobStatus.outputFile,
                title: jobStatus.title || topicTitle || selectedFile?.name?.replace(/\.[^/.]+$/, "") || "YouTube Subtitled Video",
              }}
              title={jobStatus.title || topicTitle || (selectedFile?.name ? selectedFile.name.replace(/\.[^/.]+$/, "") : "") || "YouTube Subtitled Video"}
              fileName={selectedFile?.name}
              onRetry={() => handleStartRender()}
              onReset={() => {
                setSelectedFile(null);
                setJobStatus({ state: "idle" });
              }}
              onCancel={() => setShowCancelModal(true)}
            />
          </div>
        ) : (
          <YoutubeSubtitlesStudio
            selectedFile={selectedFile}
            onSelectFile={handleFileSelected}
            topicTitle={topicTitle}
            onTopicTitleChange={setTopicTitle}
            captionStyle={captionStyle}
            onCaptionStyleChange={(s) => updateCaptions({ captionStyle: s })}
            captionPosition={captionPosition}
            onCaptionPositionChange={(p) => updateCaptions({ captionPosition: p })}
            captionFontSize={captionFontSize}
            onCaptionFontSizeChange={(fs) => updateCaptions({ captionFontSize: fs })}
            youtubeSubtitleSafeZone={youtubeSubtitleSafeZone}
            onYoutubeSubtitleSafeZoneChange={setYoutubeSubtitleSafeZone}
            youtubeSubtitleCase={youtubeSubtitleCase}
            onYoutubeSubtitleCaseChange={setYoutubeSubtitleCase}
            selectedBgmTrackId={selectedBgmTrackId}
            onBgmTrackSelect={(trackId, url) => {
              updateAudio({ bgmTrackId: trackId, bgmUrl: url });
            }}
            bgmVolume={bgmVolume}
            onBgmVolumeChange={(v) => updateAudio({ bgmVolume: v })}
            onGenerate={handleStartRender}
            isGenerating={false}
            removeAiWatermark={removeAiWatermark}
            onRemoveAiWatermarkChange={setRemoveAiWatermark}
            editedTranscript={editedTranscript}
            onEditedTranscriptChange={setEditedTranscript}
            previewCaptions={previewCaptions}
            isTranscribing={isTranscribing}
          />
        )}
      </main>

      <MainPipelineCancelModal
        open={showCancelModal}
        isCancelling={isCancelling}
        title="Cancel Subtitle Generation?"
        continueLabel="Keep Rendering"
        onClose={() => setShowCancelModal(false)}
        onConfirm={handleCancelRender}
      />

      <DurationWindowModal
        open={Boolean(durationModalFile)}
        fileName={durationModalFile?.name || ""}
        totalDurationSeconds={durationModalTotal}
        maxWindowSeconds={300}
        studioLabel="YouTube Subtitles (16:9)"
        onConfirmWindow={(startSec, endSec) => {
          setSelectedStartSeconds(startSec);
          setSelectedEndSeconds(endSec);
          setSelectedFile(durationModalFile);
          setDurationModalFile(null);
        }}
        onUploadShorter={() => {
          setDurationModalFile(null);
          setSelectedFile(null);
        }}
        onClose={() => setDurationModalFile(null)}
      />
    </div>
  );
}
