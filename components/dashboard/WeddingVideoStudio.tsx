"use client";

import React, { useMemo, useRef, useState } from "react";
import {
  Activity,
  AlertCircle,
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  Cloud,
  Download,
  Film,
  Loader2,
  MonitorPlay,
  Music,
  Palette,
  Play,
  Smartphone,
  Sparkles,
  Trash2,
  Upload,
  Zap,
} from "lucide-react";
import { toast } from "sonner";
import StudioHeader from "@/components/dashboard/shared/StudioHeader";
import StudioOverviewStep from "@/components/dashboard/shared/StudioOverviewStep";
import StudioDropzone from "@/components/dashboard/shared/StudioDropzone";
import StudioSfxToggle from "@/components/dashboard/shared/StudioSfxToggle";
import { StudioStepper, StudioBottomBar } from "@/components/dashboard/shared/StudioStepper";
import { SplitWorkspaceLayout } from "@/components/dashboard/design/SplitWorkspaceLayout";
import { OptionCardGrid } from "@/components/dashboard/design/OptionCardGrid";
import {
  AWS_BGM_TRACKS,
  getBgmTrackAudioUrl,
} from "@/Visual Library/ui/BackgroundMusic";
import { uploadFileViaPresign } from "@/lib/media/presignedUpload";
import { resolveRenderTarget } from "@/services/render-routing/renderRouter";
import {
  planWeddingBeatTimeline,
  type SongBeatAnalysis,
  type WeddingPacePreset,
} from "@/services/wedding/beatSyncPlanner";
import { runWeddingPreflightCheck } from "@/services/ai/preRenderPreflightCheck";

export const WEDDING_STEPS = [
  { step: 0, title: "Overview", desc: "Workflow & Speed" },
  { step: 1, title: "Clips & Song", desc: "Footage & Music" },
  { step: 2, title: "Look & Pace", desc: "Format, LUT & Motion" },
  { step: 3, title: "Beat Sync", desc: "Librosa Rhythm Map" },
  { step: 4, title: "Preview & Export", desc: "FFmpeg Cloud Render" },
] as const;

type WeddingColorGrade = "warm-wedding" | "clean-cinematic" | "moody-film" | "none";
type MusicOrigin = "custom-bgm" | "platform-media";

interface UploadedClipItem {
  id: string;
  label: string;
  clipUrl: string;
  previewUrl: string;
  trimStartSec: number;
  status: "uploading" | "ready" | "error";
  origin: "user-upload";
  category: "wedding-clips";
}

const LUT_OPTIONS: Array<{
  id: WeddingColorGrade;
  title: string;
  subtitle: string;
  swatch: string;
}> = [
  {
    id: "warm-wedding",
    title: "Warm Wedding",
    subtitle: "Golden skin tones & soft romantic highlights",
    swatch: "from-amber-400 via-orange-300 to-rose-300",
  },
  {
    id: "clean-cinematic",
    title: "Clean Cinematic",
    subtitle: "Balanced contrast & crisp modern film clarity",
    swatch: "from-slate-300 via-sky-200 to-amber-100",
  },
  {
    id: "moody-film",
    title: "Moody Film",
    subtitle: "Deep shadows & rich editorial drama",
    swatch: "from-slate-800 via-amber-800 to-stone-600",
  },
  {
    id: "none",
    title: "Original / Natural",
    subtitle: "Keep raw camera colors untouched",
    swatch: "from-slate-200 via-white to-slate-200",
  },
];

const PACE_OPTIONS: Array<{
  id: WeddingPacePreset;
  title: string;
  subtitle: string;
  badge: string;
}> = [
  {
    id: "romantic",
    title: "Romantic",
    subtitle: "Longer emotional holds, gentle slow-mo & dissolves",
    badge: "Slow",
  },
  {
    id: "balanced",
    title: "Balanced",
    subtitle: "Natural storytelling rhythm aligned cleanly to beats",
    badge: "Recommended",
  },
  {
    id: "energetic",
    title: "Energetic",
    subtitle: "Fast chorus cuts & dynamic beat-drop punch",
    badge: "Upbeat",
  },
];

