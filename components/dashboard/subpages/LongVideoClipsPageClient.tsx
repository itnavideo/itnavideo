"use client";
import { getAuthHeaders } from "@/lib/auth/getAuthHeaders";
import { toast } from "sonner";

import React, { useState, useEffect, useRef } from "react";
import Link from "next/link";
import StudioHeader from "@/components/dashboard/shared/StudioHeader";
import { useRouter } from "next/navigation";
import BrandLogo from "@/components/brand/BrandLogo";
import { LongVideoClipsStudio } from "@/components/dashboard/LongVideoClipsStudio";
import InteractiveRenderEngine from "@/components/render/InteractiveRenderEngine";
import { FeaturePaywall } from "@/components/dashboard/FeaturePaywall";
import { MainPipelineCancelModal, useMainPipeline } from "@/components/dashboard/main-pipeline";
import { ArrowLeft, Loader2 } from "lucide-react";

type ClipStatus = {
  clipIndex: number;
  renderId: string;
  bucketName: string;
  outName: string;
  startSeconds: number;
  endSeconds: number;
  title: string;
  durationSeconds: number;
  headline?: string;
  viralityScore?: number;
  viralityGrade?: string;
  whyItWorks?: string;
  status: "rendering" | "done" | "failed";
  outputFile?: string;
};

