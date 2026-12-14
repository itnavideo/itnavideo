"use client";

import { useState, useMemo, useEffect, useCallback, useRef, Suspense } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter, useSearchParams } from "next/navigation";
import BrandLogo from "@/components/brand/BrandLogo";
import { useAuth } from "@/components/auth/AuthContext";
import DemoPreviewModal from "@/components/dashboard/DemoPreviewModal";
import WelcomeModal from "@/components/auth/WelcomeModal";
import type { DashboardTab } from "@/components/dashboard/DashboardSidebar";
import GeneratedVideosTab from "@/components/dashboard/GeneratedVideosTab";
import PhoneQrDownloadModal from "@/components/dashboard/PhoneQRScanVideo";
import AnnouncementsTab from "@/components/dashboard/AnnouncementsTab";
import FormatSelectorModal, {
  type UnifiedToolModalData,
} from "@/components/dashboard/shared/FormatSelectorModal";
import { PLATFORM_MODE_CONFIG } from "@/lib/config/platformMode";
import { DailyDownloadBadge } from "@/components/dashboard/DailyDownloadBadge";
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
  MoreHorizontal,
  QrCode,
  RefreshCw,
  AlertCircle,
  X,
  Video,
  Bell,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";

/** Dynamic Cloudinary compression & WebP/AVIF sizing for instant page loading */
function optimizeCloudinary(url: string, width = 600): string {
  if (!url || typeof url !== "string" || !url.includes("res.cloudinary.com")) return url;
  if (url.includes("/f_auto,q_auto")) return url;
  return url.replace("/image/upload/", `/image/upload/f_auto,q_auto:eco,w_${width}/`);
}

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
    title: "Faceless Video (16:9)",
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
    title: "Auto Caption (16:9 YouTube)",
    slug: "/dashboard/youtube-subtitles",
    category: "long",
    aspectRatio: "16:9",
    icon: Subtitles,
    iconBgClass: "bg-emerald-50 border border-emerald-200",
    iconColorClass: "text-emerald-700",
    description: "Generate accurate, styled 16:9 subtitles and captions for YouTube widescreen videos.",
    badge: "FREE · 5/Day",
    imageCard: "https://res.cloudinary.com/dhouh9idx/image/upload/v1792946360/youtube_subtitles_generator_who62l.png",
  },
  {
    id: "talking-head-video",
    title: "YouTube Video · Facecam (16:9)",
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
    title: "Screen Recording AI (16:9 & 9:16)",
    slug: "/dashboard/screen-recording",
    category: "long",
    aspectRatio: "16:9 & 9:16",
    icon: Sparkles,
    iconBgClass: "bg-slate-100 border border-slate-200",
    iconColorClass: "text-slate-700",
    description: "Upload multiple desktop or mobile recordings — AI trims dead air, applies semantic smart zoom & renders.",
    badge: "Multi-Clip AI",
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
    badge: "Beat-Sync Highlight",
    imageCard: "/visuals/wedding-video-card.jpg",
  },
];

