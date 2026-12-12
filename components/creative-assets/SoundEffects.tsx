"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { FolderOpen, Headphones, Play, Star, Volume2, Zap } from "lucide-react";
import {
  CLOUDINARY_SFX_CATALOG,
  FAVORITE_SFX_CATALOG,
  SFX_BY_FOLDER,
  SFX_FOLDER_LABELS,
  type CloudinarySfxAsset,
  type SfxFolder,
} from "@/services/ai/cloudinarySfxCatalog";
import { toAbsoluteCloudAssetUrl } from "@/constants/itnavideoStockAssets";

type SfxFolderTab = "favorites" | SfxFolder;

const SFX_FOLDER_TABS: Array<{ id: SfxFolderTab; label: string }> = [
  { id: "favorites", label: "Favorites" },
  { id: "whooshes", label: SFX_FOLDER_LABELS.whooshes },
  { id: "hits", label: SFX_FOLDER_LABELS.hits },
  { id: "risers", label: SFX_FOLDER_LABELS.risers },
  { id: "clicks", label: SFX_FOLDER_LABELS.clicks },
  { id: "ui-transitions", label: SFX_FOLDER_LABELS["ui-transitions"] },
  { id: "ambience", label: SFX_FOLDER_LABELS.ambience },
];

function formatSfxTitle(name: string): string {
  return name
    .split("-")
    .map((part) => (part ? part[0].toUpperCase() + part.slice(1) : ""))
    .join(" ");
}

export interface SoundEffectsProps {
  enabled: boolean;
  onToggle: (enabled: boolean) => void;
  sampleUrl?: string;
  aspectRatio?: "16:9" | "9:16";
}

/**
 * Shared, studio-agnostic Cinematic Sound Effects (SFX) control card
 * backed by `remotion/creative-assets/audio/s3AudioCatalog.ts`.
 * AI automatically selects and mixes SFX volume & timing during render.
 */
