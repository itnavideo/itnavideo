/**
 * 16:9 Faceless Video Catalog — Creator Style Bundles & Caption Extensions
 */

export interface RecommendedBackgroundOption {
  value: string;
  name: string;
  preview: string;
  isDark?: boolean;
}

// ── 1-Click Creator-Inspired Style Bundles (Font + Subtitle + Optional Background Recommendations) ──
// Selecting a bundle applies font/subtitle/audio defaults and RECOMMENDS background colors
// without forcing or overwriting the user's chosen background canvas.
export interface CreatorStyleBundle {
  id: string;
  name: string;
  inspiredBy: string;
  creatorHandle?: string;
  avatarUrl?: string;
  featured?: boolean;
  tag: string;
  desc: string;
  /** Font family applied to the video titles and body text */
  fontFamily: string;
  /** Legacy primary background reference (never auto-applied) */
  backgroundTheme: string;
  /** Optional recommended background colors shown as suggestions */
  recommendedBackgrounds: RecommendedBackgroundOption[];
  /** Subtitle pill style — applied ONLY when the user has captions enabled */
  subtitleStyle: string;
  /** Optional creator-level audio/caption/motion defaults for 1-click Creators flow */
  showCaptions?: boolean;
  captionAnimationStyle?: "mrbeast" | "handwriting" | "bouncy" | "smooth" | "capsule" | "decodingyt";
  bgmEnabled?: boolean;
  bgmVolumePercent?: number;
  enableSfx?: boolean;
  pacingStyle?: "clean" | "dynamic";
  transitionStyle?: "crossfade" | "hard-cut";
  accentColor?: string;
  previewBg: string;
  previewText: string;
  previewAccent: string;
  accentColors: [string, string, string];
  previewHeadline: string;
  previewSubline: string;
  previewCallout: string;
}

export const CREATOR_STYLE_BUNDLES: CreatorStyleBundle[] = [
  {
    id: "ali-abdaal",
    name: "Ali Abdaal",
    inspiredBy: "YouTube Creator",
    creatorHandle: "@aliabdaal",
    avatarUrl: "https://res.cloudinary.com/dhouh9idx/image/upload/v1795673159/ali_abdaal_uodbfo.jpg",
    featured: true,
    tag: "",
    desc: "",
    fontFamily: "Lora",
    backgroundTheme: "solid-cream",
    recommendedBackgrounds: [
      { value: "#FAF6F2", name: "Warm Cream", preview: "#FAF6F2", isDark: false },
      { value: "#FFFFFF", name: "Pure White", preview: "#FFFFFF", isDark: false },
      { value: "#1E293B", name: "Deep Slate", preview: "#1E293B", isDark: true },
    ],
    subtitleStyle: "clean-minimal-pill",
    showCaptions: true,
    captionAnimationStyle: "smooth",
    bgmEnabled: true,
    bgmVolumePercent: 12,
    enableSfx: true,
    pacingStyle: "clean",
    transitionStyle: "crossfade",
    accentColor: "#9A3412",
    previewBg: "#FAF6F2",
    previewText: "#141414",
    previewAccent: "#FB923C",
    accentColors: ["#FAF6F2", "#FB923C", "#141414"],
    previewHeadline: "Corporate restructuring",
    previewSubline: "AI automates your job",
    previewCallout: "Reason 1",
  },
  {
    id: "sara-finance",
    name: "Sara Finance",
    inspiredBy: "YouTube Creator",
    creatorHandle: "@sarafinance",
    avatarUrl: "https://res.cloudinary.com/dhouh9idx/image/upload/v1795673158/sara_finance_d52i6w.jpg",
    featured: true,
    tag: "",
    desc: "",
    fontFamily: "Montserrat",
    backgroundTheme: "#2563EB",
    recommendedBackgrounds: [
      { value: "#2563EB", name: "Cobalt Blue", preview: "#2563EB", isDark: true },
      { value: "#7C3AED", name: "Deep Violet", preview: "#7C3AED", isDark: true },
      { value: "#000000", name: "Pure Black", preview: "#000000", isDark: true },
    ],
    subtitleStyle: "box-highlight",
    showCaptions: true,
    captionAnimationStyle: "bouncy",
    bgmEnabled: true,
    bgmVolumePercent: 14,
    enableSfx: true,
    pacingStyle: "dynamic",
    transitionStyle: "hard-cut",
    accentColor: "#FFF000",
    previewBg: "#3B1FD4",
    previewText: "#FFFFFF",
    previewAccent: "#FFF000",
    accentColors: ["#3B1FD4", "#FFF000", "#FFFFFF"],
    previewHeadline: "INTERACTIVE SPREADSHEETS",
    previewSubline: "HELP PEOPLE SOLVE EVERYDAY",
    previewCallout: "",
  },
];

