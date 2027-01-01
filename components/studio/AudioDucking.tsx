"use client";

import React, { useEffect, useRef, useState } from "react";
import { AlertCircle, Mic, Pause, Play, Sliders } from "lucide-react";
import { AWS_BGM_TRACKS, getBgmTrackAudioUrl } from "@/components/studio/BackgroundMusic";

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
  compact?: boolean;
  hideLibrary?: boolean;
  voiceoverUrl?: string;
  bgmVolume?: number;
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
  compact = false,
  hideLibrary = false,
  voiceoverUrl,
  bgmVolume,
}: AudioDuckingProps) {
  const [isPlayingExample, setIsPlayingExample] = useState(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const voiceAudioRef = useRef<HTMLAudioElement | null>(null);
  const timersRef = useRef<number[]>([]);

  const stopDuckingExample = () => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
    }
    if (voiceAudioRef.current) {
      voiceAudioRef.current.pause();
      voiceAudioRef.current.currentTime = 0;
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
    if (!isBgmActive) return;
    if (hideLibrary && !customBgmUrl) return;
    try {
      const track = AWS_BGM_TRACKS.find((t) => t.id === selectedBgmTrack) || AWS_BGM_TRACKS[0];
      const src =
        hideLibrary || bgmSourceMode === "custom"
          ? customBgmUrl || ""
          : getBgmTrackAudioUrl(track);
      if (!src) return;

      if (!audioRef.current || audioRef.current.src !== src) {
        audioRef.current?.pause();
        audioRef.current = new Audio(src);
      }
      const audio = audioRef.current;
      audio.currentTime = 0;

      const baseVol =
        typeof bgmVolume === "number" && Number.isFinite(bgmVolume)
          ? Math.max(0.05, Math.min(1, bgmVolume))
          : 0.4;

      const dipFactor = !autoDucking
        ? 1
        : duckingStrength === "gentle"
          ? 0.4
          : duckingStrength === "podcast"
            ? 0.1
            : 0.2;
      const dipVolume = Math.max(0.01, baseVol * dipFactor);

      audio.volume = voiceoverUrl ? dipVolume : baseVol;
      setIsPlayingExample(true);

      if (voiceoverUrl) {
        if (!voiceAudioRef.current || voiceAudioRef.current.src !== voiceoverUrl) {
          voiceAudioRef.current?.pause();
          voiceAudioRef.current = new Audio(voiceoverUrl);
        }
        voiceAudioRef.current.currentTime = 0;
        voiceAudioRef.current.volume = 1;
        voiceAudioRef.current.play().catch(() => {});
      }

      audio
        .play()
        .then(() => {
          if (!voiceoverUrl) {
            timersRef.current.push(
              window.setTimeout(() => {
                if (audioRef.current) audioRef.current.volume = dipVolume;
              }, 1200)
            );
            timersRef.current.push(
              window.setTimeout(() => {
                if (audioRef.current) audioRef.current.volume = baseVol;
              }, 3000)
            );
          }
          timersRef.current.push(
            window.setTimeout(() => {
              stopDuckingExample();
            }, 4500)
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
    <div className={compact ? "space-y-0" : "rounded-3xl border border-slate-200 bg-white p-6 sm:p-8 lg:p-10 shadow-sm space-y-6"}>
      {/* Header */}
      {!compact && (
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
      )}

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
        className={`rounded-2xl border transition-all duration-200 ${compact ? "p-4 sm:p-5 gap-4 bg-white" : "sm:rounded-3xl border-2 p-6 sm:p-8 gap-6"} flex flex-col justify-between ${
          autoDucking
            ? "border-orange-300 bg-gradient-to-br from-orange-50/70 via-white to-amber-50/30 shadow-sm ring-1 ring-orange-500/15"
            : "border-slate-200 bg-slate-50/50 hover:bg-white hover:border-slate-300"
        }`}
      >
        <div className="flex items-start justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="text-sm sm:text-base font-black text-slate-900">
                {compact ? "Lower music while I speak" : autoDucking ? "Auto-Ducking is ON" : "Auto-Ducking is OFF"}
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
            <span className="text-xs font-extrabold text-slate-700">{compact ? "How much to lower" : "Ducking Strength"}</span>
            {compact ? (
              <button
                type="button"
                onClick={playDuckingExample}
                className="inline-flex items-center gap-1.5 text-[11px] font-bold px-3 py-1 rounded-lg bg-orange-600 hover:bg-orange-700 text-white transition cursor-pointer"
              >
                {isPlayingExample ? <Pause size={11} /> : <Play size={11} />}
                <span>{isPlayingExample ? "Stop" : "Hear Example"}</span>
              </button>
            ) : (
              <span className="text-[11px] text-slate-500">
                Choose how much the music dips while you speak
              </span>
            )}
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            {[
              { id: "gentle" as const, label: compact ? "Little" : "Gentle", db: "-8 dB", desc: "Keeps music lively underneath" },
              { id: "balanced" as const, label: compact ? "Medium" : "Balanced", db: "-14 dB", desc: "Clear voice + warm music", recommended: true },
              { id: "podcast" as const, label: compact ? "A lot" : "Podcast Clear", db: "-20 dB", desc: "Maximum vocal focus" },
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
                      {compact ? preset.label : `${preset.label} (${preset.db})`}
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
        {!compact && (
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

        )}
        {/* 3 Clear Benefits */}
        {!compact && (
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
        )}
      </div>
    </div>
  );
}
