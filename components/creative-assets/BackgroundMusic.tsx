"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  Check,
  CheckCircle2,
  Music,
  Play,
  Sliders,
  Upload,
  UploadCloud,
  VolumeX,
} from "lucide-react";
export interface LibraryBgmTrack {
  id: string;
  label: string;
  category: string;
  path: string;
  desc: string;
}

// Master AWS S3 Media Library Background Music Tracks
export const AWS_BGM_TRACKS: LibraryBgmTrack[] = [
  { id: 'parasail', label: 'Calm Lofi (Recommended)', category: 'Lo-Fi', path: 'assets/reusable/music/parasail-silent-partner.mp3', desc: 'Warm, relaxing lo-fi guitar' },
  { id: '19th-floor', label: 'Deep Focus & Ambient', category: 'Piano', path: 'assets/reusable/music/19th-floor-bobby-richards.mp3', desc: 'Inspiring subtle piano tone' },
  { id: 'dutty-vibe', label: 'Optimistic Beat', category: 'Upbeat', path: 'assets/reusable/music/dutty-vibe-tracks.mp3', desc: 'Gentle, positive guitar rhythm' },
  { id: 'book-rental', label: 'Energetic Storyteller', category: 'Narrative', path: 'assets/reusable/music/book-the-rental-wit-it-rage.mp3', desc: 'Dynamic narrative flow' },
  { id: 'crimson-fly', label: 'Cinematic Drama', category: 'Cinematic', path: 'assets/reusable/music/crimson-fly-huma-huma.mp3', desc: 'Emotional documentary drive' },
  { id: 'crock-pot', label: 'Funky Chill Groove', category: 'Chill', path: 'assets/reusable/music/crock-pot-diamond-ortiz.mp3', desc: 'Playful lofi pulse' },
  { id: 'illusions', label: 'Modern Swagger Beat', category: 'Beats', path: 'assets/reusable/music/illusions-anno-domini-beats.mp3', desc: 'Modern high-production beat' },
  { id: 'not-for-nothing', label: 'Lounge Instrumental', category: 'Lounge', path: 'assets/reusable/music/not-for-nothing-otis-mcdonald.mp3', desc: 'Smooth brass & relaxed tempo' },
  { id: 'something-going', label: 'Philosophical Mystery', category: 'Deep', path: 'assets/reusable/music/something-is-going-on-godmode.mp3', desc: 'Pensive intrigue & discovery' },
  { id: 'bar-scene', label: 'Warm Guitar', category: 'Guitar', path: 'assets/reusable/music/that-one-bar-scene-rkvc.mp3', desc: 'Gentle, relaxing guitar storytelling' },
  { id: 'true-messiah', label: 'Victorious Inspiration', category: 'Epic', path: 'assets/reusable/music/true-messiah-dj-freedem.mp3', desc: 'Triumphant motivational melody' },
  { id: 'vishnu', label: 'Zen Reflection', category: 'Zen', path: 'assets/reusable/music/vishnu-patrick-patrikios.mp3', desc: 'Serene ambient meditation' },
  { id: 'what-it-is', label: 'Smooth Motown', category: 'Motown', path: 'assets/reusable/music/what-it-is-silent-partner.mp3', desc: 'Catchy positive baseline' },
  { id: 'none', label: 'No Background Music', category: 'Mute', path: 'none', desc: 'Pure spoken narration voiceover only' },
];

export const ITNAVIDEO_LIBRARY_BGM = AWS_BGM_TRACKS;

// Cloud AWS S3 Media Library Resolver for BGM audio playback (safely accepts string path OR track object)
export const getBgmTrackAudioUrl = (input?: string | LibraryBgmTrack | { path?: string } | null): string => {
  if (!input) return '';
  const resolvedPath = typeof input === 'object' && input !== null ? (input as any).path : input;
  if (!resolvedPath || typeof resolvedPath !== 'string' || resolvedPath === 'none') return '';
  if (resolvedPath.startsWith('http://') || resolvedPath.startsWith('https://') || resolvedPath.startsWith('blob:') || resolvedPath.startsWith('data:')) return resolvedPath;
  const cleanPath = resolvedPath.replace(/^\/+/, '');
  return `https://remotionlambda-useast1-2zq6twaok1.s3.us-east-1.amazonaws.com/${cleanPath}`;
};

