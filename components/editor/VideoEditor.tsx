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
  Mic,
  Layers,
  Image as ImageIcon,
  Subtitles,
  Volume2,
  Music,
  Edit3,
  ChevronRight,
  FolderKanban,
  SlidersHorizontal,
  X,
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
  onOpenStep?: (step: number) => void;
  onEditActiveScene?: (sceneNumber: number) => void;
  onRefreshAudioSrc?: () => Promise<string | null>;
  externalFrame?: number;
  onExternalFrameChange?: (frame: number) => void;
  fullScreen?: boolean;
}

export const VideoEditor: React.FC<VideoEditorProps> = ({
  initialProps,
  userId,
  isRendering = false,
  onSyncCompiledProps,
  onExportVideo,
  onBackToSetup,
  onOpenStep,
  onEditActiveScene,
  onRefreshAudioSrc,
  externalFrame,
  onExternalFrameChange,
  fullScreen = false,
}) => {
function seedUploadedMediaFromProps(
  props: FacelessLongVideoProps & { uploadedImageUrls?: string[] }
): FacelessEditorProject['uploadedMedia'] {
  const urls = Array.isArray(props.uploadedImageUrls) ? props.uploadedImageUrls : [];
  return urls
    .map((u, idx) => {
      const clean = String(u || '').trim();
      if (!clean) return null;
      const isVid = /\.(mp4|mov|webm|m4v)(\?|$)/i.test(clean);
      let key: string | undefined;
      try {
        const parsed = new URL(clean);
        if (parsed.searchParams.has('X-Amz-Signature') && parsed.pathname.length > 1) {
          key = decodeURIComponent(parsed.pathname.replace(/^\/+/, ''));
        }
      } catch {}
      return {
        name: `Uploaded Asset ${idx + 1}`,
        url: clean,
        key,
        mediaType: (isVid ? 'video' : 'image') as 'image' | 'video',
      };
    })
    .filter((x): x is NonNullable<typeof x> => Boolean(x));
}

  const [project, setProject] = useState<FacelessEditorProject>(() => ({
    ...facelessPropsToProject(initialProps),
    uploadedMedia: seedUploadedMediaFromProps(initialProps),
  }));
  const [past, setPast] = useState<FacelessEditorProject[]>([]);
  const [future, setFuture] = useState<FacelessEditorProject[]>([]);
  const [currentFrame, setCurrentFrame] = useState<number>(externalFrame ?? 0);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const currentFrameRef = useRef<number>(currentFrame);
  const lastEmittedExternalFrameRef = useRef<number | undefined>(externalFrame);
  currentFrameRef.current = currentFrame;

  useEffect(() => {
    if (
      typeof externalFrame === 'number' &&
      Number.isFinite(externalFrame) &&
      externalFrame !== lastEmittedExternalFrameRef.current &&
      externalFrame !== currentFrameRef.current
    ) {
      setIsPlaying(false);
      setCurrentFrame(externalFrame);
    }
  }, [externalFrame]);

  useEffect(() => {
    lastEmittedExternalFrameRef.current = currentFrame;
    onExternalFrameChange?.(currentFrame);
  }, [currentFrame, onExternalFrameChange]);
  const [selectedLayerIds, setSelectedLayerIds] = useState<string[]>([]);
  const [saveState, setSaveState] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle');
  const [pendingDraftConflict, setPendingDraftConflict] = useState<FacelessEditorProject | null>(null);
  const [sidebarTab, setSidebarTab] = useState<'project' | 'edit' | 'media'>('project');
  const [mobileSheetTab, setMobileSheetTab] = useState<'scenes' | 'media' | 'captions' | 'audio' | null>(null);
  const saveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const saveAbortRef = useRef<AbortController | null>(null);
  const revisionRef = useRef<number>(0);
  const dragSnapshotRef = useRef<FacelessEditorProject | null>(null);
  const lastSyncedRevisionRef = useRef<number>(0);
  const onSyncCompiledPropsRef = useRef(onSyncCompiledProps);
  onSyncCompiledPropsRef.current = onSyncCompiledProps;
  const editorContainerRef = useRef<HTMLDivElement | null>(null);

  const getBlueprintSignature = (scenes?: Array<{ heading?: string; duration?: number }>) => {
    if (!Array.isArray(scenes) || scenes.length === 0) return '';
    return scenes
      .map((s) => `${String(s?.heading || '').trim()}:${Number(s?.duration || 0).toFixed(1)}`)
      .join('|');
  };

  const getProjectSceneSignature = (proj: FacelessEditorProject) => {
    const sceneLayers = (proj.layers || []).filter((l) => l.kind === 'scene');
    if (sceneLayers.length === 0) return '';
    return sceneLayers
      .map((l) => `${String(l.sceneData?.heading || l.name || '').trim()}:${(Number(l.endSec || 0) - Number(l.startSec || 0)).toFixed(1)}`)
      .join('|');
  };

  const getParentSettingsSignature = (props: FacelessLongVideoProps & { topicTitle?: string }) => {
    const sfxSig = Array.isArray(props.sfxEvents)
      ? props.sfxEvents.map((e) => `${e?.startFrame ?? ''}-${e?.sfxUrl ?? ''}`).join(',')
      : '';
    return JSON.stringify({
      bp: getBlueprintSignature(props.sceneBlueprint),
      audioSrc: props.audioSrc || props.audioUrl || '',
      showCaptions: props.showCaptions,
      subtitleStyle: props.subtitleStyle,
      captionPosition: props.captionPosition,
      bgmEnabled: (props as { bgmEnabled?: boolean }).bgmEnabled,
      bgmUrl: props.bgmUrl || props.musicUrl || props.musicSrc || '',
      bgmVolume: props.bgmVolume ?? props.musicVolume,
      autoDucking: props.autoDucking,
      duckingDb: props.duckingDb,
      enableSfx: props.enableSfx ?? props.facelessEnableSfx,
      sfxSig,
      backgroundTheme: props.backgroundTheme,
      canvasTexture: props.canvasTexture,
      fontFamily: props.fontFamily || props.headingFont,
      accentFont: props.accentFont,
      sceneTransitionStyle: props.sceneTransitionStyle,
      visualTheme: props.visualTheme,
      pacingStyle: props.pacingStyle,
      topicTitle: props.topicTitle,
    });
  };

  const prevParentSettingsSigRef = useRef<string>(getParentSettingsSignature(initialProps));

  // Sync changes from parent (captions, music, sfx, ducking, style) into editor without overwriting them
  useEffect(() => {
    const nextSig = getParentSettingsSignature(initialProps);
    if (nextSig === prevParentSettingsSigRef.current) return;
    const prevParsed = JSON.parse(prevParentSettingsSigRef.current || '{}');
    prevParentSettingsSigRef.current = nextSig;

    // If scene blueprint changed externally (e.g. Edit scene modal or replan):
    // - If scene count matches existing scene layers, merge sceneData/layoutType in-place to preserve custom text/media/timeline!
    // - Otherwise re-hydrate cleanly while preserving uploadedMedia.
    const nextBpScenes = Array.isArray(initialProps.sceneBlueprint) ? initialProps.sceneBlueprint : [];
    if (prevParsed.bp !== getBlueprintSignature(nextBpScenes)) {
      setProject((prev) => {
        const existingScenes = prev.layers.filter((l) => l.kind === 'scene');
        if (existingScenes.length > 0 && existingScenes.length === nextBpScenes.length) {
          const byNum = new Map<number, (typeof nextBpScenes)[number]>();
          nextBpScenes.forEach((sc, idx) => byNum.set(sc.sceneNumber || idx + 1, sc));
          return {
            ...prev,
            layers: prev.layers.map((l) => {
              if (l.kind !== 'scene') return l;
              const num = l.sceneData?.sceneNumber ?? l.sceneNumber;
              const updated = num ? byNum.get(num) : undefined;
              if (!updated) return l;
              return {
                ...l,
                name: updated.heading || l.name,
                sceneLayoutType: updated.layoutType || l.sceneLayoutType,
                sceneData: { ...(l.sceneData || {}), ...updated },
              };
            }),
          };
        }
        const rebuilt = facelessPropsToProject(initialProps);
        return {
          ...rebuilt,
          uploadedMedia: prev.uploadedMedia?.length ? prev.uploadedMedia : rebuilt.uploadedMedia,
        };
      });
      return;
    }

    setProject((prev) => {
      const nextFont = initialProps.fontFamily || initialProps.headingFont || prev.globalStyle.headingFont;
      const nextTheme = initialProps.backgroundTheme || prev.background.themeId;
      const nextTexture = initialProps.canvasTexture || prev.background.canvasTexture;
      const nextShowCaptions = initialProps.showCaptions ?? prev.captions.enabled;
      const nextSubStyle = initialProps.subtitleStyle || prev.captions.styleId;
      const nextCapPos = (initialProps.captionPosition as 'bottom' | 'center' | 'top') || prev.captions.position;
      const nextBgmSrc = initialProps.bgmUrl || initialProps.musicUrl || initialProps.musicSrc || '';
      const nextBgmEnabled = (initialProps as { bgmEnabled?: boolean }).bgmEnabled !== false && Boolean(nextBgmSrc && nextBgmSrc !== 'none');
      const nextBgmVol = typeof initialProps.bgmVolume === 'number'
        ? initialProps.bgmVolume
        : typeof initialProps.musicVolume === 'number'
          ? initialProps.musicVolume
          : 0.12;
      const nextDucking = initialProps.autoDucking ?? true;
      const nextSfxEnabled = (initialProps.enableSfx ?? initialProps.facelessEnableSfx) !== false;
      const nextVoiceSrc = initialProps.audioSrc || initialProps.audioUrl || '';

      const nextBpByNum = new Map<number, NonNullable<FacelessLongVideoProps['sceneBlueprint']>[number]>();
      (initialProps.sceneBlueprint || []).forEach((sc, idx) => {
        nextBpByNum.set(sc.sceneNumber || idx + 1, sc);
      });

      let nextLayers = prev.layers.map((l) => {
        if (l.kind === 'voiceover' && nextVoiceSrc) {
          return {
            ...l,
            audio: {
              muted: false,
              volume: 1,
              trimStartSec: 0,
              ...(l.audio || {}),
              src: nextVoiceSrc,
            },
          };
        }
        if (l.kind === 'scene') {
          const num = l.sceneData?.sceneNumber ?? l.sceneNumber;
          const updated = num ? nextBpByNum.get(num) : undefined;
          if (updated) {
            return {
              ...l,
              name: updated.heading || l.name,
              sceneLayoutType: updated.layoutType || l.sceneLayoutType,
              sceneData: { ...(l.sceneData || {}), ...updated },
            };
          }
          return l;
        }
        if (l.kind === 'background') {
          return { ...l, name: `Background (${nextTheme})` };
        }
        if (l.kind === 'caption') {
          return { ...l, name: `Captions (${nextSubStyle})`, visible: nextShowCaptions };
        }
        if (l.kind === 'music') {
          return {
            ...l,
            visible: nextBgmEnabled,
            audio: {
              muted: !nextBgmEnabled,
              trimStartSec: 0,
              ...(l.audio || {}),
              src: nextBgmSrc || l.audio?.src || '',
              volume: nextBgmVol,
              autoDucking: nextDucking,
              duckingDb: initialProps.duckingDb ?? l.audio?.duckingDb,
            },
          };
        }
        if (l.kind === 'sfx') {
          return { ...l, visible: nextSfxEnabled };
        }
        return l;
      });

      // If parent added voiceover where editor had none yet, append it
      if (nextVoiceSrc && !nextLayers.some((l) => l.kind === 'voiceover')) {
        const trackId = prev.tracks.find((t) => t.kind === 'voiceover')?.id || 'track-voice';
        nextLayers = [
          ...nextLayers,
          {
            id: 'layer-voiceover-main',
            trackId,
            kind: 'voiceover',
            name: 'Voiceover Narration',
            startSec: 0,
            endSec: prev.durationSeconds,
            visible: true,
            locked: false,
            opacity: 1,
            zIndex: 6,
            transform: { x: 0, y: 0, scale: 1, rotation: 0 },
            audio: {
              src: nextVoiceSrc,
              volume: 1,
              muted: false,
              trimStartSec: 0,
            },
            capabilities: {
              canMove: false,
              canTrim: true,
              canDelete: false,
              canDuplicate: false,
              canEditText: false,
              canReplaceMedia: false,
              canTransform: false,
            },
          },
        ];
      }

      // If parent added music where editor had no music layer yet, append it
      if (nextBgmEnabled && !nextLayers.some((l) => l.kind === 'music')) {
        const trackId = prev.tracks.find((t) => t.kind === 'music')?.id || 'track-music';
        nextLayers = [
          ...nextLayers,
          {
            id: `layer-music-${Date.now().toString(36)}`,
            trackId,
            kind: 'music',
            name: 'Background Music',
            startSec: 0,
            endSec: prev.durationSeconds,
            visible: true,
            locked: false,
            opacity: 1,
            zIndex: 5,
            transform: { x: 0, y: 0, scale: 1, rotation: 0 },
            audio: {
              src: nextBgmSrc,
              volume: nextBgmVol,
              autoDucking: nextDucking,
              duckingDb: initialProps.duckingDb,
              muted: false,
              trimStartSec: 0,
            },
            capabilities: {
              canMove: true,
              canTrim: true,
              canDelete: true,
              canDuplicate: false,
              canEditText: false,
              canReplaceMedia: true,
              canTransform: false,
            },
          },
        ];
      }

      const seeded = seedUploadedMediaFromProps(initialProps) || [];
      const existingUploaded = prev.uploadedMedia || [];
      const mergedUploaded = [...existingUploaded];
      for (const item of seeded) {
        if (!mergedUploaded.some((m) => (item.key && m.key === item.key) || m.url === item.url)) {
          mergedUploaded.push(item);
        }
      }

      return {
        ...prev,
        uploadedMedia: mergedUploaded,
        background: {
          ...prev.background,
          themeId: nextTheme,
          canvasTexture: nextTexture,
        },
        captions: {
          ...prev.captions,
          enabled: nextShowCaptions,
          styleId: nextSubStyle,
          position: nextCapPos,
        },
        globalStyle: {
          ...prev.globalStyle,
          headingFont: nextFont,
          accentFont: initialProps.accentFont || prev.globalStyle.accentFont,
          transitionStyle: (initialProps.sceneTransitionStyle as FacelessEditorProject['globalStyle']['transitionStyle']) || prev.globalStyle.transitionStyle,
          visualTheme: initialProps.visualTheme || prev.globalStyle.visualTheme,
          pacingStyle: (initialProps.pacingStyle as FacelessEditorProject['globalStyle']['pacingStyle']) || prev.globalStyle.pacingStyle,
        },
        title: initialProps.topicTitle || prev.title,
        layers: nextLayers,
      };
    });
  }, [initialProps]);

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

  // Refresh temporary S3 signed URLs in saved projects so expired links never break preview/render
  useEffect(() => {
    let cancelled = false;
    const extractKey = (url?: string, explicitKey?: string): string | null => {
      if (explicitKey) return explicitKey;
      if (!url || !url.includes('X-Amz-Signature')) return null;
      try {
        const parsed = new URL(url);
        const pathKey = decodeURIComponent(parsed.pathname.replace(/^\/+/, ''));
        return pathKey || null;
      } catch {
        return null;
      }
    };

    const keysToRefresh = new Set<string>();
    for (const item of project.uploadedMedia || []) {
      const k = extractKey(item.url, item.key);
      if (k) keysToRefresh.add(k);
    }
    for (const l of project.layers) {
      const kMedia = extractKey(l.media?.src, l.media?.storageKey);
      if (kMedia) keysToRefresh.add(kMedia);
      const kScene = extractKey(l.sceneData?.assetUrl || l.sceneData?.brollUrl);
      if (kScene) keysToRefresh.add(kScene);
    }
    if (keysToRefresh.size === 0) return;

    (async () => {
      const refreshedMap = new Map<string, string>();
      await Promise.all(
        Array.from(keysToRefresh).map(async (key) => {
          try {
            const res = await fetch('/api/media/presign', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ action: 'read', key }),
            });
            const data = await res.json().catch(() => ({}));
            if (data?.readUrl) refreshedMap.set(key, data.readUrl);
          } catch {}
        })
      );
      if (cancelled || refreshedMap.size === 0) return;
      setProject((prev) => ({
        ...prev,
        uploadedMedia: (prev.uploadedMedia || []).map((item) => {
          const k = extractKey(item.url, item.key);
          const fresh = k ? refreshedMap.get(k) : undefined;
          return fresh ? { ...item, url: fresh, key: k || item.key } : item;
        }),
        layers: prev.layers.map((l) => {
          const kMedia = extractKey(l.media?.src, l.media?.storageKey);
          const freshMedia = kMedia ? refreshedMap.get(kMedia) : undefined;
          const kScene = extractKey(l.sceneData?.assetUrl || l.sceneData?.brollUrl);
          const freshScene = kScene ? refreshedMap.get(kScene) : undefined;
          if (!freshMedia && !freshScene) return l;
          return {
            ...l,
            ...(freshMedia && l.media ? { media: { ...l.media, src: freshMedia, storageKey: kMedia || l.media.storageKey } } : {}),
            ...(freshScene && l.sceneData
              ? { sceneData: { ...l.sceneData, assetUrl: freshScene, brollUrl: freshScene } }
              : {}),
          };
        }),
      }));
    })();
    return () => {
      cancelled = true;
    };
    // Run once on mount or when project.id changes
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [project.id]);

  const hasAttemptedRestoreRef = useRef(false);

  // Restore saved editor draft once on mount if available and matching scenes
  useEffect(() => {
    if (hasAttemptedRestoreRef.current) return;
    hasAttemptedRestoreRef.current = true;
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
          const currentScenes = initialProps.sceneBlueprint || [];
          if (currentScenes.length === 0) {
            setProject(saved);
          } else {
            const currentSig = getBlueprintSignature(currentScenes);
            const savedSig = getProjectSceneSignature(saved);
            if (savedSig && savedSig === currentSig) {
              setProject(saved);
            } else {
              setPendingDraftConflict(saved);
            }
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
      revisionRef.current += 1;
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
      revisionRef.current += 1;
      const previous = p[p.length - 1];
      setFuture((f) => [project, ...f]);
      setProject(previous);
      return p.slice(0, -1);
    });
  }, [project]);

  const handleRedo = useCallback(() => {
    setFuture((f) => {
      if (f.length === 0) return f;
      revisionRef.current += 1;
      const next = f[0];
      setPast((p) => [...p, project]);
      setProject(next);
      return f.slice(1);
    });
  }, [project]);

  const saveDraft = useCallback(async (proj: FacelessEditorProject, targetRevision?: number) => {
    const reqRev = typeof targetRevision === 'number' ? targetRevision : revisionRef.current;
    if (saveAbortRef.current) {
      saveAbortRef.current.abort();
    }
    const controller = new AbortController();
    saveAbortRef.current = controller;
    setSaveState('saving');
    try {
      const { data } = await supabase.auth.getSession();
      const token = data?.session?.access_token;
      if (!token) {
        if (reqRev === revisionRef.current) setSaveState('idle');
        return;
      }
      const res = await fetch('/api/projects/draft', {
        method: 'PUT',
        signal: controller.signal,
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          studioKey: 'faceless-video-editor',
          step: 6,
          title: proj.title,
          state: { editorProject: proj, revision: reqRev },
        }),
      });
      if (reqRev !== revisionRef.current) return;
      setSaveState(res.ok ? 'saved' : 'error');
    } catch (err: any) {
      if (err?.name === 'AbortError') return;
      if (reqRev === revisionRef.current) {
        setSaveState('error');
      }
    }
  }, []);

  // Auto-save & sync compiled props back to parent studio ONLY when user actually edits inside editor
  useEffect(() => {
    if (revisionRef.current > lastSyncedRevisionRef.current) {
      lastSyncedRevisionRef.current = revisionRef.current;
      const compiled = projectToFacelessProps(project);
      onSyncCompiledPropsRef.current?.(compiled);
    }

    if (revisionRef.current === 0) return;
    const scheduledRev = revisionRef.current;
    if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
    saveTimerRef.current = setTimeout(() => {
      void saveDraft(project, scheduledRev);
    }, 1500);
    return () => {
      if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
    };
  }, [project, saveDraft]);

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

  const handleMoveOrTrimLayer = useCallback(
    (layerId: string, startSec: number, endSec: number, commit = true) => {
      if (!commit) {
        setProject((prev) => {
          if (!dragSnapshotRef.current) {
            dragSnapshotRef.current = prev;
          }
          return {
            ...prev,
            layers: prev.layers.map((l) => (l.id === layerId ? { ...l, startSec, endSec } : l)),
          };
        });
        return;
      }

      revisionRef.current += 1;
      setProject((prev) => {
        const snapshot = dragSnapshotRef.current;
        dragSnapshotRef.current = null;
        const baseForHistory = snapshot || prev;
        const targetBefore = baseForHistory.layers.find((l) => l.id === layerId);
        const changed = !targetBefore || targetBefore.startSec !== startSec || targetBefore.endSec !== endSec;
        if (changed) {
          setPast((p) => [...p.slice(-39), baseForHistory]);
          setFuture([]);
        }
        return {
          ...prev,
          updatedAt: new Date().toISOString(),
          layers: prev.layers.map((l) => (l.id === layerId ? { ...l, startSec, endSec } : l)),
        };
      });
    },
    []
  );

  const handleUpdateLayerTransform = useCallback(
    (
      layerId: string,
      patch: Partial<{ x: number; y: number; scale: number; rotation: number }>,
      commit = true
    ) => {
      if (!commit) {
        setProject((prev) => {
          if (!dragSnapshotRef.current) {
            dragSnapshotRef.current = prev;
          }
          return {
            ...prev,
            layers: prev.layers.map((l) =>
              l.id === layerId ? { ...l, transform: { ...l.transform, ...patch } } : l
            ),
          };
        });
        return;
      }

      revisionRef.current += 1;
      setProject((prev) => {
        const snapshot = dragSnapshotRef.current;
        dragSnapshotRef.current = null;
        const baseForHistory = snapshot || prev;
        const targetBefore = baseForHistory.layers.find((l) => l.id === layerId);
        const changed =
          !targetBefore ||
          (patch.x !== undefined && targetBefore.transform.x !== patch.x) ||
          (patch.y !== undefined && targetBefore.transform.y !== patch.y) ||
          (patch.scale !== undefined && targetBefore.transform.scale !== patch.scale) ||
          (patch.rotation !== undefined && targetBefore.transform.rotation !== patch.rotation);
        if (changed) {
          setPast((p) => [...p.slice(-39), baseForHistory]);
          setFuture([]);
        }
        return {
          ...prev,
          updatedAt: new Date().toISOString(),
          layers: prev.layers.map((l) =>
            l.id === layerId ? { ...l, transform: { ...l.transform, ...patch } } : l
          ),
        };
      });
    },
    []
  );

  const handleDeleteSelected = useCallback(() => {
    if (selectedLayerIds.length === 0) return;
    commitProject((prev) => {
      const lockedTrackIds = new Set(prev.tracks.filter((t) => t.locked).map((t) => t.id));
      return {
        ...prev,
        layers: prev.layers.filter(
          (l) =>
            !selectedLayerIds.includes(l.id) ||
            !l.capabilities.canDelete ||
            l.locked ||
            lockedTrackIds.has(l.trackId)
        ),
      };
    });
    setSelectedLayerIds((prevIds) =>
      prevIds.filter((id) => {
        const l = project.layers.find((x) => x.id === id);
        const tr = l ? project.tracks.find((t) => t.id === l.trackId) : undefined;
        return Boolean(l && (!l.capabilities.canDelete || l.locked || tr?.locked));
      })
    );
  }, [selectedLayerIds, commitProject, project.layers, project.tracks]);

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
    if (!selectedLayer || !selectedLayer.capabilities.canTrim || selectedLayer.locked) return;
    const parentTrack = project.tracks.find((t) => t.id === selectedLayer.trackId);
    if (parentTrack?.locked) return;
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
  }, [selectedLayer, project.tracks, currentFrame, project.fps, commitProject]);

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
      const target = e.target as HTMLElement | null;
      const container = editorContainerRef.current;
      if (container && target && !container.contains(target) && !container.contains(document.activeElement)) {
        return;
      }
      const tag = target?.tagName?.toLowerCase();
      const isEditingInput =
        tag === 'input' ||
        tag === 'textarea' ||
        tag === 'select' ||
        Boolean(target?.isContentEditable || target?.closest?.('[contenteditable="true"]'));
      if (isEditingInput) return;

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

  const activeSceneLayerAtPlayhead = useMemo(() => {
    const sec = currentFrame / (project.fps || 30);
    const sceneLayers = project.layers.filter((l) => l.kind === 'scene');
    return (
      sceneLayers.find((l) => sec >= l.startSec && sec < l.endSec) ||
      sceneLayers[0]
    );
  }, [project.layers, currentFrame, project.fps]);

  const selectedSceneLayer = useMemo(() => {
    return project.layers.find((l) => selectedLayerIds.includes(l.id) && l.kind === 'scene');
  }, [project.layers, selectedLayerIds]);

  const orderedSceneLayers = useMemo(() => {
    return [...project.layers]
      .filter((l) => l.kind === 'scene')
      .sort((a, b) => a.startSec - b.startSec);
  }, [project.layers]);

  const handleEditCurrentScene = useCallback(() => {
    if (activeSceneLayerAtPlayhead) {
      setSelectedLayerIds([activeSceneLayerAtPlayhead.id]);
      setSidebarTab('edit');
      setMobileSheetTab('scenes');
      const sNum = activeSceneLayerAtPlayhead.sceneNumber || 1;
      onEditActiveScene?.(sNum);
    }
  }, [activeSceneLayerAtPlayhead, onEditActiveScene]);

  const projectItems = useMemo(() => {
    const voiceLayer = project.layers.find((l) => l.kind === 'voiceover' && l.audio?.src);
    const sceneCount = project.layers.filter((l) => l.kind === 'scene').length;
    const mediaCount = project.layers.filter((l) => l.kind === 'media' && l.media?.src).length;
    const sceneVisualCount = project.layers.filter((l) => l.kind === 'scene' && l.sceneData?.assetUrl).length;
    const visualCount = mediaCount > 0 ? mediaCount : sceneVisualCount;
    const sfxCount = project.layers.filter((l) => l.kind === 'sfx' && l.visible !== false).length;
    const musicLayer = project.layers.find((l) => l.kind === 'music' && l.visible !== false && l.audio?.src);

    return [
      {
        id: 'voice',
        label: 'Voice',
        status: voiceLayer ? 'Ready' : 'Missing',
        active: Boolean(voiceLayer),
        icon: Mic,
        onClick: () => (onOpenStep ? onOpenStep(1) : voiceLayer && setSelectedLayerIds([voiceLayer.id])),
      },
      {
        id: 'scenes',
        label: 'Scenes',
        status: sceneCount > 0 ? `${sceneCount} Ready` : 'Empty',
        active: sceneCount > 0,
        icon: Layers,
        onClick: () => {
          if (activeSceneLayerAtPlayhead) setSelectedLayerIds([activeSceneLayerAtPlayhead.id]);
          setSidebarTab('edit');
          setMobileSheetTab('scenes');
        },
      },
      {
        id: 'images',
        label: 'Media',
        status: visualCount > 0 ? `${visualCount} Ready` : 'None',
        active: visualCount > 0,
        icon: ImageIcon,
        onClick: () => {
          setSidebarTab('media');
          setMobileSheetTab('media');
        },
      },
      {
        id: 'captions',
        label: 'Captions',
        status: project.captions.enabled ? 'On' : 'Off',
        active: project.captions.enabled,
        icon: Subtitles,
        onClick: () => (onOpenStep ? onOpenStep(3) : setSidebarTab('media')),
      },
      {
        id: 'sounds',
        label: 'Sounds',
        status: sfxCount > 0 ? `${sfxCount} Cues` : 'Off',
        active: sfxCount > 0,
        icon: Volume2,
        onClick: () => (onOpenStep ? onOpenStep(2) : setSidebarTab('edit')),
      },
      {
        id: 'music',
        label: 'Music',
        status: musicLayer ? 'Added' : 'Off',
        active: Boolean(musicLayer),
        icon: Music,
        onClick: () => (onOpenStep ? onOpenStep(2) : setSidebarTab('edit')),
      },
    ];
  }, [project.layers, project.captions.enabled, onOpenStep, activeSceneLayerAtPlayhead]);

  return (
    <div
      ref={editorContainerRef}
      tabIndex={-1}
      className={
        fullScreen
          ? 'flex flex-col h-full w-full bg-slate-950 text-slate-100 overflow-hidden outline-none'
          : 'flex flex-col min-h-[600px] lg:h-[calc(100dvh-150px)] w-full bg-slate-950 text-slate-100 rounded-xl border border-slate-800 overflow-hidden shadow-lg outline-none'
      }
    >
      {/* Top Studio Header Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-3 sm:px-4 py-2 border-b border-slate-800 bg-slate-900/95">
        <div className="flex items-center gap-2.5 min-w-0">
          {onBackToSetup ? (
            <button
              type="button"
              onClick={onBackToSetup}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-bold text-slate-200 transition cursor-pointer shrink-0"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Setup</span>
            </button>
          ) : null}
          <div className="flex items-center gap-2 min-w-0">
            <div className="h-7 w-7 rounded-lg bg-gradient-to-br from-orange-600 to-amber-500 flex items-center justify-center text-white shrink-0">
              <Film className="h-3.5 w-3.5" />
            </div>
            <input
              type="text"
              value={project.title}
              onChange={(e) => commitProject((prev) => ({ ...prev, title: e.target.value }))}
              className="bg-transparent border border-transparent hover:border-slate-700 focus:border-orange-500 rounded-lg px-2 py-1 text-sm font-black tracking-tight text-white outline-none w-36 sm:w-52 truncate"
            />
          </div>
        </div>

        <div className="flex items-center gap-1.5 sm:gap-2 flex-wrap">
          {selectedSceneLayer ? (
            <button
              type="button"
              onClick={handleEditCurrentScene}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-bold text-slate-100 transition cursor-pointer"
            >
              <Edit3 className="h-3.5 w-3.5 text-orange-400" />
              <span>Edit scene</span>
            </button>
          ) : null}

          <button
            type="button"
            disabled={past.length === 0}
            onClick={handleUndo}
            title="Undo (Ctrl+Z)"
            className="p-1.5 rounded-lg hover:bg-slate-800 text-slate-300 disabled:opacity-30 transition cursor-pointer"
          >
            <Undo2 className="h-4 w-4" />
          </button>
          <button
            type="button"
            disabled={future.length === 0}
            onClick={handleRedo}
            title="Redo (Ctrl+Y)"
            className="p-1.5 rounded-lg hover:bg-slate-800 text-slate-300 disabled:opacity-30 transition cursor-pointer"
          >
            <Redo2 className="h-4 w-4" />
          </button>

          <button
            type="button"
            onClick={() => void saveDraft(project)}
            className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-bold text-slate-200 transition cursor-pointer"
          >
            {saveState === 'saving' ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin text-sky-400" />
            ) : saveState === 'saved' ? (
              <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
            ) : (
              <Save className="h-3.5 w-3.5" />
            )}
            <span>
              {saveState === 'saving'
                ? 'Saving...'
                : saveState === 'saved'
                  ? 'Saved'
                  : saveState === 'error'
                    ? 'Unsaved'
                    : 'Save'}
            </span>
          </button>

          <button
            type="button"
            disabled={isRendering}
            onClick={() => onExportVideo(projectToFacelessProps(project))}
            className="inline-flex items-center gap-2 px-5 sm:px-6 py-2.5 rounded-xl bg-orange-600 hover:bg-orange-500 active:scale-[0.98] text-white text-sm font-black shadow-md shadow-orange-600/35 transition cursor-pointer disabled:opacity-60"
          >
            {isRendering ? <Loader2 className="h-4 w-4 animate-spin" /> : <Film className="h-4 w-4" />}
            <span>{isRendering ? 'Exporting 1080p...' : 'Export Video'}</span>
          </button>
        </div>
      </div>

      {pendingDraftConflict && (
        <div className="mx-2 mt-2 px-3 py-2 rounded-xl border border-amber-500/40 bg-amber-950/60 text-amber-100 flex flex-wrap items-center justify-between gap-2 text-xs">
          <span>
            A previously saved timeline draft ({pendingDraftConflict.layers.filter((l) => l.kind === 'scene').length} scenes) differs from your current AI scenes.
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setProject(pendingDraftConflict);
                setPendingDraftConflict(null);
              }}
              className="px-2.5 py-1 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold cursor-pointer"
            >
              Restore Saved Timeline
            </button>
            <button
              type="button"
              onClick={() => setPendingDraftConflict(null)}
              className="px-2.5 py-1 rounded-lg border border-amber-400/40 hover:bg-amber-900/60 text-amber-100 font-semibold cursor-pointer"
            >
              Keep Current Scenes
            </button>
          </div>
        </div>
      )}

      {/* Upper Workspace: Unified Left Sidebar (Icon Rail + Active Panel) | Large Centered 16:9 Preview */}
      <div className="flex-1 flex flex-col lg:grid lg:grid-cols-[356px_minmax(0,1fr)] xl:grid-cols-[384px_minmax(0,1fr)] gap-2 p-2 min-h-0">
        {/* Desktop Unified Sidebar: Slim Icon Rail + Single Active Panel */}
        <div className="hidden lg:flex rounded-xl border border-slate-800 bg-slate-900/90 overflow-hidden min-h-0">
          {/* Slim Icon Rail */}
          <div className="w-14 shrink-0 border-r border-slate-800 bg-slate-950/90 flex flex-col items-center py-2.5 gap-2">
            {([
              { id: 'project', label: 'Project', Icon: FolderKanban },
              { id: 'edit', label: 'Edit', Icon: SlidersHorizontal },
              { id: 'media', label: 'Media', Icon: ImageIcon },
            ] as const).map(({ id, label, Icon }) => {
              const active = sidebarTab === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => setSidebarTab(id)}
                  title={label}
                  className={`w-11 py-2 rounded-xl flex flex-col items-center justify-center gap-1 transition cursor-pointer ${
                    active
                      ? 'bg-orange-600/20 text-orange-400 border border-orange-500/40'
                      : 'text-slate-400 hover:text-slate-100 hover:bg-slate-800/70 border border-transparent'
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  <span className="text-[10px] font-bold leading-none">{label}</span>
                </button>
              );
            })}
          </div>

          {/* Active Sidebar Panel */}
          <div className="flex-1 flex flex-col min-w-0 min-h-0 overflow-hidden">
            {sidebarTab === 'project' ? (
              <>
                <div className="px-3.5 py-2.5 border-b border-slate-800 flex items-center justify-between">
                  <span className="text-xs font-black uppercase tracking-wider text-slate-200">Project</span>
                  <span className="text-xs font-medium text-slate-300">Click to edit</span>
                </div>
                <div className="flex-1 overflow-y-auto p-2.5 space-y-1.5">
                  {projectItems.map((item) => {
                    const Icon = item.icon;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={item.onClick}
                        className="w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-lg border border-slate-800 bg-slate-950/70 hover:border-orange-500/60 hover:bg-slate-900 transition text-left cursor-pointer group"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div className={`h-7 w-7 rounded-md flex items-center justify-center shrink-0 ${item.active ? 'bg-slate-800 text-slate-100' : 'bg-slate-800/70 text-slate-400'}`}>
                            <Icon className="h-3.5 w-3.5" />
                          </div>
                          <span className="text-xs font-bold text-slate-100 truncate">{item.label}</span>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <span className={`text-[11px] font-semibold px-2 py-0.5 rounded-full ${item.active ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30' : 'bg-slate-800 text-slate-300'}`}>
                            {item.status}
                          </span>
                          <ChevronRight className="h-3.5 w-3.5 text-slate-400 group-hover:text-slate-100" />
                        </div>
                      </button>
                    );
                  })}
                </div>
              </>
            ) : sidebarTab === 'edit' ? (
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
            ) : (
              <VideoAssetsPanel
                project={project}
                selectedLayer={selectedLayer}
                userId={userId}
                onSelectAndSeek={(layerId, startSec) => {
                  setSelectedLayerIds([layerId]);
                  setIsPlaying(false);
                  setCurrentFrame(Math.round(startSec * (project.fps || 30)));
                }}
                onAddUploadedMedia={(item) =>
              commitProject((prev) => ({
                ...prev,
                uploadedMedia: [item, ...(prev.uploadedMedia || [])],
              }))
            }
            onOpenMusicStep={() => onOpenStep?.(2)}
            onAssignMediaUrl={(url, mediaType, targetLayerId, storageKey) => {
              if (targetLayerId) {
                commitProject((prev) => {
                  const target = prev.layers.find((l) => l.id === targetLayerId);
                  if (!target) return prev;
                  const linkedSceneNumber =
                    target.kind === 'scene' ? target.sceneData?.sceneNumber : target.sceneNumber;

                  return {
                    ...prev,
                    layers: prev.layers.map((layer) => {
                      const isTarget = layer.id === targetLayerId;
                      const isPairedMedia =
                        linkedSceneNumber !== undefined &&
                        layer.kind === 'media' &&
                        layer.sceneNumber === linkedSceneNumber;
                      const isPairedScene =
                        linkedSceneNumber !== undefined &&
                        layer.kind === 'scene' &&
                        layer.sceneData?.sceneNumber === linkedSceneNumber;

                      if ((isTarget && layer.kind === 'scene') || isPairedScene) {
                        return {
                          ...layer,
                          sceneData: {
                            ...(layer.sceneData || ({} as any)),
                            assetUrl: url,
                            brollUrl: url,
                          },
                        };
                      }

                      if ((isTarget && layer.kind !== 'scene') || isPairedMedia) {
                        return {
                          ...layer,
                          media: {
                            src: url,
                            storageKey: storageKey || layer.media?.storageKey,
                            mediaType,
                            objectFit: layer.media?.objectFit || 'cover',
                            crop: layer.media?.crop || { zoom: 1, panX: 0, panY: 0 },
                          },
                        };
                      }

                      return layer;
                    }),
                  };
                });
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
                      storageKey,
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
            )}
          </div>
        </div>

        {/* Right: Large Centered 16:9 Preview */}
        <div className="flex-1 min-h-[220px] lg:flex lg:flex-col min-w-0 min-h-0">
          <VideoMonitor
            project={project}
            currentFrame={currentFrame}
            isPlaying={isPlaying}
            selectedLayerIds={selectedLayerIds}
            onFrameChange={setCurrentFrame}
            onTogglePlay={() => setIsPlaying((p) => !p)}
            onSelectLayer={(id) => setSelectedLayerIds([id])}
            onUpdateLayerTransform={handleUpdateLayerTransform}
            onRefreshAudioSrc={onRefreshAudioSrc}
          />
        </div>
      </div>

      {/* Mobile: Horizontal Scene Thumbnails Strip + Bottom Tabs (< lg) */}
      <div className="lg:hidden flex flex-col shrink-0 border-t border-slate-800 bg-slate-900/95">
        <div className="flex items-center gap-2 px-2.5 py-2 overflow-x-auto">
          {orderedSceneLayers.map((scene, idx) => {
            const isActive =
              selectedLayerIds.includes(scene.id) ||
              (currentFrame / (project.fps || 30) >= scene.startSec &&
                currentFrame / (project.fps || 30) < scene.endSec);
            return (
              <button
                key={scene.id}
                type="button"
                onClick={() => {
                  setIsPlaying(false);
                  setSelectedLayerIds([scene.id]);
                  setCurrentFrame(Math.round(scene.startSec * (project.fps || 30)));
                  setMobileSheetTab('scenes');
                }}
                className={`shrink-0 w-28 rounded-lg border overflow-hidden text-left transition cursor-pointer ${
                  isActive
                    ? 'border-orange-500 ring-2 ring-orange-500/40 bg-slate-800'
                    : 'border-slate-700 bg-slate-950'
                }`}
              >
                <div className="h-14 w-full bg-slate-800 flex items-center justify-center overflow-hidden relative">
                  {scene.sceneData?.assetUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={scene.sceneData.assetUrl}
                      alt={scene.name}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <Film className="h-4 w-4 text-slate-400" />
                  )}
                  <span className="absolute top-1 left-1 px-1.5 py-0.5 rounded bg-black/70 text-[10px] font-bold text-white">
                    {idx + 1}
                  </span>
                </div>
                <div className="px-1.5 py-1 text-[11px] font-semibold text-slate-200 truncate">
                  {scene.sceneData?.heading || scene.name}
                </div>
              </button>
            );
          })}
        </div>

        <div className="grid grid-cols-4 border-t border-slate-800 bg-slate-950">
          {([
            { id: 'scenes', label: 'Scenes', Icon: Layers },
            { id: 'media', label: 'Media', Icon: ImageIcon },
            { id: 'captions', label: 'Captions', Icon: Subtitles },
            { id: 'audio', label: 'Audio', Icon: Volume2 },
          ] as const).map(({ id, label, Icon }) => {
            const active = mobileSheetTab === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => setMobileSheetTab((prev) => (prev === id ? null : id))}
                className={`py-2.5 flex flex-col items-center justify-center gap-1 text-[11px] font-bold cursor-pointer ${
                  active ? 'text-orange-400 bg-slate-900' : 'text-slate-300'
                }`}
              >
                <Icon className="h-4 w-4" />
                <span>{label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Mobile Bottom Sheet for Editing (< lg) */}
      {mobileSheetTab ? (
        <div className="lg:hidden fixed inset-0 z-50 flex flex-col justify-end bg-black/50" onClick={() => setMobileSheetTab(null)}>
          <div
            onClick={(e) => e.stopPropagation()}
            className="max-h-[72dvh] rounded-t-2xl bg-slate-900 border-t border-slate-700 shadow-2xl flex flex-col overflow-hidden"
          >
            <div className="flex items-center justify-between px-4 py-3 border-b border-slate-800">
              <span className="text-sm font-bold text-white capitalize">{mobileSheetTab}</span>
              <button
                type="button"
                onClick={() => setMobileSheetTab(null)}
                className="p-1.5 rounded-lg bg-slate-800 text-slate-300 hover:text-white cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="flex-1 min-h-0 overflow-y-auto">
              {mobileSheetTab === 'scenes' ? (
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
              ) : mobileSheetTab === 'media' ? (
                <VideoAssetsPanel
                  project={project}
                  selectedLayer={selectedLayer}
                  userId={userId}
                  onSelectAndSeek={(layerId, startSec) => {
                    setSelectedLayerIds([layerId]);
                    setIsPlaying(false);
                    setCurrentFrame(Math.round(startSec * (project.fps || 30)));
                  }}
                  onAddUploadedMedia={(item) =>
                    commitProject((prev) => ({
                      ...prev,
                      uploadedMedia: [item, ...(prev.uploadedMedia || [])],
                    }))
                  }
                  onOpenMusicStep={() => onOpenStep?.(2)}
                  onAssignMediaUrl={(url, mediaType, targetLayerId, storageKey) => {
                    if (targetLayerId) {
                      commitProject((prev) => ({
                        ...prev,
                        layers: prev.layers.map((layer) =>
                          layer.id === targetLayerId
                            ? layer.kind === 'scene'
                              ? { ...layer, sceneData: { ...(layer.sceneData || ({} as any)), assetUrl: url, brollUrl: url } }
                              : { ...layer, media: { src: url, storageKey: storageKey || layer.media?.storageKey, mediaType, objectFit: layer.media?.objectFit || 'cover', crop: layer.media?.crop || { zoom: 1, panX: 0, panY: 0 } } }
                            : layer
                        ),
                      }));
                    }
                  }}
                  onAddTextOverlay={handleAddTextOverlay}
                  onUpdateCaptionsConfig={(patch) =>
                    commitProject((prev) => ({ ...prev, captions: { ...prev.captions, ...patch } }))
                  }
                />
              ) : mobileSheetTab === 'captions' ? (
                <div className="p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-semibold text-slate-200">Show Captions</span>
                    <button
                      type="button"
                      onClick={() =>
                        commitProject((prev) => ({
                          ...prev,
                          captions: { ...prev.captions, enabled: !prev.captions.enabled },
                        }))
                      }
                      className={`px-3 py-1 rounded-full text-xs font-bold cursor-pointer ${
                        project.captions.enabled ? 'bg-orange-600 text-white' : 'bg-slate-800 text-slate-300'
                      }`}
                    >
                      {project.captions.enabled ? 'ON' : 'OFF'}
                    </button>
                  </div>
                  {onOpenStep ? (
                    <button
                      type="button"
                      onClick={() => {
                        setMobileSheetTab(null);
                        onOpenStep(3);
                      }}
                      className="w-full py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-sm font-bold text-white cursor-pointer"
                    >
                      Change Caption Style
                    </button>
                  ) : null}
                </div>
              ) : (
                <div className="p-4 space-y-2.5">
                  {onOpenStep ? (
                    <>
                      <button
                        type="button"
                        onClick={() => {
                          setMobileSheetTab(null);
                          onOpenStep(1);
                        }}
                        className="w-full py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-sm font-bold text-white cursor-pointer"
                      >
                        Manage Voiceover
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setMobileSheetTab(null);
                          onOpenStep(2);
                        }}
                        className="w-full py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-sm font-bold text-white cursor-pointer"
                      >
                        Manage Music & SFX
                      </button>
                    </>
                  ) : null}
                </div>
              )}
            </div>
          </div>
        </div>
      ) : null}

      {/* Bottom Multitrack Timeline (Desktop Only, Full Width) */}
      <div className="hidden lg:block h-64 xl:h-68 px-2 pb-2 shrink-0">
        <VideoTimeline
          project={project}
          currentFrame={currentFrame}
          isPlaying={isPlaying}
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
          onMoveOrTrimLayer={handleMoveOrTrimLayer}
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
