"use client";
import { getAuthHeaders } from "@/lib/auth/getAuthHeaders";
import { toast } from "sonner";

import React, { useState, useEffect, useRef } from "react";
import Link from "next/link";
import StudioHeader from "@/components/dashboard/shared/StudioHeader";
import { useRouter } from "next/navigation";
import BrandLogo from "@/components/brand/BrandLogo";
import { supabase } from "@/lib/supabase/client";
import { AWS_BGM_TRACKS } from "@/components/studio/BackgroundMusic";
import { FacelessVideoStudio } from "@/components/dashboard/FacelessVideoStudio";
import InteractiveRenderEngine from "@/components/render/InteractiveRenderEngine";
import { ArrowLeft, Loader2 } from "lucide-react";
import { FeaturePaywall } from "@/components/dashboard/FeaturePaywall";
import { MainPipelineCancelModal, MainPipelineDraftBanner, useMainPipeline } from "@/components/dashboard/main-pipeline";
import { trackEvent } from "@/components/analytics/PostHogProvider";
import { FacelessWorkforceToggleBar, FacelessRenderInspectorCard, type WorkforceSummaryView, type InspectionResultView } from "@/components/dashboard/workforce/FacelessWorkforcePanel";


type JobStatus = {
  state: "idle" | "uploading" | "planning" | "rendering" | "ready" | "error" | "cancelled";
  message?: string;
  progress?: number;
  outputFile?: string;
  renderId?: string;
  bucketName?: string;
  title?: string;
  startedAt?: number;
};

type RecentRender = {
  id: string;
  title: string;
  mode: string;
  outputFile: string;
  createdAt: number;
  expiresAt: number;
};

