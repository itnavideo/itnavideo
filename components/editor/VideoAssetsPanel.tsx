'use client';

import React, { useMemo, useRef, useState } from 'react';
import {
  Layers,
  Image as ImageIcon,
  Type,
  Subtitles,
  Music,
  Upload,
  Plus,
  Loader2,
  Film,
  Sparkles,
  RefreshCw,
} from 'lucide-react';
import type { EditorLayer, FacelessEditorProject } from '@/lib/editor/facelessProjectTypes';
import { uploadFileViaPresign } from '@/lib/media/presignedUpload';
import { ASSET_BASE_URL } from '@/lib/assets/assetBaseUrl';

interface UploadedMediaItem {
  name: string;
  url: string;
  key?: string;
  mediaType: 'image' | 'video';
}

interface FacelessAssetsPanelProps {
  project: FacelessEditorProject;
  selectedLayer: EditorLayer | undefined;
  userId: string;
  onSelectAndSeek: (layerId: string, startSec: number) => void;
  onAssignMediaUrl: (
    url: string,
    mediaType: 'image' | 'video',
    targetLayerId?: string,
    storageKey?: string
  ) => void;
  onAddUploadedMedia?: (item: UploadedMediaItem) => void;
  onAddTextOverlay: (presetTitle: string) => void;
  onUpdateCaptionsConfig: (patch: Partial<FacelessEditorProject['captions']>) => void;
  onOpenMusicStep?: () => void;
}

type AssetTab = 'scenes' | 'media' | 'text' | 'captions' | 'audio';

const STOCK_ASSETS = [
  {
    label: 'Abstract Tech Grid',
    url: `${ASSET_BASE_URL}/images/normal/tech-network-abstract.jpg`,
  },
  {
    label: 'Modern Workspace',
    url: `${ASSET_BASE_URL}/images/normal/modern-desk-setup.jpg`,
  },
  {
    label: 'Growth Chart',
    url: `${ASSET_BASE_URL}/images/normal/business-growth-chart.jpg`,
  },
  {
    label: 'Studio Microphone',
    url: `${ASSET_BASE_URL}/images/normal/podcast-microphone-glow.jpg`,
  },
];

function formatMinSec(sec: number): string {
  const s = Math.max(0, Math.floor(sec));
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return `${m}:${String(rem).padStart(2, '0')}`;
}

