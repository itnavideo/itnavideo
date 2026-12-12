/**
 * 9:16 Faceless Shorts Catalog — Brand Kits & Canvas Themes
 * Centralized in Visual Library/engine/9x16/ so FacelessShortsStudio.tsx stays focused on workflow state.
 */

export interface FacelessBrandKit {
  id: string;
  name: string;
  creatorHandle: string;
  subtitleStyle: string;
  captionPosition: "bottom" | "center" | "top";
  captionAnimationStyle: "mrbeast" | "handwriting" | "bouncy" | "smooth" | "capsule" | "decodingyt";
  backgroundTheme: string;
  selectedBgmId: string;
  bgmVolume: number;
  enableSfx: boolean;
  denoiseVoice: boolean;
  isDefault?: boolean;
}

export const PREBUILT_BRAND_KITS: FacelessBrandKit[] = [
  {
    id: "kit-viral-beast",
    name: "Viral Beast",
    creatorHandle: "@creator",
    subtitleStyle: "mrbeast",
    captionPosition: "bottom",
    captionAnimationStyle: "bouncy",
    backgroundTheme: "solid-slate",
    selectedBgmId: "parasail",
    bgmVolume: 0.12,
    enableSfx: true,
    denoiseVoice: true,
    isDefault: false,
  },
  {
    id: "kit-docu-essay",
    name: "Docu Essay",
    creatorHandle: "@documentary",
    subtitleStyle: "vox-docu",
    captionPosition: "bottom",
    captionAnimationStyle: "smooth",
    backgroundTheme: "solid-cream",
    selectedBgmId: "19th-floor",
    bgmVolume: 0.10,
    enableSfx: true,
    denoiseVoice: true,
    isDefault: false,
  },
  {
    id: "kit-tech-glow",
    name: "Tech Alpha",
    creatorHandle: "@tech_insider",
    subtitleStyle: "neon-pulse",
    captionPosition: "bottom",
    captionAnimationStyle: "smooth",
    backgroundTheme: "neon-twilight",
    selectedBgmId: "dutty-vibe",
    bgmVolume: 0.14,
    enableSfx: true,
    denoiseVoice: true,
    isDefault: false,
  },
];

export interface FacelessCanvasTheme {
  id: string;
  name: string;
  tag: string;
  niche: string;
  description: string;
  bgHex: string;
  textColor: string;
  accentColor: string;
  isDark: boolean;
  borderPreview: string;
}

export const FACELESS_CANVAS_THEMES: FacelessCanvasTheme[] = [
  {
    id: "solid-white",
    name: "Light",
    tag: "Clean Studio",
    niche: "Productivity, Habits, Mindset & Health",
    description: "Crisp studio white (#FAFAFA) with subtle micro-dot grid. Clean, bright, and effortless reading.",
    bgHex: "#FAFAFA",
    textColor: "#0F172A",
    accentColor: "#FF5722",
    isDark: false,
    borderPreview: "border-slate-300",
  },
  {
    id: "solid-slate",
    name: "Dark",
    tag: "Obsidian Slate",
    niche: "Finance, Crypto, Crime & Mystery",
    description: "Deep obsidian slate (#0F172A) with crisp white text. Serious, cinematic, and authoritative high contrast.",
    bgHex: "#0F172A",
    textColor: "#FFFFFF",
    accentColor: "#10B981",
    isDark: true,
    borderPreview: "border-slate-800",
  },
  {
    id: "neon-twilight",
    name: "Neon",
    tag: "Cyber Glow",
    niche: "Tech, AI, Coding & Viral Trends",
    description: "Cyberpunk abyss with electric cyan & violet ambient glow. High energy aesthetic for modern hooks.",
    bgHex: "#05050A",
    textColor: "#FFFFFF",
    accentColor: "#06B6D4",
    isDark: true,
    borderPreview: "border-cyan-500/40",
  },
  {
    id: "solid-cream",
    name: "Paper",
    tag: "Vintage Kraft",
    niche: "Books, History & Storytelling",
    description: "Warm textured parchment (#FAF8F5) with deep charcoal ink. Editorial magazine storytelling look.",
    bgHex: "#FAF8F5",
    textColor: "#1C1917",
    accentColor: "#B45309",
    isDark: false,
    borderPreview: "border-amber-200",
  },
];

