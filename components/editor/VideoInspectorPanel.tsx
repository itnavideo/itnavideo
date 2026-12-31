'use client';

import React, { useEffect, useRef, useState } from 'react';
import {
  Sliders,
  Type,
  Image as ImageIcon,
  Volume2,
  Sparkles,
  Info,
  Upload,
  Loader2,
} from 'lucide-react';
import type { EditorLayer, FacelessEditorProject } from '@/lib/editor/facelessProjectTypes';
import { layerKindToTrackKind } from '@/lib/editor/facelessProjectCompiler';
import { uploadFileViaPresign } from '@/lib/media/presignedUpload';
import { ASSET_BASE_URL } from '@/lib/assets/assetBaseUrl';

interface FacelessInspectorPanelProps {
  project: FacelessEditorProject;
  selectedLayer: EditorLayer | undefined;
  userId: string;
  onUpdateLayer: (layerId: string, updater: (prev: EditorLayer) => EditorLayer) => void;
  onUpdateGlobalStyle: (patch: Partial<FacelessEditorProject['globalStyle']>) => void;
  onUpdateBackground: (patch: Partial<FacelessEditorProject['background']>) => void;
}

const FONT_OPTIONS = [
  'Plus Jakarta Sans',
  'Inter',
  'Montserrat',
  'Poppins',
  'Playfair Display',
  'Lora',
  'Fraunces',
  'Space Grotesk',
  'JetBrains Mono',
  'Kalam',
  'Caveat',
];

const ANIMATION_PRESETS = [
  'slow_zoom_in',
  'slow_zoom_out',
  'pan_right',
  'scale_pop',
  'spring',
  'fade_in',
];

const TRANSITION_OPTIONS = [
  'crossfade',
  'slide-push',
  'zoom-whip',
  'hard-cut',
  'blur-dissolve',
  'flash-cut',
];


interface BufferedNumberInputProps {
  value: number;
  min?: number;
  max?: number;
  step?: number;
  disabled?: boolean;
  className?: string;
  onCommit: (val: number) => void;
}

const BufferedNumberInput: React.FC<BufferedNumberInputProps> = ({
  value,
  min,
  max,
  step,
  disabled,
  className,
  onCommit,
}) => {
  const [draft, setDraft] = useState<string>(String(value));
  const [focused, setFocused] = useState<boolean>(false);

  useEffect(() => {
    if (!focused) {
      setDraft(String(value));
    }
  }, [value, focused]);

  const commitDraft = () => {
    const parsed = Number(draft.trim());
    let next = Number.isFinite(parsed) && draft.trim() !== '' && draft.trim() !== '-' ? parsed : value;
    if (typeof min === 'number') next = Math.max(min, next);
    if (typeof max === 'number') next = Math.min(max, next);
    setDraft(String(next));
    if (next !== value) {
      onCommit(next);
    }
  };

  return (
    <input
      type="text"
      inputMode="decimal"
      step={step}
      disabled={disabled}
      value={draft}
      onFocus={() => setFocused(true)}
      onChange={(e) => {
        const raw = e.target.value;
        if (/^-?\d*\.?\d*$/.test(raw)) {
          setDraft(raw);
        }
      }}
      onBlur={() => {
        setFocused(false);
        commitDraft();
      }}
      onKeyDown={(e) => {
        if (e.key === 'Enter') {
          e.currentTarget.blur();
        }
      }}
      className={className}
    />
  );
};

interface BufferedLinesTextareaProps {
  lines: string[];
  rows?: number;
  maxLines?: number;
  className?: string;
  onCommit: (lines: string[]) => void;
}

const BufferedLinesTextarea: React.FC<BufferedLinesTextareaProps> = ({
  lines,
  rows = 2,
  maxLines,
  className,
  onCommit,
}) => {
  const [draft, setDraft] = useState<string>(lines.join('\n'));
  const [focused, setFocused] = useState<boolean>(false);

  useEffect(() => {
    if (!focused) {
      setDraft(lines.join('\n'));
    }
  }, [lines, focused]);

  const commitLines = () => {
    let cleaned = draft
      .split('\n')
      .map((item) => item.trim())
      .filter(Boolean);
    if (typeof maxLines === 'number') {
      cleaned = cleaned.slice(0, maxLines);
    }
    setDraft(cleaned.join('\n'));
    onCommit(cleaned);
  };

  return (
    <textarea
      rows={rows}
      value={draft}
      onFocus={() => setFocused(true)}
      onChange={(e) => setDraft(e.target.value)}
      onBlur={() => {
        setFocused(false);
        commitLines();
      }}
      className={className}
    />
  );
};

