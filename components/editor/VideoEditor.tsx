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
  externalFrame?: number;
  onExternalFrameChange?: (frame: number) => void;
}

export const VideoEditor: React.FC<VideoEditorProps> = ({
  initialProps,
  userId,
  isRendering = false,
  onSyncCompiledProps,
  onExportVideo,
  onBackToSetup,
  externalFrame,
  onExternalFrameChange,
}) => {
  const [project, setProject] = useState<FacelessEditorProject>(() =>
    facelessPropsToProject(initialProps)
  );
  const [past, setPast] = useState<FacelessEditorProject[]>([]);
  const [future, setFuture] = useState<FacelessEditorProject[]>([]);
  const [currentFrame, setCurrentFrame] = useState<number>(externalFrame ?? 0);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const currentFrameRef = useRef<number>(currentFrame);
  currentFrameRef.current = currentFrame;

  useEffect(() => {
    if (
      typeof externalFrame === 'number' &&
      Number.isFinite(externalFrame) &&
      externalFrame !== currentFrameRef.current
    ) {
      setIsPlaying(false);
      setCurrentFrame(externalFrame);
    }
  }, [externalFrame]);

  useEffect(() => {
    onExternalFrameChange?.(currentFrame);
  }, [currentFrame, onExternalFrameChange]);
  const [selectedLayerIds, setSelectedLayerIds] = useState<string[]>([]);
  const [saveState, setSaveState] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle');
  const [pendingDraftConflict, setPendingDraftConflict] = useState<FacelessEditorProject | null>(null);
  const [mobilePane, setMobilePane] = useState<'monitor' | 'assets' | 'inspector'>('monitor');
  const saveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const saveAbortRef = useRef<AbortController | null>(null);
  const revisionRef = useRef<number>(0);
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

  // Auto-save & sync compiled props back to parent studio
  useEffect(() => {
    const compiled = projectToFacelessProps(project);
    onSyncCompiledProps?.(compiled);

    const scheduledRev = revisionRef.current;
    if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
    saveTimerRef.current = setTimeout(() => {
      void saveDraft(project, scheduledRev);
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

  return (
    <div
      ref={editorContainerRef}
      tabIndex={-1}
      className="flex flex-col min-h-[580px] lg:h-[min(860px,calc(100dvh-160px))] w-full bg-slate-950 text-slate-100 rounded-3xl border border-slate-800 overflow-hidden shadow-xl outline-none"
    >
      {/* Top Studio Header Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-3 sm:px-4 py-2.5 border-b border-slate-800 bg-slate-900/95">
        <div className="flex items-center gap-3">
          {onBackToSetup ? (
            <button
              type="button"
              onClick={onBackToSetup}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-bold text-slate-200 transition cursor-pointer"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Setup
            </button>
          ) : null}
          <div className="flex items-center gap-2">
            <div className="h-8 w-8 rounded-xl bg-gradient-to-br from-orange-600 to-amber-500 flex items-center justify-center text-white shadow-sm shadow-orange-600/30">
              <Film className="h-4 w-4" />
            </div>
            <input
              type="text"
              value={project.title}
              onChange={(e) => commitProject((prev) => ({ ...prev, title: e.target.value }))}
              className="bg-transparent border border-transparent hover:border-slate-700 focus:border-orange-500 rounded-xl px-2 py-1 text-sm font-black tracking-tight text-white outline-none w-44 sm:w-56"
            />
            <span className="hidden sm:inline-flex px-2.5 py-0.5 rounded-full bg-amber-500/15 border border-amber-500/30 text-[10px] font-extrabold tracking-wide text-amber-300">
              16:9 Cinema Editor
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={past.length === 0}
            onClick={handleUndo}
            title="Undo (Ctrl+Z)"
            className="p-2 rounded-xl hover:bg-slate-800 text-slate-300 disabled:opacity-30 transition cursor-pointer"
          >
            <Undo2 className="h-4 w-4" />
          </button>
          <button
            type="button"
            disabled={future.length === 0}
            onClick={handleRedo}
            title="Redo (Ctrl+Y)"
            className="p-2 rounded-xl hover:bg-slate-800 text-slate-300 disabled:opacity-30 transition cursor-pointer"
          >
            <Redo2 className="h-4 w-4" />
          </button>

          <button
            type="button"
            onClick={() => void saveDraft(project)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-bold text-slate-200 transition cursor-pointer"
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
                    ? 'Unsaved changes'
                    : 'Save Draft'}
            </span>
          </button>

          <button
            type="button"
            disabled={isRendering}
            onClick={() => onExportVideo(projectToFacelessProps(project))}
            className="inline-flex items-center gap-2 px-4 py-1.5 rounded-xl bg-gradient-to-r from-orange-600 to-amber-500 hover:from-orange-500 hover:to-amber-600 text-white text-xs font-black shadow-md shadow-orange-600/25 transition cursor-pointer disabled:opacity-60"
          >
            {isRendering ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Download className="h-3.5 w-3.5" />}
            <span>{isRendering ? 'Rendering 1080p...' : 'Render & Export 16:9'}</span>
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

      {/* Mobile / Tablet Pane Switcher (< lg) */}
      <div className="flex lg:hidden items-center gap-1 px-2 pt-2">
        {(['monitor', 'assets', 'inspector'] as const).map((pane) => (
          <button
            key={pane}
            type="button"
            onClick={() => setMobilePane(pane)}
            className={`flex-1 py-1.5 rounded-lg text-xs font-semibold capitalize transition cursor-pointer ${
              mobilePane === pane
                ? 'bg-orange-600 text-white'
                : 'bg-zinc-900 text-zinc-400 hover:text-zinc-200 border border-zinc-800'
            }`}
          >
            {pane === 'monitor' ? 'Preview' : pane === 'assets' ? 'Assets' : 'Inspector'}
          </button>
        ))}
      </div>

      {/* Upper 3-Pane Workspace (Desktop 3-col grid, Mobile/Tablet tabbed) */}
      <div className="flex-1 flex flex-col lg:grid lg:grid-cols-[240px_minmax(0,1fr)_288px] xl:grid-cols-[288px_minmax(0,1fr)_320px] gap-2 p-2 min-h-0">
        <div className={`${mobilePane === 'assets' ? 'flex-1 min-h-[280px]' : 'hidden'} lg:block lg:min-h-0`}>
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

        <div className={`${mobilePane === 'monitor' ? 'flex-1 min-h-[240px]' : 'hidden'} lg:block min-w-0 min-h-0`}>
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

        <div className={`${mobilePane === 'inspector' ? 'flex-1 min-h-[280px]' : 'hidden'} lg:block min-w-0 min-h-0`}>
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
      <div className="h-52 sm:h-60 lg:h-72 px-2 pb-2 shrink-0">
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

