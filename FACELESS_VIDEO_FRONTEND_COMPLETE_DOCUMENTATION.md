# ItnaVideo — Faceless Video (16:9) Frontend Studio Complete Documentation & Source Code

This is a single, self-contained technical & UI/UX audit document containing the complete architecture, user workflow, and **full untruncated source code** of the **Faceless Video (16:9)** Frontend Studio.

---

## 1. Product & Studio Overview

- **Route**: `/dashboard/faceless-video`
- **Format & Limits**: Strictly **16:9 landscape (1920×1080, 30 FPS)**, maximum duration **5 minutes (300 seconds)**.
- **Creation Mode**: **Manual Mode** only (Creator Reference Mode has been removed from Faceless Video).
- **7-Step Studio Pipeline (`FACELESS_STEPS`)**:
  - **Step 0 — Overview**: Hero overview, 5:00 timeline indicator, and 6-card creation pipeline roadmap.
  - **Step 1 — Upload**: Optional video title, drag-and-drop / file browse / mic recording (`VideoNarrationInput`), Asset Usage mode (`AssetUsageSelector`), waveform playback, and transcript review/edit + AI re-planning.
  - **Step 2 — Audio & Music**: 2-tab panel for Background Music (`BackgroundMusic`: library, custom upload, or none) and Auto-Ducking (`AudioDucking`: Gentle `-8 dB`, Balanced `-14 dB`, Podcast `-20 dB`).
  - **Step 3 — Captions**: Enable/disable captions, 32+ kinetic subtitle presets, caption position, and pacing style (`VideoCaptionStylePicker`).
  - **Step 4 — Fonts**: Primary heading/body font and handwritten accent font selection (`VideoFontPicker`).
  - **Step 5 — Canvas**: Brand Motion Presets (`BrandMotionPresetsPanel`), 28+ background colors & 4 studio textures (`VideoBackgroundColorPicker`), and Taste Reference Board (`TasteReferenceBoard`).
  - **Step 6 — Edit & Download**: Interactive timeline & scene editor (`VideoEditor`), frame-by-frame preview panel (`FrameByFramePreviewPanel`), quick audio/caption overrides, pre-render preflight modal, credit confirmation, and MP4 render progress/download (`InteractiveRenderEngine`).

---

## 2. Shell Layout & Responsiveness

- **Shell Structure (`FacelessVideoStudio.tsx`)**:
  - Full-height flex column (`h-full flex flex-col`).
  - **Row 1**: Sticky top `StudioStepper` bar (horizontally scrollable on mobile with auto-centering active step).
  - **Row 2**: Scrollable workspace (`flex-1 overflow-y-auto`) containing the active step content (`max-w-6xl mx-auto`).
  - **Row 3**: Sticky bottom navigation bar with `Back`, `Step X/6 • Credits`, topic summary, and `Next` / `Create Faceless Video` CTA.
- **State & Backend Integration (`FacelessVideoPageClient.tsx`)**:
  - Manages Supabase auth/credits, S3 presigned media uploads, draft persistence (`useMainPipeline`), `POST /api/videos/plan-faceless-video` (transcription + AI scene blueprint), and `POST /api/videos/jobs` (render dispatch) + status polling.

---

## 3. Included Source Files (22 Files)

1. `app/dashboard/faceless-video/page.tsx`
2. `components/dashboard/subpages/FacelessVideoPageClient.tsx`
3. `components/dashboard/FacelessVideoStudio.tsx`
4. `components/dashboard/shared/StudioHeader.tsx`
5. `components/dashboard/shared/StudioStepper.tsx`
6. `components/dashboard/shared/AssetUsageSelector.tsx`
7. `components/dashboard/WatermarkRemoverToggle.tsx`
8. `components/dashboard/FacelessStoryboardTimeline.tsx`
9. `components/editor/VideoEditor.tsx`
10. `components/render/InteractiveRenderEngine.tsx`
11. `UILibrary/VideoNarrationInput.tsx`
12. `UILibrary/BackgroundMusic.tsx`
13. `UILibrary/AudioDucking.tsx`
14. `UILibrary/VideoCaptionStylePicker.tsx`
15. `UILibrary/VideoFontPicker.tsx`
16. `UILibrary/VideoBackgroundColorPicker.tsx`
17. `UILibrary/BrandMotionPresetsPanel.tsx`
18. `UILibrary/TasteReferenceBoard.tsx`
19. `UILibrary/FrameByFramePreviewPanel.tsx`
20. `UILibrary/videoscenes.tsx`
21. `UILibrary/CaptionPreviewWords.tsx`
22. `UILibrary/ModernToggleSwitch.tsx`

---

## 4. Complete Source Code


### File: `app/dashboard/faceless-video/page.tsx` (8 lines)

```tsx
export const dynamic = "force-dynamic";

import FacelessVideoPageClient from "@/components/dashboard/subpages/FacelessVideoPageClient";

export default function FacelessVideoPage() {
  return <FacelessVideoPageClient />;
}

```


### File: `components/dashboard/subpages/FacelessVideoPageClient.tsx` (990 lines)

```tsx
"use client";
import { toast } from "sonner";

import React, { useState, useEffect, useRef } from "react";
import Link from "next/link";
import StudioHeader from "@/components/dashboard/shared/StudioHeader";
import { useRouter } from "next/navigation";
import BrandLogo from "@/components/brand/BrandLogo";
import { supabase } from "@/lib/supabase/client";
import { AWS_BGM_TRACKS } from "@/UILibrary/BackgroundMusic";
import { FacelessVideoStudio } from "@/components/dashboard/FacelessVideoStudio";
import InteractiveRenderEngine from "@/components/render/InteractiveRenderEngine";
import { ArrowLeft, Loader2 } from "lucide-react";
import { FeaturePaywall } from "@/components/dashboard/FeaturePaywall";
import { MainPipelineCancelModal, MainPipelineDraftBanner, useMainPipeline } from "@/components/dashboard/main-pipeline";
import { trackEvent } from "@/components/analytics/PostHogProvider";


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
      bgmTrackId: AWS_BGM_TRACKS[0]?.id || "not-for-nothing-otis-mcdonald",
      bgmUrl: AWS_BGM_TRACKS[0]?.path || "https://storage.googleapis.com/itnavideo-assets/assets/reusable/music/not-for-nothing-otis-mcdonald.mp3",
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
  const cachedAudioKeyRef = useRef<string>("");
  const cachedUploadedImagesRef = useRef<Map<string, { key: string; url: string }>>(new Map());
  const lastStoryboardPayloadRef = useRef<any>(null);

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
      const res = await fetch("/api/media/presign", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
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

  // STEP 1 -> 2: Plan & Transcribe Handler (supports >5 min auto-trim)
  const handleTranscribeAndPlan = async (
    audioFile: File,
    brandNamesHint?: string,
    durationSecondsHint?: number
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
          fileName: selectedFile?.name || "youtube-audio-5m.mp3",
          contentType: selectedFile?.type || "audio/mpeg",
          mediaType: "audio",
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
          bgmEnabled: activeStoryboard?.bgmEnabled !== false,
          bgmVolume: typeof activeStoryboard?.bgmVolume === "number" ? activeStoryboard.bgmVolume : (typeof activeStoryboard?.facelessBgmVolume === "number" ? activeStoryboard.facelessBgmVolume : facelessBgmVolume),
          facelessBgmVolume: typeof activeStoryboard?.bgmVolume === "number" ? activeStoryboard.bgmVolume : (typeof activeStoryboard?.facelessBgmVolume === "number" ? activeStoryboard.facelessBgmVolume : facelessBgmVolume),
          bgmUrl: customBgmKey ? undefined : (activeStoryboard?.bgmUrl || (facelessBgmMood === "none" ? "" : selectedBgmUrl)),
          bgmTrackId: customBgmKey ? "custom" : (activeStoryboard?.bgmTrackId || selectedBgmTrackId),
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
          sceneTransitionStyle: activeStoryboard?.sceneTransitionStyle || "crossfade",
          fontFamily: activeStoryboard?.fontFamily || fontFamily || "Montserrat",
          accentFont: activeStoryboard?.accentFont || accentFont || "Caveat",
          customBgUrl: activeStoryboard?.customBgUrl || resolvedCustomBgUrl || "",
          sceneBlueprint: finalSceneBlueprint,
          brollUrls: finalBrollUrls,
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
          headers: { "Content-Type": "application/json" },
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
              const histRes = await fetch(`/api/videos/history?userId=${encodeURIComponent(user.id)}`);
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
            bucketName,
            title: plannedTitle,
            startedAt,
            durationSeconds: audioDuration,
          })
        );
      } catch { }

      setJobStatus({
        state: "rendering",
        message: "Initializing render cluster and aligning scene timelines...",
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
    const MAX_TRANSIENT_POLL_ERRORS = 4;

    pollIntervalRef.current = setInterval(async () => {
      if (isPollInFlight) return;
      isPollInFlight = true;
      attempts++;
      if (attempts > MAX_ATTEMPTS) {
        if (pollIntervalRef.current) clearInterval(pollIntervalRef.current);
        renderRequestInFlightRef.current = false;
        localStorage.removeItem("itnavideo_faceless_active_job");
        setJobStatus({
          state: "error",
          message: "Render took longer than expected. Please check back shortly or retry.",
        });
        return;
      }

      try {
        const params = new URLSearchParams({
          renderId,
          bucketName,
          userId: user?.id || "",
          mode: "facelessVideo",
          title,
          attempt: String(attempts),
        });

        const statusRes = await fetch(`/api/videos/jobs/status?${params.toString()}`);
        const statusPayload = await statusRes.json().catch(() => ({}));

        if (!statusRes.ok || !statusPayload.ok) {
          const isTransientHttp = statusRes.status >= 500 || statusRes.status === 429;
          if (isTransientHttp && consecutivePollErrors < MAX_TRANSIENT_POLL_ERRORS) {
            consecutivePollErrors++;
            console.warn(`[FacelessVideo] Transient poll status ${statusRes.status} (${consecutivePollErrors}/${MAX_TRANSIENT_POLL_ERRORS})`);
            return;
          }
          if (pollIntervalRef.current) clearInterval(pollIntervalRef.current);
          renderRequestInFlightRef.current = false;
          localStorage.removeItem("itnavideo_faceless_active_job");
          setJobStatus({
            state: "error",
            message: statusPayload.error || "Unable to check rendering progress.",
          });
          return;
        }
        consecutivePollErrors = 0;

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
        console.warn("[FacelessVideo] Polling loop transient error:", pollErr);
      } finally {
        isPollInFlight = false;
      }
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
        aspectRatioLabel="16:9 Cinema"
        alternateFormat={{
          label: "Switch to 9:16 Shorts",
          href: "/dashboard/faceless-shorts",
        }}
        userRemainingCredits={billingEntitlement?.usage?.remaining ?? 0}
        isWorking={Boolean(jobStatus.state !== 'idle' && jobStatus.state !== 'ready')}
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
              }}
              onDiscard={draft.clearDraft}
            />
          </div>
        )}
        {billingEntitlement && isLocked ? (
          <FeaturePaywall
            featureName="Faceless Video"
            description="Turn voiceover narration into 16:9 documentary-style faceless videos. Free accounts can use Auto Captions and the YouTube Subtitles Generator — upgrade to render faceless videos in 1080p on the cloud."
          />
        ) : jobStatus.state !== "idle" ? (
          <div className="max-w-4xl mx-auto py-6 px-4 overflow-y-auto w-full">
            <InteractiveRenderEngine
              mode="facelessVideo"
              status={{
                state: jobStatus.state === "cancelled" ? "error" : (jobStatus.state as any),
                message: jobStatus.state === "cancelled" ? "Generation cancelled" : (jobStatus.message || "Generating 16:9 widescreen faceless video..."),
                progress: jobStatus.progress,
                outputFile: jobStatus.outputFile,
                title: jobStatus.title || topicTitle || selectedFile?.name?.replace(/\.[^/.]+$/, "") || "Faceless AI Video",
              }}
              title={jobStatus.title || topicTitle || (selectedFile?.name ? selectedFile.name.replace(/\.[^/.]+$/, "") : "") || "Faceless AI Video"}
              fileName={selectedFile?.name}
              onRetry={() => handleStartRender()}
              onReset={() => {
                setSelectedFile(null);
                setFacelessImageFiles([]);
                cachedAudioKeyRef.current = "";
                cachedUploadedImagesRef.current.clear();
                lastStoryboardPayloadRef.current = null;
                setPlanningError(null);
                setPlanningMessage("");
                setJobStatus({ state: "idle" });
              }}
              onCancel={() => setShowCancelModal(true)}
            />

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
                        onClick={() => {
                          navigator.clipboard?.writeText(chaptersText);
                          toast.success("YouTube chapters copied to clipboard!");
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
        ) : (
          <FacelessVideoStudio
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

```


### File: `components/dashboard/FacelessVideoStudio.tsx` (3234 lines)

```tsx
"use client";

import React, { useState, useRef, useEffect, useMemo } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { VideoBackgroundColorPicker } from "@/UILibrary/VideoBackgroundColorPicker";
import {
  BackgroundMusic,
  AWS_BGM_TRACKS,
  getBgmTrackAudioUrl,
} from "@/UILibrary/BackgroundMusic";
import { AudioDucking } from "@/UILibrary/AudioDucking";
import {
  VideoCaptionStylePicker,
  ALL_VIDEO_CAPTION_STYLES,
} from "@/UILibrary/VideoCaptionStylePicker";
import { VideoFontPicker } from "@/UILibrary/VideoFontPicker";
import { VideoScenes, type SceneTransitionStyle } from "@/UILibrary/videoscenes";
import { TasteReferenceBoard } from "@/UILibrary/TasteReferenceBoard";
import { FrameByFramePreviewPanel } from "@/UILibrary/FrameByFramePreviewPanel";
import {
  BrandMotionPresetsPanel,
  type BrandColorLockConfig,
} from "@/UILibrary/BrandMotionPresetsPanel";
import {
  autoFixFacelessScenes,
  runFacelessPreflightCheck,
} from "@/services/ai/preRenderPreflightCheck";
import type { BrandMotionPreset } from "@/lib/brandMotionPresets";
import {
  loadSavedBrollLibrary,
  removeBrollClipFromLibrary,
  saveBrollClipToLibrary,
  type SavedBrollItem,
} from "@/lib/brollLibrary";
import { VideoNarrationInput } from "@/UILibrary/VideoNarrationInput";
import {
  AssetUsageSelector,
  type AssetUsageMode,
  toBackendAssetMode,
  fromBackendAssetMode,
  allowsCustomUploads,
} from "@/components/dashboard/shared/AssetUsageSelector";
import type { CanvasTexture } from "@/video-components/backgrounds/backgroundColors";
import {
  Loader2,
  Sparkles,
  Upload,
  UploadCloud,
  Volume2,
  VolumeX,
  Check,
  CheckCircle2,
  Trash2,
  Play,
  Pause,
  AlertCircle,
  RefreshCw,
  Tv,
  X,
  FileText,
  RotateCcw,
  BookOpen,
  Tag,
  Music,
  Sliders,
  ChevronDown,
  ChevronUp,
  Layers,
  Zap,
  Film,
  Video,
  Image as ImageIcon,
  CheckCheck,
  Edit3,
  Save,
  Lock,
  ShieldCheck,
  Mic,
  Type,
  ArrowRight,
  ArrowLeftRight,
  Plus,
  Search,
  Headphones,
  Clock,
  ChevronRight,
  Link as LinkIcon,
  Palette,
} from "lucide-react";
import { WatermarkRemoverToggle } from "@/components/dashboard/WatermarkRemoverToggle";
import { StudioStepsBar as StudioStepper } from "@/components/dashboard";
import { FacelessStoryboardTimeline } from "@/components/dashboard/FacelessStoryboardTimeline";
import { MAX_FACELESS_VIDEO_SECONDS } from "@/VideoTypes/constants";
import { FacelessLongVideoTemplate, type FacelessLongVideoProps } from "@/VideoTypes/FACELESS_LONG_VIDEO/VideoBuilder";
import { VideoEditor } from "@/components/editor/VideoEditor";
import { splitCaptionChunksToShortPills } from "@/video-components/captions/videocaptions";
import { THIRTY_TWO_CAPTION_STYLES } from "@/video-components/captions/captionStyles";
import {
  ThreeDClapperboardIcon,
} from "@/UILibrary/ThreeDimensionalIcons";
import {
  STYLE_PREVIEW_WORDS,
  renderPreviewCaptionWords,
} from "@/UILibrary/CaptionPreviewWords";
import { MASTER_THEMES, type VideoVisualTheme } from "@/services/design/visualDesignSystem";
import { buildFacelessCreativeAssetsPlan } from "@/services/ai/visualLibraryBridge";
import { runPreRenderQualityCheck } from "@/services/video-pipeline/preRenderQualityCheck";

export const FACELESS_STEPS = [
  { step: 0, title: "Overview", desc: "Process & Time" },
  { step: 1, title: "Upload", desc: "Audio & Script" },
  { step: 2, title: "Audio & Music", desc: "BGM & Auto-Ducking" },
  { step: 3, title: "Captions", desc: "Kinetic Presets" },
  { step: 4, title: "Fonts", desc: "Typography & Accent" },
  { step: 5, title: "Canvas", desc: "Backdrop Tone" },
  { step: 6, title: "Edit & Download", desc: "Preview & Export" },
] as const;

import {
  POPULAR_STUDIO_FONTS,
  POPULAR_ACCENT_FONTS,
  type StudioFontOption,
} from "@/video-components/fonts/fontCatalog";

export { POPULAR_STUDIO_FONTS, POPULAR_ACCENT_FONTS, type StudioFontOption };

import {
  GITHUB_REMOTION_CAPTION_STYLES,
} from "@/video-components/16x9/catalogs/facelessVideoCatalog";

import {
  ModernToggleSwitch,
  type ModernToggleSwitchProps,
} from "@/UILibrary/ModernToggleSwitch";
export { ModernToggleSwitch, type ModernToggleSwitchProps };

export interface FacelessVideoStudioProps {
  selectedFile: File | null;
  onSelectFile: (file: File | null) => void;

  topicTitle?: string;
  onTopicTitleChange?: (val: string) => void;

  showCaptions?: boolean;
  onShowCaptionsChange?: (val: boolean) => void;

  subtitleStyle?: string;
  onSubtitleStyleChange?: (style: string) => void;

  captionAnimationStyle?: "mrbeast" | "handwriting" | "bouncy" | "smooth" | "capsule" | "decodingyt";
  onCaptionAnimationStyleChange?: (val: "mrbeast" | "handwriting" | "bouncy" | "smooth" | "capsule" | "decodingyt") => void;

  captionPosition?: "bottom" | "center" | "top";
  onCaptionPositionChange?: (val: "bottom" | "center" | "top") => void;

  facelessBgmMood?: "lofi" | "tech" | "mystery" | "acoustic" | "upbeat" | "dynamic" | "none";
  onBgmMoodChange?: (val: "lofi" | "tech" | "mystery" | "acoustic" | "upbeat" | "dynamic" | "none") => void;

  userId?: string;
  selectedBgmTrackId?: string;
  onBgmTrackSelect?: (trackId: string, trackUrl: string) => void;

  facelessBgmVolume?: number;
  onBgmVolumeChange?: (val: number) => void;

  facelessPacingStyle?: "clean" | "cinematic" | "documentary" | "dynamic";
  onPacingStyleChange?: (style: "clean" | "cinematic" | "documentary" | "dynamic") => void;

  facelessEnableSfx?: boolean;
  onEnableSfxChange?: (enabled: boolean) => void;

  visualTheme?: string;
  onVisualThemeChange?: (themeId: string) => void;

  creatorStyle?: string;
  onCreatorStyleChange?: (id: string | null) => void;

  fontFamily?: string;
  onFontFamilyChange?: (font: string) => void;
  accentFont?: string;
  onAccentFontChange?: (font: string) => void;
  remainingCredits?: number;

  bgmEnabled?: boolean;
  onBgmEnabledChange?: (enabled: boolean) => void;

  backgroundTheme?: string;
  onBackgroundThemeChange?: (theme: string) => void;
  customBgUrl?: string;
  onCustomBgUrlChange?: (url: string) => void;
  onCustomBgFileSelect?: (file: File | null) => void;

  onGenerate: (storyboardPayload?: any) => void;
  isGenerating: boolean;
  renderedVideoUrl?: string;

  assetSourceMode?: "library" | "upload" | "mix";
  onAssetSourceModeChange?: (mode: "library" | "upload" | "mix") => void;

  uploadedImageFiles?: File[];
  onUploadedImageFilesChange?: (files: File[]) => void;

  onTranscribeAndPlan?: (
    audioFile: File,
    brandNamesHint?: string,
    durationSecondsHint?: number,
    creatorStyleOverride?: string
  ) => Promise<{
    transcript: string;
    segments: Array<{ start: number; end: number; text: string }>;
    words?: Array<{ word: string; start: number; end: number }>;
    sceneBlueprint: any[];
    brollUrls: Record<number, string>;
    sfxEvents?: any[];
    durationSeconds: number;
    warnings?: string[];
    uploadedAssets?: any[];
    availableAssetsPool?: any[];
    mediaKey?: string;
    audioUrl?: string;
    wasTrimmed?: boolean;
    originalDurationSeconds?: number;
  } | null>;
  isPlanning?: boolean;
  planningMessage?: string;
  planningError?: string | null;
  onClearPlanningError?: () => void;
  onSceneBlueprintChange?: (blueprint: any[]) => void;
  initialSceneBlueprint?: any[];
  initialBrollUrls?: Record<number, string>;
  removeAiWatermark?: boolean;
  onRemoveAiWatermarkChange?: (enabled: boolean) => void;
  restoredDraft?: {
    step?: number;
    sceneBlueprint?: any[];
    brollUrls?: Record<number, string>;
    transcriptText?: string;
    transcriptSegments?: any[];
    originalWords?: any[];
    audioDurationSec?: number;
    audioUrl?: string;
    mediaKey?: string;
  } | null;
  onDraftChange?: (snapshot: {
    step: number;
    sceneBlueprint: any[];
    brollUrls: Record<number, string>;
    transcriptText: string;
    transcriptSegments: any[];
    originalWords: any[];
    audioDurationSec: number;
    audioUrl?: string;
    mediaKey?: string;
  }) => void;
}


const ALL_FACELESS_CAPTION_STYLES = [...THIRTY_TWO_CAPTION_STYLES, ...GITHUB_REMOTION_CAPTION_STYLES];

export const FacelessVideoStudio: React.FC<FacelessVideoStudioProps> = ({
  selectedFile,
  onSelectFile,
  topicTitle = "",
  onTopicTitleChange,
  showCaptions = true,
  onShowCaptionsChange,
  subtitleStyle = "glow-viral",
  onSubtitleStyleChange,
  captionAnimationStyle = "smooth",
  onCaptionAnimationStyleChange,
  captionPosition = "bottom",
  onCaptionPositionChange,
  facelessBgmMood = "upbeat",
  onBgmMoodChange,
  userId = "",
  selectedBgmTrackId = AWS_BGM_TRACKS[0]?.id || "not-for-nothing-otis-mcdonald",
  onBgmTrackSelect,
  facelessBgmVolume = 0.12,
  onBgmVolumeChange,
  facelessPacingStyle = "cinematic",
  onPacingStyleChange,
  facelessEnableSfx = true,
  onEnableSfxChange,
  visualTheme = "modern-saas",
  onVisualThemeChange,
  creatorStyle,
  onCreatorStyleChange,
  fontFamily,
  onFontFamilyChange,
  accentFont = "Caveat",
  onAccentFontChange,
  remainingCredits,
  bgmEnabled = true,
  onBgmEnabledChange,
  backgroundTheme = "solid-white",
  onBackgroundThemeChange,
  customBgUrl,
  onCustomBgUrlChange,
  onCustomBgFileSelect,
  onGenerate,
  isGenerating,
  renderedVideoUrl,
  assetSourceMode = "library",
  onAssetSourceModeChange,
  uploadedImageFiles = [],
  onUploadedImageFilesChange,
  onTranscribeAndPlan,
  isPlanning = false,
  planningMessage = "",
  planningError = null,
  onClearPlanningError,
  onSceneBlueprintChange,
  initialSceneBlueprint,
  initialBrollUrls,
  removeAiWatermark = true,
  onRemoveAiWatermarkChange,
  restoredDraft,
  onDraftChange,
}) => {
  const [disableCustomUploads, setDisableCustomUploads] = useState<boolean>(false);
  const assetUsageMode: AssetUsageMode = fromBackendAssetMode(assetSourceMode, disableCustomUploads);
  const handleAssetUsageModeChange = (nextMode: AssetUsageMode) => {
    setDisableCustomUploads(nextMode === "no-uploads");
    onAssetSourceModeChange?.(toBackendAssetMode(nextMode));
    if (nextMode === "no-uploads" || nextMode === "platform") {
      onUploadedImageFilesChange?.([]);
      setSceneCustomImageFiles({});
    }
  };
  const [currentStep, setCurrentStep] = useState<number>(selectedFile ? 1 : 0);
  const [audioSectionTab, setAudioSectionTab] = useState<"music" | "ducking">("music");

  const activeSteps = FACELESS_STEPS;

  useEffect(() => {
    if (selectedFile && currentStep === 0) {
      setCurrentStep(1);
    }
  }, [selectedFile]);

  // Transcribed state
  const [transcriptText, setTranscriptText] = useState("");
  const [editableTranscript, setEditableTranscript] = useState("");
  const [plannedTranscriptSnapshot, setPlannedTranscriptSnapshot] = useState("");
  const [isTranscriptDirty, setIsTranscriptDirty] = useState(false);
  const [showTranscriptionModal, setShowTranscriptionModal] = useState(false);
  const transcriptionInFlightRef = useRef(false);
  const [transcriptSavedFeedback, setTranscriptSavedFeedback] = useState(false);
  const [isReplanningFromTranscript, setIsReplanningFromTranscript] = useState(false);
  const [transcriptReplanError, setTranscriptReplanError] = useState<string | null>(null);
  const [localPlanningError, setLocalPlanningError] = useState<string | null>(null);
  const effectivePlanningError = planningError || localPlanningError;
  const handleClearPlanningError = () => {
    setLocalPlanningError(null);
    onClearPlanningError?.();
  };
  const [transcriptSegments, setTranscriptSegments] = useState<any[]>([]);
  const [audioPlaybackRate, setAudioPlaybackRate] = useState<1 | 1.5>(1);
  const [originalWords, setOriginalWords] = useState<any[]>([]);
  const [sceneBlueprint, setSceneBlueprint] = useState<any[]>(initialSceneBlueprint || []);
  const [brollUrls, setBrollUrls] = useState<Record<number, string>>(initialBrollUrls || {});
  const [sfxEvents, setSfxEvents] = useState<any[]>([]);
  const [uploadedMediaKey, setUploadedMediaKey] = useState<string>("");
  const [editorLayerOverrides, setEditorLayerOverrides] = useState<{
    textLayers?: any[];
    imageLayers?: any[];
    mediaLayers?: any[];
  }>({});
  const createdBlobUrlsRef = useRef<Set<string>>(new Set());

  const createTrackedBlobUrl = (file: File, previousUrl?: string): string => {
    if (previousUrl && previousUrl.startsWith("blob:")) {
      URL.revokeObjectURL(previousUrl);
      createdBlobUrlsRef.current.delete(previousUrl);
    }
    const nextUrl = URL.createObjectURL(file);
    createdBlobUrlsRef.current.add(nextUrl);
    return nextUrl;
  };

  useEffect(() => {
    return () => {
      createdBlobUrlsRef.current.forEach((url) => URL.revokeObjectURL(url));
      createdBlobUrlsRef.current.clear();
    };
  }, []);

  const [audioPreviewUrl, setAudioPreviewUrl] = useState<string>("");

  useEffect(() => {
    if (!audioPreviewUrl && sceneBlueprint.length === 0) return;
    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => window.removeEventListener("beforeunload", onBeforeUnload);
  }, [audioPreviewUrl, sceneBlueprint.length]);

  useEffect(() => {
    if (Array.isArray(initialSceneBlueprint) && initialSceneBlueprint.length > 0 && sceneBlueprint.length === 0) {
      setSceneBlueprint(initialSceneBlueprint);
    }
  }, [initialSceneBlueprint]);

  useEffect(() => {
    if (initialBrollUrls && Object.keys(initialBrollUrls).length > 0 && Object.keys(brollUrls).length === 0) {
      setBrollUrls(initialBrollUrls);
    }
  }, [initialBrollUrls]);
  const [audioDurationSec, setAudioDurationSec] = useState<number>(0);

  const lastRestoredDraftRef = useRef<any>(null);
  useEffect(() => {
    if (!restoredDraft || lastRestoredDraftRef.current === restoredDraft) return;
    lastRestoredDraftRef.current = restoredDraft;
    if (Array.isArray(restoredDraft.sceneBlueprint) && restoredDraft.sceneBlueprint.length > 0) {
      setSceneBlueprint(restoredDraft.sceneBlueprint);
      onSceneBlueprintChange?.(restoredDraft.sceneBlueprint);
    }
    if (restoredDraft.brollUrls && Object.keys(restoredDraft.brollUrls).length > 0) {
      setBrollUrls(restoredDraft.brollUrls);
    }
    if (typeof restoredDraft.transcriptText === "string" && restoredDraft.transcriptText) {
      setTranscriptText(restoredDraft.transcriptText);
      setEditableTranscript(restoredDraft.transcriptText);
      if (Array.isArray(restoredDraft.sceneBlueprint) && restoredDraft.sceneBlueprint.length > 0) {
        setPlannedTranscriptSnapshot(restoredDraft.transcriptText.trim());
        setIsTranscriptDirty(false);
      }
    }
    if (Array.isArray(restoredDraft.transcriptSegments) && restoredDraft.transcriptSegments.length > 0) {
      setTranscriptSegments(restoredDraft.transcriptSegments);
    }
    if (Array.isArray(restoredDraft.originalWords) && restoredDraft.originalWords.length > 0) {
      setOriginalWords(restoredDraft.originalWords);
    }
    if (typeof restoredDraft.audioDurationSec === "number" && restoredDraft.audioDurationSec > 0) {
      setAudioDurationSec(restoredDraft.audioDurationSec);
    }
    if (typeof restoredDraft.audioUrl === "string" && restoredDraft.audioUrl && !restoredDraft.audioUrl.startsWith("blob:")) {
      setAudioPreviewUrl(restoredDraft.audioUrl);
    }
    if (typeof restoredDraft.mediaKey === "string" && restoredDraft.mediaKey) {
      setUploadedMediaKey(restoredDraft.mediaKey);
    }
    const rawStep =
      typeof restoredDraft.step === "number" && restoredDraft.step > 0
        ? restoredDraft.step
        : Array.isArray(restoredDraft.sceneBlueprint) && restoredDraft.sceneBlueprint.length > 0
          ? 2
          : 1;
    const targetStep = Math.min(FACELESS_STEPS[FACELESS_STEPS.length - 1].step, rawStep);
    setCurrentStep(targetStep);
  }, [restoredDraft, onSceneBlueprintChange]);

  useEffect(() => {
    if (!onDraftChange) return;
    const hasProgress =
      sceneBlueprint.length > 0 ||
      Boolean(transcriptText) ||
      Boolean(uploadedMediaKey) ||
      currentStep > 0;
    if (!hasProgress) return;
    onDraftChange({
      step: currentStep,
      sceneBlueprint,
      brollUrls,
      transcriptText,
      transcriptSegments,
      originalWords,
      audioDurationSec,
      audioUrl: audioPreviewUrl && !audioPreviewUrl.startsWith("blob:") ? audioPreviewUrl : undefined,
      mediaKey: uploadedMediaKey || undefined,
    });
  }, [
    onDraftChange,
    currentStep,
    sceneBlueprint,
    brollUrls,
    transcriptText,
    transcriptSegments,
    originalWords,
    audioDurationSec,
    audioPreviewUrl,
    uploadedMediaKey,
  ]);

  // Waveform Audio Player
  const [isPlayingAudio, setIsPlayingAudio] = useState(false);
  const [audioCurrentTime, setAudioCurrentTime] = useState(0);
  const [isAudioMuted, setIsAudioMuted] = useState(false);
  const audioPlayerRef = useRef<HTMLAudioElement | null>(null);

  const DEFAULT_BGM_TRACK_ID = AWS_BGM_TRACKS[0]?.id || "not-for-nothing-otis-mcdonald";

  const normalizeBgmTrackId = (rawId?: string): string => {
    const clean = String(rawId || "").trim();
    if (!clean) return DEFAULT_BGM_TRACK_ID;
    const exact = AWS_BGM_TRACKS.find((t) => t.id === clean);
    if (exact) return exact.id;
    const byPath = AWS_BGM_TRACKS.find((t) => t.path !== "none" && t.path.includes(clean));
    if (byPath) return byPath.id;
    return DEFAULT_BGM_TRACK_ID;
  };

  // Background Music State (Default 12%)
  const [activeBgmVolume, setActiveBgmVolume] = useState<number>(Math.round(facelessBgmVolume * 100) || 12);
  const [selectedBgmTrack, setSelectedBgmTrack] = useState<string>(
    normalizeBgmTrackId(selectedBgmTrackId)
  );
  const [activeVisualTheme, setActiveVisualTheme] = useState<string>(visualTheme || "modern-saas");
  const [activeFont, setActiveFont] = useState<string>(fontFamily || "Montserrat");
  const [activeAccentFont, setActiveAccentFont] = useState<string>(accentFont || "Caveat");
  useEffect(() => {
    if (accentFont) setActiveAccentFont(accentFont);
  }, [accentFont]);
  const handleSelectPrimaryFont = (fontId: string) => {
    setActiveFont(fontId);
    onFontFamilyChange?.(fontId);
  };
  const handleSelectAccentFont = (fontId: string) => {
    setActiveAccentFont(fontId);
    onAccentFontChange?.(fontId);
  };
  const [isBgmActive, setIsBgmActive] = useState<boolean>(bgmEnabled ?? true);
  const [bgmSourceMode, setBgmSourceMode] = useState<"library" | "custom">("library");
  const [customBgmFile, setCustomBgmFile] = useState<File | null>(null);
  const [customBgmUrl, setCustomBgmUrl] = useState<string>("");
  const [customBgmName, setCustomBgmName] = useState<string>("");

  // Canva Color Palette & Texture State
  const [activeBackgroundTheme, setActiveBackgroundTheme] = useState<string>(backgroundTheme || "solid-white");
  const [canvasTexture, setCanvasTexture] = useState<CanvasTexture>("solid");

  useEffect(() => {
    if (backgroundTheme) {
      setActiveBackgroundTheme(backgroundTheme);
    }
  }, [backgroundTheme]);

  // Storyboard Scene Editing & Swapping State (Audit Recommendation 1)
  const [swapModalSceneIndex, setSwapModalSceneIndex] = useState<number | null>(null);
  const [editSceneIndex, setEditSceneIndex] = useState<number | null>(null);
  const [editHeadlineInput, setEditHeadlineInput] = useState<string>("");
  const [editTakeawayInput, setEditTakeawayInput] = useState<string>("");
  const [editNarrationInput, setEditNarrationInput] = useState<string>("");
  const [editLayoutInput, setEditLayoutInput] = useState<string>("card_concept");
  const [editHighlightArrowInput, setEditHighlightArrowInput] = useState<boolean>(false);
  const [editConceptStickerInput, setEditConceptStickerInput] = useState<string>("none");
  const [editEdgeStyleInput, setEditEdgeStyleInput] = useState<"soft" | "elevated" | "bevel-3d">("soft");
  const [editLightingInput, setEditLightingInput] = useState<"clean" | "studio-rim" | "warm-glow">("clean");
  const [storyboardApproved, setStoryboardApproved] = useState<boolean>(false);
  const [sceneTransitionStyle, setSceneTransitionStyle] = useState<SceneTransitionStyle>("crossfade");
  const [motionBlurShutterAngle, setMotionBlurShutterAngle] = useState<number>(180);
  const [renderQualityMode, setRenderQualityMode] = useState<"draft" | "final">("final");
  const [brandColorLock, setBrandColorLock] = useState<BrandColorLockConfig>({
    enabled: false,
    primaryBgHex: "#FAF6F2",
    secondarySurfaceHex: "#FFFFFF",
    accentHex: "#EA580C",
  });
  const [showStep9QuickCustom, setShowStep9QuickCustom] = useState<boolean>(false);

  // Caption & Audio Ducking State (declared before previewCreativeAssetsPlan & hooks to avoid TDZ ReferenceError)
  const [autoDucking, setAutoDucking] = useState<boolean>(true);
  const [duckingStrength, setDuckingStrength] = useState<"gentle" | "balanced" | "podcast">("balanced");
  const [isCaptionsEnabled, setIsCaptionsEnabled] = useState<boolean>(showCaptions ?? true);

  useEffect(() => {
    setIsCaptionsEnabled(showCaptions ?? true);
  }, [showCaptions]);
  const [replanningSceneIndex, setReplanningSceneIndex] = useState<number | null>(null);
  const [sceneReplanError, setSceneReplanError] = useState<{ sceneIdx: number; message: string } | null>(null);
  const [showPreRenderModal, setShowPreRenderModal] = useState<boolean>(false);
  // Unused legacy player ref removed (VideoEditor manages Step 7 playback)
  const [step8CurrentFrame, setStep8CurrentFrame] = useState<number>(0);

  const totalSceneDurationSec = useMemo(() => {
    if (!sceneBlueprint || sceneBlueprint.length === 0) {
      return Math.max(5, Number((audioDurationSec || 30).toFixed(3)));
    }
    const sum = sceneBlueprint.reduce((acc, s) => acc + Number(s.duration || 5), 0);
    return Math.max(5, Number((audioDurationSec > 0 ? Math.max(audioDurationSec, sum) : sum).toFixed(3)));
  }, [sceneBlueprint, audioDurationSec]);

  const realPreviewCaptions = useMemo(() => {
    if (!transcriptSegments || transcriptSegments.length === 0) return [];
    const segWords: Array<Array<{ word: string; start: number; end: number }>> = transcriptSegments.map(() => []);
    for (const w of originalWords || []) {
      const wMid = (Number(w.start) + Number(w.end)) / 2;
      let bestIdx = 0;
      let bestDist = Infinity;
      for (let i = 0; i < transcriptSegments.length; i++) {
        const s = transcriptSegments[i];
        if (wMid >= s.start && wMid <= s.end) {
          bestIdx = i;
          break;
        }
        const dist = wMid < s.start ? s.start - wMid : wMid - s.end;
        if (dist < bestDist) {
          bestDist = dist;
          bestIdx = i;
        }
      }
      segWords[bestIdx].push(w);
    }
    const rawChunks = transcriptSegments.map((seg, idx) => ({
      text: seg.text,
      start: seg.start,
      end: seg.end,
      words: segWords[idx],
    }));
    return splitCaptionChunksToShortPills(rawChunks, { maxWords: 7, maxChars: 48, minDurationSec: 1.15 });
  }, [transcriptSegments, originalWords]);

  const activeBgmPreviewUrl = useMemo(() => {
    if (!isBgmActive) return undefined;
    if (bgmSourceMode === "custom" && customBgmUrl) return customBgmUrl;
    if (selectedBgmTrack === "none") return undefined;
    const found =
      AWS_BGM_TRACKS.find((t) => t.id === selectedBgmTrack) ||
      AWS_BGM_TRACKS.find((t) => t.path !== "none" && t.path.includes(selectedBgmTrack)) ||
      AWS_BGM_TRACKS[0];
    return found ? getBgmTrackAudioUrl(found, "16:9") : undefined;
  }, [isBgmActive, bgmSourceMode, customBgmUrl, selectedBgmTrack]);

  const previewCreativeAssetsPlan = useMemo(
    () =>
      buildFacelessCreativeAssetsPlan(sceneBlueprint, brollUrls, {
        aspectRatio: "16:9",
        videoTitle: topicTitle || "Faceless Video",
        captionsEnabled: isCaptionsEnabled,
        headingFont: activeFont,
        bodyFont: activeFont,
        backgroundTheme: activeBackgroundTheme || backgroundTheme || "solid-white",
        visualTheme: activeVisualTheme,
        bgmMood: facelessBgmMood,
        autoAttachS3Images: true,
      }),
    [
      sceneBlueprint,
      brollUrls,
      topicTitle,
      isCaptionsEnabled,
      activeFont,
      activeBackgroundTheme,
      backgroundTheme,
      activeVisualTheme,
      facelessBgmMood,
    ]
  );

  const step8PreviewInputProps = useMemo(
    () => ({
      title: topicTitle || "Faceless Video",
      durationSeconds: totalSceneDurationSec,
      audioSrc: audioPreviewUrl || undefined,
      bgmEnabled: isBgmActive && selectedBgmTrack !== "none",
      musicUrl: activeBgmPreviewUrl,
      bgmUrl: activeBgmPreviewUrl,
      musicVolume: isBgmActive && selectedBgmTrack !== "none" ? activeBgmVolume / 100 : 0,
      bgmVolume: isBgmActive && selectedBgmTrack !== "none" ? activeBgmVolume / 100 : 0,
      autoDucking,
      duckingDb: duckingStrength === "gentle" ? -8 : duckingStrength === "podcast" ? -20 : -14,
      sceneBlueprint,
      brollUrls,
      creativeAssetsPlan: previewCreativeAssetsPlan,
      enableSfx: facelessEnableSfx,
      facelessEnableSfx,
      sfxEvents: facelessEnableSfx ? sfxEvents : [],
      captions: realPreviewCaptions,
      showCaptions: isCaptionsEnabled,
      subtitleStyle,
      captionAnimationStyle,
      captionPosition,
      fontFamily: activeFont,
      headingFont: activeFont,
      typographyFont: activeFont,
      accentFont: activeAccentFont,
      backgroundTheme: activeBackgroundTheme,
      canvasTexture,
      sceneTransitionStyle,
      motionBlurShutterAngle,
      renderQualityMode,
      brandColorLock: brandColorLock.enabled ? brandColorLock : undefined,
      visualTheme: activeVisualTheme,
      pacingStyle: facelessPacingStyle,
      aspectRatio: "16:9" as const,
      watermark: false,
    }),
    [
      topicTitle,
      totalSceneDurationSec,
      audioPreviewUrl,
      activeBgmPreviewUrl,
      isBgmActive,
      selectedBgmTrack,
      activeBgmVolume,
      autoDucking,
      duckingStrength,
      sceneBlueprint,
      brollUrls,
      previewCreativeAssetsPlan,
      facelessEnableSfx,
      sfxEvents,
      realPreviewCaptions,
      isCaptionsEnabled,
      subtitleStyle,
      captionAnimationStyle,
      captionPosition,
      activeFont,
      activeAccentFont,
      activeBackgroundTheme,
      canvasTexture,
      sceneTransitionStyle,
      motionBlurShutterAngle,
      renderQualityMode,
      brandColorLock,
      activeVisualTheme,
      facelessPacingStyle,
    ]
  );

  const handleSelectAndSeekScene = (sceneNum: number, _startSeconds: number) => {
    setSelectedSceneForAssetSwap(sceneNum);
  };

  // Scene B-roll / Custom Image Management State
  const [selectedSceneForAssetSwap, setSelectedSceneForAssetSwap] = useState<number | null>(null);
  const [savedBrollLibrary, setSavedBrollLibrary] = useState<SavedBrollItem[]>([]);
  const [brollSaveDraft, setBrollSaveDraft] = useState<{
    sceneNum: number;
    url: string;
    label: string;
    tagsText: string;
  } | null>(null);

  // Studio Speed Shortcuts (Step 6 Storyboard: J/Left Prev, L/Right Next, E Edit)
  useEffect(() => {
    if (currentStep !== 6 || sceneBlueprint.length === 0) return;
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName?.toLowerCase();
      if (tag === "input" || tag === "textarea" || tag === "select") return;
      if (editSceneIndex !== null || showPreRenderModal || brollSaveDraft) return;

      if (e.key === "ArrowRight" || e.key.toLowerCase() === "l") {
        e.preventDefault();
        const curIdx = Math.max(
          0,
          sceneBlueprint.findIndex((s, i) => (s.sceneNumber || i + 1) === (selectedSceneForAssetSwap || 1))
        );
        const nextIdx = Math.min(sceneBlueprint.length - 1, curIdx + 1);
        const nextSc = sceneBlueprint[nextIdx];
        if (nextSc) {
          handleSelectAndSeekScene(nextSc.sceneNumber || nextIdx + 1, Number(nextSc.narrationSegment?.startSeconds ?? 0));
        }
      } else if (e.key === "ArrowLeft" || e.key.toLowerCase() === "j") {
        e.preventDefault();
        const curIdx = Math.max(
          0,
          sceneBlueprint.findIndex((s, i) => (s.sceneNumber || i + 1) === (selectedSceneForAssetSwap || 1))
        );
        const prevIdx = Math.max(0, curIdx - 1);
        const prevSc = sceneBlueprint[prevIdx];
        if (prevSc) {
          handleSelectAndSeekScene(prevSc.sceneNumber || prevIdx + 1, Number(prevSc.narrationSegment?.startSeconds ?? 0));
        }
      } else if (e.key.toLowerCase() === "e") {
        e.preventDefault();
        const curIdx = Math.max(
          0,
          sceneBlueprint.findIndex((s, i) => (s.sceneNumber || i + 1) === (selectedSceneForAssetSwap || 1))
        );
        handleOpenEditModal(curIdx);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [currentStep, sceneBlueprint, selectedSceneForAssetSwap, editSceneIndex, showPreRenderModal, brollSaveDraft]);

  useEffect(() => {
    const id = window.setTimeout(() => {
      setSavedBrollLibrary(loadSavedBrollLibrary());
    }, 0);
    return () => window.clearTimeout(id);
  }, []);

  const handleOpenSaveBrollModal = (sceneNum: number, url: string, defaultLabel: string) => {
    setBrollSaveDraft({
      sceneNum,
      url,
      label: defaultLabel,
      tagsText: "",
    });
  };

  const handleConfirmSaveBroll = () => {
    if (!brollSaveDraft) return;
    const tags = brollSaveDraft.tagsText
      .split(",")
      .map((t) => t.trim())
      .filter(Boolean);
    const { items } = saveBrollClipToLibrary({
      url: brollSaveDraft.url,
      label: brollSaveDraft.label,
      tags,
      aspectRatio: "16:9",
    });
    setSavedBrollLibrary(items);
    setBrollSaveDraft(null);
  };

  const handleDeleteBrollFromLibrary = (id: string) => {
    setSavedBrollLibrary(removeBrollClipFromLibrary(id));
  };

  const handleRemoveAssetFromScene = (sceneNum: number) => {
    setBrollUrls((prev) => {
      const next = { ...prev };
      delete next[sceneNum];
      return next;
    });
    setSceneBlueprint((prev) =>
      prev.map((sc) =>
        sc.sceneNumber === sceneNum ? { ...sc, assetUrl: undefined, brollUrl: undefined, assignedAssetId: undefined } : sc
      )
    );
  };

  const handleSceneCustomImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const targetSceneNum = uploadTargetSceneNum || selectedSceneForAssetSwap || 1;
    const prevSceneUrl = brollUrls[targetSceneNum];
    const localUrl = createTrackedBlobUrl(file, prevSceneUrl);
    setSceneCustomImageFiles((prev) => ({ ...prev, [targetSceneNum]: file }));
    handleAssignAssetToCurrentOrTarget(localUrl, targetSceneNum);
    setUploadTargetSceneNum(null);
    if (e.target) e.target.value = "";
  };

  const handleAssignAssetToCurrentOrTarget = (assetUrl: string, explicitSceneNum?: number) => {
    const targetSceneNum = explicitSceneNum || selectedSceneForAssetSwap || 1;
    setBrollUrls((prev) => ({
      ...prev,
      [targetSceneNum]: assetUrl,
    }));
    setSceneBlueprint((prev) =>
      prev.map((sc, idx) =>
        (sc.sceneNumber || idx + 1) === targetSceneNum ? { ...sc, assetUrl, brollUrl: assetUrl } : sc
      )
    );
  };

  const handleOpenEditModal = (sceneIdx: number) => {
    const sc = sceneBlueprint[sceneIdx];
    if (!sc) return;
    setEditSceneIndex(sceneIdx);
    // Use correct SceneBlueprintItem field names: heading, supportingText, narrationSegment.text
    setEditHeadlineInput(sc.heading || sc.title || sc.headline || "");
    setEditTakeawayInput(sc.supportingText || sc.keyTakeaway || "");
    setEditNarrationInput(sc.narrationSegment?.text || sc.narrationExcerpt || sc.description || "");
    setEditLayoutInput(sc.layoutType || "card_concept");
    setEditHighlightArrowInput(Boolean(sc.highlightArrow));
    setEditConceptStickerInput(sc.conceptSticker || "none");
    setEditEdgeStyleInput(sc.visualPolish?.edgeStyle || "soft");
    setEditLightingInput(sc.visualPolish?.lightingMood || "clean");
  };

  const handleSaveSceneEdits = () => {
    if (editSceneIndex === null) return;
    setSceneBlueprint((prev) =>
      prev.map((sc, i) =>
        i === editSceneIndex
          ? {
            ...sc,
            // Map to correct SceneBlueprintItem fields
            heading: editHeadlineInput,
            supportingText: editTakeawayInput,
            layoutType: editLayoutInput,
            highlightArrow: editHighlightArrowInput,
            conceptSticker: editConceptStickerInput,
            visualPolish: {
              edgeStyle: editEdgeStyleInput,
              lightingMood: editLightingInput,
            },
            // Preserve authoritative transcription narrationSegment untouched
            narrationSegment: sc.narrationSegment,
            // Also keep legacy aliases for backward compatibility
            title: editHeadlineInput,
            headline: editHeadlineInput,
            keyTakeaway: editTakeawayInput,
          }
          : sc
      )
    );
    setEditSceneIndex(null);
    setStoryboardApproved(false);
  };

  const handleReplanSingleScene = async (sceneIdx: number) => {
    const targetScene = sceneBlueprint[sceneIdx];
    if (!targetScene || replanningSceneIndex !== null) return;
    const narrationText =
      targetScene.narrationSegment?.text ||
      targetScene.narrationExcerpt ||
      targetScene.supportingText ||
      targetScene.heading ||
      "Key video insight";
    const startSec = Number(targetScene.narrationSegment?.startSeconds ?? targetScene.startSeconds ?? 0);
    const durSec = Math.max(2, Number(targetScene.duration || 5));

    setReplanningSceneIndex(sceneIdx);
    setSceneReplanError(null);
    try {
      const res = await fetch("/api/videos/plan-faceless-video", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          existingTranscript: narrationText,
          durationSeconds: durSec,
          existingSegments: [{ text: narrationText, start: startSec, end: startSec + durSec }],
          topicTitle: topicTitle.trim() || undefined,
          backgroundTheme: activeBackgroundTheme,
          fontFamily: activeFont,
          accentFont: activeAccentFont,
        }),
      });
      const data = await res.json().catch(() => ({}));
      const replanned = data?.sceneBlueprint?.[0];
      if (!res.ok || !data?.ok || !replanned) {
        throw new Error(data?.error || `Failed to re-plan Scene ${sceneIdx + 1}. Please retry.`);
      }
      const sceneNum = targetScene.sceneNumber || sceneIdx + 1;
      const replannedImg = replanned.assetUrl || replanned.brollUrl || data?.brollUrls?.[1] || data?.brollUrls?.["1"];
      setSceneBlueprint((prev) =>
        prev.map((sc, idx) =>
          idx === sceneIdx
            ? {
                ...replanned,
                sceneNumber: sceneNum,
                duration: targetScene.duration || replanned.duration,
                narrationSegment: targetScene.narrationSegment || replanned.narrationSegment,
                ...(replannedImg ? { assetUrl: replannedImg, brollUrl: replannedImg } : {}),
              }
            : sc
        )
      );
      if (replannedImg) {
        setBrollUrls((prev) => ({ ...prev, [sceneNum]: replannedImg }));
      }
    } catch (err: any) {
      console.warn("[REPLAN_SINGLE_SCENE_ERROR]", err);
      setSceneReplanError({
        sceneIdx,
        message: err?.message || `Failed to re-plan Scene ${sceneIdx + 1}. Please retry.`,
      });
    } finally {
      setReplanningSceneIndex(null);
    }
  };

  useEffect(() => {
    if (visualTheme) {
      setActiveVisualTheme(visualTheme);
    }
  }, [visualTheme]);

  // Sync BGM track when parent prop changes (PageClient -> Studio)
  useEffect(() => {
    if (selectedBgmTrackId) {
      setSelectedBgmTrack(normalizeBgmTrackId(selectedBgmTrackId));
    }
  }, [selectedBgmTrackId]);

  // On-demand Google Fonts loading: load only active fonts for preview, and load full picker fonts only on Step 4
  useEffect(() => {
    if (typeof document === "undefined") return;
    if (currentStep !== 0 && currentStep !== 4 && currentStep !== 6) return;

    const targetFamilies =
      currentStep === 4
        ? [...new Set([...POPULAR_STUDIO_FONTS.map((f) => f.id), ...POPULAR_ACCENT_FONTS.map((f) => f.id)])]
        : [
            ...new Set(
              [activeFont, activeAccentFont]
                .map((f) => String(f || "").split(",")[0].trim().replace(/^['"]|['"]$/g, ""))
                .filter(Boolean)
            ),
          ];

    const cleanFamilies = targetFamilies.filter((name) => name && name !== "Georgia");
    if (cleanFamilies.length === 0) return;

    const linkId =
      currentStep === 4
        ? "itnavideo-studio-google-fonts-picker"
        : `itnavideo-studio-font-${cleanFamilies.join("-").toLowerCase().replace(/[^a-z0-9-]+/g, "-")}`;
    if (document.getElementById(linkId)) return;

    const query = cleanFamilies
      .map((name) => `family=${encodeURIComponent(name)}:wght@400;500;600;700;800;900`)
      .join("&");
    const link = document.createElement("link");
    link.id = linkId;
    link.rel = "stylesheet";
    link.href = `https://fonts.googleapis.com/css2?${query}&display=swap`;
    document.head.appendChild(link);
  }, [currentStep, activeFont, activeAccentFont]);

  // User Uploaded Video Clips & Images
  const [userMediaClips, setUserMediaClips] = useState<Array<{ file: File; type: "video" | "image"; url: string }>>([]);

  const audioInputRef = useRef<HTMLInputElement>(null);
  const sceneImageInputRef = useRef<HTMLInputElement>(null);
  const [uploadTargetSceneNum, setUploadTargetSceneNum] = useState<number | null>(null);
  const [sceneCustomImageFiles, setSceneCustomImageFiles] = useState<Record<number, File>>({});

  // Audio Duration & Calculation (1 Min = 1 Credit, Max 5 min / 300s)
  const calculatedCredits = Math.max(1, Math.min(5, Math.ceil((audioDurationSec || 60) / 60)));

  // Sync audio player time
  useEffect(() => {
    const el = audioPlayerRef.current;
    if (!el) return;
    const onTimeUpdate = () => setAudioCurrentTime(el.currentTime);
    const onEnded = () => {
      setIsPlayingAudio(false);
      setAudioCurrentTime(0);
    };
    el.addEventListener("timeupdate", onTimeUpdate);
    el.addEventListener("ended", onEnded);
    return () => {
      el.removeEventListener("timeupdate", onTimeUpdate);
      el.removeEventListener("ended", onEnded);
    };
  }, [audioPreviewUrl]);

  const [originalAudioDurationSec, setOriginalAudioDurationSec] = useState<number>(0);
  const [wasAudioTrimmed, setWasAudioTrimmed] = useState<boolean>(false);

  const hasValidRestoredAudioUrl = Boolean(
    audioPreviewUrl &&
    !/^\s*blob:/i.test(audioPreviewUrl) &&
    (/^(https?:)?\/\//i.test(audioPreviewUrl) || audioPreviewUrl.startsWith("/"))
  );
  const hasNarrationSource = Boolean(
    selectedFile ||
    (uploadedMediaKey && uploadedMediaKey.trim()) ||
    hasValidRestoredAudioUrl
  );

  const MAX_NARRATION_FILE_BYTES = 250 * 1024 * 1024; // 250 MB

  const isValidMediaFile = (file: File, allowVideo: boolean) => {
    const ext = file.name.split(".").pop()?.toLowerCase() || "";
    const audioExts = ["mp3", "wav", "m4a", "aac", "ogg", "flac", "webm"];
    if (file.type.startsWith("audio/") || audioExts.includes(ext)) return true;
    if (allowVideo && (file.type === "video/mp4" || ext === "mp4")) return true;
    return false;
  };

  const processNarrationFile = (file: File) => {
    if (!isValidMediaFile(file, true)) {
      setLocalPlanningError("Unsupported file format. Please upload MP3, WAV, M4A, AAC, OGG, FLAC, WEBM, or MP4.");
      setShowTranscriptionModal(true);
      return;
    }
    if (file.size <= 0) {
      setLocalPlanningError("The selected file is empty. Please choose a valid audio or MP4 file.");
      setShowTranscriptionModal(true);
      return;
    }
    if (file.size > MAX_NARRATION_FILE_BYTES) {
      setLocalPlanningError("File exceeds the 250 MB upload limit. Please upload a smaller audio/MP4 file.");
      setShowTranscriptionModal(true);
      return;
    }

    setLocalPlanningError(null);
    setWasAudioTrimmed(false);
    setOriginalAudioDurationSec(0);

    const probeUrl = URL.createObjectURL(file);
    const ext = file.name.split(".").pop()?.toLowerCase() || "";
    const isVideoProbe = file.type.startsWith("video/") || ext === "mp4";
    const mediaEl = document.createElement(isVideoProbe ? "video" : "audio");
    mediaEl.preload = "metadata";
    mediaEl.src = probeUrl;

    let settled = false;
    const cleanupProbe = () => {
      clearTimeout(probeTimer);
      mediaEl.onloadedmetadata = null;
      mediaEl.onerror = null;
      try {
        mediaEl.removeAttribute("src");
        mediaEl.load?.();
      } catch {}
      URL.revokeObjectURL(probeUrl);
    };

    const failProbe = (msg: string) => {
      if (settled) return;
      settled = true;
      cleanupProbe();
      setLocalPlanningError(msg);
      setShowTranscriptionModal(true);
    };

    const probeTimer = setTimeout(() => {
      failProbe("Timed out reading media metadata. Please try another audio or MP4 file.");
    }, 8000);

    mediaEl.onloadedmetadata = () => {
      if (settled) return;
      settled = true;
      const rawDuration = mediaEl.duration;
      cleanupProbe();

      if (!Number.isFinite(rawDuration) || rawDuration <= 0) {
        setLocalPlanningError("Unable to read this audio file. Please upload a valid audio or MP4 file.");
        setShowTranscriptionModal(true);
        return;
      }
      if (rawDuration > MAX_FACELESS_VIDEO_SECONDS) {
        setLocalPlanningError("Audio must be 5 minutes (300 seconds) or shorter.");
        setShowTranscriptionModal(true);
        return;
      }

      const durSec = Math.max(1, Number(rawDuration.toFixed(3)));
      setOriginalAudioDurationSec(durSec);
      setAudioDurationSec(durSec);
      onSelectFile(file);
      const localUrl = createTrackedBlobUrl(file, audioPreviewUrl);
      setAudioPreviewUrl(localUrl);
      setCurrentStep(1);
      triggerTranscription(file, durSec);
    };

    mediaEl.onerror = () => {
      failProbe("Unable to read this audio file. Please upload a valid audio or MP4 file.");
    };
  };

  // Handle narration audio file selection
  const handleNarrationSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    processNarrationFile(file);
    if (e.target) e.target.value = "";
  };

  const handleNarrationDrop = (e: React.DragEvent<HTMLElement>) => {
    e.preventDefault();
    e.stopPropagation();
    const file = e.dataTransfer.files?.[0];
    if (file) processNarrationFile(file);
  };

  useEffect(() => {
    if (isPlanning) {
      setShowTranscriptionModal(true);
    }
  }, [isPlanning]);

  // Trigger transcription
  const triggerTranscription = (file: File, durationSecondsHint?: number) => {
    if (!onTranscribeAndPlan || isPlanning || transcriptionInFlightRef.current) return;
    transcriptionInFlightRef.current = true;
    setShowTranscriptionModal(true);
    setLocalPlanningError(null);
    onClearPlanningError?.();

    onTranscribeAndPlan(file, topicTitle, durationSecondsHint)
      .then((planRes) => {
        if (!planRes) {
          setLocalPlanningError("Transcription did not return a plan. Please try again.");
          return;
        }
        const text = planRes.transcript || "";
        setTranscriptText(text);
        setEditableTranscript(text);
        setPlannedTranscriptSnapshot(text.trim());
        setIsTranscriptDirty(false);
        setTranscriptSegments(planRes.segments || []);
        setOriginalWords(planRes.words || []);
        setSceneBlueprint(planRes.sceneBlueprint || []);
        onSceneBlueprintChange?.(planRes.sceneBlueprint || []);
        setBrollUrls(planRes.brollUrls || {});
        setSfxEvents(Array.isArray(planRes.sfxEvents) ? planRes.sfxEvents : []);
        if (planRes.audioUrl) {
          setAudioPreviewUrl(planRes.audioUrl);
        }
        if (planRes.mediaKey) {
          setUploadedMediaKey(planRes.mediaKey);
        }
        if (planRes.wasTrimmed) {
          setWasAudioTrimmed(true);
        }
        if (planRes.originalDurationSeconds && planRes.originalDurationSeconds > 0) {
          setOriginalAudioDurationSec(planRes.originalDurationSeconds);
        }
        if (planRes.durationSeconds > 0) {
          setAudioDurationSec(Math.min(MAX_FACELESS_VIDEO_SECONDS, planRes.durationSeconds));
        }
        setShowTranscriptionModal(false);
      })
      .catch((err) => {
        console.error("[AUTO_TRANSCRIBE_ERROR]", err);
        setLocalPlanningError(
          err instanceof Error && err.message
            ? err.message
            : "Transcription failed. Please check your audio and try again."
        );
        setShowTranscriptionModal(true);
      })
      .finally(() => {
        transcriptionInFlightRef.current = false;
      });
  };

  const hasUnplannedTranscriptChanges =
    isTranscriptDirty ||
    (Boolean(plannedTranscriptSnapshot.trim()) &&
      (editableTranscript || transcriptText).trim() !== plannedTranscriptSnapshot.trim());

  // Save edited transcript (marks dirty until scenes are re-planned)
  const handleSaveEditedTranscript = () => {
    const cleanEdited = editableTranscript.trim();
    setTranscriptText(editableTranscript);
    setIsTranscriptDirty(cleanEdited !== plannedTranscriptSnapshot.trim());
    setTranscriptReplanError(null);
    setTranscriptSavedFeedback(true);
    setTimeout(() => setTranscriptSavedFeedback(false), 2500);
  };

  // Save edited transcript AND build/sync AI Scene JSON, then advance to the next stage only on success
  const handleApplyAndReplanTranscript = async () => {
    const cleanText = (editableTranscript || transcriptText).trim();
    if (isPlanning || isReplanningFromTranscript) return;
    if (!cleanText) {
      setTranscriptReplanError("Please complete audio transcription before continuing.");
      return;
    }

    const transcriptChanged =
      isTranscriptDirty ||
      cleanText !== plannedTranscriptSnapshot.trim() ||
      cleanText !== transcriptText.trim();
    setTranscriptText(cleanText);
    setEditableTranscript(cleanText);
    setTranscriptReplanError(null);

    if (sceneBlueprint.length > 0 && !transcriptChanged) {
      setIsTranscriptDirty(false);
      setTranscriptSavedFeedback(true);
      setTimeout(() => setTranscriptSavedFeedback(false), 2000);
      setCurrentStep(2);
      return;
    }

    const totalDur = Math.max(5, audioDurationSec || totalSceneDurationSec || 60);
    const sentences = cleanText
      .split(/(?<=[.!?।])\s+/)
      .map((s) => s.trim())
      .filter(Boolean);

    let mappedSegments: Array<{ text: string; start: number; end: number }>;
    if (
      transcriptSegments.length > 0 &&
      sentences.length === transcriptSegments.length
    ) {
      mappedSegments = transcriptSegments.map((seg, i) => ({
        text: sentences[i],
        start: Number(seg.start ?? 0),
        end: Number(seg.end ?? totalDur),
      }));
    } else {
      const parts = sentences.length > 0 ? sentences : [cleanText];
      const totalChars = parts.reduce((sum, p) => sum + p.length, 0) || 1;
      let cursor = 0;
      mappedSegments = parts.map((p, idx) => {
        const span = (p.length / totalChars) * totalDur;
        const start = Math.round(cursor * 100) / 100;
        const end = idx === parts.length - 1 ? totalDur : Math.round((cursor + span) * 100) / 100;
        cursor = end;
        return { text: p, start, end };
      });
    }

    setIsReplanningFromTranscript(true);
    try {
      const res = await fetch("/api/videos/plan-faceless-video", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          existingTranscript: cleanText,
          existingSegments: mappedSegments,
          durationSeconds: totalDur,
          topicTitle: topicTitle.trim() || undefined,
          backgroundTheme: activeBackgroundTheme,
          fontFamily: activeFont,
          accentFont: activeAccentFont,
        }),
      });
      const payload = await res.json().catch(() => ({}));
      if (!res.ok || !payload.ok) {
        throw new Error(payload.error || "Failed to re-plan scenes from edited transcript.");
      }

      if (Array.isArray(payload.segments) && payload.segments.length > 0) {
        setTranscriptSegments(payload.segments);
      } else {
        setTranscriptSegments(mappedSegments);
      }
      // Sync word-level timestamps with the updated transcript; never reuse stale pre-edit words
      if (Array.isArray(payload.words) && payload.words.length > 0) {
        setOriginalWords(payload.words);
      } else {
        setOriginalWords([]);
      }
      if (Array.isArray(payload.sceneBlueprint) && payload.sceneBlueprint.length > 0) {
        setSceneBlueprint(payload.sceneBlueprint);
        onSceneBlueprintChange?.(payload.sceneBlueprint);
        setPlannedTranscriptSnapshot(cleanText);
        setIsTranscriptDirty(false);
      } else {
        throw new Error("AI Scene JSON could not be generated. Please retry.");
      }
      if (payload.brollUrls && typeof payload.brollUrls === "object") {
        setBrollUrls(payload.brollUrls);
      }
      if (Array.isArray(payload.sfxEvents)) {
        setSfxEvents(payload.sfxEvents);
      }
      setTranscriptSavedFeedback(true);
      setTimeout(() => setTranscriptSavedFeedback(false), 2500);
      setCurrentStep(2);
    } catch (err: any) {
      setTranscriptReplanError(err?.message || "Failed to re-plan scenes. Please click Retry.");
    } finally {
      setIsReplanningFromTranscript(false);
    }
  };

  // Toggle Audio Play / Pause for Waveform
  const togglePlayAudio = () => {
    if (!audioPlayerRef.current) return;
    if (isPlayingAudio) {
      audioPlayerRef.current.pause();
      setIsPlayingAudio(false);
    } else {
      audioPlayerRef.current
        .play()
        .then(() => setIsPlayingAudio(true))
        .catch((err) => console.warn("Audio play blocked:", err));
    }
  };

  const toggleMuteAudio = () => {
    if (!audioPlayerRef.current) return;
    audioPlayerRef.current.muted = !isAudioMuted;
    setIsAudioMuted(!isAudioMuted);
  };

  const handleWaveformSeek = (progress: number) => {
    if (!audioPlayerRef.current || !audioDurationSec) return;
    const target = progress * audioDurationSec;
    audioPlayerRef.current.currentTime = target;
    setAudioCurrentTime(target);
  };

  const handleSkipAudio = (deltaSec: number) => {
    if (!audioPlayerRef.current || !audioDurationSec) return;
    const next = Math.max(0, Math.min(audioDurationSec, audioPlayerRef.current.currentTime + deltaSec));
    audioPlayerRef.current.currentTime = next;
    setAudioCurrentTime(next);
  };

  const handleTogglePlaybackRate = () => {
    const nextRate: 1 | 1.5 = audioPlaybackRate === 1 ? 1.5 : 1;
    setAudioPlaybackRate(nextRate);
    if (audioPlayerRef.current) {
      audioPlayerRef.current.playbackRate = nextRate;
    }
  };

  // Final Generate Video Action
  const handleTriggerGenerate = () => {
    if (isGenerating) return;
    if (hasUnplannedTranscriptChanges) {
      setTranscriptReplanError("Transcript was edited. Please re-plan scenes before exporting.");
      setCurrentStep(1);
      return;
    }
    // Mutually exclusive: strictly use custom uploaded music OR built-in library music, never both
    const matchedTrack =
      AWS_BGM_TRACKS.find((t) => t.id === selectedBgmTrack) ||
      AWS_BGM_TRACKS.find((t) => t.path !== "none" && t.path.includes(selectedBgmTrack)) ||
      AWS_BGM_TRACKS[0];
    const finalBgmUrl = isBgmActive
      ? (bgmSourceMode === "custom" && customBgmUrl
          ? customBgmUrl
          : (selectedBgmTrack === "none" ? "" : getBgmTrackAudioUrl(matchedTrack, "16:9")))
      : "";

    const payload = {
      sceneBlueprint,
      brollUrls,
      transcript: editableTranscript || transcriptText,
      segments: transcriptSegments,
      durationSeconds: audioDurationSec || 60,
      topicTitle: topicTitle.trim() || "",
      backgroundTheme: activeBackgroundTheme || backgroundTheme || "solid-white",
      canvasTexture,
      motionBlurShutterAngle,
      renderQualityMode,
      brandColorLock: brandColorLock.enabled ? brandColorLock : undefined,
      fontFamily: activeFont,
      accentFont: activeAccentFont,
      bgmEnabled: isBgmActive,
      bgmSourceMode,
      customBgmFile: (bgmSourceMode === "custom" && customBgmUrl) ? customBgmFile : null,
      visualTheme: activeVisualTheme,
      showCaptions: isCaptionsEnabled,
      subtitleStyle,
      captionAnimationStyle,
      captionPosition,
      facelessBgmMood,
      bgmVolume: (isBgmActive && finalBgmUrl) ? activeBgmVolume / 100 : 0,
      facelessBgmVolume: (isBgmActive && finalBgmUrl) ? activeBgmVolume / 100 : 0,
      facelessEnableSfx,
      sfxEvents: facelessEnableSfx ? sfxEvents : [],
      facelessPacingStyle,
      assetSourceMode,
      aspectRatio: "16:9",
      bgmUrl: finalBgmUrl,
      bgmTrackId: isBgmActive ? (bgmSourceMode === "custom" && customBgmUrl ? "custom" : selectedBgmTrack) : "none",
      userMediaClips,
      sceneCustomImageFiles,
      removeAiWatermark,
      autoDucking,
      duckingStrength,
      duckingDb: duckingStrength === "gentle" ? -8 : duckingStrength === "podcast" ? -20 : -14,
      sceneTransitionStyle,
      textLayers: editorLayerOverrides.textLayers,
      imageLayers: editorLayerOverrides.imageLayers,
      mediaLayers: editorLayerOverrides.mediaLayers,
      mediaKey: uploadedMediaKey || undefined,
    };

    onGenerate(payload);
    return;
  };

  const formatSec = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = Math.floor(sec % 60);
    return `${m}:${s.toString().padStart(2, "0")}`;
  };

  return (
    <div className="flex-1 w-full flex flex-col overflow-hidden bg-white">
      {/* Hidden Audio Element for Narration Playback */}
      <audio
        ref={audioPlayerRef}
        src={audioPreviewUrl || undefined}
        preload="metadata"
        onEnded={() => setIsPlayingAudio(false)}
      />

      {/* ── ROW 1: Studio Stepper Row ── */}
      <div className="shrink-0 border-b border-slate-200/90 bg-white px-3 sm:px-8 lg:px-12 py-2.5 flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex-1 flex items-center justify-center min-w-0">
          <div className="flex items-center gap-0.5 bg-slate-50/80 border border-slate-200/90 rounded-2xl px-2 py-1.5 shadow-2xs overflow-x-auto scrollbar-none max-w-full">
            <StudioStepper
              steps={activeSteps}
              currentStep={currentStep}
              onStepClick={(step) => {
                const isReadyForCustomization =
                  !isPlanning &&
                  !isReplanningFromTranscript &&
                  Boolean((editableTranscript || transcriptText).trim()) &&
                  sceneBlueprint.length > 0;
                if (step >= 2 && !isReadyForCustomization) return;
                setCurrentStep(step);
              }}
              allowJumpAhead={
                !isPlanning &&
                !isReplanningFromTranscript &&
                Boolean((editableTranscript || transcriptText).trim()) &&
                sceneBlueprint.length > 0
              }
            />
          </div>
        </div>
      </div>

      {/* ── ROW 2: Scrollable Studio Workspace ── */}
      <div className="flex-1 overflow-y-auto px-3 sm:px-8 lg:px-12 py-4 sm:py-6">
        <div className="max-w-6xl mx-auto space-y-6">
          {/* Universal Hidden File Input for Audio/Video Upload */}
          <input
            ref={audioInputRef}
            type="file"
            accept="audio/*,video/mp4"
            onChange={handleNarrationSelect}
            className="hidden"
          />

          {/* ══════════════════════════════════════════════════════════════
              STEP 0: OVERVIEW & QUICK ROADMAP (Creation Flow & Time Estimates)
              ══════════════════════════════════════════════════════════════ */}
          {currentStep === 0 && (
            <div className="space-y-6 animate-in fade-in duration-200">
              {/* Main Hero Card — Generous Breathing Room & Standardized Radius */}
              <div className="rounded-2xl sm:rounded-3xl border border-slate-200/90 bg-gradient-to-br from-white via-orange-50/15 to-white p-5 sm:p-10 lg:p-12 shadow-xs relative overflow-hidden">
                {/* Decorative ambient studio halo */}
                <div className="absolute -top-24 -right-24 w-80 h-80 bg-gradient-to-br from-orange-500/15 via-amber-500/10 to-transparent rounded-full blur-3xl pointer-events-none" />

                {/* ── ROW 1: Hero Header & Big YouTube Logo (Spacious Layout) ── */}
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-8 lg:gap-14 pb-8 sm:pb-12 border-b border-slate-100/90">
                  {/* Left Side: Headline, Metrics & Direct Action Dropzone */}
                  <div className="max-w-xl space-y-4 sm:space-y-5">
                    {/* Concise Technical Spec Badges */}
                    <div className="flex flex-wrap items-center gap-2 sm:gap-2.5">
                      <span className="inline-flex items-center px-2.5 sm:px-3 py-1 rounded-full bg-orange-50 text-[11px] sm:text-xs font-bold text-orange-700 border border-orange-200/80 font-mono tracking-tight shadow-2xs">
                        ⚡ 4h Edit → 60s with AI
                      </span>
                      <span className="inline-flex items-center px-2.5 sm:px-3 py-1 rounded-full bg-emerald-50 text-[11px] sm:text-xs font-bold text-emerald-800 border border-emerald-200/80 font-mono tracking-tight shadow-2xs">
                        1080p HD Export
                      </span>
                      <span className="inline-flex items-center px-2.5 sm:px-3 py-1 rounded-full bg-slate-100 text-[11px] sm:text-xs font-bold text-slate-800 border border-slate-200/80 font-mono tracking-tight shadow-2xs">
                        Automated AI Pipeline
                      </span>
                    </div>

                    <h1 className="text-2xl sm:text-4xl lg:text-[42px] font-black text-slate-900 tracking-tight leading-[1.18] sm:leading-[1.14]">
                      Faceless YouTube Long Videos –{' '}
                      <span className="bg-gradient-to-r from-orange-600 via-amber-600 to-orange-500 bg-clip-text text-transparent">
                        16:9 Ratio
                      </span>
                    </h1>

                    <p className="text-sm sm:text-base text-slate-600 font-normal leading-relaxed max-w-xl">
                      Upload your voiceover audio, select your preferred background soundtrack and subtitle styles, and let AI automatically generate your complete video.
                    </p>

                    {/* Primary Action Zone */}
                    <div className="pt-3 sm:pt-5 space-y-3">
                      <div className="flex flex-wrap items-center gap-3.5">
                        <motion.button
                          type="button"
                          initial={{ opacity: 0, y: 12 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{ duration: 0.35, ease: "easeOut" }}
                          whileHover={{ y: -2, scale: 1.015 }}
                          whileTap={{ scale: 0.985 }}
                          onClick={() => setCurrentStep(1)}
                          className="relative overflow-hidden inline-flex items-center gap-2.5 px-6 py-3.5 rounded-2xl bg-gradient-to-br from-orange-600 via-amber-600 to-orange-500 hover:from-orange-500 hover:via-amber-500 hover:to-orange-600 text-white text-sm font-black shadow-lg shadow-orange-500/25 hover:shadow-orange-500/40 ring-2 ring-orange-400/40 transition-shadow cursor-pointer group"
                        >
                          <Sparkles size={16} className="animate-pulse" />
                          <span>Start Creating</span>
                          <ArrowRight size={15} className="group-hover:translate-x-1 transition-transform shrink-0" />
                        </motion.button>
                        <a
                          href="https://www.youtube.com/@Itnavideo"
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-[10px] border border-slate-200 bg-white hover:bg-slate-50 hover:border-slate-300 text-slate-700 text-xs font-bold shadow-2xs active:scale-95 transition cursor-pointer group"
                        >
                          <svg
                            viewBox="0 0 24 24"
                            className="w-3.5 h-3.5 text-[#FF0000] fill-current group-hover:scale-110 transition-transform"
                          >
                            <path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z" />
                          </svg>
                          <span>Watch Demo Videos</span>
                        </a>
                      </div>
                    </div>

                    {/* Handwritten Margin Note near Start Creating Video CTA */}
                    <div className="flex items-center gap-1.5 pl-1 pt-0.5 select-none">
                      <svg
                        className="w-5 h-5 text-orange-500 shrink-0 -mt-1"
                        viewBox="0 0 28 28"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2.2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      >
                        {/* Hand-drawn curved arrow pointing up-left toward Start Creating Video */}
                        <path d="M22 20 C14 20, 9 15, 8 6" />
                        <path d="M4 11 L8 6 L13 10" />
                      </svg>
                      <span
                        style={{ fontFamily: 'var(--font-caveat), "Caveat", cursive' }}
                        className="text-xl sm:text-2xl font-bold text-orange-600 tracking-wide -rotate-1"
                      >
                        No editing skills needed
                      </span>
                    </div>
                  </div>

                  {/* Right Side: Authentic Borderless YouTube Logo with Subtle Float Animation */}
                  <div className="relative shrink-0 flex items-center justify-center p-2 sm:p-6 lg:p-8 animate-fade-in-up" style={{ animationDelay: "100ms" }}>
                    <div className="relative flex items-center justify-center group cursor-pointer max-w-full">
                      {/* Ambient breathing soft red glow behind logo */}
                      <div className="absolute -inset-8 sm:-inset-10 rounded-full bg-red-600/25 blur-2xl sm:blur-3xl animate-pulse-glow pointer-events-none" />

                      {/* Official YouTube Logo (Widescreen 1.67:1 Cinema Aspect Ratio, Borderless, Float Animation) */}
                      <svg
                        viewBox="0 0 120 72"
                        className="w-48 sm:w-60 lg:w-68 max-w-full h-auto animate-yt-float transition-transform duration-300 group-hover:scale-105"
                        fill="none"
                        xmlns="http://www.w3.org/2000/svg"
                      >
                        <defs>
                          <linearGradient id="ytBrandGrad" x1="0%" y1="0%" x2="0%" y2="100%">
                            <stop offset="0%" stopColor="#FF1E1E" />
                            <stop offset="50%" stopColor="#FF0000" />
                            <stop offset="100%" stopColor="#D90000" />
                          </linearGradient>
                        </defs>

                        {/* Authentic YouTube Widescreen Squircle Path — Elongated 1.67:1 Cinema Ratio */}
                        <path
                          d="M117.2 12.8c-1.4-5.2-5.5-9.3-10.7-10.7C97 0 60 0 60 0S23 0 13.5 2.1C8.3 3.5 4.2 7.6 2.8 12.8.2 22.3 0 36 0 36s.2 13.7 2.8 23.2c1.4 5.2 5.5 9.3 10.7 10.7C23 72 60 72 60 72s37 0 46.5-2.1c5.2-1.4 9.3-5.5 10.7-10.7 2.6-9.5 2.8-23.2 2.8-23.2s-.2-13.7-2.8-23.2z"
                          fill="url(#ytBrandGrad)"
                        />

                        {/* Subtle glossy top curvature light */}
                        <path
                          d="M117.2 12.8c-1.4-5.2-5.5-9.3-10.7-10.7C97 0 60 0 60 0S23 0 13.5 2.1C8.3 3.5 4.2 7.6 2.8 12.8 1.5 17.5 1.1 26 1 34c18-4 58-6 118-2-.1-7-.5-14.5-1.8-19.2z"
                          fill="white"
                          fillOpacity="0.14"
                        />

                        {/* Crisp White Play Triangle perfectly centered */}
                        <polygon
                          points="48,22 48,50 76,36"
                          fill="white"
                          className="transform group-hover:translate-x-1 transition-transform duration-200"
                        />
                      </svg>
                    </div>
                  </div>
                </div>

                {/* ── CLEAN ANIMATED MOVING TIMELINE: 0 to 5 Min ── */}
                <div className="my-6 sm:my-8 p-4 sm:p-5 rounded-2xl border border-slate-200/90 bg-gradient-to-r from-orange-50/20 via-white to-amber-50/20 shadow-2xs">
                  {/* Top Bar: Left = Video Timeline Label, Right = Handwritten Note & Arrow */}
                  <div className="flex flex-wrap items-center justify-between gap-2 pb-3">
                    <div className="flex items-center gap-2">
                      <div className="h-6 w-6 rounded-lg bg-orange-50 border border-orange-200/80 flex items-center justify-center text-orange-600 shadow-2xs">
                        <Clock size={13} />
                      </div>
                      <span className="text-xs font-mono font-bold text-slate-800 uppercase tracking-wider">
                        Video Timeline
                      </span>
                    </div>

                    {/* True Handwritten Font with Doodle Arrow */}
                    <div className="flex items-center gap-1.5 leading-none">
                      <span
                        style={{ fontFamily: 'var(--font-caveat), "Caveat", cursive' }}
                        className="text-xl sm:text-3xl font-bold text-orange-600 tracking-wide select-none"
                      >
                        Up to 5 Minutes
                      </span>
                      <svg
                        className="w-6 h-6 sm:w-7 sm:h-7 text-orange-500 shrink-0 transform rotate-12 -mt-0.5 ml-0.5"
                        viewBox="0 0 36 36"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2.5"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      >
                        {/* Hand-drawn curved arrow pointing down toward the 5:00 Max marker */}
                        <path d="M6 10 C14 12, 22 18, 26 26" />
                        <path d="M16 26 L26 26 L26 16" />
                      </svg>
                    </div>
                  </div>

                  {/* Moving 0 to 5 Min Timeline */}
                  <div className="space-y-2 pt-1">
                    {/* Time Markers */}
                    <div className="flex items-center justify-between text-[11px] font-mono font-bold text-slate-400 px-0.5">
                      <span className="text-slate-600">0:00</span>
                      <span>1:00</span>
                      <span>2:30</span>
                      <span>3:45</span>
                      <span className="text-orange-600 font-black bg-orange-50 px-2 py-0.5 rounded-md border border-orange-200 shadow-2xs">
                        5:00 Max
                      </span>
                    </div>

                    {/* The Moving Line Track (Visibly Travels from 0:00 to 5:00 Max) */}
                    <div className="relative w-full h-2.5 sm:h-3 rounded-full bg-slate-100 border border-slate-200/90 overflow-visible">
                      {/* Active moving orange progress bar */}
                      <div className="h-full rounded-full bg-gradient-to-r from-orange-500 via-amber-500 to-orange-600 animate-timeline-live-scrub relative">
                        {/* Glowing Playhead Knob at the leading edge */}
                        <div className="absolute right-0 top-1/2 -translate-y-1/2 translate-x-1/2 w-4 h-4 rounded-full bg-white border-[2.5px] border-orange-600 shadow-md shadow-orange-500/30 flex items-center justify-center z-10">
                          <span className="w-1.5 h-1.5 rounded-full bg-orange-600 animate-ping" />
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                {/* ── ROW 2: 7-Step Interactive Pipeline Cards Matching Studio Stepper ── */}
                <div className="pt-10 sm:pt-12 relative">
                  {/* Subtle section label */}
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-5 px-1">
                    <span className="text-xs font-black uppercase tracking-wider text-slate-400 font-mono">
                      Creation Pipeline (Steps 1–6)
                    </span>
                    <span className="text-xs font-mono font-bold text-slate-500">
                      Total Time: ~60s
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 relative z-10">
                    {[
                      {
                        step: "Step 1",
                        numLabel: "01",
                        handFont: '"Caveat", cursive',
                        numTilt: "-rotate-6",
                        stepNumber: 1,
                        phase: "Input",
                        title: "Voiceover Narration",
                        time: "~10s",
                        icon: Mic,
                        cardBg: "bg-gradient-to-br from-orange-50/85 via-white to-amber-50/30 border-orange-200/90 hover:border-orange-400 hover:shadow-orange-500/15",
                        iconWrap: "bg-orange-500 text-white shadow-orange-500/30",
                        numColor: "text-orange-600",
                        sticker: "🎙️ Required",
                        stickerBg: "bg-orange-100/90 text-orange-800 border-orange-200",
                        bullets: ["MP3, WAV, M4A (Up to 5m)", "Word-Sync & Transcript"],
                        widget: (
                          <div className="rounded-xl bg-white/90 border border-orange-200/80 p-2.5 flex items-center justify-between gap-2 shadow-2xs">
                            <div className="flex items-end gap-1 h-6">
                              {[45, 85, 60, 100, 70, 90, 50, 75].map((h, i) => (
                                <span
                                  key={i}
                                  style={{ height: `${h}%`, animationDelay: `${i * 110}ms` }}
                                  className="w-1 rounded-full bg-gradient-to-t from-orange-600 to-amber-400 animate-pulse"
                                />
                              ))}
                            </div>
                            <span className="text-[10px] font-mono font-black text-orange-700 bg-orange-50 px-2 py-0.5 rounded-md border border-orange-200/70">
                              00:45
                            </span>
                          </div>
                        ),
                      },
                      {
                        step: "Step 2",
                        numLabel: "02",
                        handFont: '"Kalam", cursive',
                        numTilt: "-rotate-3",
                        stepNumber: 2,
                        phase: "Audio",
                        title: "Music, Ducking & SFX",
                        time: "~10s",
                        icon: Music,
                        cardBg: "bg-gradient-to-br from-sky-50/85 via-white to-cyan-50/30 border-sky-200/90 hover:border-sky-400 hover:shadow-sky-500/15",
                        iconWrap: "bg-sky-600 text-white shadow-sky-600/30",
                        numColor: "text-sky-600",
                        sticker: "🎵 Auto-Mastered",
                        stickerBg: "bg-sky-100/90 text-sky-800 border-sky-200",
                        bullets: ["Background Music & Ducking", "Scene-Synced Sound FX"],
                        widget: (
                          <div className="rounded-xl bg-white/90 border border-sky-200/80 p-2.5 flex items-center justify-between gap-2 shadow-2xs">
                            <div className="flex items-center gap-2 min-w-0">
                              <div className="h-6 w-6 rounded-full bg-sky-600 text-white flex items-center justify-center shrink-0">
                                <Music size={11} />
                              </div>
                              <span className="text-[10px] font-bold text-slate-700 truncate">BGM • -14 dB • SFX</span>
                            </div>
                          </div>
                        ),
                      },
                      {
                        step: "Step 3",
                        numLabel: "03",
                        handFont: '"Architects Daughter", cursive',
                        numTilt: "rotate-3",
                        stepNumber: 3,
                        phase: "Captions",
                        title: "Kinetic Captions",
                        time: "~10s",
                        icon: Zap,
                        cardBg: "bg-gradient-to-br from-amber-50/90 via-white to-yellow-50/40 border-amber-200/90 hover:border-amber-400 hover:shadow-amber-500/15",
                        iconWrap: "bg-amber-600 text-white shadow-amber-600/30",
                        numColor: "text-amber-600",
                        sticker: "💬 32+ Presets",
                        stickerBg: "bg-amber-100/90 text-amber-800 border-amber-200",
                        bullets: ["Word-by-Word Pop", "Pacing & Safe-Zone"],
                        widget: (
                          <div className="rounded-xl bg-slate-900 border border-amber-300/40 p-2 flex items-center justify-center gap-1.5 shadow-2xs">
                            <span className="text-[10px] font-black text-white/70">STAY</span>
                            <span className="text-[10px] font-black px-1.5 py-0.5 rounded bg-amber-400 text-slate-950 animate-pulse">
                              LOCKED
                            </span>
                            <span className="text-[10px] font-black text-white/70">IN</span>
                          </div>
                        ),
                      },
                      {
                        step: "Step 4",
                        numLabel: "04",
                        handFont: '"Indie Flower", cursive',
                        numTilt: "-rotate-3",
                        stepNumber: 4,
                        phase: "Fonts",
                        title: "Dual + Accent Fonts",
                        time: "~5s",
                        icon: Type,
                        cardBg: "bg-gradient-to-br from-slate-100/90 via-white to-slate-50 border-slate-300/90 hover:border-slate-500 hover:shadow-slate-500/15",
                        iconWrap: "bg-slate-800 text-white shadow-slate-800/25",
                        numColor: "text-slate-700",
                        sticker: "✍️ Google Fonts",
                        stickerBg: "bg-slate-200/80 text-slate-800 border-slate-300",
                        bullets: ["Live 16:9 Pairing", "Handwritten Accents"],
                        widget: (
                          <div className="rounded-xl bg-white/95 border border-slate-200 p-2 flex items-center justify-between gap-2 shadow-2xs">
                            <div className="flex items-baseline gap-1.5">
                              <span style={{ fontFamily: '"Lora", serif' }} className="text-sm font-black text-slate-900">
                                Aa
                              </span>
                              <span className="text-[10px] font-sans font-semibold text-slate-500">Body</span>
                            </div>
                            <span
                              style={{ fontFamily: '"Caveat", cursive' }}
                              className="text-sm font-bold text-orange-600 -rotate-2"
                            >
                              + Note!
                            </span>
                          </div>
                        ),
                      },
                      {
                        step: "Step 5",
                        numLabel: "05",
                        handFont: '"Caveat", cursive',
                        numTilt: "-rotate-6",
                        stepNumber: 5,
                        phase: "Canvas",
                        title: "Background & Texture",
                        time: "~5s",
                        icon: Palette,
                        cardBg: "bg-gradient-to-br from-orange-50/70 via-white to-amber-50/60 border-amber-200/90 hover:border-orange-400 hover:shadow-orange-500/15",
                        iconWrap: "bg-gradient-to-br from-orange-500 to-amber-500 text-white shadow-orange-500/30",
                        numColor: "text-orange-600",
                        sticker: "🎨 28 Swatches",
                        stickerBg: "bg-amber-100/90 text-amber-800 border-amber-200",
                        bullets: ["4 Studio Textures", "Auto-Contrast Text"],
                        widget: (
                          <div className="min-h-[42px] rounded-xl bg-white/90 border border-amber-200/80 p-2 flex items-center justify-between gap-2 shadow-2xs">
                            <div className="flex items-center -space-x-1.5">
                              {["#0F172A", "#1E293B", "#FAF6F2", "#EA580C", "#059669", "#0284C7"].map((hex) => (
                                <span
                                  key={hex}
                                  style={{ backgroundColor: hex }}
                                  className="w-4 h-4 rounded-full border-2 border-white ring-1 ring-slate-300/70 shadow-2xs"
                                />
                              ))}
                            </div>
                            <span className="text-[9px] font-mono font-bold text-slate-600">Dot / Paper</span>
                          </div>
                        ),
                      },
                      {
                        step: "Step 6",
                        numLabel: "06",
                        handFont: '"Kalam", cursive',
                        numTilt: "rotate-2",
                        stepNumber: 6,
                        phase: "Final",
                        title: "Edit Scenes & Download",
                        time: "~15s",
                        icon: Film,
                        cardBg: "bg-gradient-to-br from-emerald-50/95 via-white to-sky-50/40 border-emerald-300/90 hover:border-emerald-500 hover:shadow-emerald-500/20",
                        iconWrap: "bg-gradient-to-br from-emerald-600 to-teal-600 text-white shadow-emerald-600/30",
                        numColor: "text-emerald-700",
                        sticker: "🎬 1080p HD",
                        stickerBg: "bg-emerald-100 text-emerald-800 border-emerald-300",
                        bullets: ["Transitions & Arrows", "Single-Scene AI Re-plan"],
                        widget: (
                          <div className="rounded-xl bg-white/95 border border-emerald-200 p-2 flex items-center gap-1.5 shadow-2xs">
                            {[1, 2, 3].map((n) => (
                              <div
                                key={n}
                                className="flex-1 aspect-video rounded bg-gradient-to-br from-slate-800 to-slate-900 border border-emerald-400/40 flex items-center justify-center text-[8px] font-mono font-black text-emerald-300"
                              >
                                S{n}
                              </div>
                            ))}
                          </div>
                        ),
                      },
                    ].map((item, idx) => {
                      const IconC = item.icon;
          return (
                        <div
                          key={item.step}
                          style={{ animationDelay: `${(idx + 1) * 70}ms` }}
                          className={`animate-fade-in-up p-4 sm:p-5 rounded-2xl border ${item.cardBg} hover:shadow-lg hover:-translate-y-1 transition-all duration-300 flex flex-col justify-between relative overflow-hidden`}
                        >
                          {/* Top: Step Number + Icon + Time */}
                          <div className="flex items-center justify-between pb-3 border-b border-slate-200/60">
                            <div className="flex items-center gap-2.5">
                              <div className={`h-8 w-8 rounded-xl ${item.iconWrap} flex items-center justify-center shadow-sm`}>
                                <IconC size={15} />
                              </div>
                              <span className={`text-xs font-mono font-black tracking-tight ${item.numColor}`}>
                                STEP {item.numLabel}
                              </span>
                            </div>
                            <span className="inline-flex items-center gap-1 text-[10px] font-mono font-bold text-slate-600 bg-white/90 px-2 py-0.5 rounded-full border border-slate-200 shadow-2xs">
                              <Clock size={10} className="text-slate-400" />
                              {item.time}
                            </span>
                          </div>

                          {/* Middle: Title & Unique Mini-Studio Widget */}
                          <div className="py-3.5 space-y-2.5 flex-1">
                            <h3 className="text-sm font-black text-slate-900 tracking-tight">
                              {item.title}
                            </h3>
                            {item.widget}
                            <ul className="space-y-1 pt-0.5">
                              {item.bullets.map((b, i) => (
                                <li key={i} className="text-[11px] text-slate-600 flex items-center gap-1.5 font-medium">
                                  <span className="w-1.5 h-1.5 rounded-full bg-slate-400/70 shrink-0" />
                                  <span>{b}</span>
                                </li>
                              ))}
                            </ul>
                          </div>

                          {/* Bottom: Clean Informational Tag */}
                          <div className="pt-3 border-t border-slate-200/60 flex items-center">
                            <span className={`text-[10px] font-extrabold px-2.5 py-0.5 rounded-full border ${item.stickerBg}`}>
                              {item.sticker}
                            </span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* ── ROW 3: Clean Reassurance Note with Generous Top Margin ── */}
                <div className="mt-10 sm:mt-12 pt-6 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 text-xs text-slate-500">
                  <p className="flex items-center gap-2 font-medium">
                    <CheckCircle2 size={16} className="text-emerald-500 shrink-0" />
                    <span>Zero video editing experience required — AI builds your complete video scenes in under 60 seconds.</span>
                  </p>
                  <span className="font-mono text-[11px] text-slate-400 shrink-0">Automated Cloud Render • 30 FPS</span>
                </div>
              </div>
            </div>
          )}

          {sceneReplanError && (
            <div className="mb-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-700">
              <div className="flex items-center gap-2 font-semibold">
                <AlertCircle size={15} className="shrink-0 text-red-600" />
                <span>
                  Scene {sceneReplanError.sceneIdx + 1}: {sceneReplanError.message}
                </span>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  disabled={replanningSceneIndex !== null}
                  onClick={() => void handleReplanSingleScene(sceneReplanError.sceneIdx)}
                  className="px-3 py-1.5 rounded-lg bg-red-600 hover:bg-red-700 text-white font-bold transition cursor-pointer disabled:opacity-50"
                >
                  {replanningSceneIndex === sceneReplanError.sceneIdx
                    ? "Retrying..."
                    : `Retry Scene ${sceneReplanError.sceneIdx + 1}`}
                </button>
                <button
                  type="button"
                  onClick={() => setSceneReplanError(null)}
                  className="px-2.5 py-1.5 rounded-lg border border-red-200 bg-white hover:bg-red-100 text-red-700 font-bold transition cursor-pointer"
                >
                  Dismiss
                </button>
              </div>
            </div>
          )}

          {/* ══════════════════════════════════════════════════════════════
              STEP 1: UPLOAD (Shared VideoNarrationInput)
              ══════════════════════════════════════════════════════════════ */}
          {currentStep === 1 && (
            <div className="space-y-4">
              <VideoNarrationInput
              topicTitle={topicTitle}
              onTopicTitleChange={onTopicTitleChange}
              selectedFile={selectedFile}
              hasNarrationSource={hasNarrationSource}
              audioDurationSec={audioDurationSec}
              wasAudioTrimmed={wasAudioTrimmed}
              originalAudioDurationSec={originalAudioDurationSec}
              maxDurationLabel="5:00"
              allowOverLimitAutoTrim={false}
              aspectRatio="16:9"
              onTriggerFileBrowse={() => audioInputRef.current?.click()}
              onDropFile={handleNarrationDrop}
              onRecordedFile={processNarrationFile}
              onReplaceSource={() => {
                audioInputRef.current?.click();
              }}
              onClearSource={() => {
                if (audioPlayerRef.current) {
                  audioPlayerRef.current.pause();
                  audioPlayerRef.current.currentTime = 0;
                }
                if (audioPreviewUrl && audioPreviewUrl.startsWith("blob:")) {
                  URL.revokeObjectURL(audioPreviewUrl);
                  createdBlobUrlsRef.current.delete(audioPreviewUrl);
                }
                setIsPlayingAudio(false);
                setAudioCurrentTime(0);
                onSelectFile(null);
                setWasAudioTrimmed(false);
                setOriginalAudioDurationSec(0);
                setAudioPreviewUrl("");
                setAudioDurationSec(0);
                setTranscriptText("");
                setEditableTranscript("");
                setTranscriptSegments([]);
                setOriginalWords([]);
                setSceneBlueprint([]);
                onSceneBlueprintChange?.([]);
                setBrollUrls({});
                setSfxEvents([]);
                setSceneCustomImageFiles({});
                setTranscriptReplanError(null);
                onClearPlanningError?.();
              }}
              isPlayingAudio={isPlayingAudio}
              audioCurrentTime={audioCurrentTime}
              audioPlaybackRate={audioPlaybackRate}
              isAudioMuted={isAudioMuted}
              onTogglePlayAudio={togglePlayAudio}
              onSkipAudio={handleSkipAudio}
              onTogglePlaybackRate={handleTogglePlaybackRate}
              onToggleMuteAudio={toggleMuteAudio}
              onWaveformSeek={handleWaveformSeek}
              isPlanning={isPlanning}
              planningMessage={planningMessage}
              planningError={effectivePlanningError}
              onRetryPlanning={
                selectedFile && onTranscribeAndPlan
                  ? () => triggerTranscription(selectedFile, audioDurationSec || undefined)
                  : undefined
              }
              onClearPlanningError={handleClearPlanningError}
              transcriptText={transcriptText}
              editableTranscript={editableTranscript}
              onEditableTranscriptChange={(text) => {
                setEditableTranscript(text);
                if (transcriptReplanError) setTranscriptReplanError(null);
              }}
              hasSceneBlueprint={sceneBlueprint.length > 0}
              isReplanningFromTranscript={isReplanningFromTranscript}
              transcriptSavedFeedback={transcriptSavedFeedback}
              transcriptReplanError={transcriptReplanError}
              onSaveEditedTranscript={handleSaveEditedTranscript}
              onApplyAndReplanTranscript={handleApplyAndReplanTranscript}
              formatSec={formatSec}
            />

              <AssetUsageSelector
                value={assetUsageMode}
                onChange={handleAssetUsageModeChange}
              />

              {allowsCustomUploads(assetUsageMode) && (
                <div className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 shadow-2xs space-y-3">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div>
                      <h4 className="text-xs font-black text-slate-900">
                        Custom Images &amp; Clips ({uploadedImageFiles.length} selected)
                      </h4>
                      <p className="text-[11px] text-slate-500">
                        {assetUsageMode === "custom"
                          ? "Only your uploaded images and clips will be used (Itnavideo assets disabled)."
                          : "Your uploaded assets will be blended with Itnavideo's built-in library."}
                      </p>
                    </div>
                    <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-orange-200 bg-orange-50 hover:bg-orange-100 text-orange-700 text-xs font-bold transition cursor-pointer shrink-0">
                      <UploadCloud size={14} />
                      <span>Upload Assets</span>
                      <input
                        type="file"
                        multiple
                        accept="image/*,video/*"
                        className="hidden"
                        onChange={(e) => {
                          const files = Array.from(e.target.files || []);
                          if (files.length > 0) {
                            onUploadedImageFilesChange?.([...uploadedImageFiles, ...files]);
                          }
                          e.currentTarget.value = "";
                        }}
                      />
                    </label>
                  </div>
                  {uploadedImageFiles.length > 0 && (
                    <div className="flex flex-wrap gap-2">
                      {uploadedImageFiles.map((file, idx) => (
                        <div
                          key={`${file.name}-${idx}`}
                          className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-semibold text-slate-700"
                        >
                          <span className="max-w-[160px] truncate">{file.name}</span>
                          <button
                            type="button"
                            onClick={() =>
                              onUploadedImageFilesChange?.(uploadedImageFiles.filter((_, i) => i !== idx))
                            }
                            className="text-slate-400 hover:text-rose-600 cursor-pointer"
                            title="Remove"
                          >
                            <X size={12} />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          )}


          {/* ══════════════════════════════════════════════════════════════
              STEP 2: AUDIO & MUSIC (Consolidated: Music, Ducking, Sound Effects)
              ══════════════════════════════════════════════════════════════ */}
          {currentStep === 2 && (
            <div className="space-y-4 sm:space-y-6 animate-in fade-in duration-200">
              {/* Clear 2-Tab Audio Section Switcher */}
              <div className="grid grid-cols-2 gap-1 sm:gap-1.5 p-1 sm:p-1.5 rounded-2xl bg-slate-100 border border-slate-200 max-w-2xl mx-auto">
                <button
                  type="button"
                  onClick={() => setAudioSectionTab("music")}
                  className={`flex items-center justify-center gap-1 sm:gap-1.5 py-2.5 px-1.5 sm:px-4 rounded-xl text-[11px] sm:text-xs font-extrabold transition cursor-pointer ${
                    audioSectionTab === "music"
                      ? "bg-white text-orange-600 shadow-sm ring-1 ring-orange-500/35"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  <Music size={14} className="shrink-0" />
                  <span className="truncate">Music</span>
                </button>
                <button
                  type="button"
                  onClick={() => setAudioSectionTab("ducking")}
                  className={`flex items-center justify-center gap-1 sm:gap-1.5 py-2.5 px-1.5 sm:px-4 rounded-xl text-[11px] sm:text-xs font-extrabold transition cursor-pointer ${
                    audioSectionTab === "ducking"
                      ? "bg-white text-orange-600 shadow-sm ring-1 ring-orange-500/35"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  <Sliders size={14} className="shrink-0" />
                  <span className="truncate">Auto-Ducking</span>
                </button>
              </div>

              {audioSectionTab === "music" && (
                <BackgroundMusic
                  enabled={isBgmActive}
                  onEnabledChange={(enabled) => {
                    setIsBgmActive(enabled);
                    onBgmEnabledChange?.(enabled);
                  }}
                  sourceMode={bgmSourceMode}
                  onSourceModeChange={setBgmSourceMode}
                  selectedTrackId={selectedBgmTrack}
                  onSelectTrack={(trackId, url) => {
                    setSelectedBgmTrack(trackId);
                    onBgmTrackSelect?.(trackId, url);
                  }}
                  volume={activeBgmVolume}
                  onVolumeChange={(val) => {
                    setActiveBgmVolume(val);
                    onBgmVolumeChange?.(val / 100);
                  }}
                  aspectRatio="16:9"
                  customUrl={customBgmUrl}
                  customName={customBgmName}
                  onCustomUpload={(file) => {
                    const url = createTrackedBlobUrl(file, customBgmUrl);
                    setCustomBgmUrl(url);
                    setCustomBgmName(file.name);
                    setCustomBgmFile(file);
                    setBgmSourceMode("custom");
                    setIsBgmActive(true);
                    onBgmEnabledChange?.(true);
                  }}
                  onClearCustom={() => {
                    if (customBgmUrl && customBgmUrl.startsWith("blob:")) {
                      URL.revokeObjectURL(customBgmUrl);
                      createdBlobUrlsRef.current.delete(customBgmUrl);
                    }
                    setCustomBgmUrl("");
                    setCustomBgmName("");
                    setCustomBgmFile(null);
                  }}
                />
              )}

              {audioSectionTab === "ducking" && (
                <AudioDucking
                  autoDucking={autoDucking}
                  onAutoDuckingChange={setAutoDucking}
                  duckingStrength={duckingStrength}
                  onDuckingStrengthChange={setDuckingStrength}
                  isBgmActive={isBgmActive}
                  onGoToMusic={() => setAudioSectionTab("music")}
                  selectedBgmTrack={selectedBgmTrack}
                  bgmSourceMode={bgmSourceMode}
                  customBgmUrl={customBgmUrl}
                />
              )}
            </div>
          )}

          {/* ══════════════════════════════════════════════════════════════
              STEP 3: CAPTIONS (Shared VideoCaptionStylePicker)
              ══════════════════════════════════════════════════════════════ */}
          {currentStep === 3 && (
            <div className="space-y-6 animate-in fade-in duration-200">
              <VideoCaptionStylePicker
                captionsEnabled={isCaptionsEnabled}
                onCaptionsEnabledChange={(enabled) => {
                  setIsCaptionsEnabled(enabled);
                  onShowCaptionsChange?.(enabled);
                }}
                subtitleStyle={subtitleStyle}
                onSubtitleStyleChange={(id) => onSubtitleStyleChange?.(id)}
                captionPosition={captionPosition}
                onCaptionPositionChange={(pos) => onCaptionPositionChange?.(pos)}
                pacingStyle={facelessPacingStyle as "clean" | "cinematic" | "documentary" | "dynamic"}
                onPacingStyleChange={(pace) => onPacingStyleChange?.(pace)}
                aspectRatio="16:9"
              />
            </div>
          )}

          {/* ══════════════════════════════════════════════════════════════
              STEP 4: FONTS (Shared VideoFontPicker)
              ══════════════════════════════════════════════════════════════ */}
          {currentStep === 4 && (
            <div className="space-y-6 animate-in fade-in duration-200">
              <VideoFontPicker
                primaryFont={activeFont}
                onPrimaryFontChange={handleSelectPrimaryFont}
                accentFont={activeAccentFont}
                onAccentFontChange={handleSelectAccentFont}
                aspectRatio="16:9"
              />
            </div>
          )}

          {/* ══════════════════════════════════════════════════════════════
              STEP 5: BACKGROUND CANVAS (Shared VideoBackgroundColorPicker)
              ══════════════════════════════════════════════════════════════ */}
          {currentStep === 5 && (
            <div className="space-y-6 animate-in fade-in duration-200">
              <BrandMotionPresetsPanel
                currentConfig={{
                  backgroundTheme: activeBackgroundTheme,
                  canvasTexture,
                  headingFont: activeFont,
                  accentFont: activeAccentFont,
                  subtitleStyle,
                  pacingStyle: facelessPacingStyle,
                  transitionStyle: sceneTransitionStyle,
                  motionBlurShutterAngle,
                  enableSfx: facelessEnableSfx,
                }}
                brandColorLock={brandColorLock}
                onBrandColorLockChange={setBrandColorLock}
                onApplyPreset={(preset: BrandMotionPreset) => {
                  setActiveBackgroundTheme(preset.backgroundTheme);
                  onBackgroundThemeChange?.(preset.backgroundTheme);
                  setCanvasTexture(preset.canvasTexture);
                  handleSelectPrimaryFont(preset.headingFont);
                  handleSelectAccentFont(preset.accentFont);
                  onSubtitleStyleChange?.(preset.subtitleStyle);
                  onPacingStyleChange?.(preset.pacingStyle);
                  setSceneTransitionStyle(preset.transitionStyle);
                  setMotionBlurShutterAngle(preset.motionBlurShutterAngle);
                  onEnableSfxChange?.(preset.enableSfx);
                }}
              />

              <VideoBackgroundColorPicker
                value={activeBackgroundTheme}
                onChange={(val) => {
                  setActiveBackgroundTheme(val);
                  onBackgroundThemeChange?.(val);
                }}
                texture={canvasTexture}
                onTextureChange={setCanvasTexture}
                aspectRatio="16:9"
              />

              <TasteReferenceBoard
                currentThemeId={activeBackgroundTheme}
                currentFontFamily={activeFont}
                currentPacingStyle={facelessPacingStyle}
                currentTransitionStyle={sceneTransitionStyle}
                currentTexture={canvasTexture}
                onApplyColors={(themeId) => {
                  setActiveBackgroundTheme(themeId);
                  onBackgroundThemeChange?.(themeId);
                }}
                onApplyPacingAndTransition={(pacing, transition) => {
                  onPacingStyleChange?.(pacing);
                  setSceneTransitionStyle(transition);
                }}
                onApplyFontAndTexture={(font, texture) => {
                  handleSelectPrimaryFont(font);
                  setCanvasTexture(texture);
                }}
              />
            </div>
          )}

          {/* ══════════════════════════════════════════════════════════════
              STEP 6: VIDEO SCENES (Clean Storyboard & Visual Library)
              ══════════════════════════════════════════════════════════════ */}
          {currentStep === 6 && (
            <div className="space-y-6 animate-in fade-in duration-200">
              <div className="rounded-3xl border border-slate-200 bg-white p-5 sm:p-8 lg:p-10 shadow-sm space-y-6">
                {/* Clean Pictory-Style Header: Title on left, Count + Export CTA on right */}
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-4 border-b border-slate-100">
                  <div className="flex items-start gap-3.5">
                    <div className="h-12 w-12 rounded-2xl bg-gradient-to-br from-orange-500 via-amber-500 to-orange-600 text-white flex items-center justify-center shadow-md shadow-orange-500/25 shrink-0 mt-0.5">
                      <Film size={22} />
                    </div>
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
                          Edit Scenes &amp; Download
                        </h2>
                      </div>
                      <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
                        {sceneBlueprint.length > 0
                          ? "Click any scene to jump the live preview, edit text or visuals, and export your 1080p MP4."
                          : "Upload your audio or video in Step 1 to generate your real storyboard and live preview."}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2.5 self-start sm:self-center shrink-0">
                    {!showStep9QuickCustom && (
                      <button
                        type="button"
                        onClick={() => setShowStep9QuickCustom(true)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-slate-200 bg-slate-50 hover:bg-slate-100 text-xs font-bold text-slate-700 transition cursor-pointer"
                      >
                        <Sliders size={12} />
                        <span>Audio &amp; Captions</span>
                      </button>
                    )}
                    <span className="text-xs font-bold text-slate-600 bg-slate-100 px-3.5 py-1.5 rounded-full border border-slate-200 font-mono">
                      {sceneBlueprint.length} {sceneBlueprint.length === 1 ? "Scene" : "Scenes"}
                      {sceneBlueprint.length > 0 ? ` • ${formatSec(totalSceneDurationSec)}` : ""}
                    </span>

                    {renderedVideoUrl ? (
                      <a
                        href={`/api/download?url=${encodeURIComponent(renderedVideoUrl)}&filename=${encodeURIComponent(`${(topicTitle || 'faceless-video').toLowerCase().replace(/[^a-z0-9]+/g, '-') || 'faceless-video'}.mp4`)}`}
                        download
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-black transition shadow-sm shadow-emerald-600/25"
                      >
                        <CheckCircle2 size={14} />
                        <span>Download MP4</span>
                      </a>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setShowPreRenderModal(true)}
                        disabled={isGenerating || !hasNarrationSource || hasUnplannedTranscriptChanges || sceneBlueprint.length === 0}
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-orange-600 hover:bg-orange-700 text-white text-xs font-black transition shadow-sm shadow-orange-600/25 cursor-pointer disabled:opacity-45 disabled:pointer-events-none"
                      >
                        <Sparkles size={14} />
                        <span>Render &amp; Download MP4</span>
                      </button>
                    )}
                  </div>
                </div>

                {/* Optional Audio & Captions Customisation Panel (Music, Ducking, SFX, Captions + Skip) */}
                {showStep9QuickCustom && (
                  <div className="rounded-2xl border border-slate-200 bg-slate-50/80 p-4 sm:p-5 space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <h3 className="text-sm font-black text-slate-900">
                          Optional Audio &amp; Captions Customisation
                        </h3>
                        <p className="text-xs text-slate-500">
                          Fine-tune music, ducking, sound effects, and captions before exporting — or skip directly to your scenes.
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setShowStep9QuickCustom(false)}
                        className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-100 text-xs font-bold text-slate-700 transition cursor-pointer"
                      >
                        <span>Skip &amp; Continue</span>
                        <ArrowRight size={12} />
                      </button>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                      {/* 1. Background Music */}
                      <div className="rounded-xl border border-slate-200 bg-white p-3.5 space-y-2.5">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-black text-slate-800 flex items-center gap-1.5">
                            <Music size={13} className="text-orange-600" />
                            <span>Background Music</span>
                          </span>
                          <input
                            type="checkbox"
                            checked={isBgmActive}
                            onChange={(e) => {
                              setIsBgmActive(e.target.checked);
                              onBgmEnabledChange?.(e.target.checked);
                            }}
                            className="accent-orange-600 cursor-pointer"
                          />
                        </div>
                        <select
                          value={selectedBgmTrack}
                          disabled={!isBgmActive}
                          onChange={(e) => {
                            const id = e.target.value;
                            setSelectedBgmTrack(id);
                            const found = AWS_BGM_TRACKS.find((t) => t.id === id);
                            if (found) onBgmTrackSelect?.(found.id, getBgmTrackAudioUrl(found, "16:9"));
                          }}
                          className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 bg-slate-50 text-xs font-semibold text-slate-800 disabled:opacity-50"
                        >
                          {AWS_BGM_TRACKS.map((t) => (
                            <option key={t.id} value={t.id}>
                              {t.label}
                            </option>
                          ))}
                        </select>
                        <button
                          type="button"
                          onClick={() => setCurrentStep(2)}
                          className="text-[11px] font-bold text-sky-600 hover:underline cursor-pointer"
                        >
                          Open full music library →
                        </button>
                      </div>

                      {/* 2. Audio Ducking */}
                      <div className="rounded-xl border border-slate-200 bg-white p-3.5 space-y-2.5">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-black text-slate-800 flex items-center gap-1.5">
                            <Volume2 size={13} className="text-orange-600" />
                            <span>Audio Ducking</span>
                          </span>
                          <input
                            type="checkbox"
                            checked={autoDucking}
                            onChange={(e) => setAutoDucking(e.target.checked)}
                            className="accent-orange-600 cursor-pointer"
                          />
                        </div>
                        <select
                          value={duckingStrength}
                          disabled={!autoDucking}
                          onChange={(e) => setDuckingStrength(e.target.value as "gentle" | "balanced" | "podcast")}
                          className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 bg-slate-50 text-xs font-semibold text-slate-800 disabled:opacity-50"
                        >
                          <option value="gentle">Gentle (-8 dB)</option>
                          <option value="balanced">Balanced (-14 dB)</option>
                          <option value="podcast">Podcast (-20 dB)</option>
                        </select>
                        <button
                          type="button"
                          onClick={() => {
                            setAudioSectionTab("ducking");
                            setCurrentStep(2);
                          }}
                          className="text-[11px] font-bold text-sky-600 hover:underline cursor-pointer"
                        >
                          Audio ducking settings →
                        </button>
                      </div>

                      {/* Sound Effects are managed internally when local assets are available */}

                      {/* 4. Caption Customisation */}
                      <div className="rounded-xl border border-slate-200 bg-white p-3.5 space-y-2.5">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-black text-slate-800 flex items-center gap-1.5">
                            <Type size={13} className="text-orange-600" />
                            <span>Captions</span>
                          </span>
                          <input
                            type="checkbox"
                            checked={isCaptionsEnabled}
                            onChange={(e) => {
                              setIsCaptionsEnabled(e.target.checked);
                              onShowCaptionsChange?.(e.target.checked);
                            }}
                            className="accent-orange-600 cursor-pointer"
                          />
                        </div>
                        <select
                          value={subtitleStyle}
                          disabled={!isCaptionsEnabled}
                          onChange={(e) => onSubtitleStyleChange?.(e.target.value)}
                          className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 bg-slate-50 text-xs font-semibold text-slate-800 disabled:opacity-50"
                        >
                          {ALL_VIDEO_CAPTION_STYLES.map((c) => (
                            <option key={c.id} value={c.id}>
                              {c.name}
                            </option>
                          ))}
                        </select>
                        <button
                          type="button"
                          onClick={() => setCurrentStep(3)}
                          className="text-[11px] font-bold text-sky-600 hover:underline cursor-pointer"
                        >
                          All caption styles →
                        </button>
                      </div>
                    </div>
                  </div>
                )}

                {/* CapCut-Style 16:9 Timeline Video Editor */}
                <VideoEditor
                  initialProps={step8PreviewInputProps as FacelessLongVideoProps & { topicTitle?: string }}
                  userId={userId}
                  isRendering={isGenerating}
                  onSyncCompiledProps={(compiled) => {
                    if (Array.isArray(compiled.sceneBlueprint)) {
                      setSceneBlueprint(compiled.sceneBlueprint);
                      onSceneBlueprintChange?.(compiled.sceneBlueprint);
                    }
                    if (compiled.brollUrls && typeof compiled.brollUrls === "object" && !Array.isArray(compiled.brollUrls)) {
                      setBrollUrls(compiled.brollUrls);
                    }
                    if (Array.isArray(compiled.sfxEvents)) {
                      setSfxEvents(compiled.sfxEvents);
                    }
                    setEditorLayerOverrides({
                      textLayers: compiled.textLayers,
                      imageLayers: compiled.imageLayers,
                      mediaLayers: compiled.mediaLayers,
                    });
                    if (compiled.fontFamily) onFontFamilyChange?.(compiled.fontFamily);
                    if (compiled.backgroundTheme) onBackgroundThemeChange?.(compiled.backgroundTheme);
                    if (compiled.subtitleStyle) onSubtitleStyleChange?.(compiled.subtitleStyle);
                    if (compiled.captionPosition) onCaptionPositionChange?.(compiled.captionPosition);
                  }}
                  onExportVideo={(compiled) => {
                    if (compiled.sceneBlueprint) {
                      setSceneBlueprint(compiled.sceneBlueprint);
                      onSceneBlueprintChange?.(compiled.sceneBlueprint);
                    }
                    if (compiled.brollUrls) {
                      setBrollUrls(compiled.brollUrls as Record<number, string>);
                    }
                    if (compiled.fontFamily) {
                      setActiveFont(compiled.fontFamily);
                      onFontFamilyChange?.(compiled.fontFamily);
                    }
                    if (compiled.backgroundTheme) {
                      setActiveBackgroundTheme(compiled.backgroundTheme);
                      onBackgroundThemeChange?.(compiled.backgroundTheme);
                    }
                    if (compiled.subtitleStyle) onSubtitleStyleChange?.(compiled.subtitleStyle);
                    if (compiled.captionPosition) onCaptionPositionChange?.(compiled.captionPosition);
                    if (compiled.sceneTransitionStyle) setSceneTransitionStyle(compiled.sceneTransitionStyle as SceneTransitionStyle);
                    if (typeof compiled.bgmVolume === "number") {
                      setActiveBgmVolume(Math.round(compiled.bgmVolume * 100));
                      onBgmVolumeChange?.(compiled.bgmVolume);
                    }
                    if (typeof compiled.enableSfx === "boolean") {
                      onEnableSfxChange?.(compiled.enableSfx);
                    }
                    setEditorLayerOverrides({
                      textLayers: compiled.textLayers,
                      imageLayers: compiled.imageLayers,
                      mediaLayers: compiled.mediaLayers,
                    });
                    if (hasUnplannedTranscriptChanges) {
                      setTranscriptReplanError("Transcript was edited — please re-plan scenes before exporting.");
                      setCurrentStep(1);
                      return;
                    }
                    if (!hasNarrationSource) {
                      setLocalPlanningError("Please upload an audio narration file before exporting.");
                      setCurrentStep(1);
                      return;
                    }
                    setShowPreRenderModal(true);
                  }}
                  onBackToSetup={() => setCurrentStep(1)}
                />

                <FrameByFramePreviewPanel
                  scenes={sceneBlueprint}
                  sfxEvents={facelessEnableSfx ? sfxEvents : []}
                  selectedSceneNum={selectedSceneForAssetSwap}
                  currentBackgroundTheme={activeBackgroundTheme}
                  fontFamily={activeFont}
                  aspectRatio="16:9"
                  fps={30}
                  onSeekToFrame={(_frame, sceneNum) => {
                    if (sceneNum) setSelectedSceneForAssetSwap(sceneNum);
                  }}
                  onTestStyleDirection={({ backgroundTheme, canvasTexture: nextTexture, transitionStyle }) => {
                    setActiveBackgroundTheme(backgroundTheme);
                    onBackgroundThemeChange?.(backgroundTheme);
                    setCanvasTexture(nextTexture);
                    setSceneTransitionStyle(transitionStyle);
                  }}
                />

                {/* Hidden Scene Image Input */}
                <input
                  ref={sceneImageInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleSceneCustomImageUpload}
                  className="hidden"
                />
              </div>
            </div>
          )}

        </div>
      </div>

      {/* ── MODAL: Save & Label B-Roll Clip ── */}
      {brollSaveDraft && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-5 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-sm font-black text-slate-900">Save & Label B-Roll Clip</h3>
                <p className="text-[11px] text-slate-500">
                  Add Scene #{brollSaveDraft.sceneNum} visual to your reusable B-Roll bank
                </p>
              </div>
              <button
                type="button"
                onClick={() => setBrollSaveDraft(null)}
                className="p-1.5 rounded-xl border border-slate-200 text-slate-500 hover:bg-slate-100 transition cursor-pointer"
              >
                <X size={15} />
              </button>
            </div>
            <div className="aspect-video w-full rounded-xl overflow-hidden bg-slate-900 border border-slate-200">
              <img src={brollSaveDraft.url} alt={brollSaveDraft.label} className="w-full h-full object-cover" />
            </div>
            <div className="space-y-3">
              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">Clip Label</label>
                <input
                  type="text"
                  value={brollSaveDraft.label}
                  onChange={(e) => setBrollSaveDraft({ ...brollSaveDraft, label: e.target.value })}
                  placeholder="e.g., Modern Office Laptop"
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-orange-500"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">Tags (comma separated)</label>
                <input
                  type="text"
                  value={brollSaveDraft.tagsText}
                  onChange={(e) => setBrollSaveDraft({ ...brollSaveDraft, tagsText: e.target.value })}
                  placeholder="business, tech, dark"
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-orange-500"
                />
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setBrollSaveDraft(null)}
                className="px-3.5 py-2 rounded-xl border border-slate-200 text-xs font-bold text-slate-600 hover:bg-slate-50 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmSaveBroll}
                className="px-4 py-2 rounded-xl bg-orange-600 hover:bg-orange-700 text-white text-xs font-black cursor-pointer"
              >
                Save to Library
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── MODAL: Pre-Render Confirmation (Audit Recommendation 6) ── */}
      {showPreRenderModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="w-full max-w-md max-h-[90vh] overflow-y-auto rounded-3xl border border-slate-200 bg-white p-4 sm:p-6 shadow-2xl space-y-5 animate-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <div className="h-9 w-9 rounded-xl bg-orange-100 border border-orange-200 text-orange-600 flex items-center justify-center">
                  <Sparkles size={18} />
                </div>
                <div>
                  <h3 className="text-base font-black text-slate-900">Ready to Create Your Video?</h3>
                  <p className="text-xs text-slate-500">Full HD Widescreen (16:9)</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowPreRenderModal(false)}
                className="p-1.5 rounded-xl border border-slate-200 text-slate-500 hover:bg-slate-100 transition"
              >
                <X size={16} />
              </button>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 space-y-3 text-xs">
              <div className="grid grid-cols-3 gap-2 text-center">
                <div className="rounded-xl bg-white border border-slate-200/80 px-2.5 py-2">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Duration</div>
                  <div className="text-sm font-black text-slate-900 mt-0.5">{formatSec(audioDurationSec)}</div>
                </div>
                <div className="rounded-xl bg-white border border-slate-200/80 px-2.5 py-2">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Scenes</div>
                  <div className="text-sm font-black text-slate-900 mt-0.5">{Math.max(1, sceneBlueprint.length)}</div>
                </div>
                <div className="rounded-xl bg-white border border-orange-200/80 px-2.5 py-2">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-orange-500">Cost</div>
                  <div className="text-sm font-black text-orange-600 mt-0.5">{calculatedCredits} Cr</div>
                </div>
              </div>

              <div className="flex items-center justify-between pt-1">
                <span className="font-bold text-slate-600">Quality</span>
                <div className="inline-flex rounded-lg border border-slate-200 bg-white p-0.5">
                  <button
                    type="button"
                    onClick={() => setRenderQualityMode("draft")}
                    className={`px-3 py-1 rounded-md text-[11px] font-bold transition cursor-pointer ${
                      renderQualityMode === "draft"
                        ? "bg-sky-600 text-white"
                        : "text-slate-600 hover:text-slate-900"
                    }`}
                  >
                    Fast Draft
                  </button>
                  <button
                    type="button"
                    onClick={() => setRenderQualityMode("final")}
                    className={`px-3 py-1 rounded-md text-[11px] font-bold transition cursor-pointer ${
                      renderQualityMode === "final"
                        ? "bg-orange-600 text-white"
                        : "text-slate-600 hover:text-slate-900"
                    }`}
                  >
                    1080p HD
                  </button>
                </div>
              </div>

              {(() => {
                const preflight = runFacelessPreflightCheck({
                  scenes: sceneBlueprint,
                  brollUrls,
                  hasAudio: Boolean(audioPreviewUrl || audioDurationSec > 0),
                });
                if (preflight.blockers.length === 0) return null;
                return (
                  <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-3 space-y-1.5 text-[11px]">
                    <div className="flex items-center justify-between">
                      <span className="font-black text-amber-900">Action Needed</span>
                      <button
                        type="button"
                        onClick={() => {
                          setSceneBlueprint((prev) => autoFixFacelessScenes(prev));
                        }}
                        className="px-2 py-0.5 rounded bg-amber-600 hover:bg-amber-700 text-white text-[10px] font-bold cursor-pointer"
                      >
                        Auto-Fix
                      </button>
                    </div>
                    {preflight.blockers.map((b) => (
                      <div key={b.id} className="text-rose-700 font-bold">• {b.message}</div>
                    ))}
                  </div>
                );
              })()}

              {typeof remainingCredits === "number" && remainingCredits < calculatedCredits && (
                <div className="flex items-start gap-2 rounded-xl border border-amber-300 bg-amber-50 p-3 text-amber-900">
                  <AlertCircle size={15} className="shrink-0 mt-0.5 text-amber-600" />
                  <p className="text-[11px] font-semibold leading-snug">
                    You have <span className="font-black">{remainingCredits} Cr</span> remaining ({calculatedCredits} Cr needed).
                  </p>
                </div>
              )}
            </div>

            <div className="flex items-center justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setShowPreRenderModal(false)}
                className="px-4 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-bold text-slate-700 cursor-pointer"
              >
                Back
              </button>
              {typeof remainingCredits === "number" && remainingCredits < calculatedCredits ? (
                <Link
                  href="/pricing"
                  className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-700 hover:to-indigo-700 text-white text-xs font-black shadow-md shadow-violet-500/25 active:scale-95 cursor-pointer"
                >
                  Get Credits ({calculatedCredits} Cr)
                </Link>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    setShowPreRenderModal(false);
                    handleTriggerGenerate();
                  }}
                  className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-orange-500 to-amber-500 hover:from-orange-600 hover:to-amber-600 text-white text-xs font-black shadow-md shadow-orange-500/25 active:scale-95 cursor-pointer"
                >
                  Create Video ({calculatedCredits} Cr)
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ── MODAL: Edit Scene Text ── */}
      {editSceneIndex !== null && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-3xl border border-slate-200 bg-white p-4 sm:p-6 shadow-2xl space-y-5 animate-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <div className="h-9 w-9 rounded-xl bg-orange-100 border border-orange-200 text-orange-600 flex items-center justify-center">
                  <Edit3 size={18} />
                </div>
                <div>
                  <h3 className="text-base font-black text-slate-900">Edit Scene #{editSceneIndex + 1}</h3>
                  <p className="text-xs text-slate-500">Update headline and takeaway text</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setEditSceneIndex(null)}
                className="p-1.5 rounded-xl border border-slate-200 text-slate-500 hover:bg-slate-100 transition cursor-pointer"
              >
                <X size={16} />
              </button>
            </div>

            <div className="space-y-4 text-xs">
              <div>
                <label className="block font-bold text-slate-700 mb-1">Layout Style</label>
                <select
                  value={editLayoutInput}
                  onChange={(e) => setEditLayoutInput(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs font-bold text-slate-900 focus:outline-none focus:border-orange-500 bg-white"
                >
                  <option value="card_concept">Standard Card</option>
                  <option value="stat_card">Big Stat</option>
                  <option value="comparison">Comparison (Side-by-Side)</option>
                  <option value="checklist">Checklist</option>
                  <option value="quote">Quote</option>
                  <option value="chapter_title">Chapter Title</option>
                  <option value="horizontal_process">Step-by-Step Process</option>
                  <option value="workflow">Workflow</option>
                  <option value="before_after_transformation">Before &amp; After</option>
                  <option value="curved_roadmap">Roadmap</option>
                  <option value="scorecard_dashboard">KPI Scorecard</option>
                  <option value="rough_notation">RoughNotation Highlight</option>
                  <option value="lottie_motion">Lottie Motion Card</option>
                  <option value="code_diff">Animated Code Diff</option>
                  <option value="three_globe">3D Spinning Globe</option>
                  <option value="map_flyover">Map Route Flyover</option>
                  <option value="kinetic_kit">Kinetic Kit Takeaway</option>
                  <option value="table_of_contents">Agenda / Contents</option>
                  <option value="mission_vision">Two Pillars</option>
                  <option value="circular_org_chart">Radial Diagram</option>
                  <option value="horizontal_shelves">Tiered Shelves</option>
                  <option value="medical_infographic">Monitor / Chart</option>
                </select>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Headline Text (2-5 words)</label>
                <input
                  type="text"
                  value={editHeadlineInput}
                  onChange={(e) => setEditHeadlineInput(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs font-bold text-slate-900 focus:outline-none focus:border-orange-500"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Supporting Takeaway Text</label>
                <textarea
                  rows={3}
                  value={editTakeawayInput}
                  onChange={(e) => setEditTakeawayInput(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs font-medium text-slate-900 focus:outline-none focus:border-orange-500 resize-none"
                />
              </div>

              {/* Sticker / Arrow Callout Toggles */}
              <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-3.5 space-y-3">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <p className="text-xs font-bold text-slate-800">Highlight Arrow Callout</p>
                    <p className="text-[11px] text-slate-500">Draw an animated arrow pointing to key stats or comparisons</p>
                  </div>
                  <ModernToggleSwitch
                    checked={editHighlightArrowInput}
                    onChange={setEditHighlightArrowInput}
                    activeColor="orange"
                    size="sm"
                  />
                </div>

                <div className="space-y-1.5 pt-2 border-t border-slate-200/70">
                  <label className="block text-xs font-bold text-slate-800">Reaction / Concept Sticker</label>
                  <div className="flex flex-wrap gap-1.5">
                    {[
                      { id: "none", label: "None" },
                      { id: "lightbulb", label: "💡 Insight" },
                      { id: "rocket", label: "🚀 Growth" },
                      { id: "check", label: "✅ Verified" },
                      { id: "trending", label: "📈 Trend" },
                      { id: "warning", label: "⚠️ Caution" },
                    ].map((st) => (
                      <button
                        key={st.id}
                        type="button"
                        onClick={() => setEditConceptStickerInput(st.id)}
                        className={`px-2.5 py-1 rounded-lg border text-[11px] font-bold transition cursor-pointer ${
                          editConceptStickerInput === st.id
                            ? "border-orange-500 bg-orange-50 text-orange-700"
                            : "border-slate-200 bg-white text-slate-600 hover:border-orange-300"
                        }`}
                      >
                        {st.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Edge Depth / 3D Bevel & Lighting Mood Controls */}
                <div className="grid grid-cols-2 gap-2.5 pt-2 border-t border-slate-200/80">
                  <div>
                    <label className="block text-[10px] font-bold text-slate-600 mb-1">Depth &amp; Edge Style</label>
                    <select
                      value={editEdgeStyleInput}
                      onChange={(e) => setEditEdgeStyleInput(e.target.value as "soft" | "elevated" | "bevel-3d")}
                      className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] font-bold text-slate-800"
                    >
                      <option value="soft">Soft Clean Edge</option>
                      <option value="elevated">Elevated Shadow</option>
                      <option value="bevel-3d">3D Bevel Edge</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-slate-600 mb-1">Lighting &amp; Grade</label>
                    <select
                      value={editLightingInput}
                      onChange={(e) => setEditLightingInput(e.target.value as "clean" | "studio-rim" | "warm-glow")}
                      className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] font-bold text-slate-800"
                    >
                      <option value="clean">Clean Natural</option>
                      <option value="studio-rim">Studio Rim Contrast</option>
                      <option value="warm-glow">Warm Editorial Glow</option>
                    </select>
                  </div>
                </div>
              </div>
            </div>

            <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => {
                  const targetSceneNum = sceneBlueprint[editSceneIndex]?.sceneNumber || editSceneIndex + 1;
                  setUploadTargetSceneNum(targetSceneNum);
                  sceneImageInputRef.current?.click();
                }}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 bg-white hover:border-orange-300 hover:text-orange-700 text-xs font-bold text-slate-700 cursor-pointer"
              >
                <Upload size={13} />
                <span>Replace Visual</span>
              </button>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setEditSceneIndex(null)}
                  className="px-4 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-bold text-slate-700 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleSaveSceneEdits}
                  className="px-5 py-2.5 rounded-xl bg-orange-500 hover:bg-orange-600 text-white text-xs font-black shadow-sm shadow-orange-500/20 active:scale-95 cursor-pointer"
                >
                  Save Changes
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ── Transcription Progress Modal (Connected to real isPlanning / effectivePlanningError) ── */}
      {showTranscriptionModal && (isPlanning || Boolean(effectivePlanningError)) && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm animate-in fade-in duration-200"
          role="dialog"
          aria-modal="true"
          aria-labelledby="transcription-modal-title"
        >
          <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 sm:p-7 shadow-2xl">
            {isPlanning ? (
              <div className="flex flex-col items-center text-center">
                <div className="relative mb-5 flex h-16 w-16 items-center justify-center rounded-2xl bg-orange-50 border border-orange-200/80">
                  <Loader2 className="h-8 w-8 animate-spin text-orange-600" />
                  <span className="absolute -bottom-1 -right-1 flex h-4 w-4">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-orange-400 opacity-75" />
                    <span className="relative inline-flex rounded-full h-4 w-4 bg-orange-500 border-2 border-white" />
                  </span>
                </div>
                <h3
                  id="transcription-modal-title"
                  className="text-lg font-extrabold tracking-tight text-slate-900"
                >
                  Transcribing your audio...
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">
                  We&apos;re converting your audio into text. This may take a few moments.
                </p>
                {planningMessage && (
                  <div className="mt-4 w-full rounded-xl border border-slate-200/80 bg-slate-50 px-3.5 py-2.5 text-xs font-semibold text-slate-700">
                    {planningMessage}
                  </div>
                )}
                <div className="mt-4 flex items-center gap-1.5" aria-hidden="true">
                  <span className="h-1.5 w-8 rounded-full bg-orange-500 animate-pulse" />
                  <span className="h-1.5 w-8 rounded-full bg-orange-300 animate-pulse [animation-delay:150ms]" />
                  <span className="h-1.5 w-8 rounded-full bg-orange-200 animate-pulse [animation-delay:300ms]" />
                </div>
              </div>
            ) : effectivePlanningError ? (
              <div className="flex flex-col items-center text-center">
                <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-red-50 border border-red-200">
                  <AlertCircle className="h-7 w-7 text-red-600" />
                </div>
                <h3
                  id="transcription-modal-title"
                  className="text-lg font-extrabold tracking-tight text-slate-900"
                >
                  Transcription couldn&apos;t complete
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">
                  {effectivePlanningError}
                </p>
                <div className="mt-6 flex w-full flex-col-reverse sm:flex-row items-center justify-end gap-2.5">
                  <button
                    type="button"
                    onClick={() => {
                      handleClearPlanningError();
                      setShowTranscriptionModal(false);
                    }}
                    className="w-full sm:w-auto px-4 py-2.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-bold text-slate-700 cursor-pointer"
                  >
                    Close
                  </button>
                  {selectedFile && onTranscribeAndPlan && (
                    <button
                      type="button"
                      onClick={() => triggerTranscription(selectedFile, audioDurationSec || undefined)}
                      className="w-full sm:w-auto px-5 py-2.5 rounded-xl bg-slate-950 hover:bg-slate-800 text-white text-xs font-bold cursor-pointer"
                    >
                      Try Again
                    </button>
                  )}
                </div>
              </div>
            ) : null}
          </div>
        </div>
      )}

      {/* ── ROW 3: Sticky Bottom Action Bar ── */}
      <div className="shrink-0 border-t border-slate-200/90 bg-white/95 backdrop-blur-xl px-3 sm:px-8 lg:px-12 py-2.5 sm:py-3.5 pb-[max(12px,env(safe-area-inset-bottom))] flex flex-wrap sm:flex-nowrap items-center justify-between gap-2 shadow-lg">
        {/* Left Side: Back button + Step info */}
        <div className="flex items-center gap-2 sm:gap-3 min-w-0">
          {currentStep > 0 && (
            <button
              type="button"
              onClick={() => setCurrentStep(currentStep - 1)}
              className="px-3 sm:px-3.5 py-2 rounded-[10px] border border-slate-200 bg-white hover:bg-slate-50 text-xs font-bold text-slate-700 transition cursor-pointer shrink-0"
            >
              Back
            </button>
          )}

          <div className="flex items-center gap-1.5 sm:gap-2 text-[11px] sm:text-xs font-bold text-slate-700 bg-slate-100/90 px-2.5 sm:px-3.5 py-1.5 rounded-full border border-slate-200/80 shrink-0 font-mono">
            {currentStep === 0 ? (
              <span>
                <span className="hidden sm:inline">Overview Roadmap • </span>~60s Total
              </span>
            ) : (
              <span>{`Step ${currentStep}/${FACELESS_STEPS.length - 1} • ${calculatedCredits} Cr`}</span>
            )}
          </div>

          <div className="hidden md:flex items-center gap-1.5 text-xs text-slate-500 max-w-[220px] truncate border-l border-slate-200 pl-3">
            <span className="font-semibold text-slate-400">Topic:</span>
            <span className="font-bold text-slate-800 truncate">{topicTitle || "Faceless Video"}</span>
          </div>
        </div>

        {/* Right Side: Next or Generate */}
        <div className="flex items-center gap-2 shrink-0 ml-auto">
          {currentStep < FACELESS_STEPS[FACELESS_STEPS.length - 1].step ? (
            <button
              type="button"
              disabled={
                currentStep === 1 &&
                (isPlanning ||
                  isReplanningFromTranscript ||
                  !Boolean((editableTranscript || transcriptText).trim()))
              }
              onClick={() => {
                if (currentStep === 1) {
                  void handleApplyAndReplanTranscript();
                } else {
                  setCurrentStep(currentStep + 1);
                }
              }}
              className="inline-flex items-center gap-1.5 px-3.5 sm:px-5 py-2 sm:py-2.5 rounded-[10px] bg-gradient-to-r from-orange-500 via-amber-500 to-orange-500 hover:from-orange-600 hover:to-amber-600 text-white text-xs font-black transition-all cursor-pointer shadow-md shadow-orange-500/25 active:scale-95 disabled:opacity-45 disabled:pointer-events-none group max-w-[210px] sm:max-w-none"
            >
              <span className="truncate">
                {currentStep === 0
                  ? "Start Creating"
                  : currentStep === 1 && isPlanning
                    ? "Transcribing..."
                    : currentStep === 1 && isReplanningFromTranscript
                      ? "Building Scenes..."
                      : `Next: ${activeSteps.find((s) => s.step === currentStep + 1)?.title ?? "Next"}`}
              </span>
              <ArrowRight size={14} className="shrink-0 group-hover:translate-x-1 transition-transform duration-200" />
            </button>
          ) : (
            <div className="flex flex-wrap items-center justify-end gap-2">
              {hasUnplannedTranscriptChanges && (
                <button
                  type="button"
                  onClick={() => void handleApplyAndReplanTranscript()}
                  disabled={isPlanning || isReplanningFromTranscript}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-amber-300 bg-amber-50 hover:bg-amber-100 text-amber-900 text-[11px] font-bold transition cursor-pointer disabled:opacity-50"
                >
                  <span>
                    {isReplanningFromTranscript
                      ? "Re-planning Scenes..."
                      : "Transcript Edited — Re-plan Scenes"}
                  </span>
                </button>
              )}
              <button
                type="button"
                onClick={() => setShowPreRenderModal(true)}
                disabled={
                  isGenerating ||
                  !hasNarrationSource ||
                  isPlanning ||
                  isReplanningFromTranscript ||
                  hasUnplannedTranscriptChanges ||
                  sceneBlueprint.length === 0 ||
                  !Boolean((editableTranscript || transcriptText).trim())
                }
                title={
                  hasUnplannedTranscriptChanges
                    ? "Transcript was edited — click Re-plan Scenes before exporting"
                    : undefined
                }
                className="inline-flex items-center gap-2 px-4 sm:px-6 py-2 sm:py-2.5 rounded-xl bg-gradient-to-r from-orange-500 via-amber-500 to-orange-600 hover:from-orange-600 hover:to-amber-600 text-white text-xs font-black transition-all cursor-pointer shadow-lg shadow-orange-500/30 hover:shadow-orange-500/50 hover:scale-[1.02] active:scale-95 disabled:opacity-50 disabled:pointer-events-none group"
              >
                <Sparkles size={14} className="group-hover:rotate-12 transition-transform duration-300" />
                <span>Create Faceless Video</span>
                <ArrowRight size={14} className="group-hover:translate-x-1 transition-transform duration-200" />
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};


```


### File: `components/dashboard/shared/StudioHeader.tsx` (137 lines)

```tsx
"use client";

import React from "react";
import Link from "next/link";
import { ArrowLeft, Zap, Clock, ArrowUpRight } from "lucide-react";
import BrandLogo from "@/components/brand/BrandLogo";

export interface StudioHeaderProps {
  studioName: string;
  badgeLabel?: string;
  aspectRatioLabel?: string;
  alternateFormat?: {
    label: string;
    href: string;
  };
  userRemainingCredits?: number;
  isWorking?: boolean;
  elapsedSeconds?: number;
  onBackClick?: () => void;
  children?: React.ReactNode;
}

function formatTimer(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${m}:${s < 10 ? "0" : ""}${s}`;
}

/**
 * Standardized Unified SaaS Studio Top Navigation Header across all 15 Itnavideo Studios.
 * Guarantees 100% brand consistency, crisp white surface, orange primary accents, and responsive layout.
 */
export default function StudioHeader({
  studioName,
  badgeLabel,
  aspectRatioLabel,
  alternateFormat,
  userRemainingCredits,
  isWorking = false,
  elapsedSeconds = 0,
  onBackClick,
  children,
}: StudioHeaderProps) {
  return (
    <header className="sticky top-0 z-40 border-b border-slate-200/90 bg-white/95 backdrop-blur-xl shadow-xs shrink-0 font-sans">
      <div className="w-full px-4 sm:px-8 lg:px-12 min-h-14 sm:min-h-16 py-2 flex flex-wrap sm:flex-nowrap items-center justify-between gap-2.5">
        {/* Left: Back Button, Brand Logo & Breadcrumb */}
        <div className="flex items-center gap-3 sm:gap-4 shrink-0">
          {onBackClick ? (
            <button
              type="button"
              onClick={onBackClick}
              className="group flex h-9 w-9 sm:h-10 sm:w-10 items-center justify-center rounded-xl border border-slate-200/90 bg-slate-50 hover:bg-slate-100 hover:border-slate-300 text-slate-700 hover:text-slate-900 transition-all cursor-pointer shadow-2xs active:scale-95"
              title="Back to Studios"
            >
              <ArrowLeft size={16} className="group-hover:-translate-x-0.5 transition-transform" />
            </button>
          ) : (
            <Link
              href="/dashboard"
              className="group flex h-9 w-9 sm:h-10 sm:w-10 items-center justify-center rounded-xl border border-slate-200/90 bg-slate-50 hover:bg-slate-100 hover:border-slate-300 text-slate-700 hover:text-slate-900 transition-all cursor-pointer shadow-2xs active:scale-95"
              title="Back to Studios"
            >
              <ArrowLeft size={16} className="group-hover:-translate-x-0.5 transition-transform" />
            </Link>
          )}

          <BrandLogo size="sm" showBadge={false} variant="light" />

          <div className="h-4 w-px bg-slate-200 hidden sm:block" />

          {/* Clean Studio Breadcrumb & Format Switcher */}
          <div className="hidden sm:flex items-center gap-2.5">
            <Link
              href="/dashboard"
              className="text-xs font-bold text-slate-500 hover:text-slate-700 transition-colors"
            >
              Studios
            </Link>
            <span className="text-slate-300 text-xs font-bold">/</span>
            <span className="text-xs font-black text-slate-900 tracking-tight">{studioName}</span>

            {/* Clear, Unified Format Switcher */}
            {(aspectRatioLabel || alternateFormat) && (
              <div className="ml-2 inline-flex items-center p-0.5 rounded-lg bg-slate-100 border border-slate-200/90 shadow-2xs">
                {aspectRatioLabel && (
                  <span className="px-2.5 py-0.5 text-[10px] font-black uppercase tracking-wider rounded-md bg-white text-slate-900 shadow-xs border border-slate-200/60">
                    {aspectRatioLabel}
                  </span>
                )}
                {alternateFormat && (
                  <Link
                    href={alternateFormat.href}
                    className="inline-flex items-center gap-1 px-2.5 py-0.5 text-[10px] font-bold text-slate-600 hover:text-orange-600 transition-colors rounded-md group"
                    title={alternateFormat.label}
                  >
                    <span>{alternateFormat.label}</span>
                    <ArrowUpRight size={11} className="text-orange-500 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
                  </Link>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Right: Timer, Balance Badge & Actions */}
        <div className="flex items-center gap-2 sm:gap-3 shrink-0">
          {isWorking && elapsedSeconds > 0 && (
            <div className="flex items-center gap-1.5 rounded-full border border-orange-500/30 bg-orange-500/10 px-3 py-1.5 text-xs font-black text-orange-600">
              <Clock size={13} className="animate-pulse" />
              <span>{formatTimer(elapsedSeconds)}</span>
            </div>
          )}

          {children}

          {/* Clean Orange Zap Credits Badge */}
          <div className="flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-2.5 sm:px-3.5 py-1.5 text-xs font-bold shadow-xs text-slate-800">
            <Zap size={14} className="text-orange-500 fill-orange-500" />
            <span className="text-slate-500 hidden xs:inline">Balance:</span>
            <span className="text-slate-900 font-black">
              {userRemainingCredits !== undefined ? `${userRemainingCredits} Cr` : "Balance"}
            </span>
            <Link
              href="/pricing"
              className="ml-0.5 text-[11px] text-orange-600 hover:text-orange-700 underline font-black"
            >
              +Add
            </Link>
          </div>
        </div>
      </div>
    </header>
  );
}


```


### File: `components/dashboard/shared/StudioStepper.tsx` (308 lines)

```tsx
"use client";

import React, { useEffect, useRef } from "react";
import { Check, ChevronRight } from "lucide-react";

/**
 * StudioStepper — Flexible multi-step progress indicator for all Itnavideo studios.
 *
 * Accepts ANY number of steps — 2, 3, 4, 5, 6, 7, 8 or more.
 * No upper limit. The stepper scrolls horizontally on mobile when steps exceed ~5.
 * Replaces the per-studio hardcoded `useState<1 | 2 | 3 | 4>` pattern with a fully
 * generic `useState<number>` system. Add or remove steps by editing the studio's
 * STEPS array — the component adapts automatically.
 */

export interface StepDefinition {
  step: number;
  title: string;
  desc?: string;
  /** Optional icon to show instead of the step number when upcoming */
  icon?: React.ReactNode;
}

export interface StudioStepperProps {
  steps: readonly StepDefinition[];
  currentStep: number;
  onStepClick?: (step: number) => void;
  /** Allow clicking future (incomplete) steps. Default: false */
  allowJumpAhead?: boolean;
  className?: string;
}

export function StudioStepper({
  steps,
  currentStep,
  onStepClick,
  allowJumpAhead = false,
  className = "",
}: StudioStepperProps) {
  const totalSteps = steps.length;
  const scrollContainerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const container = scrollContainerRef.current;
    if (!container) return;
    const activeEl = container.querySelector('[aria-selected="true"]') as HTMLElement | null;
    if (activeEl) {
      activeEl.scrollIntoView({ behavior: "smooth", inline: "center", block: "nearest" });
    }
  }, [currentStep]);

  const handleClick = (step: number) => {
    if (!onStepClick) return;
    const isCompleted = step < currentStep;
    const isActive = step === currentStep;
    const isFuture = step > currentStep;
    if (isCompleted || isActive || (isFuture && allowJumpAhead)) {
      onStepClick(step);
    }
  };

  return (
    <div
      ref={scrollContainerRef}
      className={`flex items-center gap-1 sm:gap-1.5 overflow-x-auto scrollbar-none ${className}`}
      role="tablist"
      aria-label="Studio steps"
    >
      {steps.map((s, idx) => {
        const isActive = currentStep === s.step;
        const isCompleted = currentStep > s.step;
        const isFuture = currentStep < s.step;
        const isClickable = isCompleted || isActive || allowJumpAhead;
        const isLast = idx === totalSteps - 1;

        return (
          <React.Fragment key={s.step}>
            {/* Step button */}
            <button
              type="button"
              role="tab"
              aria-selected={isActive}
              aria-label={`Step ${s.step}: ${s.title}${s.desc ? ` — ${s.desc}` : ""}`}
              disabled={!isClickable}
              onClick={() => handleClick(s.step)}
              className={[
                "flex items-center gap-1.5 sm:gap-2 min-h-[44px] min-w-[44px] sm:min-h-[36px] px-3 sm:px-3.5 py-2 sm:py-1.5 rounded-xl text-xs transition-all shrink-0",
                "outline-none focus-visible:ring-2 focus-visible:ring-orange-400 focus-visible:ring-offset-1",
                isClickable ? "cursor-pointer" : "cursor-default",
                isActive
                  ? "bg-white text-orange-600 font-extrabold shadow-sm border border-orange-300 ring-2 ring-orange-500/20"
                  : isCompleted
                  ? "bg-emerald-50/80 text-emerald-800 font-bold border border-emerald-200/80 hover:bg-emerald-100/70"
                  : "text-slate-500 font-semibold hover:text-slate-800 hover:bg-slate-100/70",
              ].join(" ")}
            >
              {/* Circle indicator */}
              <span
                className={[
                  "flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[10px] font-black transition-all",
                  isActive
                    ? "bg-orange-600 text-white shadow-xs shadow-orange-500/40"
                    : isCompleted
                    ? "bg-emerald-600 text-white"
                    : "bg-slate-100 border border-slate-300 text-slate-600",
                ].join(" ")}
                aria-hidden="true"
              >
                {isCompleted ? (
                  <Check size={10} strokeWidth={3.5} />
                ) : (
                  s.step
                )}
              </span>

              {/* Title — hidden on mobile, visible on sm+ */}
              <span className="hidden sm:block leading-none whitespace-nowrap">
                {s.title}
              </span>

              {/* On mobile: show title only for active step */}
              {isActive && (
                <span className="sm:hidden leading-none whitespace-nowrap text-orange-600 font-black">
                  {s.title}
                </span>
              )}
            </button>

            {/* Chevron connector between steps (not after last) */}
            {!isLast && (
              <ChevronRight
                size={13}
                className={`shrink-0 ${isCompleted ? "text-emerald-500" : "text-slate-300"}`}
                aria-hidden="true"
              />
            )}
          </React.Fragment>
        );
      })}
    </div>
  );
}

/**
 * StudioStepperRow — The full header row wrapper that wraps StudioStepper
 * with the standard Studio border-b container.
 * Drop-in replacement for the per-studio stepper div.
 */
export function StudioStepperRow({
  steps,
  currentStep,
  onStepClick,
  allowJumpAhead,
}: StudioStepperProps) {
  return (
    <div className="shrink-0 border-b border-slate-200/90 bg-white px-4 sm:px-8 lg:px-12 py-2.5 flex items-center justify-center">
      <div className="flex items-center gap-0.5 bg-slate-50/80 border border-slate-200/90 rounded-2xl px-2 py-1.5 shadow-2xs overflow-x-auto scrollbar-none max-w-full">
        <StudioStepper
          steps={steps}
          currentStep={currentStep}
          onStepClick={onStepClick}
          allowJumpAhead={allowJumpAhead}
        />
      </div>
    </div>
  );
}

/**
 * StudioBottomBar — Shared sticky bottom navigation bar.
 * Handles Back/Next/Generate button rendering based on currentStep + totalSteps.
 *
 * Usage: replace the per-studio ── ROW 3: Sticky Bottom Action Bar ── div.
 */
export interface StudioBottomBarProps {
  steps: readonly StepDefinition[];
  currentStep: number;
  onBack: () => void;
  onNext: () => void;
  /** Replace the Next button on the final step with a render/generate button */
  onGenerate: () => void;
  generateLabel?: string;
  generateDisabled?: boolean;
  isGenerating?: boolean;
  /** Info displayed on the left side of the bar (e.g. credit cost badge) */
  leftContent?: React.ReactNode;
  className?: string;
}

export function StudioBottomBar({
  steps,
  currentStep,
  onBack,
  onNext,
  onGenerate,
  generateLabel = "Generate",
  generateDisabled = false,
  isGenerating = false,
  leftContent,
  className = "",
}: StudioBottomBarProps) {
  const totalSteps = steps.length;
  const scrollContainerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const container = scrollContainerRef.current;
    if (!container) return;
    const activeEl = container.querySelector('[aria-selected="true"]') as HTMLElement | null;
    if (activeEl) {
      activeEl.scrollIntoView({ behavior: "smooth", inline: "center", block: "nearest" });
    }
  }, [currentStep]);
  const firstStepNum = steps[0]?.step ?? 0;
  const lastStepNum = steps[steps.length - 1]?.step ?? Math.max(0, totalSteps - 1);
  const isFirstStep = currentStep <= firstStepNum;
  const isLastStep = currentStep >= lastStepNum;
  const nextStep = steps.find((s) => s.step === currentStep + 1);

  return (
    <div
      className={`shrink-0 border-t border-slate-200/90 bg-white/95 backdrop-blur-xl px-4 sm:px-8 lg:px-12 py-3 pb-[max(12px,env(safe-area-inset-bottom))] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5 shadow-[0_-4px_12px_-4px_rgba(0,0,0,0.06)] ${className}`}
    >
      {/* Left: context info (credit cost, file name, etc.) */}
      <div className="flex items-center gap-2 min-w-0 overflow-hidden">
        {leftContent}
      </div>

      {/* Right: Back + Next/Generate (44px mobile touch targets) */}
      <div className="flex items-center gap-2 w-full sm:w-auto sm:self-auto shrink-0">
        {!isFirstStep && (
          <button
            type="button"
            onClick={onBack}
            className="min-h-[44px] min-w-[44px] sm:min-h-[38px] px-4 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-bold text-slate-700 transition-all cursor-pointer active:scale-95 shadow-xs"
          >
            Back
          </button>
        )}

        {!isLastStep ? (
          <button
            type="button"
            onClick={onNext}
            className="flex-1 sm:flex-initial min-h-[44px] min-w-[44px] sm:min-h-[38px] inline-flex items-center justify-center gap-1.5 px-5 py-2.5 rounded-xl bg-orange-500 hover:bg-orange-600 text-white text-xs font-black transition-all cursor-pointer shadow-sm shadow-orange-500/20 active:scale-95"
          >
            <span>
              {nextStep ? `Next: ${nextStep.title}` : "Next"}
            </span>
            <svg
              width="13"
              height="13"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="m9 18 6-6-6-6" />
            </svg>
          </button>
        ) : (
          <button
            type="button"
            onClick={onGenerate}
            disabled={generateDisabled || isGenerating}
            className="flex-1 sm:flex-initial min-h-[44px] min-w-[44px] sm:min-h-[38px] inline-flex items-center justify-center gap-2 px-6 py-2.5 rounded-xl bg-gradient-to-r from-orange-600 via-amber-600 to-orange-500 hover:from-orange-500 hover:to-amber-500 text-white text-xs font-black transition-all cursor-pointer shadow-md shadow-orange-500/25 active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed disabled:pointer-events-none"
          >
            {isGenerating ? (
              <>
                <svg
                  className="animate-spin"
                  width="14"
                  height="14"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.5"
                  aria-hidden="true"
                >
                  <path d="M21 12a9 9 0 11-6.219-8.56" />
                </svg>
                <span>Generating…</span>
              </>
            ) : (
              <>
                <svg
                  width="14"
                  height="14"
                  viewBox="0 0 24 24"
                  fill="currentColor"
                  aria-hidden="true"
                >
                  <path d="M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5" />
                </svg>
                <span>{generateLabel}</span>
              </>
            )}
          </button>
        )}
      </div>
    </div>
  );
}

export default StudioStepper;

```


### File: `components/dashboard/shared/AssetUsageSelector.tsx` (142 lines)

```tsx
"use client";

import React from "react";
import { Layers, Upload, Sparkles, Ban, CheckCircle2 } from "lucide-react";

export type AssetUsageMode = "platform" | "custom" | "hybrid" | "no-uploads";

export function toBackendAssetMode(mode: AssetUsageMode): "library" | "upload" | "mix" {
  if (mode === "custom") return "upload";
  if (mode === "hybrid") return "mix";
  return "library";
}

export function fromBackendAssetMode(
  mode?: string | null,
  disableCustomUploads?: boolean
): AssetUsageMode {
  if (disableCustomUploads) return "no-uploads";
  if (mode === "upload") return "custom";
  if (mode === "mix") return "hybrid";
  return "platform";
}

export function allowsCustomUploads(mode: AssetUsageMode): boolean {
  return mode === "custom" || mode === "hybrid";
}

const ASSET_USAGE_OPTIONS: Array<{
  id: AssetUsageMode;
  title: string;
  description: string;
  badge: string;
  icon: React.ComponentType<{ size?: number; className?: string }>;
}> = [
  {
    id: "platform",
    title: "Platform Assets Only",
    description: "Use only Itnavideo's built-in assets (images, video clips, etc.).",
    badge: "Built-In",
    icon: Sparkles,
  },
  {
    id: "custom",
    title: "Custom Assets Only",
    description: "Disable Itnavideo assets and use only user-uploaded images and video clips.",
    badge: "Your Media",
    icon: Upload,
  },
  {
    id: "hybrid",
    title: "Hybrid Mode",
    description: "Use both Itnavideo's built-in assets and user-uploaded assets.",
    badge: "Best Mix",
    icon: Layers,
  },
  {
    id: "no-uploads",
    title: "No Custom Uploads",
    description: "Use Itnavideo's assets by default without uploading any custom assets.",
    badge: "Zero Upload",
    icon: Ban,
  },
];

export interface AssetUsageSelectorProps {
  value: AssetUsageMode;
  onChange: (mode: AssetUsageMode) => void;
  title?: string;
  subtitle?: string;
}

export function AssetUsageSelector({
  value,
  onChange,
  title = "Asset Usage Options",
  subtitle = "Choose whether to use Itnavideo's built-in assets, your own uploads, or both.",
}: AssetUsageSelectorProps) {
  return (
    <div className="rounded-2xl border border-slate-200/90 bg-white p-4 sm:p-5 shadow-2xs space-y-3">
      <div>
        <h3 className="text-sm font-black text-slate-900">{title}</h3>
        <p className="text-xs text-slate-500 mt-0.5">{subtitle}</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
        {ASSET_USAGE_OPTIONS.map((opt) => {
          const Icon = opt.icon;
          const isSelected = value === opt.id;
          return (
            <button
              key={opt.id}
              type="button"
              onClick={() => onChange(opt.id)}
              className={`group text-left rounded-xl border p-3 transition-all cursor-pointer flex items-start gap-3 ${
                isSelected
                  ? "border-orange-500 bg-orange-50/70 ring-2 ring-orange-500/20 shadow-xs"
                  : "border-slate-200 bg-slate-50/50 hover:border-orange-300 hover:bg-white"
              }`}
            >
              <div
                className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border transition-colors ${
                  isSelected
                    ? "bg-orange-600 border-orange-600 text-white"
                    : "bg-white border-slate-200 text-slate-600 group-hover:text-orange-600"
                }`}
              >
                <Icon size={15} />
              </div>

              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={`text-xs font-black truncate ${
                      isSelected ? "text-orange-950" : "text-slate-900"
                    }`}
                  >
                    {opt.title}
                  </span>
                  <span
                    className={`shrink-0 inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-bold ${
                      isSelected
                        ? "bg-orange-600 text-white"
                        : "bg-slate-200/70 text-slate-600"
                    }`}
                  >
                    {isSelected && <CheckCircle2 size={10} />}
                    {opt.badge}
                  </span>
                </div>
                <p className="text-[11px] text-slate-600 leading-snug mt-1">
                  {opt.description}
                </p>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}


```


### File: `components/dashboard/WatermarkRemoverToggle.tsx` (104 lines)

```tsx
'use client';

import React from 'react';
import { Sparkles, ShieldCheck, Check } from 'lucide-react';

export interface WatermarkRemoverToggleProps {
  enabled: boolean;
  onChange: (enabled: boolean) => void;
  mediaType?: 'video' | 'image' | 'both';
  className?: string;
  label?: string;
  description?: string;
}

export function WatermarkRemoverToggle({
  enabled,
  onChange,
  mediaType = 'both',
  className = '',
  label = 'Auto-Remove AI Watermark & Logos',
  description,
}: WatermarkRemoverToggleProps) {
  const defaultDesc =
    mediaType === 'video'
      ? 'Automatically crops corner watermarks from Google Veo 3, Sora, Runway & Luma video generators.'
      : mediaType === 'image'
      ? 'Automatically crops corner logos from Google Gemini, Midjourney, DALL-E & Flux images.'
      : 'Auto-crops corner watermarks from Google Veo 3, Sora, Runway, Midjourney & Gemini.';

  return (
    <div
      onClick={() => onChange(!enabled)}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === ' ' || e.key === 'Enter') {
          e.preventDefault();
          onChange(!enabled);
        }
      }}
      className={`group relative flex items-center justify-between gap-4 rounded-2xl border p-4 transition-all duration-200 cursor-pointer select-none ${
        enabled
          ? 'border-orange-500/40 bg-gradient-to-r from-orange-500/[0.08] via-amber-500/[0.04] to-transparent shadow-lg shadow-orange-500/5'
          : 'border-white/[0.08] bg-[#0C101A]/80 hover:border-white/15 hover:bg-[#0E1320]'
      } ${className}`}
    >
      <div className="flex items-start gap-3.5">
        {/* Glow Icon Container */}
        <div
          className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl transition-all duration-300 ${
            enabled
              ? 'bg-gradient-to-tr from-orange-600 to-amber-600 text-white shadow-md shadow-orange-500/30'
              : 'border border-white/10 bg-white/5 text-slate-400 group-hover:text-white'
          }`}
        >
          <Sparkles size={18} className={enabled ? 'animate-pulse' : ''} />
        </div>

        {/* Text Info */}
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-sm font-bold text-white font-sans tracking-tight">
              {label}
            </span>
            <span
              className={`rounded-full px-2 py-0.5 text-[10px] font-black uppercase tracking-wider ${
                enabled
                  ? 'border border-orange-500/30 bg-orange-500/15 text-orange-400'
                  : 'border border-emerald-500/30 bg-emerald-500/10 text-emerald-400'
              }`}
            >
              {mediaType === 'video' ? 'Veo 3 · Sora' : mediaType === 'image' ? 'Gemini · Midjourney' : 'Veo 3 · Gemini · Sora'}
            </span>
          </div>
          <p className="mt-1 text-xs text-slate-400 leading-relaxed max-w-xl">
            {description || defaultDesc}
          </p>
        </div>
      </div>

      {/* Modern Tactile Switch */}
      <div className="shrink-0 flex items-center">
        <div
          className={`relative inline-flex items-center h-7 w-[48px] rounded-full transition-all duration-200 ease-out select-none ${
            enabled
              ? 'bg-gradient-to-r from-orange-500 via-amber-500 to-orange-600 shadow-sm shadow-orange-500/30 ring-2 ring-orange-500/20'
              : 'bg-zinc-800 border border-white/10 shadow-inner'
          }`}
        >
          <span
            className={`inline-flex h-5 w-5 transform items-center justify-center rounded-full bg-white shadow-md shadow-black/25 transition-transform duration-200 ease-out ${
              enabled ? 'translate-x-[23px] text-orange-600' : 'translate-x-1 text-zinc-400'
            }`}
          >
            {enabled ? <Check size={11} strokeWidth={3} /> : <span className="w-1.5 h-1.5 rounded-full bg-zinc-600" />}
          </span>
        </div>
      </div>
    </div>
  );
}
export default WatermarkRemoverToggle;


```


### File: `components/dashboard/FacelessStoryboardTimeline.tsx` (540 lines)

```tsx
"use client";

import React, { useState } from "react";
import {
  Sparkles,
  ArrowLeftRight,
  Layers,
  Image as ImageIcon,
  Video,
  Check,
  X,
  Tag,
  Eye,
  RefreshCw,
  Search,
  Filter,
  Clock,
  Layout,
  ChevronDown,
  ChevronUp,
} from "lucide-react";
import type { SceneBlueprintItem } from "@/services/ai/sceneBlueprintTypes";
import type { TaggedMediaAsset } from "@/services/ai/visionAutoTagger";
import { toAbsoluteS3AssetUrl } from "@/constants/itnavideoStockAssets";
import { evaluateAlphaImageStyle } from "@/video-components/core/alphaImagePrimitives";

function isTransparentCutoutUrl(url?: string): boolean {
  if (!url) return false;
  const lower = url.toLowerCase();
  return lower.includes("/2d/") || lower.includes("/3d/") || lower.includes("cutout") || lower.includes("alpha");
}

// Curated stock assets for quick visual swapping
const QUICK_STOCK_OPTIONS = [
  {
    title: "Modern Tech Office Workspace",
    url: "/assets/reusable/images/realistic/businesswoman_analyzing_cloud_services_workflow_office.png",
    tags: ["tech", "office", "business", "workspace", "computer"],
  },
  {
    title: "Financial Growth & Investment Chart",
    url: "/assets/reusable/images/realistic/businessman_presenting_financial_growth_chart_modern_of.png",
    tags: ["finance", "growth", "chart", "money", "investing"],
  },
  {
    title: "Urban Skyline & Modern City",
    url: "/assets/reusable/images/realistic/Harbor-Freeway-Los-Angeles.jpg",
    tags: ["city", "urban", "skyline", "modern", "travel"],
  },
  {
    title: "Luxury Penthouse & Success",
    url: "/assets/reusable/images/realistic/professional_man_luxury_penthouse_dubai_skyline.png",
    tags: ["luxury", "success", "wealth", "executive", "penthouse"],
  },
  {
    title: "Digital Payment & E-Commerce",
    url: "/assets/reusable/images/realistic/retail_cashier_customer_contactless_payment_shop.png",
    tags: ["payment", "shopping", "digital", "retail", "card"],
  },
  {
    title: "Couple Reviewing Financial Budget",
    url: "/assets/reusable/images/realistic/overhead_desk_budgeting_financial_planning_tools.png",
    tags: ["budget", "planning", "desk", "financial", "documents"],
  },
  {
    title: "Creator Studio & AI Prompting",
    url: "/assets/reusable/images/realistic/young_man_explaining_ai_prompts_youtube_studio.png",
    tags: ["creator", "studio", "youtube", "ai", "explaining"],
  },
  {
    title: "Data Analytics & Curved Monitor",
    url: "/assets/reusable/images/realistic/woman_analyzing_complex_data_on_curved_monitor_in_moder.png",
    tags: ["analytics", "data", "monitor", "screens", "software"],
  },
];

export interface FacelessStoryboardTimelineProps {
  scenes: SceneBlueprintItem[];
  brollUrls: Record<number, string>;
  onBrollUrlsChange: (newUrls: Record<number, string>) => void;
  uploadedAssets?: TaggedMediaAsset[];
  uploadedImageFiles?: File[];
  onSeekAudio?: (timeSec: number) => void;
}

export function FacelessStoryboardTimeline({
  scenes,
  brollUrls,
  onBrollUrlsChange,
  uploadedAssets = [],
  onSeekAudio,
}: FacelessStoryboardTimelineProps) {
  const [activeSwapSceneNumber, setActiveSwapSceneNumber] = useState<number | null>(null);
  const [swapTab, setSwapTab] = useState<"uploads" | "library">("uploads");
  const [filterLayout, setFilterLayout] = useState<string>("all");

  if (!scenes || scenes.length === 0) return null;

  const formatTime = (sec?: number) => {
    if (sec === undefined || isNaN(sec)) return "0:00";
    const m = Math.floor(sec / 60);
    const s = Math.floor(sec % 60);
    return `${m}:${s.toString().padStart(2, "0")}`;
  };

  const isVideo = (url?: string) => {
    if (!url) return false;
    return /\.(mp4|webm|mov|m4v)(\?.*)?$/i.test(url) || url.includes("/video/");
  };

  const getCleanFileName = (url?: string) => {
    if (!url) return "";
    try {
      const p = url.split("?")[0];
      return decodeURIComponent(p.split("/").pop() || "");
    } catch {
      return url;
    }
  };

  const isUserUpload = (url?: string) => {
    if (!url) return false;
    return url.includes("/facelessVideo/") || uploadedAssets.some((u) => u.url === url);
  };

  const handleAssignAssetToScene = (sceneNum: number, assetUrl: string) => {
    onBrollUrlsChange({
      ...brollUrls,
      [sceneNum]: assetUrl,
    });
    setActiveSwapSceneNumber(null);
  };

  const handleClearAssetFromScene = (sceneNum: number) => {
    const updated = { ...brollUrls };
    delete updated[sceneNum];
    onBrollUrlsChange(updated);
    setActiveSwapSceneNumber(null);
  };

  const filteredScenes = scenes.filter((s) => {
    if (filterLayout === "all") return true;
    return s.layoutType === filterLayout;
  });

  return (
    <div className="rounded-2xl border border-white/[0.08] bg-[#141519] p-5 sm:p-6 shadow-xl space-y-6">
      {/* ── Storyboard Header ── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-white/[0.07] pb-4">
        <div>
          <div className="flex items-center gap-2.5">
            <span className="flex h-2.5 w-2.5 rounded-full bg-emerald-400 animate-pulse" />
            <h3 className="text-base sm:text-lg font-bold tracking-tight text-white flex items-center gap-2">
              <span>Visual Timeline Storyboard</span>
            </h3>
            <span className="rounded-full bg-white/[0.06] border border-white/[0.1] px-2.5 py-0.5 text-xs font-semibold text-zinc-300">
              {scenes.length} Scenes
            </span>
          </div>
          <p className="text-xs text-zinc-400 mt-1 max-w-2xl">
            Inspect, swap, or upload custom visuals for every scene.
          </p>
        </div>

        <div className="flex items-center gap-2 self-start sm:self-auto">
          {uploadedAssets.length > 0 && (
            <div className="flex items-center gap-1.5 rounded-xl bg-white/[0.05] border border-white/[0.08] px-3 py-1.5 text-xs text-zinc-300">
              <Sparkles size={13} className="text-[#3B82F6]" />
              <span className="font-semibold text-white">{uploadedAssets.length}</span>
              <span>Uploaded Media</span>
            </div>
          )}
        </div>
      </div>

      {/* ── Visual Scrubber Bar (Horizontal Timeline Flow) ── */}
      <div className="rounded-xl border border-white/[0.06] bg-[#101114] p-3 space-y-2">
        <div className="flex items-center justify-between text-[11px] font-semibold text-zinc-400 px-1">
          <span className="flex items-center gap-1.5 text-zinc-300">
            <Clock size={12} className="text-[#3B82F6]" />
            <span>Interactive Timeline Sequence (Click to jump audio)</span>
          </span>
          <span className="font-mono text-zinc-500">
            {formatTime(scenes[0]?.narrationSegment?.startSeconds)} → {formatTime(scenes[scenes.length - 1]?.narrationSegment?.endSeconds)}
          </span>
        </div>

        <div className="flex items-stretch gap-2 overflow-x-auto pb-1.5 scrollbar-thin scrollbar-thumb-zinc-700">
          {scenes.map((scene, idx) => {
            const assignedUrl = brollUrls[scene.sceneNumber];
            const hasAsset = Boolean(assignedUrl);
            const isUser = isUserUpload(assignedUrl);
            const isSelected = activeSwapSceneNumber === scene.sceneNumber;

            return (
              <button
                key={scene.sceneNumber || idx}
                type="button"
                onClick={() => {
                  if (scene.narrationSegment?.startSeconds !== undefined) {
                    onSeekAudio?.(scene.narrationSegment.startSeconds);
                  }
                }}
                className={`flex-shrink-0 w-32 rounded-xl border p-2 text-left transition flex flex-col justify-between group cursor-pointer ${
                  isSelected
                    ? "border-orange-500/80 bg-[#1E2028] ring-1 ring-orange-500/40"
                    : "border-white/[0.08] bg-[#16171D] hover:border-white/25 hover:bg-[#1B1D24]"
                }`}
              >
                <div className="flex items-center justify-between text-[10px] mb-1.5">
                  <span className="font-bold text-white group-hover:text-[#3B82F6] transition">
                    Scene #{scene.sceneNumber}
                  </span>
                  <span className="font-mono text-zinc-400 text-[9.5px]">
                    {formatTime(scene.narrationSegment?.startSeconds)}
                  </span>
                </div>

                <div className="w-full h-12 rounded-lg bg-black/60 relative overflow-hidden flex items-center justify-center mb-1.5 border border-white/[0.06]">
                  {hasAsset ? (
                    isVideo(assignedUrl) ? (
                      <div className="flex items-center gap-1 text-[9px] font-bold text-[#3B82F6]">
                        <Video size={13} />
                        <span>Video Clip</span>
                      </div>
                    ) : (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={toAbsoluteS3AssetUrl(assignedUrl)}
                        alt={scene.heading || "Visual"}
                        className={
                          isTransparentCutoutUrl(assignedUrl)
                            ? "w-full h-full object-contain group-hover:scale-105 transition duration-200"
                            : "w-full h-full object-cover group-hover:scale-105 transition duration-200"
                        }
                        style={
                          isTransparentCutoutUrl(assignedUrl)
                            ? evaluateAlphaImageStyle({
                                aspectRatio: "16:9",
                                timeSeconds: 0.4,
                                motion: "idle",
                                scale: 1,
                              }).style
                            : undefined
                        }
                      />
                    )
                  ) : (
                    <div className="flex items-center gap-1 text-[9px] font-semibold text-zinc-400">
                      <Layout size={11} className="text-zinc-500" />
                      <span>SVG / Notes</span>
                    </div>
                  )}

                  {isUser && (
                    <span className="absolute top-1 right-1 h-2 w-2 rounded-full bg-emerald-400 ring-2 ring-black" />
                  )}
                </div>

                <span className="text-[10px] font-medium text-zinc-300 truncate block">
                  {scene.heading || scene.layoutType}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* ── Spacious 2-Column Responsive Scene Cards Grid ── */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
        {filteredScenes.map((scene) => {
          const assignedUrl = brollUrls[scene.sceneNumber];
          const hasAsset = Boolean(assignedUrl);
          const isUser = isUserUpload(assignedUrl);
          const isVid = isVideo(assignedUrl);
          const isModalOpen = activeSwapSceneNumber === scene.sceneNumber;
          const matchedUploadedMeta = uploadedAssets.find((u) => u.url === assignedUrl);

          return (
            <div
              key={scene.sceneNumber}
              className={`rounded-2xl border transition flex flex-col justify-between ${
                isModalOpen
                  ? "border-orange-500/60 bg-[#1A1C24] ring-1 ring-orange-500/30 shadow-lg"
                  : "border-white/[0.07] bg-[#16171C] hover:border-white/15 hover:bg-[#191B22]"
              }`}
            >
              <div className="p-4 sm:p-5 space-y-3.5">
                {/* 1. Header Row: Scene Number, Time Range, Layout Badge */}
                <div className="flex flex-wrap sm:flex-nowrap items-center justify-between gap-2 border-b border-white/[0.06] pb-2.5">
                  <div className="flex items-center gap-2.5">
                    <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-blue-500/10 text-[#3B82F6] text-xs font-black border border-orange-500/25">
                      {scene.sceneNumber < 10 ? `0${scene.sceneNumber}` : scene.sceneNumber}
                    </span>
                    <div>
                      <span className="text-xs font-bold text-white tracking-wide block">
                        {scene.heading || `Scene Beat #${scene.sceneNumber}`}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <span className="inline-flex items-center gap-1 font-mono text-[11px] font-semibold text-zinc-300 bg-white/[0.05] border border-white/[0.08] px-2.5 py-0.5 rounded-md">
                      <Clock size={10} className="text-zinc-400" />
                      <span>{formatTime(scene.narrationSegment?.startSeconds)} - {formatTime(scene.narrationSegment?.endSeconds)}</span>
                    </span>
                    <span className="text-[10px] font-bold uppercase tracking-wider bg-white/[0.06] border border-white/[0.08] text-zinc-400 px-2 py-0.5 rounded-md">
                      {scene.layoutType.replace(/_/g, " ")}
                    </span>
                  </div>
                </div>

                {/* 2. Narration Script Beat */}
                <div className="rounded-xl bg-black/30 border border-white/[0.04] p-3">
                  <p className="text-xs sm:text-[13px] text-slate-200 leading-relaxed font-sans">
                    &ldquo;{scene.narrationSegment?.text}&rdquo;
                  </p>

                  {scene.highlightedWords && scene.highlightedWords.length > 0 && (
                    <div className="flex flex-wrap items-center gap-1.5 mt-2.5 pt-2 border-t border-white/[0.05]">
                      <span className="text-[10px] text-zinc-400 font-semibold uppercase tracking-wider">
                        Emphasis:
                      </span>
                      {scene.highlightedWords.map((kw, kIdx) => (
                        <span
                          key={kIdx}
                          className="rounded-md bg-amber-400/15 border border-amber-400/30 px-2 py-0.5 text-[10px] font-semibold text-amber-300"
                        >
                          {kw}
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                {/* 3. Visual Asset Bar & Action Controls */}
                <div className="flex flex-wrap sm:flex-nowrap items-center justify-between gap-3 pt-1">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-16 h-11 rounded-lg bg-black/60 border border-white/[0.08] relative overflow-hidden flex items-center justify-center shrink-0">
                      {hasAsset ? (
                        isVid ? (
                          <div className="flex flex-col items-center text-[#3B82F6]">
                            <Video size={15} />
                            <span className="text-[7.5px] font-bold uppercase">Video</span>
                          </div>
                        ) : (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={toAbsoluteS3AssetUrl(assignedUrl)}
                            alt="Scene Visual"
                            className="w-full h-full object-cover"
                          />
                        )
                      ) : (
                        <div className="text-center text-zinc-400 p-1">
                          <Layout size={13} className="mx-auto text-zinc-500 mb-0.5" />
                          <span className="text-[7.5px] font-semibold block leading-tight">SVG Diagram</span>
                        </div>
                      )}

                      {isUser && (
                        <span className="absolute top-0.5 left-0.5 bg-emerald-500 text-white text-[7px] font-black uppercase px-1 rounded shadow">
                          Upload
                        </span>
                      )}
                    </div>

                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-white truncate max-w-[180px] sm:max-w-xs">
                        {matchedUploadedMeta?.title || getCleanFileName(assignedUrl) || (hasAsset ? "Stock Asset" : "Dynamic SVG & Canvas")}
                      </p>
                      <p className="text-[10.5px] text-zinc-400 mt-0.5 truncate">
                        {isUser ? "Custom Upload Media" : hasAsset ? "Verified Stock Asset" : "Editorial Whiteboard Canvas"}
                      </p>
                    </div>
                  </div>

                  {/* Swap / Change Button */}
                  <button
                    type="button"
                    onClick={() => setActiveSwapSceneNumber(isModalOpen ? null : scene.sceneNumber)}
                    className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition cursor-pointer shrink-0 ${
                      isModalOpen
                        ? "border-orange-500 bg-orange-500 text-white shadow-md shadow-[#0066FF]/25/20"
                        : "border-white/[0.1] bg-white/[0.05] text-zinc-300 hover:text-white hover:bg-white/[0.1] hover:border-white/20"
                    }`}
                  >
                    <ArrowLeftRight size={12} />
                    <span>{isModalOpen ? "Close Drawer" : "Swap Visual"}</span>
                  </button>
                </div>
              </div>

              {/* ── INLINE ASSET SWAP DRAWER ── */}
              {isModalOpen && (
                <div className="border-t border-white/[0.08] bg-[#111216] p-4 rounded-b-2xl space-y-3.5">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold text-white">Choose Asset for Scene #{scene.sceneNumber}:</span>
                      {hasAsset && (
                        <button
                          type="button"
                          onClick={() => handleClearAssetFromScene(scene.sceneNumber)}
                          className="text-[11px] font-semibold text-red-400 hover:text-red-300 transition underline cursor-pointer ml-1"
                        >
                          Clear Visual (Use Clean SVG)
                        </button>
                      )}
                    </div>

                    {/* Tab Selector */}
                    <div className="inline-flex rounded-lg bg-black/40 border border-white/[0.08] p-0.5">
                      <button
                        type="button"
                        onClick={() => setSwapTab("uploads")}
                        className={`rounded-md px-2.5 py-1 text-xs font-semibold transition cursor-pointer ${
                          swapTab === "uploads"
                            ? "bg-orange-500 text-white"
                            : "text-zinc-400 hover:text-white"
                        }`}
                      >
                        Your Uploads ({uploadedAssets.length})
                      </button>
                      <button
                        type="button"
                        onClick={() => setSwapTab("library")}
                        className={`rounded-md px-2.5 py-1 text-xs font-semibold transition cursor-pointer ${
                          swapTab === "library"
                            ? "bg-orange-500 text-white"
                            : "text-zinc-400 hover:text-white"
                        }`}
                      >
                        Stock Library ({QUICK_STOCK_OPTIONS.length})
                      </button>
                    </div>
                  </div>

                  {/* TAB 1: User Uploaded Assets */}
                  {swapTab === "uploads" && (
                    <div>
                      {uploadedAssets.length === 0 ? (
                        <div className="rounded-xl border border-white/[0.06] bg-[#16171D] p-4 text-center text-xs text-zinc-400">
                          <p>No custom photos or video clips uploaded yet.</p>
                          <p className="text-[11px] text-zinc-500 mt-1">
                            You can upload custom visual assets to assign them to specific narrative scenes.
                          </p>
                        </div>
                      ) : (
                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 max-h-48 overflow-y-auto pr-1">
                          {uploadedAssets.map((asset, aIdx) => {
                            const isSelected = assignedUrl === asset.url;
                            const isVidThumb = asset.mediaType === "video" || isVideo(asset.url);
                            return (
                              <button
                                key={`${asset.url}_${aIdx}`}
                                type="button"
                                onClick={() => handleAssignAssetToScene(scene.sceneNumber, asset.url)}
                                className={`rounded-xl border p-2 text-left transition flex flex-col justify-between group cursor-pointer relative ${
                                  isSelected
                                    ? "border-emerald-500 bg-emerald-500/10 ring-1 ring-emerald-500"
                                    : "border-white/[0.08] bg-[#181A20] hover:border-orange-500/50 hover:bg-[#1E2028]"
                                }`}
                              >
                                <div className="w-full h-14 rounded-lg bg-black/50 overflow-hidden relative flex items-center justify-center mb-1">
                                  {isVidThumb ? (
                                    <Video size={18} className="text-[#3B82F6]" />
                                  ) : (
                                    // eslint-disable-next-line @next/next/no-img-element
                                    <img
                                      src={asset.url}
                                      alt={asset.title}
                                      className="w-full h-full object-cover"
                                    />
                                  )}
                                  {isSelected && (
                                    <span className="absolute top-1 right-1 p-0.5 rounded-full bg-emerald-500 text-white">
                                      <Check size={9} />
                                    </span>
                                  )}
                                </div>
                                <p className="text-[10px] font-bold text-white truncate w-full">
                                  {asset.title || asset.fileName}
                                </p>
                              </button>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  )}

                  {/* TAB 2: Stock Library */}
                  {swapTab === "library" && (
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 max-h-48 overflow-y-auto pr-1">
                      {QUICK_STOCK_OPTIONS.map((stock, sIdx) => {
                        const isSelected = assignedUrl === stock.url;
                        return (
                          <button
                            key={sIdx}
                            type="button"
                            onClick={() => handleAssignAssetToScene(scene.sceneNumber, stock.url)}
                            className={`rounded-xl border p-2 text-left transition flex flex-col justify-between cursor-pointer relative ${
                              isSelected
                                ? "border-emerald-500 bg-emerald-500/10 ring-1 ring-emerald-500"
                                : "border-white/[0.08] bg-[#181A20] hover:border-orange-500/50 hover:bg-[#1E2028]"
                            }`}
                          >
                            <div className="w-full h-14 rounded-lg bg-black/50 overflow-hidden relative mb-1">
                              {/* eslint-disable-next-line @next/next/no-img-element */}
                              <img
                                src={toAbsoluteS3AssetUrl(stock.url)}
                                alt={stock.title}
                                className="w-full h-full object-cover"
                              />
                              {isSelected && (
                                <span className="absolute top-1 right-1 p-0.5 rounded-full bg-emerald-500 text-white">
                                  <Check size={9} />
                                </span>
                              )}
                            </div>
                            <p className="text-[10px] font-bold text-white truncate w-full">
                              {stock.title}
                            </p>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

export default FacelessStoryboardTimeline;

```


### File: `components/editor/VideoEditor.tsx` (580 lines)

```tsx
'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Undo2,
  Redo2,
  Save,
  Download,
  Loader2,
  CheckCircle2,
  Film,
  ArrowLeft,
} from 'lucide-react';
import type { FacelessLongVideoProps } from '@/VideoTypes/FACELESS_LONG_VIDEO/VideoBuilder';
import type { EditorLayer, EditorTrackKind, FacelessEditorProject } from '@/lib/editor/facelessProjectTypes';
import {
  createTrackForKind,
  facelessPropsToProject,
  projectToFacelessProps,
  resolveNonOverlappingTrack,
} from '@/lib/editor/facelessProjectCompiler';
import { supabase } from '@/lib/supabase/client';
import { VideoMonitor } from './VideoMonitor';
import { VideoTimeline } from './VideoTimeline';
import { VideoAssetsPanel } from './VideoAssetsPanel';
import { VideoInspectorPanel } from './VideoInspectorPanel';

interface VideoEditorProps {
  initialProps: FacelessLongVideoProps & { topicTitle?: string };
  userId: string;
  isRendering?: boolean;
  onSyncCompiledProps?: (compiled: FacelessLongVideoProps & { topicTitle: string }) => void;
  onExportVideo: (compiled: FacelessLongVideoProps & { topicTitle: string }) => void;
  onBackToSetup?: () => void;
}

export const VideoEditor: React.FC<VideoEditorProps> = ({
  initialProps,
  userId,
  isRendering = false,
  onSyncCompiledProps,
  onExportVideo,
  onBackToSetup,
}) => {
  const [project, setProject] = useState<FacelessEditorProject>(() =>
    facelessPropsToProject(initialProps)
  );
  const [past, setPast] = useState<FacelessEditorProject[]>([]);
  const [future, setFuture] = useState<FacelessEditorProject[]>([]);
  const [currentFrame, setCurrentFrame] = useState<number>(0);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [selectedLayerIds, setSelectedLayerIds] = useState<string[]>([]);
  const [saveState, setSaveState] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle');
  const saveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Re-hydrate if initialProps gets a fresh AI plan from zero scenes -> planned scenes
  const prevSceneCountRef = useRef<number>((initialProps.sceneBlueprint || []).length);
  useEffect(() => {
    const nextCount = (initialProps.sceneBlueprint || []).length;
    if (prevSceneCountRef.current === 0 && nextCount > 0) {
      const fresh = facelessPropsToProject(initialProps);
      setProject(fresh);
      setPast([]);
      setFuture([]);
    }
    prevSceneCountRef.current = nextCount;
  }, [initialProps]);

  // Restore saved editor draft on mount if available and matching scenes
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const { data } = await supabase.auth.getSession();
        const token = data?.session?.access_token;
        if (!token) return;
        const res = await fetch('/api/projects/draft?studio=faceless-video-editor', {
          headers: { Authorization: `Bearer ${token}` },
        });
        const json = await res.json().catch(() => ({}));
        const saved = json?.draft?.state?.editorProject as FacelessEditorProject | undefined;
        if (!cancelled && saved && saved.version === 1 && Array.isArray(saved.layers) && saved.layers.length > 0) {
          if ((initialProps.sceneBlueprint || []).length === 0) {
            setProject(saved);
          }
        }
      } catch {
        // Non-fatal
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [initialProps.sceneBlueprint]);

  const commitProject = useCallback(
    (updater: (prev: FacelessEditorProject) => FacelessEditorProject) => {
      setProject((prev) => {
        const next = { ...updater(prev), updatedAt: new Date().toISOString() };
        setPast((p) => [...p.slice(-39), prev]);
        setFuture([]);
        return next;
      });
    },
    []
  );

  const handleUndo = useCallback(() => {
    setPast((p) => {
      if (p.length === 0) return p;
      const previous = p[p.length - 1];
      setFuture((f) => [project, ...f]);
      setProject(previous);
      return p.slice(0, -1);
    });
  }, [project]);

  const handleRedo = useCallback(() => {
    setFuture((f) => {
      if (f.length === 0) return f;
      const next = f[0];
      setPast((p) => [...p, project]);
      setProject(next);
      return f.slice(1);
    });
  }, [project]);

  const saveDraft = useCallback(async (proj: FacelessEditorProject) => {
    setSaveState('saving');
    try {
      const { data } = await supabase.auth.getSession();
      const token = data?.session?.access_token;
      if (!token) {
        setSaveState('idle');
        return;
      }
      const res = await fetch('/api/projects/draft', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          studioKey: 'faceless-video-editor',
          step: 7,
          title: proj.title,
          state: { editorProject: proj },
        }),
      });
      setSaveState(res.ok ? 'saved' : 'error');
    } catch {
      setSaveState('error');
    }
  }, []);

  // Auto-save & sync compiled props back to parent studio
  useEffect(() => {
    const compiled = projectToFacelessProps(project);
    onSyncCompiledProps?.(compiled);

    if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
    saveTimerRef.current = setTimeout(() => {
      void saveDraft(project);
    }, 1500);
    return () => {
      if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
    };
  }, [project, onSyncCompiledProps, saveDraft]);

  const selectedLayer = useMemo(
    () => project.layers.find((l) => selectedLayerIds.includes(l.id)),
    [project.layers, selectedLayerIds]
  );

  const handleUpdateLayer = useCallback(
    (layerId: string, updater: (prev: EditorLayer) => EditorLayer) => {
      commitProject((prev) => ({
        ...prev,
        layers: prev.layers.map((l) => (l.id === layerId ? updater(l) : l)),
      }));
    },
    [commitProject]
  );

  const handleDeleteSelected = useCallback(() => {
    if (selectedLayerIds.length === 0) return;
    commitProject((prev) => ({
      ...prev,
      layers: prev.layers.filter(
        (l) => !selectedLayerIds.includes(l.id) || !l.capabilities.canDelete
      ),
    }));
    setSelectedLayerIds([]);
  }, [selectedLayerIds, commitProject]);

  const handleDuplicateSelected = useCallback(() => {
    if (!selectedLayer || !selectedLayer.capabilities.canDuplicate) return;
    const copyId = `${selectedLayer.id}-copy-${Date.now().toString(36)}`;
    const dur = selectedLayer.endSec - selectedLayer.startSec;
    const newStart = Math.min(project.durationSeconds - 0.5, selectedLayer.endSec);
    const newEnd = Math.min(300, newStart + dur);
    commitProject((prev) => {
      const resolved = resolveNonOverlappingTrack(
        prev.tracks,
        prev.layers,
        selectedLayer.kind,
        newStart,
        newEnd,
        selectedLayer.trackId
      );
      const cloned: EditorLayer = {
        ...selectedLayer,
        id: copyId,
        trackId: resolved.trackId,
        name: `${selectedLayer.name} (Copy)`,
        startSec: newStart,
        endSec: newEnd,
        sceneNumber: undefined,
      };
      return {
        ...prev,
        tracks: resolved.tracks,
        layers: [...prev.layers, cloned],
      };
    });
    setSelectedLayerIds([copyId]);
  }, [selectedLayer, project.durationSeconds, commitProject]);

  const handleAddTrack = useCallback(
    (kind: EditorTrackKind) => {
      commitProject((prev) => {
        const res = createTrackForKind(prev.tracks, kind);
        return { ...prev, tracks: res.tracks };
      });
    },
    [commitProject]
  );

  const handleSplitSelectedAtPlayhead = useCallback(() => {
    if (!selectedLayer || !selectedLayer.capabilities.canTrim) return;
    const splitSec = Number((currentFrame / (project.fps || 30)).toFixed(2));
    if (splitSec <= selectedLayer.startSec + 0.2 || splitSec >= selectedLayer.endSec - 0.2) {
      return;
    }
    const rightId = `${selectedLayer.id}-part2-${Date.now().toString(36)}`;
    commitProject((prev) => {
      const leftLayer: EditorLayer = {
        ...selectedLayer,
        endSec: splitSec,
      };
      const rightLayer: EditorLayer = {
        ...selectedLayer,
        id: rightId,
        name: `${selectedLayer.name} (Part 2)`,
        startSec: splitSec,
        sceneNumber: undefined,
      };
      return {
        ...prev,
        layers: prev.layers.flatMap((l) => (l.id === selectedLayer.id ? [leftLayer, rightLayer] : [l])),
      };
    });
    setSelectedLayerIds([rightId]);
  }, [selectedLayer, currentFrame, project.fps, commitProject]);

  const handleAddTextOverlay = useCallback(
    (presetTitle = 'New Title') => {
      const startSec = Number((currentFrame / (project.fps || 30)).toFixed(2));
      const endSec = Math.min(project.durationSeconds, startSec + 4);
      const newId = `layer-text-${Date.now().toString(36)}`;
      commitProject((prev) => {
        const resolved = resolveNonOverlappingTrack(prev.tracks, prev.layers, 'text', startSec, endSec, 'track-text');
        const newLayer: EditorLayer = {
          id: newId,
          trackId: resolved.trackId,
          kind: 'text',
          name: `Text: ${presetTitle}`,
          startSec,
          endSec,
          visible: true,
          locked: false,
          opacity: 1,
          zIndex: 45 + prev.layers.filter((l) => l.kind === 'text').length,
          transform: { x: 0, y: -25, scale: 1, rotation: 0 },
          text: {
            content: presetTitle,
            fontFamily: prev.globalStyle.headingFont || 'Plus Jakarta Sans',
            fontSize: 56,
            fontWeight: 800,
            color: '#FFFFFF',
            backgroundColor: 'rgba(15, 23, 42, 0.72)',
            textAlign: 'center',
            lineHeight: 1.2,
            letterSpacing: 0,
            inAnimation: 'spring-pop',
            outAnimation: 'fade-out',
          },
          capabilities: {
            canEditText: true,
            canReplaceMedia: false,
            canTransform: true,
            canMove: true,
            canTrim: true,
            canDuplicate: true,
            canDelete: true,
          },
        };
        return {
          ...prev,
          tracks: resolved.tracks,
          layers: [...prev.layers, newLayer],
        };
      });
      setSelectedLayerIds([newId]);
    },
    [currentFrame, project.fps, project.durationSeconds, commitProject]
  );

  // Keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName?.toLowerCase();
      const isEditingInput = tag === 'input' || tag === 'textarea' || tag === 'select';
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        if (e.shiftKey) handleRedo();
        else handleUndo();
        return;
      }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'y') {
        e.preventDefault();
        handleRedo();
        return;
      }
      if (isEditingInput) return;

      if (e.code === 'Space') {
        e.preventDefault();
        setIsPlaying((p) => !p);
      } else if (e.code === 'ArrowLeft') {
        e.preventDefault();
        setCurrentFrame((f) => Math.max(0, f - 1));
      } else if (e.code === 'ArrowRight') {
        e.preventDefault();
        setCurrentFrame((f) => Math.min(Math.round(project.durationSeconds * project.fps) - 1, f + 1));
      } else if (e.code === 'Delete' || e.code === 'Backspace') {
        handleDeleteSelected();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleUndo, handleRedo, handleDeleteSelected, project.durationSeconds, project.fps]);

  return (
    <div className="flex flex-col h-[860px] w-full bg-[#090B10] text-zinc-100 rounded-2xl border border-zinc-800 overflow-hidden shadow-2xl">
      {/* Top Studio Header Bar */}
      <div className="flex items-center justify-between px-4 py-2.5 border-b border-zinc-800 bg-[#11141C]">
        <div className="flex items-center gap-3">
          {onBackToSetup ? (
            <button
              type="button"
              onClick={onBackToSetup}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-xs font-medium text-zinc-200 cursor-pointer"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Setup
            </button>
          ) : null}
          <div className="flex items-center gap-2">
            <div className="h-7 w-7 rounded-lg bg-orange-600/20 border border-orange-500/40 flex items-center justify-center text-orange-400">
              <Film className="h-4 w-4" />
            </div>
            <input
              type="text"
              value={project.title}
              onChange={(e) => commitProject((prev) => ({ ...prev, title: e.target.value }))}
              className="bg-transparent border border-transparent hover:border-zinc-700 focus:border-orange-500 rounded px-2 py-0.5 text-sm font-semibold text-white outline-none w-56"
            />
            <span className="px-2 py-0.5 rounded bg-amber-500/15 border border-amber-500/30 text-[10px] font-semibold text-amber-300">
              16:9 Faceless Editor
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={past.length === 0}
            onClick={handleUndo}
            title="Undo (Ctrl+Z)"
            className="p-1.5 rounded-lg hover:bg-zinc-800 text-zinc-300 disabled:opacity-30 cursor-pointer"
          >
            <Undo2 className="h-4 w-4" />
          </button>
          <button
            type="button"
            disabled={future.length === 0}
            onClick={handleRedo}
            title="Redo (Ctrl+Y)"
            className="p-1.5 rounded-lg hover:bg-zinc-800 text-zinc-300 disabled:opacity-30 cursor-pointer"
          >
            <Redo2 className="h-4 w-4" />
          </button>

          <button
            type="button"
            onClick={() => void saveDraft(project)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-xs font-medium text-zinc-200 cursor-pointer"
          >
            {saveState === 'saving' ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin text-sky-400" />
            ) : saveState === 'saved' ? (
              <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
            ) : (
              <Save className="h-3.5 w-3.5" />
            )}
            <span>{saveState === 'saving' ? 'Saving...' : saveState === 'saved' ? 'Saved' : 'Save Draft'}</span>
          </button>

          <button
            type="button"
            disabled={isRendering}
            onClick={() => onExportVideo(projectToFacelessProps(project))}
            className="inline-flex items-center gap-2 px-4 py-1.5 rounded-lg bg-orange-600 hover:bg-orange-500 text-white text-xs font-semibold shadow-lg cursor-pointer disabled:opacity-60"
          >
            {isRendering ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Download className="h-3.5 w-3.5" />}
            <span>{isRendering ? 'Rendering 1080p...' : 'Render & Export 16:9'}</span>
          </button>
        </div>
      </div>

      {/* Upper 3-Pane Workspace */}
      <div className="flex-1 flex gap-2 p-2 min-h-0">
        <div className="w-72 shrink-0 min-h-0">
          <VideoAssetsPanel
            project={project}
            selectedLayer={selectedLayer}
            userId={userId}
            onSelectAndSeek={(layerId, startSec) => {
              setSelectedLayerIds([layerId]);
              setIsPlaying(false);
              setCurrentFrame(Math.round(startSec * (project.fps || 30)));
            }}
            onAssignMediaUrl={(url, mediaType, targetLayerId) => {
              if (targetLayerId) {
                handleUpdateLayer(targetLayerId, (prev) => ({
                  ...prev,
                  media: {
                    src: url,
                    mediaType,
                    objectFit: prev.media?.objectFit || 'cover',
                    crop: prev.media?.crop || { zoom: 1, panX: 0, panY: 0 },
                  },
                }));
              } else {
                const startSec = Number((currentFrame / (project.fps || 30)).toFixed(2));
                const endSec = Math.min(project.durationSeconds, startSec + 5);
                const newMediaId = `layer-media-${Date.now().toString(36)}`;
                commitProject((prev) => {
                  const resolved = resolveNonOverlappingTrack(prev.tracks, prev.layers, 'media', startSec, endSec, 'track-media');
                  const newMedia: EditorLayer = {
                    id: newMediaId,
                    trackId: resolved.trackId,
                    kind: 'media',
                    name: mediaType === 'video' ? 'Video Overlay' : 'Image Overlay',
                    startSec,
                    endSec,
                    visible: true,
                    locked: false,
                    opacity: 1,
                    zIndex: 38 + prev.layers.filter((l) => l.kind === 'media').length,
                    transform: { x: 0, y: 0, scale: 0.75, rotation: 0 },
                    media: {
                      src: url,
                      mediaType,
                      objectFit: 'cover',
                      crop: { zoom: 1, panX: 0, panY: 0 },
                    },
                    capabilities: {
                      canEditText: false,
                      canReplaceMedia: true,
                      canTransform: true,
                      canMove: true,
                      canTrim: true,
                      canDuplicate: true,
                      canDelete: true,
                    },
                  };
                  return {
                    ...prev,
                    tracks: resolved.tracks,
                    layers: [...prev.layers, newMedia],
                  };
                });
                setSelectedLayerIds([newMediaId]);
              }
            }}
            onAddTextOverlay={handleAddTextOverlay}
            onUpdateCaptionsConfig={(patch) =>
              commitProject((prev) => ({ ...prev, captions: { ...prev.captions, ...patch } }))
            }
          />
        </div>

        <div className="flex-1 min-w-0 min-h-0">
          <VideoMonitor
            project={project}
            currentFrame={currentFrame}
            isPlaying={isPlaying}
            selectedLayerIds={selectedLayerIds}
            onFrameChange={setCurrentFrame}
            onTogglePlay={() => setIsPlaying((p) => !p)}
            onSelectLayer={(id) => setSelectedLayerIds([id])}
            onUpdateLayerTransform={(layerId, patch) =>
              handleUpdateLayer(layerId, (prev) => ({
                ...prev,
                transform: { ...prev.transform, ...patch },
              }))
            }
          />
        </div>

        <div className="w-80 shrink-0 min-h-0">
          <VideoInspectorPanel
            project={project}
            selectedLayer={selectedLayer}
            userId={userId}
            onUpdateLayer={handleUpdateLayer}
            onUpdateGlobalStyle={(patch) =>
              commitProject((prev) => ({ ...prev, globalStyle: { ...prev.globalStyle, ...patch } }))
            }
            onUpdateBackground={(patch) =>
              commitProject((prev) => ({ ...prev, background: { ...prev.background, ...patch } }))
            }
          />
        </div>
      </div>

      {/* Bottom Multitrack Timeline */}
      <div className="h-72 px-2 pb-2 shrink-0">
        <VideoTimeline
          project={project}
          currentFrame={currentFrame}
          selectedLayerIds={selectedLayerIds}
          onFrameChange={(f) => {
            setIsPlaying(false);
            setCurrentFrame(f);
          }}
          onSelectLayers={setSelectedLayerIds}
          onToggleTrackProp={(trackId, prop) =>
            commitProject((prev) => ({
              ...prev,
              tracks: prev.tracks.map((t) =>
                t.id === trackId
                  ? { ...t, [prop]: prop === 'visible' ? t.visible === false : !t[prop] }
                  : t
              ),
            }))
          }
          onMoveOrTrimLayer={(layerId, startSec, endSec) =>
            handleUpdateLayer(layerId, (prev) => ({ ...prev, startSec, endSec }))
          }
          onAddTextLayer={() => handleAddTextOverlay('New Title')}
          onAddTrack={handleAddTrack}
          onSplitSelected={handleSplitSelectedAtPlayhead}
          onDuplicateSelected={handleDuplicateSelected}
          onDeleteSelected={handleDeleteSelected}
          onToggleLayerVisibility={(layerId) =>
            handleUpdateLayer(layerId, (prev) => ({ ...prev, visible: !prev.visible }))
          }
          onToggleLayerLock={(layerId) =>
            handleUpdateLayer(layerId, (prev) => ({ ...prev, locked: !prev.locked }))
          }
        />
      </div>
    </div>
  );
};


```


### File: `components/render/InteractiveRenderEngine.tsx` (1344 lines)

```tsx
'use client';
import { toast } from "sonner";

import React, { useState, useEffect } from 'react';
import PhoneQrDownloadModal from '@/components/dashboard/PhoneQRScanVideo';
import {
  AlertCircle,
  RotateCcw,
  Download,
  Copy,
  Check,
  Sparkles,
  Film,
  Clock,
  Volume2,
  VolumeX,
  Mic,
  ChevronDown,
  ChevronUp,
  X,
  Layers,
  Zap,
  ArrowLeft,
  ArrowRight,
  Smartphone,
  MessageSquareHeart,
} from 'lucide-react';
import { useAuth } from '@/components/auth/AuthContext';
import { trackEvent } from '@/components/analytics/PostHogProvider';
import { PLATFORM_MODE_CONFIG } from '@/lib/config/platformMode';
import { PostDownloadFeedbackModal } from '@/components/feedback/PostDownloadFeedbackModal';
import {
  requestNotificationPermission,
  sendRenderCompleteNotification,
  playRenderSuccessSound,
} from '@/lib/renderNotifications';

export type Mode = string;

export interface JobStatus {
  state: 'idle' | 'uploading' | 'starting' | 'rendering' | 'ready' | 'error';
  message?: string;
  progress?: number;
  outputFile?: string;
  jobId?: string;
  title?: string;
  error?: string;
  diagnostics?: string[];
  startedAt?: number;
  estimatedSeconds?: number;
  durationInSeconds?: number;
  clips?: Array<{
    renderId: string;
    title: string;
    status: 'rendering' | 'done' | 'failed';
    outputUrl?: string;
    error?: string;
    startSeconds?: number;
    endSeconds?: number;
    durationSeconds?: number;
    outputFile?: string;
  }>;
}

interface InteractiveRenderEngineProps {
  mode: Mode;
  status: JobStatus;
  title: string;
  fileName?: string;
  onRetry: () => void;
  onReset: () => void;
  onCancel?: () => void;
}

interface StepDef {
  shortLabel: string;
  label: string;
  detail: string;
  doneAt: number;
  icon: React.ElementType;
}

// ── MODE-SPECIFIC PIPELINE DEFINITIONS (Rule 8: Video Type Independence) ──
function getModeSteps(mode: string): StepDef[] {
  switch (mode) {
    case 'talkingHeadVideo':
    case 'aiVideoPolisher':
    case 'AI_VIDEO_POLISHER':
      return [
        { shortLabel: 'Media Sync', label: 'Preparing your video & overlay layers', detail: 'Aligning widescreen canvas', doneAt: 20, icon: Film },
        { shortLabel: 'Speech Sync', label: 'Analyzing speech & detecting pauses', detail: 'Word-level timing alignment', doneAt: 45, icon: Mic },
        { shortLabel: 'Jump-Cuts & Zoom', label: 'Cutting silences & adding dynamic zoom', detail: 'Smart pacing & motion', doneAt: 75, icon: Sparkles },
        { shortLabel: 'Final Export', label: 'Rendering your polished video', detail: 'Assembling final frames', doneAt: 100, icon: Zap },
      ];
    case 'talkingHeadShorts':
    case 'aiShortsPolisher':
    case 'AI_SHORTS_POLISHER':
      return [
        { shortLabel: 'Media Sync', label: 'Preparing vertical video & layers', detail: 'Aligning vertical frame', doneAt: 20, icon: Film },
        { shortLabel: 'Speech Sync', label: 'Analyzing speech & detecting gaps', detail: 'Word-level timing alignment', doneAt: 45, icon: Mic },
        { shortLabel: 'Jump-Cuts & Zoom', label: 'Cutting silences & adding dynamic zoom', detail: 'Smart pacing & motion', doneAt: 75, icon: Sparkles },
        { shortLabel: 'Final Export', label: 'Rendering your polished short', detail: 'Assembling final frames', doneAt: 100, icon: Zap },
      ];

    case 'audioClean':
    case 'AI_AUDIO_CLEANER':
      return [
        { shortLabel: 'Speech Sync', label: 'Analyzing speech & pacing', detail: 'Precision voice mapping', doneAt: 25, icon: Mic },
        { shortLabel: 'Retakes', label: 'Detecting retakes & pauses', detail: 'Smart speech cleanup', doneAt: 50, icon: Sparkles },
        { shortLabel: 'Mastering', label: 'Filtering noise & balancing loudness', detail: 'Studio acoustic mastering', doneAt: 75, icon: Layers },
        { shortLabel: 'Export', label: 'Exporting studio clean audio', detail: 'High-clarity audio output', doneAt: 100, icon: Zap },
      ];
    case 'whiteboard':
    case 'whiteboardVideo':
    case 'WHITEBOARD_VIDEO':
      return [
        { shortLabel: 'Audio', label: 'Reading your audio', detail: 'Extracting narration & timing', doneAt: 20, icon: Mic },
        { shortLabel: 'Story', label: 'Planning the story', detail: 'Organizing key concepts & layout', doneAt: 40, icon: Sparkles },
        { shortLabel: 'Visuals', label: 'Creating the visuals', detail: 'Syncing icons & illustrations', doneAt: 60, icon: Layers },
        { shortLabel: 'Drawing', label: 'Drawing your whiteboard animation', detail: 'Animating hand-drawn strokes', doneAt: 85, icon: Sparkles },
        { shortLabel: 'Final Export', label: 'Exporting your final video', detail: 'Assembling final frames', doneAt: 100, icon: Film },
      ];
    case 'compare':
    case 'COMPARE_EXPLAINER':
      return [
        { shortLabel: 'Audio Sync', label: 'Aligning voiceover & comparison', detail: 'Precision speech alignment', doneAt: 25, icon: Mic },
        { shortLabel: 'Dual Split', label: 'Arranging comparison cards', detail: 'Side-by-side visual balance', doneAt: 50, icon: Layers },
        { shortLabel: 'Subtitles', label: 'Styling motion captions', detail: 'Kinetic typography highlights', doneAt: 75, icon: Sparkles },
        { shortLabel: 'Final Export', label: 'Rendering comparison video', detail: 'Assembling final frames', doneAt: 100, icon: Film },
      ];
    case 'longVideoClips':
    case 'LONG_VIDEO_CLIPS':
      return [
        { shortLabel: 'Ingest', label: 'Analyzing long video stream', detail: 'Fast speech processing', doneAt: 20, icon: Mic },
        { shortLabel: 'Hook Finder', label: 'Detecting viral hooks & highlights', detail: 'Retention-first moment scoring', doneAt: 45, icon: Sparkles },
        { shortLabel: 'Reframe', label: 'Cropping to vertical + captions', detail: 'Center-stage subject framing', doneAt: 75, icon: Layers },
        { shortLabel: 'Final Export', label: 'Rendering your short clips', detail: 'Assembling final frames', doneAt: 100, icon: Film },
      ];
    case 'imageToVideoAi':
    case 'IMAGE_TO_VIDEO_AI':
      return [
        { shortLabel: 'Audio Beat', label: 'Syncing voiceover with scenes', detail: 'Pacing & duration alignment', doneAt: 20, icon: Mic },
        { shortLabel: 'Motion', label: 'Generating smooth camera depth', detail: 'Cinematic pans & zooms', doneAt: 50, icon: Sparkles },
        { shortLabel: 'Transitions', label: 'Applying visual FX & overlays', detail: 'Seamless scene transitions', doneAt: 75, icon: Layers },
        { shortLabel: 'Final Export', label: 'Rendering your final video', detail: 'Assembling final frames', doneAt: 100, icon: Film },
      ];
    case 'bookSummary':
    case 'BOOK_SUMMARY':
      return [
        { shortLabel: 'Speech Sync', label: 'Aligning spoken book summary', detail: 'Precision speech timing', doneAt: 20, icon: Mic },
        { shortLabel: 'Chapters', label: 'Structuring key ideas & lesson cards', detail: 'Scene pacing & quote layout', doneAt: 45, icon: Sparkles },
        { shortLabel: 'Typography', label: 'Styling lesson titles & typography', detail: 'Editorial layout composition', doneAt: 70, icon: Layers },
        { shortLabel: 'Final Export', label: 'Rendering Book Summary video', detail: 'Assembling final frames', doneAt: 100, icon: Film },
      ];
    case 'youtubeSubtitles':
    case 'YOUTUBE_SUBTITLES':
      return [
        { shortLabel: 'Canvas', label: 'Preparing widescreen canvas', detail: 'Safe-zone auto alignment', doneAt: 20, icon: Film },
        { shortLabel: 'Speech Sync', label: 'Mapping speech timestamps', detail: 'Millisecond word alignment', doneAt: 45, icon: Mic },
        { shortLabel: 'Subtitles', label: 'Applying typography presets', detail: 'High-contrast lower-third text', doneAt: 75, icon: Sparkles },
        { shortLabel: 'Final Export', label: 'Rendering your subtitled video', detail: 'Assembling final frames', doneAt: 100, icon: Film },
      ];
    case 'longVideoPromo':
    case 'LONG_VIDEO_PROMO':
      return [
        { shortLabel: 'Media Prep', label: 'Preparing teaser clip & thumbnail', detail: 'High-res asset staging', doneAt: 25, icon: Layers },
        { shortLabel: 'Layout', label: 'Building teaser split composition', detail: 'Thumbnail topper & video frame', doneAt: 50, icon: Sparkles },
        { shortLabel: 'Callouts', label: 'Adding social hook callouts', detail: 'Dynamic watch prompts & arrows', doneAt: 75, icon: Zap },
        { shortLabel: 'Final Export', label: 'Rendering your promo reel', detail: 'Assembling final frames', doneAt: 100, icon: Film },
      ];
    case 'facelessShorts':
    case 'FACELESS_SHORTS':
      return [
        { shortLabel: 'Story AI', label: 'Analyzing audio & script', detail: 'Scene direction & timing', doneAt: 20, icon: Mic },
        { shortLabel: 'Visuals', label: 'Matching visuals & media assets', detail: 'Curating vertical scenes', doneAt: 45, icon: Layers },
        { shortLabel: 'Captions', label: 'Applying kinetic typography', detail: 'Bold animated subtitles', doneAt: 75, icon: Sparkles },
        { shortLabel: 'Final Export', label: 'Rendering your short video', detail: 'Assembling final frames', doneAt: 100, icon: Film },
      ];
    case 'facelessVideo':
    case 'FACELESS_VIDEO':
      return [
        { shortLabel: 'Story AI', label: 'Analyzing narrative & scene beats', detail: 'Visual scene planning', doneAt: 20, icon: Sparkles },
        { shortLabel: 'Visual Fit', label: 'Matching visuals & sound design', detail: 'Contextual scene curation', doneAt: 45, icon: Layers },
        { shortLabel: 'Captions', label: 'Applying kinetic typography overlays', detail: 'Bold animated subtitles', doneAt: 75, icon: Mic },
        { shortLabel: 'Final Export', label: 'Rendering your faceless video', detail: 'Assembling final frames', doneAt: 100, icon: Film },
      ];
    case 'splitScreenExplainer':
    case 'SPLIT_SCREEN_EXPLAINER':
      return [
        { shortLabel: 'Media Sync', label: 'Aligning creator video & slides', detail: 'Dual canvas safe zones', doneAt: 20, icon: Film },
        { shortLabel: 'Speech Sync', label: 'Mapping speech & script timing', detail: 'Word-level precision', doneAt: 45, icon: Mic },
        { shortLabel: 'Captions & SFX', label: 'Styling captions & audio balance', detail: 'Balanced music & transitions', doneAt: 75, icon: Sparkles },
        { shortLabel: 'Final Export', label: 'Rendering split-screen explainer', detail: 'Assembling final frames', doneAt: 100, icon: Film },
      ];
    case 'autoCaption':
    case 'AUTO_CAPTION_GENERATOR':
    default:
      return [
        { shortLabel: 'Project Prep', label: 'Preparing audio stream & layout', detail: 'Framing & safe-zone setup', doneAt: 15, icon: Film },
        { shortLabel: 'Speech Sync', label: 'Mapping speech timestamps', detail: 'Millisecond word alignment', doneAt: 40, icon: Mic },
        { shortLabel: 'Style Captions', label: 'Applying kinetic bounce & highlights', detail: 'Active word emphasis', doneAt: 75, icon: Sparkles },
        { shortLabel: 'Final Export', label: 'Rendering your final video', detail: 'Assembling final frames', doneAt: 100, icon: Zap },
      ];
  }
}

export const getRenderStepDefinitions = getModeSteps;

const ENGINE_CREATOR_TIPS = [
  { kicker: "VIRAL RETENTION SECRET", tip: "Cutting to new visuals every 3–4 seconds keeps viewer retention 2.4× higher than static scenes." },
  { kicker: "FIRST 3 SECONDS HOOK", tip: "80% of viewers decide to keep watching in the first 3 seconds — make your opening scene punchy." },
  { kicker: "AUDIO DUCKING FORMULA", tip: "Lowering background music while speech is active gives your voiceover crisp documentary authority." },
  { kicker: "CINEMATIC MOTION", tip: "Subtle zoom drift (1.0× to 1.15×) keeps eyes glued to the frame without causing visual fatigue." },
  { kicker: "HIGH-CONTRAST SUBTITLES", tip: "Warm orange and amber kinetic word highlights improve mobile comprehension by 38% in silent feeds." },
  { kicker: "PARALLEL RENDERING", tip: "Every scene is composed in parallel across high-speed cloud workers for fast, consistent delivery." },
  { kicker: "BROADCAST AUDIO BALANCE", tip: "Balanced voiceover loudness ensures crisp vocal presence across phone speakers and headphones." },
];

export default function InteractiveRenderEngine({
  mode,
  status,
  title,
  fileName,
  onRetry,
  onReset,
  onCancel,
}: InteractiveRenderEngineProps) {
  const [copiedTitle, setCopiedTitle] = useState(false);
  const [copiedDesc, setCopiedDesc] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [showSpecs, setShowSpecs] = useState(false);
  const [showSocialCopy, setShowSocialCopy] = useState(false);
  const [isDownloading, setIsDownloading] = useState(false);
  const [currentTipIdx, setCurrentTipIdx] = useState(0);
  const [showQrModal, setShowQrModal] = useState(false);
  const [selectedClipQrUrl, setSelectedClipQrUrl] = useState<string | null>(null);

  const { user } = useAuth();
  const [showFeedbackModal, setShowFeedbackModal] = useState(false);
  const [limitExceededModal, setLimitExceededModal] = useState<{ resetsIn: string } | null>(null);

  const downloadDirectly = async (url: string, filename: string) => {
    setIsDownloading(true);
    try {
      const safeName = filename || 'itnavideo-export.mp4';
      const proxyUrl = `/api/download?url=${encodeURIComponent(url)}&filename=${encodeURIComponent(safeName)}`;
      const a = document.createElement('a');
      a.href = proxyUrl;
      a.download = safeName;
      a.style.display = 'none';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
    } finally {
      window.setTimeout(() => setIsDownloading(false), 600);
    }
  };

  const handleClaimDownload = async (url: string, filename: string) => {
    // If not temporary free access, trigger direct download
    if (!PLATFORM_MODE_CONFIG.TEMPORARY_FREE_ACCESS) {
      // 1. Direct download (paid / non-free-access mode)
      await downloadDirectly(url, filename);
      trackEvent('video_downloaded', { mode: mode || 'generic', jobId: status.jobId });
      return;
    }

    if (!user) {
      toast.error('Please log in with Google or Email to download your video.');
      return;
    }

    try {
      setIsDownloading(true);
      const videoKey = status.jobId || status.outputFile || filename;

      // 1. Claim download against daily free limit
      const claimRes = await fetch('/api/downloads/claim', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId: user.id || user.uid,
          videoId: videoKey,
          videoType: mode || 'generic',
          outputUrl: url,
          fileName: filename,
        }),
      });

      const claimData = await claimRes.json();

      if (!claimRes.ok || !claimData.ok) {
        if (claimData.reason === 'DAILY_LIMIT_EXCEEDED') {
          setLimitExceededModal({ resetsIn: claimData.resetsInFormatted || '12:00 AM IST' });
          return;
        }
        throw new Error(claimData.error || 'Failed to claim download.');
      }

      // 2. Dispatch event to update DailyDownloadBadge across the app in real time
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent('download-claimed', { detail: claimData }));
      }

      // 3. Trigger actual binary file download
      await downloadDirectly(url, filename);
      trackEvent('video_downloaded', { mode: mode || 'generic', jobId: status.jobId });

      // 4. Trigger contextual post-download feedback modal
      if (PLATFORM_MODE_CONFIG.ENABLE_POST_DOWNLOAD_FEEDBACK) {
        setShowFeedbackModal(true);
      }
    } catch (err: any) {
      console.error('Download error:', err);
      // Fallback: trigger download directly so user is never stranded
      await downloadDirectly(url, filename);
    } finally {
      setIsDownloading(false);
    }
  };

  const [copiedLink, setCopiedLink] = useState(false);

  const isFailed = status.state === 'error';
  const isReady = status.state === 'ready' || Boolean(status.outputFile);
  const isVerticalMode = [
    'talkingHeadShorts', 'aiShortsPolisher', 'autoCaption', 'whiteboardVideo', 'longVideoClips', 'compare',
    'longVideoPromo', 'splitScreenExplainer', 'facelessShorts', 'AI_SHORTS_POLISHER',
    'AUTO_CAPTION_GENERATOR', 'WHITEBOARD_VIDEO', 'LONG_VIDEO_CLIPS', 'COMPARE_EXPLAINER',
    'LONG_VIDEO_PROMO', 'SPLIT_SCREEN_EXPLAINER', 'FACELESS_SHORTS'
  ].includes(mode);

  // Raw progress calculation (handles fractional progress 0.0-1.0 and whole numbers 0-100)
  const rawProgress = isReady
    ? 100
    : typeof status.progress === 'number'
    ? (status.progress > 0 && status.progress <= 1 ? status.progress * 100 : status.progress)
    : (
      status.state === 'uploading' ? 15 :
      status.state === 'starting' ? 35 :
      status.state === 'rendering' ? 70 : 0
    );
  const percentage = Math.min(100, Math.max(0, Math.round(rawProgress)));

  const steps = getModeSteps(mode);

  // Current active step
  const activeStepIndex = isReady
    ? steps.length - 1
    : Math.min(
        steps.length - 1,
        steps.findIndex((s) => percentage < s.doneAt) !== -1
          ? steps.findIndex((s) => percentage < s.doneAt)
          : 0
      );

  // Dynamic project display title
  const displayTitle = title && title.length > 3 && title.toLowerCase() !== 'ai'
    ? title
    : fileName && fileName.length > 3
    ? fileName
    : 'Viral Reel Project';

  // Auto-generated viral description & hashtags for social posting
  const autoGeneratedDesc = `${displayTitle} 🚀 ${mode === 'audioClean' ? 'Mastered with ItnaVideo Studio.' : 'Created with ItnaVideo Studio.'}\n\n#video #creator #reels #shorts #itnavideo`;

  // Active ticking timer for live elapsed seconds
  const [liveElapsed, setLiveElapsed] = useState(0);

  useEffect(() => {
    if (isReady || isFailed) return;
    const interval = setInterval(() => {
      if (status.startedAt) {
        setLiveElapsed(Math.max(0, Math.round((Date.now() - status.startedAt) / 1000)));
      } else {
        setLiveElapsed((prev) => prev + 1);
      }
    }, 1000);
    return () => clearInterval(interval);
  }, [status.startedAt, isReady, isFailed]);

  const formatTimer = (secs: number) => {
    const mins = Math.floor(secs / 60);
    const s = secs % 60;
    return `${mins.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  useEffect(() => {
    if (isReady || isFailed) return;
    const tipInterval = setInterval(() => {
      setCurrentTipIdx((prev) => (prev + 1) % ENGINE_CREATOR_TIPS.length);
    }, 6500);
    return () => clearInterval(tipInterval);
  }, [isReady, isFailed]);

  // Estimate remaining time accurately using elapsed and estimated duration
  const isLongMode = mode === 'imageToVideoAi' || mode === 'youtubeSubtitles' || mode === 'facelessVideo' || mode === 'longVideoClips' || mode === 'talkingHeadVideo' || mode === 'aiVideoPolisher';
  const defaultEstimate = isLongMode ? 300 : 90;
  const totalEstimated = status.estimatedSeconds || defaultEstimate;
  const calculatedRemaining = Math.max(5, Math.round(totalEstimated - liveElapsed));
  const fallbackRemaining = Math.max(5, Math.round(((100 - percentage) / 100) * defaultEstimate));
  const secondsRemaining = isReady ? 0 : (status.startedAt ? calculatedRemaining : fallbackRemaining);
  const formatTimeRemaining = (secs: number) => {
    if (secs <= 5) return 'Finalizing video...';
    const mins = Math.floor(secs / 60);
    const s = secs % 60;
    return mins > 0 ? `~${mins}m ${s > 0 ? `${s}s` : ''}` : `~${s}s`;
  };

  const handleCopyTitle = () => {
    navigator.clipboard.writeText(displayTitle);
    setCopiedTitle(true);
    setTimeout(() => setCopiedTitle(false), 2000);
  };

  const [youtubeMetadata, setYoutubeMetadata] = useState<{
    viralTitles: string[];
    description: string;
    tags: string[];
  } | null>(null);
  const [isLoadingMetadata, setIsLoadingMetadata] = useState(false);
  const [copiedTitleIdx, setCopiedTitleIdx] = useState<number | null>(null);
  const [copiedTags, setCopiedTags] = useState(false);

  const fetchYouTubeMetadata = async () => {
    if (youtubeMetadata || isLoadingMetadata) return;
    setIsLoadingMetadata(true);
    try {
      const res = await fetch('/api/videos/generate-metadata', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          topicTitle: displayTitle,
          durationSeconds: status.estimatedSeconds || 60,
          mode,
        }),
      });
      const data = await res.json();
      if (data?.ok && data?.metadata) {
        setYoutubeMetadata(data.metadata);
      }
    } catch (e) {
      console.warn('Failed to fetch YouTube metadata kit', e);
    } finally {
      setIsLoadingMetadata(false);
    }
  };

  const handleCopySpecificTitle = (titleText: string, idx: number) => {
    navigator.clipboard.writeText(titleText);
    setCopiedTitleIdx(idx);
    setTimeout(() => setCopiedTitleIdx(null), 2000);
  };

  const handleCopyTags = () => {
    if (!youtubeMetadata?.tags) return;
    navigator.clipboard.writeText(youtubeMetadata.tags.join(', '));
    setCopiedTags(true);
    setTimeout(() => setCopiedTags(false), 2000);
  };

  const hasNotifiedRef = React.useRef<string | null>(null);
  const hasTrackedErrorRef = React.useRef<string | null>(null);
  const hasTrackedStartRef = React.useRef<string | null>(null);

  useEffect(() => {
    if (status.state === 'uploading' || status.state === 'starting' || status.state === 'rendering') {
      const startKey = status.jobId || `${mode}-${status.startedAt || 'active'}`;
      if (hasTrackedStartRef.current !== startKey) {
        hasTrackedStartRef.current = startKey;
        trackEvent('video_render_started', {
          mode,
          videoType: mode,
          title: displayTitle,
          jobId: status.jobId,
        });
      }
    }
  }, [status.state, status.jobId, status.startedAt, mode, displayTitle]);

  useEffect(() => {
    if (isFailed) {
      const errKey = status.jobId || status.error || 'render-error';
      if (hasTrackedErrorRef.current !== errKey) {
        hasTrackedErrorRef.current = errKey;
        trackEvent('video_render_failed', {
          mode,
          videoType: mode,
          title: displayTitle,
          jobId: status.jobId,
          durationMs: status.startedAt ? Date.now() - status.startedAt : undefined,
          error: status.error || status.message || 'Unknown error',
        });
      }
    }
  }, [isFailed, mode, displayTitle, status.jobId, status.error, status.message]);

  // Smooth scroll to top when render engine mounts on mobile or desktop
  useEffect(() => {
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, []);

  // 1. Request Web Notification permission when render starts
  useEffect(() => {
    if (status.state === 'starting' || status.state === 'rendering') {
      requestNotificationPermission().catch(() => {});
    }
  }, [status.state]);

  // 2. Trigger System Tray Notification, Audio Chime, and Auto-Download when render finishes
  useEffect(() => {
    const renderKey = status.jobId || status.outputFile || (isReady ? 'ready-render' : null);
    if (isReady && renderKey && hasNotifiedRef.current !== renderKey) {
      hasNotifiedRef.current = renderKey;

      if (soundEnabled) {
        playRenderSuccessSound();
      }
      trackEvent('video_render_completed', {
        mode,
        videoType: mode,
        title: displayTitle,
        jobId: status.jobId,
        durationMs: status.startedAt ? Date.now() - status.startedAt : undefined,
      });

      sendRenderCompleteNotification({
        title: 'Your Video is Ready!',
        body: `Your video (${displayTitle}) has finished rendering. Click to view & download.`,
        outputUrl: status.outputFile,
        onNotificationClick: () => {
          if (status.outputFile) {
            window.open(status.outputFile, '_blank');
          }
        },
      });

      // Auto fetch YouTube Viral Metadata Kit
      fetchYouTubeMetadata().catch(() => {});
    }
  }, [isReady, status.jobId, status.outputFile, displayTitle, soundEnabled]);

  const CurrentStepIcon = steps[activeStepIndex]?.icon || Sparkles;

  const ringRadius = 86;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const ringOffset = ringCircumference - (percentage / 100) * ringCircumference;
  const handwrittenPhase =
    percentage >= 85
      ? 'Putting on the final polish...'
      : percentage >= 45
      ? 'Bringing your scenes to life...'
      : 'Crafting your story...';

  return (
    <div
      style={{ backgroundColor: '#09090B', color: '#FFFFFF' }}
      className="relative w-full max-w-6xl mx-auto rounded-3xl border border-zinc-800 bg-zinc-950 p-6 sm:p-8 lg:p-10 text-white shadow-2xl space-y-7 font-sans select-none overflow-hidden"
    >
      {/* Rich Dual-Tone Ambient Studio Glow */}
      {!isFailed && !isReady && (
        <>
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-32 left-1/4 -translate-x-1/2 w-[560px] h-[260px] rounded-full opacity-25 blur-3xl"
            style={{
              background: 'radial-gradient(circle, rgba(234,88,12,0.65) 0%, transparent 70%)',
            }}
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-32 right-1/4 translate-x-1/2 w-[480px] h-[240px] rounded-full opacity-20 blur-3xl"
            style={{
              background: 'radial-gradient(circle, rgba(139,92,246,0.5) 0%, transparent 70%)',
            }}
          />
        </>
      )}

      {/* ── CLEAN STUDIO HEADER ── */}
      <div className="relative z-10 flex items-center justify-between gap-4 border-b border-zinc-800/90 pb-5">
        <div className="flex items-center gap-4 min-w-0">
          <div className="w-11 h-11 shrink-0 rounded-2xl bg-gradient-to-br from-orange-500 via-amber-500 to-rose-500 flex items-center justify-center text-white shadow-lg shadow-orange-500/25">
            {mode === 'audioClean' ? <Mic size={20} /> : <Film size={20} />}
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-3">
              <h2 className="font-bold text-lg sm:text-2xl text-white tracking-tight truncate">
                {displayTitle}
              </h2>
              <span
                className={`shrink-0 inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1 rounded-full border ${
                  isReady
                    ? 'text-emerald-300 bg-emerald-500/15 border-emerald-500/30'
                    : isFailed
                    ? 'text-red-300 bg-red-500/15 border-red-500/30'
                    : 'text-orange-300 bg-orange-500/15 border-orange-500/35'
                }`}
              >
                {!isReady && !isFailed && (
                  <span className="h-2 w-2 rounded-full bg-orange-400 animate-pulse" />
                )}
                {isReady ? 'Ready' : isFailed ? 'Interrupted' : 'Rendering'}
              </span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setSoundEnabled(!soundEnabled)}
            className="p-2.5 rounded-xl bg-zinc-900 border border-zinc-800 hover:border-zinc-700 text-zinc-400 hover:text-white transition-colors cursor-pointer"
            title={soundEnabled ? 'Mute completion chime' : 'Enable completion chime'}
          >
            {soundEnabled ? <Volume2 size={17} /> : <VolumeX size={17} />}
          </button>
          <button
            type="button"
            onClick={onReset}
            className="p-2.5 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-zinc-400 hover:text-white transition-colors cursor-pointer"
            title="Close"
          >
            <X size={17} />
          </button>
        </div>
      </div>

      {/* ── MAIN CONTENT AREA ── */}
      {isReady && status.outputFile ? (
        <div className="relative z-10 space-y-6">
          {/* Player Showcase */}
          <div className="rounded-2xl bg-[#11141C] border border-zinc-800 overflow-hidden">
            {mode === 'audioClean' ? (
              <div className="w-full flex flex-col items-center justify-center p-10 space-y-4">
                <div className="w-16 h-16 rounded-2xl bg-orange-500/15 border border-orange-500/30 text-orange-400 flex items-center justify-center">
                  <Mic size={28} />
                </div>
                <div className="text-center space-y-1">
                  <p className="font-bold text-lg text-white">Audio Cleaned &amp; Mastered</p>
                  <p className="text-xs text-zinc-400">Your studio audio is ready to download</p>
                </div>
                <audio src={status.outputFile} controls autoPlay className="w-full max-w-md mt-2" />
              </div>
            ) : (
              <div className="p-4 sm:p-6 flex items-center justify-center bg-black/40">
                <div
                  className={`relative w-full ${
                    isVerticalMode
                      ? 'aspect-[9/16] max-h-[500px] max-w-[280px] rounded-2xl border border-white/15'
                      : 'aspect-video max-h-[460px] rounded-2xl border border-white/10'
                  } bg-black overflow-hidden shadow-2xl flex items-center justify-center`}
                >
                  <video
                    src={status.outputFile}
                    controls
                    autoPlay
                    preload="auto"
                    playsInline
                    className="w-full h-full object-contain"
                  />
                </div>
              </div>
            )}
          </div>
        </div>
      ) : isFailed ? (
        <div className="relative z-10 p-8 sm:p-12 text-center space-y-5 bg-red-950/15 border border-red-500/25 rounded-2xl">
          <div className="w-14 h-14 rounded-2xl bg-red-500/10 border border-red-500/30 text-red-400 mx-auto flex items-center justify-center">
            <AlertCircle size={26} />
          </div>
          <div className="space-y-2 max-w-md mx-auto">
            <h3 className="text-xl font-bold text-white tracking-tight">Rendering Interrupted</h3>
            <p className="text-sm text-zinc-300 leading-relaxed">
              {status.error || status.message || 'An error occurred during generation. Your upload is safe.'}
            </p>
          </div>

          {status.diagnostics && status.diagnostics.length > 0 ? (
            <details className="mt-2 text-left bg-[#080A0F] rounded-xl p-3 border border-white/10 text-[11px] text-zinc-400 max-w-md mx-auto">
              <summary className="cursor-pointer font-mono font-semibold text-zinc-300 select-none">
                Details
              </summary>
              <div className="mt-2 space-y-1 font-mono break-all max-h-32 overflow-y-auto">
                {status.diagnostics.map((d, i) => (
                  <div key={i}>{d}</div>
                ))}
              </div>
            </details>
          ) : null}

          <div className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.04] px-4 py-1.5 text-xs text-zinc-300">
            <Zap size={13} className="text-amber-400" />
            <span>Zero credits deducted for interrupted attempts</span>
          </div>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
            <button
              type="button"
              onClick={onRetry}
              className="w-full sm:w-auto min-h-[44px] px-7 py-3 bg-orange-600 hover:bg-orange-500 text-white rounded-xl font-bold text-sm transition-colors inline-flex items-center justify-center gap-2 cursor-pointer shadow-md shadow-orange-600/25"
            >
              <RotateCcw size={15} />
              <span>Retry Render</span>
            </button>

            <button
              type="button"
              onClick={onReset}
              className="w-full sm:w-auto min-h-[44px] px-5 py-3 rounded-xl border border-white/15 bg-white/5 hover:bg-white/10 text-white font-semibold text-sm transition-colors inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              <ArrowLeft size={15} />
              <span>Back to Editor</span>
            </button>

            <button
              type="button"
              onClick={() => {
                if (typeof window !== 'undefined') window.location.reload();
              }}
              className="w-full sm:w-auto min-h-[44px] px-4 py-3 rounded-xl border border-white/10 bg-white/[0.03] hover:bg-white/10 text-zinc-300 font-semibold text-sm transition-colors inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              <span>Refresh Page</span>
            </button>
          </div>
        </div>
      ) : (
        /* ── MODERN LARGE-SCREEN VISUAL PIPELINE & HERO STUDIO ── */
        <div className="relative z-10 space-y-6">
          {/* 1. Horizontal Visual Flow Bar with Directional Arrows */}
          <div
            style={{ backgroundColor: '#11131A' }}
            className="rounded-2xl border border-zinc-800 bg-zinc-900 p-4 sm:p-5"
          >
            <div className="flex items-center justify-between mb-3.5 px-1">
              <span
                style={{ fontFamily: 'var(--font-handwritten), Caveat, cursive' }}
                className="text-xl sm:text-2xl text-amber-300 tracking-wide leading-none"
              >
                Your creation workflow &rarr;
              </span>
              <span className="text-xs font-medium text-zinc-400">
                Step {activeStepIndex + 1} of {steps.length}
              </span>
            </div>

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 sm:gap-1.5">
              {steps.map((step, idx) => {
                const isCompleted = percentage >= step.doneAt || isReady;
                const isCurrent = !isCompleted && idx === activeStepIndex;
                const StepIcon = step.icon || Sparkles;

                return (
                  <React.Fragment key={idx}>
                    <div
                      className={`flex-1 flex items-center gap-3 rounded-xl px-3.5 py-3 border transition-all duration-300 ${
                        isCompleted
                          ? 'bg-emerald-500/10 border-emerald-500/35 text-emerald-300'
                          : isCurrent
                          ? 'bg-gradient-to-r from-orange-500/20 via-amber-500/10 to-transparent border-orange-500/70 text-white shadow-md shadow-orange-500/10'
                          : 'bg-zinc-950/70 border-zinc-800/80 text-zinc-500'
                      }`}
                    >
                      <div
                        className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border ${
                          isCompleted
                            ? 'bg-emerald-500/20 border-emerald-500/40 text-emerald-400'
                            : isCurrent
                            ? 'bg-orange-500 text-white border-orange-400 shadow-sm shadow-orange-500/40'
                            : 'bg-zinc-900 border-zinc-800 text-zinc-500'
                        }`}
                      >
                        {isCompleted ? <Check size={15} strokeWidth={2.5} /> : <StepIcon size={15} />}
                      </div>

                      <div className="min-w-0">
                        <p className={`text-xs sm:text-sm font-semibold truncate ${isCurrent ? 'text-white' : ''}`}>
                          {step.shortLabel}
                        </p>
                        <p className="text-[11px] opacity-75 truncate">
                          {isCompleted ? 'Completed' : isCurrent ? 'Active' : 'Queued'}
                        </p>
                      </div>
                    </div>

                    {/* Directional Arrow Connector Between Stages */}
                    {idx < steps.length - 1 && (
                      <div className="hidden sm:flex items-center justify-center px-1 shrink-0">
                        <div
                          className={`flex items-center justify-center w-7 h-7 rounded-full border transition-colors ${
                            isCompleted
                              ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-400'
                              : isCurrent
                              ? 'bg-orange-500/15 border-orange-500/50 text-orange-400 animate-pulse'
                              : 'bg-zinc-950 border-zinc-800 text-zinc-600'
                          }`}
                        >
                          <ArrowRight size={14} strokeWidth={2.25} />
                        </div>
                      </div>
                    )}
                  </React.Fragment>
                );
              })}
            </div>
          </div>

          {/* 2. Spacious 2-Column Main Stage */}
          <div className="grid grid-cols-1 lg:grid-cols-[1.15fr_0.85fr] gap-6 items-stretch">
            {/* Left Column: Hero Progress Gauge */}
            <div
              style={{ backgroundColor: '#11131A' }}
              className="rounded-2xl border border-zinc-800 bg-zinc-900 p-7 sm:p-9 flex flex-col justify-between gap-8"
            >
              <div className="flex flex-col items-center justify-center text-center my-auto space-y-5">
                {/* Large SVG Radial Progress Gauge */}
                <div className="relative flex items-center justify-center w-52 h-52 sm:w-56 sm:h-56">
                  <svg className="w-full h-full -rotate-90" viewBox="0 0 200 200">
                    <defs>
                      <linearGradient id="renderProgressGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                        <stop offset="0%" stopColor="#F97316" />
                        <stop offset="55%" stopColor="#F59E0B" />
                        <stop offset="100%" stopColor="#FB7185" />
                      </linearGradient>
                    </defs>
                    <circle
                      cx="100"
                      cy="100"
                      r={ringRadius}
                      fill="none"
                      stroke="rgba(255,255,255,0.07)"
                      strokeWidth="10"
                    />
                    <circle
                      cx="100"
                      cy="100"
                      r={ringRadius}
                      fill="none"
                      stroke="url(#renderProgressGrad)"
                      strokeWidth="10"
                      strokeLinecap="round"
                      strokeDasharray={ringCircumference}
                      strokeDashoffset={ringOffset}
                      className="transition-[stroke-dashoffset] duration-500 ease-out"
                    />
                  </svg>

                  <div className="absolute inset-0 flex flex-col items-center justify-center">
                    <span className="text-5xl sm:text-6xl font-extrabold tracking-tight tabular-nums text-white">
                      {percentage}%
                    </span>
                    <span
                      style={{ fontFamily: 'var(--font-handwritten), Caveat, cursive' }}
                      className="text-xl sm:text-2xl text-amber-300 mt-0.5 leading-none"
                    >
                      {percentage >= 90 ? 'Almost ready!' : percentage >= 40 ? 'Composing...' : 'Starting up'}
                    </span>
                  </div>
                </div>

                {/* Handwritten + Crisp Headline */}
                <div className="space-y-2 max-w-lg">
                  <p
                    style={{ fontFamily: 'var(--font-handwritten), Caveat, cursive' }}
                    className="text-2xl sm:text-3xl text-orange-400 leading-none"
                  >
                    {handwrittenPhase}
                  </p>
                  <p className="text-lg sm:text-xl font-semibold text-white">
                    {status.message || steps[activeStepIndex]?.label || 'Creating your video...'}
                  </p>
                  <p className="text-xs sm:text-sm text-zinc-400">
                    {steps[activeStepIndex]?.detail || 'Preparing your scenes'}
                  </p>
                </div>
              </div>

              {/* Linear Progress Track + Timing & Cancel */}
              <div className="space-y-4">
                <div className="relative h-2.5 w-full overflow-hidden rounded-full bg-zinc-800">
                  <div
                    className="h-full bg-gradient-to-r from-orange-500 via-amber-500 to-rose-500 rounded-full transition-[width] duration-500 ease-out"
                    style={{ width: `${Math.max(4, percentage)}%` }}
                  />
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 text-xs sm:text-sm text-zinc-400">
                  <div className="flex items-center gap-2.5">
                    <Clock size={14} className="text-orange-400" />
                    <span>
                      Elapsed <span className="font-mono text-zinc-100 font-medium">{formatTimer(liveElapsed)}</span>
                    </span>
                    <span className="text-zinc-600">·</span>
                    <span>
                      Est. <span className="text-zinc-100 font-medium">{formatTimeRemaining(secondsRemaining)}</span>
                    </span>
                  </div>

                  {onCancel && !isReady && (
                    <button
                      type="button"
                      onClick={onCancel}
                      className="px-3 py-1 rounded-lg border border-zinc-800 hover:border-red-500/40 text-xs font-medium text-zinc-400 hover:text-red-400 transition-colors cursor-pointer"
                    >
                      Cancel
                    </button>
                  )}
                </div>
              </div>
            </div>

            {/* Right Column: Detailed Stage Flow + Creator Note */}
            <div className="flex flex-col justify-between gap-5">
              {/* Vertical Stage Breakdown with Arrow Connectors */}
              <div
                style={{ backgroundColor: '#11131A' }}
                className="rounded-2xl border border-zinc-800 bg-zinc-900 p-6 flex-1"
              >
                <div className="flex items-center justify-between mb-4">
                  <p className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
                    Live Breakdown
                  </p>
                  <span
                    style={{ fontFamily: 'var(--font-handwritten), Caveat, cursive' }}
                    className="text-lg text-zinc-400 leading-none"
                  >
                    real-time progress
                  </span>
                </div>

                <div className="space-y-2">
                  {steps.map((step, idx) => {
                    const isCompleted = percentage >= step.doneAt || isReady;
                    const isCurrent = !isCompleted && idx === activeStepIndex;
                    const StepIcon = step.icon || Sparkles;

                    return (
                      <React.Fragment key={idx}>
                        <div
                          className={`flex items-center gap-3.5 rounded-xl p-3 border transition-colors ${
                            isCompleted
                              ? 'bg-emerald-500/[0.06] border-emerald-500/20'
                              : isCurrent
                              ? 'bg-orange-500/10 border-orange-500/40'
                              : 'bg-zinc-950/50 border-zinc-800/60'
                          }`}
                        >
                          <div
                            className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border ${
                              isCompleted
                                ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-400'
                                : isCurrent
                                ? 'bg-orange-500/20 border-orange-500 text-orange-400'
                                : 'bg-zinc-900 border-zinc-800 text-zinc-500'
                            }`}
                          >
                            {isCompleted ? <Check size={15} strokeWidth={2.5} /> : <StepIcon size={15} />}
                          </div>

                          <div className="min-w-0 flex-1">
                            <div className="flex items-center justify-between gap-2">
                              <span
                                className={`text-sm font-semibold ${
                                  isCompleted
                                    ? 'text-zinc-200'
                                    : isCurrent
                                    ? 'text-white'
                                    : 'text-zinc-500'
                                }`}
                              >
                                {step.shortLabel}
                              </span>
                              <span
                                className={`text-xs font-medium ${
                                  isCompleted
                                    ? 'text-emerald-400'
                                    : isCurrent
                                    ? 'text-orange-400'
                                    : 'text-zinc-600'
                                }`}
                              >
                                {isCompleted ? 'Done' : isCurrent ? 'In progress' : 'Pending'}
                              </span>
                            </div>
                            <p className="text-xs text-zinc-400 mt-0.5 truncate">
                              {step.label}
                            </p>
                          </div>
                        </div>

                        {idx < steps.length - 1 && (
                          <div className="flex justify-center py-0.5">
                            <ChevronDown
                              size={14}
                              className={
                                isCompleted
                                  ? 'text-emerald-400'
                                  : isCurrent
                                  ? 'text-orange-400 animate-bounce'
                                  : 'text-zinc-700'
                              }
                            />
                          </div>
                        )}
                      </React.Fragment>
                    );
                  })}
                </div>
              </div>

              {/* Creator Tip Card with Handwritten Accent */}
              <div
                style={{ backgroundColor: '#11131A' }}
                className="rounded-2xl border border-zinc-800 bg-zinc-900 p-5 space-y-2"
              >
                <div className="flex items-center justify-between">
                  <span
                    style={{ fontFamily: 'var(--font-handwritten), Caveat, cursive' }}
                    className="inline-flex items-center gap-1.5 text-xl text-amber-300 leading-none"
                  >
                    <Sparkles size={14} className="text-orange-400" />
                    <span>Creator Tip · {ENGINE_CREATOR_TIPS[currentTipIdx]?.kicker.toLowerCase()}</span>
                  </span>
                  <span className="text-xs font-mono text-zinc-500">
                    {currentTipIdx + 1}/{ENGINE_CREATOR_TIPS.length}
                  </span>
                </div>
                <p className="text-xs sm:text-sm text-zinc-300 leading-relaxed">
                  &ldquo;{ENGINE_CREATOR_TIPS[currentTipIdx]?.tip}&rdquo;
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ── MULTI-CLIPS GRID (WHEN MODE HAS CLIPS E.G. LONG VIDEO CLIPS) ── */}
      {status.clips && status.clips.length > 0 && (
        <div className="relative z-10 rounded-2xl border border-white/[0.08] bg-[#11141C] p-5 space-y-3">
          <div className="flex items-center justify-between text-xs font-semibold text-zinc-300">
            <span className="flex items-center gap-2">
              <Film size={14} className="text-orange-400" />
              <span>Extracted Clips ({status.clips.length})</span>
            </span>
            <span className="text-emerald-400">
              {status.clips.filter((c) => c.status === 'done').length} / {status.clips.length} Ready
            </span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 max-h-56 overflow-y-auto pr-1">
            {status.clips.map((clip, idx) => (
              <div
                key={clip.renderId || idx}
                className="rounded-xl border border-white/[0.06] bg-black/30 p-3 flex items-center justify-between gap-3 text-xs"
              >
                <div className="min-w-0">
                  <p className="font-semibold text-white truncate">{clip.title || `Clip ${idx + 1}`}</p>
                  <p className="text-[11px] text-zinc-400 mt-0.5">
                    {clip.durationSeconds ? `${Math.round(clip.durationSeconds)}s` : 'Clip'}
                  </p>
                </div>
                {clip.outputFile || clip.outputUrl ? (
                  <button
                    type="button"
                    onClick={() => handleClaimDownload(clip.outputFile || clip.outputUrl!, `clip-${idx + 1}.mp4`)}
                    disabled={isDownloading}
                    className="px-3 py-1.5 rounded-lg bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 hover:bg-emerald-500/25 text-[11px] font-semibold inline-flex items-center gap-1 transition disabled:opacity-50 cursor-pointer"
                  >
                    <Download size={12} />
                    <span>Download</span>
                  </button>
                ) : (
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-medium bg-amber-500/10 text-amber-300 border border-amber-500/30">
                    {clip.status || 'rendering'}
                  </span>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ── ACTIONS AREA (WHEN READY) ── */}
      {isReady && status.outputFile ? (
        <div className="relative z-10 space-y-4">
          <div className="flex flex-col sm:flex-row gap-3">
            <button
              type="button"
              onClick={() =>
                handleClaimDownload(
                  status.outputFile!,
                  mode === 'audioClean' ? 'itnavideo-clean-studio-audio.mp3' : `itnavideo-${mode || 'video'}.mp4`
                )
              }
              disabled={isDownloading}
              className="flex-1 py-3.5 rounded-2xl bg-orange-600 hover:bg-orange-500 text-white font-semibold text-sm transition-colors flex items-center justify-center gap-2 shadow-lg shadow-orange-600/25 cursor-pointer disabled:opacity-50"
            >
              {isDownloading ? (
                <>
                  <div className="h-4 w-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  <span>Downloading...</span>
                </>
              ) : (
                <>
                  <Download size={17} />
                  <span>{mode === 'audioClean' ? 'Download Audio' : 'Download Video'}</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => {
                if (status.outputFile) {
                  navigator.clipboard.writeText(status.outputFile);
                  setCopiedLink(true);
                  setTimeout(() => setCopiedLink(false), 2500);
                }
              }}
              className="sm:w-auto px-5 py-3.5 rounded-2xl border border-white/10 bg-white/[0.04] hover:bg-white/[0.08] text-zinc-200 font-semibold text-xs transition-colors flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap"
            >
              {copiedLink ? <Check size={15} className="text-emerald-400" /> : <Copy size={15} />}
              <span>{copiedLink ? 'Link Copied' : 'Copy Link'}</span>
            </button>

            <button
              type="button"
              onClick={() => setShowQrModal(true)}
              className="sm:w-auto px-5 py-3.5 rounded-2xl border border-white/10 bg-white/[0.04] hover:bg-white/[0.08] text-zinc-200 font-semibold text-xs transition-colors flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap"
              title="Scan QR code to download on mobile"
            >
              <Smartphone size={15} className="text-orange-400" />
              <span>Send to Phone</span>
            </button>

            <button
              type="button"
              onClick={() => setShowFeedbackModal(true)}
              className="sm:w-auto px-5 py-3.5 rounded-2xl border border-white/10 bg-white/[0.04] hover:bg-white/[0.08] text-zinc-200 font-semibold text-xs transition-colors flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap"
            >
              <MessageSquareHeart size={15} className="text-orange-400" />
              <span>Feedback</span>
            </button>

            <button
              type="button"
              onClick={onReset}
              className="sm:w-auto px-5 py-3.5 rounded-2xl border border-white/10 bg-white/[0.04] hover:bg-white/[0.08] text-white font-semibold text-xs transition-colors flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap"
            >
              <RotateCcw size={14} />
              <span>Create Another</span>
            </button>
          </div>

          {/* YouTube Launch Kit (Titles, Chapters Description, SEO Tags) */}
          <div className="rounded-2xl border border-white/[0.08] bg-[#11141C] overflow-hidden">
            <button
              type="button"
              onClick={() => {
                const nextState = !showSocialCopy;
                setShowSocialCopy(nextState);
                if (nextState && !youtubeMetadata) {
                  fetchYouTubeMetadata();
                }
              }}
              className="w-full p-4 flex items-center justify-between text-xs font-semibold text-zinc-200 hover:bg-white/[0.03] transition-colors cursor-pointer"
            >
              <span className="flex items-center gap-2">
                <Sparkles size={15} className="text-orange-400" />
                <span className="font-semibold text-white">YouTube Launch Kit (Titles, Chapters &amp; Tags)</span>
              </span>
              <div className="flex items-center gap-2 text-zinc-400">
                {showSocialCopy ? <ChevronUp size={15} /> : <ChevronDown size={15} />}
              </div>
            </button>

            {showSocialCopy && (
              <div className="p-4 pt-1 space-y-4 border-t border-white/[0.06]">
                {/* 1. Viral Titles */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-[11px] font-semibold text-zinc-400">
                    <span className="text-zinc-300 flex items-center gap-1.5">
                      <span className="h-2 w-2 rounded-full bg-orange-500" />
                      Suggested Titles
                    </span>
                  </div>

                  <div className="space-y-1.5">
                    {(youtubeMetadata?.viralTitles || [displayTitle]).map((titleOpt, tIdx) => (
                      <div
                        key={tIdx}
                        className="flex items-center justify-between gap-3 bg-[#080A0F] border border-white/[0.08] rounded-xl px-3.5 py-2.5 text-xs text-white"
                      >
                        <span className="font-medium truncate flex-1">{titleOpt}</span>
                        <button
                          type="button"
                          onClick={() => handleCopySpecificTitle(titleOpt, tIdx)}
                          className="shrink-0 px-2.5 py-1 rounded-lg bg-white/5 hover:bg-orange-500/20 text-orange-400 border border-white/10 flex items-center gap-1 text-[10px] font-semibold transition cursor-pointer"
                        >
                          {copiedTitleIdx === tIdx ? <Check size={11} /> : <Copy size={11} />}
                          <span>{copiedTitleIdx === tIdx ? 'Copied' : 'Copy'}</span>
                        </button>
                      </div>
                    ))}
                  </div>
                </div>

                {/* 2. Structured Description with Chapters */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-[11px] font-semibold text-zinc-400">
                    <span className="text-zinc-300 flex items-center gap-1.5">
                      <span className="h-2 w-2 rounded-full bg-emerald-400" />
                      Description &amp; Timestamps
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        const descToCopy = youtubeMetadata?.description || autoGeneratedDesc;
                        navigator.clipboard.writeText(descToCopy);
                        setCopiedDesc(true);
                        setTimeout(() => setCopiedDesc(false), 2000);
                      }}
                      className="px-2.5 py-1 rounded-lg bg-white/5 hover:bg-emerald-500/20 text-emerald-400 border border-white/10 flex items-center gap-1 text-[10px] font-semibold transition cursor-pointer"
                    >
                      {copiedDesc ? <Check size={11} /> : <Copy size={11} />}
                      <span>{copiedDesc ? 'Copied' : 'Copy'}</span>
                    </button>
                  </div>
                  <div className="bg-[#080A0F] border border-white/[0.08] rounded-xl p-3 text-xs text-zinc-300 leading-relaxed max-h-36 overflow-y-auto whitespace-pre-wrap font-sans">
                    {youtubeMetadata?.description || autoGeneratedDesc}
                  </div>
                </div>

                {/* 3. SEO Tags Box */}
                {youtubeMetadata?.tags && youtubeMetadata.tags.length > 0 && (
                  <div className="space-y-2">
                    <div className="flex items-center justify-between text-[11px] font-semibold text-zinc-400">
                      <span className="text-zinc-300 flex items-center gap-1.5">
                        <span className="h-2 w-2 rounded-full bg-sky-400" />
                        Tags ({youtubeMetadata.tags.length})
                      </span>
                      <button
                        type="button"
                        onClick={handleCopyTags}
                        className="px-2.5 py-1 rounded-lg bg-white/5 hover:bg-sky-500/20 text-sky-400 border border-white/10 flex items-center gap-1 text-[10px] font-semibold transition cursor-pointer"
                      >
                        {copiedTags ? <Check size={11} /> : <Copy size={11} />}
                        <span>{copiedTags ? 'Copied' : 'Copy All'}</span>
                      </button>
                    </div>
                    <div className="flex flex-wrap gap-1.5 bg-[#080A0F] border border-white/[0.08] rounded-xl p-3 text-[11px] max-h-24 overflow-y-auto">
                      {youtubeMetadata.tags.map((tag, tagIdx) => (
                        <span
                          key={tagIdx}
                          className="px-2 py-0.5 rounded-md bg-white/5 border border-white/10 text-zinc-300 font-medium text-[10px]"
                        >
                          #{tag}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      ) : null}

      {/* 📲 PHONE QR CODE DOWNLOAD MODAL */}
      <PhoneQrDownloadModal
        isOpen={showQrModal}
        onClose={() => {
          setShowQrModal(false);
          setSelectedClipQrUrl(null);
        }}
        videoUrl={selectedClipQrUrl || status.outputFile || ''}
        title={status.title || 'Itnavideo Render'}
        aspectRatio={isVerticalMode ? '9:16' : '16:9'}
      />

      {/* 💬 POST-DOWNLOAD CONTEXTUAL FEEDBACK MODAL */}
      <PostDownloadFeedbackModal
        isOpen={showFeedbackModal}
        onClose={() => setShowFeedbackModal(false)}
        videoId={status.jobId || status.outputFile || 'rendered-video'}
        videoType={mode || 'generic'}
        aspectRatio={isVerticalMode ? '9:16' : '16:9'}
        durationSeconds={status.durationInSeconds}
      />

      {/* 🛑 DAILY FREE DOWNLOAD LIMIT REACHED MODAL */}
      {limitExceededModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="relative w-full max-w-md rounded-2xl bg-zinc-900 border border-amber-500/30 p-6 text-white shadow-2xl space-y-4">
            <div className="flex items-center gap-3">
              <div className="p-3 rounded-xl bg-amber-500/15 border border-amber-500/30 text-amber-400">
                <AlertCircle size={24} />
              </div>
              <div>
                <h3 className="text-base font-bold text-white">Daily Free Limit Reached (0/2)</h3>
                <p className="text-xs text-zinc-400">All 2 free video downloads used for today</p>
              </div>
            </div>

            <div className="p-3.5 rounded-xl bg-zinc-950/70 border border-white/5 space-y-2 text-xs text-zinc-300">
              <p>
                To maintain studio GPU capacity and collect quality feedback, each creator receives <span className="text-amber-400 font-semibold">2 free downloads every day</span>.
              </p>
              <div className="flex items-center justify-between pt-1 border-t border-white/5 font-mono text-[11px]">
                <span className="text-zinc-400">Next Reset:</span>
                <span className="text-emerald-400 font-bold">{limitExceededModal.resetsIn} (12:00 AM IST)</span>
              </div>
            </div>

            <p className="text-xs text-zinc-400">
              ✨ <strong className="text-zinc-200">Unlimited Studio Generation:</strong> You can continue generating, editing, and previewing videos in any studio without consuming your daily allowance.
            </p>

            <div className="flex gap-2 pt-2">
              <button
                type="button"
                onClick={() => {
                  setLimitExceededModal(null);
                  setShowFeedbackModal(true);
                }}
                className="flex-1 py-2.5 px-3 rounded-xl border border-white/10 hover:bg-white/5 text-xs font-semibold text-zinc-300 transition-colors"
              >
                Share Feedback
              </button>
              <button
                type="button"
                onClick={() => setLimitExceededModal(null)}
                className="flex-1 py-2.5 px-3 rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 text-black font-bold text-xs hover:brightness-110 transition-all"
              >
                Got It
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
```


### File: `UILibrary/VideoNarrationInput.tsx` (658 lines)

```tsx
"use client";

import React, { useEffect, useRef, useState } from "react";
import { EditorialTranscriptPanel } from "@/components/dashboard";
import {
  AlertCircle,
  ArrowRight,
  Check,
  CheckCheck,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Copy,
  Edit3,
  FileText,
  Mic,
  Pause,
  Play,
  RefreshCw,
  Save,
  Sparkles,
  Square,
  Trash2,
  Upload,
  Volume2,
  VolumeX,
} from "lucide-react";

export interface VideoNarrationInputProps {
  /** Optional video title / topic */
  topicTitle?: string;
  onTopicTitleChange?: (title: string) => void;
  showTitleInput?: boolean;

  /** Active audio/video file */
  selectedFile: File | null;
  hasNarrationSource: boolean;
  audioDurationSec: number;
  wasAudioTrimmed?: boolean;
  originalAudioDurationSec?: number;
  maxDurationLabel?: string; // e.g. "5:00" or "90s"
  allowOverLimitAutoTrim?: boolean;
  readyLabel?: string; // e.g. "Ready for 16:9 Cinema" or "Ready for 9:16 Short"
  aspectRatio?: "16:9" | "9:16";

  /** Upload & Record handlers */
  onTriggerFileBrowse: () => void;
  onDropFile: (e: React.DragEvent<HTMLElement>) => void;
  onRecordedFile?: (file: File) => void;
  onReplaceSource: () => void;
  onClearSource: () => void;

  /** Audio waveform playback */
  isPlayingAudio: boolean;
  audioCurrentTime: number;
  audioPlaybackRate: 1 | 1.5;
  isAudioMuted: boolean;
  onTogglePlayAudio: () => void;
  onSkipAudio: (deltaSec: number) => void;
  onTogglePlaybackRate: () => void;
  onToggleMuteAudio: () => void;
  onWaveformSeek: (ratio: number) => void;

  /** Planning & error states */
  isPlanning?: boolean;
  planningMessage?: string;
  planningError?: string | null;
  onRetryPlanning?: () => void;
  onClearPlanningError?: () => void;

  /** Transcript review & editing */
  transcriptText: string;
  editableTranscript: string;
  onEditableTranscriptChange: (text: string) => void;
  hasSceneBlueprint?: boolean;
  isReplanningFromTranscript?: boolean;
  transcriptSavedFeedback?: boolean;
  transcriptReplanError?: string | null;
  onSaveEditedTranscript: () => void;
  onApplyAndReplanTranscript?: () => void;

  formatSec: (sec: number) => string;
}

/**
 * Shared, studio-agnostic Audio/Video Upload, Voice Recorder,
 * Waveform Scrubber & Transcript Editor.
 */
export function VideoNarrationInput({
  topicTitle = "",
  onTopicTitleChange,
  showTitleInput = true,
  selectedFile,
  hasNarrationSource,
  audioDurationSec,
  wasAudioTrimmed = false,
  originalAudioDurationSec = 0,
  maxDurationLabel = "5:00",
  allowOverLimitAutoTrim = true,
  readyLabel,
  aspectRatio = "16:9",
  onTriggerFileBrowse,
  onDropFile,
  onRecordedFile,
  onReplaceSource,
  onClearSource,
  isPlayingAudio,
  audioCurrentTime,
  audioPlaybackRate,
  isAudioMuted,
  onTogglePlayAudio,
  onSkipAudio,
  onTogglePlaybackRate,
  onToggleMuteAudio,
  onWaveformSeek,
  isPlanning = false,
  planningMessage,
  planningError,
  onRetryPlanning,
  onClearPlanningError,
  transcriptText,
  editableTranscript,
  onEditableTranscriptChange,
  hasSceneBlueprint = false,
  isReplanningFromTranscript = false,
  transcriptSavedFeedback = false,
  transcriptReplanError,
  onSaveEditedTranscript,
  onApplyAndReplanTranscript,
  formatSec,
}: VideoNarrationInputProps) {
  const [inputSourceTab, setInputSourceTab] = useState<"upload" | "record">("upload");
  const [isDraggingNarration, setIsDraggingNarration] = useState(false);
  const [showTranscriptEditor, setShowTranscriptEditor] = useState(false);
  const [copiedTranscript, setCopiedTranscript] = useState(false);

  // In-browser voice recording state
  const [isRecording, setIsRecording] = useState(false);
  const [recordingSec, setRecordingSec] = useState(0);
  const [recordingError, setRecordingError] = useState<string | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const recordingChunksRef = useRef<Blob[]>([]);
  const recordingTimerRef = useRef<number | null>(null);

  const cleanupRecording = () => {
    if (recordingTimerRef.current) {
      window.clearInterval(recordingTimerRef.current);
      recordingTimerRef.current = null;
    }
    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach((track) => track.stop());
      mediaStreamRef.current = null;
    }
  };

  useEffect(() => {
    return () => {
      if (mediaRecorderRef.current && mediaRecorderRef.current.state !== "inactive") {
        mediaRecorderRef.current.stop();
      }
      cleanupRecording();
    };
  }, []);

  const startVoiceRecording = async () => {
    setRecordingError(null);
    if (!navigator?.mediaDevices?.getUserMedia || typeof MediaRecorder === "undefined") {
      setRecordingError("Microphone recording is not supported in this browser.");
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      mediaStreamRef.current = stream;
      recordingChunksRef.current = [];

      const mimeType = MediaRecorder.isTypeSupported("audio/webm;codecs=opus")
        ? "audio/webm;codecs=opus"
        : MediaRecorder.isTypeSupported("audio/webm")
          ? "audio/webm"
          : "";

      const recorder = mimeType ? new MediaRecorder(stream, { mimeType }) : new MediaRecorder(stream);
      mediaRecorderRef.current = recorder;

      recorder.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) {
          recordingChunksRef.current.push(ev.data);
        }
      };

      recorder.onstop = () => {
        cleanupRecording();
        setIsRecording(false);
        const cleanMime = (recorder.mimeType || "audio/webm").split(";")[0].trim() || "audio/webm";
        const blob = new Blob(recordingChunksRef.current, { type: cleanMime });
        if (blob.size > 0 && onRecordedFile) {
          const ext = cleanMime.includes("mp4") ? "m4a" : "webm";
          const file = new File([blob], `voice-recording-${Date.now()}.${ext}`, {
            type: cleanMime,
          });
          onRecordedFile(file);
        }
      };

      recorder.start(250);
      setRecordingSec(0);
      setIsRecording(true);
      recordingTimerRef.current = window.setInterval(() => {
        setRecordingSec((prev) => prev + 1);
      }, 1000);
    } catch (err) {
      cleanupRecording();
      setIsRecording(false);
      setRecordingError(
        err instanceof Error ? err.message : "Could not access microphone. Please allow mic permission."
      );
    }
  };

  const stopVoiceRecording = () => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== "inactive") {
      mediaRecorderRef.current.stop();
    } else {
      cleanupRecording();
      setIsRecording(false);
    }
  };

  const resolvedReadyLabel =
    readyLabel || (aspectRatio === "9:16" ? "Ready for 9:16 Short" : "Ready for 16:9 Cinema");

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      {/* Optional Video Title */}
      {showTitleInput && onTopicTitleChange && (
        <div className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="space-y-0.5 shrink-0">
            <label
              htmlFor="studio-video-title"
              className="text-xs font-black uppercase tracking-wider text-slate-800 flex items-center gap-1.5"
            >
              <Edit3 size={13} className="text-orange-500" />
              <span>Video Title</span>
              <span className="text-[10px] font-bold lowercase text-slate-400 font-sans">(optional)</span>
            </label>
            <p className="text-[11px] text-slate-500">Used to name your video and guide scene visuals</p>
          </div>
          <input
            id="studio-video-title"
            type="text"
            value={topicTitle}
            onChange={(e) => onTopicTitleChange(e.target.value)}
            placeholder="e.g., How to Build Better Habits"
            maxLength={120}
            className="w-full sm:max-w-md px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-xs sm:text-sm font-bold text-slate-900 placeholder:text-slate-400 focus:bg-white focus:border-orange-500 focus:outline-none transition"
          />
        </div>
      )}

      {!hasNarrationSource ? (
        <div className="rounded-3xl border border-slate-200 bg-white p-4 sm:p-10 shadow-sm relative overflow-hidden group space-y-5">
          {/* Source Mode Toggle */}
          <div className="flex items-center justify-center relative z-10">
            <div className="inline-flex items-center p-1 rounded-2xl bg-slate-100 border border-slate-200 shadow-2xs">
              <button
                type="button"
                onClick={() => setInputSourceTab("upload")}
                className={`px-4 py-2 rounded-xl text-xs font-black transition cursor-pointer flex items-center gap-1.5 ${
                  inputSourceTab === "upload"
                    ? "bg-white text-orange-600 shadow-xs"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                <Upload size={13} />
                <span>Upload Audio / Video</span>
              </button>
              {onRecordedFile && (
                <button
                  type="button"
                  onClick={() => setInputSourceTab("record")}
                  className={`px-4 py-2 rounded-xl text-xs font-black transition cursor-pointer flex items-center gap-1.5 ${
                    inputSourceTab === "record"
                      ? "bg-white text-orange-600 shadow-xs"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  <Mic size={13} />
                  <span>Record Voice</span>
                </button>
              )}
            </div>
          </div>

          {inputSourceTab === "record" && onRecordedFile ? (
            <div className="py-10 sm:py-14 px-4 sm:px-8 border-2 border-dashed border-slate-300 rounded-3xl bg-slate-50/70 flex flex-col items-center justify-center gap-5 relative z-10">
              <div className="text-center space-y-1.5 max-w-md">
                <h2 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
                  Record Voiceover Directly
                </h2>
                <p className="text-xs sm:text-sm text-slate-500 font-medium">
                  Speak directly into your microphone (up to {maxDurationLabel}). We automatically upload, transcribe, and generate your {aspectRatio} scenes.
                </p>
              </div>

              <div className="flex flex-col items-center gap-3">
                {!isRecording ? (
                  <button
                    type="button"
                    onClick={() => void startVoiceRecording()}
                    disabled={isPlanning}
                    className="inline-flex items-center gap-2.5 px-7 py-3.5 rounded-2xl bg-gradient-to-r from-orange-600 to-amber-500 hover:from-orange-500 hover:to-amber-600 text-white text-sm font-black shadow-lg shadow-orange-500/25 active:scale-95 transition cursor-pointer disabled:opacity-50"
                  >
                    <Mic size={16} />
                    <span>Start Recording</span>
                  </button>
                ) : (
                  <div className="flex flex-col items-center gap-3">
                    <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-rose-50 border border-rose-200 text-rose-700 text-xs font-black">
                      <span className="h-2.5 w-2.5 rounded-full bg-rose-600 animate-pulse" />
                      <span>Recording • {formatSec(recordingSec)}</span>
                    </div>
                    <button
                      type="button"
                      onClick={stopVoiceRecording}
                      className="inline-flex items-center gap-2 px-7 py-3.5 rounded-2xl bg-slate-900 hover:bg-slate-800 text-white text-sm font-black shadow-lg active:scale-95 transition cursor-pointer"
                    >
                      <Square size={14} className="fill-white" />
                      <span>Stop &amp; Use Recording</span>
                    </button>
                  </div>
                )}
              </div>

              {recordingError && (
                <div className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-rose-50 border border-rose-200 text-xs font-bold text-rose-700">
                  <AlertCircle size={14} />
                  <span>{recordingError}</span>
                </div>
              )}
            </div>
          ) : (
            <>
              <div className="absolute -top-24 -right-24 w-48 h-48 bg-gradient-to-br from-orange-500/10 via-amber-500/10 to-transparent rounded-full blur-2xl pointer-events-none" />
              <button
                type="button"
                onClick={onTriggerFileBrowse}
                onDragOver={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  setIsDraggingNarration(true);
                }}
                onDragLeave={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  setIsDraggingNarration(false);
                }}
                onDrop={(e) => {
                  setIsDraggingNarration(false);
                  onDropFile(e);
                }}
                className={`w-full py-12 sm:py-20 md:py-24 border-2 border-dashed rounded-3xl transition-all duration-300 flex flex-col items-center justify-center gap-4 sm:gap-5 cursor-pointer group relative z-10 ${
                  isDraggingNarration
                    ? "border-orange-500 bg-orange-50/40 scale-[1.01] shadow-md"
                    : "border-slate-300 hover:border-orange-500 bg-slate-50/70 hover:bg-orange-50/20"
                }`}
              >
                <div className="relative">
                  <div className="absolute -inset-3 bg-gradient-to-tr from-orange-500/20 via-amber-500/25 to-orange-500/20 rounded-3xl blur-xl opacity-75 group-hover:opacity-100 group-hover:scale-110 transition duration-500" />
                  <div className="relative h-18 w-18 sm:h-24 sm:w-24 rounded-2xl sm:rounded-3xl bg-gradient-to-br from-orange-500 via-amber-500 to-orange-600 p-0.5 shadow-xl shadow-orange-500/25 group-hover:scale-105 group-hover:shadow-orange-500/40 transition-all duration-300">
                    <div className="w-full h-full rounded-[14px] sm:rounded-[22px] bg-gradient-to-b from-white/15 to-transparent flex items-center justify-center relative overflow-hidden">
                      <div className="absolute inset-0 flex items-center justify-center gap-1 sm:gap-1.5 opacity-25 pointer-events-none">
                        <span className="w-1 h-5 sm:h-7 bg-white rounded-full animate-pulse" style={{ animationDelay: "0ms" }} />
                        <span className="w-1 h-8 sm:h-11 bg-white rounded-full animate-pulse" style={{ animationDelay: "150ms" }} />
                        <span className="w-1 h-12 sm:h-16 bg-white rounded-full animate-pulse" style={{ animationDelay: "300ms" }} />
                        <span className="w-1 h-9 sm:h-12 bg-white rounded-full animate-pulse" style={{ animationDelay: "450ms" }} />
                        <span className="w-1 h-6 sm:h-8 bg-white rounded-full animate-pulse" style={{ animationDelay: "600ms" }} />
                      </div>
                      <div className="relative z-10 text-white flex items-center justify-center">
                        <Mic size={34} className="sm:hidden drop-shadow-md" strokeWidth={2.4} />
                        <Mic size={44} className="hidden sm:block drop-shadow-md" strokeWidth={2.4} />
                      </div>
                      <div className="absolute bottom-1 right-1 sm:bottom-2 sm:right-2 h-6 w-6 sm:h-7 sm:w-7 rounded-full bg-white text-orange-600 shadow-md flex items-center justify-center border border-orange-100 group-hover:scale-110 group-hover:-translate-y-0.5 transition-transform duration-300">
                        <Upload size={12} className="sm:hidden" strokeWidth={2.6} />
                        <Upload size={14} className="hidden sm:block" strokeWidth={2.6} />
                      </div>
                    </div>
                  </div>
                </div>
                <div className="text-center px-4 space-y-1 sm:space-y-2">
                  <h2 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight group-hover:text-orange-600 transition-colors flex items-center justify-center gap-2">
                    <span>Upload Audio / Voiceover</span>
                    <ArrowRight
                      size={18}
                      className="hidden sm:inline-block text-orange-500 opacity-0 -translate-x-2 group-hover:opacity-100 group-hover:translate-x-0 transition-all duration-300"
                    />
                  </h2>
                  <p className="text-xs sm:text-sm text-slate-500 font-medium">
                    {allowOverLimitAutoTrim
                      ? `Drag & drop audio file here or tap to browse (files over ${maxDurationLabel} auto-trim to first ${maxDurationLabel})`
                      : `Drag & drop audio file here or tap to browse (up to ${maxDurationLabel} supported)`}
                  </p>
                </div>
                <div className="inline-flex items-center gap-2 px-3 sm:px-4 py-1 sm:py-1.5 rounded-full bg-white border border-slate-200 text-[11px] sm:text-xs font-semibold text-slate-600 shadow-2xs">
                  <span>
                    {allowOverLimitAutoTrim
                      ? "MP3, WAV, M4A, or MP4 • Any length accepted"
                      : `MP3, WAV, M4A, or MP4 • Max ${maxDurationLabel}`}
                  </span>
                </div>
              </button>
            </>
          )}
        </div>
      ) : (
        <div className="rounded-3xl border border-slate-200 bg-white p-4 sm:p-8 shadow-sm space-y-6">
          <div className="rounded-2xl border border-slate-200 bg-slate-50/80 p-4 sm:p-5 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <div className="h-11 w-11 rounded-xl bg-gradient-to-tr from-orange-500 to-amber-500 flex items-center justify-center text-white shadow-md shadow-orange-500/25 shrink-0">
                  <CheckCircle2 size={20} />
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-black text-slate-900 truncate">
                    {selectedFile?.name || "Uploaded Audio"}
                  </p>
                  <div className="flex flex-wrap items-center gap-2 mt-0.5 text-xs">
                    <span className="font-mono font-bold text-slate-700">
                      {formatSec(audioDurationSec)}
                    </span>
                    <span className="text-slate-300">•</span>
                    <span className="text-emerald-600 font-extrabold flex items-center gap-1">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                      {resolvedReadyLabel}
                    </span>
                    {wasAudioTrimmed && originalAudioDurationSec > 0 && (
                      <span className="px-2 py-0.5 rounded-full bg-amber-50 border border-amber-200 text-amber-700 font-bold text-[11px]">
                        Original {formatSec(originalAudioDurationSec)} → First {maxDurationLabel} used
                      </span>
                    )}
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={onReplaceSource}
                  className="px-3 py-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-100 text-xs font-bold text-slate-700 transition cursor-pointer flex items-center gap-1.5"
                >
                  <RefreshCw size={12} />
                  <span>Replace</span>
                </button>
                <button
                  type="button"
                  onClick={onClearSource}
                  className="p-1.5 rounded-xl border border-red-200 bg-red-50 hover:bg-red-100 text-red-600 transition cursor-pointer"
                >
                  <Trash2 size={15} />
                </button>
              </div>
            </div>

            {/* Waveform Scrubber */}
            <div className="bg-white rounded-xl border border-slate-200 p-4 space-y-3">
              <div className="flex items-center justify-between flex-wrap gap-2 text-xs text-slate-500 font-mono">
                <div className="flex items-center gap-1.5 sm:gap-2 font-bold text-slate-800">
                  <button
                    type="button"
                    onClick={onTogglePlayAudio}
                    title={isPlayingAudio ? "Pause audio" : "Play audio"}
                    className="h-8 w-8 rounded-lg bg-gradient-to-r from-orange-500 to-amber-500 hover:from-orange-600 hover:to-amber-600 text-white flex items-center justify-center transition cursor-pointer shadow-xs shadow-orange-500/30"
                  >
                    {isPlayingAudio ? <Pause size={14} /> : <Play size={14} className="ml-0.5" />}
                  </button>
                  <button
                    type="button"
                    onClick={() => onSkipAudio(-5)}
                    title="Rewind 5 seconds"
                    className="px-2 py-1 rounded-lg border border-slate-200 hover:bg-slate-100 text-[11px] font-bold text-slate-600 transition cursor-pointer"
                  >
                    -5s
                  </button>
                  <button
                    type="button"
                    onClick={() => onSkipAudio(5)}
                    title="Forward 5 seconds"
                    className="px-2 py-1 rounded-lg border border-slate-200 hover:bg-slate-100 text-[11px] font-bold text-slate-600 transition cursor-pointer"
                  >
                    +5s
                  </button>
                  <button
                    type="button"
                    onClick={onTogglePlaybackRate}
                    title="Toggle playback speed"
                    className={`px-2 py-1 rounded-lg border text-[11px] font-bold transition cursor-pointer ${
                      audioPlaybackRate === 1.5
                        ? "border-orange-300 bg-orange-50 text-orange-700"
                        : "border-slate-200 hover:bg-slate-100 text-slate-600"
                    }`}
                  >
                    {audioPlaybackRate}x
                  </button>
                  <button
                    type="button"
                    onClick={onToggleMuteAudio}
                    title={isAudioMuted ? "Unmute" : "Mute"}
                    className="p-1.5 rounded-lg border border-slate-200 hover:bg-slate-100 text-slate-600 transition cursor-pointer"
                  >
                    {isAudioMuted ? <VolumeX size={14} /> : <Volume2 size={14} />}
                  </button>
                  {isPlayingAudio && (
                    <div className="flex items-end gap-0.5 h-3 px-1.5 py-0.5 rounded-md bg-orange-100 text-orange-600">
                      <span className="w-0.5 bg-orange-500 rounded-full animate-pulse h-2.5" />
                      <span className="w-0.5 bg-orange-500 rounded-full animate-bounce h-3" />
                      <span className="w-0.5 bg-orange-500 rounded-full animate-pulse h-2" />
                    </div>
                  )}
                  <span className="ml-1">{formatSec(audioCurrentTime)}</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="hidden sm:inline font-sans text-[11px] font-semibold text-slate-400">
                    Tap waveform to scrub
                  </span>
                  <span>{formatSec(audioDurationSec)}</span>
                </div>
              </div>

              {(() => {
                const currentProgress =
                  audioDurationSec > 0 ? Math.min(1, Math.max(0, audioCurrentTime / audioDurationSec)) : 0;
                const totalBars = 140;
                const svgWidth = totalBars * 4;
                const svgHeight = 56;
                const midY = svgHeight / 2;
                const bars = Array.from({ length: totalBars }, (_, i) => {
                  const phrase = Math.max(0.15, Math.sin(i * 0.14) * 0.5 + 0.55);
                  const syllable = Math.abs(Math.sin(i * 0.63 + 0.7) * Math.cos(i * 0.29));
                  const microPause = i % 27 >= 23 && i % 27 <= 25 ? 0.18 : 1;
                  const amp = Math.min(0.95, Math.max(0.12, (0.22 + syllable * 0.78) * phrase * microPause));
                  return Math.round(amp * (svgHeight - 8));
                });
                return (
                  <div
                    onClick={(e) => {
                      const rect = e.currentTarget.getBoundingClientRect();
                      const ratio = Math.min(1, Math.max(0, (e.clientX - rect.left) / rect.width));
                      onWaveformSeek(ratio);
                    }}
                    className="relative h-14 w-full px-2 rounded-xl bg-slate-50/90 border border-slate-200/80 flex items-center cursor-pointer overflow-hidden select-none group"
                  >
                    <svg viewBox={`0 0 ${svgWidth} ${svgHeight}`} preserveAspectRatio="none" className="w-full h-11 overflow-visible">
                      <defs>
                        <linearGradient id="narrationWavePlayed" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stopColor="#F59E0B" />
                          <stop offset="50%" stopColor="#EA580C" />
                          <stop offset="100%" stopColor="#F59E0B" />
                        </linearGradient>
                        <clipPath id="narrationPlayedClip">
                          <rect x="0" y="0" width={currentProgress * svgWidth} height={svgHeight} />
                        </clipPath>
                      </defs>
                      <g fill="#CBD5E1" className="group-hover:fill-slate-400 transition-colors">
                        {bars.map((h, i) => (
                          <rect key={i} x={i * 4} y={midY - h / 2} width="2.4" height={h} rx="1.2" />
                        ))}
                      </g>
                      <g fill="url(#narrationWavePlayed)" clipPath="url(#narrationPlayedClip)">
                        {bars.map((h, i) => (
                          <rect key={i} x={i * 4} y={midY - h / 2} width="2.4" height={h} rx="1.2" />
                        ))}
                      </g>
                      <line
                        x1={currentProgress * svgWidth}
                        y1="2"
                        x2={currentProgress * svgWidth}
                        y2={svgHeight - 2}
                        stroke="#EA580C"
                        strokeWidth="2.5"
                        strokeLinecap="round"
                      />
                    </svg>
                  </div>
                );
              })()}
            </div>
          </div>
        </div>
      )}

      {/* Planning or Error Banner */}
      {isPlanning && (
        <div className="rounded-2xl border border-orange-200 bg-orange-50/70 p-4 flex items-center gap-3 text-sm font-bold text-slate-800 shadow-xs animate-pulse">
          <Sparkles size={18} className="animate-spin text-orange-500" />
          <span>{planningMessage || `Transcribing speech and structuring ${aspectRatio} visual scene beats...`}</span>
        </div>
      )}

      {planningError && (
        <div className="rounded-2xl border border-red-200 bg-red-50 p-4 flex flex-wrap items-center justify-between gap-3 text-red-800 text-sm font-bold shadow-xs">
          <div className="flex items-center gap-2.5 min-w-0">
            <AlertCircle size={18} className="text-red-500 shrink-0" />
            <div className="min-w-0">
              <div>{planningError}</div>
              <div className="text-[11px] font-medium text-red-600 mt-0.5">
                No credits were used. You can safely retry.
              </div>
            </div>
          </div>
          <div className="flex items-center gap-2.5 shrink-0">
            {onRetryPlanning && (
              <button
                type="button"
                onClick={onRetryPlanning}
                disabled={isPlanning}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-black transition cursor-pointer shadow-xs disabled:opacity-50"
              >
                <RefreshCw size={12} />
                <span>Retry</span>
              </button>
            )}
            {onClearPlanningError && (
              <button
                type="button"
                onClick={onClearPlanningError}
                className="text-xs text-red-600 hover:text-red-800 underline font-semibold cursor-pointer"
              >
                Dismiss
              </button>
            )}
          </div>
        </div>
      )}

      {/* Generated Editorial Paragraph Transcription Card (Visible Immediately Below Upload) */}
      {(transcriptText || editableTranscript) && (
        <EditorialTranscriptPanel
          transcript={editableTranscript || transcriptText}
          onTranscriptChange={(next) => onEditableTranscriptChange(next)}
          error={transcriptReplanError || null}
          onReset={() => onEditableTranscriptChange(transcriptText)}
          onGenerateAiJson={
            !isPlanning && Boolean((editableTranscript || transcriptText).trim()) && onApplyAndReplanTranscript
              ? () => onApplyAndReplanTranscript()
              : undefined
          }
          isGeneratingAiJson={isReplanningFromTranscript}
          aiJsonButtonLabel="Continue"
          isAiJsonReady={hasSceneBlueprint && editableTranscript.trim() === transcriptText.trim()}
          aiJsonReadyLabel="AI Scene JSON Synced"
          title="Generated Transcription"
          subtitle="Read paragraph by paragraph and fix any words or names before AI builds your scenes"
        />
      )}
    </div>
  );
}

```


### File: `UILibrary/BackgroundMusic.tsx` (636 lines)

```tsx
"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  Check,
  CheckCircle2,
  Music,
  Play,
  Sliders,
  Upload,
  UploadCloud,
  VolumeX,
} from "lucide-react";
import { BGM_CATALOG } from "@/Media/audio/s3AudioCatalog";
import { toAbsoluteCloudAssetUrl } from "@/constants/itnavideoStockAssets";

export interface LibraryBgmTrack {
  id: string;
  label: string;
  category: string;
  path: string;
  desc: string;
}

// Derived from Central Creative Assets Audio Catalog (`Visual Library/engine/audio/s3AudioCatalog.ts`)
export const AWS_BGM_TRACKS: LibraryBgmTrack[] = [
  ...(BGM_CATALOG || []).map((item) => ({
    id: item.id,
    label: item.title,
    category: item.category || item.mood || "Music",
    path: item.url,
    desc: item.description || item.tags.join(", "),
  })),
  { id: "none", label: "No Background Music", category: "Mute", path: "none", desc: "Pure spoken narration voiceover only" },
];

export const ITNAVIDEO_LIBRARY_BGM = AWS_BGM_TRACKS;

// Cloud Media Library Resolver for BGM audio playback (16:9 -> GCS, 9:16 -> AWS S3)
export const getBgmTrackAudioUrl = (
  input?: string | LibraryBgmTrack | { path?: string } | null,
  aspectRatio: "16:9" | "9:16" = "9:16"
): string => {
  if (!input) return '';
  const resolvedPath = typeof input === 'object' && input !== null ? (input as any).path : input;
  if (!resolvedPath || typeof resolvedPath !== 'string' || resolvedPath === 'none') return '';
  if (resolvedPath.startsWith('blob:') || resolvedPath.startsWith('data:')) return resolvedPath;
  return toAbsoluteCloudAssetUrl(resolvedPath, aspectRatio);
};

export interface BackgroundMusicProps {
  enabled: boolean;
  onEnabledChange: (enabled: boolean) => void;
  sourceMode: "library" | "custom";
  onSourceModeChange: (mode: "library" | "custom") => void;
  selectedTrackId: string;
  onSelectTrack: (trackId: string, audioUrl: string) => void;
  volume: number; // 0 - 100
  onVolumeChange: (volume: number) => void;
  customUrl: string;
  customName: string;
  onCustomUpload: (file: File) => void;
  onClearCustom: () => void;
  aspectRatio?: "16:9" | "9:16";
}

/**
 * Shared, studio-agnostic Background Music & Soundtrack Picker (Library, Custom Upload, or No Music).
 */
export function BackgroundMusic({
  enabled,
  onEnabledChange,
  sourceMode,
  onSourceModeChange,
  selectedTrackId,
  onSelectTrack,
  volume,
  onVolumeChange,
  customUrl,
  customName,
  onCustomUpload,
  onClearCustom,
  aspectRatio = "9:16",
}: BackgroundMusicProps) {
  const [playingPreview, setPlayingPreview] = useState<string | null>(null);
  const [moodFilter, setMoodFilter] = useState<string>("all");
  const [isDragging, setIsDragging] = useState(false);

  const bgmInputRef = useRef<HTMLInputElement>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.volume = Math.max(0.05, Math.min(1, volume / 100));
    }
  }, [volume]);

  const filteredTracks = useMemo(() => {
    const q = moodFilter.toLowerCase();
    return AWS_BGM_TRACKS.filter(
      (t) => q === "all" || t.category.toLowerCase() === q || t.id === "none"
    );
  }, [moodFilter]);

  const activeLibraryTrack =
    AWS_BGM_TRACKS.find((t) => t.id === selectedTrackId) || AWS_BGM_TRACKS[0];
  const isLibraryTrackPlaying = playingPreview === activeLibraryTrack.id;

  const stopPreview = () => {
    if (audioRef.current) {
      audioRef.current.pause();
    }
    setPlayingPreview(null);
  };

  const togglePlayTrack = (track: LibraryBgmTrack) => {
    if (track.id === "none") {
      stopPreview();
      return;
    }
    const audioUrl = getBgmTrackAudioUrl(track, aspectRatio);
    if (playingPreview === track.id) {
      stopPreview();
    } else if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.src = audioUrl;
      audioRef.current.volume = Math.max(0.05, volume / 100);
      audioRef.current
        .play()
        .then(() => setPlayingPreview(track.id))
        .catch(() => setPlayingPreview(null));
    }
  };

  const togglePlayCustom = () => {
    if (!customUrl) return;
    if (playingPreview === "custom") {
      stopPreview();
    } else if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.src = customUrl;
      audioRef.current.volume = Math.max(0.05, volume / 100);
      audioRef.current
        .play()
        .then(() => setPlayingPreview("custom"))
        .catch(() => setPlayingPreview(null));
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) onCustomUpload(file);
  };

  const handleDrop = (e: React.DragEvent<HTMLElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file && file.type.startsWith("audio/")) onCustomUpload(file);
  };

  return (
    <div className="rounded-2xl sm:rounded-3xl border border-slate-200 bg-white p-4 sm:p-8 lg:p-10 shadow-sm space-y-5 sm:space-y-8">
      <audio
        ref={audioRef}
        preload="auto"
        onEnded={() => setPlayingPreview(null)}
        className="hidden"
      />

      {/* Compact Mobile-First Header */}
      <div className="flex sm:flex-col items-center sm:text-center gap-3 sm:gap-2 max-w-xl sm:mx-auto">
        <div className="inline-flex items-center justify-center h-10 w-10 sm:h-14 sm:w-14 rounded-xl sm:rounded-2xl bg-gradient-to-br from-orange-500 via-amber-500 to-orange-600 text-white shadow-md shadow-orange-500/25 shrink-0">
          <Music size={20} className="sm:hidden" />
          <Music size={26} className="hidden sm:block" />
        </div>
        <div className="min-w-0">
          <h2 className="text-base sm:text-2xl font-black text-slate-900 tracking-tight">
            Background Music
          </h2>
          <p className="text-xs sm:text-sm text-slate-500 leading-snug sm:leading-relaxed">
            Pick a library track, upload your own audio, or mute music.
          </p>
        </div>
      </div>

      <div className="space-y-4 sm:space-y-6">
        <input
          ref={bgmInputRef}
          type="file"
          accept="audio/*"
          onChange={handleFileChange}
          className="hidden"
        />

        {/* Compact 3-Tab Segmented Source Selector (Single Row on Mobile) */}
        <div className="space-y-2 max-w-4xl mx-auto">
          <div className="flex items-center justify-between gap-2 px-0.5">
            <span className="text-[11px] font-black uppercase tracking-wider text-slate-700 font-mono">
              Music Source
            </span>
            <span className="text-[11px] font-bold text-orange-600 bg-orange-50 border border-orange-200 px-2.5 py-0.5 rounded-full truncate max-w-[65%]">
              {!enabled
                ? "No Music"
                : sourceMode === "custom" && customUrl
                  ? `Custom: ${customName || "Uploaded"}`
                  : activeLibraryTrack.label}
            </span>
          </div>

          <div className="grid grid-cols-3 gap-1.5 p-1 bg-slate-100 rounded-xl sm:rounded-2xl border border-slate-200">
            <button
              type="button"
              onClick={() => {
                onEnabledChange(true);
                onSourceModeChange("library");
                if (playingPreview === "custom") stopPreview();
              }}
              className={`flex items-center justify-center gap-1.5 sm:gap-2 py-2.5 px-2 sm:px-4 rounded-lg sm:rounded-xl text-xs font-extrabold transition cursor-pointer ${
                enabled && sourceMode === "library"
                  ? "bg-white text-orange-600 shadow-sm ring-1 ring-orange-500/40"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              <Music size={14} className="shrink-0" />
              <span className="truncate">Library</span>
            </button>

            <button
              type="button"
              onClick={() => {
                onEnabledChange(true);
                onSourceModeChange("custom");
                if (playingPreview && playingPreview !== "custom") stopPreview();
              }}
              className={`flex items-center justify-center gap-1.5 sm:gap-2 py-2.5 px-2 sm:px-4 rounded-lg sm:rounded-xl text-xs font-extrabold transition cursor-pointer ${
                enabled && sourceMode === "custom"
                  ? "bg-white text-orange-600 shadow-sm ring-1 ring-orange-500/40"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              <UploadCloud size={14} className="shrink-0" />
              <span className="truncate">Upload</span>
            </button>

            <button
              type="button"
              onClick={() => {
                onEnabledChange(false);
                stopPreview();
              }}
              className={`flex items-center justify-center gap-1.5 sm:gap-2 py-2.5 px-2 sm:px-4 rounded-lg sm:rounded-xl text-xs font-extrabold transition cursor-pointer ${
                !enabled
                  ? "bg-white text-slate-900 shadow-sm ring-1 ring-slate-300"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              <VolumeX size={14} className="shrink-0" />
              <span className="truncate">None</span>
            </button>
          </div>
        </div>

        {!enabled ? (
          <div className="py-10 px-6 rounded-2xl border border-dashed border-slate-200 bg-slate-50/60 text-center space-y-2 max-w-4xl mx-auto">
            <VolumeX size={24} className="mx-auto text-slate-400" />
            <p className="text-sm font-black text-slate-700">No background music selected</p>
            <p className="text-xs text-slate-500">
              Your video will be created with your voiceover narration only.
            </p>
          </div>
        ) : sourceMode === "library" ? (
          <div className="space-y-6 sm:space-y-8 animate-in fade-in duration-150">
            {/* Active Library Track Hero */}
            <div className="rounded-2xl sm:rounded-3xl border-2 border-orange-500/80 bg-gradient-to-r from-orange-50/90 via-amber-50/40 to-white p-5 sm:p-7 shadow-sm space-y-5 sm:space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-center gap-3.5 min-w-0">
                  <div className="h-11 w-11 sm:h-14 sm:w-14 rounded-2xl bg-gradient-to-br from-orange-500 via-amber-500 to-orange-600 text-white flex items-center justify-center shadow-md shadow-orange-500/25 shrink-0">
                    <Music size={22} className={isLibraryTrackPlaying ? "animate-bounce" : ""} />
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 mb-0.5">
                      <span className="text-[11px] font-black uppercase tracking-wider text-orange-600 font-mono">
                        Current Soundtrack
                      </span>
                      <span className="text-[9px] font-extrabold uppercase px-1.5 py-0.5 rounded bg-orange-100 text-orange-800 border border-orange-200">
                        {activeLibraryTrack.category}
                      </span>
                    </div>
                    <h3 className="text-base sm:text-lg font-black text-slate-900 truncate">
                      {activeLibraryTrack.label}
                    </h3>
                    <p className="text-xs text-slate-500 truncate mt-0.5">{activeLibraryTrack.desc}</p>
                  </div>
                </div>

                {activeLibraryTrack.id !== "none" && (
                  <button
                    type="button"
                    onClick={() => togglePlayTrack(activeLibraryTrack as LibraryBgmTrack)}
                    className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-white border border-slate-300 hover:border-orange-400 text-slate-800 text-xs font-bold transition shadow-xs hover:bg-orange-50 cursor-pointer self-start sm:self-auto shrink-0"
                  >
                    {isLibraryTrackPlaying ? (
                      <>
                        <div className="flex items-end gap-0.5 h-3.5">
                          <span className="w-0.5 bg-orange-500 rounded-full animate-pulse h-2.5" />
                          <span className="w-0.5 bg-orange-500 rounded-full animate-bounce h-3.5" />
                          <span className="w-0.5 bg-orange-500 rounded-full animate-pulse h-2" />
                        </div>
                        <span>Playing Preview...</span>
                      </>
                    ) : (
                      <>
                        <Play size={13} className="text-orange-500 fill-orange-500" />
                        <span>Listen Preview</span>
                      </>
                    )}
                  </button>
                )}
              </div>

              {/* Volume Slider */}
              <div className="pt-4 border-t border-orange-200/60 space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs font-bold text-slate-700">
                  <span className="flex items-center gap-2">
                    <Sliders size={14} className="text-orange-500" />
                    <span>Soundtrack Volume Level</span>
                    <span className="text-[11px] font-mono font-black text-orange-600 bg-white px-2 py-0.5 rounded-md border border-orange-200">
                      {volume}%
                    </span>
                  </span>

                  <div className="flex flex-wrap items-center gap-1.5">
                    {[
                      { label: "12% (Ideal)", val: 12 },
                      { label: "20%", val: 20 },
                      { label: "35%", val: 35 },
                    ].map((p) => (
                      <button
                        key={p.val}
                        type="button"
                        onClick={() => onVolumeChange(p.val)}
                        className={`text-[10px] font-bold px-2 py-0.5 rounded-md border transition cursor-pointer ${
                          volume === p.val
                            ? "bg-orange-500 text-white border-orange-500 shadow-2xs"
                            : "bg-white border-slate-200 text-slate-600 hover:bg-slate-50"
                        }`}
                      >
                        {p.label}
                      </button>
                    ))}
                  </div>
                </div>

                <input
                  type="range"
                  min="0"
                  max="100"
                  step="1"
                  value={volume}
                  onChange={(e) => onVolumeChange(Number(e.target.value))}
                  className="w-full h-2.5 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-orange-500"
                />
                <p className="text-[11px] text-slate-500 flex items-center gap-1.5 pt-0.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 shrink-0" />
                  <span>Automatically lowers volume during speech so narration stays crystal clear.</span>
                </p>
              </div>
            </div>

            {/* Browse Library Grid */}
            <div className="rounded-2xl sm:rounded-3xl border border-slate-200 bg-white p-5 sm:p-7 shadow-2xs space-y-4 sm:space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h3 className="text-xs font-black text-slate-900 uppercase tracking-wider font-mono">
                    Browse Soundtracks ({filteredTracks.length} Available)
                  </h3>
                  <p className="text-[11px] text-slate-400 mt-0.5">
                    Tap any track below to preview or switch background music
                  </p>
                </div>

                <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none">
                  {[
                    { id: "all", label: "All" },
                    { id: "lofi", label: "☕ Lo-Fi" },
                    { id: "cinematic", label: "🎬 Cinematic" },
                    { id: "upbeat", label: "🔥 Upbeat" },
                    { id: "tech", label: "⚡ Beats" },
                    { id: "acoustic", label: "🎸 Guitar" },
                  ].map((mood) => (
                    <button
                      key={mood.id}
                      type="button"
                      onClick={() => setMoodFilter(mood.id)}
                      className={`text-[11px] font-bold px-3 py-1.5 rounded-xl border transition cursor-pointer shrink-0 ${
                        moodFilter === mood.id
                          ? "bg-orange-500 text-white border-orange-500 shadow-xs"
                          : "bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100"
                      }`}
                    >
                      {mood.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-2.5 sm:space-y-0 sm:grid sm:grid-cols-2 sm:gap-3 sm:max-h-[380px] sm:overflow-y-auto sm:pr-1 scrollbar-thin">
                {filteredTracks.map((track) => {
                  const isSelected = selectedTrackId === track.id;
                  const isPlaying = playingPreview === track.id;
                  return (
                    <div
                      key={track.id}
                      onClick={() => {
                        onSourceModeChange("library");
                        onSelectTrack(track.id, getBgmTrackAudioUrl(track, aspectRatio));
                      }}
                      className={`p-3.5 sm:p-4 rounded-xl sm:rounded-2xl border text-left transition cursor-pointer flex items-center justify-between gap-3 ${
                        isSelected
                          ? "border-orange-500 bg-orange-50/70 text-slate-900 shadow-xs ring-1 ring-orange-500"
                          : "border-slate-200 bg-slate-50/50 hover:bg-white hover:border-slate-300 text-slate-700"
                      }`}
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          <span
                            className={`text-xs truncate ${
                              isSelected ? "text-orange-950 font-black" : "text-slate-800 font-bold"
                            }`}
                          >
                            {track.label}
                          </span>
                          <span className="text-[9px] font-extrabold uppercase px-1.5 py-0.5 rounded bg-slate-200/80 text-slate-600 shrink-0">
                            {track.category}
                          </span>
                        </div>
                        <span className="text-[11px] text-slate-500 truncate block mt-0.5">
                          {track.desc}
                        </span>
                      </div>

                      <div className="flex items-center gap-2.5 shrink-0">
                        {track.id !== "none" && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              togglePlayTrack(track);
                            }}
                            title="Listen to Preview"
                            className="h-8 w-8 rounded-xl bg-white border border-slate-200 hover:bg-slate-100 text-slate-700 transition flex items-center justify-center cursor-pointer shadow-xs"
                          >
                            {isPlaying ? (
                              <div className="flex items-end gap-0.5 h-3.5">
                                <span className="w-0.5 bg-orange-500 rounded-full animate-pulse h-2.5" />
                                <span className="w-0.5 bg-orange-500 rounded-full animate-bounce h-3.5" />
                                <span className="w-0.5 bg-orange-500 rounded-full animate-pulse h-2" />
                              </div>
                            ) : (
                              <Play size={12} className="ml-0.5 text-slate-600" />
                            )}
                          </button>
                        )}
                        {isSelected ? (
                          <CheckCircle2 size={17} className="text-orange-500 shrink-0" />
                        ) : (
                          <span className="w-4 h-4 rounded-full border border-slate-300 shrink-0" />
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        ) : (
          <div className="space-y-6 sm:space-y-8 animate-in fade-in duration-150">
            {customUrl ? (
              <div className="rounded-2xl sm:rounded-3xl border-2 border-orange-500/80 bg-gradient-to-r from-orange-50/90 via-amber-50/40 to-white p-5 sm:p-7 shadow-sm space-y-5 sm:space-y-6">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="flex items-center gap-3.5 min-w-0">
                    <div className="h-11 w-11 sm:h-14 sm:w-14 rounded-2xl bg-gradient-to-br from-orange-500 via-amber-500 to-orange-600 text-white flex items-center justify-center shadow-md shadow-orange-500/25 shrink-0">
                      <UploadCloud
                        size={24}
                        className={playingPreview === "custom" ? "animate-bounce" : ""}
                      />
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 mb-0.5">
                        <span className="text-[11px] font-black uppercase tracking-wider text-orange-600 font-mono">
                          Your Uploaded Music
                        </span>
                        <span className="text-[9px] font-extrabold uppercase px-1.5 py-0.5 rounded bg-orange-100 text-orange-800 border border-orange-200">
                          Active Soundtrack
                        </span>
                      </div>
                      <h3 className="text-base sm:text-lg font-black text-slate-900 truncate">
                        {customName || "Custom Audio File"}
                      </h3>
                      <p className="text-xs text-slate-500 truncate mt-0.5">
                        Using this file exclusively. Built-in library tracks are bypassed.
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0 self-start sm:self-auto">
                    <button
                      type="button"
                      onClick={togglePlayCustom}
                      className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-white border border-slate-300 hover:border-orange-400 text-slate-800 text-xs font-bold transition shadow-xs hover:bg-orange-50 cursor-pointer"
                    >
                      {playingPreview === "custom" ? (
                        <span>Playing Preview...</span>
                      ) : (
                        <>
                          <Play size={13} className="text-orange-500 fill-orange-500" />
                          <span>Listen Preview</span>
                        </>
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => bgmInputRef.current?.click()}
                      className="px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-bold transition cursor-pointer shadow-xs"
                    >
                      Replace
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        stopPreview();
                        onClearCustom();
                        onSourceModeChange("library");
                      }}
                      className="px-3.5 py-2.5 rounded-xl border border-red-200 bg-red-50 text-red-600 text-xs font-bold hover:bg-red-100 transition cursor-pointer"
                    >
                      Remove
                    </button>
                  </div>
                </div>

                <div className="pt-4 border-t border-orange-200/60 space-y-3">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs font-bold text-slate-700">
                    <span className="flex items-center gap-2">
                      <Sliders size={14} className="text-orange-500" />
                      <span>Custom Soundtrack Volume Level</span>
                      <span className="text-[11px] font-mono font-black text-orange-600 bg-white px-2 py-0.5 rounded-md border border-orange-200">
                        {volume}%
                      </span>
                    </span>
                    <div className="flex flex-wrap items-center gap-1.5">
                      {[
                        { label: "12% (Ideal)", val: 12 },
                        { label: "20%", val: 20 },
                        { label: "35%", val: 35 },
                      ].map((p) => (
                        <button
                          key={p.val}
                          type="button"
                          onClick={() => onVolumeChange(p.val)}
                          className={`text-[10px] font-bold px-2 py-0.5 rounded-md border transition cursor-pointer ${
                            volume === p.val
                              ? "bg-orange-500 text-white border-orange-500 shadow-2xs"
                              : "bg-white border-slate-200 text-slate-600 hover:bg-slate-50"
                          }`}
                        >
                          {p.label}
                        </button>
                      ))}
                    </div>
                  </div>
                  <input
                    type="range"
                    min="0"
                    max="100"
                    step="1"
                    value={volume}
                    onChange={(e) => onVolumeChange(Number(e.target.value))}
                    className="w-full h-2.5 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-orange-500"
                  />
                </div>
              </div>
            ) : (
              <div
                onClick={() => bgmInputRef.current?.click()}
                onDragOver={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  setIsDragging(true);
                }}
                onDragLeave={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  setIsDragging(false);
                }}
                onDrop={handleDrop}
                className={`rounded-3xl border-2 border-dashed bg-gradient-to-b from-orange-50/50 via-white to-amber-50/30 p-8 sm:p-12 text-center flex flex-col items-center justify-center gap-4 cursor-pointer transition shadow-xs group ${
                  isDragging
                    ? "border-orange-500 bg-orange-50/80 scale-[1.01] shadow-md"
                    : "border-orange-300 hover:border-orange-400 hover:bg-orange-50/60"
                }`}
              >
                <div className="h-16 w-16 sm:h-20 sm:w-20 rounded-3xl bg-white border border-orange-200 text-orange-500 flex items-center justify-center shadow-sm group-hover:scale-105 transition">
                  <UploadCloud size={32} />
                </div>
                <div className="space-y-1.5 max-w-md">
                  <h3 className="text-base sm:text-lg font-black text-slate-900">
                    Upload My Own Music
                  </h3>
                  <p className="text-xs sm:text-sm text-slate-500">
                    Drag &amp; drop your audio file here or tap anywhere to browse
                  </p>
                  <span className="inline-block text-[10px] font-extrabold uppercase px-2.5 py-0.5 rounded-full bg-white text-orange-700 border border-orange-200 font-mono shadow-2xs mt-2">
                    Supports MP3, WAV, or M4A
                  </span>
                </div>
                <button
                  type="button"
                  className="mt-2 inline-flex items-center gap-2 px-6 py-3 rounded-2xl bg-orange-600 hover:bg-orange-700 text-white text-xs font-black transition shadow-md shadow-orange-600/25 pointer-events-none"
                >
                  <Upload size={15} />
                  <span>Choose Music File</span>
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

```


### File: `UILibrary/AudioDucking.tsx` (412 lines)

```tsx
"use client";

import React, { useEffect, useRef, useState } from "react";
import { AlertCircle, Mic, Pause, Play, Sliders } from "lucide-react";
import { AWS_BGM_TRACKS, getBgmTrackAudioUrl } from "@/UILibrary/BackgroundMusic";

export type DuckingStrength = "gentle" | "balanced" | "podcast";

export interface AudioDuckingProps {
  autoDucking: boolean;
  onAutoDuckingChange: (enabled: boolean) => void;
  duckingStrength: DuckingStrength;
  onDuckingStrengthChange: (strength: DuckingStrength) => void;
  isBgmActive?: boolean;
  onGoToMusic?: () => void;
  selectedBgmTrack?: string;
  bgmSourceMode?: "library" | "custom";
  customBgmUrl?: string;
}

/**
 * Shared, studio-agnostic Dynamic Audio Ducking control with 2-track waveform visualizer
 * and live audio audition preview.
 */
export function AudioDucking({
  autoDucking,
  onAutoDuckingChange,
  duckingStrength,
  onDuckingStrengthChange,
  isBgmActive = true,
  onGoToMusic,
  selectedBgmTrack,
  bgmSourceMode = "library",
  customBgmUrl,
}: AudioDuckingProps) {
  const [isPlayingExample, setIsPlayingExample] = useState(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const timersRef = useRef<number[]>([]);

  const stopDuckingExample = () => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
    }
    setIsPlayingExample(false);
  };

  useEffect(() => {
    return () => {
      stopDuckingExample();
    };
  }, []);

  const playDuckingExample = () => {
    if (isPlayingExample) {
      stopDuckingExample();
      return;
    }
    try {
      const track = AWS_BGM_TRACKS.find((t) => t.id === selectedBgmTrack) || AWS_BGM_TRACKS[0];
      const src =
        bgmSourceMode === "custom" && customBgmUrl
          ? customBgmUrl
          : getBgmTrackAudioUrl(track);
      if (!src) return;

      if (!audioRef.current || audioRef.current.src !== src) {
        audioRef.current?.pause();
        audioRef.current = new Audio(src);
      }
      const audio = audioRef.current;
      audio.currentTime = 0;
      audio.volume = 0.4;
      setIsPlayingExample(true);

      const dipVolume = !autoDucking
        ? 0.4
        : duckingStrength === "gentle"
          ? 0.16
          : duckingStrength === "podcast"
            ? 0.03
            : 0.08;

      audio
        .play()
        .then(() => {
          timersRef.current.push(
            window.setTimeout(() => {
              if (audioRef.current) audioRef.current.volume = dipVolume;
            }, 1200)
          );
          timersRef.current.push(
            window.setTimeout(() => {
              if (audioRef.current) audioRef.current.volume = 0.4;
            }, 3000)
          );
          timersRef.current.push(
            window.setTimeout(() => {
              stopDuckingExample();
            }, 4200)
          );
        })
        .catch(() => stopDuckingExample());
    } catch {
      stopDuckingExample();
    }
  };

  const totalBars = 140;
  const svgW = totalBars * 4;
  const duckScale = !autoDucking
    ? 1
    : duckingStrength === "gentle"
      ? 0.52
      : duckingStrength === "podcast"
        ? 0.18
        : 0.34;

  const getSpeechWeight = (i: number) => {
    const t = i / totalBars;
    const p1 = Math.exp(-Math.pow((t - 0.18) / 0.11, 2));
    const p2 = Math.exp(-Math.pow((t - 0.54) / 0.13, 2));
    const p3 = Math.exp(-Math.pow((t - 0.85) / 0.09, 2));
    return Math.min(1, Math.max(0, (p1 + p2 + p3) * 1.15));
  };

  const voiceBars = Array.from({ length: totalBars }, (_, i) => {
    const w = getSpeechWeight(i);
    const syllable = Math.abs(Math.sin(i * 0.58 + 0.4) * Math.cos(i * 0.31)) * 0.75 + 0.25;
    const h = w > 0.22 ? Math.round((0.18 + w * syllable * 0.8) * 34) : 3;
    return { h, active: w > 0.22 };
  });

  const musicBars = Array.from({ length: totalBars }, (_, i) => {
    const w = getSpeechWeight(i);
    const gain = 1 - w * (1 - duckScale);
    const groove = 0.55 + 0.45 * Math.abs(Math.sin(i * 0.24 + 1.1) * Math.cos(i * 0.13));
    return Math.max(4, Math.round(groove * gain * 36));
  });

  return (
    <div className="rounded-3xl border border-slate-200 bg-white p-6 sm:p-8 lg:p-10 shadow-sm space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-5 border-b border-slate-100">
        <div className="flex items-start gap-3.5">
          <div className="h-12 w-12 rounded-2xl bg-gradient-to-br from-orange-500 via-amber-500 to-orange-600 text-white flex items-center justify-center shadow-md shadow-orange-500/25 shrink-0 mt-0.5">
            <Mic size={22} />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <h2 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
                Dynamic Audio Ducking
              </h2>
              <span className="text-[10px] font-extrabold uppercase px-2.5 py-0.5 rounded-full bg-orange-100 text-orange-800 border border-orange-200 font-mono">
                Recommended: ON
              </span>
            </div>
            <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
              Automatically lowers music when you speak so your voice stays crystal clear
            </p>
          </div>
        </div>
      </div>

      {!isBgmActive && (
        <div className="rounded-2xl border border-amber-200 bg-amber-50/80 px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 text-xs text-amber-900 font-semibold">
            <AlertCircle size={16} className="text-amber-600 shrink-0" />
            <span>
              Background music is currently turned OFF. Turn on music if you want auto-ducking to apply.
            </span>
          </div>
          {onGoToMusic && (
            <button
              type="button"
              onClick={onGoToMusic}
              className="px-3 py-1.5 rounded-xl bg-white border border-amber-300 text-amber-800 text-xs font-bold hover:bg-amber-100 transition cursor-pointer shrink-0"
            >
              Go to Music
            </button>
          )}
        </div>
      )}

      {/* Main Card */}
      <div
        onClick={() => onAutoDuckingChange(!autoDucking)}
        className={`rounded-2xl sm:rounded-3xl border-2 transition-all duration-300 p-6 sm:p-8 flex flex-col justify-between gap-6 cursor-pointer select-none ${
          autoDucking
            ? "border-orange-300 bg-gradient-to-br from-orange-50/70 via-white to-amber-50/30 shadow-sm ring-1 ring-orange-500/15"
            : "border-slate-200 bg-slate-50/50 hover:bg-white hover:border-slate-300"
        }`}
      >
        <div className="flex items-start justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="text-base sm:text-lg font-black text-slate-900">
                {autoDucking ? "Auto-Ducking is ON" : "Auto-Ducking is OFF"}
              </h3>
              <span
                className={`text-[10px] font-mono font-extrabold uppercase px-2.5 py-0.5 rounded-full border ${
                  autoDucking
                    ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                    : "bg-slate-100 text-slate-500 border-slate-200"
                }`}
              >
                {autoDucking ? "Clear Vocals" : "Constant Music Volume"}
              </span>
            </div>
            <p className="text-xs sm:text-sm text-slate-600 leading-relaxed max-w-2xl">
              Automatically lowers music when you speak, then gently brings it back up during pauses.
            </p>
          </div>

          <button
            type="button"
            role="switch"
            aria-checked={autoDucking}
            onClick={(e) => {
              e.stopPropagation();
              onAutoDuckingChange(!autoDucking);
            }}
            className={`relative inline-flex items-center w-[48px] h-7 rounded-full transition-all duration-200 ease-out cursor-pointer shrink-0 ${
              autoDucking
                ? "bg-gradient-to-r from-orange-500 to-amber-500 shadow-sm shadow-orange-500/25 ring-2 ring-orange-500/20"
                : "bg-slate-200 border border-slate-300/80 shadow-inner"
            }`}
          >
            <span
              className={`inline-block w-5 h-5 rounded-full bg-white shadow-md transition-transform duration-200 ${
                autoDucking ? "translate-x-[23px]" : "translate-x-1"
              }`}
            />
          </button>
        </div>

        {/* 3 Ducking Strength Presets */}
        <div
          onClick={(e) => e.stopPropagation()}
          className={`space-y-2 transition-opacity ${
            autoDucking ? "opacity-100" : "opacity-50 pointer-events-none"
          }`}
        >
          <div className="flex flex-wrap items-center justify-between gap-1.5">
            <span className="text-xs font-extrabold text-slate-700">Ducking Strength</span>
            <span className="text-[11px] text-slate-500">
              Choose how much the music dips while you speak
            </span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            {[
              { id: "gentle" as const, label: "Gentle", db: "-8 dB", desc: "Keeps music lively underneath" },
              { id: "balanced" as const, label: "Balanced", db: "-14 dB", desc: "Clear voice + warm music", recommended: true },
              { id: "podcast" as const, label: "Podcast Clear", db: "-20 dB", desc: "Maximum vocal focus" },
            ].map((preset) => {
              const isSelected = duckingStrength === preset.id;
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => {
                    onDuckingStrengthChange(preset.id);
                    if (!autoDucking) onAutoDuckingChange(true);
                  }}
                  className={`px-3.5 py-2.5 rounded-xl border text-left transition cursor-pointer ${
                    isSelected
                      ? "border-orange-500 bg-orange-50/90 ring-2 ring-orange-500/20 shadow-2xs"
                      : "border-slate-200 bg-white hover:border-orange-300 hover:bg-orange-50/30"
                  }`}
                >
                  <div className="flex items-center justify-between gap-1.5">
                    <span className={`text-xs font-black ${isSelected ? "text-orange-700" : "text-slate-900"}`}>
                      {preset.label} ({preset.db})
                    </span>
                    {preset.recommended && (
                      <span className="text-[9px] font-extrabold uppercase px-1.5 py-0.5 rounded-full bg-emerald-100 text-emerald-700 border border-emerald-200">
                        Recommended
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] text-slate-500 mt-0.5">{preset.desc}</p>
                </button>
              );
            })}
          </div>
        </div>

        {/* Waveform Visualizer + Hear Example */}
        <div className="rounded-2xl border border-orange-200/80 bg-white p-4 sm:p-5 space-y-3 shadow-2xs">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-bold">
            <span className="flex items-center gap-2 text-slate-900">
              <Sliders size={14} className="text-orange-500" />
              <span>Voiceover vs Background Music Level</span>
            </span>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                playDuckingExample();
              }}
              className="inline-flex items-center gap-1.5 text-[10px] font-black uppercase px-3 py-1.5 rounded-lg bg-orange-500 hover:bg-orange-600 text-white transition shadow-xs cursor-pointer active:scale-95"
            >
              {isPlayingExample ? (
                <>
                  <Pause size={10} className="fill-white" />
                  <span>Stop Example</span>
                </>
              ) : (
                <>
                  <Play size={10} className="fill-white" />
                  <span>Hear Example</span>
                </>
              )}
            </button>
          </div>

          <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-3 space-y-2.5">
            <div className="flex items-center gap-2.5">
              <span className="w-12 shrink-0 text-[10px] font-mono font-bold text-emerald-700">Voice</span>
              <div className="flex-1 h-10 px-2 rounded-lg bg-white border border-slate-200/80 flex items-center">
                <svg viewBox={`0 0 ${svgW} 40`} preserveAspectRatio="none" className="w-full h-9">
                  {voiceBars.map((b, i) => (
                    <rect
                      key={i}
                      x={i * 4}
                      y={20 - b.h / 2}
                      width="2.4"
                      height={b.h}
                      rx="1.2"
                      fill={b.active ? "#10B981" : "#E2E8F0"}
                    />
                  ))}
                </svg>
              </div>
            </div>

            <div className="flex items-center gap-2.5">
              <span className="w-12 shrink-0 text-[10px] font-mono font-bold text-orange-700">Music</span>
              <div className="flex-1 h-10 px-2 rounded-lg bg-white border border-slate-200/80 flex items-center">
                <svg viewBox={`0 0 ${svgW} 40`} preserveAspectRatio="none" className="w-full h-9">
                  <defs>
                    <linearGradient id="duckMusicGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#F59E0B" />
                      <stop offset="50%" stopColor="#EA580C" />
                      <stop offset="100%" stopColor="#F59E0B" />
                    </linearGradient>
                  </defs>
                  {musicBars.map((h, i) => {
                    const isDucked = getSpeechWeight(i) > 0.25 && autoDucking;
                    return (
                      <rect
                        key={i}
                        x={i * 4}
                        y={20 - h / 2}
                        width="2.4"
                        height={h}
                        rx="1.2"
                        fill={isDucked ? "#FCD34D" : "url(#duckMusicGrad)"}
                        opacity={isDucked ? 0.85 : 0.95}
                      />
                    );
                  })}
                </svg>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 text-[10px] font-medium text-slate-500 pt-0.5">
              <div className="flex flex-wrap items-center gap-3">
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-emerald-500" />
                  Voice Speaking
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-orange-500" />
                  Music Full
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-amber-300" />
                  Music Dipped
                </span>
              </div>
              <span className="font-mono font-bold text-emerald-700">
                {autoDucking
                  ? `Auto-Dip ${duckingStrength === "gentle" ? "-8 dB" : duckingStrength === "podcast" ? "-20 dB" : "-14 dB"}`
                  : "Flat Volume (Disabled)"}
              </span>
            </div>
          </div>
        </div>

        {/* 3 Clear Benefits */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
          <div className="rounded-xl border border-slate-200/80 bg-white/80 p-3.5">
            <p className="text-xs font-black text-slate-900">🎙️ Clear Voiceover</p>
            <p className="text-[11px] text-slate-500 mt-1">Your narration never gets drowned out by loud music.</p>
          </div>
          <div className="rounded-xl border border-slate-200/80 bg-white/80 p-3.5">
            <p className="text-xs font-black text-slate-900">🎚️ Smooth Transitions</p>
            <p className="text-[11px] text-slate-500 mt-1">Gentle volume fade with no sudden audio jumps.</p>
          </div>
          <div className="rounded-xl border border-slate-200/80 bg-white/80 p-3.5">
            <p className="text-xs font-black text-slate-900">🎵 Works Everywhere</p>
            <p className="text-[11px] text-slate-500 mt-1">Applies to both Library tracks and your own uploaded music.</p>
          </div>
        </div>
      </div>
    </div>
  );
}

```


### File: `UILibrary/VideoCaptionStylePicker.tsx` (342 lines)

```tsx
"use client";

import React, { useEffect, useState } from "react";
import { Check, ChevronDown, ChevronUp, Search, Type, X } from "lucide-react";
import {
  THIRTY_TWO_CAPTION_STYLES,
  GITHUB_REMOTION_CAPTION_STYLES,
  ALL_VIDEO_CAPTION_STYLES,
  STYLE_PREVIEW_WORDS,
  renderPreviewCaptionWords,
} from "@/video-components/captions/captionStyles";

export { GITHUB_REMOTION_CAPTION_STYLES, ALL_VIDEO_CAPTION_STYLES };

export type CaptionPosition = "bottom" | "center" | "top";
export type PacingStyle = "clean" | "cinematic" | "documentary" | "dynamic";

export interface VideoCaptionStylePickerProps {
  captionsEnabled: boolean;
  onCaptionsEnabledChange: (enabled: boolean) => void;
  subtitleStyle: string;
  onSubtitleStyleChange: (styleId: string) => void;
  captionPosition: CaptionPosition;
  onCaptionPositionChange: (pos: CaptionPosition) => void;
  pacingStyle?: PacingStyle;
  onPacingStyleChange?: (pacing: PacingStyle) => void;
  aspectRatio?: "16:9" | "9:16";
}

/**
 * Shared, studio-agnostic Video Caption Style, Position & Pacing Picker.
 */
export function VideoCaptionStylePicker({
  captionsEnabled,
  onCaptionsEnabledChange,
  subtitleStyle,
  onSubtitleStyleChange,
  captionPosition,
  onCaptionPositionChange,
  pacingStyle = "cinematic",
  onPacingStyleChange,
  aspectRatio = "16:9",
}: VideoCaptionStylePickerProps) {
  const [captionFilter, setCaptionFilter] = useState("all");
  const [captionSearchQuery, setCaptionSearchQuery] = useState("");
  const [showAllCaptionStyles, setShowAllCaptionStyles] = useState(false);
  const [previewWordStep, setPreviewWordStep] = useState(0);

  useEffect(() => {
    const previewLen = Array.isArray(STYLE_PREVIEW_WORDS) && STYLE_PREVIEW_WORDS.length > 0 ? STYLE_PREVIEW_WORDS.length : 1;
    const id = setInterval(() => {
      setPreviewWordStep((prev) => (prev + 1) % previewLen);
    }, 650);
    return () => clearInterval(id);
  }, []);

  const currentCaptionObj =
    ALL_VIDEO_CAPTION_STYLES.find((t) => t.id === subtitleStyle) || ALL_VIDEO_CAPTION_STYLES[0];

  const filteredCaptionStyles = ALL_VIDEO_CAPTION_STYLES.filter((t) => {
    const matchesCat = captionFilter === "all" || (t.category || "").toLowerCase() === captionFilter;
    const q = captionSearchQuery.trim().toLowerCase();
    const matchesSearch =
      !q || (t.name || "").toLowerCase().includes(q) || (t.desc || "").toLowerCase().includes(q);
    return matchesCat && matchesSearch;
  });

  const isDefaultView = captionFilter === "all" && !captionSearchQuery.trim();
  const topCuratedCount = 12;
  const visibleCaptionStyles =
    isDefaultView && !showAllCaptionStyles
      ? filteredCaptionStyles.filter((_, idx) => idx < topCuratedCount || filteredCaptionStyles[idx]?.id === subtitleStyle)
      : filteredCaptionStyles;
  const hasMoreStyles = isDefaultView && filteredCaptionStyles.length > topCuratedCount;

  return (
    <div className="rounded-3xl border border-slate-200 bg-white p-6 sm:p-8 lg:p-10 shadow-sm space-y-7">
      {/* Header + ON/OFF Toggle */}
      <div className="text-center max-w-xl mx-auto space-y-3 pt-1 pb-1">
        <div className="inline-flex items-center justify-center h-14 w-14 rounded-2xl bg-gradient-to-br from-orange-500 via-amber-500 to-orange-600 text-white shadow-md shadow-orange-500/25 mb-1">
          <Type size={26} />
        </div>
        <h2 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
          Choose Your Video Captions
        </h2>
        <p className="text-xs sm:text-sm text-slate-500 leading-relaxed">
          Pick how your spoken words animate on screen, or turn captions off if you prefer native CC.
        </p>

        <div className="pt-2 flex justify-center">
          <div className="inline-grid grid-cols-2 gap-1.5 p-1 rounded-2xl bg-slate-100 border border-slate-200">
            <button
              type="button"
              onClick={() => onCaptionsEnabledChange(true)}
              className={`px-4 py-2 rounded-xl text-xs font-black transition cursor-pointer flex items-center justify-center gap-1.5 ${
                captionsEnabled
                  ? "bg-white text-orange-600 shadow-xs ring-1 ring-orange-500/30"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              <Check size={13} strokeWidth={3} className={captionsEnabled ? "opacity-100" : "opacity-0 w-0"} />
              <span>Captions ON</span>
            </button>
            <button
              type="button"
              onClick={() => onCaptionsEnabledChange(false)}
              className={`px-4 py-2 rounded-xl text-xs font-black transition cursor-pointer flex items-center justify-center gap-1.5 ${
                !captionsEnabled
                  ? "bg-white text-slate-900 shadow-xs ring-1 ring-slate-300"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              <X size={13} strokeWidth={3} className={!captionsEnabled ? "opacity-100" : "opacity-0 w-0"} />
              <span>No Captions (OFF)</span>
            </button>
          </div>
        </div>
      </div>

      {!captionsEnabled ? (
        <div className="py-10 px-6 rounded-2xl border border-dashed border-slate-200 bg-slate-50/70 text-center space-y-3 max-w-2xl mx-auto">
          <Type size={26} className="mx-auto text-slate-400" />
          <div className="space-y-1">
            <p className="text-sm font-black text-slate-800">No burned-in captions</p>
            <p className="text-xs text-slate-500">
              Your {aspectRatio} video will be rendered cleanly without on-screen subtitles.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onCaptionsEnabledChange(true)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-orange-500 hover:bg-orange-600 text-white text-xs font-bold transition shadow-xs cursor-pointer"
          >
            <span>Turn Captions ON</span>
          </button>
        </div>
      ) : (
        <>
          {/* Active Style + Position Bar */}
          <div className="rounded-2xl border border-orange-200/80 bg-orange-50/40 p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-5">
            <div className="flex flex-col sm:flex-row sm:items-center gap-4 min-w-0">
              <div
                className="w-full sm:w-auto px-5 py-3 rounded-xl border border-slate-700/60 flex items-center justify-center sm:min-w-[210px] shrink-0 shadow-sm relative overflow-hidden"
                style={{
                  background: `radial-gradient(circle at 50% 50%, ${currentCaptionObj.color}26 0%, #0F172A 78%)`,
                }}
              >
                {renderPreviewCaptionWords(
                  currentCaptionObj.id,
                  currentCaptionObj.color,
                  currentCaptionObj.fontFamily,
                  previewWordStep
                )}
              </div>
              <div className="min-w-0">
                <span className="text-[10px] font-mono font-extrabold uppercase tracking-wider text-orange-700">
                  Selected Style
                </span>
                <h3 className="text-base font-black text-slate-900 mt-0.5 truncate">
                  {currentCaptionObj.name}
                </h3>
                <p className="text-xs text-slate-500 line-clamp-1">{currentCaptionObj.desc}</p>
              </div>
            </div>

            <div className="space-y-1.5 shrink-0">
              <label className="text-[11px] font-black uppercase tracking-wider text-slate-600 block">
                Caption Position
              </label>
              <div className="grid grid-cols-3 gap-2">
                {(["bottom", "center", "top"] as const).map((pos) => (
                  <button
                    key={pos}
                    type="button"
                    onClick={() => onCaptionPositionChange(pos)}
                    className={`px-3.5 py-2 rounded-xl border text-xs font-bold capitalize transition cursor-pointer ${
                      captionPosition === pos
                        ? "border-orange-500 bg-orange-500 text-white shadow-xs"
                        : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                    }`}
                  >
                    {pos}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Filters & Search */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0 scrollbar-none">
              {["all", "viral", "cinema", "modern", "creative", "minimal"].map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCaptionFilter(cat)}
                  className={`text-xs font-extrabold uppercase px-3.5 py-1.5 rounded-xl border transition cursor-pointer shrink-0 ${
                    captionFilter === cat
                      ? "bg-slate-900 text-white border-slate-900 shadow-xs"
                      : "bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100"
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>

            <div className="relative w-full sm:w-64 shrink-0">
              <Search size={14} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={captionSearchQuery}
                onChange={(e) => setCaptionSearchQuery(e.target.value)}
                placeholder="Search caption styles..."
                className="w-full pl-9 pr-4 py-2 rounded-xl border border-slate-200 bg-slate-50 text-xs font-semibold text-slate-900 placeholder:text-slate-400 focus:bg-white focus:border-orange-500 focus:outline-none transition"
              />
            </div>
          </div>

          {/* Caption Styles Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {visibleCaptionStyles.map((theme) => {
              const isSelected = subtitleStyle === theme.id;
              return (
                <button
                  key={theme.id}
                  type="button"
                  onClick={() => onSubtitleStyleChange(theme.id)}
                  className={`group p-3.5 rounded-2xl border text-left transition-all cursor-pointer flex flex-col justify-between gap-3 ${
                    isSelected
                      ? "border-orange-500 bg-orange-50/40 text-slate-900 shadow-md ring-2 ring-orange-500/20"
                      : "border-slate-200/90 bg-white hover:border-orange-300 hover:shadow-sm text-slate-700"
                  }`}
                >
                  <div
                    className="relative w-full rounded-xl px-4 py-5 flex items-center justify-center min-h-[76px] overflow-hidden border border-slate-900/10"
                    style={{
                      background: `radial-gradient(circle at 50% 55%, ${theme.color}30 0%, #1E293B 68%, #0F172A 100%)`,
                    }}
                  >
                    <div
                      className="absolute inset-0 pointer-events-none opacity-15"
                      style={{
                        backgroundImage: "radial-gradient(rgba(255,255,255,0.45) 1px, transparent 1px)",
                        backgroundSize: "14px 14px",
                      }}
                    />
                    <div className="relative z-10 flex items-center justify-center">
                      {renderPreviewCaptionWords(
                        theme.id,
                        theme.color,
                        theme.fontFamily,
                        isSelected ? previewWordStep : 1
                      )}
                    </div>
                    {isSelected && (
                      <span className="absolute top-2 right-2 h-5 w-5 rounded-full bg-orange-600 text-white flex items-center justify-center shadow-sm ring-2 ring-white/90 z-20">
                        <Check size={11} strokeWidth={3} />
                      </span>
                    )}
                  </div>

                  <div className="px-0.5 space-y-0.5">
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className="w-2.5 h-2.5 rounded-full shrink-0 border border-black/10"
                        style={{ backgroundColor: theme.color }}
                      />
                      <span className="text-xs sm:text-sm font-black text-slate-900 truncate">
                        {theme.name}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-500 line-clamp-2 leading-snug">{theme.desc}</p>
                  </div>
                </button>
              );
            })}
          </div>

          {hasMoreStyles && (
            <div className="flex justify-center pt-1">
              <button
                type="button"
                onClick={() => setShowAllCaptionStyles(!showAllCaptionStyles)}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-xs font-black text-slate-700 transition cursor-pointer"
              >
                {showAllCaptionStyles ? (
                  <>
                    <ChevronUp size={14} />
                    <span>Show fewer styles</span>
                  </>
                ) : (
                  <>
                    <ChevronDown size={14} />
                    <span>Show all {filteredCaptionStyles.length} caption styles</span>
                  </>
                )}
              </button>
            </div>
          )}
        </>
      )}

      {/* Scene Animation Speed */}
      {onPacingStyleChange && (
        <div className="pt-5 border-t border-slate-100 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-1.5">
            <label className="text-xs font-black uppercase tracking-wider text-slate-700">
              Scene Animation Speed
            </label>
            <span className="text-[11px] text-slate-400">
              Controls how fast captions and visuals transition
            </span>
          </div>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            {[
              { id: "clean" as const, label: "Clean (Calm)", desc: "Gentle, relaxed pacing" },
              { id: "cinematic" as const, label: "Balanced", desc: "Smooth storytelling flow" },
              { id: "documentary" as const, label: "Documentary", desc: "Editorial Vox style" },
              { id: "dynamic" as const, label: "Fast & Dynamic", desc: "Punchy, high-energy cuts" },
            ].map((pace) => (
              <button
                key={pace.id}
                type="button"
                onClick={() => onPacingStyleChange(pace.id)}
                className={`p-3 rounded-xl border text-left transition cursor-pointer ${
                  pacingStyle === pace.id
                    ? "border-orange-500 bg-orange-50 text-orange-700 ring-1 ring-orange-500/30"
                    : "border-slate-200 bg-slate-50/70 text-slate-700 hover:bg-slate-100"
                }`}
              >
                <div className="text-xs font-black">{pace.label}</div>
                <div className="text-[11px] text-slate-500 mt-0.5">{pace.desc}</div>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

```


### File: `UILibrary/VideoFontPicker.tsx` (296 lines)

```tsx
"use client";

import React, { useEffect, useState } from "react";
import { Check, ChevronDown, ChevronUp, Search, Type } from "lucide-react";
import {
  POPULAR_STUDIO_FONTS,
  POPULAR_ACCENT_FONTS,
  loadGoogleFontStylesheet,
  type StudioFontOption,
} from "@/video-components/fonts/fontCatalog";

export { POPULAR_STUDIO_FONTS, POPULAR_ACCENT_FONTS, type StudioFontOption };

export interface VideoFontPickerProps {
  primaryFont: string;
  onPrimaryFontChange: (fontId: string) => void;
  accentFont: string;
  onAccentFontChange: (fontId: string) => void;
  aspectRatio?: "16:9" | "9:16";
}

/**
 * Shared, studio-agnostic Google Fonts & Handwritten Accent Typography Picker.
 */
export function VideoFontPicker({
  primaryFont,
  onPrimaryFontChange,
  accentFont,
  onAccentFontChange,
  aspectRatio = "16:9",
}: VideoFontPickerProps) {
  const [fontSearch, setFontSearch] = useState("");
  const [showAllFonts, setShowAllFonts] = useState(false);

  const filteredFonts = POPULAR_STUDIO_FONTS.filter(
    (f) =>
      !fontSearch.trim() ||
      f.name.toLowerCase().includes(fontSearch.toLowerCase()) ||
      f.category.toLowerCase().includes(fontSearch.toLowerCase()) ||
      f.desc.toLowerCase().includes(fontSearch.toLowerCase())
  );

  // Pre-load Google Font stylesheets so every card & live preview renders in its true typeface
  useEffect(() => {
    void loadGoogleFontStylesheet(primaryFont);
    void loadGoogleFontStylesheet(accentFont);
  }, [primaryFont, accentFont]);

  useEffect(() => {
    const fontsToLoad = showAllFonts ? filteredFonts : filteredFonts.slice(0, 6);
    fontsToLoad.forEach((f) => void loadGoogleFontStylesheet(f.id));
    POPULAR_ACCENT_FONTS.forEach((f) => void loadGoogleFontStylesheet(f.id));
  }, [showAllFonts, fontSearch]);

  return (
    <div className="rounded-3xl border border-slate-200 bg-white p-5 sm:p-8 lg:p-10 shadow-sm space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100">
        <div className="flex items-center gap-3">
          <div className="h-10 w-10 sm:h-12 sm:w-12 rounded-2xl bg-gradient-to-br from-orange-500 to-amber-500 text-white flex items-center justify-center shadow-md shadow-orange-500/25 shrink-0">
            <Type size={20} />
          </div>
          <div>
            <h2 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
              Choose your video font &amp; accent style.
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              One unified Google Font with automatic weights for headings (800–900) &amp; body (400–600)
            </p>
          </div>
        </div>
        <span className="text-[10px] font-extrabold uppercase px-2.5 py-0.5 rounded-full bg-orange-100 text-orange-800 border border-orange-200 font-mono self-start sm:self-center">
          Google Fonts Library
        </span>
      </div>

      {/* Live Typography Preview (Sticky on mobile so font changes remain visible while scrolling) */}
      <div className="sticky top-0 z-10 lg:static rounded-2xl border border-orange-200/80 bg-gradient-to-br from-orange-50/95 via-[#FAF6F2] to-amber-50/95 backdrop-blur-sm p-3.5 sm:p-7 text-zinc-900 overflow-hidden shadow-sm">
        <div className="relative z-10 flex flex-col gap-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-[10px] font-mono font-extrabold uppercase tracking-widest text-orange-700 bg-orange-100/90 border border-orange-200 px-2.5 py-0.5 rounded-full">
              {aspectRatio} Live Typography Preview
            </span>
            <div className="flex flex-wrap items-center gap-1.5 text-[10px] font-mono text-zinc-700">
              <span className="px-2 py-0.5 rounded bg-white border border-zinc-200 font-semibold">
                Font: {primaryFont} (400–900)
              </span>
              <span className="px-2 py-0.5 rounded bg-orange-100 border border-orange-200 text-orange-800 font-bold">
                Accent: {accentFont}
              </span>
            </div>
          </div>

          <div className="min-h-[180px] sm:aspect-video sm:max-h-56 w-full rounded-xl border border-orange-200/70 bg-white p-4 sm:p-7 flex flex-col justify-center relative shadow-2xs">
            <div className="max-w-xl space-y-2.5">
              <div className="flex items-center gap-2">
                <span
                  style={{ fontFamily: `'${accentFont}', "Caveat", cursive` }}
                  className="text-base sm:text-xl font-bold text-orange-600 -rotate-2 inline-block"
                >
                  Key stat to watch!
                </span>
                <svg className="w-5 h-5 text-orange-500 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M4 6 C10 8, 14 12, 16 18" />
                  <path d="M11 16 L16 18 L18 13" />
                </svg>
              </div>
              <h3
                style={{ fontFamily: `'${primaryFont}', sans-serif` }}
                className="text-xl sm:text-3xl font-black text-zinc-900 tracking-tight leading-tight"
              >
                +240% Audience Retention in{" "}
                <span className="relative inline-block text-orange-600">
                  90 Days
                  <svg className="w-full h-2 absolute -bottom-1 left-0 text-orange-500" viewBox="0 0 100 10" preserveAspectRatio="none" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round">
                    <path d="M2 7 Q50 1 98 6" />
                  </svg>
                </span>
              </h3>
              <p
                style={{ fontFamily: `'${primaryFont}', sans-serif` }}
                className="text-xs sm:text-sm font-medium text-zinc-600 leading-relaxed max-w-lg"
              >
                A single unified font family uses bold weights for headings and clean medium weights for effortless reading pace.
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Section 1: Primary Video Font */}
      <div className="rounded-2xl border border-orange-200/80 bg-orange-50/30 p-4 sm:p-5 space-y-3.5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
          <div>
            <span className="text-xs font-black uppercase tracking-wider text-slate-900 flex items-center gap-2">
              <span className="h-5 w-5 rounded-full bg-orange-600 text-white flex items-center justify-center text-[10px] font-black">
                1
              </span>
              <span>Primary Video Font (Headings &amp; Body)</span>
            </span>
            <p className="text-[11px] text-slate-500 mt-0.5">
              Automatically applies ExtraBold/Black (800–900) for titles and Regular/Medium (400–600) for body &amp; subtitles
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
            <div className="relative flex-1 min-w-[140px] sm:flex-none sm:w-52">
              <Search size={12} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={fontSearch}
                onChange={(e) => setFontSearch(e.target.value)}
                placeholder="Search Google Fonts..."
                className="w-full pl-7 pr-2.5 py-1 rounded-lg border border-slate-200 bg-white text-[11px] font-medium text-slate-800 focus:outline-none focus:border-orange-500"
              />
            </div>
            <span className="text-[11px] font-mono font-bold text-orange-800 bg-white px-2.5 py-1 rounded-lg border border-orange-200 shrink-0">
              {primaryFont}
            </span>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
          {(fontSearch.trim() || showAllFonts
            ? filteredFonts
            : filteredFonts.filter((f, idx) => idx < 6 || f.id === primaryFont)
          ).map((f) => {
            const isSelected = primaryFont === f.id;
            return (
              <button
                key={f.id}
                type="button"
                onClick={() => onPrimaryFontChange(f.id)}
                className={`p-3 rounded-xl border text-left transition flex flex-col justify-between gap-1.5 cursor-pointer ${
                  isSelected
                    ? "border-orange-500 bg-white shadow-sm ring-2 ring-orange-500/20"
                    : "border-slate-200 bg-white/80 hover:border-orange-300"
                }`}
              >
                <div className="flex items-center justify-between gap-1.5">
                  <span className="text-[11px] font-bold text-slate-700 truncate">{f.name}</span>
                  <div className="flex items-center gap-1 shrink-0">
                    {f.recommended && (
                      <span className="text-[8px] font-extrabold uppercase px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-800 border border-emerald-200">
                        Popular
                      </span>
                    )}
                    {isSelected && (
                      <div className="flex h-4 w-4 items-center justify-center rounded-full bg-orange-600 text-white">
                        <Check size={10} strokeWidth={3} />
                      </div>
                    )}
                  </div>
                </div>
                <span
                  style={{ fontFamily: `'${f.id}', sans-serif` }}
                  className="text-lg font-black text-slate-900 block truncate tracking-tight leading-snug"
                >
                  {f.sample}
                </span>
                <p
                  style={{ fontFamily: `'${f.id}', sans-serif` }}
                  className="text-[11px] text-slate-600 font-medium line-clamp-1 leading-snug"
                >
                  {f.bodySample}
                </p>
                <span className="text-[10px] text-slate-400 font-medium truncate">{f.desc}</span>
              </button>
            );
          })}
        </div>

        {!fontSearch.trim() && filteredFonts.length > 6 && (
          <button
            type="button"
            onClick={() => setShowAllFonts(!showAllFonts)}
            className="w-full py-2 rounded-xl border border-orange-200/80 bg-white hover:bg-orange-50 text-xs font-bold text-slate-700 transition cursor-pointer flex items-center justify-center gap-1.5"
          >
            {showAllFonts ? (
              <>
                <ChevronUp size={14} />
                <span>Show fewer fonts</span>
              </>
            ) : (
              <>
                <ChevronDown size={14} />
                <span>View all {filteredFonts.length} Google Fonts</span>
              </>
            )}
          </button>
        )}
      </div>

      {/* Section 2: Accent / Annotation Font */}
      <div className="rounded-2xl border border-orange-200/80 bg-orange-50/30 p-4 sm:p-5 space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <span className="text-xs font-black uppercase tracking-wider text-slate-900 flex items-center gap-2">
              <span className="h-5 w-5 rounded-full bg-amber-500 text-white flex items-center justify-center text-[10px] font-black">
                2
              </span>
              <span>Accent / Annotation Font (Handwritten)</span>
            </span>
            <p className="text-[11px] text-slate-500 mt-0.5">
              Used for margin callout notes, arrows, and underlined keywords inside video scenes
            </p>
          </div>
          <span className="text-[11px] font-mono font-bold text-orange-800 bg-white px-2.5 py-1 rounded-lg border border-orange-200 self-start sm:self-center">
            {accentFont}
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
          {POPULAR_ACCENT_FONTS.map((f) => {
            const isSelected = accentFont === f.id;
            return (
              <button
                key={f.id}
                type="button"
                onClick={() => onAccentFontChange(f.id)}
                className={`p-3 rounded-xl border text-left transition flex flex-col justify-between gap-1.5 cursor-pointer ${
                  isSelected
                    ? "border-orange-500 bg-white shadow-sm ring-2 ring-orange-500/20"
                    : "border-slate-200 bg-white/80 hover:border-orange-300"
                }`}
              >
                <div className="flex items-center justify-between gap-1.5">
                  <span className="text-[11px] font-bold text-slate-700">{f.name}</span>
                  <div className="flex items-center gap-1">
                    {f.recommended && (
                      <span className="text-[8px] font-extrabold uppercase px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-800 border border-emerald-200">
                        Popular
                      </span>
                    )}
                    {isSelected && (
                      <div className="flex h-4 w-4 items-center justify-center rounded-full bg-orange-600 text-white">
                        <Check size={10} strokeWidth={3} />
                      </div>
                    )}
                  </div>
                </div>
                <p
                  style={{ fontFamily: `'${f.id}', "Caveat", cursive` }}
                  className="text-xl text-orange-600 leading-snug"
                >
                  {f.sample}
                </p>
                <span className="text-[10px] text-slate-400 font-medium">{f.desc}</span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}

```


### File: `UILibrary/VideoBackgroundColorPicker.tsx` (345 lines)

```tsx
"use client";

import React, { useEffect, useRef, useState } from "react";
import { Check, Palette, Plus } from "lucide-react";
import {
  CANVA_PALETTE_SWATCHES,
  CURATED_GRADIENT_PRESETS,
  resolveCanvasDetails,
  type CanvasTexture,
} from "@/video-components/backgrounds/backgroundColors";

export type SupportedAspectRatio = "16:9" | "9:16" | "1:1" | "4:5" | "4:3";

export interface RecommendedColorOption {
  value: string;
  name: string;
  preview?: string;
  isDark?: boolean;
}

export interface VideoBackgroundColorPickerProps {
  /** Active theme ID (e.g. "solid-cream", "grad-obsidian") or custom #hex color */
  value: string;
  /** Called whenever user picks a swatch, gradient, or valid custom hex */
  onChange: (themeOrHex: string) => void;
  /** Optional canvas texture state (kept for studio compatibility) */
  texture?: CanvasTexture;
  onTextureChange?: (texture: CanvasTexture) => void;
  /** Preview frame aspect ratio */
  aspectRatio?: SupportedAspectRatio;
  /** Optional Creator Kit recommended background colors (suggestions only, never forced) */
  recommendedColors?: RecommendedColorOption[];
  /** Label for the recommended colors row (e.g. "Ali Abdaal Recommended") */
  recommendedLabel?: string;
  /** Legacy optional flags kept for backwards compatibility */
  showTextures?: boolean;
  showRecommended?: boolean;
  /** Optional heading override */
  title?: string;
  subtitle?: string;
}

const ASPECT_RATIO_CLASSES: Record<SupportedAspectRatio, string> = {
  "16:9": "aspect-video w-full max-w-[460px]",
  "9:16": "aspect-[9/16] w-[200px] sm:w-[220px]",
  "1:1": "aspect-square w-[260px] sm:w-[280px]",
  "4:5": "aspect-[4/5] w-[230px] sm:w-[250px]",
  "4:3": "aspect-[4/3] w-full max-w-[360px]",
};

/**
 * Shared Canva-style circular background color picker + pure aspect-ratio preview.
 * Reused across creator studios and the internal developer preview.
 */
export function VideoBackgroundColorPicker({
  value,
  onChange,
  aspectRatio = "16:9",
  recommendedColors,
  recommendedLabel = "Recommended for this Creator Kit",
  title = "Background Color",
  subtitle = "Select a solid color, gradient, or custom brand color",
}: VideoBackgroundColorPickerProps) {
  const activeCanvas = resolveCanvasDetails(value);
  const [customHexInput, setCustomHexInput] = useState<string>(
    value?.startsWith("#") ? value.toUpperCase() : activeCanvas.hex.toUpperCase()
  );
  const colorInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    setCustomHexInput(
      value?.startsWith("#") ? value.toUpperCase() : activeCanvas.hex.toUpperCase()
    );
  }, [value, activeCanvas.hex]);

  const isSolidSelected = (id: string, hex: string) =>
    !activeCanvas.isGradient &&
    (value === id || activeCanvas.hex.toLowerCase() === hex.toLowerCase());

  const isGradientSelected = (id: string) =>
    value?.toLowerCase() === id.toLowerCase();

  const isCustomSelected =
    value?.startsWith("#") &&
    !CANVA_PALETTE_SWATCHES.some(
      (s) => s.hex.toLowerCase() === value.toLowerCase()
    );

  const handleCustomHexChange = (raw: string) => {
    let formatted = raw.trim().toUpperCase();
    if (formatted && !formatted.startsWith("#")) {
      formatted = "#" + formatted;
    }
    setCustomHexInput(formatted);
    if (/^#[0-9A-F]{6}$/.test(formatted)) {
      onChange(formatted);
    }
  };

  return (
    <div className="rounded-2xl border border-slate-200/90 bg-white p-5 sm:p-6 shadow-sm space-y-6">
      {/* Compact Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-100">
        <div className="flex items-center gap-3">
          <div className="h-10 w-10 rounded-xl bg-slate-950 text-white flex items-center justify-center shrink-0 shadow-xs">
            <Palette size={18} />
          </div>
          <div>
            <h2 className="text-base sm:text-lg font-bold text-slate-900 tracking-tight leading-snug">
              {title}
            </h2>
            <p className="text-xs text-slate-500">{subtitle}</p>
          </div>
        </div>

        <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full border border-slate-200 bg-slate-50/90 text-xs font-medium text-slate-700 shadow-2xs">
          <span
            className="w-3.5 h-3.5 rounded-full border border-slate-300/90 shrink-0"
            style={{ background: activeCanvas.cssBackground }}
          />
          <span className="font-semibold text-slate-900">{activeCanvas.name}</span>
          <span className="text-slate-300">•</span>
          <span className="font-mono text-[11px] text-slate-500">
            {activeCanvas.hex.toUpperCase()}
          </span>
        </div>
      </div>

      {/* Main Content: Left = Circular Swatch Selector | Right = Pure Aspect-Ratio Preview */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* LEFT: Canva-Style Circular Swatches */}
        <div className="lg:col-span-6 space-y-5">
          {/* Optional Creator Kit Recommendations */}
          {recommendedColors && recommendedColors.length > 0 && (
            <div className="space-y-2.5 pb-4 border-b border-slate-100">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-slate-800">
                  {recommendedLabel}
                </span>
                <span className="text-[10px] font-medium uppercase tracking-wide text-slate-400">
                  Optional
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-2.5">
                {recommendedColors.map((rec) => {
                  const details = resolveCanvasDetails(rec.value);
                  const bgStyle = rec.preview || details.cssBackground;
                  const isDark = rec.isDark ?? details.isDark;
                  const selected =
                    value?.toLowerCase() === rec.value.toLowerCase() ||
                    (!activeCanvas.isGradient &&
                      activeCanvas.hex.toLowerCase() === details.hex.toLowerCase());
                  return (
                    <button
                      key={rec.value}
                      type="button"
                      onClick={() => onChange(rec.value)}
                      title={`${rec.name} (Recommended)`}
                      aria-label={`${rec.name} (Recommended)`}
                      aria-pressed={selected}
                      className={`relative w-9 h-9 sm:w-10 sm:h-10 rounded-full transition-all duration-150 cursor-pointer flex items-center justify-center hover:scale-110 active:scale-95 ${
                        selected
                          ? "ring-2 ring-orange-600 ring-offset-2 scale-105 shadow-sm"
                          : !isDark
                          ? "border border-slate-300 hover:border-slate-400"
                          : "border border-black/10"
                      }`}
                      style={{ background: bgStyle }}
                    >
                      {selected && (
                        <Check
                          size={15}
                          strokeWidth={3}
                          className={isDark ? "text-white drop-shadow-xs" : "text-slate-900"}
                        />
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Default Solid Colours */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-800">
                Default solid colours
              </span>
              <span className="text-[11px] font-mono text-slate-400">
                {CANVA_PALETTE_SWATCHES.length}
              </span>
            </div>

            <div className="grid grid-cols-7 gap-2.5 justify-items-start">
              {CANVA_PALETTE_SWATCHES.map((swatch) => {
                const selected = isSolidSelected(swatch.id, swatch.hex);
                return (
                  <button
                    key={swatch.id}
                    type="button"
                    onClick={() => onChange(swatch.hex)}
                    title={`${swatch.name} (${swatch.hex})`}
                    aria-label={swatch.name}
                    aria-pressed={selected}
                    className={`relative w-9 h-9 sm:w-10 sm:h-10 rounded-full transition-all duration-150 cursor-pointer flex items-center justify-center hover:scale-110 active:scale-95 ${
                      selected
                        ? "ring-2 ring-orange-600 ring-offset-2 scale-105 shadow-sm"
                        : !swatch.isDark
                        ? "border border-slate-300 hover:border-slate-400"
                        : "border border-black/10"
                    }`}
                    style={{ backgroundColor: swatch.hex }}
                  >
                    {selected && (
                      <Check
                        size={15}
                        strokeWidth={3}
                        className={swatch.isDark ? "text-white drop-shadow-xs" : "text-slate-900"}
                      />
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Default Gradient Colours */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-800">
                Default gradient colours
              </span>
              <span className="text-[11px] font-mono text-slate-400">
                {CURATED_GRADIENT_PRESETS.length}
              </span>
            </div>

            <div className="grid grid-cols-7 gap-2.5 justify-items-start">
              {CURATED_GRADIENT_PRESETS.map((grad) => {
                const selected = isGradientSelected(grad.id);
                return (
                  <button
                    key={grad.id}
                    type="button"
                    onClick={() => onChange(grad.id)}
                    title={grad.name}
                    aria-label={grad.name}
                    aria-pressed={selected}
                    className={`relative w-9 h-9 sm:w-10 sm:h-10 rounded-full transition-all duration-150 cursor-pointer flex items-center justify-center hover:scale-110 active:scale-95 ${
                      selected
                        ? "ring-2 ring-orange-600 ring-offset-2 scale-105 shadow-sm"
                        : !grad.isDark
                        ? "border border-slate-300 hover:border-slate-400"
                        : "border border-black/10"
                    }`}
                    style={{ background: grad.cssBackground }}
                  >
                    {selected && (
                      <Check
                        size={15}
                        strokeWidth={3}
                        className={grad.isDark ? "text-white drop-shadow-xs" : "text-slate-900"}
                      />
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Custom Color Picker */}
          <div className="pt-4 border-t border-slate-100 space-y-2.5">
            <span className="text-xs font-semibold text-slate-800 block">
              Custom color
            </span>
            <div className="flex items-center gap-3">
              {/* Rainbow Circle Trigger */}
              <button
                type="button"
                onClick={() => colorInputRef.current?.click()}
                title="Pick custom color"
                aria-label="Pick custom color"
                className={`relative w-9 h-9 sm:w-10 sm:h-10 rounded-full cursor-pointer flex items-center justify-center transition-all hover:scale-110 active:scale-95 shrink-0 ${
                  isCustomSelected ? "ring-2 ring-orange-600 ring-offset-2 shadow-sm" : ""
                }`}
                style={{
                  background:
                    "conic-gradient(from 0deg, #ef4444, #f59e0b, #10b981, #06b6d4, #3b82f6, #8b5cf6, #ec4899, #ef4444)",
                }}
              >
                <span className="w-5 h-5 rounded-full bg-white flex items-center justify-center shadow-xs">
                  <Plus size={13} strokeWidth={2.5} className="text-slate-900" />
                </span>
              </button>

              <input
                ref={colorInputRef}
                type="color"
                value={activeCanvas.hex.startsWith("#") ? activeCanvas.hex : "#FAF6F2"}
                onChange={(e) => {
                  const hex = e.target.value.toUpperCase();
                  setCustomHexInput(hex);
                  onChange(hex);
                }}
                className="sr-only"
                aria-hidden="true"
                tabIndex={-1}
              />

              <div className="flex items-center gap-2 flex-1 max-w-[210px] rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-1.5 focus-within:border-slate-900 focus-within:bg-white transition">
                <span
                  className="w-4 h-4 rounded-full border border-slate-300 shrink-0"
                  style={{ background: activeCanvas.cssBackground }}
                />
                <input
                  type="text"
                  value={customHexInput}
                  onChange={(e) => handleCustomHexChange(e.target.value)}
                  placeholder="#FAF6F2"
                  maxLength={7}
                  aria-label="Custom hex color"
                  className="w-full bg-transparent font-mono text-xs font-semibold text-slate-900 focus:outline-none"
                />
              </div>
            </div>
          </div>
        </div>

        {/* RIGHT: Format-Specific Pure Color Preview (ONLY background color, zero text/icons/graphics) */}
        <div className="lg:col-span-6 flex flex-col items-center justify-center rounded-2xl border border-slate-200/80 bg-slate-50/75 p-5 sm:p-6 min-h-[280px]">
          <div
            aria-label={`${aspectRatio} background color preview`}
            className={`${ASPECT_RATIO_CLASSES[aspectRatio]} rounded-xl border border-slate-300/80 shadow-sm transition-all duration-200`}
            style={{ background: activeCanvas.cssBackground }}
          />
          <span className="mt-3 text-[11px] font-mono font-medium text-slate-500">
            {aspectRatio} Format Preview
          </span>
        </div>
      </div>
    </div>
  );
}

```


### File: `UILibrary/BrandMotionPresetsPanel.tsx` (372 lines)

```tsx
"use client";

import React, { useEffect, useState } from "react";
import { BookmarkCheck, Check, Copy, Palette, Plus, Sliders, Trash2 } from "lucide-react";
import {
  STARTER_HEX_SWATCHES,
  deleteHexSwatch,
  loadSavedHexSwatches,
  saveHexSwatch,
  type SavedHexSwatch,
} from "@/lib/savedHexSwatches";
import type { CanvasTexture } from "@/video-components/backgrounds/backgroundColors";
import type { SceneTransitionStyle } from "@/UILibrary/videoscenes";
import type { ReferencePacingStyle } from "@/lib/tasteReferences";
import {
  BUILT_IN_BRAND_PRESETS,
  deleteBrandMotionPreset,
  getActiveBrandPresetId,
  loadBrandMotionPresets,
  saveBrandMotionPreset,
  setActiveBrandPresetId,
  type BrandMotionPreset,
} from "@/lib/brandMotionPresets";

export interface BrandColorLockConfig {
  enabled: boolean;
  primaryBgHex: string;
  secondarySurfaceHex: string;
  accentHex: string;
}

export interface BrandMotionPresetsPanelProps {
  currentConfig: {
    backgroundTheme: string;
    canvasTexture: CanvasTexture;
    headingFont: string;
    accentFont: string;
    subtitleStyle: string;
    pacingStyle: ReferencePacingStyle;
    transitionStyle: SceneTransitionStyle;
    motionBlurShutterAngle: number;
    enableSfx: boolean;
  };
  brandColorLock?: BrandColorLockConfig;
  onBrandColorLockChange?: (next: BrandColorLockConfig) => void;
  onApplyPreset: (preset: BrandMotionPreset) => void;
}

export function BrandMotionPresetsPanel({
  currentConfig,
  brandColorLock,
  onBrandColorLockChange,
  onApplyPreset,
}: BrandMotionPresetsPanelProps) {
  const [presets, setPresets] = useState<BrandMotionPreset[]>(BUILT_IN_BRAND_PRESETS);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [showSaveForm, setShowSaveForm] = useState(false);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [swatches, setSwatches] = useState<SavedHexSwatch[]>(STARTER_HEX_SWATCHES);
  const [hexInput, setHexInput] = useState("#EA580C");
  const [hexNameInput, setHexNameInput] = useState("");
  const [hexRoleInput, setHexRoleInput] = useState<SavedHexSwatch["role"]>("10-accent");
  const [copiedHex, setCopiedHex] = useState<string | null>(null);

  useEffect(() => {
    const id = window.setTimeout(() => {
      const loaded = loadBrandMotionPresets();
      setPresets(loaded);
      setSwatches(loadSavedHexSwatches());
      const savedActiveId = getActiveBrandPresetId();
      if (savedActiveId) {
        setActiveId(savedActiveId);
      }
    }, 0);
    return () => window.clearTimeout(id);
  }, []);

  const handleSelectPreset = (preset: BrandMotionPreset) => {
    setActiveId(preset.id);
    setActiveBrandPresetId(preset.id);
    onApplyPreset(preset);
  };

  const handleSaveCurrent = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    const { items, saved } = saveBrandMotionPreset({
      name,
      description,
      ...currentConfig,
    });
    setPresets(items);
    setActiveId(saved.id);
    setActiveBrandPresetId(saved.id);
    setName("");
    setDescription("");
    setShowSaveForm(false);
  };

  const handleDelete = (id: string) => {
    const next = deleteBrandMotionPreset(id);
    setPresets(next);
    if (activeId === id) {
      setActiveId(null);
      setActiveBrandPresetId(null);
    }
  };

  return (
    <div className="rounded-3xl border border-slate-200 bg-white p-6 sm:p-8 shadow-sm space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-4 border-b border-slate-100">
        <div className="flex items-start gap-3">
          <div className="h-11 w-11 rounded-2xl bg-gradient-to-br from-emerald-500 to-sky-600 text-white flex items-center justify-center shadow-sm shrink-0">
            <Sliders size={20} />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="text-lg font-black text-slate-900 tracking-tight">
                Reusable Brand &amp; Motion Presets
              </h3>
              <span className="text-[10px] font-extrabold uppercase px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 font-mono">
                1-Click Consistency
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              Save your 60-30-10 brand colors, typography, paper/grain texture, and 180° motion rules once — reuse across every video.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setShowSaveForm((prev) => !prev)}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-black transition cursor-pointer shrink-0"
        >
          <Plus size={14} />
          <span>{showSaveForm ? "Close" : "Save Current Preset"}</span>
        </button>
      </div>

      {showSaveForm && (
        <form
          onSubmit={handleSaveCurrent}
          className="rounded-2xl border border-emerald-200 bg-emerald-50/40 p-4 space-y-3"
        >
          <div className="flex items-center gap-2 text-xs font-black text-slate-900">
            <BookmarkCheck size={14} className="text-emerald-600" />
            <span>Save Brand Colors, Typography &amp; Motion Rules</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Preset name (e.g., My Channel Signature)"
              className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-emerald-500"
            />
            <input
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Short note (optional)"
              className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-emerald-500"
            />
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-600">
            <span>
              Captures: <strong>{currentConfig.backgroundTheme}</strong> · <strong>{currentConfig.headingFont}</strong> ·{" "}
              <strong>{currentConfig.canvasTexture}</strong> · <strong>{currentConfig.transitionStyle}</strong> ·{" "}
              <strong>{currentConfig.motionBlurShutterAngle}° blur</strong>
            </span>
            <button
              type="submit"
              className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-black cursor-pointer"
            >
              Save Preset
            </button>
          </div>
        </form>
      )}

      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        {presets.map((preset) => {
          const isActive = activeId === preset.id;
          return (
            <div
              key={preset.id}
              onClick={() => handleSelectPreset(preset)}
              className={`rounded-2xl border p-4 transition cursor-pointer flex flex-col justify-between gap-2.5 ${
                isActive
                  ? "border-emerald-500 bg-emerald-50/40 ring-2 ring-emerald-500/20"
                  : "border-slate-200 bg-slate-50/60 hover:border-emerald-300 hover:bg-white"
              }`}
            >
              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-black text-slate-900 truncate">{preset.name}</span>
                  <div className="flex items-center gap-1 shrink-0">
                    {isActive && (
                      <span className="inline-flex items-center gap-0.5 px-2 py-0.5 rounded-full bg-emerald-600 text-white text-[9px] font-black">
                        <Check size={10} />
                        Active
                      </span>
                    )}
                    {!preset.isBuiltIn && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleDelete(preset.id);
                        }}
                        className="p-1 rounded text-slate-400 hover:text-red-600 hover:bg-red-50 transition cursor-pointer"
                        title="Delete preset"
                      >
                        <Trash2 size={11} />
                      </button>
                    )}
                  </div>
                </div>
                <p className="text-[11px] text-slate-600 leading-snug">{preset.description}</p>
              </div>
              <div className="text-[10px] font-mono text-slate-500 truncate">
                {preset.backgroundTheme} · {preset.headingFont} · {preset.motionBlurShutterAngle}°
              </div>
            </div>
          );
        })}
      </div>

      {/* Saved Hex Color Codes Bank */}
      <div className="pt-4 border-t border-slate-100 space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
          <div className="flex items-center gap-2">
            <Palette size={14} className="text-orange-600" />
            <span className="text-xs font-black text-slate-900">Saved Brand Hex Color Codes</span>
            <span className="text-[10px] text-slate-500">Click any swatch to copy hex</span>
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            <input
              type="text"
              value={hexNameInput}
              onChange={(e) => setHexNameInput(e.target.value)}
              placeholder="Label (e.g. Gold)"
              className="w-28 rounded-lg border border-slate-200 px-2 py-1 text-[11px] text-slate-800 focus:outline-none focus:border-orange-500"
            />
            <input
              type="text"
              value={hexInput}
              onChange={(e) => setHexInput(e.target.value)}
              placeholder="#EA580C"
              className="w-24 rounded-lg border border-slate-200 px-2 py-1 text-[11px] font-mono text-slate-800 focus:outline-none focus:border-orange-500"
            />
            <select
              value={hexRoleInput}
              onChange={(e) => setHexRoleInput(e.target.value as SavedHexSwatch["role"])}
              className="rounded-lg border border-slate-200 px-2 py-1 text-[11px] text-slate-700 bg-white"
            >
              <option value="60-primary">60% BG</option>
              <option value="30-secondary">30% Surface</option>
              <option value="10-accent">10% Accent</option>
            </select>
            <button
              type="button"
              onClick={() => {
                setSwatches(saveHexSwatch({ name: hexNameInput, hex: hexInput, role: hexRoleInput }));
                setHexNameInput("");
              }}
              className="px-2.5 py-1 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-[11px] font-bold cursor-pointer"
            >
              Save Hex
            </button>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          {swatches.map((sw) => (
            <div
              key={sw.id}
              className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50/70 px-2.5 py-1.5 text-[11px]"
            >
              <span
                style={{ backgroundColor: sw.hex }}
                className="w-4 h-4 rounded-md border border-slate-300 shrink-0"
              />
              <span className="font-bold text-slate-800">{sw.name}</span>
              <button
                type="button"
                onClick={() => {
                  navigator.clipboard?.writeText(sw.hex).catch(() => undefined);
                  setCopiedHex(sw.hex);
                  window.setTimeout(() => setCopiedHex((c) => (c === sw.hex ? null : c)), 1400);
                }}
                className="inline-flex items-center gap-1 font-mono text-[10px] text-slate-500 hover:text-orange-600 cursor-pointer"
                title="Copy hex code"
              >
                <span>{copiedHex === sw.hex ? "Copied!" : sw.hex}</span>
                <Copy size={10} />
              </button>
              {brandColorLock && onBrandColorLockChange && (
                <button
                  type="button"
                  onClick={() =>
                    onBrandColorLockChange({
                      ...brandColorLock,
                      enabled: true,
                      ...(sw.role === "60-primary"
                        ? { primaryBgHex: sw.hex }
                        : sw.role === "30-secondary"
                          ? { secondarySurfaceHex: sw.hex }
                          : { accentHex: sw.hex }),
                    })
                  }
                  className="px-1.5 py-0.5 rounded bg-orange-50 hover:bg-orange-100 text-orange-700 border border-orange-200 text-[9px] font-bold cursor-pointer"
                  title="Lock this hex into active video palette"
                >
                  Lock
                </button>
              )}
              <button
                type="button"
                onClick={() => setSwatches(deleteHexSwatch(sw.id))}
                className="text-slate-400 hover:text-red-600 cursor-pointer"
                title="Remove hex swatch"
              >
                <Trash2 size={10} />
              </button>
            </div>
          ))}
        </div>

        {/* Active 60-30-10 Locked Hex Palette Bar */}
        {brandColorLock && onBrandColorLockChange && (
          <div className="rounded-2xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 text-[11px]">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() =>
                  onBrandColorLockChange({ ...brandColorLock, enabled: !brandColorLock.enabled })
                }
                className={`px-2.5 py-1 rounded-lg text-[10px] font-black border transition cursor-pointer ${
                  brandColorLock.enabled
                    ? "bg-orange-600 text-white border-orange-600"
                    : "bg-white text-slate-700 border-slate-300"
                }`}
              >
                {brandColorLock.enabled ? "Brand Hex Lock: ON" : "Brand Hex Lock: OFF"}
              </button>
              <span className="inline-flex items-center gap-1 font-mono text-[10px] text-slate-700">
                <span style={{ backgroundColor: brandColorLock.primaryBgHex }} className="w-3 h-3 rounded-xs border border-slate-300" />
                60% {brandColorLock.primaryBgHex}
              </span>
              <span className="inline-flex items-center gap-1 font-mono text-[10px] text-slate-700">
                <span style={{ backgroundColor: brandColorLock.secondarySurfaceHex }} className="w-3 h-3 rounded-xs border border-slate-300" />
                30% {brandColorLock.secondarySurfaceHex}
              </span>
              <span className="inline-flex items-center gap-1 font-mono text-[10px] text-slate-700">
                <span style={{ backgroundColor: brandColorLock.accentHex }} className="w-3 h-3 rounded-xs border border-slate-300" />
                10% {brandColorLock.accentHex}
              </span>
            </div>
            <span className="text-[10px] text-slate-500">
              Locks graphics, cards &amp; accents across all scenes
            </span>
          </div>
        )}
      </div>
    </div>
  );
}

```


### File: `UILibrary/TasteReferenceBoard.tsx` (313 lines)

```tsx
"use client";

import React, { useEffect, useState } from "react";
import {
  BookmarkPlus,
  ExternalLink,
  Layers,
  Palette,
  Plus,
  Sparkles,
  Trash2,
  Type,
  Zap,
} from "lucide-react";
import type { CanvasTexture } from "@/video-components/backgrounds/backgroundColors";
import type { SceneTransitionStyle } from "@/UILibrary/videoscenes";
import {
  PLATFORM_LABELS,
  STARTER_TASTE_REFERENCES,
  loadTasteReferences,
  removeTasteReference,
  saveTasteReference,
  type ReferencePacingStyle,
  type ReferencePlatform,
  type TasteReferenceItem,
} from "@/lib/tasteReferences";

export interface TasteReferenceBoardProps {
  currentThemeId: string;
  currentFontFamily: string;
  currentPacingStyle: ReferencePacingStyle;
  currentTransitionStyle: SceneTransitionStyle;
  currentTexture: CanvasTexture;
  onApplyColors: (paletteThemeId: string) => void;
  onApplyPacingAndTransition: (pacing: ReferencePacingStyle, transition: SceneTransitionStyle) => void;
  onApplyFontAndTexture: (fontFamily: string, texture: CanvasTexture) => void;
}

export function TasteReferenceBoard({
  currentThemeId,
  currentFontFamily,
  currentPacingStyle,
  currentTransitionStyle,
  currentTexture,
  onApplyColors,
  onApplyPacingAndTransition,
  onApplyFontAndTexture,
}: TasteReferenceBoardProps) {
  const [references, setReferences] = useState<TasteReferenceItem[]>(STARTER_TASTE_REFERENCES);
  const [showAddForm, setShowAddForm] = useState(false);

  const [colorSourceTitle, setColorSourceTitle] = useState<string | null>(null);
  const [pacingSourceTitle, setPacingSourceTitle] = useState<string | null>(null);
  const [typeSourceTitle, setTypeSourceTitle] = useState<string | null>(null);

  const [title, setTitle] = useState("");
  const [platform, setPlatform] = useState<ReferencePlatform>("behance");
  const [url, setUrl] = useState("");
  const [whyItWorks, setWhyItWorks] = useState("");

  useEffect(() => {
    const id = window.setTimeout(() => {
      setReferences(loadTasteReferences());
    }, 0);
    return () => window.clearTimeout(id);
  }, []);

  const handleSaveCurrentAsReference = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    const next = saveTasteReference({
      title,
      platform,
      url,
      whyItWorks,
      paletteThemeId: currentThemeId,
      fontFamily: currentFontFamily,
      pacingStyle: currentPacingStyle,
      transitionStyle: currentTransitionStyle,
      canvasTexture: currentTexture,
    });
    setReferences(next);
    setTitle("");
    setUrl("");
    setWhyItWorks("");
    setShowAddForm(false);
  };

  const handleDelete = (id: string) => {
    setReferences(removeTasteReference(id));
  };

  return (
    <div className="rounded-3xl border border-slate-200 bg-white p-6 sm:p-8 shadow-sm space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-4 border-b border-slate-100">
        <div className="flex items-start gap-3">
          <div className="h-11 w-11 rounded-2xl bg-gradient-to-br from-violet-600 to-orange-500 text-white flex items-center justify-center shadow-sm shrink-0">
            <Layers size={20} />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="text-lg font-black text-slate-900 tracking-tight">
                Taste &amp; Reference Board
              </h3>
              <span className="text-[10px] font-extrabold uppercase px-2.5 py-0.5 rounded-full bg-violet-50 text-violet-700 border border-violet-200 font-mono">
                Mix &amp; Match Ideas
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              Save edits from Instagram, Pinterest, Behance &amp; Dribbble, note why they work, and combine colors from one with pacing or texture from another.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setShowAddForm((prev) => !prev)}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-orange-600 hover:bg-orange-700 text-white text-xs font-black transition cursor-pointer shrink-0"
        >
          <Plus size={14} />
          <span>{showAddForm ? "Close Form" : "Save Reference"}</span>
        </button>
      </div>

      {/* Active Mix & Match Recipe Strip */}
      {(colorSourceTitle || pacingSourceTitle || typeSourceTitle) && (
        <div className="rounded-2xl border border-violet-200 bg-violet-50/50 px-4 py-2.5 flex flex-wrap items-center gap-2 text-[11px]">
          <span className="inline-flex items-center gap-1 font-black text-violet-800">
            <Sparkles size={12} />
            Active Blend:
          </span>
          {colorSourceTitle && (
            <span className="px-2 py-0.5 rounded-full bg-white border border-sky-200 text-sky-800 font-bold">
              Colors: {colorSourceTitle}
            </span>
          )}
          {pacingSourceTitle && (
            <span className="px-2 py-0.5 rounded-full bg-white border border-orange-200 text-orange-800 font-bold">
              Pacing &amp; Cuts: {pacingSourceTitle}
            </span>
          )}
          {typeSourceTitle && (
            <span className="px-2 py-0.5 rounded-full bg-white border border-amber-200 text-amber-800 font-bold">
              Font &amp; Texture: {typeSourceTitle}
            </span>
          )}
        </div>
      )}

      {/* Save Reference Form (captures current studio settings + observation note) */}
      {showAddForm && (
        <form
          onSubmit={handleSaveCurrentAsReference}
          className="rounded-2xl border border-orange-200 bg-orange-50/40 p-4 space-y-3"
        >
          <div className="flex items-center gap-2 text-xs font-black text-slate-900">
            <BookmarkPlus size={14} className="text-orange-600" />
            <span>Save Admired Reference &amp; Study Why It Works</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Reference title (e.g., Iman Documentary Hook)"
              className="sm:col-span-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-orange-500"
            />
            <select
              value={platform}
              onChange={(e) => setPlatform(e.target.value as ReferencePlatform)}
              className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-800 focus:outline-none focus:border-orange-500"
            >
              <option value="instagram">Instagram</option>
              <option value="pinterest">Pinterest</option>
              <option value="behance">Behance</option>
              <option value="dribbble">Dribbble</option>
              <option value="youtube">YouTube</option>
              <option value="other">Other</option>
            </select>
          </div>
          <input
            type="url"
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            placeholder="Optional link (https://instagram.com/... or behance.net/...)"
            className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-orange-500"
          />
          <textarea
            rows={2}
            value={whyItWorks}
            onChange={(e) => setWhyItWorks(e.target.value)}
            placeholder="Why does this edit work? (e.g., 60-30-10 warm palette + crisp J-cuts + generous margins)"
            className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-orange-500"
          />
          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500">
            <span>
              Captures current studio traits: <strong>{currentThemeId}</strong> ·{" "}
              <strong>{currentFontFamily}</strong> · <strong>{currentPacingStyle}</strong> ·{" "}
              <strong>{currentTexture}</strong>
            </span>
            <button
              type="submit"
              className="px-4 py-2 rounded-xl bg-orange-600 hover:bg-orange-700 text-white text-xs font-black cursor-pointer"
            >
              Save to Board
            </button>
          </div>
        </form>
      )}

      {/* Reference Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
        {references.map((item) => (
          <div
            key={item.id}
            className="rounded-2xl border border-slate-200 bg-slate-50/60 p-4 flex flex-col justify-between gap-3 hover:border-orange-300 transition"
          >
            <div className="space-y-2">
              <div className="flex items-start justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2 min-w-0">
                  <span className="text-[10px] font-extrabold uppercase px-2 py-0.5 rounded-full bg-slate-900 text-white">
                    {PLATFORM_LABELS[item.platform]}
                  </span>
                  <h4 className="text-xs font-black text-slate-900 truncate">{item.title}</h4>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  {item.url && (
                    <a
                      href={item.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="p-1 rounded-lg text-slate-400 hover:text-sky-600 hover:bg-sky-50 transition"
                      title="Open original reference"
                    >
                      <ExternalLink size={12} />
                    </a>
                  )}
                  {!item.isStarter && (
                    <button
                      type="button"
                      onClick={() => handleDelete(item.id)}
                      className="p-1 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 transition cursor-pointer"
                      title="Remove reference"
                    >
                      <Trash2 size={12} />
                    </button>
                  )}
                </div>
              </div>

              <p className="text-[11px] text-slate-600 leading-relaxed bg-white rounded-xl border border-slate-200/80 px-3 py-2">
                <strong className="text-slate-800">Why it works: </strong>
                {item.whyItWorks}
              </p>
            </div>

            {/* Selective Mix & Match Controls */}
            <div className="flex flex-wrap items-center gap-1.5 pt-1">
              {item.paletteThemeId && (
                <button
                  type="button"
                  onClick={() => {
                    onApplyColors(item.paletteThemeId!);
                    setColorSourceTitle(item.title);
                  }}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-sky-200 bg-sky-50 hover:bg-sky-100 text-sky-800 text-[10px] font-bold transition cursor-pointer"
                >
                  <Palette size={11} />
                  <span>Use Colors</span>
                </button>
              )}
              {(item.pacingStyle || item.transitionStyle) && (
                <button
                  type="button"
                  onClick={() => {
                    onApplyPacingAndTransition(
                      item.pacingStyle || currentPacingStyle,
                      (item.transitionStyle as SceneTransitionStyle) || currentTransitionStyle
                    );
                    setPacingSourceTitle(item.title);
                  }}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-orange-200 bg-orange-50 hover:bg-orange-100 text-orange-800 text-[10px] font-bold transition cursor-pointer"
                >
                  <Zap size={11} />
                  <span>Use Pacing &amp; Cuts</span>
                </button>
              )}
              {(item.fontFamily || item.canvasTexture) && (
                <button
                  type="button"
                  onClick={() => {
                    onApplyFontAndTexture(
                      item.fontFamily || currentFontFamily,
                      item.canvasTexture || currentTexture
                    );
                    setTypeSourceTitle(item.title);
                  }}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-amber-200 bg-amber-50 hover:bg-amber-100 text-amber-800 text-[10px] font-bold transition cursor-pointer"
                >
                  <Type size={11} />
                  <span>Use Font &amp; Texture</span>
                </button>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

```


### File: `UILibrary/FrameByFramePreviewPanel.tsx` (327 lines)

```tsx
"use client";

import React, { useMemo, useState } from "react";
import { AlertTriangle, Clock, Eye, Film, Palette, Volume2 } from "lucide-react";
import type { CanvasTexture } from "@/video-components/backgrounds/backgroundColors";
import type { SceneTransitionStyle } from "@/UILibrary/videoscenes";
import { MicroTemplateRenderer } from "@/video-components/visualLibraryIndex";
import {
  buildMainPipelineMicroTemplateBeat,
  createDefaultMainPipelineCaptionConfig,
  createDefaultMainPipelineVisualStyleConfig,
} from "@/lib/main-pipeline";
import {
  buildFrameByFramePlan,
  type StyleDirectionOption,
} from "@/services/ai/video-planner/frameByFramePlanner";

export interface FrameByFramePreviewPanelProps {
  scenes: Array<{
    sceneNumber?: number;
    heading?: string;
    duration?: number;
    narrationSegment?: { text?: string; startSeconds?: number; endSeconds?: number };
    visualStartFrame?: number;
    visualEndFrame?: number;
    bulletItems?: unknown[];
    steps?: unknown[];
    graphicZonePlan?: {
      reservedSlot?: string;
      allowFloatingStickers?: boolean;
    };
  }>;
  sfxEvents?: Array<{ startFrame: number; sfxType?: string }>;
  selectedSceneNum: number | null;
  currentBackgroundTheme: string;
  fontFamily?: string;
  aspectRatio?: "16:9" | "9:16";
  fps?: number;
  onSeekToFrame: (frame: number, sceneNum?: number) => void;
  onTestStyleDirection: (direction: {
    backgroundTheme: string;
    canvasTexture: CanvasTexture;
    transitionStyle: SceneTransitionStyle;
    directionId: string;
  }) => void;
}

export function FrameByFramePreviewPanel({
  scenes,
  sfxEvents = [],
  selectedSceneNum,
  currentBackgroundTheme,
  fontFamily = "Montserrat",
  aspectRatio = "16:9",
  fps = 30,
  onSeekToFrame,
  onTestStyleDirection,
}: FrameByFramePreviewPanelProps) {
  const [activeDirectionId, setActiveDirectionId] = useState<string | null>(null);
  const [showAllScenes, setShowAllScenes] = useState(false);
  const [beatTimeSec, setBeatTimeSec] = useState<number>(1.2);

  const plan = useMemo(
    () => buildFrameByFramePlan(scenes, fps, sfxEvents, currentBackgroundTheme),
    [scenes, fps, sfxEvents, currentBackgroundTheme]
  );

  const targetSceneNum = selectedSceneNum || Number(scenes[0]?.sceneNumber || 1);
  const activeScene = scenes.find((s, i) => Number(s.sceneNumber || i + 1) === targetSceneNum) || scenes[0];

  const activeItems = useMemo(() => {
    const rawList = activeScene?.bulletItems?.length
      ? activeScene.bulletItems
      : activeScene?.steps?.length
        ? activeScene.steps
        : [];
    return rawList
      .map((item) => {
        if (typeof item === "string") return item.trim();
        if (item && typeof item === "object") {
          const rec = item as Record<string, unknown>;
          return String(rec.title ?? rec.text ?? rec.label ?? "").trim();
        }
        return "";
      })
      .filter(Boolean);
  }, [activeScene]);

  const beatPreview = useMemo(() => {
    if (!activeScene) return null;
    const durationSec = Math.max(1.5, Number(activeScene.duration || 3.5));
    const text =
      (activeScene.heading || activeScene.narrationSegment?.text || "Key Visual Beat").trim();
    return buildMainPipelineMicroTemplateBeat({
      aspectRatio,
      creativeConfig: {
        visualStyle: createDefaultMainPipelineVisualStyleConfig(aspectRatio, {
          fontFamily,
          backgroundTheme: currentBackgroundTheme || "dark-studio",
        }),
        captions: createDefaultMainPipelineCaptionConfig(aspectRatio),
      },
      text,
      items: activeItems.length > 0 ? activeItems : undefined,
      timeSeconds: Math.min(durationSec, Math.max(0, beatTimeSec)),
      durationSeconds: durationSec,
      stepNumber: targetSceneNum,
      totalSteps: Math.max(1, scenes.length),
      beatIndex: Math.max(0, targetSceneNum - 1),
    });
  }, [activeItems, activeScene, aspectRatio, beatTimeSec, currentBackgroundTheme, fontFamily, scenes.length, targetSceneNum]);

  if (scenes.length === 0) return null;
  const reservedZoneLabel = activeScene?.graphicZonePlan?.reservedSlot
    ? activeScene.graphicZonePlan.reservedSlot.replace(/-/g, " ")
    : "center hero clean";
  const floatingAllowed = activeScene?.graphicZonePlan?.allowFloatingStickers !== false;
  const visibleBeats = showAllScenes
    ? plan.beats
    : plan.beats.filter((b) => b.sceneNumber === targetSceneNum);

  const handleApplyDirection = (dir: StyleDirectionOption) => {
    setActiveDirectionId(dir.id);
    onTestStyleDirection({
      backgroundTheme: dir.backgroundTheme,
      canvasTexture: dir.canvasTexture,
      transitionStyle: dir.transitionStyle,
      directionId: dir.id,
    });
  };

  return (
    <div className="rounded-3xl border border-slate-200 bg-white p-5 sm:p-6 shadow-sm space-y-5">
      {/* Header + Preview Frame Quick Jump */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-4 border-b border-slate-100">
        <div className="flex items-start gap-3">
          <div className="h-10 w-10 rounded-xl bg-sky-50 border border-sky-200 text-sky-600 flex items-center justify-center shrink-0">
            <Film size={18} />
          </div>
          <div>
            <h3 className="text-sm sm:text-base font-black text-slate-900">
              Frame-by-Frame Plan &amp; 3-Direction Preview
            </h3>
            <p className="text-[11px] text-slate-500">
              Second-by-second timing, light ripple / audio-drop cues, and instant 3-direction style testing before rendering
            </p>
          </div>
        </div>

        {/* Preview Sample Frames */}
        <div className="flex flex-wrap items-center gap-1.5">
          {plan.previewSampleFrames.map((sample) => (
            <button
              key={`${sample.label}-${sample.frame}`}
              type="button"
              onClick={() => onSeekToFrame(sample.frame, sample.sceneNumber)}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-sky-200 bg-sky-50 hover:bg-sky-100 text-sky-800 text-[11px] font-bold transition cursor-pointer"
            >
              <Eye size={11} />
              <span>
                {sample.label} ({sample.sec}s)
              </span>
            </button>
          ))}
        </div>
      </div>

      {/* Clutter / Too-Red Warning Banner if triggered */}
      {plan.clutterOrRedWarning && (
        <div className="rounded-2xl border border-amber-200 bg-amber-50/70 px-4 py-2.5 flex items-center gap-2.5 text-xs text-amber-900">
          <AlertTriangle size={15} className="text-amber-600 shrink-0" />
          <span className="font-semibold">{plan.clutterOrRedWarning}</span>
        </div>
      )}

      {/* Reserved Graphic Zone Strip */}
      <div className="flex flex-wrap items-center gap-2 text-[11px]">
        <span className="px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200 font-bold capitalize">
          Reserved Zone: {reservedZoneLabel}
        </span>
        <span className="px-2.5 py-1 rounded-full bg-slate-100 text-slate-700 border border-slate-200 font-bold">
          Captions Protected (Bottom 14%)
        </span>
        <span
          className={`px-2.5 py-1 rounded-full border font-bold ${
            floatingAllowed
              ? "bg-sky-50 text-sky-800 border-sky-200"
              : "bg-amber-50 text-amber-800 border-amber-200"
          }`}
        >
          {floatingAllowed ? "Floating Overlays: Clear" : "Floating Overlays: Suppressed (Dense Scene)"}
        </span>
      </div>

      {/* Frame-by-Frame Breakdown */}
      <div className="space-y-2.5">
        <div className="flex items-center justify-between">
          <span className="text-xs font-black text-slate-900">
            {showAllScenes
              ? `All ${plan.beats.length} Frame Beats`
              : `Scene #${targetSceneNum} Frame Breakdown`}
          </span>
          <button
            type="button"
            onClick={() => setShowAllScenes((prev) => !prev)}
            className="text-[11px] font-bold text-sky-600 hover:underline cursor-pointer"
          >
            {showAllScenes ? `Focus Scene #${targetSceneNum}` : "Show All Scenes"}
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-56 overflow-y-auto pr-1">
          {visibleBeats.map((beat) => (
            <button
              key={beat.id}
              type="button"
              onClick={() => onSeekToFrame(beat.startFrame, beat.sceneNumber)}
              className="rounded-xl border border-slate-200 bg-slate-50/70 hover:border-sky-400 hover:bg-white p-2.5 text-left transition cursor-pointer space-y-1"
            >
              <div className="flex items-center justify-between gap-2 text-[10px] font-mono font-bold text-slate-500">
                <span className="inline-flex items-center gap-1 text-slate-800">
                  <Clock size={10} className="text-sky-600" />
                  #{beat.sceneNumber} · {beat.startSec}s–{beat.endSec}s
                </span>
                <span>
                  f{beat.startFrame}–f{beat.endFrame}
                </span>
              </div>
              <div className="text-[11px] font-black text-slate-900">{beat.beatLabel}</div>
              <div className="flex items-center justify-between gap-2 text-[10px]">
                <span className="px-1.5 py-0.5 rounded bg-violet-50 text-violet-700 border border-violet-200 font-bold">
                  {beat.visualAction}
                </span>
                <span className="inline-flex items-center gap-1 text-orange-700 font-bold">
                  <Volume2 size={10} />
                  {beat.audioCue} ({beat.audioDuckDb} dB)
                </span>
              </div>
            </button>
          ))}
        </div>
      </div>

      {/* Live 16:9 Micro-Template Beat Preview */}
      {beatPreview && (
        <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="text-xs font-black text-slate-900">
              Scene {targetSceneNum} Live Micro-Template ({beatPreview.template.name})
            </div>
            <div className="flex items-center gap-2 text-[11px] font-mono text-slate-500">
              <span>{aspectRatio}</span>
              <span>·</span>
              <span>{beatTimeSec.toFixed(1)}s</span>
              <input
                type="range"
                min={0}
                max={beatPreview.renderProps.durationSeconds ?? 3.5}
                step={0.05}
                value={beatTimeSec}
                onChange={(e) => setBeatTimeSec(Number(e.target.value))}
                aria-label="Scrub scene micro-template preview"
                className="w-28 accent-orange-600"
              />
            </div>
          </div>
          <div
            className="w-full max-w-[540px] mx-auto rounded-xl overflow-hidden border border-slate-200 shadow-sm"
            style={{
              aspectRatio: aspectRatio === "16:9" ? "16 / 9" : "9 / 16",
              backgroundColor: beatPreview.visualContext.palette.bg,
            }}
          >
            <MicroTemplateRenderer {...beatPreview.renderProps} />
          </div>
        </div>
      )}

      {/* Test 3 Style Directions */}
      <div className="space-y-2.5 pt-2 border-t border-slate-100">
        <div className="flex items-center justify-between">
          <span className="inline-flex items-center gap-1.5 text-xs font-black text-slate-900">
            <Palette size={13} className="text-orange-600" />
            <span>Test 3 Style Directions on Preview Frames</span>
          </span>
          <span className="text-[11px] text-slate-500">Click to preview live before rendering</span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {plan.styleDirections.map((dir) => {
            const isActive = activeDirectionId === dir.id;
            return (
              <button
                key={dir.id}
                type="button"
                onClick={() => handleApplyDirection(dir)}
                className={`rounded-2xl border p-3.5 text-left transition cursor-pointer space-y-2 ${
                  isActive
                    ? "border-orange-500 bg-orange-50/40 ring-2 ring-orange-500/20"
                    : "border-slate-200 bg-slate-50/50 hover:border-orange-300 hover:bg-white"
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-black text-slate-900">{dir.label}</span>
                  <div className="flex items-center gap-1">
                    {dir.previewSwatches.map((hex) => (
                      <span
                        key={hex}
                        style={{ backgroundColor: hex }}
                        className="w-3.5 h-3.5 rounded-full border border-slate-300"
                      />
                    ))}
                  </div>
                </div>
                <p className="text-[11px] text-slate-600 leading-snug">{dir.reason}</p>
                <div className="text-[10px] font-mono text-slate-500">
                  {dir.canvasTexture} · {dir.transitionStyle}
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}

```


### File: `UILibrary/videoscenes.tsx` (763 lines)

```tsx
"use client";

import React, { useMemo, useState } from "react";
import { Player, type PlayerRef } from "@/components/preview/PreviewComingSoon";
import { usePreviewPreload } from "./usePreviewPreload";
import {
  ArrowRight,
  BookmarkPlus,
  Edit3,
  Film,
  FolderHeart,
  Search,
  Sparkles,
  Trash2,
  Upload,
} from "lucide-react";
import {
  filterSavedBrollLibrary,
  isPersistableBrollUrl,
  type SavedBrollItem,
} from "@/lib/brollLibrary";
import {
  classifySceneColorLabel,
  TIMELINE_COLOR_LEGEND,
  TIMELINE_COLOR_SPECS,
  type TimelineTrackColorKey,
} from "@/lib/timelineColorLabels";

export type SceneTransitionStyle =
  | "crossfade"
  | "slide-push"
  | "zoom-whip"
  | "hard-cut"
  | "jump-cut"
  | "match-cut"
  | "action-cut"
  | "cross-cut"
  | "smash-cut"
  | "whip-pan"
  | "zoom-through"
  | "flash-cut"
  | "glitch-cut"
  | "blur-dissolve"
  | "iris-circle";

export interface VideoScenesProps {
  /** Remotion composition component to render inside the Player */
  compositionComponent: React.ComponentType<any>;
  inputProps: Record<string, unknown>;
  durationInFrames: number;
  compositionWidth?: number;
  compositionHeight?: number;
  fps?: number;
  playerRef?: React.RefObject<PlayerRef | null>;
  currentFrame: number;
  sceneBlueprint: any[];
  brollUrls: Record<number, string>;
  totalDurationSec: number;
  selectedSceneNum: number | null;
  replanningSceneIndex: number | null;
  isPlanning: boolean;
  planningMessage?: string;
  hasSelectedFile?: boolean;
  transitionStyle: SceneTransitionStyle;
  onTransitionStyleChange: (style: SceneTransitionStyle) => void;
  onSelectAndSeekScene: (sceneNum: number, startSec: number) => void;
  onReplanScene: (sceneIdx: number) => void;
  onEditScene: (sceneIdx: number) => void;
  onUploadSceneImage: (sceneNum: number) => void;
  onRemoveSceneAsset: (sceneNum: number) => void;
  onTriggerPlanning?: () => void;
  onGoToUploadStep?: () => void;
  formatSec: (sec: number) => string;
  showCardEditButton?: boolean;
  showTransitionSelector?: boolean;
  savedBrollLibrary?: SavedBrollItem[];
  onSaveSceneBrollToLibrary?: (sceneNum: number, url: string, defaultLabel: string) => void;
  onAssignBrollFromLibrary?: (sceneNum: number, url: string) => void;
  onDeleteBrollFromLibrary?: (id: string) => void;
  sfxEvents?: Array<{ id?: string; sfxType?: string; startFrame: number }>;
  bgmEnabled?: boolean;
}

/**
 * Shared, studio-agnostic Scenes Storyboard + Remotion Player Live Preview + Filmstrip + Transitions.
 */
export function VideoScenes({
  compositionComponent,
  inputProps,
  durationInFrames,
  compositionWidth = 1920,
  compositionHeight = 1080,
  fps = 30,
  playerRef,
  currentFrame,
  sceneBlueprint,
  brollUrls,
  totalDurationSec,
  selectedSceneNum,
  replanningSceneIndex,
  isPlanning,
  planningMessage,
  hasSelectedFile = false,
  transitionStyle,
  onTransitionStyleChange,
  onSelectAndSeekScene,
  onReplanScene,
  onEditScene,
  onUploadSceneImage,
  onRemoveSceneAsset,
  onTriggerPlanning,
  onGoToUploadStep,
  formatSec,
  showCardEditButton = true,
  showTransitionSelector = true,
  savedBrollLibrary = [],
  onSaveSceneBrollToLibrary,
  onAssignBrollFromLibrary,
  onDeleteBrollFromLibrary,
  sfxEvents = [],
  bgmEnabled = true,
}: VideoScenesProps) {
  const isVertical = compositionHeight > compositionWidth;
  const [brollSearch, setBrollSearch] = useState("");
  const [showBrollBank, setShowBrollBank] = useState(false);
  const [activeColorFilter, setActiveColorFilter] = useState<"all" | "motion-comp" | "broll-angle" | "text-beat">("all");
  const filteredSavedBroll = useMemo(
    () => filterSavedBrollLibrary(savedBrollLibrary, brollSearch),
    [savedBrollLibrary, brollSearch]
  );
  const activeTargetSceneNum = selectedSceneNum || Number(sceneBlueprint[0]?.sceneNumber || 1);
  const { isPreviewReady, preloadTimedOut } = usePreviewPreload({
    sceneBlueprint,
    brollUrls,
    sfxEvents,
    extraAudioUrls: [
      typeof inputProps?.audioSrc === "string" ? inputProps.audioSrc : undefined,
      typeof inputProps?.bgmUrl === "string" ? inputProps.bgmUrl : undefined,
      typeof inputProps?.musicUrl === "string" ? inputProps.musicUrl : undefined,
    ],
  });

  if (sceneBlueprint.length === 0) {
    if (isPlanning) {
      return (
        <div className="rounded-2xl border-2 border-dashed border-slate-200 bg-slate-50/70 p-8 sm:p-12 text-center space-y-3">
          <Sparkles size={32} className="mx-auto text-orange-500 animate-spin" />
          <p className="text-sm font-black text-slate-800">
            {planningMessage || "Creating your real video scenes from audio..."}
          </p>
          <p className="text-xs text-slate-500">
            Your storyboard and live preview will appear automatically once planning completes.
          </p>
        </div>
      );
    }

    return (
      <div className="rounded-2xl border border-dashed border-slate-200 bg-slate-50/60 p-6 sm:p-8 space-y-6">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-center">
          <div className="lg:col-span-5 space-y-2.5">
            <div className="text-xs font-black uppercase tracking-wider text-slate-500">
              Storyboard
            </div>
            <div className="rounded-xl border border-dashed border-slate-200 bg-white p-4 text-xs text-slate-500 leading-relaxed">
              No scenes generated yet. Upload your real voiceover or video in Step 1 so AI can build your timestamped storyboard scenes.
            </div>
          </div>
          <div className="lg:col-span-7">
            <div
              className={`${
                isVertical ? "aspect-[9/16] max-w-[260px] mx-auto" : "aspect-video w-full"
              } rounded-2xl border border-dashed border-slate-300 bg-white flex flex-col items-center justify-center gap-2.5 p-6 text-center`}
            >
              <div className="h-12 w-12 rounded-2xl bg-slate-100 text-slate-400 flex items-center justify-center">
                <Film size={22} />
              </div>
              <p className="text-sm font-black text-slate-800">
                Live Preview Ready After Upload
              </p>
              <p className="text-xs text-slate-500 max-w-sm">
                We never show fake or sample footage here — your preview will reflect your actual uploaded audio, captions, and scenes.
              </p>
            </div>
          </div>
        </div>

        <div className="flex justify-center pt-1">
          {hasSelectedFile && onTriggerPlanning ? (
            <button
              type="button"
              onClick={onTriggerPlanning}
              className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-orange-600 hover:bg-orange-700 text-white text-xs font-black transition shadow-xs cursor-pointer"
            >
              <Sparkles size={14} />
              <span>Generate Video Scenes</span>
            </button>
          ) : onGoToUploadStep ? (
            <button
              type="button"
              onClick={onGoToUploadStep}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-orange-600 hover:bg-orange-700 text-white text-xs font-bold transition shadow-xs cursor-pointer"
            >
              <span>Upload Audio in Step 1</span>
              <ArrowRight size={13} />
            </button>
          ) : null}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {/* Color Labels Legend & Quick Scan Filter */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-[11px] font-black uppercase tracking-wider text-slate-500 mr-1">
            Color Labels:
          </span>
          <button
            type="button"
            onClick={() => setActiveColorFilter("all")}
            className={`px-2.5 py-1 rounded-full text-[11px] font-bold border transition cursor-pointer ${
              activeColorFilter === "all"
                ? "border-slate-800 bg-slate-800 text-white"
                : "border-slate-200 bg-slate-50 text-slate-600 hover:border-slate-300"
            }`}
          >
            All ({sceneBlueprint.length})
          </button>
          {TIMELINE_COLOR_LEGEND.map((spec) => {
            const isFilterable = spec.key === "motion-comp" || spec.key === "broll-angle" || spec.key === "text-beat";
            const isActive = activeColorFilter === spec.key;
            if (!isFilterable) {
              return (
                <span
                  key={spec.key}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold border ${spec.badgeClass}`}
                >
                  <span className={`w-2 h-2 rounded-full ${spec.dotClass}`} />
                  <span>{spec.label}</span>
                </span>
              );
            }
            return (
              <button
                key={spec.key}
                type="button"
                onClick={() =>
                  setActiveColorFilter((cur) =>
                    cur === spec.key ? "all" : (spec.key as "motion-comp" | "broll-angle" | "text-beat")
                  )
                }
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold border transition cursor-pointer ${
                  isActive
                    ? "border-slate-900 bg-slate-900 text-white"
                    : `${spec.badgeClass} hover:opacity-85`
                }`}
              >
                <span className={`w-2 h-2 rounded-full ${spec.dotClass}`} />
                <span>{spec.label}</span>
              </button>
            );
          })}
        </div>
        <span className="text-[10px] font-mono text-slate-400">
          Shortcuts: Space Play · J/L Prev/Next · E Edit
        </span>
      </div>

      {/* 2-Column Workspace: Left Storyboard List + Right Remotion Player */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <div className="lg:col-span-5 flex flex-col rounded-2xl border border-slate-200 bg-slate-50/70 overflow-hidden">
          <div className="flex items-center justify-between px-4 py-3 border-b border-slate-200 bg-white">
            <span className="text-xs font-black text-slate-900 uppercase tracking-wider">
              Storyboard
            </span>
            <span className="text-[11px] font-bold text-slate-500">
              Click a scene to preview
            </span>
          </div>

          <div className="p-2.5 space-y-2 max-h-[430px] overflow-y-auto">
            {sceneBlueprint.map((sc, idx) => {
              const sceneNum = sc.sceneNumber || idx + 1;
              const cumulativeStart = sceneBlueprint
                .slice(0, idx)
                .reduce((acc, s) => acc + Number(s.duration || 5), 0);
              const sceneStartSec = Number(
                sc.narrationSegment?.startSeconds ?? sc.startSeconds ?? cumulativeStart
              );
              const sceneDurSec = Number(sc.duration || 5);
              const sceneEndSec = sceneStartSec + sceneDurSec;
              const isSelected = selectedSceneNum === sceneNum;
              const playbackSec = currentFrame / fps;
              const isPlayingThisScene =
                playbackSec >= sceneStartSec && playbackSec < sceneEndSec;
              const isReplanningThis = replanningSceneIndex === idx;
              const layoutLabel = String(sc.layoutType || "card_concept").replace(/_/g, " ");
              const hasVisual = Boolean(brollUrls[sceneNum] || sc.assetUrl || sc.brollUrl);
              const colorKey = classifySceneColorLabel(sc, hasVisual);
              const colorSpec = TIMELINE_COLOR_SPECS[colorKey];
              if (activeColorFilter !== "all" && activeColorFilter !== colorKey) {
                return null;
              }

              return (
                <div
                  key={`storyboard-row-${sceneNum}`}
                  onClick={() => onSelectAndSeekScene(sceneNum, sceneStartSec)}
                  className={`rounded-xl border p-3 transition-all cursor-pointer space-y-1.5 ${colorSpec.leftBorderClass} ${
                    isSelected || isPlayingThisScene
                      ? "border-orange-400 bg-white shadow-sm ring-1 ring-orange-500/20"
                      : "border-slate-200/80 bg-white/85 hover:border-orange-300 hover:bg-white"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className={`inline-flex items-center justify-center w-5 h-5 rounded-md text-[11px] font-mono font-black shrink-0 ${
                          isSelected || isPlayingThisScene
                            ? "bg-orange-600 text-white"
                            : "bg-slate-800 text-white"
                        }`}
                      >
                        {sceneNum}
                      </span>
                      <span className="text-[11px] font-mono font-bold text-slate-500 shrink-0">
                        {formatSec(Math.round(sceneStartSec))}–{formatSec(Math.round(sceneEndSec))}
                      </span>
                      <span className={`inline-flex items-center gap-1 text-[10px] font-bold px-1.5 py-0.5 rounded border shrink-0 ${colorSpec.badgeClass}`}>
                        <span className={`w-1.5 h-1.5 rounded-full ${colorSpec.dotClass}`} />
                        <span>{colorSpec.label}</span>
                      </span>
                      <span className="text-[10px] font-bold uppercase tracking-wide px-1.5 py-0.5 rounded bg-slate-100 text-slate-600 truncate">
                        {layoutLabel}
                      </span>
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onReplanScene(idx);
                        }}
                        disabled={replanningSceneIndex !== null}
                        className="p-1 rounded-md text-slate-500 hover:text-orange-600 hover:bg-orange-50 transition cursor-pointer disabled:opacity-50"
                        title="Re-plan scene with AI"
                      >
                        <Sparkles
                          size={12}
                          className={isReplanningThis ? "animate-spin text-orange-600" : ""}
                        />
                      </button>
                      {showCardEditButton && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onEditScene(idx);
                          }}
                          className="inline-flex items-center gap-1 px-2 py-1 rounded-md text-[10px] font-bold text-slate-600 hover:text-orange-700 hover:bg-orange-50 transition cursor-pointer"
                          title="Edit scene text & layout"
                        >
                          <Edit3 size={11} />
                          <span>Edit</span>
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onUploadSceneImage(sceneNum);
                        }}
                        className="p-1 rounded-md text-slate-500 hover:text-orange-600 hover:bg-orange-50 transition cursor-pointer"
                        title="Upload image for this scene"
                      >
                        <Upload size={12} />
                      </button>
                    </div>
                  </div>

                  <div className="text-xs font-black text-slate-900 line-clamp-1">
                    {sc.heading || sc.title || `Scene ${sceneNum}`}
                  </div>
                  <p className="text-[11px] text-slate-600 line-clamp-2 leading-snug">
                    {sc.narrationSegment?.text || sc.supportingText || sc.keyTakeaway}
                  </p>
                </div>
              );
            })}
          </div>
        </div>

        {/* Right Column: Live Remotion Player */}
        <div className="lg:col-span-7 space-y-2.5">
          <div
            className={`relative ${
              isVertical ? "aspect-[9/16] max-w-[320px] mx-auto" : "aspect-video w-full"
            } rounded-2xl overflow-hidden border border-slate-200 bg-slate-950 shadow-md`}
          >
            <Player
              ref={playerRef}
              component={compositionComponent}
              inputProps={inputProps}
              durationInFrames={durationInFrames}
              fps={fps}
              compositionWidth={compositionWidth}
              compositionHeight={compositionHeight}
              controls
              renderLoading={() => (
                <div className="flex h-full w-full items-center justify-center bg-slate-950 text-xs font-semibold text-slate-300">
                  Preparing preview...
                </div>
              )}
              style={{ width: "100%", height: "100%" }}
            />
            {!isPreviewReady && (
              <div className="absolute inset-0 z-20 flex flex-col items-center justify-center gap-2 bg-slate-950/80 backdrop-blur-xs text-xs font-semibold text-white">
                <span>{preloadTimedOut ? "Still loading media assets..." : "Preparing preview..."}</span>
                {preloadTimedOut && (
                  <span className="text-[11px] font-normal text-slate-300">
                    Slow network detected — waiting for assets before starting playback
                  </span>
                )}
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 px-1 text-[11px] text-slate-500">
            <span className="font-mono font-bold text-slate-700">
              Preview: {formatSec(Math.floor(currentFrame / fps))} / {formatSec(totalDurationSec)}
            </span>
            <div className="flex items-center gap-2 flex-wrap">
              {(() => {
                const activeIdx = selectedSceneNum
                  ? Math.max(0, sceneBlueprint.findIndex((s, i) => (s.sceneNumber || i + 1) === selectedSceneNum))
                  : 0;
                const activeNum = sceneBlueprint[activeIdx]?.sceneNumber || activeIdx + 1;
                return (
                  <button
                    type="button"
                    onClick={() => onEditScene(activeIdx)}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border border-slate-200 bg-white hover:border-orange-300 hover:text-orange-700 text-[11px] font-bold text-slate-700 transition cursor-pointer"
                  >
                    <Edit3 size={11} />
                    <span>Edit Scene #{activeNum}</span>
                  </button>
                );
              })()}
              {onGoToUploadStep && (
                <button
                  type="button"
                  onClick={onGoToUploadStep}
                  className="text-[11px] font-bold text-slate-600 hover:text-orange-600 hover:underline transition cursor-pointer"
                >
                  Edit Transcription →
                </button>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Horizontal Scene Filmstrip */}
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <span className="text-xs font-black text-slate-900">Scene Filmstrip</span>
          <span className="text-[11px] text-slate-500">
            Click any thumbnail to jump preview &amp; assign visuals
          </span>
        </div>

        <div className="flex items-stretch gap-2.5 overflow-x-auto pb-2 pt-0.5">
          {sceneBlueprint.map((sc, idx) => {
            const sceneNum = sc.sceneNumber || idx + 1;
            const assetUrl = brollUrls[sceneNum] || sc.assetUrl;
            const cumulativeStart = sceneBlueprint
              .slice(0, idx)
              .reduce((acc, s) => acc + Number(s.duration || 5), 0);
            const sceneStartSec = Number(
              sc.narrationSegment?.startSeconds ?? sc.startSeconds ?? cumulativeStart
            );
            const sceneDurSec = Number(sc.duration || 5);
            const isSelected = selectedSceneNum === sceneNum;
            const playbackSec = currentFrame / fps;
            const isPlayingThisScene =
              playbackSec >= sceneStartSec && playbackSec < sceneStartSec + sceneDurSec;
            const filmColorKey = classifySceneColorLabel(sc, Boolean(assetUrl && !assetUrl.endsWith(".html")));
            const filmColorSpec = TIMELINE_COLOR_SPECS[filmColorKey];

            return (
              <div
                key={`filmstrip-thumb-${sceneNum}`}
                onClick={() => onSelectAndSeekScene(sceneNum, sceneStartSec)}
                className={`group relative ${isVertical ? "w-24" : "w-40"} shrink-0 rounded-xl border overflow-hidden cursor-pointer transition-all ${
                  isSelected || isPlayingThisScene
                    ? "border-orange-600 ring-2 ring-orange-500/30 shadow-md"
                    : "border-slate-200 hover:border-orange-300"
                }`}
              >
                <div className={`h-1.5 w-full ${filmColorSpec.dotClass}`} title={filmColorSpec.label} />
                <div className={`relative ${isVertical ? "aspect-[9/16]" : "aspect-video"} w-full bg-slate-900 flex items-center justify-center overflow-hidden`}>
                  {assetUrl && !assetUrl.endsWith(".html") ? (
                    <img
                      src={assetUrl}
                      alt={sc.heading || `Scene ${sceneNum}`}
                      className="w-full h-full object-cover group-hover:scale-105 transition duration-300"
                    />
                  ) : (
                    <div className="w-full h-full p-2 flex flex-col justify-center bg-slate-800 text-left">
                      <span className="text-[9px] font-bold uppercase text-orange-400 truncate">
                        {String(sc.layoutType || "scene").replace(/_/g, " ")}
                      </span>
                      <span className="text-[10px] font-bold text-white line-clamp-2 leading-tight mt-0.5">
                        {sc.heading || `Scene ${sceneNum}`}
                      </span>
                    </div>
                  )}

                  <span className="absolute top-1.5 left-1.5 px-1.5 py-0.5 rounded bg-slate-950/80 text-white text-[10px] font-mono font-black">
                    #{sceneNum}
                  </span>
                  <span className="absolute bottom-1.5 right-1.5 px-1.5 py-0.5 rounded bg-slate-950/80 text-white text-[9px] font-mono">
                    {sceneDurSec.toFixed(1)}s
                  </span>

                  {assetUrl && !assetUrl.endsWith(".html") && (
                    <div className="absolute top-1.5 right-1.5 flex items-center gap-1 opacity-0 group-hover:opacity-100 transition">
                      {onSaveSceneBrollToLibrary && isPersistableBrollUrl(assetUrl) && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onSaveSceneBrollToLibrary(
                              sceneNum,
                              assetUrl,
                              String(sc.heading || sc.title || `Scene ${sceneNum}`)
                            );
                          }}
                          className="p-1 rounded bg-slate-950/85 hover:bg-orange-600 text-white transition cursor-pointer"
                          title="Save & label in B-Roll Library"
                        >
                          <BookmarkPlus size={10} />
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onRemoveSceneAsset(sceneNum);
                        }}
                        className="p-1 rounded bg-slate-950/85 hover:bg-red-600 text-white transition cursor-pointer"
                        title="Remove visual"
                      >
                        <Trash2 size={10} />
                      </button>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Color-Coded Multi-Track Timeline Overview */}
      <div className="rounded-2xl border border-slate-200 bg-white p-3.5 space-y-2">
        <div className="flex items-center justify-between text-[11px]">
          <span className="font-black text-slate-900">Color-Coded Track Overview</span>
          <span className="font-mono text-slate-500">
            Visuals + Motion Comps · {sfxEvents.length} SFX · {bgmEnabled ? "Music ON" : "Music OFF"}
          </span>
        </div>

        {/* Track 1: Visual / Motion Comps / B-Roll */}
        <div className="flex items-center gap-2">
          <span className="w-20 shrink-0 text-[10px] font-bold text-slate-500">Visuals</span>
          <div className="flex-1 h-4 rounded-md bg-slate-100 overflow-hidden flex gap-0.5 p-0.5">
            {sceneBlueprint.map((sc, idx) => {
              const sceneNum = sc.sceneNumber || idx + 1;
              const dur = Math.max(1, Number(sc.duration || 5));
              const pct = totalDurationSec > 0 ? Math.max(2, (dur / totalDurationSec) * 100) : 100 / Math.max(1, sceneBlueprint.length);
              const startSec = Number(sc.narrationSegment?.startSeconds ?? sc.startSeconds ?? 0);
              const hasVis = Boolean(brollUrls[sceneNum] || sc.assetUrl || sc.brollUrl);
              const spec = TIMELINE_COLOR_SPECS[classifySceneColorLabel(sc, hasVis)];
              return (
                <button
                  key={`track-vis-${sceneNum}`}
                  type="button"
                  onClick={() => onSelectAndSeekScene(sceneNum, startSec)}
                  style={{ width: `${pct}%` }}
                  title={`#${sceneNum} (${spec.label}): ${sc.heading || "Scene"}`}
                  className={`h-full rounded-xs transition cursor-pointer ${spec.barClass}`}
                />
              );
            })}
          </div>
        </div>

        {/* Track 2: SFX Cues */}
        <div className="flex items-center gap-2">
          <span className="w-20 shrink-0 text-[10px] font-bold text-orange-700">SFX Cues</span>
          <div className="relative flex-1 h-3 rounded-md bg-orange-50/70 border border-orange-100 overflow-hidden">
            {sfxEvents.map((ev, idx) => {
              const leftPct = durationInFrames > 0 ? Math.min(98, Math.max(0, (ev.startFrame / durationInFrames) * 100)) : 0;
              return (
                <span
                  key={ev.id || `sfx-marker-${idx}`}
                  style={{ left: `${leftPct}%` }}
                  title={`SFX: ${ev.sfxType || "cue"} @ ${formatSec(Math.round(ev.startFrame / fps))}`}
                  className="absolute top-0.5 bottom-0.5 w-1.5 rounded-full bg-orange-500"
                />
              );
            })}
          </div>
        </div>

        {/* Track 3: Music Bed */}
        <div className="flex items-center gap-2">
          <span className="w-20 shrink-0 text-[10px] font-bold text-emerald-700">Music Bed</span>
          <div className="flex-1 h-2.5 rounded-md bg-slate-100 overflow-hidden">
            <div
              className={`h-full w-full ${bgmEnabled ? TIMELINE_COLOR_SPECS["music-bed"].barClass : "bg-slate-300"}`}
              title={bgmEnabled ? "Background Music Bed (Auto-ducked on speech)" : "Background Music Muted"}
            />
          </div>
        </div>
      </div>

      {/* Reusable B-Roll Library Bank */}
      {onAssignBrollFromLibrary && (
        <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => setShowBrollBank((prev) => !prev)}
              className="flex items-center gap-2 text-left cursor-pointer"
            >
              <FolderHeart size={15} className="text-orange-600" />
              <span className="text-xs font-black text-slate-900">
                Reusable B-Roll Library ({savedBrollLibrary.length})
              </span>
              <span className="text-[11px] text-slate-500">
                {showBrollBank ? "Hide bank" : "Click to reuse saved clips on Scene #" + activeTargetSceneNum}
              </span>
            </button>

            {showBrollBank && savedBrollLibrary.length > 0 && (
              <div className="relative w-full sm:w-56">
                <Search size={12} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={brollSearch}
                  onChange={(e) => setBrollSearch(e.target.value)}
                  placeholder="Search label or tag..."
                  className="w-full rounded-lg border border-slate-200 bg-white pl-7 pr-2.5 py-1 text-[11px] text-slate-800 focus:outline-none focus:border-orange-500"
                />
              </div>
            )}
          </div>

          {showBrollBank && (
            savedBrollLibrary.length === 0 ? (
              <p className="text-[11px] text-slate-500">
                Hover any scene thumbnail above and click the bookmark icon to save & label strong clips for future projects.
              </p>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-6 gap-2.5">
                {filteredSavedBroll.map((item) => (
                  <div
                    key={item.id}
                    className="group relative rounded-xl border border-slate-200 bg-white overflow-hidden hover:border-orange-400 transition"
                  >
                    <button
                      type="button"
                      onClick={() => onAssignBrollFromLibrary(activeTargetSceneNum, item.url)}
                      className="w-full text-left cursor-pointer"
                      title={`Apply "${item.label}" to Scene #${activeTargetSceneNum}`}
                    >
                      <div className="aspect-video w-full bg-slate-900 overflow-hidden">
                        <img
                          src={item.url}
                          alt={item.label}
                          className="w-full h-full object-cover group-hover:scale-105 transition duration-200"
                        />
                      </div>
                      <div className="p-1.5">
                        <div className="text-[10px] font-bold text-slate-800 truncate">{item.label}</div>
                        <div className="text-[9px] text-slate-400 truncate">
                          Apply to #{activeTargetSceneNum}
                        </div>
                      </div>
                    </button>
                    {onDeleteBrollFromLibrary && (
                      <button
                        type="button"
                        onClick={() => onDeleteBrollFromLibrary(item.id)}
                        className="absolute top-1 right-1 p-1 rounded bg-slate-950/75 hover:bg-red-600 text-white opacity-0 group-hover:opacity-100 transition cursor-pointer"
                        title="Remove from B-Roll Library"
                      >
                        <Trash2 size={10} />
                      </button>
                    )}
                  </div>
                ))}
              </div>
            )
          )}
        </div>
      )}

      {/* Scene Transition Selector (hidden when AI auto-manages transitions) */}
      {showTransitionSelector && (
        <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-black text-slate-900">Scene Transition Style</span>
            <span className="text-[11px] text-slate-500">Applied between every scene change</span>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {[
              { id: "crossfade" as const, label: "Smooth Crossfade", desc: "Clean cinema blend" },
              { id: "slide-push" as const, label: "Slide Push", desc: "Dynamic lateral move" },
              { id: "zoom-whip" as const, label: "Zoom Whip", desc: "High-energy YouTube cut" },
              { id: "hard-cut" as const, label: "Standard Cut", desc: "Instant straight cut" },
              { id: "jump-cut" as const, label: "Jump Cut", desc: "112% punch-in fast pace" },
              { id: "match-cut" as const, label: "Match Cut", desc: "Shared focal shape link" },
              { id: "action-cut" as const, label: "Action Cut", desc: "Mid-motion carry cut" },
              { id: "cross-cut" as const, label: "Cross Cut", desc: "Parallel A/B story weave" },
              { id: "smash-cut" as const, label: "Smash Cut", desc: "Abrupt contrast impact" },
              { id: "whip-pan" as const, label: "Whip Pan", desc: "Fast motion-blur swipe" },
              { id: "zoom-through" as const, label: "Zoom Through", desc: "Forward camera push cut" },
              { id: "blur-dissolve" as const, label: "Blur Dissolve", desc: "Soft focus-pull blend" },
              { id: "glitch-cut" as const, label: "Glitch Cut", desc: "Crisp tech slice cut" },
            ].map((tr) => {
              const isTrActive = transitionStyle === tr.id;
              return (
                <button
                  key={tr.id}
                  type="button"
                  onClick={() => onTransitionStyleChange(tr.id)}
                  className={`px-3 py-2 rounded-xl border text-left transition cursor-pointer ${
                    isTrActive
                      ? "border-orange-500 bg-white ring-2 ring-orange-500/20 shadow-2xs"
                      : "border-slate-200 bg-white/70 hover:border-orange-300"
                  }`}
                >
                  <div className={`text-xs font-black ${isTrActive ? "text-orange-700" : "text-slate-800"}`}>
                    {tr.label}
                  </div>
                  <div className="text-[10px] text-slate-500 mt-0.5">{tr.desc}</div>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

```


### File: `UILibrary/CaptionPreviewWords.tsx` (12 lines)

```tsx
/**
 * Shared UI entry point for 9:16 caption preview helpers and the 32 caption presets.
 * Re-exports from Visual Library/engine/captions/captionStyles.tsx so 9:16 studios
 * never cross-import from 16:9 studio files (e.g. ImageToVideoStudio.tsx).
 */
export {
  THIRTY_TWO_CAPTION_STYLES,
  STYLE_PREVIEW_WORDS,
  renderPreviewCaptionWords,
} from '@/video-components/captions/captionStyles';


```


### File: `UILibrary/ModernToggleSwitch.tsx` (73 lines)

```tsx
'use client';

import React from 'react';
import { Check } from 'lucide-react';

export interface ModernToggleSwitchProps {
  checked: boolean;
  onChange: (val: boolean) => void;
  activeColor?: 'orange' | 'emerald' | 'violet';
  size?: 'sm' | 'md';
}

/**
 * Modern tactile on/off switch component (Clean iOS / Linear standard)
 */
export function ModernToggleSwitch({
  checked,
  onChange,
  activeColor = 'orange',
  size = 'md',
}: ModernToggleSwitchProps) {
  const isSm = size === 'sm';
  const wClass = isSm ? 'w-11 h-6' : 'w-[48px] h-7';
  const knobSize = isSm ? 'w-4 h-4' : 'w-5 h-5';
  const translateClass = checked
    ? isSm
      ? 'translate-x-5'
      : 'translate-x-[23px]'
    : 'translate-x-1';

  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={(e) => {
        e.stopPropagation();
        onChange(!checked);
      }}
      className={`relative inline-flex items-center ${wClass} rounded-full transition-all duration-200 ease-out cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 select-none shrink-0 ${
        checked
          ? activeColor === 'emerald'
            ? 'bg-gradient-to-r from-emerald-500 to-teal-500 shadow-sm shadow-emerald-500/25 ring-2 ring-emerald-500/20'
            : activeColor === 'violet'
              ? 'bg-gradient-to-r from-violet-600 to-indigo-600 shadow-sm shadow-violet-500/25 ring-2 ring-violet-500/20'
              : 'bg-gradient-to-r from-orange-500 to-amber-500 shadow-sm shadow-orange-500/25 ring-2 ring-orange-500/20'
          : 'bg-slate-200 border border-slate-300/80 shadow-inner'
      }`}
    >
      <span
        className={`inline-flex items-center justify-center ${knobSize} rounded-full bg-white shadow-md shadow-black/15 transition-transform duration-200 ease-out transform ${translateClass}`}
      >
        {checked ? (
          <Check
            size={isSm ? 10 : 12}
            strokeWidth={3}
            className={
              activeColor === 'emerald'
                ? 'text-emerald-600'
                : activeColor === 'violet'
                  ? 'text-violet-600'
                  : 'text-orange-600'
            }
          />
        ) : (
          <span className="w-1.5 h-1.5 rounded-full bg-slate-300" />
        )}
      </span>
    </button>
  );
}


```