export const DASHBOARD_916_TOOLS: VideoToolCard[] = [
  {
    id: "faceless-shorts",
    title: "Faceless Video (9:16 Shorts)",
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
    title: "Auto Caption (9:16 Shorts)",
    slug: "/dashboard/auto-caption",
    category: "social",
    aspectRatio: "9:16",
    icon: Captions,
    iconBgClass: "bg-emerald-50 border border-emerald-200",
    iconColorClass: "text-emerald-700",
    description: "Add viral animated captions with word-by-word highlights and emoji accents.",
    badge: "FREE · 5/Day",
    imageCard: "https://res.cloudinary.com/dhouh9idx/image/upload/v1792945595/file_00000000df688211bc2231047185512d_ifk1xc.png",
  },
  {
    id: "talking-head-shorts",
    title: "Talking Head Video (9:16 Shorts)",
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
  | "flagship"
  | "repurpose"
  | "explainers"
  | "audio";

interface DirectorySection {
  id: Exclude<DirectoryCategoryId, "all">;
  label: string;
  subtitle: string;
  toolIds: string[];
}

const DIRECTORY_SECTIONS: DirectorySection[] = [
  {
    id: "flagship",
    label: "Flagship Creation",
    subtitle: "End-to-end 16:9 YouTube and 9:16 vertical storytelling studios",
    toolIds: [
      "faceless-video",
      "talking-head-video",
      "faceless-shorts",
      "talking-head-shorts",
      "ai-video-generator",
    ],
  },
  {
    id: "repurpose",
    label: "Repurpose & Captions",
    subtitle: "Subtitles, clip extraction, screen demos, and promo cuts",
    toolIds: [
      "auto-caption",
      "youtube-subtitles",
      "long-video-clips",
      "long-video-promo",
      "screen-recording",
    ],
  },
  {
    id: "explainers",
    label: "Specialized Explainers",
    subtitle: "Visual formats for comparisons, books, doodles, and highlights",
    toolIds: [
      "whiteboard-video",
      "compare-explainer",
      "split-screen-explainer",
      "image-to-video",
      "book-summary",
      "wedding-video",
    ],
  },
  {
    id: "audio",
    label: "Audio Studio",
    subtitle: "Broadcast voice cleanup and noise removal",
    toolIds: ["audio-cleaner"],
  },
];

const FEATURED_STUDIO_ITEMS: Array<{
  id: string;
  label: string;
  title: string;
  subtitle: string;
  cta: string;
  tag?: string;
}> = [
  {
    id: "faceless-video",
    label: "16:9 YouTube Studio",
    title: "Faceless Video – 16:9",
    subtitle: "Turn voiceovers & scripts into 1080p YouTube explainers with creator-paced B-roll and micro-templates.",
    cta: "Open Studio",
  },
  {
    id: "talking-head-video",
    label: "16:9 Facecam Editor",
    title: "YouTube Video – Facecam · 16:9",
    subtitle: "Auto silence jump-cuts, smart zoom punch-ins, and face-safe creator overlays synced to your speech.",
    cta: "Open Studio",
  },
  {
    id: "auto-caption",
    label: "9:16 Vertical Reels",
    title: "Auto Caption – 9:16",
    subtitle: "Viral word-by-word karaoke captions for Shorts, Reels, and TikTok with 32 preset styles.",
    cta: "Start Free",
    tag: "FREE · 5/Day",
  },
];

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
};

function QueryRedirectHandler() {
  const router = useRouter();
  const searchParams = useSearchParams();

  useEffect(() => {
    const videoType = searchParams?.get("videoType");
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

export default function DashboardClient() {
  const { user, logout } = useAuth();
  const [dashboardTab, setDashboardTab] = useState<DashboardTab>("studios");
  const [activeCategory, setActiveCategory] = useState<DirectoryCategoryId>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [remainingCredits, setRemainingCredits] = useState<number | null>(null);
  const [creditsLoadedForUser, setCreditsLoadedForUser] = useState<string | null>(null);
  const [recentRenders, setRecentRenders] = useState<RecentRender[]>([]);
  const [historyLoadedForUser, setHistoryLoadedForUser] = useState<string | null>(null);
  const [historyRetrying, setHistoryRetrying] = useState(false);
  const [historyError, setHistoryError] = useState<string | null>(null);
  const creditsLoading = Boolean(user?.id) && creditsLoadedForUser !== user?.id;
  const historyLoading = (Boolean(user?.id) && historyLoadedForUser !== user?.id) || historyRetrying;
  const [qrModalVideo, setQrModalVideo] = useState<{ url: string; title: string } | null>(null);
  const [previewRender, setPreviewRender] = useState<RecentRender | null>(null);
  const [selectedDemoTool, setSelectedDemoTool] = useState<VideoToolCard | null>(null);
  const [formatModalTool, setFormatModalTool] = useState<UnifiedToolModalData | null>(null);
  const [accountMenuOpen, setAccountMenuOpen] = useState(false);
  const [openRenderMenuId, setOpenRenderMenuId] = useState<string | null>(null);
  const accountMenuRef = useRef<HTMLDivElement | null>(null);

  // Close dropdown menus on outside click or Escape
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
      }
    };
    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, []);

  // Fetch billing entitlement & credits with real-time refresh listeners
  useEffect(() => {
    if (!user?.id) return;
    const currentUserId = user.id;
    let active = true;
    async function fetchBilling() {
      try {
        const res = await fetch(
          `/api/billing/entitlement?userId=${encodeURIComponent(currentUserId)}&email=${encodeURIComponent(user?.email || "")}`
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

    void fetchBilling();

    const handleRefresh = () => {
      void fetchBilling();
    };
    window.addEventListener("billing:refresh", handleRefresh);
    window.addEventListener("focus", handleRefresh);

    return () => {
      active = false;
      window.removeEventListener("billing:refresh", handleRefresh);
      window.removeEventListener("focus", handleRefresh);
    };
  }, [user]);

  const loadHistoryForUser = useCallback(async (currentUserId: string) => {
    try {
      const res = await fetch(`/api/videos/history?userId=${encodeURIComponent(currentUserId)}`);
      const payload = await res.json().catch(() => ({}));
      if (!res.ok || !payload.ok) {
        setHistoryError(payload.error || "Unable to load recent renders.");
        return;
      }
      setHistoryError(null);
      if (Array.isArray(payload.renders)) {
        const normalized: RecentRender[] = payload.renders.slice(0, 8).map((r: Record<string, unknown>, idx: number) => {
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
      const res = await fetch(`/api/videos/history?userId=${encodeURIComponent(currentUserId)}`).catch(() => null);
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
        const normalized: RecentRender[] = payload.renders.slice(0, 8).map((r: Record<string, unknown>, idx: number) => {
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
  }, [activeCategory, searchQuery]);

  const firstName = getUserDisplayName(user);
  const initials = getUserInitials(user);

  const renderStudioCard = (tool: VideoToolCard) => {
    const Icon = tool.icon;
    const isFree = tool.badge?.startsWith("FREE");
    const isComingSoon = tool.badge === "Coming Soon";

    return (
      <Link
        key={tool.id}
        href={tool.slug}
        className="group flex flex-col overflow-hidden rounded-2xl border border-slate-200/90 bg-white transition-all duration-200 hover:-translate-y-0.5 hover:border-slate-300 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500/40"
      >
        <div className="relative aspect-[16/9] w-full overflow-hidden bg-slate-100">
          {tool.imageCard ? (
            <Image
              src={optimizeCloudinary(tool.imageCard, 640)}
              alt={tool.title}
              fill
              sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
              className="object-cover transition-transform duration-300 group-hover:scale-[1.03]"
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center bg-slate-50">
              <Icon className="h-8 w-8 text-slate-400" />
            </div>
          )}
          <div className="absolute inset-x-0 top-0 flex items-center justify-between p-3">
            <span className="rounded-md bg-white/95 px-2 py-0.5 text-[11px] font-semibold tracking-tight text-slate-800 shadow-sm backdrop-blur-sm">
              {tool.aspectRatio}
            </span>
            {isFree && (
              <span className="rounded-md bg-emerald-600 px-2 py-0.5 text-[11px] font-semibold text-white shadow-sm">
                FREE · 5/Day
              </span>
            )}
            {isComingSoon && (
              <span className="rounded-md bg-slate-900/80 px-2 py-0.5 text-[11px] font-medium text-white backdrop-blur-sm">
                Coming Soon
              </span>
            )}
          </div>
        </div>

        <div className="flex flex-1 flex-col justify-between p-4">
          <div>
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <div className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${tool.iconBgClass}`}>
                  <Icon className={`h-4 w-4 ${tool.iconColorClass}`} />
                </div>
                <h3 className="text-[15px] font-semibold tracking-tight text-slate-900 group-hover:text-orange-600 transition-colors">
                  {tool.title}
                </h3>
              </div>
              <ArrowRight className="mt-1.5 h-4 w-4 shrink-0 text-slate-300 transition-all group-hover:translate-x-0.5 group-hover:text-orange-600" />
            </div>
            <p className="mt-2.5 line-clamp-2 text-[13px] leading-relaxed text-slate-600">
              {tool.description}
            </p>
          </div>
        </div>
      </Link>
    );
  };

  return (
    <div className="min-h-screen bg-white text-slate-900">
      <Suspense fallback={null}>
        <QueryRedirectHandler />
      </Suspense>

      {/* Sticky Single-Row Light Header */}
      <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/95 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-5 min-w-0">
            <Link href="/dashboard" className="shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500/40 rounded-lg">
              <BrandLogo />
            </Link>

            <nav aria-label="Dashboard sections" className="flex items-center gap-1 rounded-xl bg-slate-100/80 p-1">
              <button
                type="button"
                onClick={() => setDashboardTab("studios")}
                className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 sm:px-3 py-1.5 text-xs sm:text-sm font-medium transition-all cursor-pointer ${
                  dashboardTab === "studios"
                    ? "bg-white text-slate-900 shadow-xs"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                <LayoutGrid className="h-3.5 w-3.5 hidden sm:inline" />
                <span>Studios</span>
              </button>
              <button
                type="button"
                onClick={() => setDashboardTab("history")}
                className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 sm:px-3 py-1.5 text-xs sm:text-sm font-medium transition-all cursor-pointer ${
                  dashboardTab === "history"
                    ? "bg-white text-slate-900 shadow-xs"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                <Film className="h-3.5 w-3.5 hidden sm:inline" />
                <span>Generated Videos</span>
              </button>
              <button
                type="button"
                onClick={() => setDashboardTab("announcements")}
                className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 sm:px-3 py-1.5 text-xs sm:text-sm font-medium transition-all cursor-pointer ${
                  dashboardTab === "announcements"
                    ? "bg-white text-slate-900 shadow-xs"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                <Bell className="h-3.5 w-3.5 hidden sm:inline" />
                <span>Updates</span>
              </button>
            </nav>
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
                  className="absolute right-0 mt-2 w-60 origin-top-right rounded-2xl border border-slate-200 bg-white p-1.5 shadow-lg ring-1 ring-black/5"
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
                      <span>Generated Videos</span>
                      <Film className="h-3.5 w-3.5 text-slate-400" />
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
          <div className="space-y-10">
            {/* Compact Welcome Header */}
            <section className="flex flex-col justify-between gap-5 border-b border-slate-200/80 pb-7 sm:flex-row sm:items-end">
              <div className="space-y-1.5">
                <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
                  {firstName ? `Welcome back, ${firstName}` : "Creator Workspace"}
                </h1>
                <p className="max-w-2xl text-sm text-slate-600">
                  Pick a studio to generate 1080p YouTube explainers, facecam edits, or vertical captions in the cloud.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                <Link
                  href="/dashboard/faceless-video"
                  className="inline-flex items-center gap-2 rounded-xl bg-orange-600 px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-orange-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500/50"
                >
                  <span>New Faceless Video</span>
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  href="/dashboard/auto-caption"
                  className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition-colors hover:border-slate-300 hover:bg-slate-50"
                >
                  <span>Auto Caption</span>
                  <span className="rounded-md bg-emerald-50 px-1.5 py-0.5 text-[11px] font-semibold text-emerald-700">
                    Free
                  </span>
                </Link>
              </div>
            </section>

            {/* Featured Studios */}
            <section aria-labelledby="featured-studios-heading" className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h2 id="featured-studios-heading" className="text-base font-semibold tracking-tight text-slate-900">
                    Featured Studios
                  </h2>
                  <p className="text-xs text-slate-500">
                    Most used workflows across YouTube, Reels, and Shorts
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
                {FEATURED_STUDIO_ITEMS.map((item) => {
                  const tool = TOOL_BY_ID.get(item.id);
                  if (!tool) return null;
                  return (
                    <Link
                      key={item.id}
                      href={tool.slug}
                      className="group relative flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-[#FAFAFA] transition-all duration-200 hover:-translate-y-0.5 hover:border-slate-300 hover:bg-white hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500/40"
                    >
                      <div className="relative aspect-[16/9] w-full overflow-hidden bg-slate-100">
                        {tool.imageCard && (
                          <Image
                            src={optimizeCloudinary(tool.imageCard, 720)}
                            alt={item.title}
                            fill
                            sizes="(max-width: 768px) 100vw, 33vw"
                            className="object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                          />
                        )}
                        <div className="absolute inset-x-0 top-0 flex items-center justify-between p-3">
                          <span className="rounded-md bg-white/95 px-2.5 py-1 text-[11px] font-semibold text-slate-800 shadow-sm backdrop-blur-sm">
                            {item.label}
                          </span>
                          {item.tag && (
                            <span className="rounded-md bg-emerald-600 px-2.5 py-1 text-[11px] font-semibold text-white shadow-sm">
                              {item.tag}
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="flex flex-1 flex-col justify-between p-5">
                        <div>
                          <h3 className="text-base font-semibold tracking-tight text-slate-900 group-hover:text-orange-600 transition-colors">
                            {item.title}
                          </h3>
                          <p className="mt-1.5 text-[13px] leading-relaxed text-slate-600">
                            {item.subtitle}
                          </p>
                        </div>
                        <div className="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold text-orange-600">
                          <span>{item.cta}</span>
                          <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
                        </div>
                      </div>
                    </Link>
                  );
                })}
              </div>
            </section>

            {/* Recent Cloud Renders (always visible on Studios tab) */}
            <section aria-labelledby="recent-renders-heading" className="space-y-4">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <h2 id="recent-renders-heading" className="text-base font-semibold tracking-tight text-slate-900">
                    Recent Cloud Renders
                  </h2>
                  <p className="text-xs text-slate-500">
                    Your latest exported videos ready to preview or download
                  </p>
                </div>
                {recentRenders.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setDashboardTab("history")}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-slate-600 hover:text-orange-600 transition-colors cursor-pointer"
                  >
                    <span>View all</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>

              {historyLoading ? (
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                  {[0, 1, 2, 3].map((idx) => (
                    <div
                      key={idx}
                      className="overflow-hidden rounded-2xl border border-slate-200/80 bg-[#FAFAFA] p-3"
                    >
                      <div className="aspect-video w-full animate-pulse rounded-xl bg-slate-200/80" />
                      <div className="mt-3 h-4 w-3/4 animate-pulse rounded bg-slate-200/80" />
                      <div className="mt-2 h-3 w-1/2 animate-pulse rounded bg-slate-200/60" />
                    </div>
                  ))}
                </div>
              ) : historyError ? (
                <div className="flex flex-col items-start justify-between gap-4 rounded-2xl border border-red-200 bg-red-50/50 p-5 sm:flex-row sm:items-center">
                  <div className="flex items-center gap-3">
                    <AlertCircle className="h-5 w-5 shrink-0 text-red-600" />
                    <div>
                      <p className="text-sm font-semibold text-slate-900">Could not load recent renders</p>
                      <p className="text-xs text-slate-600">{historyError}</p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={fetchHistory}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                  >
                    <RefreshCw className="h-3.5 w-3.5" />
                    <span>Retry</span>
                  </button>
                </div>
              ) : recentRenders.length === 0 ? (
                <div className="flex flex-col items-start justify-between gap-4 rounded-2xl border border-dashed border-slate-200 bg-[#FAFAFA] p-6 sm:flex-row sm:items-center">
                  <div className="flex items-center gap-3.5">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-500">
                      <Film className="h-5 w-5" />
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-slate-900">No cloud renders yet</p>
                      <p className="text-xs text-slate-500">
                        Generate your first video in Faceless Video or Auto Caption to see it here.
                      </p>
                    </div>
                  </div>
                  <Link
                    href="/dashboard/auto-caption"
                    className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:border-slate-300 hover:bg-slate-50"
                  >
                    <span>Try Auto Caption Free</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                  {recentRenders.slice(0, 4).map((render) => {
                    const videoUrl = render.outputUrl || render.outputFile || "";
                    const renderTitle = render.title || getModeLabel(render.mode);
                    const aspect = render.aspectRatio || (render.mode?.toLowerCase().includes("short") || render.mode === "autoCaption" ? "9:16" : "16:9");
                    const isMenuOpen = openRenderMenuId === render.renderId;

                    return (
                      <div
                        key={render.renderId}
                        className="flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white transition-all hover:border-slate-300 hover:shadow-sm"
                      >
                        <div className="relative aspect-video w-full overflow-hidden bg-slate-900">
                          {videoUrl ? (
                            <video
                              src={`${videoUrl}#t=0.5`}
                              muted
                              playsInline
                              preload="metadata"
                              className="h-full w-full object-cover opacity-90"
                            />
                          ) : (
                            <div className="flex h-full w-full items-center justify-center bg-slate-100 text-slate-400">
                              <Film className="h-6 w-6" />
                            </div>
                          )}
                          <div className="absolute inset-x-0 top-0 flex items-center justify-between p-2.5">
                            <span className="rounded-md bg-white/95 px-2 py-0.5 text-[10px] font-semibold text-slate-800 shadow-xs">
                              {aspect}
                            </span>
                            <span className="inline-flex items-center gap-1 rounded-md bg-white/95 px-2 py-0.5 text-[10px] font-semibold text-emerald-700 shadow-xs">
                              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                              Ready
                            </span>
                          </div>
                        </div>

                        <div className="flex flex-1 flex-col justify-between p-3.5">
                          <div>
                            <h3 className="truncate text-sm font-semibold text-slate-900" title={renderTitle}>
                              {renderTitle}
                            </h3>
                            <p className="mt-0.5 text-[11px] text-slate-500">
                              {getModeLabel(render.mode)} · {formatRenderTimestamp(render.createdAt)}
                            </p>
                          </div>

                          <div className="mt-3 flex items-center gap-1.5 pt-2 border-t border-slate-100">
                            {videoUrl && (
                              <button
                                type="button"
                                onClick={() => setPreviewRender(render)}
                                className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-slate-100 px-2.5 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-200/80 transition-colors cursor-pointer"
                              >
                                <Play className="h-3 w-3" />
                                <span>Preview</span>
                              </button>
                            )}
                            {videoUrl && (
                              <a
                                href={videoUrl}
                                download
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-orange-50 px-2.5 py-1.5 text-xs font-semibold text-orange-700 hover:bg-orange-100 transition-colors"
                              >
                                <Download className="h-3 w-3" />
                                <span>Download</span>
                              </a>
                            )}
                            {videoUrl && (
                              <div className="relative" data-render-menu>
                                <button
                                  type="button"
                                  aria-label="More actions"
                                  onClick={() =>
                                    setOpenRenderMenuId((prev) =>
                                      prev === render.renderId ? null : render.renderId
                                    )
                                  }
                                  className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-slate-200 text-slate-500 hover:bg-slate-50 hover:text-slate-800 cursor-pointer"
                                >
                                  <MoreHorizontal className="h-3.5 w-3.5" />
                                </button>
                                {isMenuOpen && (
                                  <div className="absolute right-0 bottom-full mb-1.5 z-20 w-40 rounded-xl border border-slate-200 bg-white p-1 shadow-lg">
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setOpenRenderMenuId(null);
                                        setQrModalVideo({ url: videoUrl, title: renderTitle });
                                      }}
                                      className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
                                    >
                                      <QrCode className="h-3.5 w-3.5 text-slate-500" />
                                      <span>Phone QR</span>
                                    </button>
                                    <a
                                      href={videoUrl}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      onClick={() => setOpenRenderMenuId(null)}
                                      className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                                    >
                                      <ExternalLink className="h-3.5 w-3.5 text-slate-500" />
                                      <span>Open</span>
                                    </a>
                                  </div>
                                )}
                              </div>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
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

                <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                  {/* Category Pills */}
                  <div className="flex flex-wrap items-center gap-1.5">
                    {(
                      [
                        { id: "all", label: "All" },
                        { id: "flagship", label: "Flagship Creation" },
                        { id: "repurpose", label: "Repurpose & Captions" },
                        { id: "explainers", label: "Specialized Explainers" },
                        { id: "audio", label: "Audio Studio" },
                      ] as const
                    ).map((cat) => (
                      <button
                        key={cat.id}
                        type="button"
                        onClick={() => setActiveCategory(cat.id)}
                        className={`rounded-full px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                          activeCategory === cat.id
                            ? "bg-slate-900 text-white"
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
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Search studios..."
                      aria-label="Search studios"
                      className="w-full rounded-xl border border-slate-200 bg-[#FAFAFA] py-2 pl-9 pr-8 text-xs text-slate-900 placeholder:text-slate-400 focus:border-orange-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-orange-500/15"
                    />
                    {searchQuery && (
                      <button
                        type="button"
                        aria-label="Clear search"
                        onClick={() => setSearchQuery("")}
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              </div>

              {visibleSections.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-slate-200 bg-[#FAFAFA] px-6 py-12 text-center">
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
                    }}
                    className="mt-4 inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                  >
                    <span>Reset filters</span>
                  </button>
                </div>
              ) : (
                <div className="space-y-10">
                  {visibleSections.map((section) => (
                    <div key={section.id} className="space-y-4">
                      <div className="flex items-baseline justify-between gap-2">
                        <div>
                          <h3 className="text-sm font-semibold text-slate-900">{section.label}</h3>
                          <p className="text-xs text-slate-500">{section.subtitle}</p>
                        </div>
                        <span className="text-xs font-medium text-slate-400">
                          {section.tools.length} {section.tools.length === 1 ? "studio" : "studios"}
                        </span>
                      </div>
                      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
                        {section.tools.map((tool) => renderStudioCard(tool))}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>
        )}

        {dashboardTab === "history" && (
          <GeneratedVideosTab
            renders={recentRenders}
            onOpenStudio={() => setDashboardTab("studios")}
            loading={historyLoading}
            error={historyError}
            onRetry={fetchHistory}
          />
        )}

        {dashboardTab === "announcements" && <AnnouncementsTab />}
      </main>

      {/* Inline Recent Render Preview Modal */}
      {previewRender && (previewRender.outputUrl || previewRender.outputFile) && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs"
          onClick={() => setPreviewRender(null)}
        >
          <div
            className="w-full max-w-2xl overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl"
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
                href={previewRender.outputUrl || previewRender.outputFile}
                download
                target="_blank"
                rel="noopener noreferrer"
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

      <WelcomeModal />
    </div>
  );
}
