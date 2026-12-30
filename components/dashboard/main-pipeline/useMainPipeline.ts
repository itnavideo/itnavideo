"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/components/auth/AuthContext";
import { isFeatureLockedForUser } from "@/lib/billing/freeTierAccess";
import { useProjectDraft, type DraftPayload, type DraftSaveStatus } from "@/lib/hooks/useProjectDraft";
import {
  resolveVisualTokensFromMainPipeline,
  type MainPipelineVisualContext,
} from "@/video-components/core/mainPipelineBridge";
import {
  MAIN_PIPELINE_UPCOMING_PHASES,
  cancelMainPipelineRenderJob,
  computeAudioFingerprint,
  createDefaultMainPipelineAudioConfig,
  createDefaultMainPipelineCaptionConfig,
  createDefaultMainPipelineVisualStyleConfig,
    fetchMainPipelineEntitlement,
  fetchMainPipelineJobStatus,
  getMainPipelineVideoType,
  probeMediaMetadata,
  submitMainPipelineRenderJob,
  transcribeViaMainPipeline,
  uploadViaMainPipeline,
  type MainPipelineAudioConfig,
  type MainPipelineCaptionConfig,
  type MainPipelineEntitlement,
  type MainPipelineMediaMetadata,
  type MainPipelineRecentRender,
  type MainPipelineTranscriptResult,
  type MainPipelineUploadResult,
  type MainPipelineVideoMode,
  type MainPipelineVideoTypeConfig,
  type MainPipelineVisualStyleConfig,
} from "@/lib/main-pipeline";

export interface UseMainPipelineDraftOptions<T extends Record<string, unknown> = Record<string, unknown>> {
  enabled?: boolean;
  step: number;
  title?: string;
  state: T;
}

export interface UseMainPipelineOptions<T extends Record<string, unknown> = Record<string, unknown>> {
  mode: MainPipelineVideoMode;
  requireAuth?: boolean;
  returnUrl?: string;
  skipEntitlementFetch?: boolean;
  draft?: UseMainPipelineDraftOptions<T>;
  initialAudio?: Partial<MainPipelineAudioConfig>;
  initialVisualStyle?: Partial<MainPipelineVisualStyleConfig>;
  initialCaptions?: Partial<MainPipelineCaptionConfig>;
  initialRemoveAiWatermark?: boolean;
  recentRendersStorageKey?: string;
}

