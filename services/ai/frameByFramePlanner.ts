/**
 * Frame-by-Frame Planner & Multi-Direction Style Preview Engine
 *
 * Breaks down every scene into exact frame ranges and second-by-second
 * visual + audio cues (e.g., light ripple + audio drop on focus/headphone moments),
 * generates representative preview frame timestamps, and provides 3 clean
 * style directions when initial previews feel too red or visually cluttered.
 */

export interface FrameBeatEvent {
  id: string;
  sceneNumber: number;
  startFrame: number;
  endFrame: number;
  startSec: number;
  endSec: number;
  beatLabel: string;
  visualAction: "light-ripple" | "zoom-punch" | "highlight-reveal" | "j-cut-lead" | "clean-hold";
  audioCue: string;
  audioDuckDb: number;
}

export interface StyleDirectionOption {
  id: "clean-editorial" | "calm-monochrome" | "cinema-focus";
  label: string;
  reason: string;
  backgroundTheme: string;
  canvasTexture: "solid" | "paper" | "dot-grid" | "vignette";
  transitionStyle: "crossfade" | "blur-dissolve" | "slide-push";
  previewSwatches: [string, string, string]; // [60% bg, 30% surface, 10% accent]
}

export interface FrameByFramePlanResult {
  beats: FrameBeatEvent[];
  previewSampleFrames: Array<{ label: string; frame: number; sec: number; sceneNumber: number }>;
  clutterOrRedWarning: string | null;
  styleDirections: StyleDirectionOption[];
}

export const THREE_STYLE_DIRECTIONS: StyleDirectionOption[] = [
  {
    id: "clean-editorial",
    label: "1. Clean Editorial",
    reason: "Replaces harsh reds with warm cream, deep slate ink, and generous negative space.",
    backgroundTheme: "solid-cream",
    canvasTexture: "paper",
    transitionStyle: "crossfade",
    previewSwatches: ["#FAF6F2", "#FFFFFF", "#9A3412"],
  },
  {
    id: "calm-monochrome",
    label: "2. Calm Monochrome",
    reason: "Zero-red crisp slate & sky palette built to eliminate visual clutter on dense scenes.",
    backgroundTheme: "studio-white",
    canvasTexture: "dot-grid",
    transitionStyle: "blur-dissolve",
    previewSwatches: ["#F8FAFC", "#E2E8F0", "#0284C7"],
  },
  {
    id: "cinema-focus",
    label: "3. Cinema Focus",
    reason: "Deep obsidian canvas with subtle emerald accents for high-contrast documentary focus.",
    backgroundTheme: "obsidian",
    canvasTexture: "vignette",
    transitionStyle: "slide-push",
    previewSwatches: ["#090D16", "#111827", "#10B981"],
  },
];

const AUDIO_DROP_RE = /\b(headphone|headphones|quiet|silence|silent|drop|focus|pause|listen|calm)\b/i;

export function buildFrameByFramePlan(
  scenes: Array<{
    sceneNumber?: number;
    heading?: string;
    duration?: number;
    narrationSegment?: { text?: string; startSeconds?: number; endSeconds?: number };
    visualStartFrame?: number;
    visualEndFrame?: number;
    bulletItems?: unknown[];
    steps?: unknown[];
  }>,
  fps: number = 30,
  sfxEvents: Array<{ startFrame: number; sfxType?: string }> = [],
  currentBackgroundTheme: string = ""
): FrameByFramePlanResult {
  const beats: FrameBeatEvent[] = [];
  const previewSampleFrames: FrameByFramePlanResult["previewSampleFrames"] = [];
  let cursorFrame = 0;
  let denseSceneCount = 0;

  for (let idx = 0; idx < scenes.length; idx++) {
    const sc = scenes[idx];
    const sceneNum = Number(sc.sceneNumber || idx + 1);
    const durSec = Math.max(1, Number(sc.duration || 4));
    const startFrame = Number.isFinite(sc.visualStartFrame)
      ? Math.max(0, Math.round(Number(sc.visualStartFrame)))
      : cursorFrame;
    const endFrame = Number.isFinite(sc.visualEndFrame)
      ? Math.max(startFrame + 24, Math.round(Number(sc.visualEndFrame)))
      : startFrame + Math.round(durSec * fps);
    cursorFrame = endFrame;

    const narration = String(sc.narrationSegment?.text || sc.heading || "");
    const hasAudioDropCue = AUDIO_DROP_RE.test(narration);
    const matchedSfx = sfxEvents.find(
      (ev) => ev.startFrame >= startFrame - 12 && ev.startFrame <= endFrame
    );

    if ((Array.isArray(sc.bulletItems) && sc.bulletItems.length >= 4) || (Array.isArray(sc.steps) && sc.steps.length >= 4)) {
      denseSceneCount++;
    }

    // Break scene into entry, midpoint focus, and exit-anticipation frame beats
    const midFrame = Math.round((startFrame + endFrame) / 2);

    const cutStyle = (sc as { cutStyle?: string }).cutStyle;
    beats.push({
      id: `beat-${sceneNum}-entry`,
      sceneNumber: sceneNum,
      startFrame,
      endFrame: midFrame,
      startSec: Number((startFrame / fps).toFixed(2)),
      endSec: Number((midFrame / fps).toFixed(2)),
      beatLabel: hasAudioDropCue
        ? "Focus Drop + Light Ripple"
        : idx === 0
          ? "Hook Entry + Scale Settle"
          : cutStyle === "l-cut"
            ? "L-Cut Entry (Audio Trails +0.3s)"
            : "J-Cut Entry (Audio Leads -0.3s)",
      visualAction: hasAudioDropCue ? "light-ripple" : idx === 0 ? "zoom-punch" : "j-cut-lead",
      audioCue: hasAudioDropCue ? "audio-drop + light-ripple" : matchedSfx?.sfxType || "clean-cut",
      audioDuckDb: hasAudioDropCue ? -18 : -12,
    });

    beats.push({
      id: `beat-${sceneNum}-focus`,
      sceneNumber: sceneNum,
      startFrame: midFrame,
      endFrame,
      startSec: Number((midFrame / fps).toFixed(2)),
      endSec: Number((endFrame / fps).toFixed(2)),
      beatLabel: "Key Highlight Hold & L-Cut Tail",
      visualAction: "highlight-reveal",
      audioCue: "voiceover-lead",
      audioDuckDb: -12,
    });

    if (idx === 0 || idx === Math.floor(scenes.length / 2) || idx === scenes.length - 1) {
      previewSampleFrames.push({
        label: idx === 0 ? "Hook Frame" : idx === scenes.length - 1 ? "Outro Frame" : "Midpoint Frame",
        frame: Math.min(endFrame - 1, startFrame + Math.round(fps * 0.6)),
        sec: Number(((startFrame + Math.round(fps * 0.6)) / fps).toFixed(1)),
        sceneNumber: sceneNum,
      });
    }
  }

  const isTooRed = /red|orange|crimson|coral|sunset/i.test(currentBackgroundTheme);
  const clutterOrRedWarning =
    isTooRed && denseSceneCount > 0
      ? "Initial preview uses intense warm/red tones with dense layouts — test one of the 3 cleaner directions below."
      : isTooRed
        ? "Warm/red theme detected — compare Clean Editorial or Calm Monochrome before full export."
        : denseSceneCount >= 2
          ? `${denseSceneCount} dense scenes detected — try Calm Monochrome or Clean Editorial for extra breathing room.`
          : null;

  return {
    beats,
    previewSampleFrames,
    clutterOrRedWarning,
    styleDirections: THREE_STYLE_DIRECTIONS,
  };
}
