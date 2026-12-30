"use client";

import { useState, useMemo, useEffect, useCallback, useRef, Suspense } from "react";
import Link from "next/link";
import dynamic from "next/dynamic";
import { useRouter, useSearchParams } from "next/navigation";
import BrandLogo from "@/components/brand/BrandLogo";
import { useAuth } from "@/components/auth/AuthContext";
import { getAuthHeaders } from "@/lib/auth/getAuthHeaders";
import DashboardSidebar, { type DashboardTab } from "@/components/dashboard/DashboardSidebar";
import Studio3DIcon from "@/components/dashboard/Studio3DIcons";
import type { UnifiedToolModalData } from "@/components/dashboard/shared/FormatSelectorModal";

const DemoPreviewModal = dynamic(() => import("@/components/dashboard/DemoPreviewModal"), { ssr: false });
const WelcomeModal = dynamic(() => import("@/components/auth/WelcomeModal"), { ssr: false });
const SupportModal = dynamic(() => import("@/components/dashboard/SupportModal"), { ssr: false });
const PhoneQrDownloadModal = dynamic(() => import("@/components/dashboard/PhoneQRScanVideo"), { ssr: false });
const FormatSelectorModal = dynamic(() => import("@/components/dashboard/shared/FormatSelectorModal"), { ssr: false });
const GeneratedVideosTab = dynamic(() => import("@/components/dashboard/GeneratedVideosTab"), {
  ssr: false,
  loading: () => (
    <div className="space-y-4 py-6">
      <div className="h-8 w-48 rounded-lg bg-slate-100 animate-pulse" />
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        <div className="h-44 rounded-2xl bg-slate-100 animate-pulse" />
        <div className="h-44 rounded-2xl bg-slate-100 animate-pulse" />
        <div className="h-44 rounded-2xl bg-slate-100 animate-pulse" />
      </div>
    </div>
  ),
});
const AnnouncementsTab = dynamic(() => import("@/components/dashboard/AnnouncementsTab"), {
  ssr: false,
  loading: () => (
    <div className="space-y-3 py-6">
      <div className="h-24 rounded-2xl bg-slate-100 animate-pulse" />
      <div className="h-24 rounded-2xl bg-slate-100 animate-pulse" />
    </div>
  ),
});
import { PLATFORM_MODE_CONFIG } from "@/lib/config/platformMode";
import { DailyDownloadBadge } from "@/components/dashboard/DailyDownloadBadge";
import { trackEvent } from "@/components/analytics/PostHogProvider";
import {
  Captions,
  Smartphone,
  Columns,
  PenTool,
  Music2,
  Scissors,
  UserX,
  Search,
  ArrowRight,
  Zap,
  LogOut,
  ChevronDown,
  LayoutGrid,
  Play,
  Film,
  BookOpen,
  Sparkles,
  Subtitles,
  Download,
  ExternalLink,
  QrCode,
  RefreshCw,
  AlertCircle,
  X,
  Video,
  Bell,
  Menu,
  LifeBuoy,
  Clock,
  Check,
  Loader2,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";

export interface VideoToolCard {
  id: string;
  title: string;
  slug: string;
  category: "long" | "social" | "utility";
  aspectRatio: "9:16" | "16:9" | "Audio" | "16:9 & 9:16";
  icon: LucideIcon;
  iconBgClass: string;
  iconColorClass: string;
  description: string;
  badge?: string;
  imageCard?: string;
}

export const DASHBOARD_169_TOOLS: VideoToolCard[] = [
  {
    id: "ai-video-generator",
    title: "AI Video Generator",
    slug: "/dashboard/ai-video-generator",
    category: "long",
    aspectRatio: "16:9",
    icon: Sparkles,
    iconBgClass: "bg-orange-50 border border-orange-200",
    iconColorClass: "text-orange-600",
    description: "Prompt-to-production studio: AI Creative Director, multitrack timeline editor & 1080p cloud render.",
    badge: "Coming Soon",
    imageCard: "https://res.cloudinary.com/dhouh9idx/image/upload/v1794750594/AI_Video_Generator_Studio_j1fbid.png",
  },
  {
    id: "faceless-video",
    title: "Faceless Video",
    slug: "/dashboard/faceless-video",
    category: "long",
    aspectRatio: "16:9",
    icon: UserX,
    iconBgClass: "bg-slate-100 border border-slate-200",
    iconColorClass: "text-slate-700",
    description: "Turn voiceovers & scripts into 16:9 YouTube explainers with AI B-roll & visuals.",
    badge: "Most In-Demand",
    imageCard: "https://res.cloudinary.com/dhouh9idx/image/upload/v1792945592/file_000000004290821180a71f25ad75480e_nztpwe.png",
  },
  {
    id: "youtube-subtitles",
    title: "YouTube Subtitles",
    slug: "/dashboard/youtube-subtitles",
    category: "long",
    aspectRatio: "16:9",
    icon: Subtitles,
    iconBgClass: "bg-emerald-50 border border-emerald-200",
    iconColorClass: "text-emerald-700",
    description: "Generate accurate, styled 16:9 subtitles and captions for YouTube widescreen videos.",
    imageCard: "https://res.cloudinary.com/dhouh9idx/image/upload/v1792946360/youtube_subtitles_generator_who62l.png",
  },
  {
    id: "talking-head-video",
    title: "YouTube Video · Facecam",
    slug: "/dashboard/talking-head-video",
    category: "long",
    aspectRatio: "16:9",
    icon: Video,
    iconBgClass: "bg-orange-50 border border-orange-200",
    iconColorClass: "text-orange-600",
    description: "Auto silence jump-cuts, dynamic camera zoom punch-ins (+12%) & PIP overlay layers.",
    badge: "Auto YouTube Editor",
    imageCard: "https://res.cloudinary.com/dhouh9idx/image/upload/v1793737269/Movies_Money_and_Big_Growth_ucpt53.png",
  },
  {
    id: "screen-recording",
    title: "Screen Recording AI",
    slug: "/dashboard/screen-recording",
    category: "long",
    aspectRatio: "16:9 & 9:16",
    icon: Sparkles,
    iconBgClass: "bg-slate-100 border border-slate-200",
    iconColorClass: "text-slate-700",
    description: "Upload multiple desktop or mobile recordings — AI trims dead air, applies semantic smart zoom & renders.",
    badge: "Coming Soon",
    imageCard: "https://res.cloudinary.com/dhouh9idx/image/upload/v1793737269/Movies_Money_and_Big_Growth_ucpt53.png",
  },
  {
    id: "image-to-video",
    title: "Image to Video AI",
    slug: "/dashboard/image-to-video",
    category: "long",
    aspectRatio: "16:9",
    icon: Sparkles,
    iconBgClass: "bg-slate-100 border border-slate-200",
    iconColorClass: "text-slate-700",
    description: "Transform scripts and photos into cinematic 16:9 storytelling videos with motion pacing.",
    badge: "Parallax Motion",
    imageCard: "https://res.cloudinary.com/dhouh9idx/image/upload/v1792946349/imagetovideoai_w3hyci.jpg",
  },
  {
    id: "book-summary",
    title: "Book Summary Video",
    slug: "/dashboard/book-summary",
    category: "long",
    aspectRatio: "16:9",
    icon: BookOpen,
    iconBgClass: "bg-slate-100 border border-slate-200",
    iconColorClass: "text-slate-700",
    description: "Turn any book narration audio into a captivating 16:9 cinematic summary video.",
    badge: "Cinema Chapters",
    imageCard: "https://res.cloudinary.com/dhouh9idx/image/upload/v1792946358/book_summary_video_zbs4em.png",
  },
  {
    id: "wedding-video",
    title: "Wedding Video Studio",
    slug: "/dashboard/wedding-video",
    category: "long",
    aspectRatio: "16:9",
    icon: Film,
    iconBgClass: "bg-slate-100 border border-slate-200",
    iconColorClass: "text-slate-700",
    description: "Beat-synced wedding highlight films powered by Librosa song analysis & Direct FFmpeg.",
    badge: "Coming Soon",
    imageCard: "/visuals/wedding-video-card.jpg",
  },
];

export const DASHBOARD_916_TOOLS: VideoToolCard[] = [
  {
    id: "faceless-shorts",
    title: "Faceless Shorts",
    slug: "/dashboard/faceless-shorts",
    category: "social",
    aspectRatio: "9:16",
    icon: UserX,
    iconBgClass: "bg-slate-100 border border-slate-200",
    iconColorClass: "text-slate-700",
    description: "Generate automated faceless 9:16 shorts up to 90 seconds with AI B-roll and kinetic captions.",
    badge: "Highly Monetizable",
    imageCard: "https://res.cloudinary.com/dhouh9idx/image/upload/v1792945593/file_00000000806482119547c1b937b7e386_zsrmkb.png",
  },
  {
    id: "auto-caption",
    title: "Auto Caption",
    slug: "/dashboard/auto-caption",
    category: "social",
    aspectRatio: "9:16",
    icon: Captions,
    iconBgClass: "bg-emerald-50 border border-emerald-200",
    iconColorClass: "text-emerald-700",
    description: "Add viral animated captions with word-by-word highlights and emoji accents.",
    imageCard: "https://res.cloudinary.com/dhouh9idx/image/upload/v1792945595/file_00000000df688211bc2231047185512d_ifk1xc.png",
  },
  {
    id: "talking-head-shorts",
    title: "Talking Head Shorts",
    slug: "/dashboard/talking-head-shorts",
    category: "social",
    aspectRatio: "9:16",
    icon: Smartphone,
    iconBgClass: "bg-slate-100 border border-slate-200",
    iconColorClass: "text-slate-700",
    description: "Auto silence jump-cuts, dynamic camera zoom punch-ins (+12%) & PIP overlay layers.",
    badge: "Reels & Shorts Co-Pilot",
    imageCard: "https://res.cloudinary.com/dhouh9idx/image/upload/v1793737273/Enthusiastic_Creator_Explaining_Ideas_nvg1do.png",
  },
  {
    id: "whiteboard-video",
    title: "Whiteboard Animation",
    slug: "/dashboard/whiteboard-video",
    category: "social",
    aspectRatio: "9:16",
    icon: PenTool,
    iconBgClass: "bg-slate-100 border border-slate-200",
    iconColorClass: "text-slate-700",
    description: "Hand-drawn animated whiteboard stickman explainer videos.",
    badge: "Doodle Explainer",
    imageCard: "https://res.cloudinary.com/dhouh9idx/image/upload/v1792950977/file_00000000a8388211b1207dad39960dc7_ahvk9g.png",
  },
  {
    id: "compare-explainer",
    title: "Compare Explainer Video",
    slug: "/dashboard/compare-explainer",
    category: "social",
    aspectRatio: "9:16",
    icon: Columns,
    iconBgClass: "bg-slate-100 border border-slate-200",
    iconColorClass: "text-slate-700",
    description: "Side-by-side versus comparison videos with animated scorebars.",
    badge: "Versus Split",
    imageCard: "https://res.cloudinary.com/dhouh9idx/image/upload/v1792946197/file_0000000035a48208ab4068beb2a66a7d_kctvo9.png",
  },
  {
    id: "long-video-clips",
    title: "Viral Video Clips",
    slug: "/dashboard/long-video-clips",
    category: "social",
    aspectRatio: "9:16",
    icon: Scissors,
    iconBgClass: "bg-slate-100 border border-slate-200",
    iconColorClass: "text-slate-700",
    description: "Turn long videos (up to 2 hours) into 60s viral Shorts in 1 click.",
    badge: "AI Hook Detector",
    imageCard: "https://res.cloudinary.com/dhouh9idx/image/upload/v1792946357/viral_video_clips_rllgec.png",
  },
  {
    id: "long-video-promo",
    title: "Long Video Promo",
    slug: "/dashboard/long-video-promo",
    category: "social",
    aspectRatio: "9:16",
    icon: Film,
    iconBgClass: "bg-slate-100 border border-slate-200",
    iconColorClass: "text-slate-700",
    description: "Turn your long video into a high-converting teaser promo reel for social media.",
    badge: "Teaser Promo",
    imageCard: "https://res.cloudinary.com/dhouh9idx/image/upload/v1792946358/longvideopromo_o0qheb.png",
  },
  {
    id: "split-screen-explainer",
    title: "Split Screen Explainer",
    slug: "/dashboard/split-screen-explainer",
    category: "social",
    aspectRatio: "9:16",
    icon: LayoutGrid,
    iconBgClass: "bg-slate-100 border border-slate-200",
    iconColorClass: "text-slate-700",
    description: "Creator facecam at bottom with kinetic explainer graphics & chapter tracker at top.",
    badge: "Creator Split",
    imageCard: "https://res.cloudinary.com/dhouh9idx/image/upload/v1792945581/file_0000000039948211a5955d513e5d104a_wzrget.png",
  },
];

export const DASHBOARD_UTILITY_TOOLS: VideoToolCard[] = [
  {
    id: "audio-cleaner",
    title: "AI Audio Cleaner & Studio",
    slug: "/dashboard/audio-cleaner",
    category: "utility",
    aspectRatio: "Audio",
    icon: Music2,
    iconBgClass: "bg-slate-100 border border-slate-200",
    iconColorClass: "text-slate-700",
    description: "Remove background noise, hum, and room echo to studio broadcast quality.",
    badge: "Studio Master",
    imageCard: "https://res.cloudinary.com/dhouh9idx/image/upload/v1792946356/audio_cleaner_pipcxj.png",
  },
];

const ALL_TOOLS: VideoToolCard[] = [
  ...DASHBOARD_169_TOOLS,
  ...DASHBOARD_916_TOOLS,
  ...DASHBOARD_UTILITY_TOOLS,
];

const TOOL_BY_ID = new Map<string, VideoToolCard>(ALL_TOOLS.map((t) => [t.id, t]));

type DirectoryCategoryId =
  | "all"
  | "widescreen"
  | "vertical"
  | "audio"
  | "upcoming";

interface DirectorySection {
  id: Exclude<DirectoryCategoryId, "all">;
  label: string;
  subtitle: string;
  divider?: "16:9" | "9:16";
  toolIds: string[];
}

const DIRECTORY_SECTIONS: DirectorySection[] = [
  {
    id: "widescreen",
    label: "16:9 Widescreen Studios",
    subtitle: "Horizontal 1920×1080 studios for YouTube, explainers, and courses",
    divider: "16:9",
    toolIds: [
      "faceless-video",
      "talking-head-video",
      "youtube-subtitles",
      "image-to-video",
      "book-summary",
    ],
  },
  {
    id: "vertical",
    label: "9:16 Vertical Shorts & Reels",
    subtitle: "Vertical 1080×1920 studios for YouTube Shorts, Instagram Reels & TikTok",
    divider: "9:16",
    toolIds: [
      "faceless-shorts",
      "talking-head-shorts",
      "auto-caption",
      "long-video-clips",
      "long-video-promo",
      "whiteboard-video",
      "compare-explainer",
      "split-screen-explainer",
    ],
  },
  {
    id: "audio",
    label: "Audio Studio",
    subtitle: "Broadcast voice cleanup and noise removal",
    toolIds: ["audio-cleaner"],
  },
  {
    id: "upcoming",
    label: "Upcoming Soon",
    subtitle: "Future studios currently in development (not yet available)",
    toolIds: [
      "screen-recording",
      "wedding-video",
      "ai-video-generator",
    ],
  },
];

function FormatVisualDivider({ variant }: { variant: "16:9" | "9:16" }) {
  if (variant === "16:9") {
    return (
      <div className="pb-4 pt-2 animate-dashboard-enter">
        <div className="flex items-center justify-center gap-4">
          <div className="hidden sm:block h-px flex-1 bg-gradient-to-r from-transparent via-amber-300/70 to-amber-400/80" />
          <div className="group/divider flex flex-col items-center text-center px-1 sm:px-2 max-w-full">
            <div className="relative flex flex-col items-center">
              <div className="hidden md:flex items-center gap-1.5 absolute -left-44 top-20 text-orange-600 transition-transform duration-200 ease-out group-hover/divider:translate-x-0.5 motion-reduce:transition-none">
                <span
                  style={{ fontFamily: 'var(--font-handwritten), "Caveat", cursive' }}
                  className="text-2xl font-bold leading-none -rotate-3 whitespace-nowrap"
                >
                  For YouTube
                </span>
                <svg viewBox="0 0 36 18" className="h-4 w-8 shrink-0" fill="none" aria-hidden="true">
                  <path
                    d="M2 12C11 4 23 4 33 10M33 10L28 5.5M33 10L27.5 13.5"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </div>
              <div className="relative flex items-center justify-center">
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-2 bottom-2 h-32 rounded-full bg-amber-300/35 blur-3xl"
                />
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="https://res.cloudinary.com/dhouh9idx/image/upload/v1797445031/Smiling_Man_at_Laptop_with_YouTube_Scene_cmnhwc.png"
                  alt="Creator watching a 16:9 YouTube widescreen video on a laptop"
                  loading="eager"
                  decoding="async"
                  className="relative z-10 h-44 w-auto max-w-full sm:h-64 lg:h-72 object-contain drop-shadow-[0_18px_36px_rgba(15,23,42,0.14)] transition-transform duration-200 ease-out group-hover/divider:scale-[1.02] motion-reduce:transition-none"
                />
              </div>
            </div>
            <div className="mt-4 flex items-center justify-center gap-2">
              <span className="rounded-md bg-orange-600 px-2.5 py-0.5 text-xs font-bold tracking-wide text-white shadow-xs">
                16:9
              </span>
              <p className="text-base sm:text-lg font-bold tracking-tight text-slate-900">
                16:9 Widescreen Video Types
              </p>
            </div>
            <p className="mt-1 text-xs sm:text-sm text-slate-600">
              Horizontal 1920×1080 format for YouTube, courses &amp; explainers
            </p>
          </div>
          <div className="hidden sm:block h-px flex-1 bg-gradient-to-l from-transparent via-amber-300/70 to-amber-400/80" />
        </div>
      </div>
    );
  }

  return (
    <div className="pb-4 pt-2 animate-dashboard-enter">
      <div className="flex items-center justify-center gap-4">
        <div className="hidden sm:block h-px flex-1 bg-gradient-to-r from-transparent via-sky-300/70 to-sky-400/80" />
        <div className="group/divider flex flex-col items-center text-center px-1 sm:px-2 max-w-full">
          <div className="relative flex flex-col items-center">
            <div className="hidden md:flex items-center gap-1.5 absolute -right-44 top-24 text-sky-600 transition-transform duration-200 ease-out group-hover/divider:-translate-x-0.5 motion-reduce:transition-none">
              <svg viewBox="0 0 36 18" className="h-4 w-8 shrink-0" fill="none" aria-hidden="true">
                <path
                  d="M34 12C25 4 13 4 3 10M3 10L8 5.5M3 10L8.5 13.5"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
              <span
                style={{ fontFamily: 'var(--font-handwritten), "Caveat", cursive' }}
                className="text-2xl font-bold leading-none rotate-2 whitespace-nowrap"
              >
                Reels &amp; Shorts
              </span>
            </div>
            <div className="relative flex items-center justify-center">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-2 bottom-2 h-32 rounded-full bg-sky-300/35 blur-3xl"
              />
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="https://res.cloudinary.com/dhouh9idx/image/upload/v1797445031/Smiling_Woman_Presenting_Travel_App_hhe0fp.png"
                alt="Creator presenting a 9:16 vertical Reel and Shorts video on mobile"
                loading="lazy"
                decoding="async"
                className="relative z-10 h-52 w-auto sm:h-64 lg:h-72 object-contain drop-shadow-[0_18px_36px_rgba(15,23,42,0.14)] transition-transform duration-200 ease-out group-hover/divider:scale-[1.02] motion-reduce:transition-none"
              />
            </div>
          </div>
          <div className="mt-4 flex items-center justify-center gap-2">
            <span className="rounded-md bg-sky-600 px-2.5 py-0.5 text-xs font-bold tracking-wide text-white shadow-xs">
              9:16
            </span>
            <p className="text-base sm:text-lg font-bold tracking-tight text-slate-900">
              9:16 Vertical Shorts &amp; Reels
            </p>
          </div>
          <p className="mt-1 text-xs sm:text-sm text-slate-600">
            Mobile 1080×1920 format for YouTube Shorts, Instagram Reels &amp; TikTok
          </p>
        </div>
        <div className="hidden sm:block h-px flex-1 bg-gradient-to-l from-transparent via-sky-300/70 to-sky-400/80" />
      </div>
    </div>
  );
}

type StudioWireframeKind =
  | "landscape-scenes"
  | "landscape-captions"
  | "landscape-facecam"
  | "portrait-scenes"
  | "portrait-captions"
  | "portrait-facecam"
  | "portrait-whiteboard"
  | "portrait-compare"
  | "portrait-split"
  | "audio-wave";

const STUDIO_VISUAL_META: Record<
  string,
  { inputOutput: string; wireframe: StudioWireframeKind }
> = {
  "ai-video-generator": {
    inputOutput: "Prompt / Idea → 16:9 Multi-Scene MP4",
    wireframe: "landscape-scenes",
  },
  "faceless-video": {
    inputOutput: "Audio / Script → 16:9 Scenes + B-Roll",
    wireframe: "landscape-scenes",
  },
  "youtube-subtitles": {
    inputOutput: "16:9 Video → Styled Word Subtitles",
    wireframe: "landscape-captions",
  },
  "talking-head-video": {
    inputOutput: "Facecam MP4 → Jump-Cuts + Overlays",
    wireframe: "landscape-facecam",
  },
  "screen-recording": {
    inputOutput: "Screen Clips → Smart-Zoom Tutorial",
    wireframe: "landscape-facecam",
  },
  "image-to-video": {
    inputOutput: "Photos + Script → 16:9 Motion Story",
    wireframe: "landscape-scenes",
  },
  "book-summary": {
    inputOutput: "Book Audio → 16:9 Chapter Visuals",
    wireframe: "landscape-scenes",
  },
  "wedding-video": {
    inputOutput: "Clips + Song → Beat-Synced Film",
    wireframe: "landscape-scenes",
  },
  "faceless-shorts": {
    inputOutput: "Voiceover → 9:16 Viral B-Roll Reel",
    wireframe: "portrait-scenes",
  },
  "auto-caption": {
    inputOutput: "Short Video → 9:16 Karaoke Captions",
    wireframe: "portrait-captions",
  },
  "talking-head-shorts": {
    inputOutput: "Facecam Clip → 9:16 Punch-In Reel",
    wireframe: "portrait-facecam",
  },
  "whiteboard-video": {
    inputOutput: "Voiceover → 9:16 Hand-Drawn Doodle",
    wireframe: "portrait-whiteboard",
  },
  "compare-explainer": {
    inputOutput: "2 Subjects → 9:16 Versus Scorebar",
    wireframe: "portrait-compare",
  },
  "long-video-clips": {
    inputOutput: "Long Video → 9:16 Highlight Clips",
    wireframe: "portrait-facecam",
  },
  "long-video-promo": {
    inputOutput: "Long Video → 9:16 Teaser Promo",
    wireframe: "portrait-scenes",
  },
  "split-screen-explainer": {
    inputOutput: "Facecam → 9:16 Top/Bottom Split",
    wireframe: "portrait-split",
  },
  "audio-cleaner": {
    inputOutput: "Raw Audio → Studio Clean WAV/MP3",
    wireframe: "audio-wave",
  },
};

interface RecentRender {
  id: string;
  renderId: string;
  outputUrl?: string;
  outputFile?: string;
  videoUrl?: string;
  downloadUrl?: string;
  title?: string;
  mode?: string;
  templateName?: string;
  createdAt?: string;
  aspectRatio?: string;
  status?: string;
}

const ROUTE_MAP: Record<string, string> = {
  "image-to-video": "/dashboard/image-to-video",
  "image-to-video-ai": "/dashboard/image-to-video",
  "auto-caption": "/dashboard/auto-caption",
  "auto-caption-reel": "/dashboard/auto-caption",
  "auto-caption-generator": "/dashboard/auto-caption",
  "compare-explainer": "/dashboard/compare-explainer",
  "whiteboard-video": "/dashboard/whiteboard-video",
  "long-video-promo": "/dashboard/long-video-promo",
  "long-video-clips": "/dashboard/long-video-clips",
  "faceless-video": "/dashboard/faceless-video",
  "faceless-shorts": "/dashboard/faceless-shorts",
  "wedding-video": "/dashboard/wedding-video",
  weddingVideo: "/dashboard/wedding-video",
  "talking-head-video": "/dashboard/talking-head-video",
  talkingHeadVideo: "/dashboard/talking-head-video",
  "talking-head-shorts": "/dashboard/talking-head-shorts",
  talkingHeadShorts: "/dashboard/talking-head-shorts",
  "ai-video-polisher": "/dashboard/talking-head-video",
  aiVideoPolisher: "/dashboard/talking-head-video",
  "ai-shorts-polisher": "/dashboard/talking-head-shorts",
  aiShortsPolisher: "/dashboard/talking-head-shorts",
  "youtube-subtitles": "/dashboard/youtube-subtitles",
  "audio-cleaner": "/dashboard/audio-cleaner",
  "ai-audio-cleaner": "/dashboard/audio-cleaner",
  autoCaption: "/dashboard/auto-caption",
  imageToVideoAi: "/dashboard/image-to-video",
  compare: "/dashboard/compare-explainer",
  autoDraw: "/dashboard/whiteboard-video",
  longVideoPromo: "/dashboard/long-video-promo",
  longVideoClips: "/dashboard/long-video-clips",
  facelessVideo: "/dashboard/faceless-video",
  facelessShorts: "/dashboard/faceless-shorts",
  youtubeSubtitles: "/dashboard/youtube-subtitles",
  audioClean: "/dashboard/audio-cleaner",
  videoExplainer: "/dashboard/auto-caption",
  "split-screen-explainer": "/dashboard/split-screen-explainer",
  splitScreenExplainer: "/dashboard/split-screen-explainer",
  bookSummary: "/dashboard/book-summary",
  "book-summary": "/dashboard/book-summary",
  "book-summary-video": "/dashboard/book-summary",
  "ai-video-generator": "/dashboard/ai-video-generator",
  aiVideoGenerator: "/dashboard/ai-video-generator",
  "screen-recording": "/dashboard/screen-recording",
  screenRecording: "/dashboard/screen-recording",
  youtubeSubtitleGenerator: "/dashboard/youtube-subtitles",
  whiteboard: "/dashboard/whiteboard-video",
  whiteboardVideo: "/dashboard/whiteboard-video",
  audioCleaner: "/dashboard/audio-cleaner",
};

function QueryRedirectHandler() {
  const router = useRouter();
  const searchParams = useSearchParams();

  useEffect(() => {
    const videoType = searchParams?.get("videoType") || searchParams?.get("mode") || searchParams?.get("type");
    if (!videoType) return;

    const target = ROUTE_MAP[videoType];
    if (target) {
      router.replace(target);
    }
  }, [searchParams, router]);

  return null;
}

function getUserDisplayName(user: unknown): string | null {
  if (!user || typeof user !== "object") return null;
  const candidate = user as {
    name?: string;
    email?: string;
    user_metadata?: { full_name?: string; name?: string };
  };
  const metaName = candidate.user_metadata?.full_name || candidate.user_metadata?.name || candidate.name;
  if (metaName && metaName.trim()) {
    return metaName.trim().split(/\s+/)[0];
  }
  if (candidate.email && candidate.email.includes("@")) {
    const prefix = candidate.email.split("@")[0].replace(/[._-]+/g, " ").trim();
    if (prefix) {
      return prefix.charAt(0).toUpperCase() + prefix.slice(1);
    }
  }
  return null;
}

function getUserInitials(user: unknown): string {
  if (!user || typeof user !== "object") return "U";
  const candidate = user as {
    name?: string;
    email?: string;
    user_metadata?: { full_name?: string; name?: string };
  };
  const raw =
    candidate.user_metadata?.full_name ||
    candidate.user_metadata?.name ||
    candidate.name ||
    candidate.email ||
    "User";
  const parts = raw.trim().split(/[\s@._-]+/).filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  }
  return raw.slice(0, 2).toUpperCase();
}