export const FACELESS_STYLE_PRESETS: CreatorStyleBundle[] = [
  {
    id: "editorial-documentary",
    name: "Editorial Documentary",
    inspiredBy: "Faceless Preset",
    featured: true,
    tag: "Documentary",
    desc: "Warm editorial serif typography with calm crossfades and clean minimal captions.",
    fontFamily: "Lora",
    backgroundTheme: "solid-cream",
    recommendedBackgrounds: [
      { value: "#FAF6F2", name: "Warm Cream", preview: "#FAF6F2", isDark: false },
      { value: "#FFFFFF", name: "Pure White", preview: "#FFFFFF", isDark: false },
      { value: "#1E293B", name: "Deep Slate", preview: "#1E293B", isDark: true },
    ],
    subtitleStyle: "clean-minimal-pill",
    showCaptions: true,
    captionAnimationStyle: "smooth",
    bgmEnabled: true,
    bgmVolumePercent: 12,
    enableSfx: true,
    pacingStyle: "clean",
    transitionStyle: "crossfade",
    accentColor: "#9A3412",
    previewBg: "#FAF6F2",
    previewText: "#141414",
    previewAccent: "#EA580C",
    accentColors: ["#FAF6F2", "#EA580C", "#141414"],
    previewHeadline: "The hidden pattern",
    previewSubline: "Why small shifts compound",
    previewCallout: "Chapter 01",
  },
  {
    id: "dark-saas-explainer",
    name: "Dark SaaS Explainer",
    inspiredBy: "Faceless Preset",
    featured: true,
    tag: "Tech & SaaS",
    desc: "High-contrast dark canvas with Plus Jakarta Sans and crisp motion graphics.",
    fontFamily: "Plus Jakarta Sans",
    backgroundTheme: "solid-black",
    recommendedBackgrounds: [
      { value: "#0F172A", name: "Midnight Slate", preview: "#0F172A", isDark: true },
      { value: "#000000", name: "Pure Black", preview: "#000000", isDark: true },
      { value: "#1E1B4B", name: "Deep Indigo", preview: "#1E1B4B", isDark: true },
    ],
    subtitleStyle: "glow-viral",
    showCaptions: true,
    captionAnimationStyle: "smooth",
    bgmEnabled: true,
    bgmVolumePercent: 12,
    enableSfx: true,
    pacingStyle: "clean",
    transitionStyle: "crossfade",
    accentColor: "#38BDF8",
    previewBg: "#0F172A",
    previewText: "#F8FAFC",
    previewAccent: "#38BDF8",
    accentColors: ["#0F172A", "#38BDF8", "#F8FAFC"],
    previewHeadline: "Ship 10x faster",
    previewSubline: "Automated workflows at scale",
    previewCallout: "System",
  },
  {
    id: "finance-breakdown",
    name: "Finance Breakdown",
    inspiredBy: "Faceless Preset",
    featured: true,
    tag: "Finance & Data",
    desc: "Bold Montserrat numbers, dynamic pacing, and high-retention box-highlight captions.",
    fontFamily: "Montserrat",
    backgroundTheme: "#0F172A",
    recommendedBackgrounds: [
      { value: "#0F172A", name: "Midnight Slate", preview: "#0F172A", isDark: true },
      { value: "#2563EB", name: "Cobalt Blue", preview: "#2563EB", isDark: true },
      { value: "#FFFFFF", name: "Pure White", preview: "#FFFFFF", isDark: false },
    ],
    subtitleStyle: "box-highlight",
    showCaptions: true,
    captionAnimationStyle: "bouncy",
    bgmEnabled: true,
    bgmVolumePercent: 14,
    enableSfx: true,
    pacingStyle: "dynamic",
    transitionStyle: "hard-cut",
    accentColor: "#10B981",
    previewBg: "#0F172A",
    previewText: "#FFFFFF",
    previewAccent: "#10B981",
    accentColors: ["#0F172A", "#10B981", "#FFFFFF"],
    previewHeadline: "$10,000 → $100,000",
    previewSubline: "Compounding math explained",
    previewCallout: "+42%",
  },
  {
    id: "minimal-whiteboard",
    name: "Minimal Whiteboard",
    inspiredBy: "Faceless Preset",
    featured: true,
    tag: "Education",
    desc: "Clean white canvas with Inter readability, balanced ducking, and clear diagrams.",
    fontFamily: "Inter",
    backgroundTheme: "solid-white",
    recommendedBackgrounds: [
      { value: "#FFFFFF", name: "Pure White", preview: "#FFFFFF", isDark: false },
      { value: "#F8FAFC", name: "Soft Paper", preview: "#F8FAFC", isDark: false },
    ],
    subtitleStyle: "clean-minimal-pill",
    showCaptions: true,
    captionAnimationStyle: "smooth",
    bgmEnabled: true,
    bgmVolumePercent: 10,
    enableSfx: true,
    pacingStyle: "clean",
    transitionStyle: "crossfade",
    accentColor: "#EA580C",
    previewBg: "#FFFFFF",
    previewText: "#0F172A",
    previewAccent: "#EA580C",
    accentColors: ["#FFFFFF", "#EA580C", "#0F172A"],
    previewHeadline: "3 Steps to Mastery",
    previewSubline: "Visual breakdown without clutter",
    previewCallout: "Step 01",
  },
];

  // Background palettes, swatches, and luminance helpers centralized in:
