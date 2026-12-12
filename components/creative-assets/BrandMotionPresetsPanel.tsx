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
import type { CanvasTexture } from "@/remotion/creative-assets/backgrounds/backgroundColors";
import type { SceneTransitionStyle } from "@/components/creative-assets/videoscenes";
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
