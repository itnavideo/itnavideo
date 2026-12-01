"use client";

import React, { useRef, useState } from "react";
import { Headphones, Play, Zap } from "lucide-react";

export interface SoundEffectsProps {
  enabled: boolean;
  onToggle: (enabled: boolean) => void;
  sampleUrl?: string;
}

const DEFAULT_SFX_SAMPLE_URL =
  "https://remotionlambda-useast1-2zq6twaok1.s3.us-east-1.amazonaws.com/assets/reusable/sfx/whoosh.wav";

/**
 * Shared, studio-agnostic Cinematic Sound Effects (SFX) control card.
 */
export function SoundEffects({
  enabled,
  onToggle,
  sampleUrl = DEFAULT_SFX_SAMPLE_URL,
}: SoundEffectsProps) {
  const [isPlayingSample, setIsPlayingSample] = useState(false);
  const sfxAudioRef = useRef<HTMLAudioElement | null>(null);

  const playSfxSample = () => {
    try {
      if (!sfxAudioRef.current) {
        sfxAudioRef.current = new Audio(sampleUrl);
      }
      setIsPlayingSample(true);
      sfxAudioRef.current.currentTime = 0;
      sfxAudioRef.current.volume = 0.5;
      sfxAudioRef.current
        .play()
        .then(() => {
          setTimeout(() => setIsPlayingSample(false), 900);
        })
        .catch(() => setIsPlayingSample(false));
    } catch {
      setIsPlayingSample(false);
    }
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
                Scene Impacts
              </span>
            </div>
            <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
              Add subtle whooshes, metric hits, and risers synchronized to visual transitions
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
              Automatically adds crisp whooshes on scene changes, metric impact pops on stats, and subtle risers before key moments.{" "}
              <strong className="text-slate-800 font-semibold">
                Kept subtle so they never overpower your voiceover.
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

        {/* Audition & Sound Cue Cards */}
        <div className="rounded-2xl border border-orange-200/80 bg-white p-4 sm:p-5 space-y-4 shadow-2xs">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <span className="flex items-center gap-2 text-xs font-bold text-orange-950">
              <Headphones size={15} className="text-orange-500" />
              <span>Included Synchronized Sound Cues</span>
            </span>

            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                playSfxSample();
              }}
              className="inline-flex items-center justify-center gap-2 text-xs font-black uppercase px-4 py-2 rounded-xl bg-orange-500 hover:bg-orange-600 text-white transition shadow-sm cursor-pointer active:scale-95"
            >
              {isPlayingSample ? (
                <>
                  <div className="flex items-end gap-0.5 h-3">
                    <span className="w-0.5 bg-white rounded-full animate-bounce h-3" />
                    <span className="w-0.5 bg-white rounded-full animate-pulse h-2" />
                  </div>
                  <span>Playing Sample...</span>
                </>
              ) : (
                <>
                  <Play size={12} className="fill-white" />
                  <span>Audition Sample SFX</span>
                </>
              )}
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="bg-orange-50/70 border border-orange-200/80 rounded-xl p-4 text-center space-y-1">
              <p className="text-sm font-black text-orange-950">💨 Whoosh</p>
              <p className="text-[11px] text-orange-800 font-medium">Plays smoothly on scene transitions</p>
            </div>
            <div className="bg-orange-50/70 border border-orange-200/80 rounded-xl p-4 text-center space-y-1">
              <p className="text-sm font-black text-orange-950">💥 Metric Hit</p>
              <p className="text-[11px] text-orange-800 font-medium">Highlights stats, numbers &amp; charts</p>
            </div>
            <div className="bg-orange-50/70 border border-orange-200/80 rounded-xl p-4 text-center space-y-1">
              <p className="text-sm font-black text-orange-950">📈 Riser</p>
              <p className="text-[11px] text-orange-800 font-medium">Builds anticipation before key points</p>
            </div>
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
              {enabled ? "Active: Sound cues sync automatically with your storyboard" : "SFX muted"}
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