function formatRenderTimestamp(iso?: string): string {
  if (!iso) return "Just now";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "Recent";
  return date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
  });
}

function getModeLabel(mode?: string): string {
  if (!mode) return "Cloud Render";
  const cleaned = mode
    .replace(/([a-z])([A-Z])/g, "$1 $2")
    .replace(/[-_]/g, " ")
    .trim();
  return cleaned.charAt(0).toUpperCase() + cleaned.slice(1);
}

function buildDownloadProxyUrl(mediaUrl: string, title?: string): string {
  const safeBase =
    (title || "itnavideo-export")
      .toLowerCase()
      .replace(/[^a-z0-9_-]+/g, "-")
      .replace(/^-+|-+$/g, "") || "itnavideo-export";
  const filename = safeBase.endsWith(".mp4") ? safeBase : `${safeBase}-1080p.mp4`;
  return `/api/download?url=${encodeURIComponent(mediaUrl)}&filename=${encodeURIComponent(filename)}`;
}

export default function DashboardClient() {
  const router = useRouter();
  const { user, loading: authLoading, logout } = useAuth();
  const [dashboardTab, setDashboardTab] = useState<DashboardTab>("studios");
  const [activeCategory, setActiveCategory] = useState<DirectoryCategoryId>("all");
  const [formatFilter, setFormatFilter] = useState<"all" | "16:9" | "9:16">("all");
  const [notifiedStudios, setNotifiedStudios] = useState<Record<string, boolean>>({});
  const [openingStudioSlug, setOpeningStudioSlug] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [remainingCredits, setRemainingCredits] = useState<number | null>(null);
  const [creditsLoadedForUser, setCreditsLoadedForUser] = useState<string | null>(null);
  const [recentRenders, setRecentRenders] = useState<RecentRender[]>([]);
  const [historyLoadedForUser, setHistoryLoadedForUser] = useState<string | null>(null);
  const [historyRetrying, setHistoryRetrying] = useState(false);
  const [historyError, setHistoryError] = useState<string | null>(null);
  const creditsLoading = authLoading || (Boolean(user?.id) && creditsLoadedForUser !== user?.id);
  const historyLoading = authLoading || (Boolean(user?.id) && historyLoadedForUser !== user?.id) || historyRetrying;

  // Redirect unauthenticated visitors to /login
  useEffect(() => {
    if (!authLoading && !user) {
      router.replace("/login?next=/dashboard");
    }
  }, [authLoading, user, router]);

  // Hydrate notifiedStudios after mount to prevent SSR/client mismatch
  useEffect(() => {
    try {
      const raw = window.localStorage.getItem("itnavideo_upcoming_notify");
      if (raw) setNotifiedStudios(JSON.parse(raw) as Record<string, boolean>);
    } catch {
      // Ignore storage errors
    }
  }, []);
  const [qrModalVideo, setQrModalVideo] = useState<{ url: string; title: string } | null>(null);
  const [previewRender, setPreviewRender] = useState<RecentRender | null>(null);
  const [selectedDemoTool, setSelectedDemoTool] = useState<VideoToolCard | null>(null);
  const [formatModalTool, setFormatModalTool] = useState<UnifiedToolModalData | null>(null);
  const [accountMenuOpen, setAccountMenuOpen] = useState(false);
  const [openRenderMenuId, setOpenRenderMenuId] = useState<string | null>(null);
  const [supportModalOpen, setSupportModalOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const accountMenuRef = useRef<HTMLDivElement | null>(null);
  const searchInputRef = useRef<HTMLInputElement | null>(null);

  // Close dropdown menus & modals on Escape, and focus search with "/"
  useEffect(() => {
    const handlePointerDown = (e: MouseEvent) => {
      if (accountMenuRef.current && !accountMenuRef.current.contains(e.target as Node)) {
        setAccountMenuOpen(false);
      }
      const target = e.target as HTMLElement | null;
      if (target && !target.closest("[data-render-menu]")) {
        setOpenRenderMenuId(null);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setAccountMenuOpen(false);
        setOpenRenderMenuId(null);
        setPreviewRender(null);
        setMobileMenuOpen(false);
        setSelectedDemoTool(null);
        setFormatModalTool(null);
        return;
      }
      if (
        e.key === "/" &&
        !e.metaKey &&
        !e.ctrlKey &&
        !e.altKey &&
        document.activeElement?.tagName !== "INPUT" &&
        document.activeElement?.tagName !== "TEXTAREA" &&
        document.activeElement?.tagName !== "SELECT"
      ) {
        e.preventDefault();
        searchInputRef.current?.focus();
      }
    };
    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, []);

  // Fetch billing entitlement & credits with real-time refresh listeners (throttled on window focus)
  const lastBillingFetchRef = useRef<number>(0);

  useEffect(() => {
    if (!user?.id) return;
    const currentUserId = user.id;
    let active = true;
    async function fetchBilling(force = false) {
      const now = Date.now();
      if (!force && now - lastBillingFetchRef.current < 30_000) return;
      lastBillingFetchRef.current = now;
      try {
        const authHeaders = await getAuthHeaders();
        const res = await fetch(
          `/api/billing/entitlement?userId=${encodeURIComponent(currentUserId)}&email=${encodeURIComponent(user?.email || "")}`,
          { headers: authHeaders }
        );
        const payload = await res.json().catch(() => ({}));
        if (active && res.ok && payload.ok && payload.entitlement) {
          const used = Number(payload.usage?.used || 0);
          const limit = Number(payload.entitlement.monthlyVideoLimit || 1);
          setRemainingCredits(Math.max(0, Math.round(Number(payload.usage?.remaining ?? limit - used))));
        }
      } catch (err) {
        console.warn("Could not load billing entitlement:", err);
      } finally {
        if (active) setCreditsLoadedForUser(currentUserId);
      }
    }

    void fetchBilling(true);

    const handleForceRefresh = () => {
      void fetchBilling(true);
    };
    const handleFocusRefresh = () => {
      void fetchBilling(false);
    };
    window.addEventListener("billing:refresh", handleForceRefresh);
    window.addEventListener("focus", handleFocusRefresh);

    return () => {
      active = false;
      window.removeEventListener("billing:refresh", handleForceRefresh);
      window.removeEventListener("focus", handleFocusRefresh);
    };
  }, [user]);

  const loadHistoryForUser = useCallback(async (currentUserId: string) => {
    try {
      const authHeaders = await getAuthHeaders();
      const res = await fetch(`/api/videos/history?userId=${encodeURIComponent(currentUserId)}`, { headers: authHeaders });
      const payload = await res.json().catch(() => ({}));
      if (!res.ok || !payload.ok) {
        setHistoryError(payload.error || "Unable to load recent renders.");
        return;
      }
      setHistoryError(null);
      if (Array.isArray(payload.renders)) {
        const normalized: RecentRender[] = payload.renders.slice(0, 24).map((r: Record<string, unknown>, idx: number) => {
          const renderId = String(r.renderId || r.id || `render-${idx}`);
          const outputUrl = typeof r.outputUrl === "string" ? r.outputUrl : undefined;
          const outputFile = typeof r.outputFile === "string" ? r.outputFile : undefined;
          const videoUrl = (typeof r.videoUrl === "string" ? r.videoUrl : undefined) || outputUrl || outputFile;
          const mode = typeof r.mode === "string" ? r.mode : undefined;
          return {
            id: renderId,
            renderId,
            outputUrl,
            outputFile,
            videoUrl,
            downloadUrl: videoUrl,
            title: typeof r.title === "string" ? r.title : undefined,
            mode,
            templateName: typeof r.templateName === "string" ? r.templateName : getModeLabel(mode),
            createdAt: typeof r.createdAt === "string" ? r.createdAt : undefined,
            aspectRatio: typeof r.aspectRatio === "string" ? r.aspectRatio : undefined,
            status: typeof r.status === "string" ? r.status : undefined,
          };
        });
        setRecentRenders(normalized);
      } else {
        setRecentRenders([]);
      }
    } catch (err) {
      console.warn("Could not load render history:", err);
      setHistoryError("Network error while loading recent renders.");
    } finally {
      setHistoryLoadedForUser(currentUserId);
      setHistoryRetrying(false);
    }
  }, []);

  const fetchHistory = useCallback(() => {
    if (!user?.id) return;
    setHistoryRetrying(true);
    setHistoryError(null);
    void loadHistoryForUser(user.id);
  }, [user, loadHistoryForUser]);

  useEffect(() => {
    if (!user?.id) return;
    const currentUserId = user.id;
    let active = true;
    async function run() {
      const authHeaders = await getAuthHeaders();
      const res = await fetch(`/api/videos/history?userId=${encodeURIComponent(currentUserId)}`, { headers: authHeaders }).catch(() => null);
      if (!active) return;
      if (!res) {
        setHistoryError("Network error while loading recent renders.");
        setHistoryLoadedForUser(currentUserId);
        return;
      }
      const payload = await res.json().catch(() => ({}));
      if (!active) return;
      if (!res.ok || !payload.ok) {
        setHistoryError(payload.error || "Unable to load recent renders.");
        setHistoryLoadedForUser(currentUserId);
        return;
      }
      setHistoryError(null);
      if (Array.isArray(payload.renders)) {
        const normalized: RecentRender[] = payload.renders.slice(0, 24).map((r: Record<string, unknown>, idx: number) => {
          const renderId = String(r.renderId || r.id || `render-${idx}`);
          const outputUrl = typeof r.outputUrl === "string" ? r.outputUrl : undefined;
          const outputFile = typeof r.outputFile === "string" ? r.outputFile : undefined;
          const videoUrl = (typeof r.videoUrl === "string" ? r.videoUrl : undefined) || outputUrl || outputFile;
          const mode = typeof r.mode === "string" ? r.mode : undefined;
          return {
            id: renderId,
            renderId,
            outputUrl,
            outputFile,
            videoUrl,
            downloadUrl: videoUrl,
            title: typeof r.title === "string" ? r.title : undefined,
            mode,
            templateName: typeof r.templateName === "string" ? r.templateName : getModeLabel(mode),
            createdAt: typeof r.createdAt === "string" ? r.createdAt : undefined,
            aspectRatio: typeof r.aspectRatio === "string" ? r.aspectRatio : undefined,
            status: typeof r.status === "string" ? r.status : undefined,
          };
        });
        setRecentRenders(normalized);
      } else {
        setRecentRenders([]);
      }
      setHistoryLoadedForUser(currentUserId);
    }
    void run();
    return () => {
      active = false;
    };
  }, [user]);

  const visibleSections = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return DIRECTORY_SECTIONS.filter((sec) => activeCategory === "all" || sec.id === activeCategory)
      .map((sec) => {
        const tools = sec.toolIds
          .map((id) => TOOL_BY_ID.get(id))
          .filter((t): t is VideoToolCard => Boolean(t))
          .filter((t) => {
            if (formatFilter === "16:9" && !t.aspectRatio.includes("16:9")) return false;
            if (formatFilter === "9:16" && !t.aspectRatio.includes("9:16")) return false;
            if (!q) return true;
            return (
              t.title.toLowerCase().includes(q) ||
              t.description.toLowerCase().includes(q) ||
              t.aspectRatio.toLowerCase().includes(q)
            );
          });
        return { ...sec, tools };
      })
      .filter((sec) => sec.tools.length > 0);
  }, [activeCategory, formatFilter, searchQuery]);

  const firstName = getUserDisplayName(user);
  const initials = getUserInitials(user);

  const activeRenders = useMemo(
    () =>
      recentRenders.filter((r) =>
        ["queued", "processing", "rendering", "pending", "in_progress"].includes(
          (r.status || "").toLowerCase()
        )
      ),
    [recentRenders]
  );

  useEffect(() => {
    if (!user?.id || activeRenders.length === 0) return;
    const timer = window.setInterval(() => {
      void loadHistoryForUser(user.id);
    }, 10000);
    return () => window.clearInterval(timer);
  }, [user?.id, activeRenders.length, loadHistoryForUser]);

  const toggleNotifyStudio = (tool: VideoToolCard) => {
    setNotifiedStudios((prev) => {
      const next = { ...prev, [tool.id]: !prev[tool.id] };
      try {
        window.localStorage.setItem("itnavideo_upcoming_notify", JSON.stringify(next));
      } catch {
        // Ignore storage quota errors
      }
      trackEvent("upcoming_studio_notify", {
        toolId: tool.id,
        title: tool.title,
        subscribed: Boolean(next[tool.id]),
      });
      return next;
    });
  };

  const hasActiveFilters =
    activeCategory !== "all" || formatFilter !== "all" || searchQuery.trim().length > 0;
  const totalMatchingStudios = visibleSections.reduce((sum, s) => sum + s.tools.length, 0);

  const getCardToneClasses = (
    tool: VideoToolCard,
    isFree: boolean,
    isComingSoon: boolean,
    sectionVariant: "widescreen" | "vertical" | "default" = "default"
  ) => {
    if (isComingSoon) {
      return "border-dashed border-slate-300 bg-slate-50/90";
    }
    if (tool.category === "utility") {
      return "border-violet-200/90 bg-gradient-to-br from-violet-50/80 via-white to-purple-50/50 hover:-translate-y-0.5 hover:border-violet-300 hover:shadow-md";
    }
    if (sectionVariant === "widescreen") {
      return isFree
        ? "border-amber-200/90 bg-gradient-to-br from-amber-50/75 via-white to-emerald-50/45 hover:-translate-y-0.5 hover:border-amber-300 hover:shadow-md"
        : "border-amber-200/90 bg-gradient-to-br from-amber-50/75 via-white to-orange-50/55 hover:-translate-y-0.5 hover:border-amber-300 hover:shadow-md";
    }
    if (sectionVariant === "vertical") {
      return isFree
        ? "border-sky-200/90 bg-gradient-to-b from-sky-50/75 via-white to-emerald-50/45 hover:-translate-y-0.5 hover:border-sky-300 hover:shadow-md"
        : "border-sky-200/90 bg-gradient-to-b from-sky-50/75 via-white to-indigo-50/50 hover:-translate-y-0.5 hover:border-sky-300 hover:shadow-md";
    }
    return "border-slate-200/90 bg-white hover:-translate-y-0.5 hover:border-slate-300 hover:shadow-md";
  };

  const renderStudioCard = (
    tool: VideoToolCard,
    sectionVariant: "widescreen" | "vertical" | "default" = "default",
    extraClassName = ""
  ) => {
    const isComingSoon = tool.badge === "Coming Soon";
    const isLandscape = tool.aspectRatio.includes("16:9");
    const isVertical = tool.aspectRatio.includes("9:16");
    const isWidescreenCard = sectionVariant === "widescreen";
    const isVerticalCard = sectionVariant === "vertical";
    const costLabel = isComingSoon
      ? "Coming Soon"
      : isLandscape
      ? "1 Credit / min"
      : isVertical
      ? "1 Credit"
      : "1 Credit";
    const visualMeta = STUDIO_VISUAL_META[tool.id] || {
      inputOutput: "Media / Script → 1080p Cloud Export",
      wireframe: isVertical ? "portrait-scenes" : "landscape-scenes",
    };

    const aspectGeometryClass = isWidescreenCard
      ? "min-h-[215px]"
      : isVerticalCard
      ? "sm:min-h-[340px]"
      : "min-h-[220px]";

    const cardBody = (
      <>
        <div
          className={`flex items-start justify-between gap-3 ${
            isVerticalCard ? "flex-col gap-3" : ""
          }`}
        >
          <Studio3DIcon
            toolId={tool.id}
            className={
              tool.id === "audio-cleaner"
                ? "h-16 w-16 shrink-0 drop-shadow-xs transition-transform duration-200 ease-out group-hover:scale-105 group-hover:-rotate-1 motion-reduce:transition-none"
                : "h-14 w-14 shrink-0 drop-shadow-xs transition-transform duration-200 ease-out group-hover:scale-105 group-hover:-rotate-1 motion-reduce:transition-none"
            }
          />

          <div
            className={`flex flex-wrap items-center gap-1.5 ${
              isVerticalCard ? "justify-start" : "justify-end"
            }`}
          >
            <span className="rounded-md border border-slate-200/80 bg-white/90 px-2 py-0.5 text-[11px] font-semibold tracking-tight text-slate-700 transition-colors duration-150 group-hover:border-slate-300">
              {tool.aspectRatio}
            </span>
            {isComingSoon ? (
              <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600">
                {costLabel}
              </span>
            ) : (
              <span className="rounded-md bg-amber-50/90 px-2 py-0.5 text-[11px] font-medium text-amber-800 ring-1 ring-inset ring-amber-600/15">
                {costLabel}
              </span>
            )}
          </div>
        </div>

        <h3
          className={`mt-4 text-[15px] font-semibold tracking-tight text-slate-900 ${
            isComingSoon ? "" : "group-hover:text-orange-600 transition-colors"
          }`}
        >
          {tool.title}
        </h3>
        <p className="mt-1.5 inline-block max-w-full rounded-md border border-slate-200/70 bg-white/80 px-2 py-0.5 text-[11px] font-medium text-slate-600 break-words">
          {visualMeta.inputOutput}
        </p>
        <p
          className={`mt-2 text-[13px] leading-relaxed text-slate-600 ${
            isVerticalCard ? "line-clamp-3" : "line-clamp-2"
          }`}
        >
          {tool.description}
        </p>
      </>
    );

    return (
      <div
        key={tool.id}
        className={`group flex h-full flex-col justify-between rounded-2xl border p-5 transition-[transform,border-color,box-shadow,background-color] duration-200 ease-out ${
          isComingSoon ? "" : "active:translate-y-0"
        } motion-reduce:transition-none motion-reduce:hover:translate-y-0 ${aspectGeometryClass} ${getCardToneClasses(
          tool,
          false,
          isComingSoon,
          sectionVariant
        )} ${extraClassName}`}
      >
        {isComingSoon ? (
          <div className="block">{cardBody}</div>
        ) : (
          <Link
            href={tool.slug}
            onClick={() => {
              setOpeningStudioSlug(tool.slug);
              window.setTimeout(() => setOpeningStudioSlug((prev) => (prev === tool.slug ? null : prev)), 8000);
            }}
            className="block focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500/40 rounded-xl active:scale-[0.985] transition-transform duration-100"
          >
            {cardBody}
          </Link>
        )}

        <div className="mt-4 flex items-center justify-between gap-2 border-t border-slate-100 pt-3">
          <button
            type="button"
            onClick={() =>
              setSelectedDemoTool({
                ...tool,
                aspectBadge: tool.aspectRatio,
                badge: tool.badge,
                highlights: [visualMeta.inputOutput, tool.description],
              } as VideoToolCard & { aspectBadge: string; badge?: string; highlights: string[] })
            }
            className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium text-slate-500 transition-[background-color,color,transform] duration-150 ease-out hover:bg-slate-100 hover:text-slate-800 active:scale-95 motion-reduce:transition-none cursor-pointer"
          >
            <Play className="h-3 w-3 transition-transform duration-150 group-hover:scale-105" />
            <span>Example</span>
          </button>

          {isComingSoon ? (
            <button
              type="button"
              onClick={() => toggleNotifyStudio(tool)}
              className={`inline-flex min-h-[34px] items-center gap-1.5 rounded-lg px-2.5 py-1 text-[11px] font-semibold transition-[background-color,color,border-color,transform] duration-150 ease-out active:scale-95 cursor-pointer border ${
                notifiedStudios[tool.id]
                  ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                  : "border-slate-200 bg-white text-slate-700 hover:border-orange-300 hover:text-orange-600"
              }`}
            >
              {notifiedStudios[tool.id] ? (
                <>
                  <Check className="h-3 w-3" />
                  <span>Notified</span>
                </>
              ) : (
                <>
                  <Bell className="h-3 w-3" />
                  <span>Notify Me</span>
                </>
              )}
            </button>
          ) : (
            <Link
              href={tool.slug}
              onClick={() => {
                setOpeningStudioSlug(tool.slug);
                window.setTimeout(() => setOpeningStudioSlug((prev) => (prev === tool.slug ? null : prev)), 8000);
              }}
              className={`inline-flex min-h-[34px] items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition-[background-color,color,border-color,transform] duration-150 ease-out active:scale-95 ${
                openingStudioSlug === tool.slug
                  ? "border-orange-300 bg-orange-50 text-orange-700"
                  : "border-slate-200 bg-slate-50/80 text-slate-700 hover:border-orange-300 hover:bg-orange-50 hover:text-orange-700"
              }`}
            >
              {openingStudioSlug === tool.slug ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin text-orange-600" />
                  <span>Opening...</span>
                </>
              ) : (
                <>
                  <span>Open Studio</span>
                  <ArrowRight className="h-3.5 w-3.5 text-slate-400 transition-[transform,color] duration-200 ease-out group-hover:translate-x-0.5 group-hover:text-orange-600 motion-reduce:transition-none" />
                </>
              )}
            </Link>
          )}
        </div>
      </div>
    );
  };

  const activeTabLabel =
    dashboardTab === "studios"
      ? "Dashboard"
      : dashboardTab === "history"
      ? "Your Videos"
      : "Updates";

  return (
    <div className="min-h-screen bg-white text-slate-900 overflow-x-hidden">
      <Suspense fallback={null}>
        <QueryRedirectHandler />
      </Suspense>

      <DashboardSidebar
        activeTab={dashboardTab}
        onSelectTab={setDashboardTab}
        onOpenSupport={() => setSupportModalOpen(true)}
        rendersCount={recentRenders.length}
        remainingCredits={remainingCredits}
        creditsLoading={creditsLoading}
        isFreeAccessMode={PLATFORM_MODE_CONFIG.TEMPORARY_FREE_ACCESS}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />

      <div className="lg:pl-[260px] flex min-h-screen flex-col">
        {/* Sticky Top Utility Bar */}
        <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/95 backdrop-blur-md">
          <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                onClick={() => setMobileMenuOpen(true)}
                aria-label="Open navigation menu"
                className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 hover:text-slate-900 lg:hidden cursor-pointer shrink-0"
              >
                <Menu className="h-4 w-4" />
              </button>
              <Link
                href="/dashboard"
                className="shrink-0 lg:hidden focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500/40 rounded-lg"
              >
                <BrandLogo href={null} />
              </Link>
              <div className="hidden lg:flex items-center gap-2 text-xs text-slate-500">
                <span className="font-medium text-slate-400">Workspace</span>
                <span className="text-slate-300">/</span>
                <span className="font-semibold text-slate-900">{activeTabLabel}</span>
              </div>
            </div>

          <div className="flex items-center gap-2.5 shrink-0">
            {PLATFORM_MODE_CONFIG.TEMPORARY_FREE_ACCESS ? (
              <DailyDownloadBadge />
            ) : (
              <Link
                href="/pricing"
                className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700 transition-colors hover:border-orange-200 hover:bg-orange-50/70 hover:text-orange-700"
              >
                <Zap className="h-3.5 w-3.5 text-orange-600" />
                {creditsLoading ? (
                  <span className="inline-block h-3.5 w-12 animate-pulse rounded bg-slate-200" />
                ) : (
                  <span>
                    {remainingCredits !== null ? `${remainingCredits} Credits` : "Credits"}
                  </span>
                )}
              </Link>
            )}

            {/* Account Dropdown */}
            <div className="relative" ref={accountMenuRef}>
              <button
                type="button"
                onClick={() => setAccountMenuOpen((prev) => !prev)}
                aria-expanded={accountMenuOpen}
                aria-haspopup="menu"
                className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white py-1 pl-1 pr-2.5 text-xs font-medium text-slate-700 transition-colors hover:border-slate-300 hover:bg-slate-50 cursor-pointer"
              >
                <span className="flex h-7 w-7 items-center justify-center rounded-full bg-slate-900 text-[11px] font-semibold text-white">
                  {initials}
                </span>
                <span className="hidden md:inline max-w-[120px] truncate">
                  {firstName || "Account"}
                </span>
                <ChevronDown className="h-3.5 w-3.5 text-slate-400" />
              </button>

              {accountMenuOpen && (
                <div
                  role="menu"
                  className="absolute right-0 mt-2 w-60 origin-top-right rounded-2xl border border-slate-200 bg-white p-1.5 shadow-lg ring-1 ring-black/5 animate-dashboard-enter"
                >
                  {user?.email && (
                    <div className="border-b border-slate-100 px-3 py-2.5">
                      <p className="text-xs font-semibold text-slate-900 truncate">
                        {firstName || "Creator Account"}
                      </p>
                      <p className="mt-0.5 text-[11px] text-slate-500 truncate">{user.email}</p>
                    </div>
                  )}
                  <div className="py-1">
                    <Link
                      href="/pricing"
                      onClick={() => setAccountMenuOpen(false)}
                      className="flex w-full items-center justify-between rounded-xl px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
                    >
                      <span>Plan & Credits</span>
                      <Zap className="h-3.5 w-3.5 text-orange-600" />
                    </Link>
                    <button
                      type="button"
                      onClick={() => {
                        setAccountMenuOpen(false);
                        setDashboardTab("history");
                      }}
                      className="flex w-full items-center justify-between rounded-xl px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
                    >
                      <span>Your Videos</span>
                      <Film className="h-3.5 w-3.5 text-slate-400" />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setAccountMenuOpen(false);
                        setSupportModalOpen(true);
                      }}
                      className="flex w-full items-center justify-between rounded-xl px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
                    >
                      <span>Support</span>
                      <LifeBuoy className="h-3.5 w-3.5 text-slate-400" />
                    </button>
                  </div>
                  <div className="border-t border-slate-100 pt-1">
                    <button
                      type="button"
                      onClick={() => {
                        setAccountMenuOpen(false);
                        logout();
                      }}
                      className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-xs font-medium text-red-600 hover:bg-red-50 cursor-pointer"
                    >
                      <LogOut className="h-3.5 w-3.5" />
                      <span>Sign Out</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        {dashboardTab === "studios" && (
          <div key="studios" className="space-y-10 animate-dashboard-enter">
            {/* Compact Welcome Header */}
            <section className="flex flex-col justify-between gap-4 border-b border-slate-200/80 pb-6 sm:flex-row sm:items-end">
              <div className="space-y-1.5">
                <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
                  {firstName ? `Welcome back, ${firstName}` : "Creator Workspace"}
                </h1>
                <p className="max-w-2xl text-sm text-slate-600">
                  Create 1080p YouTube videos, facecam edits, or vertical reels—and download your cloud exports below.
                </p>
              </div>
              <div className="group/cta flex flex-wrap items-center gap-3 shrink-0">
                <div className="hidden sm:flex items-center gap-1.5 text-orange-600 transition-transform duration-200 ease-out group-hover/cta:translate-x-0.5 motion-reduce:transition-none">
                  <span
                    style={{ fontFamily: 'var(--font-handwritten), "Caveat", cursive' }}
                    className="text-xl font-bold leading-none -rotate-2 whitespace-nowrap"
                  >
                    Start in 1 click
                  </span>
                  <svg viewBox="0 0 36 18" className="h-4 w-8 shrink-0" fill="none" aria-hidden="true">
                    <path
                      d="M2 12C11 4 23 4 33 10M33 10L28 5.5M33 10L27.5 13.5"
                      stroke="currentColor"
                      strokeWidth="2.1"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                </div>
                <Link
                  href="/dashboard/faceless-video"
                  onClick={() => {
                    setOpeningStudioSlug("/dashboard/faceless-video");
                    window.setTimeout(
                      () => setOpeningStudioSlug((prev) => (prev === "/dashboard/faceless-video" ? null : prev)),
                      8000
                    );
                  }}
                  className="group inline-flex items-center gap-2 rounded-xl bg-orange-600 px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition-[background-color,box-shadow,transform] duration-150 ease-out hover:-translate-y-0.5 hover:bg-orange-700 hover:shadow-md active:translate-y-0 active:scale-[0.96] motion-reduce:transition-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500/50"
                >
                  {openingStudioSlug === "/dashboard/faceless-video" ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      <span>Opening Studio...</span>
                    </>
                  ) : (
                    <>
                      <span>Create Video</span>
                      <ArrowRight className="h-4 w-4 transition-transform duration-200 ease-out group-hover:translate-x-0.5 motion-reduce:transition-none" />
                    </>
                  )}
                </Link>
              </div>
            </section>

            {/* Active / In-Progress Render Banner */}
            {activeRenders.length > 0 && (
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-2xl border border-orange-200/90 bg-gradient-to-r from-orange-50 via-amber-50/70 to-white px-4 py-3.5 shadow-xs animate-dashboard-enter">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-orange-600 text-white shadow-xs">
                    <Loader2 className="h-4 w-4 animate-spin" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs sm:text-sm font-semibold text-slate-900 truncate">
                      {activeRenders.length === 1
                        ? `1 video rendering in progress: ${activeRenders[0].title || activeRenders[0].templateName || "Cloud Export"}`
                        : `${activeRenders.length} videos rendering in progress in the cloud`}
                    </p>
                    <p className="text-[11px] text-slate-600">
                      Auto-updating every 10s — your finished 1080p MP4 will appear in Your Videos.
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={fetchHistory}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-orange-200 bg-white px-3 py-1.5 text-xs font-semibold text-orange-700 hover:bg-orange-50 transition-colors cursor-pointer"
                  >
                    <RefreshCw className={`h-3 w-3 ${historyRetrying ? "animate-spin" : ""}`} />
                    <span>Refresh</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setDashboardTab("history")}
                    className="inline-flex items-center gap-1 rounded-xl bg-orange-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-orange-700 transition-colors cursor-pointer"
                  >
                    <span>View Status</span>
                    <ArrowRight className="h-3 w-3" />
                  </button>
                </div>
              </div>
            )}

            {/* Compact Workspace Summary Strip */}
            <section aria-label="Workspace summary" className="grid grid-cols-1 gap-4 md:grid-cols-3">
              {/* Credits & Plan */}
              <div className="flex flex-col justify-between rounded-2xl border border-slate-200/90 border-t-2 border-t-orange-500 bg-gradient-to-b from-orange-50/40 to-white p-4 transition-[border-color,box-shadow,transform] duration-200 ease-out hover:-translate-y-0.5 hover:shadow-sm motion-reduce:transition-none motion-reduce:hover:translate-y-0">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                    Credits & Plan
                  </span>
                  <Zap className="h-4 w-4 text-orange-600" />
                </div>
                <div className="mt-2.5 flex items-baseline justify-between gap-2">
                  {PLATFORM_MODE_CONFIG.TEMPORARY_FREE_ACCESS ? (
                    <span className="text-xl font-bold tracking-tight text-slate-900">
                      Free Access
                    </span>
                  ) : creditsLoading ? (
                    <span className="h-7 w-24 animate-pulse rounded bg-slate-200" />
                  ) : (
                    <span className="text-2xl font-bold tracking-tight text-slate-900 tabular-nums">
                      {remainingCredits !== null ? `${remainingCredits} Credits` : "—"}
                    </span>
                  )}
                  <Link
                    href="/pricing"
                    className="text-xs font-semibold text-orange-600 hover:text-orange-700 transition-colors"
                  >
                    Add Credits →
                  </Link>
                </div>
                <p className="mt-1.5 text-[11px] text-slate-500">
                  1 credit = 1 min (16:9) · 1 credit flat (9:16)
                </p>
              </div>

              {/* New-User Free Trial */}
              <div className="flex flex-col justify-between rounded-2xl border border-slate-200/90 border-t-2 border-t-emerald-500 bg-gradient-to-b from-emerald-50/40 to-white p-4 transition-[border-color,box-shadow,transform] duration-200 ease-out hover:-translate-y-0.5 hover:shadow-sm motion-reduce:transition-none motion-reduce:hover:translate-y-0">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                    New-User Free Trial
                  </span>
                  <span className="rounded-md bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-700 ring-1 ring-emerald-600/15">
                    2 Free · One-Time
                  </span>
                </div>
                <div className="mt-2.5 flex flex-wrap items-baseline justify-between gap-2">
                  <p className="text-sm font-semibold text-slate-900">
                    Any Studio (16:9 or 9:16)
                  </p>
                  <span
                    style={{ fontFamily: 'var(--font-handwritten), "Caveat", cursive' }}
                    className="shrink-0 text-[17px] font-bold leading-none text-emerald-700 -rotate-2"
                  >
                    2 videos on signup!
                  </span>
                </div>
                <p className="mt-1.5 text-[11px] text-slate-500">
                  One-time trial for new users · watermarked on free tier
                </p>
              </div>

              {/* Your Videos & Downloads */}
              <div className="flex flex-col justify-between rounded-2xl border border-slate-200/90 border-t-2 border-t-sky-500 bg-gradient-to-b from-sky-50/40 to-white p-4 transition-[border-color,box-shadow,transform] duration-200 ease-out hover:-translate-y-0.5 hover:shadow-sm motion-reduce:transition-none motion-reduce:hover:translate-y-0">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                    Your Videos & Downloads
                  </span>
                  <span className="inline-flex items-center gap-1 rounded-md bg-sky-50 px-2 py-0.5 text-[11px] font-medium text-sky-700">
                    <Clock className="h-3 w-3 text-sky-500" />
                    48h Cloud Storage
                  </span>
                </div>
                <div className="mt-2.5 flex items-baseline justify-between gap-2">
                  {historyLoading ? (
                    <span className="h-7 w-20 animate-pulse rounded bg-slate-200" />
                  ) : (
                    <span className="text-2xl font-bold tracking-tight text-slate-900 tabular-nums">
                      {recentRenders.length} {recentRenders.length === 1 ? "Video" : "Videos"}
                    </span>
                  )}
                  <button
                    type="button"
                    onClick={() => setDashboardTab("history")}
                    className="text-xs font-semibold text-sky-700 hover:text-sky-800 transition-colors cursor-pointer"
                  >
                    Open Downloads →
                  </button>
                </div>
                <p className="mt-1.5 text-[11px] text-slate-500">
                  Exports auto-expire after 48 hours—download MP4s promptly
                </p>
              </div>
            </section>

            {/* Complete Studio Directory */}
            <section aria-labelledby="directory-heading" className="space-y-6 pt-2">
              <div className="flex flex-col justify-between gap-4 border-b border-slate-200/80 pb-4 lg:flex-row lg:items-center">
                <div>
                  <h2 id="directory-heading" className="text-base font-semibold tracking-tight text-slate-900">
                    All Video Studios
                  </h2>
                  <p className="text-xs text-slate-500">
                    17 purpose-built tools organized by production workflow
                  </p>
                </div>

                <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
                  {/* Quick Format Filters */}
                  <div className="flex flex-wrap items-center gap-1 rounded-xl border border-slate-200/80 bg-[#FAFAFA] p-1">
                    {(
                      [
                        { id: "all", label: "All Formats" },
                        { id: "16:9", label: "16:9" },
                        { id: "9:16", label: "9:16" },
                      ] as const
                    ).map((fmt) => (
                      <button
                        key={fmt.id}
                        type="button"
                        onClick={() => setFormatFilter(fmt.id)}
                        className={`rounded-lg px-2.5 py-1 text-xs font-medium transition-[background-color,color,box-shadow,transform] duration-150 ease-out active:scale-[0.97] motion-reduce:transition-none cursor-pointer ${
                          formatFilter === fmt.id
                            ? "bg-white text-slate-900 shadow-xs ring-1 ring-slate-200/80"
                            : "text-slate-600 hover:text-slate-900"
                        }`}
                      >
                        {fmt.label}
                      </button>
                    ))}
                  </div>

                  {/* Category Pills */}
                  <div className="flex flex-wrap items-center gap-1.5">
                    {(
                      [
                        { id: "all", label: "All" },
                        { id: "widescreen", label: "16:9 Widescreen" },
                        { id: "vertical", label: "9:16 Shorts & Reels" },
                        { id: "audio", label: "Audio Studio" },
                        { id: "upcoming", label: "Upcoming Soon" },
                      ] as const
                    ).map((cat) => (
                      <button
                        key={cat.id}
                        type="button"
                        onClick={() => setActiveCategory(cat.id)}
                        className={`rounded-full px-3 py-1.5 text-xs font-medium transition-[background-color,color,transform] duration-150 ease-out active:scale-[0.97] motion-reduce:transition-none cursor-pointer ${
                          activeCategory === cat.id
                            ? "bg-slate-900 text-white shadow-xs"
                            : "bg-slate-100 text-slate-600 hover:bg-slate-200/70 hover:text-slate-900"
                        }`}
                      >
                        {cat.label}
                      </button>
                    ))}
                  </div>

                  {/* Search Input */}
                  <div className="relative w-full sm:w-64">
                    <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                    <input
                      ref={searchInputRef}
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Search studios..."
                      aria-label="Search studios"
                      className="w-full rounded-xl border border-slate-200 bg-[#FAFAFA] py-2 pl-9 pr-9 text-xs text-slate-900 placeholder:text-slate-400 transition-[border-color,background-color,box-shadow] duration-150 ease-out focus:border-orange-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-orange-500/15"
                    />
                    {searchQuery ? (
                      <button
                        type="button"
                        aria-label="Clear search"
                        onClick={() => setSearchQuery("")}
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    ) : (
                      <kbd className="pointer-events-none hidden sm:inline-flex absolute right-2.5 top-1/2 -translate-y-1/2 items-center rounded border border-slate-200 bg-white px-1.5 py-0.5 font-mono text-[10px] font-medium text-slate-400">
                        /
                      </kbd>
                    )}
                  </div>
                </div>
              </div>

              {hasActiveFilters && (
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200/80 bg-[#FAFAFA] px-3.5 py-2 text-xs animate-dashboard-enter">
                  <div className="flex flex-wrap items-center gap-2 text-slate-600">
                    <span>
                      Showing <strong className="font-semibold text-slate-900">{totalMatchingStudios}</strong>{" "}
                      {totalMatchingStudios === 1 ? "studio" : "studios"}
                    </span>
                    {formatFilter !== "all" && (
                      <span className="rounded-md bg-white px-2 py-0.5 text-[11px] font-medium text-slate-700 ring-1 ring-slate-200">
                        Format: {formatFilter}
                      </span>
                    )}
                    {activeCategory !== "all" && (
                      <span className="rounded-md bg-white px-2 py-0.5 text-[11px] font-medium text-slate-700 ring-1 ring-slate-200">
                        Category: {DIRECTORY_SECTIONS.find((s) => s.id === activeCategory)?.label || activeCategory}
                      </span>
                    )}
                    {searchQuery.trim() && (
                      <span className="rounded-md bg-white px-2 py-0.5 text-[11px] font-medium text-slate-700 ring-1 ring-slate-200">
                        Search: &ldquo;{searchQuery.trim()}&rdquo;
                      </span>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setSearchQuery("");
                      setActiveCategory("all");
                      setFormatFilter("all");
                    }}
                    className="font-semibold text-orange-600 hover:text-orange-700 cursor-pointer"
                  >
                    Reset filters
                  </button>
                </div>
              )}

              {visibleSections.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-slate-200 bg-[#FAFAFA] px-6 py-12 text-center animate-dashboard-enter">
                  <p className="text-sm font-semibold text-slate-900">
                    No studios match &ldquo;{searchQuery}&rdquo;
                  </p>
                  <p className="mt-1 text-xs text-slate-500">
                    Try searching for Faceless, Auto Caption, Facecam, Whiteboard, or Clips.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setSearchQuery("");
                      setActiveCategory("all");
                      setFormatFilter("all");
                    }}
                    className="mt-4 inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 transition-[background-color,transform] duration-150 ease-out hover:bg-slate-50 active:scale-[0.98] cursor-pointer"
                  >
                    <span>Reset filters</span>
                  </button>
                </div>
              ) : (
                <div
                  key={`${activeCategory}-${formatFilter}-${Boolean(searchQuery.trim())}`}
                  className="space-y-10 animate-dashboard-enter"
                >
                  {visibleSections.map((section) => {
                    const count = section.tools.length;
                    const sectionVariant: "widescreen" | "vertical" | "default" =
                      section.id === "widescreen"
                        ? "widescreen"
                        : section.id === "vertical"
                        ? "vertical"
                        : "default";

                    const gridClass =
                      section.id === "widescreen"
                        ? "grid grid-cols-1 gap-5 md:grid-cols-2"
                        : section.id === "vertical"
                        ? "grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4"
                        : count === 1
                        ? "grid grid-cols-1 gap-4 max-w-xl"
                        : "grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3";

                    const sectionZoneClass =
                      section.id === "widescreen"
                        ? "rounded-2xl sm:rounded-3xl border border-amber-200/80 bg-gradient-to-b from-amber-50/65 via-orange-50/25 to-amber-50/45 p-4 sm:p-7 space-y-5"
                        : section.id === "vertical"
                        ? "rounded-2xl sm:rounded-3xl border border-sky-200/80 bg-gradient-to-b from-sky-50/65 via-indigo-50/25 to-sky-50/45 p-4 sm:p-7 space-y-5"
                        : section.id === "audio"
                        ? "rounded-2xl sm:rounded-3xl border border-violet-200/80 bg-gradient-to-b from-violet-50/60 to-purple-50/30 p-4 sm:p-7 space-y-5"
                        : "rounded-2xl sm:rounded-3xl border border-slate-200/90 bg-slate-100/75 p-4 sm:p-7 space-y-5";

                    return (
                      <div key={section.id} className={sectionZoneClass}>
                        {section.divider && <FormatVisualDivider variant={section.divider} />}
                        <div className="flex items-baseline justify-between gap-2">
                          <div>
                            <h3 className="text-sm font-semibold text-slate-900">{section.label}</h3>
                            <p className="text-xs text-slate-600">{section.subtitle}</p>
                          </div>
                          <span className="text-xs font-medium text-slate-500">
                            {count} {count === 1 ? "studio" : "studios"}
                          </span>
                        </div>
                        <div className={gridClass}>
                          {section.tools.map((tool, idx) => {
                            const extraSpanClass =
                              section.id === "widescreen" && count === 5 && idx === 4
                                ? "md:col-span-2 md:mx-auto md:w-full md:max-w-[calc(50%-0.625rem)]"
                                : "";
                            return renderStudioCard(tool, sectionVariant, extraSpanClass);
                          })}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>
          </div>
        )}

        {dashboardTab === "history" && (
          <div key="history" className="animate-dashboard-enter">
            <GeneratedVideosTab
              renders={recentRenders}
              onOpenStudio={() => setDashboardTab("studios")}
              loading={historyLoading}
              error={historyError}
              onRetry={fetchHistory}
            />
          </div>
        )}

        {dashboardTab === "announcements" && (
          <div key="announcements" className="animate-dashboard-enter">
            <AnnouncementsTab />
          </div>
        )}
      </main>

      {/* Inline Recent Render Preview Modal */}
      {previewRender && (previewRender.outputUrl || previewRender.outputFile) && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs"
          onClick={() => setPreviewRender(null)}
        >
          <div
            className="w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-2xl border border-slate-200 bg-white shadow-2xl animate-dashboard-modal"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-slate-100 px-5 py-3.5">
              <div className="min-w-0">
                <h3 className="truncate text-sm font-semibold text-slate-900">
                  {previewRender.title || getModeLabel(previewRender.mode)}
                </h3>
                <p className="text-xs text-slate-500">
                  {getModeLabel(previewRender.mode)} · {formatRenderTimestamp(previewRender.createdAt)}
                </p>
              </div>
              <button
                type="button"
                aria-label="Close preview"
                onClick={() => setPreviewRender(null)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="bg-slate-950">
              <video
                src={previewRender.outputUrl || previewRender.outputFile}
                controls
                autoPlay
                playsInline
                className="mx-auto max-h-[65vh] w-full object-contain"
              />
            </div>
            <div className="flex items-center justify-end gap-2.5 border-t border-slate-100 px-5 py-3">
              <button
                type="button"
                onClick={() => {
                  const url = previewRender.outputUrl || previewRender.outputFile || "";
                  const title = previewRender.title || getModeLabel(previewRender.mode);
                  setPreviewRender(null);
                  setQrModalVideo({ url, title });
                }}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                <QrCode className="h-3.5 w-3.5" />
                <span>Phone QR</span>
              </button>
              <a
                href={buildDownloadProxyUrl(
                  previewRender.outputUrl || previewRender.outputFile || "",
                  previewRender.title || getModeLabel(previewRender.mode)
                )}
                download
                className="inline-flex items-center gap-1.5 rounded-xl bg-orange-600 px-4 py-2 text-xs font-semibold text-white hover:bg-orange-700"
              >
                <Download className="h-3.5 w-3.5" />
                <span>Download Video</span>
              </a>
            </div>
          </div>
        </div>
      )}

      <DemoPreviewModal
        isOpen={Boolean(selectedDemoTool)}
        onClose={() => setSelectedDemoTool(null)}
        tool={selectedDemoTool as never}
      />

      <FormatSelectorModal
        isOpen={Boolean(formatModalTool)}
        onClose={() => setFormatModalTool(null)}
        tool={formatModalTool}
      />

      {qrModalVideo && (
        <PhoneQrDownloadModal
          isOpen={Boolean(qrModalVideo)}
          videoUrl={qrModalVideo.url}
          title={qrModalVideo.title}
          onClose={() => setQrModalVideo(null)}
        />
      )}

      <SupportModal
        isOpen={supportModalOpen}
        onClose={() => setSupportModalOpen(false)}
        userEmail={user?.email}
      />

      <WelcomeModal />
      </div>
    </div>
  );
}