export interface BackgroundMusicProps {
  enabled: boolean;
  onEnabledChange: (enabled: boolean) => void;
  sourceMode: "library" | "custom";
  onSourceModeChange: (mode: "library" | "custom") => void;
  selectedTrackId: string;
  onSelectTrack: (trackId: string, audioUrl: string) => void;
  volume: number; // 0 - 100
  onVolumeChange: (volume: number) => void;
  customUrl: string;
  customName: string;
  onCustomUpload: (file: File) => void;
  onClearCustom: () => void;
}

/**
 * Shared, studio-agnostic Background Music & Soundtrack Picker (Library, Custom Upload, or No Music).
 */
export function BackgroundMusic({
  enabled,
  onEnabledChange,
  sourceMode,
  onSourceModeChange,
  selectedTrackId,
  onSelectTrack,
  volume,
  onVolumeChange,
  customUrl,
  customName,
  onCustomUpload,
  onClearCustom,
}: BackgroundMusicProps) {
  const [playingPreview, setPlayingPreview] = useState<string | null>(null);
  const [moodFilter, setMoodFilter] = useState<string>("all");
  const [isDragging, setIsDragging] = useState(false);

  const bgmInputRef = useRef<HTMLInputElement>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.volume = Math.max(0.05, Math.min(1, volume / 100));
    }
  }, [volume]);

  const filteredTracks = useMemo(() => {
    const q = moodFilter.toLowerCase();
    return AWS_BGM_TRACKS.filter(
      (t) => q === "all" || t.category.toLowerCase() === q || t.id === "none"
    );
  }, [moodFilter]);

  const activeLibraryTrack =
    AWS_BGM_TRACKS.find((t) => t.id === selectedTrackId) || AWS_BGM_TRACKS[0];
  const isLibraryTrackPlaying = playingPreview === activeLibraryTrack.id;

  const stopPreview = () => {
    if (audioRef.current) {
      audioRef.current.pause();
    }
    setPlayingPreview(null);
  };

  const togglePlayTrack = (track: LibraryBgmTrack) => {
    if (track.id === "none") {
      stopPreview();
      return;
    }
    const audioUrl = getBgmTrackAudioUrl(track);
    if (playingPreview === track.id) {
      stopPreview();
    } else if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.src = audioUrl;
      audioRef.current.volume = Math.max(0.05, volume / 100);
      audioRef.current
        .play()
        .then(() => setPlayingPreview(track.id))
        .catch(() => setPlayingPreview(null));
    }
  };

  const togglePlayCustom = () => {
    if (!customUrl) return;
    if (playingPreview === "custom") {
      stopPreview();
    } else if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.src = customUrl;
      audioRef.current.volume = Math.max(0.05, volume / 100);
      audioRef.current
        .play()
        .then(() => setPlayingPreview("custom"))
        .catch(() => setPlayingPreview(null));
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) onCustomUpload(file);
  };

  const handleDrop = (e: React.DragEvent<HTMLElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file && file.type.startsWith("audio/")) onCustomUpload(file);
  };

  return (
    <div className="rounded-3xl border border-slate-200 bg-white p-6 sm:p-8 lg:p-10 shadow-sm space-y-8 sm:space-y-10">
      <audio
        ref={audioRef}
        preload="auto"
        onEnded={() => setPlayingPreview(null)}
        className="hidden"
      />

      {/* Centered Header */}
      <div className="text-center max-w-xl mx-auto space-y-2.5 pb-1 pt-1">
        <div className="inline-flex items-center justify-center h-14 w-14 rounded-2xl bg-gradient-to-br from-orange-500 via-amber-500 to-orange-600 text-white shadow-md shadow-orange-500/25 mb-1">
          <Music size={26} />
        </div>
        <h2 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
          Audio &amp; Soundtrack
        </h2>
        <p className="text-xs sm:text-sm text-slate-500 leading-relaxed">
          Choose from our music library, upload your own audio, or render with no background music.
        </p>
      </div>

      <div className="space-y-6 sm:space-y-8">
        <input
          ref={bgmInputRef}
          type="file"
          accept="audio/*"
          onChange={handleFileChange}
          className="hidden"
        />

        {/* 3-Option Source Selector */}
        <div className="space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 max-w-4xl mx-auto px-1">
            <span className="text-xs font-black uppercase tracking-wider text-slate-800 font-mono flex items-center gap-2">
              <span>Select Music Source</span>
            </span>
            <span className="text-[11px] font-bold text-orange-600 bg-orange-50 border border-orange-200 px-2.5 py-0.5 rounded-full self-start sm:self-auto">
              {!enabled
                ? "Active: No Background Music"
                : sourceMode === "custom" && customUrl
                  ? "Active: Your Uploaded Music"
                  : `Active: Library (${activeLibraryTrack.label})`}
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 max-w-4xl mx-auto p-1.5 bg-slate-100 rounded-2xl border border-slate-200">
            <button
              type="button"
              onClick={() => {
                onEnabledChange(true);
                onSourceModeChange("library");
                if (playingPreview === "custom") stopPreview();
              }}
              className={`flex items-center justify-between p-3.5 sm:px-4 rounded-xl text-left transition cursor-pointer ${
                enabled && sourceMode === "library"
                  ? "bg-white text-slate-900 shadow-sm border border-slate-200 ring-2 ring-orange-500/50"
                  : "text-slate-600 hover:text-slate-900 hover:bg-white/60"
              }`}
            >
              <div className="flex items-center gap-3 min-w-0">
                <div
                  className={`h-10 w-10 rounded-xl flex items-center justify-center shrink-0 ${
                    enabled && sourceMode === "library"
                      ? "bg-orange-500 text-white shadow-xs"
                      : "bg-slate-200 text-slate-500"
                  }`}
                >
                  <Music size={18} />
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-black truncate">Choose from Library</p>
                  <p className="text-[11px] text-slate-400 truncate">13 royalty-free tracks</p>
                </div>
              </div>
              <div className="shrink-0 pl-2">
                {enabled && sourceMode === "library" ? (
                  <span className="h-5 w-5 rounded-full bg-orange-500 text-white flex items-center justify-center shadow-2xs">
                    <Check size={12} strokeWidth={3} />
                  </span>
                ) : (
                  <span className="block w-4 h-4 rounded-full border-2 border-slate-300" />
                )}
              </div>
            </button>

            <button
              type="button"
              onClick={() => {
                onEnabledChange(true);
                onSourceModeChange("custom");
                if (playingPreview && playingPreview !== "custom") stopPreview();
              }}
              className={`flex items-center justify-between p-3.5 sm:px-4 rounded-xl text-left transition cursor-pointer ${
                enabled && sourceMode === "custom"
                  ? "bg-white text-slate-900 shadow-sm border border-slate-200 ring-2 ring-orange-500/50"
                  : "text-slate-600 hover:text-slate-900 hover:bg-white/60"
              }`}
            >
              <div className="flex items-center gap-3 min-w-0">
                <div
                  className={`h-10 w-10 rounded-xl flex items-center justify-center shrink-0 ${
                    enabled && sourceMode === "custom"
                      ? "bg-orange-500 text-white shadow-xs"
                      : "bg-slate-200 text-slate-500"
                  }`}
                >
                  <UploadCloud size={18} />
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-black truncate">Upload My Own Music</p>
                  <p className="text-[11px] text-slate-400 truncate">
                    {customName ? `Uploaded: ${customName}` : "MP3, WAV, M4A"}
                  </p>
                </div>
              </div>
              <div className="shrink-0 pl-2">
                {enabled && sourceMode === "custom" ? (
                  <span className="h-5 w-5 rounded-full bg-orange-500 text-white flex items-center justify-center shadow-2xs">
                    <Check size={12} strokeWidth={3} />
                  </span>
                ) : (
                  <span className="block w-4 h-4 rounded-full border-2 border-slate-300" />
                )}
              </div>
            </button>

            <button
              type="button"
              onClick={() => {
                onEnabledChange(false);
                stopPreview();
              }}
              className={`flex items-center justify-between p-3.5 sm:px-4 rounded-xl text-left transition cursor-pointer ${
                !enabled
                  ? "bg-white text-slate-900 shadow-sm border border-slate-200 ring-2 ring-orange-500/50"
                  : "text-slate-600 hover:text-slate-900 hover:bg-white/60"
              }`}
            >
              <div className="flex items-center gap-3 min-w-0">
                <div
                  className={`h-10 w-10 rounded-xl flex items-center justify-center shrink-0 ${
                    !enabled ? "bg-orange-500 text-white shadow-xs" : "bg-slate-200 text-slate-500"
                  }`}
                >
                  <VolumeX size={18} />
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-black truncate">No Background Music</p>
                  <p className="text-[11px] text-slate-400 truncate">Voiceover only</p>
                </div>
              </div>
              <div className="shrink-0 pl-2">
                {!enabled ? (
                  <span className="h-5 w-5 rounded-full bg-orange-500 text-white flex items-center justify-center shadow-2xs">
                    <Check size={12} strokeWidth={3} />
                  </span>
                ) : (
                  <span className="block w-4 h-4 rounded-full border-2 border-slate-300" />
                )}
              </div>
            </button>
          </div>
        </div>

        {!enabled ? (
          <div className="py-10 px-6 rounded-2xl border border-dashed border-slate-200 bg-slate-50/60 text-center space-y-2 max-w-4xl mx-auto">
            <VolumeX size={24} className="mx-auto text-slate-400" />
            <p className="text-sm font-black text-slate-700">No background music selected</p>
            <p className="text-xs text-slate-500">
              Your video will be created with your voiceover narration only.
            </p>
          </div>
        ) : sourceMode === "library" ? (
          <div className="space-y-6 sm:space-y-8 animate-in fade-in duration-150">
            {/* Active Library Track Hero */}
            <div className="rounded-2xl sm:rounded-3xl border-2 border-orange-500/80 bg-gradient-to-r from-orange-50/90 via-amber-50/40 to-white p-5 sm:p-7 shadow-sm space-y-5 sm:space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-center gap-3.5 min-w-0">
                  <div className="h-11 w-11 sm:h-14 sm:w-14 rounded-2xl bg-gradient-to-br from-orange-500 via-amber-500 to-orange-600 text-white flex items-center justify-center shadow-md shadow-orange-500/25 shrink-0">
                    <Music size={22} className={isLibraryTrackPlaying ? "animate-bounce" : ""} />
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 mb-0.5">
                      <span className="text-[11px] font-black uppercase tracking-wider text-orange-600 font-mono">
                        Current Soundtrack
                      </span>
                      <span className="text-[9px] font-extrabold uppercase px-1.5 py-0.5 rounded bg-orange-100 text-orange-800 border border-orange-200">
                        {activeLibraryTrack.category}
                      </span>
                    </div>
                    <h3 className="text-base sm:text-lg font-black text-slate-900 truncate">
                      {activeLibraryTrack.label}
                    </h3>
                    <p className="text-xs text-slate-500 truncate mt-0.5">{activeLibraryTrack.desc}</p>
                  </div>
                </div>

                {activeLibraryTrack.id !== "none" && (
                  <button
                    type="button"
                    onClick={() => togglePlayTrack(activeLibraryTrack as LibraryBgmTrack)}
                    className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-white border border-slate-300 hover:border-orange-400 text-slate-800 text-xs font-bold transition shadow-xs hover:bg-orange-50 cursor-pointer self-start sm:self-auto shrink-0"
                  >
                    {isLibraryTrackPlaying ? (
                      <>
                        <div className="flex items-end gap-0.5 h-3.5">
                          <span className="w-0.5 bg-orange-500 rounded-full animate-pulse h-2.5" />
                          <span className="w-0.5 bg-orange-500 rounded-full animate-bounce h-3.5" />
                          <span className="w-0.5 bg-orange-500 rounded-full animate-pulse h-2" />
                        </div>
                        <span>Playing Preview...</span>
                      </>
                    ) : (
                      <>
                        <Play size={13} className="text-orange-500 fill-orange-500" />
                        <span>Listen Preview</span>
                      </>
                    )}
                  </button>
                )}
              </div>

              {/* Volume Slider */}
              <div className="pt-4 border-t border-orange-200/60 space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs font-bold text-slate-700">
                  <span className="flex items-center gap-2">
                    <Sliders size={14} className="text-orange-500" />
                    <span>Soundtrack Volume Level</span>
                    <span className="text-[11px] font-mono font-black text-orange-600 bg-white px-2 py-0.5 rounded-md border border-orange-200">
                      {volume}%
                    </span>
                  </span>

                  <div className="flex flex-wrap items-center gap-1.5">
                    {[
                      { label: "12% (Ideal)", val: 12 },
                      { label: "20%", val: 20 },
                      { label: "35%", val: 35 },
                    ].map((p) => (
                      <button
                        key={p.val}
                        type="button"
                        onClick={() => onVolumeChange(p.val)}
                        className={`text-[10px] font-bold px-2 py-0.5 rounded-md border transition cursor-pointer ${
                          volume === p.val
                            ? "bg-orange-500 text-white border-orange-500 shadow-2xs"
                            : "bg-white border-slate-200 text-slate-600 hover:bg-slate-50"
                        }`}
                      >
                        {p.label}
                      </button>
                    ))}
                  </div>
                </div>

                <input
                  type="range"
                  min="0"
                  max="100"
                  step="1"
                  value={volume}
                  onChange={(e) => onVolumeChange(Number(e.target.value))}
                  className="w-full h-2.5 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-orange-500"
                />
                <p className="text-[11px] text-slate-500 flex items-center gap-1.5 pt-0.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 shrink-0" />
                  <span>Automatically lowers volume during speech so narration stays crystal clear.</span>
                </p>
              </div>
            </div>

            {/* Browse Library Grid */}
            <div className="rounded-2xl sm:rounded-3xl border border-slate-200 bg-white p-5 sm:p-7 shadow-2xs space-y-4 sm:space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h3 className="text-xs font-black text-slate-900 uppercase tracking-wider font-mono">
                    Browse Soundtracks ({filteredTracks.length} Available)
                  </h3>
                  <p className="text-[11px] text-slate-400 mt-0.5">
                    Tap any track below to preview or switch background music
                  </p>
                </div>

                <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none">
                  {[
                    { id: "all", label: "All" },
                    { id: "lofi", label: "☕ Lo-Fi" },
                    { id: "cinematic", label: "🎬 Cinematic" },
                    { id: "upbeat", label: "🔥 Upbeat" },
                    { id: "tech", label: "⚡ Beats" },
                    { id: "acoustic", label: "🎸 Guitar" },
                  ].map((mood) => (
                    <button
                      key={mood.id}
                      type="button"
                      onClick={() => setMoodFilter(mood.id)}
                      className={`text-[11px] font-bold px-3 py-1.5 rounded-xl border transition cursor-pointer shrink-0 ${
                        moodFilter === mood.id
                          ? "bg-orange-500 text-white border-orange-500 shadow-xs"
                          : "bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100"
                      }`}
                    >
                      {mood.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="max-h-[310px] sm:max-h-[380px] overflow-y-auto space-y-2.5 sm:space-y-0 sm:grid sm:grid-cols-2 sm:gap-3 pr-1 scrollbar-thin">
                {filteredTracks.map((track) => {
                  const isSelected = selectedTrackId === track.id;
                  const isPlaying = playingPreview === track.id;
                  return (
                    <div
                      key={track.id}
                      onClick={() => {
                        onSourceModeChange("library");
                        onSelectTrack(track.id, getBgmTrackAudioUrl(track));
                      }}
                      className={`p-3.5 sm:p-4 rounded-xl sm:rounded-2xl border text-left transition cursor-pointer flex items-center justify-between gap-3 ${
                        isSelected
                          ? "border-orange-500 bg-orange-50/70 text-slate-900 shadow-xs ring-1 ring-orange-500"
                          : "border-slate-200 bg-slate-50/50 hover:bg-white hover:border-slate-300 text-slate-700"
                      }`}
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          <span
                            className={`text-xs truncate ${
                              isSelected ? "text-orange-950 font-black" : "text-slate-800 font-bold"
                            }`}
                          >
                            {track.label}
                          </span>
                          <span className="text-[9px] font-extrabold uppercase px-1.5 py-0.5 rounded bg-slate-200/80 text-slate-600 shrink-0">
                            {track.category}
                          </span>
                        </div>
                        <span className="text-[11px] text-slate-500 truncate block mt-0.5">
                          {track.desc}
                        </span>
                      </div>

                      <div className="flex items-center gap-2.5 shrink-0">
                        {track.id !== "none" && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              togglePlayTrack(track);
                            }}
                            title="Listen to Preview"
                            className="h-8 w-8 rounded-xl bg-white border border-slate-200 hover:bg-slate-100 text-slate-700 transition flex items-center justify-center cursor-pointer shadow-xs"
                          >
                            {isPlaying ? (
                              <div className="flex items-end gap-0.5 h-3.5">
                                <span className="w-0.5 bg-orange-500 rounded-full animate-pulse h-2.5" />
                                <span className="w-0.5 bg-orange-500 rounded-full animate-bounce h-3.5" />
                                <span className="w-0.5 bg-orange-500 rounded-full animate-pulse h-2" />
                              </div>
                            ) : (
                              <Play size={12} className="ml-0.5 text-slate-600" />
                            )}
                          </button>
                        )}
                        {isSelected ? (
                          <CheckCircle2 size={17} className="text-orange-500 shrink-0" />
                        ) : (
                          <span className="w-4 h-4 rounded-full border border-slate-300 shrink-0" />
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        ) : (
          <div className="space-y-6 sm:space-y-8 animate-in fade-in duration-150">
            {customUrl ? (
              <div className="rounded-2xl sm:rounded-3xl border-2 border-orange-500/80 bg-gradient-to-r from-orange-50/90 via-amber-50/40 to-white p-5 sm:p-7 shadow-sm space-y-5 sm:space-y-6">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="flex items-center gap-3.5 min-w-0">
                    <div className="h-11 w-11 sm:h-14 sm:w-14 rounded-2xl bg-gradient-to-br from-orange-500 via-amber-500 to-orange-600 text-white flex items-center justify-center shadow-md shadow-orange-500/25 shrink-0">
                      <UploadCloud
                        size={24}
                        className={playingPreview === "custom" ? "animate-bounce" : ""}
                      />
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 mb-0.5">
                        <span className="text-[11px] font-black uppercase tracking-wider text-orange-600 font-mono">
                          Your Uploaded Music
                        </span>
                        <span className="text-[9px] font-extrabold uppercase px-1.5 py-0.5 rounded bg-orange-100 text-orange-800 border border-orange-200">
                          Active Soundtrack
                        </span>
                      </div>
                      <h3 className="text-base sm:text-lg font-black text-slate-900 truncate">
                        {customName || "Custom Audio File"}
                      </h3>
                      <p className="text-xs text-slate-500 truncate mt-0.5">
                        Using this file exclusively. Built-in library tracks are bypassed.
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0 self-start sm:self-auto">
                    <button
                      type="button"
                      onClick={togglePlayCustom}
                      className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-white border border-slate-300 hover:border-orange-400 text-slate-800 text-xs font-bold transition shadow-xs hover:bg-orange-50 cursor-pointer"
                    >
                      {playingPreview === "custom" ? (
                        <span>Playing Preview...</span>
                      ) : (
                        <>
                          <Play size={13} className="text-orange-500 fill-orange-500" />
                          <span>Listen Preview</span>
                        </>
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => bgmInputRef.current?.click()}
                      className="px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-bold transition cursor-pointer shadow-xs"
                    >
                      Replace
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        stopPreview();
                        onClearCustom();
                        onSourceModeChange("library");
                      }}
                      className="px-3.5 py-2.5 rounded-xl border border-red-200 bg-red-50 text-red-600 text-xs font-bold hover:bg-red-100 transition cursor-pointer"
                    >
                      Remove
                    </button>
                  </div>
                </div>

                <div className="pt-4 border-t border-orange-200/60 space-y-3">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs font-bold text-slate-700">
                    <span className="flex items-center gap-2">
                      <Sliders size={14} className="text-orange-500" />
                      <span>Custom Soundtrack Volume Level</span>
                      <span className="text-[11px] font-mono font-black text-orange-600 bg-white px-2 py-0.5 rounded-md border border-orange-200">
                        {volume}%
                      </span>
                    </span>
                    <div className="flex flex-wrap items-center gap-1.5">
                      {[
                        { label: "12% (Ideal)", val: 12 },
                        { label: "20%", val: 20 },
                        { label: "35%", val: 35 },
                      ].map((p) => (
                        <button
                          key={p.val}
                          type="button"
                          onClick={() => onVolumeChange(p.val)}
                          className={`text-[10px] font-bold px-2 py-0.5 rounded-md border transition cursor-pointer ${
                            volume === p.val
                              ? "bg-orange-500 text-white border-orange-500 shadow-2xs"
                              : "bg-white border-slate-200 text-slate-600 hover:bg-slate-50"
                          }`}
                        >
                          {p.label}
                        </button>
                      ))}
                    </div>
                  </div>
                  <input
                    type="range"
                    min="0"
                    max="100"
                    step="1"
                    value={volume}
                    onChange={(e) => onVolumeChange(Number(e.target.value))}
                    className="w-full h-2.5 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-orange-500"
                  />
                </div>
              </div>
            ) : (
              <div
                onClick={() => bgmInputRef.current?.click()}
                onDragOver={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  setIsDragging(true);
                }}
                onDragLeave={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  setIsDragging(false);
                }}
                onDrop={handleDrop}
                className={`rounded-3xl border-2 border-dashed bg-gradient-to-b from-orange-50/50 via-white to-amber-50/30 p-8 sm:p-12 text-center flex flex-col items-center justify-center gap-4 cursor-pointer transition shadow-xs group ${
                  isDragging
                    ? "border-orange-500 bg-orange-50/80 scale-[1.01] shadow-md"
                    : "border-orange-300 hover:border-orange-400 hover:bg-orange-50/60"
                }`}
              >
                <div className="h-16 w-16 sm:h-20 sm:w-20 rounded-3xl bg-white border border-orange-200 text-orange-500 flex items-center justify-center shadow-sm group-hover:scale-105 transition">
                  <UploadCloud size={32} />
                </div>
                <div className="space-y-1.5 max-w-md">
                  <h3 className="text-base sm:text-lg font-black text-slate-900">
                    Upload My Own Music
                  </h3>
                  <p className="text-xs sm:text-sm text-slate-500">
                    Drag &amp; drop your audio file here or tap anywhere to browse
                  </p>
                  <span className="inline-block text-[10px] font-extrabold uppercase px-2.5 py-0.5 rounded-full bg-white text-orange-700 border border-orange-200 font-mono shadow-2xs mt-2">
                    Supports MP3, WAV, or M4A
                  </span>
                </div>
                <button
                  type="button"
                  className="mt-2 inline-flex items-center gap-2 px-6 py-3 rounded-2xl bg-orange-600 hover:bg-orange-700 text-white text-xs font-black transition shadow-md shadow-orange-600/25 pointer-events-none"
                >
                  <Upload size={15} />
                  <span>Choose Music File</span>
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