type JobStatus = {
  state: "idle" | "uploading" | "starting" | "rendering" | "ready" | "error";
  message?: string;
  progress?: number;
  clips?: ClipStatus[];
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

export default function LongVideoClipsPage() {
  const router = useRouter();
  const {
    user,
    authLoading,
    entitlement: billingEntitlement,
    isLocked,
    refreshEntitlement,
    uploadMedia,
    audio,
    updateAudio,
    uploadCustomBgm,
    captions,
    updateCaptions,
    removeAiWatermark,
    setRemoveAiWatermark,
    probeMedia,
    addRecentRender,
    showCancelModal,
    setShowCancelModal,
    isCancelling,
    confirmCancelRender,
  } = useMainPipeline({
    mode: "longVideoClips",
    initialRemoveAiWatermark: true,
    recentRendersStorageKey: "itnavideo_clips_projects",
  });

  // Clips form states
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [layoutMode, setLayoutMode] = useState<"auto-speaker" | "split-screen" | "fit-widescreen">("auto-speaker");
  const [clipCount, setClipCount] = useState<number>(3);
  const [clipDuration, setClipDuration] = useState<"auto" | "under-30" | "30-60" | "60-90">("30-60");
  const [clipsHookStrategy, setClipsHookStrategy] = useState<"auto" | "high-energy" | "actionable" | "story">("auto");
  const { captionsEnabled: enableClipsCaptions, captionStyle } = captions;

  // BGM, SFX & Editorial states
  const { bgmTrackId, bgmVolume, customBgmFile, enableSfx } = audio;
  const [editorialTranscript, setEditorialTranscript] = useState<string>("");

  // Media metadata
  const [mediaDurationSeconds, setMediaDurationSeconds] = useState<number>(0);

  // Job & render states
  const [jobStatus, setJobStatus] = useState<JobStatus>({ state: "idle" });
  const [isSubmitting, setIsSubmitting] = useState(false);

  const renderRequestInFlightRef = useRef(false);
  const pollIntervalRef = useRef<NodeJS.Timeout | null>(null);

  // Load duration when selected via Main Pipeline
  useEffect(() => {
    let active = true;
    if (!selectedFile) {
      Promise.resolve().then(() => {
        if (active) setMediaDurationSeconds(0);
      });
      return () => {
        active = false;
      };
    }
    probeMedia(selectedFile).then((meta) => {
      if (active) setMediaDurationSeconds(meta.durationSeconds);
    });
    return () => {
      active = false;
    };
  }, [probeMedia, selectedFile]);

  const handleStartRender = async () => {
    if (!user) {
      router.push("/login?returnUrl=/dashboard/long-video-clips");
      return;
    }
    if (!selectedFile) {
      toast.error("Please upload a video file first.");
      return;
    }
    if (renderRequestInFlightRef.current) return;
    renderRequestInFlightRef.current = true;
    setIsSubmitting(true);

    try {
      setJobStatus({
        state: "uploading",
        message: "Uploading source video securely to cloud storage (0%)...",
        progress: 0.10,
      });

      const mediaKey = (
        await uploadMedia(selectedFile, (percent) => {
          const calculatedProgress = 0.10 + Math.round((percent / 100) * 20) / 100;
          setJobStatus({
            state: "uploading",
            message: `Uploading source video securely to cloud storage (${percent}%)...`,
            progress: calculatedProgress,
          });
        })
      ).key;

      const customBgmKey = (await uploadCustomBgm()) || "";

      setJobStatus({
        state: "starting",
        message: "Aligning speech recognition & face tracking parameters...",
        progress: 0.25,
      });

      const plannedTitle = selectedFile.name.replace(/\.[^/.]+$/, "");

      const jobResponse = await fetch("/api/videos/jobs", {
        method: "POST",
        headers: { "Content-Type": "application/json", ...(await getAuthHeaders()) },
        body: JSON.stringify({
          mediaKey,
          fileName: selectedFile.name,
          contentType: selectedFile.type || "video/mp4",
          mediaType: "video",
          mode: "longVideoClips",
          removeAiWatermark: Boolean(removeAiWatermark),
          topicTitle: plannedTitle,
          userId: user.id,
          userEmail: user.email || undefined,
          layoutMode,
          clipCount,
          clipDuration,
          enableSfx,
          bgmTrackId,
          bgmVolume,
          customBgmUrl: customBgmKey || undefined,
          editorialTranscript: editorialTranscript.trim() || undefined,
          enableCaptions: enableClipsCaptions,
          captionStyle,
          aspectRatio: "9:16",
          clipsAspectRatio: "9:16",
          clipsHookStrategy,
          durationSeconds: mediaDurationSeconds || 300,
          sourceDurationSeconds: mediaDurationSeconds || 300,
          mediaAspect: "portrait",
        }),
      });

      const jobPayload = await jobResponse.json().catch(() => ({}));
      if (!jobResponse.ok || !jobPayload.ok) {
        throw new Error(jobPayload.error || "Failed to start Video Clips job.");
      }

      const initialClips = jobPayload.clips;
      if (!Array.isArray(initialClips) || initialClips.length === 0) {
        throw new Error("No clips returned by video analyzer engine.");
      }

      let activeClips: ClipStatus[] = initialClips.map((c) => ({
        ...c,
        status: "rendering",
        outputFile: undefined,
      }));

      setJobStatus({
        state: "rendering",
        message: `Extracting and rendering ${activeClips.length} clips in parallel...`,
        progress: 0.40,
        clips: activeClips,
        title: plannedTitle,
      });

      let attempts = 0;
      const MAX_ATTEMPTS = 150;
      let consecutiveErrors = 0;

      pollIntervalRef.current = setInterval(async () => {
        attempts++;
        if (attempts > MAX_ATTEMPTS) {
          if (pollIntervalRef.current) clearInterval(pollIntervalRef.current);
          renderRequestInFlightRef.current = false;
          setIsSubmitting(false);
          setJobStatus({
            state: "error",
            message: "Clips rendering timed out. Please check back shortly.",
          });
          return;
        }

        const allDoneOrFailed = activeClips.every(
          (c) => c.status === "done" || c.status === "failed"
        );
        if (allDoneOrFailed) {
          if (pollIntervalRef.current) clearInterval(pollIntervalRef.current);
          renderRequestInFlightRef.current = false;
          setIsSubmitting(false);

          const successfulClips = activeClips.filter((c) => c.status === "done");
          if (successfulClips.length === 0) {
            setJobStatus({
              state: "error",
              message: "All clip renderings failed. Please try again.",
              clips: activeClips,
              title: plannedTitle,
            });
          } else {
            setJobStatus({
              state: "ready",
              message: `Successfully generated ${successfulClips.length} high-quality viral clips!`,
              progress: 1,
              clips: activeClips,
              outputFile: successfulClips[0].outputFile,
              title: plannedTitle,
            });

            void refreshEntitlement();
          }
          return;
        }

        let updated = false;

        for (const clip of activeClips) {
          if (clip.status !== "rendering") continue;

          try {
            const statusParams = new URLSearchParams({
              renderId: clip.renderId,
              bucketName: clip.bucketName,
              userId: user.id,
              mode: "longVideoClips",
              title: clip.title,
            });

            const response = await fetch(`/api/videos/jobs/status?${statusParams.toString()}`, { headers: await getAuthHeaders() });
            const status = await response.json().catch(() => ({}));
            if (status.state === "cancelled") {
              setJobStatus({ state: "idle", message: status.message || "Render cancelled." });
              return;
            }

            if (!response.ok || !status.ok || status.state === "error" || (status.done && status.errors?.length)) {
              clip.status = "failed";
              updated = true;
            } else if (status.done && status.outputFile) {
              clip.status = "done";
              clip.outputFile = status.outputFile;
              updated = true;

              const finishedRender: RecentRender = {
                id: clip.renderId,
                title: clip.title,
                mode: "longVideoClips",
                outputFile: status.outputFile,
                createdAt: Date.now(),
                expiresAt: Date.now() + 48 * 60 * 60 * 1000,
              };

              addRecentRender(finishedRender);
            }
            consecutiveErrors = 0;
          } catch (error) {
            consecutiveErrors += 1;
            if (consecutiveErrors >= 10) {
              if (pollIntervalRef.current) clearInterval(pollIntervalRef.current);
              renderRequestInFlightRef.current = false;
              setIsSubmitting(false);
              setJobStatus({
                state: "error",
                message: "Lost connection to the rendering server.",
                clips: activeClips,
                title: plannedTitle,
              });
              return;
            }
          }
        }

        if (updated) {
          const completedCount = activeClips.filter((c) => c.status === "done").length;
          const failedCount = activeClips.filter((c) => c.status === "failed").length;
          const progressEst = 0.40 + (completedCount / activeClips.length) * 0.55;

          setJobStatus({
            state: "rendering",
            message: `Rendering clips: ${completedCount} ready, ${failedCount} failed, ${activeClips.length - completedCount - failedCount} remaining...`,
            progress: progressEst,
            clips: [...activeClips],
            title: plannedTitle,
          });
        }
      }, 3500);

    } catch (err: any) {
      renderRequestInFlightRef.current = false;
      setIsSubmitting(false);
      setJobStatus({
        state: "error",
        message: err?.message || "Failed to submit clips extraction job.",
      });
    }
  };

  const handleCancelRender = async () => {
    await confirmCancelRender({
      onAfterCancel: () => {
        if (pollIntervalRef.current) clearInterval(pollIntervalRef.current);
        renderRequestInFlightRef.current = false;
        setIsSubmitting(false);
        setJobStatus({ state: "idle" });
      },
    });
  };

  if (authLoading) {
    return (
      <div className="min-h-screen bg-white flex flex-col items-center justify-center text-slate-500 gap-3">
        <Loader2 className="h-8 w-8 animate-spin text-orange-500" />
        <p className="text-sm font-semibold text-slate-800">Loading Long Video to Shorts Studio...</p>
      </div>
    );
  }

  return (
    <div className="h-dvh bg-white text-slate-900 flex flex-col selection:bg-orange-500/20 selection:text-orange-600 overflow-hidden font-sans">
      {/* Top Navigation Bar (Clean White Surface - Full Bleed, matching Image to Video AI) */}
      <StudioHeader
        studioName="Long Video to Clips"
        aspectRatioLabel="9:16 Shorts"
        badgeLabel="AI Hook Cutter"
        userRemainingCredits={billingEntitlement?.usage?.remaining ?? 0}
        isWorking={Boolean(jobStatus.state !== 'idle' && jobStatus.state !== 'ready')}
      />

      {/* Main Canvas - Full Screen Fluid Workspace */}
      <main className="flex-1 w-full overflow-hidden flex flex-col">
        {billingEntitlement && isLocked ? (
          <FeaturePaywall featureName="Long Video to Clips" description="Extract viral 9:16 short clips from long videos. Upgrade to access Long Video Clips." />
        ) : jobStatus.state !== "idle" ? (
          <div className="max-w-4xl mx-auto py-6 px-4 overflow-y-auto w-full">
            <InteractiveRenderEngine
              mode="longVideoClips"
              status={{
                state: jobStatus.state as any,
                message: jobStatus.message || "Extracting viral shorts...",
                progress: jobStatus.progress,
                outputFile: jobStatus.outputFile,
                title: jobStatus.title || selectedFile?.name?.replace(/\.[^/.]+$/, "") || "Long Video to Shorts",
                clips: jobStatus.clips,
              }}
              title={jobStatus.title || selectedFile?.name?.replace(/\.[^/.]+$/, "") || "Long Video to Shorts"}
              fileName={selectedFile?.name}
              onRetry={() => handleStartRender()}
              onReset={() => {
                setSelectedFile(null);
                setIsSubmitting(false);
                setJobStatus({ state: "idle" });
              }}
              onCancel={() => setShowCancelModal(true)}
            />
          </div>
        ) : (
          <LongVideoClipsStudio
            selectedFile={selectedFile}
            onSelectFile={setSelectedFile}
            clipCount={clipCount}
            onClipCountChange={setClipCount}
            clipDuration={clipDuration}
            onClipDurationChange={setClipDuration}
            clipsHookStrategy={clipsHookStrategy}
            onClipsHookStrategyChange={setClipsHookStrategy}
            layoutMode={layoutMode}
            onLayoutModeChange={setLayoutMode}
            enableCaptions={enableClipsCaptions}
            onEnableCaptionsChange={(v) => updateCaptions({ captionsEnabled: v })}
            captionStyle={captionStyle}
            onCaptionStyleChange={(s) => updateCaptions({ captionStyle: s })}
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
            onGenerate={handleStartRender}
            isGenerating={isSubmitting || jobStatus.state !== "idle"}
            renderedVideoUrl={jobStatus.outputFile}
            removeAiWatermark={removeAiWatermark}
            onRemoveAiWatermarkChange={setRemoveAiWatermark}
          />
        )}
      </main>

      <MainPipelineCancelModal
        open={showCancelModal}
        isCancelling={isCancelling}
        title="Cancel Active Extraction?"
        description="Are you sure you want to stop this extraction process? Progress will be lost."
        continueLabel="Continue Extraction"
        onClose={() => setShowCancelModal(false)}
        onConfirm={handleCancelRender}
      />
    </div>
  );
}