// Visual Library/engine/backgrounds/backgroundColors.ts
// UI picker component: Visual Library/ui/VideoBackgroundColorPicker.tsx

export const GITHUB_REMOTION_CAPTION_STYLES = [
  { id: 'Flame Gradient', name: 'Flame Gradient', color: '#ff5722', fontFamily: 'Inter, system-ui, sans-serif', category: 'Kinetic', badge: 'GitHub Pro', desc: 'Animated fiery gradient sweep with warm drop glow' },
  { id: 'Spectrum Shift', name: 'Spectrum Shift', color: '#06b6d4', fontFamily: 'Inter, system-ui, sans-serif', category: 'Modern', badge: 'GitHub Pro', desc: 'Continuous HSL spectrum shift with crisp neon shadow' },
  { id: 'Chromatic Depth', name: 'Chromatic Depth', color: '#ff3158', fontFamily: 'Inter, system-ui, sans-serif', category: 'Viral', badge: 'GitHub Pro', desc: 'RGB chromatic split depth effect for high retention' },
  { id: 'Typewriter Reveal', name: 'Typewriter Reveal', color: '#facc15', fontFamily: 'ui-monospace, SFMono-Regular, monospace', category: 'Creative', badge: 'GitHub Pro', desc: 'Smooth clip-path monospace typewriter reveal' },
  { id: 'Letter Wave', name: 'Letter Wave', color: '#8b5cf6', fontFamily: 'Inter, system-ui, sans-serif', category: 'Kinetic', badge: 'GitHub Pro', desc: 'Fluid per-character sine wave bounce animation' },
  { id: 'Soft Focus', name: 'Soft Focus', color: '#e2e8f0', fontFamily: 'Georgia, serif', category: 'Editorial', badge: 'GitHub Pro', desc: 'Cinematic editorial serif with focus-pull reveal' },
];