export const VideoAssetsPanel: React.FC<FacelessAssetsPanelProps> = ({
  project,
  selectedLayer,
  userId,
  onSelectAndSeek,
  onAssignMediaUrl,
  onAddUploadedMedia,
  onAddTextOverlay,
  onUpdateCaptionsConfig,
  onOpenMusicStep,
}) => {
  const [tab, setTab] = useState<AssetTab>('scenes');
  const [uploading, setUploading] = useState<boolean>(false);
  const [uploadError, setUploadError] = useState<string>('');
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const sceneLayers = project.layers.filter(
    (l) => l.kind === 'scene' || l.kind === 'graphic' || l.kind === 'webgl'
  );
  const audioLayers = project.layers.filter(
    (l) => l.kind === 'voiceover' || l.kind === 'music' || l.kind === 'sfx'
  );

  // Merge persisted project.uploadedMedia + any custom media already on scenes/layers
  const allUploadedMedia = useMemo(() => {
    const list: UploadedMediaItem[] = [...(project.uploadedMedia || [])];
    for (const l of project.layers) {
      if (l.kind === 'media' && l.media?.src) {
        if (!list.some((m) => m.url === l.media!.src)) {
          list.push({
            name: l.name || 'Media Clip',
            url: l.media.src,
            key: l.media.storageKey,
            mediaType: l.media.mediaType,
          });
        }
      }
    }
    return list;
  }, [project.uploadedMedia, project.layers]);

  const canReplaceTarget =
    selectedLayer &&
    (selectedLayer.kind === 'scene' || selectedLayer.capabilities.canReplaceMedia);

  const handleUploadFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setUploading(true);
    setUploadError('');
    try {
      const uploaded = await uploadFileViaPresign(file, 'facelessVideo', userId || 'guest_user');
      const key = uploaded.key || String(uploaded);
      const readRes = await fetch('/api/media/presign', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'read', key }),
      });
      const readJson = await readRes.json().catch(() => ({}));
      const finalUrl = readJson?.readUrl || `${ASSET_BASE_URL}/${key.replace(/^\/+/, '')}`;
      const mediaType: 'image' | 'video' = file.type.startsWith('video/') ? 'video' : 'image';

      onAddUploadedMedia?.({ name: file.name, url: finalUrl, key, mediaType });
      onAssignMediaUrl(
        finalUrl,
        mediaType,
        canReplaceTarget ? selectedLayer?.id : undefined,
        key
      );
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : 'Upload failed');
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="flex flex-col h-full bg-[#11141C] border border-zinc-800/80 rounded-xl overflow-hidden">
      {/* 5 Clean Panel Tabs */}
      <div className="grid grid-cols-5 border-b border-zinc-800/80 bg-[#0D1017] text-[11px] font-medium">
        {[
          { id: 'scenes' as const, label: 'Scenes', Icon: Layers },
          { id: 'media' as const, label: 'Media', Icon: ImageIcon },
          { id: 'text' as const, label: 'Text', Icon: Type },
          { id: 'captions' as const, label: 'Captions', Icon: Subtitles },
          { id: 'audio' as const, label: 'Audio', Icon: Music },
        ].map(({ id, label, Icon }) => (
          <button
            key={id}
            type="button"
            onClick={() => setTab(id)}
            className={`flex flex-col items-center justify-center gap-1 py-2 border-b-2 transition-colors cursor-pointer ${
              tab === id
                ? 'border-orange-500 text-orange-400 bg-zinc-900/60'
                : 'border-transparent text-zinc-400 hover:text-zinc-200'
            }`}
          >
            <Icon className="h-3.5 w-3.5" />
            <span className="truncate max-w-full px-0.5">{label}</span>
          </button>
        ))}
      </div>

      {/* Tab Body */}
      <div className="flex-1 overflow-y-auto p-3 space-y-3 text-xs">
        {tab === 'scenes' && (
          <div className="space-y-2">
            {sceneLayers.length === 0 ? (
              <div className="rounded-xl border border-dashed border-zinc-800 bg-zinc-900/40 p-5 text-center space-y-1.5">
                <Layers className="h-6 w-6 text-zinc-500 mx-auto" />
                <p className="font-semibold text-zinc-300">No scenes yet</p>
                <p className="text-[11px] text-zinc-500">
                  Upload your voiceover in Step 1 to generate scenes.
                </p>
              </div>
            ) : (
              sceneLayers.map((sc, idx) => {
                const isSelected = selectedLayer?.id === sc.id;
                const thumbUrl = sc.sceneData?.assetUrl || sc.sceneData?.brollUrl || sc.media?.src;
                return (
                  <button
                    key={sc.id}
                    type="button"
                    onClick={() => onSelectAndSeek(sc.id, sc.startSec)}
                    className={`w-full text-left p-2 rounded-xl border transition-all cursor-pointer flex items-center gap-2.5 ${
                      isSelected
                        ? 'border-orange-500 bg-orange-950/30 text-white'
                        : 'border-zinc-800 bg-zinc-900/60 text-zinc-300 hover:border-zinc-700'
                    }`}
                  >
                    <div className="h-11 w-16 rounded-lg bg-zinc-800 border border-zinc-700/70 overflow-hidden shrink-0 flex items-center justify-center">
                      {thumbUrl ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={thumbUrl} alt={sc.name} className="w-full h-full object-cover" />
                      ) : (
                        <Film className="h-4 w-4 text-zinc-500" />
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="font-semibold truncate">
                        {sc.name || `Scene ${idx + 1}`}
                      </div>
                      <div className="text-[11px] font-mono text-zinc-400 mt-0.5">
                        {formatMinSec(sc.startSec)} – {formatMinSec(sc.endSec)}
                      </div>
                    </div>
                  </button>
                );
              })
            )}
          </div>
        )}

        {tab === 'media' && (
          <div className="space-y-3">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*,video/*"
              onChange={handleUploadFile}
              className="hidden"
            />
            <button
              type="button"
              disabled={uploading}
              onClick={() => fileInputRef.current?.click()}
              className="w-full flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl bg-sky-600 hover:bg-sky-500 text-white font-semibold text-xs cursor-pointer disabled:opacity-60"
            >
              {uploading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />}
              {uploading ? 'Uploading...' : 'Upload Image or Video'}
            </button>
            {uploadError ? (
              <p className="text-[11px] text-rose-400 bg-rose-950/40 border border-rose-800/50 rounded-lg p-2">
                {uploadError}
              </p>
            ) : null}

            <p className="text-[11px] text-zinc-400">
              {canReplaceTarget
                ? `Click a visual to replace "${selectedLayer?.name}", or use "Add on top".`
                : 'Select a scene to replace its visual, or click "Add on top".'}
            </p>

            {/* Your Uploaded Media Grid */}
            <div className="space-y-1.5">
              <div className="text-[10px] font-semibold uppercase tracking-wider text-zinc-400">
                Your Uploads ({allUploadedMedia.length})
              </div>
              {allUploadedMedia.length === 0 ? (
                <div className="rounded-xl border border-dashed border-zinc-800 bg-zinc-900/40 p-3 text-center text-[11px] text-zinc-500">
                  No uploaded images yet. Upload above or add them in Step 1.
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-2">
                  {allUploadedMedia.map((item, idx) => (
                    <div
                      key={`${item.url}-${idx}`}
                      className="rounded-xl border border-zinc-800 bg-zinc-900/70 overflow-hidden flex flex-col"
                    >
                      <button
                        type="button"
                        onClick={() =>
                          onAssignMediaUrl(
                            item.url,
                            item.mediaType,
                            canReplaceTarget ? selectedLayer?.id : undefined,
                            item.key
                          )
                        }
                        className="relative aspect-video w-full bg-zinc-800 overflow-hidden cursor-pointer group"
                        title={canReplaceTarget ? 'Click to replace selected visual' : 'Click to add on top'}
                      >
                        {item.mediaType === 'video' ? (
                          <div className="w-full h-full flex items-center justify-center text-sky-400">
                            <Film className="h-5 w-5" />
                          </div>
                        ) : (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={item.url} alt={item.name} className="w-full h-full object-cover group-hover:scale-105 transition-transform" />
                        )}
                      </button>
                      <div className="p-1.5 space-y-1">
                        <p className="text-[10px] text-zinc-300 truncate">{item.name}</p>
                        <div className="flex items-center gap-1">
                          {canReplaceTarget && (
                            <button
                              type="button"
                              onClick={() =>
                                onAssignMediaUrl(item.url, item.mediaType, selectedLayer?.id, item.key)
                              }
                              className="flex-1 inline-flex items-center justify-center gap-1 py-1 rounded bg-orange-600/90 hover:bg-orange-500 text-white text-[10px] font-bold cursor-pointer"
                            >
                              <RefreshCw className="h-2.5 w-2.5" />
                              Replace
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => onAssignMediaUrl(item.url, item.mediaType, undefined, item.key)}
                            className="flex-1 inline-flex items-center justify-center gap-1 py-1 rounded bg-zinc-800 hover:bg-zinc-700 text-zinc-200 text-[10px] font-semibold cursor-pointer"
                          >
                            <Plus className="h-2.5 w-2.5" />
                            Add on top
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Stock Library Grid */}
            <div className="space-y-1.5">
              <div className="text-[10px] font-semibold uppercase tracking-wider text-zinc-400">
                Stock Library
              </div>
              <div className="grid grid-cols-2 gap-2">
                {STOCK_ASSETS.map((asset) => (
                  <div
                    key={asset.url}
                    className="rounded-xl border border-zinc-800 bg-zinc-900/70 overflow-hidden flex flex-col"
                  >
                    <button
                      type="button"
                      onClick={() =>
                        onAssignMediaUrl(
                          asset.url,
                          'image',
                          canReplaceTarget ? selectedLayer?.id : undefined
                        )
                      }
                      className="relative aspect-video w-full bg-zinc-800 overflow-hidden cursor-pointer group"
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={asset.url} alt={asset.label} className="w-full h-full object-cover group-hover:scale-105 transition-transform" />
                    </button>
                    <div className="p-1.5 space-y-1">
                      <p className="text-[10px] text-zinc-300 truncate">{asset.label}</p>
                      <div className="flex items-center gap-1">
                        {canReplaceTarget && (
                          <button
                            type="button"
                            onClick={() => onAssignMediaUrl(asset.url, 'image', selectedLayer?.id)}
                            className="flex-1 inline-flex items-center justify-center gap-1 py-1 rounded bg-orange-600/90 hover:bg-orange-500 text-white text-[10px] font-bold cursor-pointer"
                          >
                            <RefreshCw className="h-2.5 w-2.5" />
                            Replace
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => onAssignMediaUrl(asset.url, 'image', undefined)}
                          className="flex-1 inline-flex items-center justify-center gap-1 py-1 rounded bg-zinc-800 hover:bg-zinc-700 text-zinc-200 text-[10px] font-semibold cursor-pointer"
                        >
                          <Plus className="h-2.5 w-2.5" />
                          Add on top
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {tab === 'text' && (
          <div className="space-y-2.5">
            <p className="text-[11px] text-zinc-400">
              Add a text overlay at the current time on your video.
            </p>
            <button
              type="button"
              onClick={() => onAddTextOverlay('Key Insight')}
              className="w-full flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl bg-amber-600 hover:bg-amber-500 text-white font-semibold cursor-pointer"
            >
              <Plus className="h-4 w-4" />
              Add Headline
            </button>
            <button
              type="button"
              onClick={() => onAddTextOverlay('Subscribe for more')}
              className="w-full flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-zinc-200 font-medium cursor-pointer"
            >
              <Sparkles className="h-4 w-4 text-amber-400" />
              Add Callout Badge
            </button>
          </div>
        )}

        {tab === 'captions' && (
          <div className="space-y-3">
            <label className="flex items-center justify-between p-2.5 rounded-xl border border-zinc-800 bg-zinc-900/60 text-zinc-200 cursor-pointer">
              <span className="font-semibold">Show Captions</span>
              <input
                type="checkbox"
                checked={project.captions.enabled}
                onChange={(e) => onUpdateCaptionsConfig({ enabled: e.target.checked })}
                className="accent-orange-500 h-4 w-4"
              />
            </label>
            <div className="space-y-1.5">
              <span className="block text-[11px] font-semibold text-zinc-400">Caption Position</span>
              <select
                value={project.captions.position}
                onChange={(e) =>
                  onUpdateCaptionsConfig({
                    position: e.target.value as 'bottom' | 'center' | 'top',
                  })
                }
                className="w-full rounded-xl bg-zinc-900 border border-zinc-700 px-3 py-2 text-zinc-200"
              >
                <option value="bottom">Bottom</option>
                <option value="center">Center</option>
                <option value="top">Top</option>
              </select>
            </div>
          </div>
        )}

        {tab === 'audio' && (
          <div className="space-y-2.5">
            {onOpenMusicStep && (
              <button
                type="button"
                onClick={onOpenMusicStep}
                className="w-full flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl bg-orange-600 hover:bg-orange-500 text-white font-semibold text-xs cursor-pointer"
              >
                <Music className="h-4 w-4" />
                Add music
              </button>
            )}
            {audioLayers.length === 0 ? (
              <div className="rounded-xl border border-dashed border-zinc-800 bg-zinc-900/40 p-5 text-center space-y-1">
                <Music className="h-6 w-6 text-zinc-500 mx-auto" />
                <p className="font-semibold text-zinc-300">No audio tracks yet</p>
                <p className="text-[11px] text-zinc-500">
                  Add voiceover in Step 1 or music in Step 2.
                </p>
              </div>
            ) : (
              audioLayers.map((al) => (
                <button
                  key={al.id}
                  type="button"
                  onClick={() => onSelectAndSeek(al.id, al.startSec)}
                  className={`w-full text-left p-2.5 rounded-xl border cursor-pointer ${
                    selectedLayer?.id === al.id
                      ? 'border-teal-500 bg-teal-950/30 text-white'
                      : 'border-zinc-800 bg-zinc-900/60 text-zinc-300 hover:border-zinc-700'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-semibold truncate">{al.name}</span>
                    <span className="text-[10px] font-mono text-zinc-400">
                      {Math.round((al.audio?.volume ?? 1) * 100)}%
                    </span>
                  </div>
                </button>
              ))
            )}
          </div>
        )}
      </div>
    </div>
  );
};
