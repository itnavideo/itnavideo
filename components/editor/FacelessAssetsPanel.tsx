'use client';

import React, { useRef, useState } from 'react';
import {
  Layers,
  Image as ImageIcon,
  Type,
  Music,
  Upload,
  Plus,
  Loader2,
  Film,
  Sparkles,
} from 'lucide-react';
import type { EditorLayer, FacelessEditorProject } from '@/lib/editor/facelessProjectTypes';
import { uploadFileViaPresign } from '@/lib/media/presignedUpload';
import { ASSET_BASE_URL } from '@/lib/assets/assetBaseUrl';

interface FacelessAssetsPanelProps {
  project: FacelessEditorProject;
  selectedLayer: EditorLayer | undefined;
  userId: string;
  onSelectAndSeek: (layerId: string, startSec: number) => void;
  onAssignMediaUrl: (url: string, mediaType: 'image' | 'video', targetLayerId?: string) => void;
  onAddTextOverlay: (presetTitle: string) => void;
  onUpdateCaptionsConfig: (patch: Partial<FacelessEditorProject['captions']>) => void;
}

type AssetTab = 'scenes' | 'media' | 'text' | 'audio';

const QUICK_R2_ASSETS = [
  {
    label: 'Abstract Tech Grid',
    url: `${ASSET_BASE_URL}/images/normal/tech-network-abstract.jpg`,
  },
  {
    label: 'Modern Workspace',
    url: `${ASSET_BASE_URL}/images/normal/modern-desk-setup.jpg`,
  },
  {
    label: 'Growth Chart Visual',
    url: `${ASSET_BASE_URL}/images/normal/business-growth-chart.jpg`,
  },
  {
    label: 'Studio Microphone',
    url: `${ASSET_BASE_URL}/images/normal/podcast-microphone-glow.jpg`,
  },
];

