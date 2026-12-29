"use client";
import { getAuthHeaders } from "@/lib/auth/getAuthHeaders";
import { toast } from "sonner";

import React, { useState, useEffect, useRef } from "react";
import Link from "next/link";
import StudioHeader from "@/components/dashboard/shared/StudioHeader";
import { useRouter } from "next/navigation";
import BrandLogo from "@/components/brand/BrandLogo";
import {
  TalkingHeadVideoStudio,
  type UploadedMediaItem,
  type UploadedLayerItem,
  type ArrowCalloutConfig,
  type EquationFormulaConfig,
  type ComparisonBannerConfig,
} from "@/components/dashboard/TalkingHeadVideoStudio";
import { ArrowLeft, Sparkles, Zap, Film, Loader2 } from "lucide-react";
import InteractiveRenderEngine from "@/components/render/InteractiveRenderEngine";
import { FeaturePaywall } from "@/components/dashboard/FeaturePaywall";
import { useMainPipeline } from "@/components/dashboard/main-pipeline";
import {
  type AssetUsageMode,
  toBackendAssetMode,
  allowsCustomUploads,
} from "@/components/dashboard/shared/AssetUsageSelector";
import {
  buildFacecamVisualBeats,
  type FacecamVisualBeat,
} from "@/services/ai/facecamBeatPlanner";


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