export function SoundEffects({
  enabled,
  onToggle,
  sampleUrl,
  aspectRatio = "9:16",
}: SoundEffectsProps) {
  const [activeFolder, setActiveFolder] = useState<SfxFolderTab>("favorites");
  const sfxCatalog = useMemo(() => CLOUDINARY_SFX_CATALOG, []);
  const visibleSfx = useMemo(
    () => (activeFolder === "favorites" ? FAVORITE_SFX_CATALOG : SFX_BY_FOLDER[activeFolder] || []),
    [activeFolder]
  );
  const [playingId, setPlayingId] = useState<string | null>(null);
  const sfxAudioRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    return () => {
      if (sfxAudioRef.current) {
        sfxAudioRef.current.pause();
        sfxAudioRef.current.currentTime = 0;
      }
    };
  }, []);

  const playSfxTrack = (track?: CloudinarySfxAsset) => {
    const rawUrl = track?.url || sampleUrl || visibleSfx[0]?.url || sfxCatalog[0]?.url;
    const trackId = track?.id || "sample";
    if (!rawUrl) return;

    const primaryUrl = rawUrl.startsWith("http") || rawUrl.startsWith("data:") || rawUrl.startsWith("blob:")
      ? rawUrl
      : toAbsoluteCloudAssetUrl(rawUrl, aspectRatio);

    const startPlayback = (playUrl: string, fallbackUrl?: string) => {
      try {
        if (sfxAudioRef.current) {
          sfxAudioRef.current.pause();
          sfxAudioRef.current.currentTime = 0;
        }
        const audio = new Audio(playUrl);
        audio.volume = 0.5;
        sfxAudioRef.current = audio;
        setPlayingId(trackId);
        audio.onended = () => setPlayingId((cur) => (cur === trackId ? null : cur));
        audio.onerror = () => {
          if (fallbackUrl && fallbackUrl !== playUrl) {
            startPlayback(fallbackUrl);
          } else {
            setPlayingId((cur) => (cur === trackId ? null : cur));
          }
        };
        audio.play().catch(() => {
          if (fallbackUrl && fallbackUrl !== playUrl) {
            startPlayback(fallbackUrl);
          } else {
            setPlayingId(null);
          }
        });
      } catch {
        setPlayingId(null);
      }
    };

    startPlayback(primaryUrl, rawUrl !== primaryUrl ? rawUrl : undefined);
  };

  return (
    <div className="rounded-3xl border border-slate-200 bg-white p-6 sm:p-8 lg:p-10 shadow-sm space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-5 border-b border-slate-100">
        <div className="flex items-start gap-3.5">
          <div className="h-12 w-12 rounded-2xl bg-gradient-to-br from-orange-500 via-amber-500 to-orange-600 text-white flex items-center justify-center shadow-md shadow-orange-500/25 shrink-0 mt-0.5">
            <Zap size={22} />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <h2 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
                Cinematic Sound Effects (SFX)
              </h2>
              <span className="text-[10px] font-extrabold uppercase px-2.5 py-0.5 rounded-full bg-orange-100 text-orange-800 border border-orange-200 font-mono">
                {sfxCatalog.length} AI Sound Cues
              </span>
            </div>
            <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
              AI automatically matches transitions, stats, and reveals with subtle studio SFX
            </p>
          </div>
        </div>
      </div>

      {/* Main Interactive Card */}
      <div
        onClick={() => onToggle(!enabled)}
        className={`rounded-2xl sm:rounded-3xl border-2 transition-all duration-300 p-6 sm:p-8 flex flex-col justify-between gap-6 cursor-pointer select-none ${
          enabled
            ? "border-orange-300 bg-gradient-to-br from-orange-50/80 via-white to-amber-50/40 shadow-sm ring-1 ring-orange-500/20"
            : "border-slate-200 bg-slate-50/50 hover:bg-white hover:border-slate-300"
        }`}
      >
        <div className="flex items-start justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="text-base sm:text-lg font-black text-slate-900">
                {enabled ? "Sound Effects are ON" : "Sound Effects are OFF"}
              </h3>
              <span
                className={`text-[10px] font-mono font-extrabold uppercase px-2.5 py-0.5 rounded-full border ${
                  enabled
                    ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                    : "bg-slate-100 text-slate-500 border-slate-200"
                }`}
              >
                {enabled ? "Synced to Scene Cuts" : "Muted"}
              </span>
            </div>
            <p className="text-xs sm:text-sm text-slate-600 leading-relaxed max-w-2xl">
              Automatically adds crisp whooshes on scene changes, metric impact pops on stats, and subtle chimes on key moments.{" "}
              <strong className="text-slate-800 font-semibold">
                AI manages timing and volume so they never overpower your voiceover.
              </strong>
            </p>
          </div>

          <button
            type="button"
            role="switch"
            aria-checked={enabled}
            onClick={(e) => {
              e.stopPropagation();
              onToggle(!enabled);
            }}
            className={`relative inline-flex items-center w-[48px] h-7 rounded-full transition-all duration-200 ease-out cursor-pointer shrink-0 ${
              enabled
                ? "bg-gradient-to-r from-orange-500 to-amber-500 shadow-sm shadow-orange-500/25 ring-2 ring-orange-500/20"
                : "bg-slate-200 border border-slate-300/80 shadow-inner"
            }`}
          >
            <span
              className={`inline-block w-5 h-5 rounded-full bg-white shadow-md transition-transform duration-200 ${
                enabled ? "translate-x-[23px]" : "translate-x-1"
              }`}
            />
          </button>
        </div>

        {/* Wired Catalog Sound Cues */}
        <div className="rounded-2xl border border-orange-200/80 bg-white p-4 sm:p-5 space-y-4 shadow-2xs">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <span className="flex items-center gap-2 text-xs font-bold text-orange-950">
              <Headphones size={15} className="text-orange-500" />
              <span>
                {activeFolder === "favorites"
                  ? `Core Favorites (${visibleSfx.length} cues · 2–3 variations each)`
                  : `${SFX_FOLDER_LABELS[activeFolder]} Folder (${visibleSfx.length} cues)`}
              </span>
            </span>

            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                playSfxTrack(visibleSfx[0] || sfxCatalog[0]);
              }}
              className="inline-flex items-center justify-center gap-2 text-xs font-black uppercase px-4 py-2 rounded-xl bg-orange-500 hover:bg-orange-600 text-white transition shadow-sm cursor-pointer active:scale-95"
            >
              {playingId ? (
                <>
                  <Volume2 size={13} className="animate-pulse" />
                  <span>Playing Cue...</span>
                </>
              ) : (
                <>
                  <Play size={12} className="fill-white" />
                  <span>Audition Sample SFX</span>
                </>
              )}
            </button>
          </div>

          {/* Folder Tabs: Favorites + 6 Organized SFX Folders */}
          <div className="flex flex-wrap items-center gap-1.5">
            {SFX_FOLDER_TABS.map((tab) => {
              const isSelected = activeFolder === tab.id;
              const count =
                tab.id === "favorites"
                  ? FAVORITE_SFX_CATALOG.length
                  : (SFX_BY_FOLDER[tab.id] || []).length;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setActiveFolder(tab.id);
                  }}
                  className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[11px] font-bold border transition cursor-pointer ${
                    isSelected
                      ? "border-orange-500 bg-orange-500 text-white shadow-2xs"
                      : "border-slate-200 bg-slate-50 text-slate-600 hover:border-orange-300 hover:text-orange-700"
                  }`}
                >
                  {tab.id === "favorites" ? (
                    <Star size={11} className={isSelected ? "fill-white" : "text-amber-500"} />
                  ) : (
                    <FolderOpen size={11} />
                  )}
                  <span>{tab.label}</span>
                  <span
                    className={`text-[10px] font-mono ${
                      isSelected ? "text-orange-100" : "text-slate-400"
                    }`}
                  >
                    {count}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2">
            {visibleSfx.map((sfx) => {
              const isPlaying = playingId === sfx.id;
              return (
                <button
                  key={sfx.id}
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    playSfxTrack(sfx);
                  }}
                  className={`flex items-center justify-between gap-2 rounded-xl border px-3 py-2 text-left transition cursor-pointer ${
                    isPlaying
                      ? "border-orange-500 bg-orange-50 text-orange-950 shadow-2xs"
                      : "border-orange-200/70 bg-orange-50/40 hover:bg-orange-50 text-slate-800"
                  }`}
                >
                  <div className="min-w-0">
                    <div className="text-[11px] font-bold truncate">{formatSfxTitle(sfx.name)}</div>
                    <div className="text-[9px] font-mono text-slate-400 truncate">
                      {sfx.variationGroup} · {sfx.durationSec}s
                    </div>
                  </div>
                  <Play size={10} className={`shrink-0 ${isPlaying ? "text-orange-600 fill-orange-600" : "text-orange-400"}`} />
                </button>
              );
            })}
          </div>
        </div>

        {/* Footer */}
        <div className="pt-3 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-slate-500">
          <span className="flex items-center gap-2">
            <span
              className={`w-2 h-2 rounded-full ${
                enabled ? "bg-emerald-500 animate-pulse" : "bg-slate-300"
              }`}
            />
            <span className={enabled ? "text-slate-800 font-bold" : "text-slate-400"}>
              {enabled ? "Active: AI syncs sound cues automatically with your storyboard" : "SFX muted"}
            </span>
          </span>
          <span className="text-[11px] text-slate-400 font-mono">
            Independent of Background Music (works even when BGM is off)
          </span>
        </div>
      </div>
    </div>
  );
}