export interface UseMainPipelineResult<T extends Record<string, unknown> = Record<string, unknown>> {
  videoType: MainPipelineVideoTypeConfig;
  user: ReturnType<typeof useAuth>["user"];
  authLoading: boolean;
  entitlement: MainPipelineEntitlement | null;
  entitlementLoading: boolean;
  isLocked: boolean;
  hasAvailableCredits: boolean;
  remainingCredits: number | undefined;
  canUploadMedia: boolean;
  uploadGateReason: string | null;
  assertUploadAllowed: () => Promise<void>;
  refreshEntitlement: () => Promise<MainPipelineEntitlement | null>;
  uploadMedia: (file: File, onProgress?: (percent: number) => void) => Promise<MainPipelineUploadResult>;
  transcribeMedia: (
    params:
      | { mediaKey: string; fileName?: string; spokenLanguage?: string; maxSeconds?: number; audioFingerprint?: string }
      | { file: File; fileName?: string; spokenLanguage?: string; maxSeconds?: number; audioFingerprint?: string }
  ) => Promise<MainPipelineTranscriptResult>;
  computeFileFingerprint: (file: File, spokenLanguage?: string) => Promise<string>;
  submitRenderJob: <TResponse = Record<string, unknown>>(
    payload: Record<string, unknown>
  ) => Promise<TResponse>;
  fetchJobStatus: <TResponse = Record<string, unknown>>(params: {
    jobId?: string;
    renderId?: string;
    bucketName?: string;
    title?: string;
    mode?: string;
  }) => Promise<TResponse>;
  cancelRenderJob: (params: {
    jobId?: string;
    renderId?: string;
    bucketName?: string;
  }) => Promise<void>;
  draft: {
    pendingDraft: DraftPayload<T> | null;
    saveStatus: DraftSaveStatus;
    lastSavedAt: string | null;
    dismissDraftPrompt: () => void;
    clearDraft: () => void;
  };
  audio: MainPipelineAudioConfig;
  setAudio: React.Dispatch<React.SetStateAction<MainPipelineAudioConfig>>;
  updateAudio: (patch: Partial<MainPipelineAudioConfig>) => void;
  uploadCustomBgm: (fileOverride?: File | null) => Promise<string | undefined>;
  visualStyle: MainPipelineVisualStyleConfig;
  setVisualStyle: React.Dispatch<React.SetStateAction<MainPipelineVisualStyleConfig>>;
  updateVisualStyle: (patch: Partial<MainPipelineVisualStyleConfig>) => void;
  uploadCustomBackground: (fileOverride?: File | null) => Promise<string | undefined>;
  captions: MainPipelineCaptionConfig;
  setCaptions: React.Dispatch<React.SetStateAction<MainPipelineCaptionConfig>>;
  updateCaptions: (patch: Partial<MainPipelineCaptionConfig>) => void;
  visualContext: MainPipelineVisualContext;
  removeAiWatermark: boolean;
  setRemoveAiWatermark: React.Dispatch<React.SetStateAction<boolean>>;
  recentRenders: MainPipelineRecentRender[];
  addRecentRender: (item: MainPipelineRecentRender) => void;
  clearRecentRenders: () => void;
  probeMedia: (file: File) => Promise<MainPipelineMediaMetadata>;
  showCancelModal: boolean;
  setShowCancelModal: React.Dispatch<React.SetStateAction<boolean>>;
  isCancelling: boolean;
  confirmCancelRender: (params?: {
    jobId?: string;
    renderId?: string;
    bucketName?: string;
    onAfterCancel?: () => void;
  }) => Promise<void>;
  elapsedSeconds: number;
  startElapsedTimer: () => void;
  stopElapsedTimer: () => void;
  upcomingPhases: typeof MAIN_PIPELINE_UPCOMING_PHASES;
}

/**
 * Central React hook connecting every video type studio to Main Pipeline.
 * Handles:
 * 1. Pre-upload sign-in & credit/allowance verification
 * 2. Mid-way Draft & Resume persistence (localStorage + Supabase)
 * 3. Duplicate-audio fingerprinting & backend transcription reuse
 * 4. Presigned S3 upload and render job lifecycle
 */