export const VideoInspectorPanel: React.FC<FacelessInspectorPanelProps> = ({
  project,
  selectedLayer,
  userId,
  onUpdateLayer,
  onUpdateGlobalStyle,
  onUpdateBackground,
}) => {
  const replaceInputRef = useRef<HTMLInputElement | null>(null);
  const lastFailedFileRef = useRef<File | null>(null);
  const [replacing, setReplacing] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);

  const performReplaceUpload = async (file: File) => {
    if (!selectedLayer) return;
    setReplacing(true);
    setUploadError(null);
    lastFailedFileRef.current = file;
    try {
      const uploaded = await uploadFileViaPresign(file, 'facelessVideo', userId || 'guest_user');
      const key = uploaded.key || String(uploaded);
      const readRes = await fetch('/api/media/presign', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'read', key }),
      });
      const readJson = await readRes.json().catch(() => ({}));
      const url = readJson?.readUrl || `${ASSET_BASE_URL}/${key.replace(/^\/+/, '')}`;
      const mediaType: 'image' | 'video' = file.type.startsWith('video/') ? 'video' : 'image';
      onUpdateLayer(selectedLayer.id, (prev) => ({
        ...prev,
        media: {
          src: url,
          storageKey: key,
          mediaType,
          objectFit: prev.media?.objectFit || 'cover',
          crop: prev.media?.crop || { zoom: 1, panX: 0, panY: 0 },
        },
      }));
      lastFailedFileRef.current = null;
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : 'Upload failed. Please try again.');
    } finally {
      setReplacing(false);
    }
  };

  const handleReplaceImage = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    await performReplaceUpload(file);
  };

  if (!selectedLayer) {
    return (
      <div className="flex flex-col h-full bg-[#11141C] border border-zinc-800/80 rounded-xl overflow-hidden">
        <div className="px-3 py-2 border-b border-zinc-800/80 bg-[#0D1017] flex items-center gap-2 text-xs font-semibold text-zinc-200">
          <Sliders className="h-3.5 w-3.5 text-orange-400" />
          16:9 Project Settings
        </div>
        <div className="flex-1 overflow-y-auto p-3 space-y-4 text-xs text-zinc-300">
          <div>
            <label className="block text-[11px] text-zinc-400 mb-1">Background Theme</label>
            <select
              value={project.background.themeId}
              onChange={(e) => onUpdateBackground({ themeId: e.target.value })}
              className="w-full rounded-md bg-zinc-900 border border-zinc-700 px-2.5 py-1.5"
            >
              <option value="solid-white">Clean White</option>
              <option value="midnight-obsidian">Midnight Obsidian</option>
              <option value="warm-cream">Warm Editorial Cream</option>
              <option value="slate-studio">Slate Studio</option>
            </select>
          </div>
          <div>
            <label className="block text-[11px] text-zinc-400 mb-1">Global Heading Font</label>
            <select
              value={project.globalStyle.headingFont}
              onChange={(e) => onUpdateGlobalStyle({ headingFont: e.target.value })}
              className="w-full rounded-md bg-zinc-900 border border-zinc-700 px-2.5 py-1.5"
            >
              {FONT_OPTIONS.map((f) => (
                <option key={f} value={f}>{f}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-[11px] text-zinc-400 mb-1">Scene Transition</label>
            <select
              value={project.globalStyle.transitionStyle}
              onChange={(e) => onUpdateGlobalStyle({ transitionStyle: e.target.value })}
              className="w-full rounded-md bg-zinc-900 border border-zinc-700 px-2.5 py-1.5"
            >
              {TRANSITION_OPTIONS.map((t) => (
                <option key={t} value={t}>{t}</option>
              ))}
            </select>
          </div>
          <p className="text-[11px] text-zinc-500">
            Select any layer on the timeline or monitor to edit its text, media, transform, animation, or audio.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full bg-[#11141C] border border-zinc-800/80 rounded-xl overflow-hidden">
      <div className="px-3 py-2 border-b border-zinc-800/80 bg-[#0D1017] flex items-center justify-between text-xs font-semibold text-zinc-200">
        <span className="flex items-center gap-1.5 truncate">
          <Sliders className="h-3.5 w-3.5 text-orange-400 shrink-0" />
          Inspector · {selectedLayer.kind}
        </span>
        <span className="text-[10px] font-mono text-zinc-400">
          {(selectedLayer.endSec - selectedLayer.startSec).toFixed(1)}s
        </span>
      </div>

      <div className="flex-1 overflow-y-auto p-3 space-y-4 text-xs text-zinc-300">
        {/* Limitation Banner if applicable */}
        {selectedLayer.capabilities.limitationNote ? (
          <div className="flex items-start gap-2 p-2.5 rounded-lg bg-sky-950/40 border border-sky-800/50 text-[11px] text-sky-200">
            <Info className="h-4 w-4 text-sky-400 shrink-0 mt-0.5" />
            <span>{selectedLayer.capabilities.limitationNote}</span>
          </div>
        ) : null}

        {/* Layer Name, Track Switcher & Timing */}
        <div className="space-y-2">
          <label className="block text-[11px] text-zinc-400">Layer Name</label>
          <input
            type="text"
            value={selectedLayer.name}
            onChange={(e) =>
              onUpdateLayer(selectedLayer.id, (prev) => ({ ...prev, name: e.target.value }))
            }
            className="w-full rounded-md bg-zinc-900 border border-zinc-700 px-2.5 py-1.5 text-zinc-100"
          />
          {(() => {
            const targetKind = layerKindToTrackKind(selectedLayer.kind);
            const compatibleTracks = project.tracks
              .filter((t) => t.kind === targetKind)
              .sort((a, b) => a.order - b.order);
            if (compatibleTracks.length <= 1) return null;
            return (
              <div>
                <label className="block text-[11px] text-zinc-400 mb-1">Track Lane</label>
                <select
                  value={selectedLayer.trackId}
                  onChange={(e) =>
                    onUpdateLayer(selectedLayer.id, (prev) => ({ ...prev, trackId: e.target.value }))
                  }
                  className="w-full rounded-md bg-zinc-900 border border-zinc-700 px-2.5 py-1.5 text-zinc-100"
                >
                  {compatibleTracks.map((tr) => (
                    <option key={tr.id} value={tr.id}>
                      {tr.name}
                    </option>
                  ))}
                </select>
              </div>
            );
          })()}
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-[10px] text-zinc-500 mb-0.5">Start (s)</label>
              <BufferedNumberInput
                step={0.1}
                min={0}
                disabled={!selectedLayer.capabilities.canMove}
                value={selectedLayer.startSec}
                onCommit={(nextStart) => {
                  onUpdateLayer(selectedLayer.id, (prev) => ({
                    ...prev,
                    startSec: nextStart,
                    endSec: Math.max(nextStart + 0.5, prev.endSec),
                  }));
                }}
                className="w-full rounded bg-zinc-900 border border-zinc-700 px-2 py-1 text-zinc-200 disabled:opacity-45"
              />
            </div>
            <div>
              <label className="block text-[10px] text-zinc-500 mb-0.5">End (s)</label>
              <BufferedNumberInput
                step={0.1}
                min={selectedLayer.startSec + 0.5}
                disabled={!selectedLayer.capabilities.canTrim}
                value={selectedLayer.endSec}
                onCommit={(end) => {
                  onUpdateLayer(selectedLayer.id, (prev) => ({ ...prev, endSec: end }));
                }}
                className="w-full rounded bg-zinc-900 border border-zinc-700 px-2 py-1 text-zinc-200 disabled:opacity-45"
              />
            </div>
          </div>
        </div>

        {/* Media Replacement & Crop */}
        {selectedLayer.capabilities.canReplaceMedia && selectedLayer.media ? (
          <div className="pt-3 border-t border-zinc-800 space-y-2.5">
            <div className="flex items-center gap-1.5 text-[11px] font-semibold text-sky-400">
              <ImageIcon className="h-3.5 w-3.5" />
              Media & Framing
            </div>
            <input
              ref={replaceInputRef}
              type="file"
              accept="image/*,video/*"
              onChange={handleReplaceImage}
              className="hidden"
            />
            <button
              type="button"
              disabled={replacing}
              onClick={() => replaceInputRef.current?.click()}
              className="w-full flex items-center justify-center gap-1.5 py-2 rounded-lg bg-sky-600 hover:bg-sky-500 text-white font-semibold cursor-pointer disabled:opacity-50"
            >
              {replacing ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Upload className="h-3.5 w-3.5" />}
              {replacing ? 'Uploading...' : 'Replace Media (Upload)'}
            </button>
            {uploadError ? (
              <div className="flex items-center justify-between gap-2 rounded-lg border border-rose-800/60 bg-rose-950/40 px-2.5 py-2 text-[11px] text-rose-300">
                <span className="truncate">{uploadError}</span>
                <button
                  type="button"
                  onClick={() => {
                    if (lastFailedFileRef.current) {
                      void performReplaceUpload(lastFailedFileRef.current);
                    } else {
                      replaceInputRef.current?.click();
                    }
                  }}
                  className="shrink-0 px-2 py-0.5 rounded bg-rose-600 hover:bg-rose-500 text-white font-semibold cursor-pointer"
                >
                  Retry
                </button>
              </div>
            ) : null}
            <div>
              <label className="block text-[11px] text-zinc-400 mb-1">Fit Mode</label>
              <select
                value={selectedLayer.media.objectFit}
                onChange={(e) =>
                  onUpdateLayer(selectedLayer.id, (prev) => ({
                    ...prev,
                    media: prev.media
                      ? { ...prev.media, objectFit: e.target.value as 'cover' | 'contain' | 'fill' }
                      : prev.media,
                  }))
                }
                className="w-full rounded bg-zinc-900 border border-zinc-700 px-2 py-1.5"
              >
                <option value="cover">Cover (Fill Frame)</option>
                <option value="contain">Contain (No Crop)</option>
                <option value="fill">Stretch</option>
              </select>
            </div>
          </div>
        ) : null}

        {/* Transform & Opacity */}
        {selectedLayer.capabilities.canTransform ? (
          <div className="pt-3 border-t border-zinc-800 space-y-2">
            <div className="text-[11px] font-semibold text-zinc-300">Transform & Opacity</div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-[10px] text-zinc-500">X Offset (%)</label>
                <BufferedNumberInput
                  min={-50}
                  max={50}
                  value={selectedLayer.transform.x}
                  onCommit={(x) =>
                    onUpdateLayer(selectedLayer.id, (prev) => ({
                      ...prev,
                      transform: { ...prev.transform, x },
                    }))
                  }
                  className="w-full rounded bg-zinc-900 border border-zinc-700 px-2 py-1"
                />
              </div>
              <div>
                <label className="block text-[10px] text-zinc-500">Y Offset (%)</label>
                <BufferedNumberInput
                  min={-50}
                  max={50}
                  value={selectedLayer.transform.y}
                  onCommit={(y) =>
                    onUpdateLayer(selectedLayer.id, (prev) => ({
                      ...prev,
                      transform: { ...prev.transform, y },
                    }))
                  }
                  className="w-full rounded bg-zinc-900 border border-zinc-700 px-2 py-1"
                />
              </div>
              <div>
                <label className="block text-[10px] text-zinc-500">Scale</label>
                <BufferedNumberInput
                  step={0.05}
                  min={0.2}
                  max={3}
                  value={selectedLayer.transform.scale}
                  onCommit={(scale) =>
                    onUpdateLayer(selectedLayer.id, (prev) => ({
                      ...prev,
                      transform: { ...prev.transform, scale },
                    }))
                  }
                  className="w-full rounded bg-zinc-900 border border-zinc-700 px-2 py-1"
                />
              </div>
              <div>
                <label className="block text-[10px] text-zinc-500">Rotation (°)</label>
                <BufferedNumberInput
                  min={-360}
                  max={360}
                  value={selectedLayer.transform.rotation}
                  onCommit={(rotation) =>
                    onUpdateLayer(selectedLayer.id, (prev) => ({
                      ...prev,
                      transform: { ...prev.transform, rotation },
                    }))
                  }
                  className="w-full rounded bg-zinc-900 border border-zinc-700 px-2 py-1"
                />
              </div>
            </div>
            <div>
              <div className="flex justify-between text-[10px] text-zinc-400">
                <span>Opacity</span>
                <span>{Math.round(selectedLayer.opacity * 100)}%</span>
              </div>
              <input
                type="range"
                min={0}
                max={1}
                step={0.05}
                value={selectedLayer.opacity}
                onChange={(e) =>
                  onUpdateLayer(selectedLayer.id, (prev) => ({ ...prev, opacity: Number(e.target.value) }))
                }
                className="w-full accent-orange-500"
              />
            </div>
          </div>
        ) : null}

        {/* Advanced Text Inspector */}
        {selectedLayer.capabilities.canEditText && selectedLayer.text ? (
          <div className="pt-3 border-t border-zinc-800 space-y-2.5">
            <div className="flex items-center gap-1.5 text-[11px] font-semibold text-amber-400">
              <Type className="h-3.5 w-3.5" />
              Typography & Text
            </div>
            <div>
              <label className="block text-[10px] text-zinc-500 mb-0.5">Heading / Text</label>
              <textarea
                rows={2}
                value={selectedLayer.text.content}
                onChange={(e) =>
                  onUpdateLayer(selectedLayer.id, (prev) => ({
                    ...prev,
                    text: prev.text ? { ...prev.text, content: e.target.value } : prev.text,
                  }))
                }
                className="w-full rounded bg-zinc-900 border border-zinc-700 px-2 py-1.5 text-zinc-100"
              />
            </div>
            {typeof selectedLayer.text.supportingContent === 'string' ? (
              <div>
                <label className="block text-[10px] text-zinc-500 mb-0.5">Supporting Text</label>
                <textarea
                  rows={2}
                  value={selectedLayer.text.supportingContent}
                  onChange={(e) =>
                    onUpdateLayer(selectedLayer.id, (prev) => ({
                      ...prev,
                      text: prev.text ? { ...prev.text, supportingContent: e.target.value } : prev.text,
                    }))
                  }
                  className="w-full rounded bg-zinc-900 border border-zinc-700 px-2 py-1.5 text-zinc-100"
                />
              </div>
            ) : null}
            <div>
              <label className="block text-[10px] text-zinc-500 mb-0.5">Font Family</label>
              <select
                value={selectedLayer.text.fontFamily}
                onChange={(e) =>
                  onUpdateLayer(selectedLayer.id, (prev) => ({
                    ...prev,
                    text: prev.text ? { ...prev.text, fontFamily: e.target.value } : prev.text,
                  }))
                }
                className="w-full rounded bg-zinc-900 border border-zinc-700 px-2 py-1.5"
              >
                {FONT_OPTIONS.map((f) => (
                  <option key={f} value={f}>{f}</option>
                ))}
              </select>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-[10px] text-zinc-500">Size (px)</label>
                <BufferedNumberInput
                  min={14}
                  max={140}
                  value={selectedLayer.text.fontSize}
                  onCommit={(fontSize) =>
                    onUpdateLayer(selectedLayer.id, (prev) => ({
                      ...prev,
                      text: prev.text ? { ...prev.text, fontSize } : prev.text,
                    }))
                  }
                  className="w-full rounded bg-zinc-900 border border-zinc-700 px-2 py-1"
                />
              </div>
              <div>
                <label className="block text-[10px] text-zinc-500">Weight</label>
                <select
                  value={selectedLayer.text.fontWeight}
                  onChange={(e) =>
                    onUpdateLayer(selectedLayer.id, (prev) => ({
                      ...prev,
                      text: prev.text ? { ...prev.text, fontWeight: Number(e.target.value) } : prev.text,
                    }))
                  }
                  className="w-full rounded bg-zinc-900 border border-zinc-700 px-2 py-1"
                >
                  {[400, 500, 600, 700, 800, 900].map((w) => (
                    <option key={w} value={w}>{w}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-[10px] text-zinc-500">Text Color</label>
                <input
                  type="color"
                  value={selectedLayer.text.color}
                  onChange={(e) =>
                    onUpdateLayer(selectedLayer.id, (prev) => ({
                      ...prev,
                      text: prev.text ? { ...prev.text, color: e.target.value } : prev.text,
                    }))
                  }
                  className="w-full h-7 rounded bg-zinc-900 border border-zinc-700 cursor-pointer"
                />
              </div>
              <div>
                <label className="block text-[10px] text-zinc-500">Align</label>
                <select
                  value={selectedLayer.text.textAlign}
                  onChange={(e) =>
                    onUpdateLayer(selectedLayer.id, (prev) => ({
                      ...prev,
                      text: prev.text
                        ? { ...prev.text, textAlign: e.target.value as 'left' | 'center' | 'right' }
                        : prev.text,
                    }))
                  }
                  className="w-full rounded bg-zinc-900 border border-zinc-700 px-2 py-1"
                >
                  <option value="left">Left</option>
                  <option value="center">Center</option>
                  <option value="right">Right</option>
                </select>
              </div>
              <div>
                <label className="block text-[10px] text-zinc-500">Line Height</label>
                <BufferedNumberInput
                  step={0.05}
                  min={0.9}
                  max={2.4}
                  value={selectedLayer.text.lineHeight}
                  onCommit={(lineHeight) =>
                    onUpdateLayer(selectedLayer.id, (prev) => ({
                      ...prev,
                      text: prev.text ? { ...prev.text, lineHeight } : prev.text,
                    }))
                  }
                  className="w-full rounded bg-zinc-900 border border-zinc-700 px-2 py-1"
                />
              </div>
              <div>
                <label className="block text-[10px] text-zinc-500">Letter Spacing</label>
                <BufferedNumberInput
                  step={0.5}
                  min={-4}
                  max={16}
                  value={selectedLayer.text.letterSpacing}
                  onCommit={(letterSpacing) =>
                    onUpdateLayer(selectedLayer.id, (prev) => ({
                      ...prev,
                      text: prev.text ? { ...prev.text, letterSpacing } : prev.text,
                    }))
                  }
                  className="w-full rounded bg-zinc-900 border border-zinc-700 px-2 py-1"
                />
              </div>
            </div>
          </div>
        ) : null}

        {/* Component-Specific GSAP Data Inspector (StatCounter, Comparison, StepList, QuoteCard, NumberedTitle) */}
        {selectedLayer.sceneData ? (
          <div className="pt-3 border-t border-zinc-800 space-y-2.5">
            <div className="flex items-center justify-between text-[11px] font-semibold text-orange-400">
              <span>Component Data ({selectedLayer.sceneLayoutType || 'scene'})</span>
              <select
                value={typeof selectedLayer.sceneData.variant === 'number' ? selectedLayer.sceneData.variant : 0}
                onChange={(e) =>
                  onUpdateLayer(selectedLayer.id, (prev) => ({
                    ...prev,
                    sceneData: prev.sceneData ? { ...prev.sceneData, variant: Number(e.target.value) } : prev.sceneData,
                  }))
                }
                aria-label="Component variant"
                className="rounded bg-zinc-900 border border-zinc-700 px-1.5 py-0.5 text-[10px] text-zinc-200"
              >
                <option value={0}>Variant v0</option>
                <option value={1}>Variant v1</option>
                <option value={2}>Variant v2</option>
              </select>
            </div>

            {(selectedLayer.sceneLayoutType === 'stat_card' || selectedLayer.sceneLayoutType === 'stat') ? (
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[10px] text-zinc-500">Stat Value</label>
                  <input
                    type="text"
                    value={selectedLayer.sceneData.statValue || ''}
                    onChange={(e) =>
                      onUpdateLayer(selectedLayer.id, (prev) => ({
                        ...prev,
                        sceneData: prev.sceneData ? { ...prev.sceneData, statValue: e.target.value } : prev.sceneData,
                      }))
                    }
                    placeholder="$18,500"
                    className="w-full rounded bg-zinc-900 border border-zinc-700 px-2 py-1"
                  />
                </div>
                <div>
                  <label className="block text-[10px] text-zinc-500">Stat Label</label>
                  <input
                    type="text"
                    value={selectedLayer.sceneData.statLabel || ''}
                    onChange={(e) =>
                      onUpdateLayer(selectedLayer.id, (prev) => ({
                        ...prev,
                        sceneData: prev.sceneData ? { ...prev.sceneData, statLabel: e.target.value } : prev.sceneData,
                      }))
                    }
                    placeholder="Monthly Revenue"
                    className="w-full rounded bg-zinc-900 border border-zinc-700 px-2 py-1"
                  />
                </div>
              </div>
            ) : null}

            {selectedLayer.sceneLayoutType === 'comparison' ? (
              <div className="space-y-2">
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-[10px] text-zinc-500">Left Title</label>
                    <input
                      type="text"
                      value={selectedLayer.sceneData.comparisonItems?.left || ''}
                      onChange={(e) =>
                        onUpdateLayer(selectedLayer.id, (prev) => ({
                          ...prev,
                          sceneData: prev.sceneData
                            ? {
                                ...prev.sceneData,
                                comparisonItems: {
                                  left: e.target.value,
                                  right: prev.sceneData.comparisonItems?.right || 'Option B',
                                  leftPoints: prev.sceneData.comparisonItems?.leftPoints || [],
                                  rightPoints: prev.sceneData.comparisonItems?.rightPoints || [],
                                },
                              }
                            : prev.sceneData,
                        }))
                      }
                      className="w-full rounded bg-zinc-900 border border-zinc-700 px-2 py-1"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] text-zinc-500">Right Title</label>
                    <input
                      type="text"
                      value={selectedLayer.sceneData.comparisonItems?.right || ''}
                      onChange={(e) =>
                        onUpdateLayer(selectedLayer.id, (prev) => ({
                          ...prev,
                          sceneData: prev.sceneData
                            ? {
                                ...prev.sceneData,
                                comparisonItems: {
                                  left: prev.sceneData.comparisonItems?.left || 'Option A',
                                  right: e.target.value,
                                  leftPoints: prev.sceneData.comparisonItems?.leftPoints || [],
                                  rightPoints: prev.sceneData.comparisonItems?.rightPoints || [],
                                },
                              }
                            : prev.sceneData,
                        }))
                      }
                      className="w-full rounded bg-zinc-900 border border-zinc-700 px-2 py-1"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-[10px] text-zinc-500">Left Points (1 per line)</label>
                  <BufferedLinesTextarea
                    rows={2}
                    lines={selectedLayer.sceneData.comparisonItems?.leftPoints || []}
                    onCommit={(leftPoints) =>
                      onUpdateLayer(selectedLayer.id, (prev) => ({
                        ...prev,
                        sceneData: prev.sceneData
                          ? {
                              ...prev.sceneData,
                              comparisonItems: {
                                left: prev.sceneData.comparisonItems?.left || 'Option A',
                                right: prev.sceneData.comparisonItems?.right || 'Option B',
                                leftPoints,
                                rightPoints: prev.sceneData.comparisonItems?.rightPoints || [],
                              },
                            }
                          : prev.sceneData,
                      }))
                    }
                    className="w-full rounded bg-zinc-900 border border-zinc-700 px-2 py-1"
                  />
                </div>
                <div>
                  <label className="block text-[10px] text-zinc-500">Right Points (1 per line)</label>
                  <BufferedLinesTextarea
                    rows={2}
                    lines={selectedLayer.sceneData.comparisonItems?.rightPoints || []}
                    onCommit={(rightPoints) =>
                      onUpdateLayer(selectedLayer.id, (prev) => ({
                        ...prev,
                        sceneData: prev.sceneData
                          ? {
                              ...prev.sceneData,
                              comparisonItems: {
                                left: prev.sceneData.comparisonItems?.left || 'Option A',
                                right: prev.sceneData.comparisonItems?.right || 'Option B',
                                leftPoints: prev.sceneData.comparisonItems?.leftPoints || [],
                                rightPoints,
                              },
                            }
                          : prev.sceneData,
                      }))
                    }
                    className="w-full rounded bg-zinc-900 border border-zinc-700 px-2 py-1"
                  />
                </div>
              </div>
            ) : null}

            {(selectedLayer.sceneLayoutType === 'horizontal_process' ||
              selectedLayer.sceneLayoutType === 'process_steps' ||
              selectedLayer.sceneLayoutType === '5_step_process' ||
              selectedLayer.sceneLayoutType === 'numbered_steps' ||
              selectedLayer.sceneLayoutType === 'checklist') ? (
              <div>
                <label className="block text-[10px] text-zinc-500">Steps (1 per line, max 5)</label>
                <BufferedLinesTextarea
                  rows={3}
                  maxLines={5}
                  lines={selectedLayer.sceneData.listItems || []}
                  onCommit={(listItems) =>
                    onUpdateLayer(selectedLayer.id, (prev) => ({
                      ...prev,
                      sceneData: prev.sceneData
                        ? {
                            ...prev.sceneData,
                            listItems,
                          }
                        : prev.sceneData,
                    }))
                  }
                  className="w-full rounded bg-zinc-900 border border-zinc-700 px-2 py-1"
                />
              </div>
            ) : null}

            {selectedLayer.sceneLayoutType === 'quote' ? (
              <div>
                <label className="block text-[10px] text-zinc-500">Quote Author</label>
                <input
                  type="text"
                  value={selectedLayer.sceneData.quoteAuthor || ''}
                  onChange={(e) =>
                    onUpdateLayer(selectedLayer.id, (prev) => ({
                      ...prev,
                      sceneData: prev.sceneData ? { ...prev.sceneData, quoteAuthor: e.target.value } : prev.sceneData,
                    }))
                  }
                  placeholder="Rahul Sharma"
                  className="w-full rounded bg-zinc-900 border border-zinc-700 px-2 py-1"
                />
              </div>
            ) : null}

            {selectedLayer.sceneLayoutType === 'chapter_title' ? (
              <div>
                <label className="block text-[10px] text-zinc-500">Chapter Number</label>
                <BufferedNumberInput
                  min={1}
                  max={99}
                  value={Number(selectedLayer.sceneData.numberBadge ?? selectedLayer.sceneNumber ?? 1) || 1}
                  onCommit={(numberBadge) =>
                    onUpdateLayer(selectedLayer.id, (prev) => ({
                      ...prev,
                      sceneData: prev.sceneData
                        ? { ...prev.sceneData, numberBadge }
                        : prev.sceneData,
                    }))
                  }
                  className="w-full rounded bg-zinc-900 border border-zinc-700 px-2 py-1"
                />
              </div>
            ) : null}
          </div>
        ) : null}

        {/* Animation & Transition Controls */}
        {selectedLayer.animation ? (
          <div className="pt-3 border-t border-zinc-800 space-y-2">
            <div className="flex items-center gap-1.5 text-[11px] font-semibold text-violet-400">
              <Sparkles className="h-3.5 w-3.5" />
              Motion & Transition
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-[10px] text-zinc-500 mb-0.5">Motion</label>
                <select
                  value={selectedLayer.animation.preset}
                  onChange={(e) =>
                    onUpdateLayer(selectedLayer.id, (prev) => ({
                      ...prev,
                      animation: prev.animation ? { ...prev.animation, preset: e.target.value } : prev.animation,
                    }))
                  }
                  className="w-full rounded bg-zinc-900 border border-zinc-700 px-2 py-1"
                >
                  {ANIMATION_PRESETS.map((p) => (
                    <option key={p} value={p}>{p}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-[10px] text-zinc-500 mb-0.5">Transition</label>
                <select
                  value={selectedLayer.animation.transition}
                  onChange={(e) =>
                    onUpdateLayer(selectedLayer.id, (prev) => ({
                      ...prev,
                      animation: prev.animation ? { ...prev.animation, transition: e.target.value } : prev.animation,
                    }))
                  }
                  className="w-full rounded bg-zinc-900 border border-zinc-700 px-2 py-1"
                >
                  {TRANSITION_OPTIONS.map((t) => (
                    <option key={t} value={t}>{t}</option>
                  ))}
                </select>
              </div>
            </div>
          </div>
        ) : null}

        {/* Audio Inspector */}
        {selectedLayer.audio ? (
          <div className="pt-3 border-t border-zinc-800 space-y-2.5">
            <div className="flex items-center gap-1.5 text-[11px] font-semibold text-teal-400">
              <Volume2 className="h-3.5 w-3.5" />
              Audio Settings
            </div>
            <div>
              <div className="flex justify-between text-[10px] text-zinc-400">
                <span>Volume</span>
                <span>{Math.round(selectedLayer.audio.volume * 100)}%</span>
              </div>
              <input
                type="range"
                min={0}
                max={1}
                step={0.05}
                value={selectedLayer.audio.volume}
                onChange={(e) =>
                  onUpdateLayer(selectedLayer.id, (prev) => ({
                    ...prev,
                    audio: prev.audio ? { ...prev.audio, volume: Number(e.target.value) } : prev.audio,
                  }))
                }
                className="w-full accent-teal-500"
              />
            </div>
            <label className="flex items-center justify-between text-zinc-300">
              <span>Mute Clip</span>
              <input
                type="checkbox"
                checked={selectedLayer.audio.muted}
                onChange={(e) =>
                  onUpdateLayer(selectedLayer.id, (prev) => ({
                    ...prev,
                    audio: prev.audio ? { ...prev.audio, muted: e.target.checked } : prev.audio,
                  }))
                }
                className="accent-rose-500"
              />
            </label>
          </div>
        ) : null}
      </div>
    </div>
  );
};