export default function TalkingHeadVideoPageClient() {
  const router = useRouter();
  const {
    user,
    authLoading,
    entitlement: billingEntitlement,
    isLocked,
    uploadMedia,
    audio,
    updateAudio,
    uploadCustomBgm,
    captions,
    updateCaptions,
  } = useMainPipeline({
    mode: "talkingHeadVideo",
    initialCaptions: { captionStyle: "glow-viral" },
  });

  // Studio form states
  const [primaryMediaList, setPrimaryMediaList] = useState<UploadedMediaItem[]>([]);
  const [overlayLayerList, setOverlayLayerList] = useState<UploadedLayerItem[]>([]);
  const [assetUsageMode, setAssetUsageMode] = useState<AssetUsageMode>("hybrid");
  const [videoTitle, setVideoTitle] = useState("");
  const [silenceJumpCuts, setSilenceJumpCuts] = useState(true);
  const [silenceSensitivity, setSilenceSensitivity] = useState<"tight" | "normal" | "gentle">("normal");
  const [smartPunchIns, setSmartPunchIns] = useState(true);
  const [punchInIntensity, setPunchInIntensity] = useState<"subtle" | "medium" | "dramatic">("medium");
  const { captionStyle } = captions;
  const { bgmTrackId, bgmVolume, customBgmFile, enableSfx } = audio;
  const [editorialTranscript, setEditorialTranscript] = useState("");
  const [removeAiWatermark, setRemoveAiWatermark] = useState<boolean>(true);
  const [creatorStyle, setCreatorStyle] = useState<string>("");
  const [facecamBeats, setFacecamBeats] = useState<FacecamVisualBeat[]>([]);
  const [isPlanningBeats, setIsPlanningBeats] = useState<boolean>(false);
  const [planningBeatsError, setPlanningBeatsError] = useState<string | null>(null);
  const cachedMediaKeyRef = useRef<{ sig: string; key: string } | null>(null);

  // Visual Callout States
  const [curvedArrowConfig, setCurvedArrowConfig] = useState<ArrowCalloutConfig>({
    enabled: false,
    label: "KEY EVIDENCE",
    direction: "down-left",
    color: "#EF4444",
    atSeconds: 4,
    durationSeconds: 3.5,
  });

  const [equationFormulaConfig, setEquationFormulaConfig] = useState<EquationFormulaConfig>({
    enabled: false,
    step1: { value: "1,000 VIEWS", label: "TRAFFIC", accentColor: "#38BDF8" },
    operator1: "×",
    step2: { value: "$5 RPM", label: "MONETIZATION", accentColor: "#FACC15" },
    operator2: "=",
    result: { value: "$5,000", label: "TOTAL PROFIT", accentColor: "#22C55E" },
    atSeconds: 6,
    durationSeconds: 5,
  });

  const [comparisonBannerConfig, setComparisonBannerConfig] = useState<ComparisonBannerConfig>({
    enabled: false,
    left: { tag: "STANDARD", title: "Raw Takes", description: "Dead silence & shaky pacing", isWinner: false },
    right: { tag: "PRO POLISHED", title: "Itnavideo AI", description: "Tight cuts, punch-ins & 1080p", isWinner: true },
    atSeconds: 10,
    durationSeconds: 5,
  });

  // Job & render states
  const [jobStatus, setJobStatus] = useState<JobStatus>({ state: "idle" });
  const [isSubmitting, setIsSubmitting] = useState(false);

  const renderRequestInFlightRef = useRef(false);

  // Duration detection for first primary video
  useEffect(() => {
    if (primaryMediaList.length > 0 && primaryMediaList[0].type === "video") {
      const first = primaryMediaList[0];
      if (!first.durationSeconds) {
        const tempVideo = document.createElement("video");
        tempVideo.preload = "metadata";
        tempVideo.onloadedmetadata = () => {
          if (tempVideo.duration && Number.isFinite(tempVideo.duration)) {
            setPrimaryMediaList((prev) =>
              prev.map((m) => (m.id === first.id ? { ...m, durationSeconds: Math.round(tempVideo.duration) } : m))
            );
          }
        };
        tempVideo.src = first.previewUrl;
      }
    }
  }, [primaryMediaList]);

  const handlePlanFacecamBeats = async (
    targetItem?: UploadedMediaItem,
    creatorStyleOverride?: string
  ): Promise<FacecamVisualBeat[]> => {
    const firstMedia = targetItem || primaryMediaList[0];
    if (!firstMedia) return [];
    if (!user) {
      router.push("/login?returnUrl=/dashboard/talking-head-video");
      return [];
    }

    setIsPlanningBeats(true);
    setPlanningBeatsError(null);
    try {
      const sig = `${firstMedia.file.name}:${firstMedia.file.size}:${firstMedia.file.lastModified}`;
      let mediaKey =
        cachedMediaKeyRef.current?.sig === sig ? cachedMediaKeyRef.current.key : "";
      if (!mediaKey) {
        mediaKey = (await uploadMedia(firstMedia.file)).key;
        cachedMediaKeyRef.current = { sig, key: mediaKey };
      }

      const planRes = await fetch("/api/videos/plan-faceless-video", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mediaKey,
          userId: user.id,
          durationSeconds: firstMedia.durationSeconds || undefined,
          topicTitle: videoTitle.trim() || undefined,
          creatorStyle: (creatorStyleOverride ?? creatorStyle) || undefined,
          existingTranscript: editorialTranscript.trim() || undefined,
        }),
      });
      const planPayload = await planRes.json().catch(() => ({}));
      if (!planRes.ok || !planPayload.ok) {
        throw new Error(planPayload.error || "Failed to plan facecam visual beats.");
      }

      if (planPayload.transcript && !editorialTranscript.trim()) {
        setEditorialTranscript(String(planPayload.transcript));
      }

      const plannedBeats = buildFacecamVisualBeats(planPayload.sceneBlueprint || [], {
        creatorStyle: (creatorStyleOverride ?? creatorStyle) || undefined,
      });
      setFacecamBeats(plannedBeats);
      return plannedBeats;
    } catch (err: unknown) {
      const msg =
        err instanceof Error ? err.message : "Could not analyze speech for visual beats.";
      setPlanningBeatsError(msg);
      return [];
    } finally {
      setIsPlanningBeats(false);
    }
  };

  const handleStartRender = async () => {
    if (!user) {
      router.push("/login?returnUrl=/dashboard/talking-head-video");
      return;
    }
    if (primaryMediaList.length === 0) {
      toast.error("Please upload at least one primary video clip first.");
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
        message: "Uploading primary video clips to cloud render storage...",
        progress: 0.15,
      });

      // 1. Upload primary clips (reuse cached upload key if already planned)
      const firstMedia = primaryMediaList[0];
      const firstSig = `${firstMedia.file.name}:${firstMedia.file.size}:${firstMedia.file.lastModified}`;
      const mediaKey =
        cachedMediaKeyRef.current?.sig === firstSig
          ? cachedMediaKeyRef.current.key
          : (await uploadMedia(firstMedia.file)).key;
      cachedMediaKeyRef.current = { sig: firstSig, key: mediaKey };

      // Upload remaining primary clips
      const uploadedMediaItems = [{ id: firstMedia.id, url: mediaKey, type: firstMedia.type }];
      for (let i = 1; i < primaryMediaList.length; i++) {
        const item = primaryMediaList[i];
        const key = (await uploadMedia(item.file)).key;
        uploadedMediaItems.push({ id: item.id, url: key, type: item.type });
      }

      // 2. Upload overlay layers (only when custom uploads are enabled)
      const uploadedLayerItems = [];
      if (allowsCustomUploads(assetUsageMode)) {
        for (const layer of overlayLayerList) {
          const key = (await uploadMedia(layer.file)).key;
          uploadedLayerItems.push({
            id: layer.id,
            url: key,
            type: layer.type,
            title: layer.title,
            position: layer.position || "top-right",
            startSeconds: layer.startSeconds || 3,
            durationSeconds: layer.durationSeconds || 4,
          });
        }
      }

      // 3. Upload custom BGM if present
      let customBgmKey: string | undefined = undefined;
      if (customBgmFile) {
        setJobStatus({
          state: "uploading",
          message: "Uploading custom background audio...",
          progress: 0.35,
        });
        customBgmKey = await uploadCustomBgm();
      }

      // 4. Submit Render Job
      setJobStatus({
        state: "starting",
        message: "Aligning silence jump-cuts & smart camera zoom punch-ins...",
        progress: 0.45,
      });

      const plannedTitle = videoTitle.trim() || firstMedia.name.replace(/\.[^/.]+$/, "");
      const detectedDuration = Math.min(300, Math.max(10, firstMedia.durationSeconds || 120));

      const jobResponse = await fetch("/api/videos/jobs", {
        method: "POST",
        headers: { "Content-Type": "application/json", ...(await getAuthHeaders()) },
        body: JSON.stringify({
          mediaKey,
          fileName: firstMedia.name,
          contentType: firstMedia.file.type || "video/mp4",
          mediaType: firstMedia.type,
          mode: "talkingHeadVideo",
          removeAiWatermark: Boolean(removeAiWatermark),
          topicTitle: plannedTitle,
          userId: user.id,
          userEmail: user.email || undefined,
          silenceJumpCuts,
          silenceSensitivity,
          smartPunchIns,
          punchInIntensity,
          captionStyle,
          bgmTrackId,
          bgmVolume,
          bgmKey: customBgmKey || undefined,
          customBgmUrl: customBgmKey || undefined,
          enableSfx,
          creatorStyle: creatorStyle || undefined,
          facecamBeats: facecamBeats.filter((b) => b.enabled),
          editorialTranscript: editorialTranscript.trim() || undefined,
          mediaItems: uploadedMediaItems,
          layerItems: uploadedLayerItems,
          assetMode: toBackendAssetMode(assetUsageMode),
          aspectRatio: "16:9",
          durationSeconds: detectedDuration,
          curvedArrows: curvedArrowConfig.enabled ? [curvedArrowConfig] : undefined,
          equationFormula: equationFormulaConfig.enabled ? equationFormulaConfig : undefined,
          comparisonBanner: comparisonBannerConfig.enabled ? comparisonBannerConfig : undefined,
        }),
      });

      const jobPayload = await jobResponse.json().catch(() => ({}));
      if (!jobResponse.ok || !jobPayload.ok || !jobPayload.renderId) {
        throw new Error(jobPayload.error || "Failed to start Talking Head Video (16:9) render job.");
      }

      const renderId = jobPayload.renderId;
      const bucketName = jobPayload.bucketName;

      setJobStatus({
        state: "rendering",
        message: "Rendering 1080p Widescreen YouTube video with smart zooms and lower-third captions...",
        progress: 0.55,
        renderId,
        bucketName,
        title: plannedTitle,
      });

      // Poll status
      let attempts = 0;
      const pollInterval = setInterval(async () => {
        attempts++;
        if (attempts > 120) {
          clearInterval(pollInterval);
          renderRequestInFlightRef.current = false;
          setIsSubmitting(false);
          setJobStatus({
            state: "error",
            message: "Render timed out. Please check your dashboard history shortly.",
          });
          return;
        }

        try {
          const statusRes = await fetch(`/api/videos/jobs/status?renderId=${encodeURIComponent(renderId)}&bucketName=${encodeURIComponent(bucketName || "")}&userId=${encodeURIComponent(user.id)}&mode=talkingHeadVideo`, { headers: await getAuthHeaders() });
          const statusPayload = await statusRes.json().catch(() => ({}));
          if (statusPayload.state === "cancelled") {
            setJobStatus({ state: "idle", message: statusPayload.message || "Render cancelled." });
            return;
          }

          if (statusPayload.done && statusPayload.outputFile) {
            clearInterval(pollInterval);
            renderRequestInFlightRef.current = false;
            setIsSubmitting(false);
            setJobStatus({
              state: "ready",
              message: "Your polished 1080p YouTube video is ready!",
              progress: 1,
              outputFile: statusPayload.outputFile,
              renderId,
              title: plannedTitle,
            });
          } else if (statusPayload.state === "error") {
            clearInterval(pollInterval);
            renderRequestInFlightRef.current = false;
            setIsSubmitting(false);
            setJobStatus({
              state: "error",
              message: statusPayload.error || "Rendering encountered an error. Please try again.",
            });
          } else {
            const currentProgress = 0.55 + Math.min(0.4, attempts * 0.01);
            setJobStatus((prev) => ({
              ...prev,
              progress: currentProgress,
            }));
          }
        } catch (err) {
          console.warn("Poll error:", err);
        }
      }, 3500);

    } catch (err: any) {
      renderRequestInFlightRef.current = false;
      setIsSubmitting(false);
      setJobStatus({
        state: "error",
        message: err?.message || "Failed to submit polisher job.",
      });
    }
  };

  if (authLoading) {
    return (
      <div className="min-h-screen bg-white flex flex-col items-center justify-center text-slate-500 gap-3">
        <Loader2 className="h-8 w-8 animate-spin text-orange-600" />
        <p className="text-sm font-semibold text-slate-800">Loading YouTube Video | Facecam · Talking Head Video (16:9)...</p>
      </div>
    );
  }

  return (
    <div className="h-dvh bg-white text-slate-900 flex flex-col selection:bg-orange-500/20 selection:text-orange-600 overflow-hidden font-sans">
      {/* Top Header: Unified Full Bleed Canvas */}
      <StudioHeader
        studioName="YouTube Video"
        aspectRatioLabel="16:9 Cinema"
        badgeLabel="Facecam · Talking Head Video (16:9)"
        alternateFormat={{
          label: "Switch to 9:16 Shorts",
          href: "/dashboard/talking-head-shorts",
        }}
        userRemainingCredits={billingEntitlement?.usage?.remaining ?? 0}
        isWorking={Boolean(jobStatus.state !== 'idle' && jobStatus.state !== 'ready')}
      />

      {/* Main Studio Workspace */}
      <main className="flex-1 w-full overflow-hidden flex flex-col">
        {billingEntitlement && isLocked ? (
          <FeaturePaywall featureName="YouTube Video | Facecam · Talking Head Video (16:9)" description="Auto-edit facecam & talking-head YouTube videos with smart zooms and subtitles. Upgrade to access YouTube Video (16:9)." />
        ) : jobStatus.state !== "idle" ? (
          <div className="max-w-4xl mx-auto py-6 px-4 overflow-y-auto w-full">
            <InteractiveRenderEngine
              mode="talkingHeadVideo"
              status={{
                state: jobStatus.state as any,
                message: jobStatus.message || "Rendering YouTube Video with smart zooms and lower-third captions...",
                progress: jobStatus.progress,
                outputFile: jobStatus.outputFile,
                title: jobStatus.title || videoTitle || "YouTube Video (16:9)",
              }}
              title={jobStatus.title || videoTitle || "YouTube Video (16:9)"}
              fileName={primaryMediaList[0]?.name}
              onRetry={handleStartRender}
              onReset={() => {
                if (typeof window !== "undefined") {
                  window.scrollTo({ top: 0, behavior: "smooth" });
                }
                setPrimaryMediaList([]);
                setOverlayLayerList([]);
                setFacecamBeats([]);
                setPlanningBeatsError(null);
                cachedMediaKeyRef.current = null;
                setIsSubmitting(false);
                setJobStatus({ state: "idle" });
              }}
            />
          </div>
        ) : (
          <TalkingHeadVideoStudio
            primaryMediaList={primaryMediaList}
            onPrimaryMediaListChange={(nextList) => {
              const prevFirst = primaryMediaList[0];
              const nextFirst = nextList[0];
              const prevSig = prevFirst ? `${prevFirst.name}:${prevFirst.size}` : "";
              const nextSig = nextFirst ? `${nextFirst.name}:${nextFirst.size}` : "";
              if (prevSig !== nextSig) {
                setFacecamBeats([]);
                setPlanningBeatsError(null);
              }
              setPrimaryMediaList(nextList);
            }}
            overlayLayerList={overlayLayerList}
            onOverlayLayerListChange={setOverlayLayerList}
            assetUsageMode={assetUsageMode}
            onAssetUsageModeChange={setAssetUsageMode}
            videoTitle={videoTitle}
            onVideoTitleChange={setVideoTitle}
            silenceJumpCuts={silenceJumpCuts}
            onSilenceJumpCutsChange={setSilenceJumpCuts}
            silenceSensitivity={silenceSensitivity}
            onSilenceSensitivityChange={setSilenceSensitivity}
            smartPunchIns={smartPunchIns}
            onSmartPunchInsChange={setSmartPunchIns}
            punchInIntensity={punchInIntensity}
            onPunchInIntensityChange={setPunchInIntensity}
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
            curvedArrowConfig={curvedArrowConfig}
            onCurvedArrowConfigChange={setCurvedArrowConfig}
            equationFormulaConfig={equationFormulaConfig}
            onEquationFormulaConfigChange={setEquationFormulaConfig}
            comparisonBannerConfig={comparisonBannerConfig}
            onComparisonBannerConfigChange={setComparisonBannerConfig}
            onGenerate={handleStartRender}
            isGenerating={isSubmitting || jobStatus.state !== "idle"}
            removeAiWatermark={removeAiWatermark}
            onRemoveAiWatermarkChange={setRemoveAiWatermark}
            creatorStyle={creatorStyle}
            onCreatorStyleChange={(id) => setCreatorStyle(id || "")}
            facecamBeats={facecamBeats}
            onFacecamBeatsChange={setFacecamBeats}
            onPlanFacecamBeats={handlePlanFacecamBeats}
            isPlanningBeats={isPlanningBeats}
            planningBeatsError={planningBeatsError}
          />
        )}
      </main>
    </div>
  );
}