export default function FacelessVideoPageClient() {
  const router = useRouter();

  // Studio configuration states
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [plannedBlueprint, setPlannedBlueprint] = useState<any[]>([]);
  const [facelessImageFiles, setFacelessImageFiles] = useState<File[]>([]);
  const [topicTitle, setTopicTitle] = useState("");
  const [facelessBgmMood, setFacelessBgmMood] = useState<"lofi" | "tech" | "mystery" | "acoustic" | "upbeat" | "dynamic" | "none">("upbeat");
  const [facelessPacingStyle, setFacelessPacingStyle] = useState<"clean" | "cinematic" | "documentary" | "dynamic">("cinematic");
  const [plannedBrollUrls, setPlannedBrollUrls] = useState<Record<number, string>>({});
  const [studioDraftSnapshot, setStudioDraftSnapshot] = useState<{
    step: number;
    sceneBlueprint: any[];
    brollUrls: Record<number, string>;
    transcriptText: string;
    transcriptSegments: any[];
    originalWords: any[];
    audioDurationSec: number;
    audioUrl?: string;
    mediaKey?: string;
  } | null>(null);
  const [restoredStudioDraft, setRestoredStudioDraft] = useState<{
    step?: number;
    sceneBlueprint?: any[];
    brollUrls?: Record<number, string>;
    transcriptText?: string;
    transcriptSegments?: any[];
    originalWords?: any[];
    audioDurationSec?: number;
    audioUrl?: string;
    mediaKey?: string;
  } | null>(null);

  // Job, billing and render history
  const [jobStatus, setJobStatus] = useState<JobStatus>({ state: "idle" });
  const [pollRecovery, setPollRecovery] = useState<{
    lastCheckedAt: number | null;
    consecutiveFailures: number;
    isReconnecting: boolean;
  }>({ lastCheckedAt: null, consecutiveFailures: 0, isReconnecting: false });
  const manualPollRef = useRef<(() => void) | null>(null);

  const {
    user,
    authLoading,
    entitlement: billingEntitlement,
    isLocked,
    refreshEntitlement,
    uploadMedia,
    draft,
    audio,
    updateAudio,
    visualStyle,
    updateVisualStyle,
    uploadCustomBackground,
    captions,
    updateCaptions,
    removeAiWatermark,
    setRemoveAiWatermark,
    recentRenders,
    addRecentRender,
    showCancelModal,
    setShowCancelModal,
    isCancelling,
    confirmCancelRender,
  } = useMainPipeline({
    mode: "facelessVideo",
    initialRemoveAiWatermark: true,
    recentRendersStorageKey: "itnavideo_faceless_projects",
    initialAudio: {
      bgmEnabled: false,
      bgmTrackId: "none",
      bgmUrl: "",
    },
    draft: {
      step: studioDraftSnapshot?.step ?? 1,
      title: topicTitle || "Faceless Video",
      enabled: jobStatus.state === "idle",
      state: {
        topicTitle,
        facelessBgmMood,
        facelessPacingStyle,
        ...(studioDraftSnapshot || {}),
      },
    },
  });
  const {
    bgmTrackId: selectedBgmTrackId,
    bgmUrl: selectedBgmUrl,
    bgmVolume: facelessBgmVolume,
    enableSfx: facelessEnableSfx,
    bgmEnabled,
  } = audio;
  const {
    assetSourceMode,
    visualTheme,
    backgroundTheme,
    customBgUrl,
    customBgFile,
    fontFamily,
    accentFont,
  } = visualStyle;
  const {
    captionStyle: subtitleStyle,
    captionsEnabled: showCaptions,
    captionAnimationStyle,
    captionPosition,
  } = captions;

  // Time tracker for accurate ETA
  const [isPlanningAudio, setIsPlanningAudio] = useState(false);
  const [planningMessage, setPlanningMessage] = useState<string>("");
  const [planningError, setPlanningError] = useState<string | null>(null);
  const [useAutonomousWorkforce, setUseAutonomousWorkforce] = useState<boolean>(true);
  const [workforceSummary, setWorkforceSummary] = useState<WorkforceSummaryView | null>(null);
  const [isInspectingRender, setIsInspectingRender] = useState(false);
  const [inspectionResult, setInspectionResult] = useState<InspectionResultView | null>(null);
  const cachedAudioKeyRef = useRef<string>("");
  const cachedUploadedImagesRef = useRef<Map<string, { key: string; url: string }>>(new Map());
  const lastStoryboardPayloadRef = useRef<any>(null);

  useEffect(() => {
    if (lastStoryboardPayloadRef.current) return;
    try {
      const raw = sessionStorage.getItem("itnavideo_faceless_last_render_snapshot");
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === "object") {
          lastStoryboardPayloadRef.current = parsed;
        }
      }
    } catch {}
  }, []);

  // In-flight guard
  const renderRequestInFlightRef = useRef(false);
  const pollIntervalRef = useRef<NodeJS.Timeout | null>(null);

  // 1. Persistence across page refreshes: Restore in-progress render if active
  useEffect(() => {
    if (!user) return;
    let activeFlag = true;
    void Promise.resolve().then(() => {
      if (!activeFlag) return;
      try {
        const savedActive = localStorage.getItem("itnavideo_faceless_active_job");
        if (savedActive) {
          const active = JSON.parse(savedActive);
          if (active && active.renderId && active.bucketName) {
            const startedAt = active.startedAt || Date.now();
            setJobStatus({
              state: "rendering",
              message: "Reconnecting to active render job...",
              renderId: active.renderId,
              bucketName: active.bucketName,
              title: active.title || "Faceless Video",
              startedAt,
            });
            startPolling(active.renderId, active.bucketName, active.title || "Faceless Video", startedAt);
          }
        }
      } catch (err) {
        console.warn("Could not restore active job from localStorage:", err);
      }
    });
    return () => {
      activeFlag = false;
      if (pollIntervalRef.current) clearInterval(pollIntervalRef.current);
    };
  }, [user]);

  // Helper to convert mediaKey into a readable cloud URL
  async function getReadUrlFromKey(key: string): Promise<string> {
    if (!key || /^https?:\/\//i.test(key)) return key;

    try {
      const authHeaders = await getAuthHeaders();
      const res = await fetch("/api/media/presign", {
        method: "POST",
        headers: { "Content-Type": "application/json", ...authHeaders },
        body: JSON.stringify({
          action: "read",
          key,
        }),
      });
      const payload = await res.json().catch(() => ({}));
      return payload.readUrl || key;
    } catch {
      return key;
    }
  }

  // Upload newly added custom images (cached by file signature so nothing is double-uploaded)
  const uploadCustomImageFiles = async (files: File[]): Promise<string[]> => {
    const urls: string[] = [];
    for (const img of files) {
      const sig = `${img.name}:${img.size}:${img.lastModified}`;
      const cached = cachedUploadedImagesRef.current.get(sig);
      if (cached) {
        urls.push(cached.url);
      } else {
        const imgKey = (await uploadMedia(img)).key;
        const imgUrl = await getReadUrlFromKey(imgKey);
        cachedUploadedImagesRef.current.set(sig, { key: imgKey, url: imgUrl });
        urls.push(imgUrl);
      }
    }
    return urls;
  };

  // STEP 1 -> 2: Plan & Transcribe Handler (supports >5 min auto-trim)
  const handleTranscribeAndPlan = async (
    audioFile: File,
    brandNamesHint?: string,
    durationSecondsHint?: number,
    _creatorStyleOverride?: string,
    signal?: AbortSignal
  ) => {
    if (!user) {
      router.push("/login?returnUrl=/dashboard/faceless-video");
      return null;
    }

    if (durationSecondsHint && durationSecondsHint > 300) {
      setPlanningError("Audio must be 5 minutes (300 seconds) or shorter.");
      return null;
    }

    setIsPlanningAudio(true);
    setPlanningError(null);
    setPlanningMessage("Uploading voiceover safely to cloud storage...");
    try {
      const activeUserId = user?.id || "guest_user";

      // 1. Direct cloud upload voiceover
      const mediaKey = (await uploadMedia(audioFile)).key;
      cachedAudioKeyRef.current = mediaKey;
      const audioUrl = await getReadUrlFromKey(mediaKey);

      // 2. Upload any selected user images (cached by file signature so Start Render never double-uploads)
      const uploadedImageUrls: string[] = [];
      if (facelessImageFiles.length > 0 && assetSourceMode !== "library") {
        setPlanningMessage("Uploading custom visual assets...");
        for (const img of facelessImageFiles) {
          const sig = `${img.name}:${img.size}:${img.lastModified}`;
          const cached = cachedUploadedImagesRef.current.get(sig);
          if (cached) {
            uploadedImageUrls.push(cached.url);
          } else {
            const imgKey = (await uploadMedia(img)).key;
            const imgUrl = await getReadUrlFromKey(imgKey);
            cachedUploadedImagesRef.current.set(sig, { key: imgKey, url: imgUrl });
            uploadedImageUrls.push(imgUrl);
          }
        }
      }

      setPlanningMessage("Transcribing your audio & preparing scenes...");

      // 3. Call dedicated plan endpoint with brandNamesHint bias & auth token
      const { data: sessionData } = await supabase.auth.getSession();
      const accessToken = sessionData?.session?.access_token;
      const planRes = await fetch("/api/videos/plan-faceless-video", {
        method: "POST",
        signal,
        headers: {
          "Content-Type": "application/json",
          ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}),
        },
        body: JSON.stringify({
          audioUrl,
          mediaKey,
          userId: activeUserId,
          durationSeconds: durationSecondsHint || undefined,
          topicTitle,
          assetMode: assetSourceMode,
          uploadedImageUrls,
          backgroundTheme,
          fontFamily,
          accentFont,
          brandNamesHint,
          useAutonomousWorkforce,
        }),
      });

      const planPayload = await planRes.json().catch(() => ({}));
      if (!planRes.ok || !planPayload.ok) {
        throw new Error(planPayload.error || "Failed to transcribe speech or generate scene plan.");
      }

      if (planPayload.trimmedMediaKey) {
        cachedAudioKeyRef.current = planPayload.trimmedMediaKey;
      }

      setPlanningMessage("");
      setPlannedBlueprint(planPayload.sceneBlueprint || []);
      setPlannedBrollUrls(planPayload.brollUrls || {});
      setWorkforceSummary(planPayload.workforceSummary || null);
      setInspectionResult(null);

      // Apply AI Creative Director's Visual Bible recommendations when returned
      const stylePatch: Record<string, any> = {};
      if (typeof planPayload.recommendedVisualTheme === "string" && planPayload.recommendedVisualTheme) {
        stylePatch.visualTheme = planPayload.recommendedVisualTheme;
      }
      if (typeof planPayload.recommendedBackgroundTheme === "string" && planPayload.recommendedBackgroundTheme) {
        stylePatch.backgroundTheme = planPayload.recommendedBackgroundTheme;
      }
      if (planPayload.recommendedTypography && typeof planPayload.recommendedTypography === "object") {
        if (planPayload.recommendedTypography.headingFont) {
          stylePatch.fontFamily = planPayload.recommendedTypography.headingFont;
        }
        if (planPayload.recommendedTypography.accentFont) {
          stylePatch.accentFont = planPayload.recommendedTypography.accentFont;
        }
      }
      if (Object.keys(stylePatch).length > 0) {
        updateVisualStyle(stylePatch);
      }

      return {
        transcript: planPayload.transcript,
        segments: planPayload.segments,
        words: planPayload.words,
        sceneBlueprint: planPayload.sceneBlueprint,
        brollUrls: planPayload.brollUrls,
        sfxEvents: planPayload.sfxEvents || [],
        availableAssetsPool: planPayload.availableAssetsPool || [],
        durationSeconds: planPayload.durationSeconds,
        warnings: planPayload.warnings,
        uploadedAssets: planPayload.uploadedAssets || [],
        mediaKey: planPayload.trimmedMediaKey || mediaKey,
        audioUrl: planPayload.trimmedAudioUrl || audioUrl,
        wasTrimmed: Boolean(planPayload.wasTrimmed),
        originalDurationSeconds: durationSecondsHint || planPayload.durationSeconds,
      };
    } catch (err: any) {
      if (err instanceof DOMException && err.name === "AbortError") {
        setPlanningMessage("");
        return null;
      }
      console.error("[PLAN_ERROR]", err);
      const errMsg = err?.message || "Failed to transcribe audio. Please ensure the file contains clear speech.";
      setPlanningError(errMsg);
      setPlanningMessage("");
      return null;
    } finally {
      setIsPlanningAudio(false);
    }
  };

  // STEP 3 -> 4: Start Render Job with Approved Storyboard
  const handleStartRender = async (storyboardPayload?: any) => {
    if (!user) {
      router.push("/login?returnUrl=/dashboard/faceless-video");
      return;
    }

    const isActualPayload =
      storyboardPayload &&
      typeof storyboardPayload === "object" &&
      !("nativeEvent" in storyboardPayload) &&
      !("_reactName" in storyboardPayload);

    if (isActualPayload) {
      lastStoryboardPayloadRef.current = storyboardPayload;
      try {
        const serializable = {
          ...storyboardPayload,
          customBgmFile: undefined,
          userMediaClips: undefined,
          sceneCustomImageFiles: undefined,
        };
        sessionStorage.setItem("itnavideo_faceless_last_render_snapshot", JSON.stringify(serializable));
      } catch {}
    }
    const activeStoryboard = (isActualPayload ? storyboardPayload : lastStoryboardPayloadRef.current) || {};
    const resolvedCachedKey = String(activeStoryboard?.mediaKey || cachedAudioKeyRef.current || "").trim();

    if (!selectedFile && !resolvedCachedKey) {
      trackEvent("video_render_blocked", { mode: "facelessVideo", reason: "missing_audio_and_media_key" });
      toast.error("Please upload an audio or video file first.");
      return;
    }
    if (renderRequestInFlightRef.current) return;
    renderRequestInFlightRef.current = true;

    try {
      setJobStatus({
        state: "uploading",
        message: "Staging confirmed storyboard for cloud rendering...",
      });

      // 1. Upload audio if not already done
      const mediaKey = resolvedCachedKey || (selectedFile ? (await uploadMedia(selectedFile)).key : "");
      if (!mediaKey) {
        throw new Error("Missing audio source. Please upload an audio or video file.");
      }
      cachedAudioKeyRef.current = mediaKey;

      const uploadedImageKeys: string[] = [];
      if (facelessImageFiles.length > 0 && assetSourceMode !== "library") {
        for (const img of facelessImageFiles) {
          const sig = `${img.name}:${img.size}:${img.lastModified}`;
          const cached = cachedUploadedImagesRef.current.get(sig);
          if (cached) {
            uploadedImageKeys.push(cached.key);
          } else {
            const key = (await uploadMedia(img)).key;
            const url = await getReadUrlFromKey(key);
            cachedUploadedImagesRef.current.set(sig, { key, url });
            uploadedImageKeys.push(key);
          }
        }
      }

      // Upload any additional media clips (videos or images) staged in userMediaClips
      const uploadedVideoUrls: string[] = [];
      const userMediaClips: Array<{ file: File; type: "video" | "image"; url: string }> = Array.isArray(activeStoryboard?.userMediaClips)
        ? activeStoryboard.userMediaClips
        : [];
      const stagedMediaUrlsByBlob = new Map<string, string>();
      if (userMediaClips.length > 0) {
        const knownImageSig = new Set(facelessImageFiles.map((f) => `${f.name}:${f.size}`));
        const clipsToUpload = userMediaClips.filter(
          (clip) => clip?.file instanceof File && (clip.type === "video" || !knownImageSig.has(`${clip.file.name}:${clip.file.size}`))
        );
        if (clipsToUpload.length > 0) {
          setJobStatus({
            state: "uploading",
            message: "Uploading your custom media clips to cloud storage...",
          });
          for (const clip of clipsToUpload) {
            const clipKey = (await uploadMedia(clip.file)).key;
            const clipReadUrl = await getReadUrlFromKey(clipKey);
            if (clip.url) stagedMediaUrlsByBlob.set(clip.url, clipReadUrl);
            if (clip.type === "video") {
              uploadedVideoUrls.push(clipReadUrl);
            } else {
              uploadedImageKeys.push(clipKey);
            }
          }
        }
      }

      // Check if user uploaded a custom BGM audio file that needs staging to AWS S3
      let customBgmKey: string | undefined = undefined;
      const customBgmFile = activeStoryboard?.customBgmFile;
      if (customBgmFile instanceof File && activeStoryboard?.bgmSourceMode === "custom" && activeStoryboard?.bgmEnabled !== false) {
        setJobStatus({
          state: "uploading",
          message: "Staging custom background music to cloud...",
        });
        customBgmKey = (await uploadMedia(customBgmFile)).key;
      }

      const plannedTitle =
        activeStoryboard?.topicTitle ||
        topicTitle.trim() ||
        (selectedFile?.name ? selectedFile.name.replace(/\.[^/.]+$/, "") : "Faceless Video");

      const audioDuration = activeStoryboard?.durationSeconds || 60;

      // Upload any per-scene custom images and replace blob URLs with real S3 URLs
      const finalBrollUrls: Record<number, string> = { ...(activeStoryboard?.brollUrls || {}) };
      let finalSceneBlueprint = activeStoryboard?.sceneBlueprint;
      if (stagedMediaUrlsByBlob.size > 0) {
        for (const [sceneKey, urlVal] of Object.entries(finalBrollUrls)) {
          if (typeof urlVal === "string" && stagedMediaUrlsByBlob.has(urlVal)) {
            finalBrollUrls[Number(sceneKey)] = stagedMediaUrlsByBlob.get(urlVal)!;
          }
        }
        if (Array.isArray(finalSceneBlueprint)) {
          finalSceneBlueprint = finalSceneBlueprint.map((sc: any) => {
            const mapped = sc.assetUrl && stagedMediaUrlsByBlob.get(sc.assetUrl);
            return mapped ? { ...sc, assetUrl: mapped, brollUrl: mapped } : sc;
          });
        }
      }
      const sceneCustomFiles: Record<number, File> | undefined = activeStoryboard?.sceneCustomImageFiles;
      if (sceneCustomFiles && Object.keys(sceneCustomFiles).length > 0) {
        setJobStatus({
          state: "uploading",
          message: "Uploading your custom scene images...",
        });
        for (const [sceneKey, imgFile] of Object.entries(sceneCustomFiles)) {
          if (imgFile instanceof File) {
            const imgKey = (await uploadMedia(imgFile)).key;
            const imgUrl = await getReadUrlFromKey(imgKey);
            const sceneNum = Number(sceneKey);
            finalBrollUrls[sceneNum] = imgUrl;
            uploadedImageKeys.push(imgKey);
            if (Array.isArray(finalSceneBlueprint)) {
              finalSceneBlueprint = finalSceneBlueprint.map((sc: any, idx: number) =>
                (sc.sceneNumber || idx + 1) === sceneNum
                  ? { ...sc, assetUrl: imgUrl, brollUrl: imgUrl }
                  : sc
              );
            }
          }
        }
      }

      let resolvedCustomBgUrl = customBgUrl;
      if (customBgFile instanceof File) {
        const bgKey = await uploadCustomBackground();
        if (bgKey) resolvedCustomBgUrl = await getReadUrlFromKey(bgKey);
      }

      // 2. Submit Render Job with Approved Storyboard Blueprint
      const fetchOptionsBody = JSON.stringify({
          mediaKey,
          fileName: selectedFile?.name || (/\.(mp4|mov|webm|m4v)$/i.test(mediaKey || "") ? "youtube-video-5m.mp4" : "youtube-audio-5m.mp3"),
          contentType: selectedFile?.type || (selectedFile?.type?.startsWith("video/") || /\.(mp4|mov|webm|m4v)$/i.test(selectedFile?.name || mediaKey || "") ? "video/mp4" : "audio/mpeg"),
          mediaType: (selectedFile?.type?.startsWith("video/") || /\.(mp4|mov|webm|m4v)$/i.test(selectedFile?.name || mediaKey || "")) ? "video" : "audio",
          mode: "facelessVideo",
          removeAiWatermark: Boolean(removeAiWatermark),
          showCaptions: activeStoryboard?.showCaptions !== undefined ? activeStoryboard.showCaptions : showCaptions,
          enableCaptions: activeStoryboard?.showCaptions !== undefined ? activeStoryboard.showCaptions : showCaptions,
          subtitleStyle: activeStoryboard?.subtitleStyle || subtitleStyle,
          captionAnimationStyle: activeStoryboard?.captionAnimationStyle || captionAnimationStyle,
          captionPosition: activeStoryboard?.captionPosition || captionPosition,
          uploadedImageKeys,
          uploadedVideoUrls: uploadedVideoUrls.length > 0 ? uploadedVideoUrls : undefined,
          assetMode: assetSourceMode,
          topicTitle: plannedTitle,
          userId: user.id,
          userEmail: user.email || undefined,
          facelessBgmMood: activeStoryboard?.facelessBgmMood || facelessBgmMood,
          bgmKey: customBgmKey,
          bgmEnabled: Boolean(customBgmKey || (activeStoryboard?.bgmEnabled === true && activeStoryboard?.bgmUrl && activeStoryboard.bgmUrl !== "none")),
          bgmVolume: typeof activeStoryboard?.bgmVolume === "number" ? activeStoryboard.bgmVolume : (typeof activeStoryboard?.facelessBgmVolume === "number" ? activeStoryboard.facelessBgmVolume : facelessBgmVolume),
          facelessBgmVolume: typeof activeStoryboard?.bgmVolume === "number" ? activeStoryboard.bgmVolume : (typeof activeStoryboard?.facelessBgmVolume === "number" ? activeStoryboard.facelessBgmVolume : facelessBgmVolume),
          bgmUrl: customBgmKey
            ? undefined
            : activeStoryboard?.bgmEnabled === true && activeStoryboard?.bgmUrl && activeStoryboard.bgmUrl !== "none"
              ? activeStoryboard.bgmUrl
              : "",
          bgmTrackId: customBgmKey
            ? "custom"
            : activeStoryboard?.bgmEnabled === true && activeStoryboard?.bgmUrl && activeStoryboard.bgmUrl !== "none"
              ? (selectedBgmTrackId && selectedBgmTrackId !== "none" ? selectedBgmTrackId : "library")
              : "none",
          facelessPacingStyle: activeStoryboard?.facelessPacingStyle || facelessPacingStyle,
          pacingStyle: activeStoryboard?.facelessPacingStyle || facelessPacingStyle || "clean",
          autoDucking: activeStoryboard?.autoDucking !== false,
          duckingStrength: activeStoryboard?.duckingStrength || "balanced",
          duckingDb: typeof activeStoryboard?.duckingDb === "number" ? activeStoryboard.duckingDb : -14,
          facelessEnableSfx: activeStoryboard?.facelessEnableSfx ?? facelessEnableSfx,
          aspectRatio: "16:9",
          durationSeconds: audioDuration,
          sourceDurationSeconds: audioDuration,
          mediaAspect: "landscape",
          visualTheme: activeStoryboard?.visualTheme || visualTheme || "modern-saas",
          backgroundTheme: activeStoryboard?.backgroundTheme || backgroundTheme || "solid-white",
          canvasTexture: activeStoryboard?.canvasTexture || "solid",
          motionBlurShutterAngle: activeStoryboard?.motionBlurShutterAngle,
          brandColorLock: activeStoryboard?.brandColorLock,
          renderQualityMode: activeStoryboard?.renderQualityMode === "draft" ? "draft" : "final",
          sceneTransitionStyle: activeStoryboard?.sceneTransitionStyle || "crossfade",
          fontFamily: activeStoryboard?.fontFamily || fontFamily || "Montserrat",
          accentFont: activeStoryboard?.accentFont || accentFont || "Caveat",
          customBgUrl: activeStoryboard?.customBgUrl || resolvedCustomBgUrl || "",
          sceneBlueprint: finalSceneBlueprint,
          brollUrls: finalBrollUrls,
          textLayers: activeStoryboard?.textLayers,
          imageLayers: activeStoryboard?.imageLayers,
          mediaLayers: activeStoryboard?.mediaLayers,
          approvedCaptions: activeStoryboard?.approvedCaptions,
          segments: activeStoryboard?.segments,
          transcript: activeStoryboard?.transcript,
          brandNamesHint: activeStoryboard?.brandNamesHint,
          frameRange: audioDuration > 0 ? [0, Math.min(18000, Math.round(audioDuration * 30)) - 1] : undefined,
        });
      const fetchStartedAt = Date.now();
      let jobPayload: any = {};
      try {
        const jobResponse = await fetch("/api/videos/jobs", {
        method: "POST",
        headers: { "Content-Type": "application/json", ...(await getAuthHeaders()) },
          body: fetchOptionsBody,
        });
        jobPayload = await jobResponse.json().catch(() => ({}));
        if (!jobResponse.ok || !jobPayload.ok) {
          throw new Error(jobPayload.error || "Failed to start Faceless Video render job.");
        }
      } catch (fetchErr: any) {
        const msg = String(fetchErr?.message || "");
        const isNetworkDrop = /failed to fetch|load failed|networkerror|network request failed/i.test(msg);
        const elapsedMs = Date.now() - fetchStartedAt;
        if (isNetworkDrop && elapsedMs > 15000 && user?.id) {
          setJobStatus({
            state: "rendering",
            message: "Connection reset while waiting — checking render cluster for your job...",
          });
          let recovered: any = null;
          for (let attempt = 0; attempt < 4 && !recovered; attempt++) {
            await new Promise((r) => setTimeout(r, 2500));
            try {
              const histRes = await fetch(`/api/videos/history?userId=${encodeURIComponent(user.id)}`, { headers: await getAuthHeaders() });
              const histData = await histRes.json().catch(() => ({}));
              const list = Array.isArray(histData?.renders) ? histData.renders : [];
              recovered = list.find((item: any) => {
                const createdMs = Date.parse(item?.createdAt || "");
                return Number.isFinite(createdMs) && createdMs >= fetchStartedAt - 15000 && item?.renderId;
              });
            } catch { }
          }
          if (recovered?.renderId) {
            jobPayload = {
              ok: true,
              renderId: recovered.renderId,
              bucketName: recovered.bucketName,
            };
          } else {
            throw fetchErr;
          }
        } else {
          throw fetchErr;
        }
      }

      const renderId = jobPayload.renderId;
      const bucketName = jobPayload.bucketName;
      const startedAt = Date.now();

      try {
        localStorage.setItem(
          "itnavideo_faceless_active_job",
          JSON.stringify({
            renderId,
            ...(bucketName ? { bucketName } : {}),
            title: plannedTitle,
            startedAt,
            durationSeconds: audioDuration,
          })
        );
      } catch { }

      setJobStatus({
        state: "rendering",
        message: "Initializing render cluster and aligning scene timelines...",
        progress: 0.03,
        renderId,
        bucketName,
        title: plannedTitle,
        startedAt,
      });

      startPolling(renderId, bucketName, plannedTitle, startedAt);
    } catch (err: any) {
      renderRequestInFlightRef.current = false;
      const rawMsg = String(err?.message || "");
      const friendlyMsg = /failed to fetch|load failed|networkerror|network request failed/i.test(rawMsg)
        ? "Network connection was interrupted while submitting your video. Your uploaded files are still selected — please tap Retry."
        : rawMsg || "Failed to submit faceless video job. Please tap Retry.";
      setJobStatus({
        state: "error",
        message: friendlyMsg,
      });
    }
  };

  // Polling Engine
  function startPolling(renderId: string, bucketName: string, title: string, startedAt: number) {
    if (pollIntervalRef.current) clearInterval(pollIntervalRef.current);

    let attempts = 0;
    let consecutivePollErrors = 0;
    let isPollInFlight = false;
    const MAX_ATTEMPTS = 600;
    const MAX_TRANSIENT_POLL_ERRORS = 8;
    setPollRecovery({ lastCheckedAt: null, consecutiveFailures: 0, isReconnecting: false });

    const runPollTick = async () => {
      if (isPollInFlight) return;
      isPollInFlight = true;
      attempts++;
      if (attempts > MAX_ATTEMPTS) {
        if (pollIntervalRef.current) clearInterval(pollIntervalRef.current);
        renderRequestInFlightRef.current = false;
        localStorage.removeItem("itnavideo_faceless_active_job");
        setJobStatus({
          state: "error",
          message: "Status polling timed out, but your video may still be processing. Please check Render History or retry.",
        });
        isPollInFlight = false;
        return;
      }

      try {
        const params = new URLSearchParams({
          renderId,
          ...(bucketName ? { bucketName } : {}),
          userId: user?.id || "",
          mode: "facelessVideo",
          title,
          attempt: String(attempts),
        });

        const statusRes = await fetch(`/api/videos/jobs/status?${params.toString()}`, { headers: await getAuthHeaders() });
        const statusPayload = await statusRes.json().catch(() => ({}));

        if (!statusRes.ok || !statusPayload.ok) {
          const isTransientHttp = statusRes.status >= 500 || statusRes.status === 429;
          if (isTransientHttp && consecutivePollErrors < MAX_TRANSIENT_POLL_ERRORS) {
            consecutivePollErrors++;
            setPollRecovery((prev) => ({
              lastCheckedAt: prev.lastCheckedAt,
              consecutiveFailures: consecutivePollErrors,
              isReconnecting: true,
            }));
            console.warn(`[FacelessVideo] Transient poll status ${statusRes.status} (${consecutivePollErrors}/${MAX_TRANSIENT_POLL_ERRORS})`);
            return;
          }
          if (pollIntervalRef.current) clearInterval(pollIntervalRef.current);
          renderRequestInFlightRef.current = false;
          localStorage.removeItem("itnavideo_faceless_active_job");
          setJobStatus({
            state: "error",
            message: statusPayload.error || "Unable to check rendering progress (status check failed).",
          });
          return;
        }
        consecutivePollErrors = 0;
        setPollRecovery({
          lastCheckedAt: Date.now(),
          consecutiveFailures: 0,
          isReconnecting: false,
        });

        if (statusPayload.state === "cancelled") {
          if (pollIntervalRef.current) clearInterval(pollIntervalRef.current);
          renderRequestInFlightRef.current = false;
          localStorage.removeItem("itnavideo_faceless_active_job");
          setJobStatus({
            state: "cancelled",
            message: "Render process was cancelled.",
          });
          return;
        }

        const renderErrors = statusPayload.errors || [];
        const hasFatalError =
          statusPayload.state === "error" ||
          (renderErrors.length > 0 && !statusPayload.isRetrying);

        if (hasFatalError) {
          if (pollIntervalRef.current) clearInterval(pollIntervalRef.current);
          renderRequestInFlightRef.current = false;
          localStorage.removeItem("itnavideo_faceless_active_job");
          const errorMsg = renderErrors[0]?.message || statusPayload.error || "Video rendering failed. Reserved credits were refunded.";
          setJobStatus({
            state: "error",
            message: errorMsg,
          });
          return;
        }

        const isComplete =
          (statusPayload.state === "ready" || statusPayload.state === "done" || Boolean(statusPayload.done)) &&
          Boolean(statusPayload.outputFile);

        if (isComplete) {
          if (pollIntervalRef.current) clearInterval(pollIntervalRef.current);
          renderRequestInFlightRef.current = false;
          localStorage.removeItem("itnavideo_faceless_active_job");

          const finishedRender: RecentRender = {
            id: renderId,
            title,
            mode: "facelessVideo",
            outputFile: statusPayload.outputFile,
            createdAt: Date.now(),
            expiresAt: Date.now() + 48 * 60 * 60 * 1000,
          };

          addRecentRender(finishedRender);

          setJobStatus({
            state: "ready",
            message: "Your 1080p Faceless Video is ready!",
            progress: 1,
            outputFile: statusPayload.outputFile,
            title,
          });

          if (user?.id) {
            void refreshEntitlement();
          }
        } else {
          setJobStatus((prev) => ({
            ...prev,
            state: "rendering",
            message: statusPayload.message || "Cloud engine is rendering 1080p Full HD video frames...",
            progress: typeof statusPayload.progress === "number" ? statusPayload.progress : 0.45,
          }));
        }
      } catch (pollErr) {
        consecutivePollErrors++;
        setPollRecovery((prev) => ({
          lastCheckedAt: prev.lastCheckedAt,
          consecutiveFailures: consecutivePollErrors,
          isReconnecting: true,
        }));
        console.warn("[FacelessVideo] Polling loop transient error:", pollErr);
        if (consecutivePollErrors >= MAX_TRANSIENT_POLL_ERRORS) {
          if (pollIntervalRef.current) clearInterval(pollIntervalRef.current);
          renderRequestInFlightRef.current = false;
          localStorage.removeItem("itnavideo_faceless_active_job");
          setJobStatus({
            state: "error",
            message: "Lost connection while checking render status. Please check Render History or retry.",
          });
        }
      } finally {
        isPollInFlight = false;
      }
    };

    manualPollRef.current = () => {
      void runPollTick();
    };
    pollIntervalRef.current = setInterval(() => {
      void runPollTick();
    }, 3000);
  }

  const handleCancelRender = async () => {
    if (!jobStatus.renderId) return;
    await confirmCancelRender({
      renderId: jobStatus.renderId,
      bucketName: jobStatus.bucketName,
      onAfterCancel: () => {
        if (pollIntervalRef.current) clearInterval(pollIntervalRef.current);
        renderRequestInFlightRef.current = false;
        localStorage.removeItem("itnavideo_faceless_active_job");
        setJobStatus({
          state: "idle",
          message: "Render cancelled.",
        });
      },
    });
  };

  // Loading screen
  if (authLoading) {
    return (
      <div className="min-h-screen bg-white flex flex-col items-center justify-center text-slate-500 gap-3">
        <Loader2 className="h-8 w-8 animate-spin text-orange-500" />
        <p className="text-sm font-semibold text-slate-800">Loading Faceless Video Studio...</p>
      </div>
    );
  }

  return (
    <div className="h-dvh bg-white text-slate-900 flex flex-col selection:bg-orange-500/20 selection:text-orange-600 overflow-hidden font-sans">
      {/* Top Navigation Bar (Clean White Surface - Full Bleed, matching Image to Video AI) */}
      <StudioHeader
        studioName="Faceless Video"
        aspectRatioLabel="16:9 Wide"
        alternateFormat={{
          label: "9:16 Shorts",
          href: "/dashboard/faceless-shorts",
        }}
        userRemainingCredits={billingEntitlement?.usage?.remaining ?? 0}
        isWorking={Boolean(jobStatus.state !== 'idle' && jobStatus.state !== 'ready')}
      />

      {/* Main Canvas - Full Screen Fluid Workspace */}
      <main className="flex-1 w-full overflow-hidden flex flex-col">
        {billingEntitlement && isLocked ? (
          <FeaturePaywall
            featureName="Faceless Video"
            description="Turn voiceover narration into 16:9 documentary-style faceless videos. Free accounts can use Auto Captions and the YouTube Subtitles Generator — upgrade to render faceless videos in 1080p on the cloud."
          />
        ) : jobStatus.state !== "idle" ? (
          <div className="flex-1 min-h-0 w-full overflow-y-auto bg-[#0A0B0F] px-4 sm:px-8 py-6">
            <div className="max-w-7xl mx-auto w-full min-h-full flex flex-col justify-center space-y-4">
            {jobStatus.state === "rendering" && pollRecovery.isReconnecting && (
              <div
                className={`rounded-xl border px-3.5 py-2 text-xs flex flex-wrap items-center justify-between gap-2 ${
                  pollRecovery.isReconnecting
                    ? "border-amber-300 bg-amber-50 text-amber-900"
                    : "border-slate-200 bg-white text-slate-600"
                }`}
              >
                <div className="flex items-center gap-2">
                  <span className="font-semibold">
                    {pollRecovery.isReconnecting
                      ? `Status check reconnecting (retry #${pollRecovery.consecutiveFailures}) — your render is still running.`
                      : "Status sync active"}
                  </span>
                  {pollRecovery.lastCheckedAt && (
                    <span className="text-[11px] opacity-75">
                      Last checked: {new Date(pollRecovery.lastCheckedAt).toLocaleTimeString()}
                    </span>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => manualPollRef.current?.()}
                  className="px-2.5 py-1 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-[11px] font-bold text-slate-800 cursor-pointer"
                >
                  Check Now
                </button>
              </div>
            )}
            <InteractiveRenderEngine
              mode="facelessVideo"
              status={{
                state: jobStatus.state as any,
                message: jobStatus.state === "cancelled" ? "Generation cancelled" : (jobStatus.message || "Generating 16:9 widescreen faceless video..."),
                progress: jobStatus.progress,
                outputFile: jobStatus.outputFile,
                title: jobStatus.title || topicTitle || selectedFile?.name?.replace(/\.[^/.]+$/, "") || "Faceless AI Video",
              }}
              title={jobStatus.title || topicTitle || (selectedFile?.name ? selectedFile.name.replace(/\.[^/.]+$/, "") : "") || "Faceless AI Video"}
              fileName={selectedFile?.name}
              onRetry={() => handleStartRender(lastStoryboardPayloadRef.current || undefined)}
              onReset={() => {
                if (jobStatus.state === "ready") {
                  setSelectedFile(null);
                  setFacelessImageFiles([]);
                  cachedAudioKeyRef.current = "";
                  cachedUploadedImagesRef.current.clear();
                  lastStoryboardPayloadRef.current = null;
                  try { sessionStorage.removeItem("itnavideo_faceless_last_render_snapshot"); } catch {}
                }
                setPlanningError(null);
                setPlanningMessage("");
                setJobStatus({ state: "idle" });
              }}
              onCancel={() => setShowCancelModal(true)}
            />
            {jobStatus.state === "ready" && workforceSummary?.runId && jobStatus.outputFile && (
              <FacelessRenderInspectorCard
                isInspecting={isInspectingRender}
                result={inspectionResult}
                onRunInspect={async () => {
                  setIsInspectingRender(true);
                  try {
                    const { data: sessionData } = await supabase.auth.getSession();
                    const token = sessionData?.session?.access_token;
                    const res = await fetch("/api/videos/workforce/inspect", {
                      method: "POST",
                      headers: {
                        "Content-Type": "application/json",
                        ...(token ? { Authorization: `Bearer ${token}` } : {}),
                      },
                      body: JSON.stringify({
                        runId: workforceSummary.runId,
                        mp4Url: jobStatus.outputFile,
                        durationSeconds: lastStoryboardPayloadRef.current?.durationSeconds || 60,
                        scenes: lastStoryboardPayloadRef.current?.sceneBlueprint || [],
                        brollUrls: lastStoryboardPayloadRef.current?.brollUrls || {},
                        cycleNumber: 0,
                      }),
                    });
                    const data = await res.json().catch(() => ({}));
                    if (!res.ok || !data?.ok) {
                      throw new Error(data?.error || "Inspection failed.");
                    }
                    setInspectionResult(data.inspection);
                    toast.success(`Inspection complete: ${data.inspection?.overallScore ?? 0}/100`);
                  } catch (err: any) {
                    toast.error(err?.message || "Could not run MP4 inspection.");
                  } finally {
                    setIsInspectingRender(false);
                  }
                }}
              />
            )}

            {jobStatus.state === "ready" &&
              Array.isArray(lastStoryboardPayloadRef.current?.sceneBlueprint) &&
              lastStoryboardPayloadRef.current.sceneBlueprint.length > 0 && (() => {
                const scenes = lastStoryboardPayloadRef.current!.sceneBlueprint;
                const formatTs = (sec: number) => {
                  const s = Math.max(0, Math.floor(sec));
                  const mm = String(Math.floor(s / 60)).padStart(2, "0");
                  const ss = String(s % 60).padStart(2, "0");
                  return `${mm}:${ss}`;
                };
                const chapterLines = scenes.map((sc: any, idx: number) => {
                  const startSec = idx === 0 ? 0 : Number(sc?.narrationSegment?.startSeconds ?? idx * 10);
                  const title = String(sc?.headline || sc?.title || sc?.layoutType || `Section ${idx + 1}`).trim();
                  return `${formatTs(startSec)} ${title}`;
                });
                const chaptersText = chapterLines.join("\n");
                return (
                  <div className="mt-6 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
                    <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
                      <div>
                        <h3 className="text-sm font-black text-slate-900">YouTube Chapter Timestamps</h3>
                        <p className="text-xs text-slate-500">Paste directly into your YouTube video description.</p>
                      </div>
                      <button
                        type="button"
                        onClick={async () => {
                          try {
                            if (!navigator.clipboard?.writeText) {
                              throw new Error("Clipboard unavailable");
                            }
                            await navigator.clipboard.writeText(chaptersText);
                            toast.success("YouTube chapters copied!");
                          } catch {
                            toast.error("Unable to copy chapters. Please try again.");
                          }
                        }}
                        className="rounded-xl bg-slate-900 hover:bg-slate-800 px-3.5 py-2 text-xs font-bold text-white transition cursor-pointer"
                      >
                        Copy Chapters
                      </button>
                    </div>
                    <pre className="rounded-xl bg-slate-50 border border-slate-200 p-3.5 text-xs font-mono text-slate-700 whitespace-pre-wrap leading-relaxed">
                      {chaptersText}
                    </pre>
                  </div>
                );
              })()}
            </div>
          </div>
        ) : (
          <div className="flex-1 min-h-0 flex flex-col">
            <FacelessVideoStudio
              draftPrompt={
                draft.pendingDraft
                  ? {
                      title: typeof (draft.pendingDraft.state as Record<string, unknown>)?.topicTitle === "string"
                        ? String((draft.pendingDraft.state as Record<string, unknown>).topicTitle)
                        : undefined,
                      savedAtLabel: draft.lastSavedAt
                        ? `Saved ${new Date(draft.lastSavedAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}`
                        : undefined,
                      onResume: () => {
                        const d = draft.pendingDraft;
                        if (!d) return;
                        const s = d.state as Record<string, unknown>;
                        if (typeof s.topicTitle === "string") setTopicTitle(s.topicTitle);
                        if (typeof s.assetSourceMode === "string") updateVisualStyle({ assetSourceMode: s.assetSourceMode as "library" | "upload" | "mix" });
                        if (typeof s.facelessBgmMood === "string") setFacelessBgmMood(s.facelessBgmMood as "lofi" | "tech" | "mystery" | "acoustic" | "upbeat" | "dynamic" | "none");
                        if (typeof s.selectedBgmTrackId === "string") updateAudio({ bgmTrackId: s.selectedBgmTrackId });
                        if (typeof s.selectedBgmUrl === "string") updateAudio({ bgmUrl: s.selectedBgmUrl });
                        if (typeof s.facelessBgmVolume === "number") updateAudio({ bgmVolume: s.facelessBgmVolume });
                        if (typeof s.facelessPacingStyle === "string") setFacelessPacingStyle(s.facelessPacingStyle as "clean" | "cinematic" | "documentary" | "dynamic");
                        if (typeof s.facelessEnableSfx === "boolean") updateAudio({ enableSfx: s.facelessEnableSfx });
                        if (typeof s.subtitleStyle === "string") updateCaptions({ captionStyle: s.subtitleStyle });
                        if (typeof s.showCaptions === "boolean") updateCaptions({ captionsEnabled: s.showCaptions });
                        if (typeof s.captionAnimationStyle === "string") updateCaptions({ captionAnimationStyle: s.captionAnimationStyle as "mrbeast" | "handwriting" | "bouncy" | "smooth" | "capsule" | "decodingyt" });
                        if (typeof s.captionPosition === "string") updateCaptions({ captionPosition: s.captionPosition as "bottom" | "center" | "top" });
                        if (typeof s.visualTheme === "string") updateVisualStyle({ visualTheme: s.visualTheme });
                        if (typeof s.backgroundTheme === "string") updateVisualStyle({ backgroundTheme: s.backgroundTheme });
                        if (typeof s.customBgUrl === "string") updateVisualStyle({ customBgUrl: s.customBgUrl });
                        if (typeof s.fontFamily === "string") updateVisualStyle({ fontFamily: s.fontFamily });
                        if (typeof s.accentFont === "string") updateVisualStyle({ accentFont: s.accentFont });
                        if (typeof s.bgmEnabled === "boolean") updateAudio({ bgmEnabled: s.bgmEnabled });
                        if (typeof s.removeAiWatermark === "boolean") setRemoveAiWatermark(s.removeAiWatermark);
                        if (typeof s.mediaKey === "string" && s.mediaKey) {
                          cachedAudioKeyRef.current = s.mediaKey;
                        }
                        if (s.brollUrls && typeof s.brollUrls === "object") {
                          setPlannedBrollUrls(s.brollUrls as Record<number, string>);
                        }
                        setRestoredStudioDraft({
                          step: typeof d.step === "number" ? d.step : undefined,
                          sceneBlueprint: Array.isArray(s.sceneBlueprint) ? s.sceneBlueprint : undefined,
                          brollUrls: s.brollUrls && typeof s.brollUrls === "object" ? (s.brollUrls as Record<number, string>) : undefined,
                          transcriptText: typeof s.transcriptText === "string" ? s.transcriptText : undefined,
                          transcriptSegments: Array.isArray(s.transcriptSegments) ? s.transcriptSegments : undefined,
                          originalWords: Array.isArray(s.originalWords) ? s.originalWords : undefined,
                          audioDurationSec: typeof s.audioDurationSec === "number" ? s.audioDurationSec : undefined,
                          audioUrl: typeof s.audioUrl === "string" ? s.audioUrl : undefined,
                          mediaKey: typeof s.mediaKey === "string" ? s.mediaKey : undefined,
                        });
                        draft.dismissDraftPrompt();
                        toast.success("Resumed your saved draft.");
                      },
                      onDiscard: draft.clearDraft,
                    }
                  : null
              }
              workforceBar={
                <FacelessWorkforceToggleBar
                  enabled={useAutonomousWorkforce}
                  onToggle={setUseAutonomousWorkforce}
                  summary={workforceSummary}
                />
              }
              userId={user?.id}
            selectedFile={selectedFile}
            onSelectFile={(file: File | null) => {
              setSelectedFile(file);
              cachedAudioKeyRef.current = "";
              setPlanningError(null);
              setPlanningMessage("");
            }}
            topicTitle={topicTitle}
            onTopicTitleChange={setTopicTitle}
            showCaptions={showCaptions}
            onShowCaptionsChange={(v) => updateCaptions({ captionsEnabled: v })}
            subtitleStyle={subtitleStyle}
            onSubtitleStyleChange={(s) => updateCaptions({ captionStyle: s })}
            captionAnimationStyle={captionAnimationStyle}
            onCaptionAnimationStyleChange={(a) => updateCaptions({ captionAnimationStyle: a })}
            captionPosition={captionPosition}
            onCaptionPositionChange={(p) => updateCaptions({ captionPosition: p })}
            facelessBgmMood={facelessBgmMood}
            onBgmMoodChange={setFacelessBgmMood}
            selectedBgmTrackId={selectedBgmTrackId}
            onBgmTrackSelect={(trackId, url) => {
              updateAudio({ bgmTrackId: trackId, bgmUrl: url });
            }}
            facelessBgmVolume={facelessBgmVolume}
            onBgmVolumeChange={(v) => updateAudio({ bgmVolume: v })}
            facelessPacingStyle={facelessPacingStyle}
            onPacingStyleChange={setFacelessPacingStyle}
            facelessEnableSfx={facelessEnableSfx}
            onEnableSfxChange={(v) => updateAudio({ enableSfx: v })}
            restoredDraft={restoredStudioDraft}
            onDraftChange={setStudioDraftSnapshot}
            visualTheme={visualTheme}
            onVisualThemeChange={(t) => updateVisualStyle({ visualTheme: t })}
            backgroundTheme={backgroundTheme}
            onBackgroundThemeChange={(t) => updateVisualStyle({ backgroundTheme: t })}
            fontFamily={fontFamily}
            onFontFamilyChange={(f) => updateVisualStyle({ fontFamily: f })}
            accentFont={accentFont}
            onAccentFontChange={(f) => updateVisualStyle({ accentFont: f })}
            remainingCredits={billingEntitlement?.usage?.remaining}
            bgmEnabled={bgmEnabled}
            onBgmEnabledChange={(v) => updateAudio({ bgmEnabled: v })}
            customBgUrl={customBgUrl}
            onCustomBgUrlChange={(u) => updateVisualStyle({ customBgUrl: u })}
            onCustomBgFileSelect={(f) => updateVisualStyle({ customBgFile: f })}
            assetSourceMode={assetSourceMode}
            onAssetSourceModeChange={(m) => updateVisualStyle({ assetSourceMode: m })}
            uploadedImageFiles={facelessImageFiles}
            onUploadedImageFilesChange={(files) => {
              setFacelessImageFiles(files);
              if (files.length === 0) cachedUploadedImagesRef.current.clear();
            }}
            onUploadCustomImages={uploadCustomImageFiles}
            onTranscribeAndPlan={handleTranscribeAndPlan}
            isPlanning={isPlanningAudio}
            planningMessage={planningMessage}
            planningError={planningError}
            onClearPlanningError={() => {
              setPlanningError(null);
              setPlanningMessage("");
            }}
            onGenerate={handleStartRender}
            isGenerating={false}
            renderedVideoUrl={jobStatus.outputFile}
            onSceneBlueprintChange={setPlannedBlueprint}
            initialSceneBlueprint={plannedBlueprint}
            initialBrollUrls={plannedBrollUrls}
            removeAiWatermark={removeAiWatermark}
            onRemoveAiWatermarkChange={setRemoveAiWatermark}
          />
          </div>
        )}
      </main>

      <MainPipelineCancelModal
        open={showCancelModal}
        isCancelling={isCancelling}
        title="Cancel Video Generation?"
        continueLabel="Keep Rendering"
        onClose={() => setShowCancelModal(false)}
        onConfirm={handleCancelRender}
      />
    </div>
  );
}