export const FacelessAssetsPanel: React.FC<FacelessAssetsPanelProps> = ({
  project,
  selectedLayer,
  userId,
  onSelectAndSeek,
  onAssignMediaUrl,
  onAddTextOverlay,
  onUpdateCaptionsConfig,
}) => {
  const [tab, setTab] = useState<AssetTab>('scenes');
  const [uploading, setUploading] = useState<boolean>(false);
  const [uploadError, setUploadError] = useState<string>('');
  const [uploadedAssets, setUploadedAssets] = useState<Array<{ name: string; url: string; mediaType: 'image' | 'video' }>>([]);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const sceneLayers = project.layers.filter(
    (l) => l.kind === 'scene' || l.kind === 'graphic' || l.kind === 'webgl'
  );
  const audioLayers = project.layers.filter(
    (l) => l.kind === 'voiceover' || l.kind === 'music' || l.kind === 'sfx'
  );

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

      setUploadedAssets((prev) => [{ name: file.name, url: finalUrl, mediaType }, ...prev]);
      onAssignMediaUrl(
        finalUrl,
        mediaType,
        selectedLayer?.capabilities.canReplaceMedia ? selectedLayer.id : undefined
      );
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : 'Upload failed');
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="flex flex-col h-full bg-[#11141C] border border-zinc-800/80 rounded-xl overflow-hidden">
      {/* Panel Tabs */}
      <div className="grid grid-cols-4 border-b border-zinc-800/80 bg-[#0D1017] text-[11px] font-medium">
        {[
          { id: 'scenes' as const, label: 'Scenes', Icon: Layers },
          { id: 'media' as const, label: 'Media', Icon: ImageIcon },
          { id: 'text' as const, label: 'Text', Icon: Type },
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
            <span>{label}</span>
          </button>
        ))}
      </div>

      {/* Tab Body */}
      <div className="flex-1 overflow-y-auto p-3 space-y-2.5 text-xs">
        {tab === 'scenes' && (
          <div className="space-y-2">
            <p className="text-[11px] text-zinc-400">
              Click any scene to jump the playhead and inspect its layers.
            </p>
            {sceneLayers.map((sc) => {
              const isSelected = selectedLayer?.id === sc.id;
              return (
                <button
                  key={sc.id}
                  type="button"
                  onClick={() => onSelectAndSeek(sc.id, sc.startSec)}
                  className={`w-full text-left p-2.5 rounded-lg border transition-all cursor-pointer ${
                    isSelected
                      ? 'border-orange-500 bg-orange-950/30 text-white'
                      : 'border-zinc-800 bg-zinc-900/60 text-zinc-300 hover:border-zinc-700'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold truncate">{sc.name}</span>
                    <span className="text-[10px] font-mono text-zinc-400 shrink-0">
                      {sc.startSec.toFixed(1)}s–{sc.endSec.toFixed(1)}s
                    </span>
                  </div>
                  <div className="mt-1 flex items-center gap-1.5 text-[10px]">
                    <span className="px-1.5 py-0.5 rounded bg-zinc-800 text-zinc-300">
                      {sc.sceneLayoutType || sc.kind}
                    </span>
                    {sc.kind === 'webgl' ? (
                      <span className="px-1.5 py-0.5 rounded bg-fuchsia-950/70 text-fuchsia-300">
                        3D WebGL
                      </span>
                    ) : null}
                  </div>
                </button>
              );
            })}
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
              className="w-full flex items-center justify-center gap-2 py-2.5 px-3 rounded-lg bg-sky-600 hover:bg-sky-500 text-white font-semibold text-xs cursor-pointer disabled:opacity-60"
            >
              {uploading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />}
              {uploading ? 'Uploading to Cloud R2...' : 'Upload Image / Video (Desktop or Mobile)'}
            </button>
            {uploadError ? (
              <p className="text-[11px] text-rose-400 bg-rose-950/40 border border-rose-800/50 rounded p-2">
                {uploadError}
              </p>
            ) : null}

            <p className="text-[11px] text-zinc-400">
              {selectedLayer?.capabilities.canReplaceMedia
                ? `Click an asset below to replace "${selectedLayer.name}".`
                : 'Click an asset below to add it as a 16:9 media overlay.'}
            </p>

            {uploadedAssets.length > 0 && (
              <div className="space-y-1.5">
                <div className="text-[10px] font-semibold uppercase tracking-wider text-zinc-500">
                  Your Uploaded Media
                </div>
                {uploadedAssets.map((item, idx) => (
                  <button
                    key={`${item.url}-${idx}`}
                    type="button"
                    onClick={() =>
                      onAssignMediaUrl(
                        item.url,
                        item.mediaType,
                        selectedLayer?.capabilities.canReplaceMedia ? selectedLayer.id : undefined
                      )
                    }
                    className="w-full flex items-center gap-2.5 p-2 rounded-lg border border-zinc-800 bg-zinc-900/70 hover:border-sky-500 text-left cursor-pointer"
                  >
                    <Film className="h-4 w-4 text-sky-400 shrink-0" />
                    <span className="truncate text-zinc-200">{item.name}</span>
                  </button>
                ))}
              </div>
            )}

            <div className="space-y-1.5">
              <div className="text-[10px] font-semibold uppercase tracking-wider text-zinc-500">
                Platform R2 Assets
              </div>
              <div className="grid grid-cols-1 gap-2">
                {QUICK_R2_ASSETS.map((asset) => (
                  <button
                    key={asset.url}
                    type="button"
                    onClick={() =>
                      onAssignMediaUrl(
                        asset.url,
                        'image',
                        selectedLayer?.capabilities.canReplaceMedia ? selectedLayer.id : undefined
                      )
                    }
                    className="flex items-center justify-between p-2 rounded-lg border border-zinc-800 bg-zinc-900/70 hover:border-sky-500 text-left cursor-pointer"
                  >
                    <span className="text-zinc-200 truncate">{asset.label}</span>
                    <Plus className="h-3.5 w-3.5 text-sky-400 shrink-0" />
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {tab === 'text' && (
          <div className="space-y-3">
            <button
              type="button"
              onClick={() => onAddTextOverlay('Key Insight')}
              className="w-full flex items-center justify-center gap-2 py-2 px-3 rounded-lg bg-amber-600 hover:bg-amber-500 text-white font-semibold cursor-pointer"
            >
              <Plus className="h-4 w-4" />
              Add Headline Overlay
            </button>
            <button
              type="button"
              onClick={() => onAddTextOverlay('Subscribe for more')}
              className="w-full flex items-center justify-center gap-2 py-2 px-3 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-200 font-medium cursor-pointer"
            >
              <Sparkles className="h-4 w-4 text-amber-400" />
              Add Callout Badge
            </button>

            <div className="pt-2 border-t border-zinc-800 space-y-2">
              <div className="text-[10px] font-semibold uppercase tracking-wider text-zinc-500">
                Global Captions
              </div>
              <label className="flex items-center justify-between text-zinc-300">
                <span>Show Captions</span>
                <input
                  type="checkbox"
                  checked={project.captions.enabled}
                  onChange={(e) => onUpdateCaptionsConfig({ enabled: e.target.checked })}
                  className="accent-orange-500"
                />
              </label>
              <div>
                <span className="block text-[11px] text-zinc-400 mb-1">Caption Position</span>
                <select
                  value={project.captions.position}
                  onChange={(e) =>
                    onUpdateCaptionsConfig({
                      position: e.target.value as 'bottom' | 'center' | 'top',
                    })
                  }
                  className="w-full rounded-md bg-zinc-900 border border-zinc-700 px-2 py-1.5 text-zinc-200"
                >
                  <option value="bottom">Bottom</option>
                  <option value="center">Center</option>
                  <option value="top">Top</option>
                </select>
              </div>
            </div>
          </div>
        )}

        {tab === 'audio' && (
          <div className="space-y-2">
            <p className="text-[11px] text-zinc-400">
              Select an audio clip to adjust volume, mute, trim, or ducking.
            </p>
            {audioLayers.map((al) => (
              <button
                key={al.id}
                type="button"
                onClick={() => onSelectAndSeek(al.id, al.startSec)}
                className={`w-full text-left p-2.5 rounded-lg border cursor-pointer ${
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
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