export function useMainPipeline<T extends Record<string, unknown> = Record<string, unknown>>(
  options: UseMainPipelineOptions<T>
): UseMainPipelineResult<T> {
  const {
    mode,
    requireAuth = true,
    returnUrl,
    skipEntitlementFetch = false,
    draft: draftOptions,
    initialAudio,
    initialVisualStyle,
    initialCaptions,
    initialRemoveAiWatermark = true,
    recentRendersStorageKey,
  } = options;

  const router = useRouter();
  const { user, loading: authLoading } = useAuth();
  const videoType = useMemo(() => getMainPipelineVideoType(mode), [mode]);

  const [removeAiWatermark, setRemoveAiWatermark] = useState<boolean>(initialRemoveAiWatermark);
  const [recentRenders, setRecentRenders] = useState<MainPipelineRecentRender[]>([]);
  const [showCancelModal, setShowCancelModal] = useState<boolean>(false);
  const [isCancelling, setIsCancelling] = useState<boolean>(false);
  const [elapsedSeconds, setElapsedSeconds] = useState<number>(0);
  const elapsedTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const storageKeyForHistory = recentRendersStorageKey || `itnavideo_recent_renders_v1:${videoType.studioKey}`;

  useEffect(() => {
    if (typeof window === "undefined") return;
    let active = true;
    Promise.resolve().then(() => {
      if (!active) return;
      try {
        const raw = window.localStorage.getItem(storageKeyForHistory);
        if (raw) {
          const parsed = JSON.parse(raw);
          if (Array.isArray(parsed)) {
            const valid = parsed.filter(
              (r): r is MainPipelineRecentRender =>
                Boolean(r && typeof r === "object" && (!r.expiresAt || r.expiresAt > Date.now()))
            );
            setRecentRenders(valid);
          }
        }
      } catch {
        // Ignore storage read errors
      }
    });
    return () => {
      active = false;
    };
  }, [storageKeyForHistory]);

  const addRecentRender = useCallback(
    (item: MainPipelineRecentRender) => {
      setRecentRenders((prev) => {
        const next = [item, ...prev.filter((r) => r.id !== item.id)].slice(0, 10);
        try {
          if (typeof window !== "undefined") {
            window.localStorage.setItem(storageKeyForHistory, JSON.stringify(next));
          }
        } catch {
          // Ignore storage quota errors
        }
        return next;
      });
    },
    [storageKeyForHistory]
  );

  const clearRecentRenders = useCallback(() => {
    setRecentRenders([]);
    try {
      if (typeof window !== "undefined") {
        window.localStorage.removeItem(storageKeyForHistory);
      }
    } catch {
      // Ignore
    }
  }, [storageKeyForHistory]);

  const stopElapsedTimer = useCallback(() => {
    if (elapsedTimerRef.current) {
      clearInterval(elapsedTimerRef.current);
      elapsedTimerRef.current = null;
    }
  }, []);

  const startElapsedTimer = useCallback(() => {
    stopElapsedTimer();
    setElapsedSeconds(0);
    elapsedTimerRef.current = setInterval(() => {
      setElapsedSeconds((s) => s + 1);
    }, 1000);
  }, [stopElapsedTimer]);

  useEffect(() => {
    return () => stopElapsedTimer();
  }, [stopElapsedTimer]);

  const probeMedia = useCallback((file: File) => probeMediaMetadata(file), []);

  const [audio, setAudio] = useState<MainPipelineAudioConfig>(() =>
    createDefaultMainPipelineAudioConfig(initialAudio)
  );
  const [visualStyle, setVisualStyle] = useState<MainPipelineVisualStyleConfig>(() =>
    createDefaultMainPipelineVisualStyleConfig(videoType.aspectRatio, initialVisualStyle)
  );
  const [captions, setCaptions] = useState<MainPipelineCaptionConfig>(() =>
    createDefaultMainPipelineCaptionConfig(videoType.aspectRatio, initialCaptions)
  );

  const updateAudio = useCallback((patch: Partial<MainPipelineAudioConfig>) => {
    setAudio((prev) => ({ ...prev, ...patch }));
  }, []);

  const updateVisualStyle = useCallback((patch: Partial<MainPipelineVisualStyleConfig>) => {
    setVisualStyle((prev) => ({ ...prev, ...patch }));
  }, []);

  const updateCaptions = useCallback((patch: Partial<MainPipelineCaptionConfig>) => {
    setCaptions((prev) => ({ ...prev, ...patch }));
  }, []);

  const visualContext = useMemo(
    () =>
      resolveVisualTokensFromMainPipeline({
        aspectRatio: videoType.aspectRatio,
        visualStyle,
        captions,
        audio,
      }),
    [audio, captions, videoType.aspectRatio, visualStyle]
  );

  const [entitlement, setEntitlement] = useState<MainPipelineEntitlement | null>(null);
  const [settledUserId, setSettledUserId] = useState<string | null>(null);
  const [isFetchingEntitlement, setIsFetchingEntitlement] = useState<boolean>(false);

  useEffect(() => {
    if (!requireAuth) return;
    if (!authLoading && !user) {
      const target = returnUrl || videoType.studioPath;
      router.push(`/login?returnUrl=${encodeURIComponent(target)}`);
    }
  }, [authLoading, requireAuth, returnUrl, router, user, videoType.studioPath]);

  const refreshEntitlement = useCallback(async (): Promise<MainPipelineEntitlement | null> => {
    if (!user || skipEntitlementFetch) {
      return null;
    }
    setIsFetchingEntitlement(true);
    try {
      const data = await fetchMainPipelineEntitlement({
        userId: user.id,
        email: user.email ?? undefined,
      });
      setEntitlement(data);
      setSettledUserId(user.id);
      return data;
    } catch {
      setSettledUserId(user.id);
      return null;
    } finally {
      setIsFetchingEntitlement(false);
    }
  }, [skipEntitlementFetch, user]);

  useEffect(() => {
    if (!user || skipEntitlementFetch) return;
    let active = true;
    fetchMainPipelineEntitlement({
      userId: user.id,
      email: user.email ?? undefined,
    })
      .then((data) => {
        if (active) {
          setEntitlement(data);
          setSettledUserId(user.id);
        }
      })
      .catch(() => {
        if (active) setSettledUserId(user.id);
      });
    return () => {
      active = false;
    };
  }, [skipEntitlementFetch, user]);

  const entitlementLoading =
    !skipEntitlementFetch &&
    (authLoading || isFetchingEntitlement || (Boolean(user) && settledUserId !== user?.id));

  const isLocked = useMemo(() => {
    if (videoType.isFreeTierEligible) return false;
    return isFeatureLockedForUser(
      videoType.mode,
      entitlement
        ? {
            active: entitlement.active,
            planId: entitlement.planId,
            status: entitlement.status,
            email: entitlement.email ?? user?.email ?? null,
            userId: entitlement.userId ?? user?.id ?? null,
          }
        : { email: user?.email ?? null, userId: user?.id ?? null },
      user?.email ?? undefined,
      user?.id ?? undefined
    );
  }, [entitlement, user?.email, user?.id, videoType.isFreeTierEligible, videoType.mode]);

  const remainingCredits = entitlement?.usage?.remaining;

  const hasAvailableCredits = useMemo(() => {
    if (!videoType.requiresCredits) {
      if (entitlement && typeof entitlement.usage?.remaining === "number") {
        return entitlement.usage.remaining > 0;
      }
      return true;
    }
    if (!entitlement) return false;
    if (!entitlement.active) return false;
    return entitlement.usage.remaining > 0;
  }, [entitlement, videoType.requiresCredits]);

  const uploadGateReason = useMemo(() => {
    if (!user) return "Please sign in or create an account before uploading audio.";
    if (isLocked) return `An active plan is required to use ${videoType.label}.`;
    if (videoType.requiresCredits && entitlement && (!entitlement.active || entitlement.usage.remaining <= 0)) {
      return "You have no remaining credits. Please upgrade or add credits before uploading audio.";
    }
    if (!videoType.requiresCredits && entitlement && entitlement.usage.remaining <= 0) {
      return "Daily free allowance reached. Upgrade or try again tomorrow.";
    }
    return null;
  }, [entitlement, isLocked, user, videoType.label, videoType.requiresCredits]);

  const canUploadMedia = Boolean(user && !isLocked && hasAvailableCredits);

  const assertUploadAllowed = useCallback(async (): Promise<void> => {
    if (!user) {
      const target = returnUrl || videoType.studioPath;
      if (requireAuth) {
        router.push(`/login?returnUrl=${encodeURIComponent(target)}`);
      }
      throw new Error("Please sign in or create an account before uploading audio.");
    }

    let currentEntitlement = entitlement;
    if (!currentEntitlement && !skipEntitlementFetch) {
      currentEntitlement = await refreshEntitlement();
    }

    if (videoType.requiresCredits) {
      const locked = isFeatureLockedForUser(
        videoType.mode,
        currentEntitlement
          ? {
              active: currentEntitlement.active,
              planId: currentEntitlement.planId,
              status: currentEntitlement.status,
              email: currentEntitlement.email ?? user.email ?? null,
              userId: currentEntitlement.userId ?? user.id ?? null,
            }
          : { email: user.email ?? null, userId: user.id ?? null },
        user.email ?? undefined,
        user.id ?? undefined
      );
      if (locked) {
        throw new Error(`An active plan with credits is required to upload audio for ${videoType.label}.`);
      }
      if (currentEntitlement && (!currentEntitlement.active || currentEntitlement.usage.remaining <= 0)) {
        throw new Error("You have 0 credits remaining. Please top up credits before uploading audio.");
      }
    } else if (currentEntitlement && currentEntitlement.usage.remaining <= 0) {
      throw new Error("Daily free limit reached. Upgrade or try again tomorrow.");
    }
  }, [
    entitlement,
    refreshEntitlement,
    requireAuth,
    returnUrl,
    router,
    skipEntitlementFetch,
    user,
    videoType.label,
    videoType.mode,
    videoType.requiresCredits,
    videoType.studioPath,
  ]);

  const mergedDraftState = useMemo(
    () =>
      ({
        bgmTrackId: audio.bgmTrackId,
        selectedBgmTrackId: audio.bgmTrackId,
        bgmUrl: audio.bgmUrl,
        selectedBgmUrl: audio.bgmUrl,
        bgmEnabled: audio.bgmEnabled,
        bgmVolume: audio.bgmVolume,
        facelessBgmVolume: audio.bgmVolume,
        enableSfx: audio.enableSfx,
        facelessEnableSfx: audio.enableSfx,
        visualTheme: visualStyle.visualTheme,
        backgroundTheme: visualStyle.backgroundTheme,
        customBgUrl: visualStyle.customBgUrl,
        assetSourceMode: visualStyle.assetSourceMode,
        fontFamily: visualStyle.fontFamily,
        accentFont: visualStyle.accentFont,
        subtitleStyle: captions.captionStyle,
        showCaptions: captions.captionsEnabled,
        captionAnimationStyle: captions.captionAnimationStyle,
        captionPosition: captions.captionPosition,
        removeAiWatermark,
        ...(draftOptions?.state ?? {}),
      }) as unknown as T,
    [
      audio.bgmEnabled,
      audio.bgmTrackId,
      audio.bgmUrl,
      audio.bgmVolume,
      audio.enableSfx,
      captions.captionAnimationStyle,
      captions.captionPosition,
      captions.captionStyle,
      captions.captionsEnabled,
      visualStyle.accentFont,
      visualStyle.assetSourceMode,
      visualStyle.backgroundTheme,
      visualStyle.customBgUrl,
      visualStyle.fontFamily,
      visualStyle.visualTheme,
      removeAiWatermark,
      draftOptions?.state,
    ]
  );

  const draftHook = useProjectDraft<T>({
    studioKey: videoType.studioKey,
    step: draftOptions?.step ?? 1,
    title: draftOptions?.title,
    state: mergedDraftState,
    enabled: Boolean(draftOptions && (draftOptions.enabled ?? videoType.supportsDraftResume) && user),
  });

  const uploadMedia = useCallback(
    async (file: File, onProgress?: (percent: number) => void): Promise<MainPipelineUploadResult> => {
      await assertUploadAllowed();
      return uploadViaMainPipeline({
        file,
        mode: videoType.mode,
        userId: user?.id || "",
        userEmail: user?.email ?? undefined,
        onProgress,
      });
    },
    [assertUploadAllowed, user?.email, user?.id, videoType.mode]
  );

  const transcribeMedia = useCallback(
    async (
      params:
        | { mediaKey: string; fileName?: string; spokenLanguage?: string; maxSeconds?: number; audioFingerprint?: string }
        | { file: File; fileName?: string; spokenLanguage?: string; maxSeconds?: number; audioFingerprint?: string }
    ): Promise<MainPipelineTranscriptResult> => {
      await assertUploadAllowed();
      return transcribeViaMainPipeline({
        ...params,
        mode: videoType.mode,
        userId: user?.id,
        userEmail: user?.email ?? undefined,
      });
    },
    [assertUploadAllowed, user?.email, user?.id, videoType.mode]
  );

  const computeFileFingerprint = useCallback(
    (file: File, spokenLanguage?: string) => computeAudioFingerprint(file, spokenLanguage),
    []
  );

  const submitRenderJob = useCallback(
    async <TResponse = Record<string, unknown>>(payload: Record<string, unknown>): Promise<TResponse> => {
      return submitMainPipelineRenderJob<TResponse>(payload, videoType.jobEndpoint);
    },
    [videoType.jobEndpoint]
  );

  const fetchJobStatus = useCallback(
    async <TResponse = Record<string, unknown>>(params: {
      jobId?: string;
      renderId?: string;
      bucketName?: string;
      title?: string;
      mode?: string;
    }): Promise<TResponse> => {
      return fetchMainPipelineJobStatus<TResponse>({
        ...params,
        userId: user?.id,
        mode: params.mode ?? videoType.mode,
        endpoint: videoType.statusEndpoint || undefined,
      });
    },
    [user?.id, videoType.mode, videoType.statusEndpoint]
  );

  const cancelRenderJob = useCallback(
    async (params: { jobId?: string; renderId?: string; bucketName?: string }): Promise<void> => {
      await cancelMainPipelineRenderJob({
        ...params,
        userId: user?.id,
        endpoint: videoType.cancelEndpoint || undefined,
      });
    },
    [user?.id, videoType.cancelEndpoint]
  );

  const confirmCancelRender = useCallback(
    async (params?: {
      jobId?: string;
      renderId?: string;
      bucketName?: string;
      onAfterCancel?: () => void;
    }): Promise<void> => {
      setIsCancelling(true);
      try {
        if (params?.jobId || params?.renderId) {
          await cancelRenderJob({
            jobId: params.jobId,
            renderId: params.renderId,
            bucketName: params.bucketName,
          }).catch(() => {});
        }
      } finally {
        stopElapsedTimer();
        setIsCancelling(false);
        setShowCancelModal(false);
        params?.onAfterCancel?.();
      }
    },
    [cancelRenderJob, stopElapsedTimer]
  );

  const uploadCustomBgm = useCallback(
    async (fileOverride?: File | null): Promise<string | undefined> => {
      const targetFile = fileOverride !== undefined ? fileOverride : audio.customBgmFile;
      if (!targetFile) return undefined;
      const uploaded = await uploadMedia(targetFile);
      return uploaded.key;
    },
    [audio.customBgmFile, uploadMedia]
  );

  const uploadCustomBackground = useCallback(
    async (fileOverride?: File | null): Promise<string | undefined> => {
      const targetFile = fileOverride !== undefined ? fileOverride : visualStyle.customBgFile;
      if (!targetFile) return visualStyle.customBgUrl || undefined;
      const uploaded = await uploadMedia(targetFile);
      return uploaded.key;
    },
    [uploadMedia, visualStyle.customBgFile, visualStyle.customBgUrl]
  );

  return {
    videoType,
    user,
    authLoading,
    entitlement,
    entitlementLoading,
    isLocked,
    hasAvailableCredits,
    remainingCredits,
    canUploadMedia,
    uploadGateReason,
    assertUploadAllowed,
    refreshEntitlement,
    uploadMedia,
    transcribeMedia,
    computeFileFingerprint,
    submitRenderJob,
    fetchJobStatus,
    cancelRenderJob,
    draft: {
      pendingDraft: draftHook.pendingDraft,
      saveStatus: draftHook.saveStatus,
      lastSavedAt: draftHook.lastSavedAt,
      dismissDraftPrompt: draftHook.dismissDraftPrompt,
      clearDraft: draftHook.clearDraft,
    },
    audio,
    setAudio,
    updateAudio,
    uploadCustomBgm,
    visualStyle,
    setVisualStyle,
    updateVisualStyle,
    uploadCustomBackground,
    captions,
    setCaptions,
    updateCaptions,
    visualContext,
    removeAiWatermark,
    setRemoveAiWatermark,
    recentRenders,
    addRecentRender,
    clearRecentRenders,
    probeMedia,
    showCancelModal,
    setShowCancelModal,
    isCancelling,
    confirmCancelRender,
    elapsedSeconds,
    startElapsedTimer,
    stopElapsedTimer,
    upcomingPhases: MAIN_PIPELINE_UPCOMING_PHASES,
  };
}
