"use client";

import React, { useMemo, useState } from "react";
import {
  Activity,
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  Download,
  Film,
  Loader2,
  Music,
  Sparkles,
  Trash2,
  Upload,
} from "lucide-react";
import { toast } from "sonner";
import { StudioStepper, StudioBottomBar } from "@/components/dashboard/shared/StudioStepper";
import { uploadFileViaPresign } from "@/lib/media/presignedUpload";
import {
  planWeddingBeatTimeline,
  type SongBeatAnalysis,
  type WeddingPacePreset,
} from "@/services/wedding/beatSyncPlanner";
import { runWeddingPreflightCheck } from "@/services/ai/preRenderPreflightCheck";

export const WEDDING_STEPS = [
  { step: 1, title: "Clips & Song", desc: "Upload Footage & Music" },
  { step: 2, title: "Beat Sync", desc: "Librosa Rhythm Map" },
  { step: 3, title: "Preview", desc: "Timeline & Pace" },
  { step: 4, title: "Export", desc: "Direct FFmpeg Render" },
] as const;

interface UploadedClipItem {
  id: string;
  label: string;
  clipUrl: string;
  previewUrl: string;
  trimStartSec: number;
  status: "uploading" | "ready" | "error";
}

export function WeddingVideoStudio() {
  const [currentStep, setCurrentStep] = useState<number>(1);
  const [aspectRatio, setAspectRatio] = useState<"16:9" | "9:16">("16:9");
  const [pace, setPace] = useState<WeddingPacePreset>("balanced");
  const [colorGrade, setColorGrade] = useState<"warm-wedding" | "clean-cinematic" | "moody-film" | "none">("warm-wedding");
  const [enableCameraMotion, setEnableCameraMotion] = useState<boolean>(true);
  const [enableSfx, setEnableSfx] = useState<boolean>(true);
  const [coupleTitle, setCoupleTitle] = useState<string>("");
  const [weddingDate, setWeddingDate] = useState<string>("");

  const [clips, setClips] = useState<UploadedClipItem[]>([]);
  const [songUrl, setSongUrl] = useState<string>("");
  const [songPreviewUrl, setSongPreviewUrl] = useState<string>("");
  const [songName, setSongName] = useState<string>("");
  const [isUploadingSong, setIsUploadingSong] = useState<boolean>(false);

  const [isAnalyzing, setIsAnalyzing] = useState<boolean>(false);
  const [songAnalysis, setSongAnalysis] = useState<SongBeatAnalysis | null>(null);

  const [isRendering, setIsRendering] = useState<boolean>(false);
  const [renderError, setRenderError] = useState<string | null>(null);
  const [outputMp4Url, setOutputMp4Url] = useState<string | null>(null);

  const plannedTimeline = useMemo(() => {
    if (!songAnalysis || clips.length === 0) return [];
    const ready = clips.filter((c) => c.status === "ready" && c.clipUrl);
    return planWeddingBeatTimeline(
      ready.map((c) => ({ id: c.id, label: c.label, clipUrl: c.clipUrl, trimStartSec: c.trimStartSec })),
      songAnalysis,
      pace
    );
  }, [clips, songAnalysis, pace]);

  const handleUploadClips = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;

    for (const file of files) {
      const id = `wed-clip-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      const previewUrl = URL.createObjectURL(file);
      setClips((prev) => [
        ...prev,
        { id, label: file.name.replace(/\.[^.]+$/, ""), clipUrl: "", previewUrl, trimStartSec: 0, status: "uploading" },
      ]);

      try {
        const { readUrl } = await uploadFileViaPresign(file, "video");
        setClips((prev) =>
          prev.map((item) => (item.id === id ? { ...item, clipUrl: readUrl, status: "ready" } : item))
        );
      } catch (err) {
        setClips((prev) => prev.map((item) => (item.id === id ? { ...item, status: "error" } : item)));
        toast.error(err instanceof Error ? err.message : `Failed to upload ${file.name}`);
      }
    }
    e.target.value = "";
  };

  const handleUploadSong = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setIsUploadingSong(true);
    setSongName(file.name);
    setSongPreviewUrl(URL.createObjectURL(file));
    try {
      const { readUrl } = await uploadFileViaPresign(file, "audio");
      setSongUrl(readUrl);
      toast.success("Wedding song uploaded!");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to upload song");
    } finally {
      setIsUploadingSong(false);
      e.target.value = "";
    }
  };

  const handleAnalyzeSong = async () => {
    if (!songUrl) {
      toast.error("Please upload a wedding song first.");
      return;
    }
    setIsAnalyzing(true);
    try {
      const res = await fetch("/api/videos/wedding/analyze-song", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ audioUrl: songUrl }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Song analysis failed");
      setSongAnalysis({
        bpm: data.bpm,
        durationSec: data.durationSec,
        beatTimesSec: data.beatTimesSec || [],
        onsetTimesSec: data.onsetTimesSec || [],
        energyPeaksSec: data.energyPeaksSec || [],
        energyDropsSec: data.energyDropsSec || [],
      });
      toast.success(`Detected ${data.bpm} BPM (${(data.beatTimesSec || []).length} beats)`);
      setCurrentStep(2);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not analyze song");
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleMoveClip = (idx: number, dir: -1 | 1) => {
    const target = idx + dir;
    if (target < 0 || target >= clips.length) return;
    setClips((prev) => {
      const next = [...prev];
      [next[idx], next[target]] = [next[target], next[idx]];
      return next;
    });
  };

  const handleStartRender = async () => {
    const readyClips = clips.filter((c) => c.status === "ready" && c.clipUrl);
    if (readyClips.length === 0 || !songUrl) {
      toast.error("Upload at least 1 video clip and 1 song track.");
      return;
    }
    setIsRendering(true);
    setRenderError(null);
    setOutputMp4Url(null);
    try {
      const res = await fetch("/api/videos/wedding/render", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          aspectRatio,
          pace,
          colorGrade,
          enableCameraMotion,
          enableSfx,
          coupleTitle,
          weddingDate,
          songUrl,
          songAnalysis,
          clips: readyClips.map((c) => ({
            id: c.id,
            label: c.label,
            clipUrl: c.clipUrl,
            trimStartSec: c.trimStartSec,
          })),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Wedding FFmpeg render failed");
      setOutputMp4Url(data.outputUrl);
      toast.success("Wedding video rendered cleanly with FFmpeg!");
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Render failed";
      setRenderError(msg);
      toast.error(msg);
    } finally {
      setIsRendering(false);
    }
  };

  const readyClipCount = clips.filter((c) => c.status === "ready").length;
  const weddingPreflight = useMemo(
    () => runWeddingPreflightCheck({ clips, songUrl }),
    [clips, songUrl]
  );

  return (
    <div className="max-w-6xl mx-auto px-4 py-6 space-y-6">
      {/* Header */}
      <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex items-start gap-3.5">
          <div className="h-12 w-12 rounded-2xl bg-gradient-to-br from-orange-500 to-amber-600 text-white flex items-center justify-center shadow-md shrink-0">
            <Film size={22} />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-xl sm:text-2xl font-black text-slate-900">Wedding Video Studio</h1>
              <span className="text-[10px] font-mono font-black uppercase px-2.5 py-0.5 rounded-full bg-violet-50 text-violet-700 border border-violet-200">
                Librosa Beat-Sync + Direct FFmpeg
              </span>
            </div>
            <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
              Upload 15–20 raw wedding clips + 1 song track. Librosa maps beats &amp; chorus drops; FFmpeg renders 5x–10x faster.
            </p>
          </div>
        </div>
      </div>

      {/* Stepper */}
      <StudioStepper
        steps={WEDDING_STEPS}
        currentStep={currentStep}
        onStepClick={(step) => setCurrentStep(step)}
      />

      {/* Step 1: Clips & Song */}
      {currentStep === 1 && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Raw Clips Upload */}
          <div className="rounded-3xl border border-slate-200 bg-white p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-black text-slate-900">1. Raw Wedding Clips ({readyClipCount})</h2>
              <label className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-orange-600 hover:bg-orange-700 text-white text-xs font-black cursor-pointer">
                <Upload size={13} />
                <span>Add Clips (15–20+)</span>
                <input type="file" accept="video/*" multiple onChange={handleUploadClips} className="hidden" />
              </label>
            </div>

            {clips.length === 0 ? (
              <p className="text-xs text-slate-500 py-8 text-center border-2 border-dashed border-slate-200 rounded-2xl">
                Select multiple raw wedding clips (MP4 / MOV) to assemble your highlight film.
              </p>
            ) : (
              <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
                {clips.map((c, idx) => (
                  <div
                    key={c.id}
                    className="flex items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-2 text-xs"
                  >
                    <span className="font-bold text-slate-800 truncate">
                      #{idx + 1} {c.label}
                    </span>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <span
                        className={`text-[10px] font-mono px-2 py-0.5 rounded-full ${
                          c.status === "ready"
                            ? "bg-emerald-50 text-emerald-700"
                            : c.status === "uploading"
                              ? "bg-sky-50 text-sky-700"
                              : "bg-rose-50 text-rose-700"
                        }`}
                      >
                        {c.status}
                      </span>
                      <button type="button" onClick={() => handleMoveClip(idx, -1)} className="p-1 text-slate-500 hover:text-slate-900">
                        <ArrowUp size={12} />
                      </button>
                      <button type="button" onClick={() => handleMoveClip(idx, 1)} className="p-1 text-slate-500 hover:text-slate-900">
                        <ArrowDown size={12} />
                      </button>
                      <button
                        type="button"
                        onClick={() => setClips((prev) => prev.filter((item) => item.id !== c.id))}
                        className="p-1 text-slate-400 hover:text-rose-600"
                      >
                        <Trash2 size={12} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Song Track + Aspect Ratio + Pace */}
          <div className="rounded-3xl border border-slate-200 bg-white p-6 space-y-5">
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-black text-slate-900">2. Wedding Song Track</h2>
                <label className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs font-black cursor-pointer">
                  <Music size={13} />
                  <span>{isUploadingSong ? "Uploading..." : "Upload Song"}</span>
                  <input type="file" accept="audio/*" onChange={handleUploadSong} className="hidden" />
                </label>
              </div>
              {songPreviewUrl && (
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 space-y-2">
                  <div className="text-xs font-bold text-slate-800 truncate">{songName}</div>
                  <audio src={songPreviewUrl} controls className="w-full h-9" />
                </div>
              )}
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">Aspect Ratio</label>
                <div className="grid grid-cols-2 gap-2">
                  {(["16:9", "9:16"] as const).map((ar) => (
                    <button
                      key={ar}
                      type="button"
                      onClick={() => setAspectRatio(ar)}
                      className={`py-2 rounded-xl border text-xs font-black cursor-pointer ${
                        aspectRatio === ar
                          ? "border-orange-600 bg-orange-50 text-orange-700"
                          : "border-slate-200 text-slate-700"
                      }`}
                    >
                      {ar}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">Pace &amp; Energy</label>
                <select
                  value={pace}
                  onChange={(e) => setPace(e.target.value as WeddingPacePreset)}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-800"
                >
                  <option value="romantic">Romantic (Slow-Mo &amp; Dissolves)</option>
                  <option value="balanced">Balanced (Beat-Matched)</option>
                  <option value="energetic">Energetic (Fast Chorus Cuts)</option>
                </select>
              </div>
            </div>

            {/* Color Grade, Camera Motion & SFX Controls */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-1">
              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">Color Grade (LUT)</label>
                <select
                  value={colorGrade}
                  onChange={(e) => setColorGrade(e.target.value as "warm-wedding" | "clean-cinematic" | "moody-film" | "none")}
                  className="w-full rounded-xl border border-slate-200 bg-white px-2.5 py-2 text-xs font-bold text-slate-800"
                >
                  <option value="warm-wedding">Warm Wedding</option>
                  <option value="clean-cinematic">Clean Cinematic</option>
                  <option value="moody-film">Moody Film</option>
                  <option value="none">Natural (None)</option>
                </select>
              </div>
              <label className="flex items-center gap-2 rounded-xl border border-slate-200 px-3 py-2 text-xs font-bold text-slate-800 cursor-pointer self-end">
                <input
                  type="checkbox"
                  checked={enableCameraMotion}
                  onChange={(e) => setEnableCameraMotion(e.target.checked)}
                  className="accent-orange-600"
                />
                <span>Camera Motion</span>
              </label>
              <label className="flex items-center gap-2 rounded-xl border border-slate-200 px-3 py-2 text-xs font-bold text-slate-800 cursor-pointer self-end">
                <input
                  type="checkbox"
                  checked={enableSfx}
                  onChange={(e) => setEnableSfx(e.target.checked)}
                  className="accent-orange-600"
                />
                <span>Beat SFX</span>
              </label>
            </div>

            {/* Couple Name & Wedding Date Title Card */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">Couple Title (Intro Card)</label>
                <input
                  type="text"
                  value={coupleTitle}
                  onChange={(e) => setCoupleTitle(e.target.value)}
                  placeholder="e.g. Aarav & Meera"
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-orange-500"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">Wedding Date (Optional)</label>
                <input
                  type="text"
                  value={weddingDate}
                  onChange={(e) => setWeddingDate(e.target.value)}
                  placeholder="e.g. 12 December 2026"
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-orange-500"
                />
              </div>
            </div>

            <button
              type="button"
              disabled={!songUrl || isAnalyzing}
              onClick={handleAnalyzeSong}
              className="w-full inline-flex items-center justify-center gap-2 py-3 rounded-xl bg-violet-700 hover:bg-violet-800 text-white text-xs font-black cursor-pointer disabled:opacity-50"
            >
              {isAnalyzing ? <Loader2 size={14} className="animate-spin" /> : <Activity size={14} />}
              <span>{isAnalyzing ? "Analyzing Beats with Librosa..." : "Analyze Song Beats & Continue"}</span>
            </button>
          </div>
        </div>
      )}

      {/* Step 2: Librosa Beat Analysis */}
      {currentStep === 2 && (
        <div className="rounded-3xl border border-slate-200 bg-white p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-black text-slate-900">Librosa Beat &amp; Energy Map</h2>
              <p className="text-xs text-slate-500">Every clip cut is snapped to the song&apos;s detected beat grid.</p>
            </div>
            {songAnalysis && (
              <div className="flex flex-wrap gap-2 text-xs font-mono font-bold">
                <span className="px-3 py-1 rounded-full bg-orange-50 text-orange-700 border border-orange-200">
                  {songAnalysis.bpm} BPM
                </span>
                <span className="px-3 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                  {songAnalysis.beatTimesSec.length} Beats
                </span>
                <span className="px-3 py-1 rounded-full bg-violet-50 text-violet-700 border border-violet-200">
                  {(songAnalysis.energyPeaksSec || []).length} Chorus Peaks
                </span>
                <span className="px-3 py-1 rounded-full bg-sky-50 text-sky-700 border border-sky-200">
                  {(songAnalysis.energyDropsSec || []).length} Slow-Mo Drops
                </span>
              </div>
            )}
          </div>

          {/* Visual Song Beat & Chorus Peak Strip */}
          {songAnalysis && songAnalysis.durationSec > 0 && (
            <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-3.5 space-y-2">
              <div className="flex items-center justify-between text-[11px]">
                <span className="font-black text-slate-800">Visual Beat &amp; Chorus Timeline</span>
                <span className="font-mono text-slate-500">
                  Orange = Beats · Violet = Chorus Peaks · Sky = Slow-Mo Drops
                </span>
              </div>
              <div className="relative h-6 w-full rounded-lg bg-slate-900 overflow-hidden">
                {songAnalysis.beatTimesSec.slice(0, 140).map((b, i) => (
                  <span
                    key={`b-${i}`}
                    style={{ left: `${Math.min(99, (b / songAnalysis.durationSec) * 100)}%` }}
                    className="absolute top-2 bottom-2 w-0.5 bg-orange-400/70"
                  />
                ))}
                {(songAnalysis.energyPeaksSec || []).map((p, i) => (
                  <span
                    key={`p-${i}`}
                    style={{ left: `${Math.min(99, (p / songAnalysis.durationSec) * 100)}%` }}
                    className="absolute top-0.5 bottom-0.5 w-1.5 rounded-full bg-violet-500"
                    title={`Chorus Peak @ ${p}s`}
                  />
                ))}
                {(songAnalysis.energyDropsSec || []).map((d, i) => (
                  <span
                    key={`d-${i}`}
                    style={{ left: `${Math.min(99, (d / songAnalysis.durationSec) * 100)}%` }}
                    className="absolute top-0.5 bottom-0.5 w-1.5 rounded-full bg-sky-400"
                    title={`Slow-Mo Drop @ ${d}s`}
                  />
                ))}
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 max-h-80 overflow-y-auto">
            {plannedTimeline.map((item, idx) => (
              <div key={item.id} className="rounded-xl border border-slate-200 bg-slate-50/70 p-3 space-y-1 text-xs">
                <div className="flex items-center justify-between font-mono text-[10px] text-slate-500">
                  <span>#{idx + 1} · {item.startSec}s–{item.endSec}s</span>
                  <span className="text-emerald-700 font-bold">{item.speedMultiplier}x speed</span>
                </div>
                <div className="font-bold text-slate-900 truncate">{item.label}</div>
                <div className="text-[10px] text-slate-500">Transition: {item.transition}</div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Step 3: Preview */}
      {currentStep === 3 && (
        <div className="rounded-3xl border border-slate-200 bg-white p-6 space-y-4">
          <h2 className="text-base font-black text-slate-900">Clip Order &amp; Trim Review</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {clips.map((c, idx) => (
              <div key={c.id} className="rounded-2xl border border-slate-200 overflow-hidden bg-slate-950">
                <video src={c.previewUrl} controls muted className="w-full aspect-video object-cover" />
                <div className="bg-white p-2.5 flex items-center justify-between text-xs">
                  <span className="font-bold text-slate-800 truncate">#{idx + 1} {c.label}</span>
                  <input
                    type="number"
                    min={0}
                    step={0.5}
                    value={c.trimStartSec}
                    onChange={(e) =>
                      setClips((prev) =>
                        prev.map((item) =>
                          item.id === c.id ? { ...item, trimStartSec: Math.max(0, Number(e.target.value) || 0) } : item
                        )
                      )
                    }
                    className="w-16 rounded border border-slate-200 px-1.5 py-0.5 text-[11px] font-mono"
                    title="Trim start (seconds)"
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Step 4: Export */}
      {currentStep === 4 && (
        <div className="rounded-3xl border border-slate-200 bg-white p-6 space-y-5 text-center">
          <h2 className="text-lg font-black text-slate-900">Direct FFmpeg Beat-Synced Export ({aspectRatio})</h2>
          <p className="text-xs text-slate-500 max-w-xl mx-auto">
            Assembles {readyClipCount} clips with {songAnalysis?.bpm || 112} BPM beat cuts, speed-ramps, and -14 LUFS song mastering directly in FFmpeg.
          </p>

          {/* Pre-Render Check */}
          {(weddingPreflight.blockers.length > 0 || weddingPreflight.warnings.length > 0) && (
            <div className="max-w-lg mx-auto rounded-2xl border border-amber-200 bg-amber-50/70 p-3.5 text-left space-y-1.5 text-xs">
              {weddingPreflight.blockers.map((b) => (
                <div key={b.id} className="font-bold text-rose-700">• {b.message}</div>
              ))}
              {weddingPreflight.warnings.map((w) => (
                <div key={w.id} className="font-semibold text-amber-800">• {w.message}</div>
              ))}
            </div>
          )}

          <button
            type="button"
            disabled={isRendering || !weddingPreflight.passed}
            onClick={handleStartRender}
            className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-orange-600 hover:bg-orange-700 text-white text-sm font-black cursor-pointer disabled:opacity-50"
          >
            {isRendering ? <Loader2 size={16} className="animate-spin" /> : <Sparkles size={16} />}
            <span>{isRendering ? "Rendering Wedding Film (FFmpeg)..." : "Render Wedding Video MP4"}</span>
          </button>

          {renderError && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-700 font-semibold max-w-lg mx-auto">
              {renderError}
            </div>
          )}

          {outputMp4Url && (
            <div className="max-w-2xl mx-auto space-y-3 pt-2">
              <div className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-700">
                <CheckCircle2 size={15} />
                <span>Render Complete</span>
              </div>
              <video src={outputMp4Url} controls className="w-full rounded-2xl border border-slate-200 bg-black" />
              <a
                href={outputMp4Url}
                download="wedding-highlight.mp4"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-black"
              >
                <Download size={14} />
                <span>Download Final MP4</span>
              </a>
            </div>
          )}
        </div>
      )}

      <StudioBottomBar
        steps={WEDDING_STEPS}
        currentStep={currentStep}
        onBack={() => setCurrentStep((s) => Math.max(1, s - 1))}
        onNext={() => setCurrentStep((s) => Math.min(WEDDING_STEPS.length, s + 1))}
      />
    </div>
  );
}