export function WeddingVideoStudio() {
  const [currentStep, setCurrentStep] = useState<number>(1);
  const aspectRatio = "16:9" as const;
  const [pace, setPace] = useState<WeddingPacePreset>("balanced");
  const [colorGrade, setColorGrade] = useState<WeddingColorGrade>("warm-wedding");
  const [enableCameraMotion, setEnableCameraMotion] = useState<boolean>(true);
  const [enableSfx, setEnableSfx] = useState<boolean>(true);
  const [coupleTitle, setCoupleTitle] = useState<string>("");
  const [weddingDate, setWeddingDate] = useState<string>("");

  const [clips, setClips] = useState<UploadedClipItem[]>([]);
  const clipInputRef = useRef<HTMLInputElement | null>(null);

  const [musicOrigin, setMusicOrigin] = useState<MusicOrigin>("custom-bgm");
  const [selectedSongFile, setSelectedSongFile] = useState<File | null>(null);
  const [selectedPlatformTrackId, setSelectedPlatformTrackId] = useState<string>("");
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
      ready.map((c) => ({
        id: c.id,
        label: c.label,
        clipUrl: c.clipUrl,
        trimStartSec: c.trimStartSec,
      })),
      songAnalysis,
      pace
    );
  }, [clips, songAnalysis, pace]);

  const routingDecision = useMemo(() => {
    const estDurationSec =
      songAnalysis?.durationSec ||
      plannedTimeline.reduce((sum, item) => sum + item.durationSec, 0) ||
      120;
    return resolveRenderTarget({
      videoType: "weddingVideo",
      aspectRatio,
      durationSec: estDurationSec,
    });
  }, [songAnalysis, plannedTimeline]);

  const readyClipCount = clips.filter((c) => c.status === "ready").length;
  const weddingPreflight = useMemo(
    () => runWeddingPreflightCheck({ clips, songUrl }),
    [clips, songUrl]
  );

  const handleUploadClips = async (files: File[]) => {
    if (files.length === 0) return;
    for (const file of files) {
      const id = `wed-clip-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      const previewUrl = URL.createObjectURL(file);
      setClips((prev) => [
        ...prev,
        {
          id,
          label: file.name.replace(/\.[^.]+$/, ""),
          clipUrl: "",
          previewUrl,
          trimStartSec: 0,
          status: "uploading",
          origin: "user-upload",
          category: "wedding-clips",
        },
      ]);

      try {
        const uploaded = await uploadFileViaPresign(file, {
          prefix: "wedding-clips",
        });
        const url = uploaded.url || String(uploaded);
        setClips((prev) =>
          prev.map((item) =>
            item.id === id ? { ...item, clipUrl: url, status: "ready" } : item
          )
        );
      } catch (err) {
        setClips((prev) =>
          prev.map((item) =>
            item.id === id ? { ...item, status: "error" } : item
          )
        );
        toast.error(
          err instanceof Error ? err.message : `Failed to upload ${file.name}`
        );
      }
    }
  };

  const handleSelectSongFile = async (file: File | null) => {
    setSelectedSongFile(file);
    if (!file) {
      if (musicOrigin === "custom-bgm") {
        setSongUrl("");
        setSongPreviewUrl("");
        setSongName("");
      }
      return;
    }

    setMusicOrigin("custom-bgm");
    setSelectedPlatformTrackId("");
    setIsUploadingSong(true);
    setSongName(file.name);
    setSongPreviewUrl(URL.createObjectURL(file));
    try {
      const uploaded = await uploadFileViaPresign(file, {
        prefix: "custom-bgm",
      });
      const url = uploaded.url || String(uploaded);
      setSongUrl(url);
      setSongAnalysis(null);
      toast.success("Custom wedding song uploaded!");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to upload song");
    } finally {
      setIsUploadingSong(false);
    }
  };

  const handleSelectPlatformTrack = (trackId: string) => {
    const track = AWS_BGM_TRACKS.find((t) => t.id === trackId);
    if (!track) return;
    const url = getBgmTrackAudioUrl(track);
    setMusicOrigin("platform-media");
    setSelectedPlatformTrackId(track.id);
    setSelectedSongFile(null);
    setSongName(track.label);
    setSongUrl(url);
    setSongPreviewUrl(url);
    setSongAnalysis(null);
    toast.success(`Selected platform track: ${track.label}`);
  };

  const handleAnalyzeSong = async () => {
    if (!songUrl) {
      toast.error("Upload a custom wedding song or choose a platform track first.");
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
      toast.success(
        `Detected ${data.bpm} BPM (${(data.beatTimesSec || []).length} beats)`
      );
      setCurrentStep(3);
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
      toast.error("Add at least 1 wedding clip and 1 song track.");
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
          songOrigin: musicOrigin,
          songAnalysis,
          clips: readyClips.map((c) => ({
            id: c.id,
            label: c.label,
            clipUrl: c.clipUrl,
            trimStartSec: c.trimStartSec,
            category: c.category,
          })),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Wedding FFmpeg render failed");
      setOutputMp4Url(data.outputUrl);
      toast.success("Wedding highlight rendered cleanly!");
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Render failed";
      setRenderError(msg);
      toast.error(msg);
    } finally {
      setIsRendering(false);
    }
  };

  const routeBadgeText = "Google Cloud Run (16:9)";

  return (
    <div className="min-h-screen bg-slate-50/70 flex flex-col">
      <StudioHeader
        studioName="Wedding Video"
        badgeLabel="Beat-Sync FFmpeg"
        aspectRatioLabel={aspectRatio}
        isWorking={isAnalyzing || isRendering}
      >
        <span
          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-black border bg-sky-50 text-sky-700 border-sky-200"
          title={routingDecision.reason}
        >
          <Cloud size={11} />
          <span>{routeBadgeText}</span>
        </span>
      </StudioHeader>

      <div className="w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-4 pb-28 space-y-6 flex-1">
        <StudioStepper
          steps={WEDDING_STEPS}
          currentStep={currentStep}
          onStepClick={(step) => setCurrentStep(step)}
        />

        {/* Step 0: Overview */}
        {currentStep === 0 && (
          <StudioOverviewStep
            badgeTop="Direct FFmpeg Engine"
            planBadge="Paid Studio"
            pipelineBadge="Librosa Beat-Sync"
            titlePrefix="Turn Raw Wedding Clips Into a"
            titleHighlight="Beat-Synced Highlight Film"
            description="Upload your wedding footage and choose a song. Librosa maps BPM, beats, and chorus drops; FFmpeg cuts, grades, and exports smoothly."
            ctaLabel="Start Wedding Highlight"
            onStartCreating={() => setCurrentStep(1)}
            aspectRatio={aspectRatio}
            timelineMarkers={["Intro Title", "Verse", "Chorus Drop", "Finale"]}
            timelineHandNote="Cuts snap automatically to song beats"
            totalTimeLabel="~2–4 min render"
            onSelectStep={(step) => setCurrentStep(step)}
            pipelineCards={[
              {
                stepNumber: 1,
                phase: "Upload",
                title: "Clips & Song",
                time: "1 min",
                icon: Upload,
                tone: "orange",
                sticker: "user-upload",
                bullets: [
                  "Add 15–20+ raw wedding clips",
                  "Upload a custom song or pick platform music",
                  "User files stay separated from Media/",
                ],
              },
              {
                stepNumber: 2,
                phase: "Style",
                title: "Look & Pace",
                time: "30 sec",
                icon: Palette,
                tone: "amber",
                sticker: "LUT + Motion",
                bullets: [
                  "16:9 widescreen format (YouTube / TV)",
                  "Pick Warm Wedding, Cinematic or Moody LUT",
                  "Add couple title & date card",
                ],
              },
              {
                stepNumber: 3,
                phase: "Analyze",
                title: "Librosa Beat Sync",
                time: "15 sec",
                icon: Activity,
                tone: "violet",
                sticker: "BPM Map",
                bullets: [
                  "Detects BPM, beats & chorus energy peaks",
                  "Matches cut timing to selected pace",
                  "Visual rhythm map before export",
                ],
              },
              {
                stepNumber: 4,
                phase: "Export",
                title: "Cloud FFmpeg Render",
                time: "1–2 min",
                icon: Download,
                tone: "emerald",
                sticker: "1080p MP4",
                bullets: [
                  "Preflight check catches missing clips/song",
                  "16:9 renders on Google Cloud Run",
                  "Download finished MP4 directly",
                ],
              },
            ]}
          />
        )}

        {/* Step 1: Clips & Song */}
        {currentStep === 1 && (
          <SplitWorkspaceLayout
            ratio="7/5"
            stickyRight={false}
            left={
              <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-xs space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <h2 className="text-base font-black text-slate-900">
                        Wedding Footage ({readyClipCount} ready)
                      </h2>
                      <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-full bg-orange-50 text-orange-700 border border-orange-200">
                        user-upload / wedding-clips
                      </span>
                    </div>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Add raw ceremony, portrait, and reception clips. Reorder to guide the story arc.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => clipInputRef.current?.click()}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-orange-600 hover:bg-orange-700 text-white text-xs font-black cursor-pointer shadow-xs"
                  >
                    <Upload size={13} />
                    <span>Add Clips</span>
                  </button>
                  <input
                    ref={clipInputRef}
                    type="file"
                    accept="video/*"
                    multiple
                    onChange={(e) => {
                      const list = Array.from(e.target.files || []);
                      void handleUploadClips(list);
                      e.target.value = "";
                    }}
                    className="hidden"
                  />
                </div>

                {clips.length === 0 ? (
                  <div
                    onDragOver={(e) => e.preventDefault()}
                    onDrop={(e) => {
                      e.preventDefault();
                      const files = Array.from(e.dataTransfer.files).filter((f) =>
                        f.type.startsWith("video/")
                      );
                      void handleUploadClips(files);
                    }}
                    onClick={() => clipInputRef.current?.click()}
                    className="border-2 border-dashed border-slate-200 hover:border-orange-400 hover:bg-orange-50/30 rounded-2xl py-12 px-6 text-center cursor-pointer transition-colors"
                  >
                    <Film className="mx-auto text-slate-400 mb-2" size={28} />
                    <p className="text-sm font-bold text-slate-800">
                      Drop 15–20+ raw wedding video clips here
                    </p>
                    <p className="text-xs text-slate-500 mt-1">
                      MP4, MOV, or WebM · stored privately under your `wedding-clips` folder
                    </p>
                  </div>
                ) : (
                  <div className="space-y-2 max-h-96 overflow-y-auto pr-1">
                    {clips.map((c, idx) => (
                      <div
                        key={c.id}
                        className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50/80 px-3 py-2 text-xs"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <span className="h-6 w-6 rounded-lg bg-slate-200/80 text-slate-700 font-black text-[10px] flex items-center justify-center shrink-0">
                            {idx + 1}
                          </span>
                          <span className="font-bold text-slate-800 truncate">
                            {c.label}
                          </span>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <span
                            className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded-full ${
                              c.status === "ready"
                                ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                                : c.status === "uploading"
                                  ? "bg-sky-50 text-sky-700 border border-sky-200"
                                  : "bg-rose-50 text-rose-700 border border-rose-200"
                            }`}
                          >
                            {c.status}
                          </span>
                          <button
                            type="button"
                            onClick={() => handleMoveClip(idx, -1)}
                            className="p-1 text-slate-500 hover:text-slate-900 cursor-pointer"
                            title="Move up"
                          >
                            <ArrowUp size={13} />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleMoveClip(idx, 1)}
                            className="p-1 text-slate-500 hover:text-slate-900 cursor-pointer"
                            title="Move down"
                          >
                            <ArrowDown size={13} />
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              setClips((prev) => prev.filter((item) => item.id !== c.id))
                            }
                            className="p-1 text-slate-400 hover:text-rose-600 cursor-pointer"
                            title="Remove clip"
                          >
                            <Trash2 size={13} />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            }
            right={
              <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-xs space-y-5">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <h2 className="text-base font-black text-slate-900">
                      Wedding Song Track
                    </h2>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Upload your own song or choose from platform `Media/` music.
                    </p>
                  </div>
                </div>

                {/* Source switcher: User Upload vs Platform Media */}
                <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-slate-100 border border-slate-200">
                  <button
                    type="button"
                    onClick={() => setMusicOrigin("custom-bgm")}
                    className={`py-2 px-2 rounded-lg text-xs font-black transition cursor-pointer ${
                      musicOrigin === "custom-bgm"
                        ? "bg-white text-slate-900 shadow-xs"
                        : "text-slate-500 hover:text-slate-800"
                    }`}
                  >
                    Custom Song (`custom-bgm`)
                  </button>
                  <button
                    type="button"
                    onClick={() => setMusicOrigin("platform-media")}
                    className={`py-2 px-2 rounded-lg text-xs font-black transition cursor-pointer ${
                      musicOrigin === "platform-media"
                        ? "bg-white text-slate-900 shadow-xs"
                        : "text-slate-500 hover:text-slate-800"
                    }`}
                  >
                    Platform `Media/`
                  </button>
                </div>

                {musicOrigin === "custom-bgm" ? (
                  <StudioDropzone
                    accept="audio/*"
                    mediaType="audio"
                    selectedFile={selectedSongFile}
                    onSelectFile={(f) => void handleSelectSongFile(f)}
                    label="Upload custom wedding song"
                    helperText="MP3, WAV, M4A or AAC · stored under user-upload/custom-bgm"
                  />
                ) : (
                  <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
                    {AWS_BGM_TRACKS.slice(0, 8).map((track) => {
                      const active = selectedPlatformTrackId === track.id;
                      return (
                        <button
                          key={track.id}
                          type="button"
                          onClick={() => handleSelectPlatformTrack(track.id)}
                          className={`w-full text-left px-3 py-2.5 rounded-xl border transition flex items-center justify-between gap-2 cursor-pointer ${
                            active
                              ? "border-orange-500 bg-orange-50/50"
                              : "border-slate-200 bg-white hover:border-slate-300"
                          }`}
                        >
                          <div className="min-w-0">
                            <div className="text-xs font-black text-slate-900 truncate">
                              {track.label}
                            </div>
                            <div className="text-[11px] text-slate-500 capitalize">
                              {track.category || "cinematic"}
                            </div>
                          </div>
                          <Music
                            size={14}
                            className={active ? "text-orange-600" : "text-slate-400"}
                          />
                        </button>
                      );
                    })}
                  </div>
                )}

                {isUploadingSong && (
                  <div className="flex items-center gap-2 text-xs font-bold text-sky-700 bg-sky-50 border border-sky-200 rounded-xl px-3 py-2">
                    <Loader2 size={13} className="animate-spin" />
                    <span>Uploading custom wedding song...</span>
                  </div>
                )}

                {songPreviewUrl && (
                  <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-slate-800 truncate">
                        {songName}
                      </span>
                      <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-white border border-slate-200 text-slate-600 shrink-0">
                        {musicOrigin}
                      </span>
                    </div>
                    <audio src={songPreviewUrl} controls className="w-full h-9" />
                  </div>
                )}
              </div>
            }
          />
        )}

        {/* Step 2: Look & Pace */}
        {currentStep === 2 && (
          <SplitWorkspaceLayout
            ratio="7/5"
            left={
              <div className="space-y-5">
                {/* Locked 16:9 Format Info */}
                <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-xs flex items-center justify-between gap-4">
                  <div className="flex items-start gap-3">
                    <div className="h-10 w-10 rounded-xl bg-sky-50 border border-sky-200 text-sky-700 flex items-center justify-center shrink-0">
                      <MonitorPlay size={18} />
                    </div>
                    <div>
                      <h2 className="text-base font-black text-slate-900">
                        16:9 Widescreen Highlight Film
                      </h2>
                      <p className="text-xs text-slate-500 mt-0.5">
                        Wedding Video is rendered strictly in 16:9 on Google Cloud Run.
                      </p>
                    </div>
                  </div>
                  <span className="text-[10px] font-black px-2.5 py-1 rounded-full bg-sky-50 text-sky-700 border border-sky-200 shrink-0">
                    Google Cloud Run
                  </span>
                </div>

                {/* Pace Preset */}
                <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-xs space-y-3">
                  <h2 className="text-base font-black text-slate-900">
                    Pace &amp; Rhythm Mood
                  </h2>
                  <OptionCardGrid
                    columns={3}
                    selectedId={pace}
                    onSelect={(id) => setPace(id as WeddingPacePreset)}
                    items={PACE_OPTIONS.map((p) => ({
                      id: p.id,
                      title: p.title,
                      subtitle: p.subtitle,
                      badge: p.badge,
                    }))}
                  />
                </div>

                {/* LUT Color Grade */}
                <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-xs space-y-3">
                  <h2 className="text-base font-black text-slate-900">
                    Color Grade (FFmpeg LUT)
                  </h2>
                  <OptionCardGrid
                    columns={2}
                    selectedId={colorGrade}
                    onSelect={(id) => setColorGrade(id as WeddingColorGrade)}
                    items={LUT_OPTIONS.map((lut) => ({
                      id: lut.id,
                      title: lut.title,
                      subtitle: lut.subtitle,
                      previewSlot: (
                        <div className={`h-10 w-full bg-gradient-to-r ${lut.swatch}`} />
                      ),
                    }))}
                  />
                </div>
              </div>
            }
            right={
              <div className="space-y-4">
                <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-xs space-y-4">
                  <h3 className="text-sm font-black text-slate-900">
                    Couple Intro Title Card (Optional)
                  </h3>
                  <div className="space-y-3">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        Couple Names
                      </label>
                      <input
                        type="text"
                        value={coupleTitle}
                        onChange={(e) => setCoupleTitle(e.target.value)}
                        placeholder="e.g. Ayesha & Rohan"
                        maxLength={60}
                        className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        Wedding Date / Venue
                      </label>
                      <input
                        type="text"
                        value={weddingDate}
                        onChange={(e) => setWeddingDate(e.target.value)}
                        placeholder="e.g. December 12, 2026"
                        maxLength={40}
                        className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500"
                      />
                    </div>
                  </div>
                </div>

                <StudioSfxToggle
                  enabled={enableCameraMotion}
                  onChange={setEnableCameraMotion}
                  title="Smooth Camera Motion"
                  subtitle="Subtle Ken Burns zoom/pan & beat-synced push-ins on static shots"
                />

                <StudioSfxToggle
                  enabled={enableSfx}
                  onChange={setEnableSfx}
                  title="Beat Transition SFX"
                  subtitle="Adds soft whooshes and warm hits on major chorus transitions"
                />
              </div>
            }
          />
        )}

        {/* Step 3: Beat Sync */}
        {currentStep === 3 && (
          <div className="rounded-3xl border border-slate-200 bg-white p-6 sm:p-8 shadow-xs space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <h2 className="text-lg font-black text-slate-900">
                  Librosa Rhythm &amp; Beat Analysis
                </h2>
                <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
                  Detects BPM, beat timestamps, and chorus drops so every cut snaps to the music.
                </p>
              </div>
              <button
                type="button"
                disabled={isAnalyzing || !songUrl}
                onClick={() => void handleAnalyzeSong()}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-violet-700 hover:bg-violet-800 disabled:opacity-50 text-white text-xs font-black cursor-pointer shadow-xs"
              >
                {isAnalyzing ? (
                  <Loader2 size={14} className="animate-spin" />
                ) : (
                  <Sparkles size={14} />
                )}
                <span>{songAnalysis ? "Re-Analyze Song" : "Analyze Song Beats"}</span>
              </button>
            </div>

            {songAnalysis ? (
              <div className="space-y-5">
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
                    <div className="text-[10px] font-bold uppercase text-slate-500">Tempo</div>
                    <div className="text-2xl font-black text-slate-900 mt-1">
                      {songAnalysis.bpm} <span className="text-xs font-bold text-slate-500">BPM</span>
                    </div>
                  </div>
                  <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
                    <div className="text-[10px] font-bold uppercase text-slate-500">Duration</div>
                    <div className="text-2xl font-black text-slate-900 mt-1">
                      {Math.round(songAnalysis.durationSec)}s
                    </div>
                  </div>
                  <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
                    <div className="text-[10px] font-bold uppercase text-slate-500">Detected Beats</div>
                    <div className="text-2xl font-black text-violet-700 mt-1">
                      {songAnalysis.beatTimesSec.length}
                    </div>
                  </div>
                  <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
                    <div className="text-[10px] font-bold uppercase text-slate-500">Energy Peaks</div>
                    <div className="text-2xl font-black text-orange-600 mt-1">
                      {(songAnalysis.energyPeaksSec || []).length}
                    </div>
                  </div>
                </div>

                {/* Simple visual beat timeline bar */}
                <div className="rounded-2xl border border-slate-200 bg-slate-950 p-4 space-y-2">
                  <div className="flex items-center justify-between text-[11px] font-bold text-slate-300">
                    <span>Beat &amp; Chorus Timeline</span>
                    <span>{plannedTimeline.length} planned cuts ({pace})</span>
                  </div>
                  <div className="relative h-12 rounded-xl bg-slate-900 overflow-hidden border border-slate-800">
                    {songAnalysis.beatTimesSec.slice(0, 120).map((t, idx) => {
                      const pct = Math.min(99.5, (t / Math.max(1, songAnalysis.durationSec)) * 100);
                      return (
                        <div
                          key={`b-${idx}`}
                          style={{ left: `${pct}%` }}
                          className="absolute top-3 bottom-3 w-px bg-violet-400/50"
                        />
                      );
                    })}
                    {(songAnalysis.energyPeaksSec || []).slice(0, 40).map((t, idx) => {
                      const pct = Math.min(99.5, (t / Math.max(1, songAnalysis.durationSec)) * 100);
                      return (
                        <div
                          key={`p-${idx}`}
                          style={{ left: `${pct}%` }}
                          className="absolute top-1 bottom-1 w-0.5 bg-orange-500"
                        />
                      );
                    })}
                  </div>
                  <div className="flex items-center gap-4 text-[10px] text-slate-400">
                    <span className="inline-flex items-center gap-1">
                      <span className="h-2 w-2 rounded-full bg-violet-400" /> Beats
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <span className="h-2 w-2 rounded-full bg-orange-500" /> Chorus / Energy Peaks
                    </span>
                  </div>
                </div>
              </div>
            ) : (
              <div className="rounded-2xl border-2 border-dashed border-slate-200 py-14 px-6 text-center">
                <Activity className="mx-auto text-violet-500 mb-2" size={28} />
                <p className="text-sm font-bold text-slate-800">
                  Click &ldquo;Analyze Song Beats&rdquo; to map your music rhythm
                </p>
                <p className="text-xs text-slate-500 mt-1">
                  If you skip analysis, a clean fallback rhythm plan will be used during render.
                </p>
              </div>
            )}
          </div>
        )}

        {/* Step 4: Preview & Export */}
        {currentStep === 4 && (
          <SplitWorkspaceLayout
            ratio="7/5"
            left={
              <div className="space-y-5">
                {/* Preflight Check */}
                <div
                  className={`rounded-2xl border p-4 flex items-start gap-3 ${
                    weddingPreflight.passed
                      ? "bg-emerald-50/70 border-emerald-200"
                      : "bg-amber-50/70 border-amber-200"
                  }`}
                >
                  {weddingPreflight.passed ? (
                    <CheckCircle2 className="text-emerald-600 shrink-0 mt-0.5" size={18} />
                  ) : (
                    <AlertCircle className="text-amber-600 shrink-0 mt-0.5" size={18} />
                  )}
                  <div className="text-xs space-y-1">
                    <div className="font-black text-slate-900">
                      Pre-Render Check: {weddingPreflight.passed ? "Ready to Export" : "Needs Attention"}
                    </div>
                    {weddingPreflight.blockers.length === 0 && weddingPreflight.warnings.length === 0 ? (
                      <p className="text-slate-600">
                        All wedding clips and soundtrack are verified and ready for FFmpeg assembly.
                      </p>
                    ) : (
                      <ul className="list-disc pl-4 text-slate-700 space-y-0.5">
                        {[...weddingPreflight.blockers, ...weddingPreflight.warnings].map((issue, idx) => (
                          <li key={idx}>{issue.message}</li>
                        ))}
                      </ul>
                    )}
                  </div>
                </div>

                {/* Planned Clip Strip */}
                <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-xs space-y-3">
                  <div className="flex items-center justify-between">
                    <h2 className="text-base font-black text-slate-900">
                      Beat-Synced Clip Sequence ({plannedTimeline.length || readyClipCount})
                    </h2>
                    <span className="text-[11px] font-bold text-slate-500 capitalize">
                      {pace} · {colorGrade}
                    </span>
                  </div>
                  <div className="space-y-2 max-h-80 overflow-y-auto pr-1">
                    {(plannedTimeline.length > 0
                      ? plannedTimeline.map((item, idx) => ({
                          key: `${item.id}-${idx}`,
                          label: item.label || `Clip ${idx + 1}`,
                          meta: `${item.durationSec.toFixed(1)}s · ${item.transition}`,
                        }))
                      : clips
                          .filter((c) => c.status === "ready")
                          .map((c) => ({
                            key: c.id,
                            label: c.label,
                            meta: "auto beat-fit",
                          }))
                    ).map((row, idx) => (
                      <div
                        key={row.key}
                        className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-2 text-xs"
                      >
                        <span className="font-bold text-slate-800 truncate">
                          #{idx + 1} {row.label}
                        </span>
                        <span className="font-mono text-[11px] text-slate-500 shrink-0">
                          {row.meta}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            }
            right={
              <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-xs space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-black text-slate-900">Render Summary</h3>
                  <span className="text-[10px] font-black px-2.5 py-0.5 rounded-full border bg-sky-50 text-sky-700 border-sky-200">
                    Google Cloud Run
                  </span>
                </div>

                {/* Aspect ratio visual frame */}
                <div className="rounded-2xl bg-slate-950 p-4 flex items-center justify-center">
                  <div className="rounded-xl bg-gradient-to-br from-slate-800 to-slate-900 border border-slate-700 flex flex-col items-center justify-center text-center p-4 w-full aspect-video">
                    {outputMp4Url ? (
                      <video
                        src={outputMp4Url}
                        controls
                        className="w-full h-full object-cover rounded-lg"
                      />
                    ) : (
                      <>
                        <Play className="text-orange-500 mb-2" size={28} />
                        <div className="text-xs font-black text-white">
                          {coupleTitle || "Wedding Highlight"}
                        </div>
                        <div className="text-[10px] text-slate-400 mt-0.5">
                          {aspectRatio} · {colorGrade} · {readyClipCount} clips
                        </div>
                      </>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div className="rounded-xl bg-slate-50 border border-slate-200 px-3 py-2">
                    <span className="text-slate-500 block text-[10px] font-bold">Format</span>
                    <span className="font-black text-slate-900">{aspectRatio}</span>
                  </div>
                  <div className="rounded-xl bg-slate-50 border border-slate-200 px-3 py-2">
                    <span className="text-slate-500 block text-[10px] font-bold">Music Source</span>
                    <span className="font-black text-slate-900">{musicOrigin}</span>
                  </div>
                </div>

                {renderError && (
                  <div className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700 font-medium">
                    {renderError}
                  </div>
                )}

                {outputMp4Url ? (
                  <a
                    href={outputMp4Url}
                    download
                    className="w-full inline-flex items-center justify-center gap-2 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-black shadow-xs"
                  >
                    <Download size={16} />
                    <span>Download Highlight MP4</span>
                  </a>
                ) : (
                  <button
                    type="button"
                    disabled={isRendering || !weddingPreflight.passed}
                    onClick={() => void handleStartRender()}
                    className="w-full inline-flex items-center justify-center gap-2 py-3 rounded-xl bg-orange-600 hover:bg-orange-700 disabled:opacity-50 text-white text-sm font-black cursor-pointer shadow-xs"
                  >
                    {isRendering ? (
                      <Loader2 size={16} className="animate-spin" />
                    ) : (
                      <Zap size={16} />
                    )}
                    <span>{isRendering ? "Rendering Wedding Video..." : "Render Wedding MP4"}</span>
                  </button>
                )}
              </div>
            }
          />
        )}
      </div>

      <StudioBottomBar
        steps={WEDDING_STEPS}
        currentStep={currentStep}
        onBack={() => setCurrentStep((s) => Math.max(0, s - 1))}
        onNext={() => setCurrentStep((s) => Math.min(WEDDING_STEPS.length - 1, s + 1))}
        onGenerate={() => void handleStartRender()}
        generateLabel="Render Wedding MP4"
        generateDisabled={isRendering || !weddingPreflight.passed}
        isGenerating={isRendering}
        leftContent={
          <span className="text-xs font-bold text-slate-600">
            {readyClipCount} clips · 16:9 · Google Cloud Run
          </span>
        }
      />
    </div>
  );
}
