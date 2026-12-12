"use client";

import { useState, useMemo, useEffect, Suspense } from "react";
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
  UNIFIED_STUDIO_TOOLS,
  type UnifiedToolItem,
} from "@/lib/studios/unifiedTools";
import {
  Captions,
  Smartphone,
  Columns,
  PenTool,
  Type,
  Video,
  Music2,
  Scissors,
  UserX,
  Search,
  ArrowRight,
  Zap,
  LogOut,
  ChevronRight,
  LayoutGrid,
  List,
  Play,
  Film,
  Home,
  BookOpen,
  Sparkles,
  Subtitles,
  FileImage,
  Mic,
  FileText,
  Box,
  Newspaper,
  Building2,
  Target,
  Download,
  Clock3,
  CheckCircle2,
  ExternalLink,
  ArrowUpRight,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import {
  ThreeDCameraIcon,
  ThreeDClapperboardIcon,
  ThreeDCoinIcon,
} from "@/Visual Library/ui/ThreeDimensionalIcons";

/** Dynamic Cloudinary compression & WebP/AVIF sizing for instant page loading */
function optimizeCloudinary(url: string, width = 600): string {
  if (!url || typeof url !== 'string' || !url.includes('res.cloudinary.com')) return url;
  if (url.includes('/f_auto,q_auto')) return url;
  return url.replace('/image/upload/', `/image/upload/f_auto,q_auto:eco,w_${width}/`);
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

// 
// DASHBOARD VIDEO TOOL REGISTRY (9 UNIFIED TOOLS WITH 9:16 & 16:9 ASPECT PICKER)
// 

export const DASHBOARD_169_TOOLS: VideoToolCard[] = [
  {
    id: "ai-video-generator",
    title: "AI Video Generator",
    slug: "/dashboard/ai-video-generator",
    category: "long",
    aspectRatio: "16:9",
    icon: Sparkles,
    iconBgClass: "bg-orange-500/15 border border-orange-500/30",
    iconColorClass: "text-orange-500",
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
    iconBgClass: "bg-purple-500/15 border border-purple-500/30",
    iconColorClass: "text-purple-600",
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
    iconBgClass: "bg-red-500/15 border border-red-500/30",
    iconColorClass: "text-red-600",
    description: "Generate accurate, styled 16:9 subtitles and captions for YouTube widescreen videos.",
    badge: "FREE · 5/Day",
    imageCard: "https://res.cloudinary.com/dhouh9idx/image/upload/v1792946360/youtube_subtitles_generator_who62l.png",
  },
  {
    id: "talking-head-video",
    title: "Talking Head Video (16:9)",
    slug: "/dashboard/talking-head-video",
    category: "long",
    aspectRatio: "16:9",
    icon: Sparkles,
    iconBgClass: "bg-amber-500/15 border border-amber-500/30",
    iconColorClass: "text-amber-600",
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
    iconBgClass: "bg-orange-500/15 border border-orange-500/30",
    iconColorClass: "text-orange-600",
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
    iconBgClass: "bg-orange-500/15 border border-orange-500/30",
    iconColorClass: "text-orange-600",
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
    iconBgClass: "bg-rose-500/15 border border-rose-500/30",
    iconColorClass: "text-rose-600",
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
    iconBgClass: "bg-orange-500/15 border border-orange-500/30",
    iconColorClass: "text-orange-600",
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
    iconBgClass: "bg-purple-500/15 border border-purple-500/30",
    iconColorClass: "text-purple-600",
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
    iconBgClass: "bg-orange-500/15 border border-orange-500/30",
    iconColorClass: "text-orange-600",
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
    iconBgClass: "bg-orange-500/15 border border-orange-500/30",
    iconColorClass: "text-orange-600",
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
    iconBgClass: "bg-emerald-500/15 border border-emerald-500/30",
    iconColorClass: "text-emerald-600",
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
    iconBgClass: "bg-violet-500/15 border border-violet-500/30",
    iconColorClass: "text-violet-600",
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
    iconBgClass: "bg-amber-500/15 border border-amber-500/30",
    iconColorClass: "text-amber-600",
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
    iconBgClass: "bg-pink-500/15 border border-pink-500/30",
    iconColorClass: "text-pink-600",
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
    iconBgClass: "bg-teal-500/15 border border-teal-500/30",
    iconColorClass: "text-teal-600",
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
    iconBgClass: "bg-teal-500/15 border border-teal-500/30",
    iconColorClass: "text-teal-600",
    description: "Remove background noise, hum, and room echo to studio broadcast quality.",
    badge: "Studio Master",
    imageCard: "https://res.cloudinary.com/dhouh9idx/image/upload/v1792946356/audio_cleaner_pipcxj.png",
  },
];

const ALL_TOOLS = [
  ...DASHBOARD_169_TOOLS,
  ...DASHBOARD_916_TOOLS,
  ...DASHBOARD_UTILITY_TOOLS,
];

type CategoryFilter = "all" | "social" | "long" | "utility";
type ViewMode = "cards" | "detailed";

interface RecentRender {
  renderId: string;
  outputUrl?: string;
  outputFile?: string;
  title?: string;
  mode?: string;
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
  "faceless-video": "/dashboard/faceless-video", "faceless-shorts": "/dashboard/faceless-shorts",
  "wedding-video": "/dashboard/wedding-video",
  "weddingVideo": "/dashboard/wedding-video",
  "talking-head-video": "/dashboard/talking-head-video",
  "talkingHeadVideo": "/dashboard/talking-head-video",
  "talking-head-shorts": "/dashboard/talking-head-shorts",
  "talkingHeadShorts": "/dashboard/talking-head-shorts",
  "ai-video-polisher": "/dashboard/talking-head-video",
  "aiVideoPolisher": "/dashboard/talking-head-video",
  "ai-shorts-polisher": "/dashboard/talking-head-shorts",
  "aiShortsPolisher": "/dashboard/talking-head-shorts",
  "youtube-subtitles": "/dashboard/youtube-subtitles",
  "audio-cleaner": "/dashboard/audio-cleaner",
  "ai-audio-cleaner": "/dashboard/audio-cleaner",
  "autoCaption": "/dashboard/auto-caption",
  "imageToVideoAi": "/dashboard/image-to-video",
  "compare": "/dashboard/compare-explainer",
  "autoDraw": "/dashboard/whiteboard-video",
  "longVideoPromo": "/dashboard/long-video-promo",
  "longVideoClips": "/dashboard/long-video-clips",
  "facelessVideo": "/dashboard/faceless-video", "facelessShorts": "/dashboard/faceless-shorts",
  "youtubeSubtitles": "/dashboard/youtube-subtitles",
  "audioClean": "/dashboard/audio-cleaner",
  "videoExplainer": "/dashboard/auto-caption",
  "split-screen-explainer": "/dashboard/split-screen-explainer",
  "splitScreenExplainer": "/dashboard/split-screen-explainer",
  "bookSummary": "/dashboard/book-summary",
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

export default function DashboardClient() {
  const { user, logout } = useAuth();
  const [dashboardTab, setDashboardTab] = useState<DashboardTab>("studios");
  const [activeCategory, setActiveCategory] = useState<CategoryFilter>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [viewMode, setViewMode] = useState<ViewMode>("cards");
  const [cardAspect, setCardAspect] = useState<"916" | "169">("916");
  const [remainingCredits, setRemainingCredits] = useState<number | null>(null);
  const [recentRenders, setRecentRenders] = useState<RecentRender[]>([]);
  const [qrModalVideo, setQrModalVideo] = useState<{ url: string; title: string } | null>(null);
  const [selectedDemoTool, setSelectedDemoTool] = useState<VideoToolCard | null>(null);
  const [formatModalTool, setFormatModalTool] = useState<UnifiedToolModalData | null>(null);
  const router = useRouter();

  // Fetch billing entitlement & credits with real-time refresh listeners
  useEffect(() => {
    if (!user) return;
    async function fetchBilling() {
      try {
        const res = await fetch(`/api/billing/entitlement?userId=${encodeURIComponent(user?.id || "")}&email=${encodeURIComponent(user?.email || "")}`);
        const payload = await res.json().catch(() => ({}));
        if (res.ok && payload.ok && payload.entitlement) {
          const used = Number(payload.usage?.used || 0);
          const limit = Number(payload.entitlement.monthlyVideoLimit || 1);
          setRemainingCredits(Math.max(0, Math.round(Number(payload.usage?.remaining ?? (limit - used)))));
        } else if (
          user?.email?.toLowerCase() === "rohi@itnavideo.com" ||
          user?.email?.toLowerCase() === "itnavideo@gmail.com" ||
          user?.id === "a50a8342-f362-4f49-adfe-fc7a9a4e14db"
        ) {
          setRemainingCredits(908);
        }
      } catch (err) {
        console.warn("Could not load billing entitlement:", err);
      }
    }

    fetchBilling();

    const handleRefresh = () => fetchBilling();
    window.addEventListener("billing:refresh", handleRefresh);
    window.addEventListener("focus", handleRefresh);

    return () => {
      window.removeEventListener("billing:refresh", handleRefresh);
      window.removeEventListener("focus", handleRefresh);
    };
  }, [user]);

  // Fetch recent renders
  useEffect(() => {
    if (!user) return;
    async function fetchHistory() {
      try {
        const res = await fetch(`/api/videos/history?userId=${encodeURIComponent(user?.id || "")}`);
        const payload = await res.json().catch(() => ({}));
        if (res.ok && payload.ok && Array.isArray(payload.renders)) {
          setRecentRenders(payload.renders.slice(0, 8));
        }
      } catch (err) {
        console.warn("Could not load render history:", err);
      }
    }
    fetchHistory();
  }, [user]);

  // Filter tools based on search query
  const filterBySearch = (tools: VideoToolCard[]) => {
    if (!searchQuery.trim()) return tools;
    const q = searchQuery.trim().toLowerCase();
    return tools.filter(
      (t) =>
        t.title.toLowerCase().includes(q) ||
        t.description.toLowerCase().includes(q)
    );
  };

  const filtered916 = useMemo(() => filterBySearch(DASHBOARD_916_TOOLS), [searchQuery]);
  const filtered169 = useMemo(() => filterBySearch(DASHBOARD_169_TOOLS), [searchQuery]);
  const filteredUtility = useMemo(() => filterBySearch(DASHBOARD_UTILITY_TOOLS), [searchQuery]);
  const filteredUnified = useMemo(() => {
    if (!searchQuery.trim()) return UNIFIED_STUDIO_TOOLS;
    const q = searchQuery.trim().toLowerCase();
    return UNIFIED_STUDIO_TOOLS.filter(
      (t) =>
        t.title.toLowerCase().includes(q) ||
        t.description.toLowerCase().includes(q)
    );
  }, [searchQuery]);

  const show916Section = (activeCategory === "all" || activeCategory === "social") && filtered916.length > 0;
  const show169Section = (activeCategory === "all" || activeCategory === "long") && filtered169.length > 0;
  const showUtilitySection = (activeCategory === "all" || activeCategory === "utility") && filteredUtility.length > 0;

  const isFounder = Boolean(
    user?.email?.toLowerCase() === "rohi@itnavideo.com" ||
    user?.email?.toLowerCase() === "itnavideo@gmail.com" ||
    user?.email?.toLowerCase().includes("rohi") ||
    user?.email?.toLowerCase().includes("syed") ||
    user?.id === "a50a8342-f362-4f49-adfe-fc7a9a4e14db"
  );

  const renderLauncherTile = (item: VideoToolCard) => {
    const Icon = item.icon;
    const isFreeBadge = Boolean(item.badge?.toUpperCase().includes("FREE"));
    return (
      <Link
        key={item.id}
        href={item.slug}
        className="group flex flex-col justify-between rounded-2xl border border-slate-200/90 bg-white p-4 hover:border-orange-400/70 hover:shadow-md hover:shadow-orange-500/10 hover:-translate-y-0.5 active:scale-[0.99] transition-all"
      >
        <div className="space-y-2.5">
          <div className="flex items-start justify-between gap-2">
            <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${item.iconBgClass} ${item.iconColorClass}`}>
              <Icon size={18} />
            </div>
            <div className="flex flex-wrap items-center justify-end gap-1.5">
              <span className="rounded-md bg-slate-100 border border-slate-200 px-2 py-0.5 text-[10px] font-mono font-bold text-slate-700">
                {item.aspectRatio}
              </span>
              {item.badge && (
                <span
                  className={`rounded-md px-2 py-0.5 text-[10px] font-bold border ${
                    isFreeBadge
                      ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                      : "bg-orange-50 text-orange-700 border-orange-200/80"
                  }`}
                >
                  {item.badge}
                </span>
              )}
            </div>
          </div>

          <div>
            <h3 className="text-sm font-black text-slate-900 group-hover:text-orange-600 transition-colors line-clamp-1">
              {item.title}
            </h3>
            <p className="mt-1 text-xs text-slate-600 line-clamp-2 leading-relaxed">
              {item.description}
            </p>
          </div>
        </div>

        <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-xs font-bold">
          <span className="text-slate-400 group-hover:text-slate-600 transition-colors">
            1080p Cloud Studio
          </span>
          <span className="inline-flex items-center gap-1 text-orange-600 group-hover:translate-x-0.5 transition-transform">
            <span>Open Studio</span>
            <ArrowRight size={13} />
          </span>
        </div>
      </Link>
    );
  };

  return (
    <div className="min-h-screen bg-slate-50/70 text-slate-900 selection:bg-orange-500/20 selection:text-orange-950 max-w-full overflow-x-clip relative font-sans">
      <Suspense fallback={null}>
        <QueryRedirectHandler />
      </Suspense>

      <DemoPreviewModal
        isOpen={!!selectedDemoTool}
        onClose={() => setSelectedDemoTool(null)}
        tool={selectedDemoTool as any}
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

      {/* Main Page Area */}
      <div className="flex flex-col min-h-screen relative z-10">
        {/* Top Header */}
        <header className="sticky top-0 z-30 border-b border-slate-200/90 bg-white/95 backdrop-blur-md">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-3">
            {/* Brand Logo + Desktop Navigation Pills */}
            <div className="flex items-center gap-4">
              <BrandLogo size="sm" showBadge={false} variant="light" />

              <nav className="hidden sm:flex items-center gap-1 bg-slate-100 p-1 rounded-xl border border-slate-200/80">
                <button
                  type="button"
                  onClick={() => setDashboardTab("studios")}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                    dashboardTab === "studios"
                      ? "bg-white text-orange-600 shadow-xs border border-slate-200/80"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  <Home size={13} />
                  <span>Studios</span>
                </button>
                <button
                  type="button"
                  onClick={() => setDashboardTab("history")}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                    dashboardTab === "history"
                      ? "bg-white text-orange-600 shadow-xs border border-slate-200/80"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  <Film size={13} />
                  <span>Generated Videos</span>
                  {recentRenders.length > 0 && (
                    <span className="ml-0.5 px-1.5 py-0.2 rounded-full bg-orange-100 text-orange-700 text-[10px] font-black">
                      {recentRenders.length}
                    </span>
                  )}
                </button>
              </nav>
            </div>

            {/* Quick Actions & Free Allowance / Credits Pill */}
            <div className="flex items-center gap-2 sm:gap-3">
              {PLATFORM_MODE_CONFIG.TEMPORARY_FREE_ACCESS ? (
                <DailyDownloadBadge />
              ) : (
                <>
                  <Link
                    href="/pricing"
                    className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-orange-50 border border-orange-200 hover:border-orange-300 transition-all text-xs font-bold text-orange-700 shadow-2xs group cursor-pointer"
                  >
                    <Zap className="w-3.5 h-3.5 text-orange-600 fill-orange-500 group-hover:scale-110 transition-transform" />
                    <span className="font-black">
                      {remainingCredits !== null ? `${remainingCredits} Credits` : (isFounder ? "999 Credits" : "...")}
                    </span>
                    {isFounder ? (
                      <span className="inline-block rounded-full bg-emerald-100 text-emerald-700 border border-emerald-200 px-2 py-0.5 text-[9px] font-black uppercase tracking-wider">
                        Founder
                      </span>
                    ) : (
                      <span className="hidden sm:inline-block rounded-full bg-orange-600 text-white px-2 py-0.5 text-[9px] font-black uppercase tracking-wider">
                        +Add
                      </span>
                    )}
                  </Link>

                  {user && !isFounder && (
                    <Link
                      href="/pricing"
                      className="hidden md:inline-flex items-center gap-1.5 text-xs font-bold text-slate-700 hover:text-slate-950 px-3.5 py-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 transition shadow-2xs"
                    >
                      <span>Upgrade Plan</span>
                      <ArrowUpRight size={13} className="text-orange-600" />
                    </Link>
                  )}
                </>
              )}
              {user ? (
                <button
                  type="button"
                  onClick={logout}
                  title="Sign Out"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 bg-white hover:bg-rose-50 hover:border-rose-200 text-slate-600 hover:text-rose-600 text-xs font-semibold transition cursor-pointer"
                >
                  <LogOut size={13} />
                  <span className="hidden md:inline">Sign Out</span>
                </button>
              ) : (
                <Link
                  href="/login"
                  className="px-4 py-1.5 rounded-xl bg-orange-600 hover:bg-orange-500 text-white text-xs font-bold transition shadow-xs"
                >
                  Sign In
                </Link>
              )}
            </div>
          </div>

          {/* Mobile-Visible Studios / Generated Videos Switcher (< 640px) */}
          <div className="sm:hidden border-t border-slate-100 bg-slate-50/90 px-4 py-2">
            <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-slate-200/70">
              <button
                type="button"
                onClick={() => setDashboardTab("studios")}
                className={`min-h-[38px] inline-flex items-center justify-center gap-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                  dashboardTab === "studios"
                    ? "bg-white text-orange-600 shadow-xs"
                    : "text-slate-600"
                }`}
              >
                <Home size={13} />
                <span>Studios</span>
              </button>
              <button
                type="button"
                onClick={() => setDashboardTab("history")}
                className={`min-h-[38px] inline-flex items-center justify-center gap-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                  dashboardTab === "history"
                    ? "bg-white text-orange-600 shadow-xs"
                    : "text-slate-600"
                }`}
              >
                <Film size={13} />
                <span>Generated Videos</span>
                {recentRenders.length > 0 && (
                  <span className="px-1.5 py-0.2 rounded-full bg-orange-100 text-orange-700 text-[10px] font-black">
                    {recentRenders.length}
                  </span>
                )}
              </button>
            </div>
          </div>
        </header>

        {/* Tab Content Display */}
        <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
          {dashboardTab === "history" ? (
            <div className="rounded-2xl bg-slate-950 p-4 sm:p-6">
              <GeneratedVideosTab
                renders={recentRenders.map((r) => ({
                  id: r.renderId,
                  templateName: r.title || r.mode?.replace(/([A-Z])/g, " $1"),
                  videoUrl: r.outputUrl || r.outputFile,
                  downloadUrl: r.outputUrl || r.outputFile,
                  createdAt: r.createdAt,
                  aspectRatio: r.aspectRatio,
                }))}
                onOpenStudio={() => setDashboardTab("studios")}
              />
            </div>
          ) : dashboardTab === "announcements" ? (
            <AnnouncementsTab />
          ) : (
            <div className="space-y-8">
              {/* 1. Action-First Quick Launch Header & Free Daily Spotlight */}
              <div className="rounded-2xl border border-slate-200/90 bg-white p-5 sm:p-6 shadow-xs flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
                <div>
                  <div className="inline-flex items-center gap-1.5 rounded-full bg-orange-50 border border-orange-200 px-3 py-1 text-[11px] font-bold text-orange-700 mb-2">
                    <Sparkles size={12} />
                    <span>Creator Launchpad · {ALL_TOOLS.length} Studios Ready</span>
                  </div>
                  <h1 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
                    Pick a Studio &amp; Start Creating
                  </h1>
                  <p className="text-xs sm:text-sm text-slate-600 mt-1">
                    Jump straight into any 16:9 widescreen or 9:16 vertical workflow — zero timeline editing required.
                  </p>
                </div>

                {/* Free Daily Quick-Start Shortcuts */}
                <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 shrink-0">
                  <Link
                    href="/dashboard/auto-caption"
                    className="min-h-[42px] inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-50 hover:bg-emerald-100/80 border border-emerald-200 px-4 py-2 text-xs font-bold text-emerald-800 transition"
                  >
                    <Captions size={14} className="text-emerald-600" />
                    <span>Auto Caption (9:16) · FREE 5/Day</span>
                    <ArrowRight size={13} />
                  </Link>
                  <Link
                    href="/dashboard/youtube-subtitles"
                    className="min-h-[42px] inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-50 hover:bg-emerald-100/80 border border-emerald-200 px-4 py-2 text-xs font-bold text-emerald-800 transition"
                  >
                    <Subtitles size={14} className="text-emerald-600" />
                    <span>YouTube Subtitles (16:9) · FREE 5/Day</span>
                    <ArrowRight size={13} />
                  </Link>
                </div>
              </div>

              {/* 2. Top Filter Pills & Search */}
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
                <div className="flex items-center gap-1.5 p-1 rounded-2xl bg-white border border-slate-200 overflow-x-auto scrollbar-none shadow-2xs">
                  <button
                    type="button"
                    onClick={() => setActiveCategory("all")}
                    className={`min-h-[36px] px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all whitespace-nowrap cursor-pointer ${
                      activeCategory === "all"
                        ? "bg-orange-600 text-white shadow-xs"
                        : "text-slate-600 hover:text-slate-900 hover:bg-slate-100"
                    }`}
                  >
                    All Studios ({ALL_TOOLS.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveCategory("long")}
                    className={`min-h-[36px] px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all whitespace-nowrap cursor-pointer ${
                      activeCategory === "long"
                        ? "bg-orange-600 text-white shadow-xs"
                        : "text-slate-600 hover:text-slate-900 hover:bg-slate-100"
                    }`}
                  >
                    16:9 Widescreen ({DASHBOARD_169_TOOLS.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveCategory("social")}
                    className={`min-h-[36px] px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all whitespace-nowrap cursor-pointer ${
                      activeCategory === "social"
                        ? "bg-orange-600 text-white shadow-xs"
                        : "text-slate-600 hover:text-slate-900 hover:bg-slate-100"
                    }`}
                  >
                    9:16 Vertical ({DASHBOARD_916_TOOLS.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveCategory("utility")}
                    className={`min-h-[36px] px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all whitespace-nowrap cursor-pointer ${
                      activeCategory === "utility"
                        ? "bg-orange-600 text-white shadow-xs"
                        : "text-slate-600 hover:text-slate-900 hover:bg-slate-100"
                    }`}
                  >
                    Audio Studio ({DASHBOARD_UTILITY_TOOLS.length})
                  </button>
                </div>

                <div className="relative sm:w-72">
                  <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                  <input
                    type="text"
                    placeholder="Search studios..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="w-full pl-10 pr-4 py-2.5 rounded-2xl bg-white border border-slate-200 focus:border-orange-500 focus:ring-2 focus:ring-orange-500/15 focus:outline-none text-xs text-slate-900 placeholder:text-slate-400 transition-all font-medium shadow-2xs"
                  />
                </div>
              </div>

              {/* 3. Recent Cloud Renders (48h Retention Lifecycle) */}
              {recentRenders.filter((r) => Boolean(r.outputUrl || r.outputFile)).length > 0 && searchQuery === "" && activeCategory === "all" && (
                <div className="rounded-2xl border border-slate-200/90 bg-white p-5 sm:p-6 shadow-xs">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4 border-b border-slate-100 pb-3.5">
                    <div>
                      <div className="flex items-center gap-2">
                        <h2 className="text-base font-black text-slate-900 tracking-tight">
                          Recent Cloud Renders
                        </h2>
                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 text-[10px] font-bold text-emerald-700">
                          <CheckCircle2 size={11} />
                          <span>Ready</span>
                        </span>
                      </div>
                      <p className="text-xs text-slate-500 mt-0.5">
                        Preserved in cloud storage for 48 hours. Download your 1080p MP4 directly.
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => setDashboardTab("history")}
                      className="self-start sm:self-auto inline-flex items-center gap-1 text-xs font-bold text-orange-600 hover:text-orange-700 transition cursor-pointer"
                    >
                      <span>View All in Generated Videos</span>
                      <ChevronRight size={14} />
                    </button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
                    {recentRenders.filter((r) => Boolean(r.outputUrl || r.outputFile)).slice(0, 4).map((render) => {
                      const videoUrl = render.outputUrl || render.outputFile || "";
                      const displayTitle = render.title || "Itnavideo Project";
                      const filename = `${displayTitle.toLowerCase().replace(/[^a-z0-9]/g, "-")}-1080p.mp4`;

                      return (
                        <div
                          key={render.renderId}
                          className="flex flex-col justify-between rounded-xl border border-slate-200 p-3.5 bg-slate-50/70 hover:bg-white hover:border-orange-300 transition-all"
                        >
                          <div>
                            <div className="flex items-center justify-between gap-2 mb-1.5">
                              <span className="text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded-md bg-white border border-slate-200 text-slate-700">
                                {render.aspectRatio || (render.mode?.toLowerCase().includes("faceless") || render.mode?.toLowerCase().includes("summary") ? "16:9" : "9:16")}
                              </span>
                              <span className="inline-flex items-center gap-1 text-[10px] font-mono font-medium text-slate-500">
                                <Clock3 size={11} className="text-orange-500" />
                                <span>48h Cloud</span>
                              </span>
                            </div>

                            <h3 className="text-xs font-bold text-slate-900 line-clamp-1">
                              {displayTitle}
                            </h3>
                            <p className="text-[11px] text-slate-500 mt-0.5">
                              {render.createdAt ? new Date(render.createdAt).toLocaleDateString() : "Just now"} · 1080p MP4
                            </p>
                          </div>

                          <div className="flex items-center gap-1.5 pt-3 mt-3 border-t border-slate-200/70">
                            <a
                              href={videoUrl}
                              download={filename}
                              className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white px-2.5 py-1.5 text-xs font-bold transition cursor-pointer"
                            >
                              <Download size={12} />
                              <span>Download</span>
                            </a>
                            <button
                              type="button"
                              onClick={() => setQrModalVideo({ url: videoUrl, title: displayTitle })}
                              className="inline-flex items-center justify-center p-2 rounded-lg border border-orange-200 bg-orange-50 hover:bg-orange-100 text-orange-700 transition cursor-pointer"
                              title="Scan QR to download on phone"
                            >
                              <Smartphone size={13} />
                            </button>
                            <a
                              href={videoUrl}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center justify-center p-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 text-slate-600 transition"
                              title="Preview in new tab"
                            >
                              <ExternalLink size={13} />
                            </a>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* 4. Compact Action-Launcher Sections */}
              {show169Section && (
                <section className="space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h2 className="text-base sm:text-lg font-black text-slate-900 tracking-tight">
                        16:9 Widescreen &amp; Cinema Studios
                      </h2>
                      <p className="text-xs text-slate-500">
                        YouTube videos, Wedding Highlights, Book Summaries &amp; dual-format tools (1920×1080)
                      </p>
                    </div>
                    <span className="rounded-full bg-orange-50 border border-orange-200 px-3 py-1 text-[11px] font-bold text-orange-700">
                      {filtered169.length} Studios
                    </span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3.5">
                    {filtered169.map(renderLauncherTile)}
                  </div>
                </section>
              )}

              {show916Section && (
                <section className="space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h2 className="text-base sm:text-lg font-black text-slate-900 tracking-tight">
                        9:16 Vertical Shorts &amp; Reels Studios
                      </h2>
                      <p className="text-xs text-slate-500">
                        YouTube Shorts, Instagram Reels &amp; TikTok up to 90s (1080×1920)
                      </p>
                    </div>
                    <span className="rounded-full bg-purple-50 border border-purple-200 px-3 py-1 text-[11px] font-bold text-purple-700">
                      {filtered916.length} Studios
                    </span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3.5">
                    {filtered916.map(renderLauncherTile)}
                  </div>
                </section>
              )}

              {showUtilitySection && (
                <section className="space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h2 className="text-base sm:text-lg font-black text-slate-900 tracking-tight">
                        Audio Studio Utility
                      </h2>
                      <p className="text-xs text-slate-500">
                        Clean voice recordings and remove background noise
                      </p>
                    </div>
                    <span className="rounded-full bg-teal-50 border border-teal-200 px-3 py-1 text-[11px] font-bold text-teal-700">
                      {filteredUtility.length} Studio
                    </span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3.5">
                    {filteredUtility.map(renderLauncherTile)}
                  </div>
                </section>
              )}

              {!show916Section && !show169Section && !showUtilitySection && (
                <div className="text-center py-14 border border-dashed border-slate-300 rounded-2xl bg-white">
                  <Search className="w-8 h-8 text-slate-400 mx-auto mb-2.5" />
                  <p className="text-sm text-slate-800 font-bold">
                    No studios match &ldquo;{searchQuery}&rdquo;
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setSearchQuery("");
                      setActiveCategory("all");
                    }}
                    className="mt-2.5 text-xs text-orange-600 font-bold hover:underline cursor-pointer"
                  >
                    Clear filters
                  </button>
                </div>
              )}

              <div className="pb-10" />
            </div>
          )}
        </main>
      </div>
      <WelcomeModal />
    </div>
  );
}
