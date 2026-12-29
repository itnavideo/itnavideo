'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { getOptimizedCloudinaryUrl } from '@/lib/utils';
import {
  ArrowRight,
  BookOpen,
  Sparkles,
  Smartphone,
  Monitor,
  PenTool,
  Columns,
  LayoutGrid,
  Scissors,
  Film,
  Music2,
  Subtitles,
  UserX,
  Wand2,
  Zap,
  Heart,
  type LucideIcon,
} from 'lucide-react';
import FormatSelectorModal, { type UnifiedToolModalData } from '@/components/dashboard/shared/FormatSelectorModal';

export interface StudioItem {
  id: string;
  title: string;
  description: string;
  category: 'all' | 'popular' | 'shorts' | 'cinema' | 'explainers' | 'repurposing' | 'audio';
  badge?: string;
  isFree?: boolean;
  aspectRatio: '9:16' | '16:9' | '9:16 & 16:9' | 'Audio';
  comingSoon?: boolean;
  imageCard: string;
  shortsImageCard?: string;
  icon: LucideIcon;
  iconBgClass: string;
  iconColorClass: string;
  publicHref: string;
  singleHref?: string;
  modalData?: UnifiedToolModalData;
  keywords: string[];
}

export const ALL_15_STUDIOS: StudioItem[] = [
  // 1. Faceless Video (16:9 Cinema)
  {
    id: 'faceless-video',
    title: 'Faceless Video',
    description: 'Turn voiceovers & scripts into high-retention 16:9 YouTube videos with AI B-roll, visuals, and kinetic captions.',
    category: 'cinema',
    badge: '16:9 Cinema',
    aspectRatio: '16:9',
    imageCard: 'https://res.cloudinary.com/dhouh9idx/image/upload/v1794743849/Faceless_AI_Video_Creation_Infographic_ramnfp.png',
    icon: UserX,
    iconBgClass: 'bg-orange-500/10 border border-orange-500/20',
    iconColorClass: 'text-orange-600',
    publicHref: '/faceless-video',
    singleHref: '/dashboard/faceless-video',
    keywords: ['faceless', 'youtube', '16:9', 'voiceover', 'broll', 'cinema', 'documentary'],
  },


  // 1b. Faceless Shorts (9:16 Vertical)
  {
    id: 'faceless-shorts',
    title: 'Faceless Shorts',
    description: 'Turn voiceovers into viral 9:16 vertical Shorts with kinetic B-roll, SVG illustrations, and synced captions.',
    category: 'shorts',
    badge: '9:16 Viral Shorts',
    aspectRatio: '9:16',
    imageCard: 'https://res.cloudinary.com/dhouh9idx/image/upload/v1792945593/file_00000000806482119547c1b937b7e386_zsrmkb.png',
    icon: Film,
    iconBgClass: 'bg-orange-500/10 border border-orange-500/20',
    iconColorClass: 'text-orange-600',
    publicHref: '/faceless-shorts',
    singleHref: '/dashboard/faceless-shorts',
    keywords: ['faceless shorts', '9:16', 'reels', 'tiktok', 'youtube shorts', 'voiceover'],
  },

  // 2. Talking Head Video (16:9 Widescreen)
  {
    id: 'talking-head-video',
    title: 'Talking Head Video (16:9)',
    description: 'Long-form YouTube talking head videos with auto silence cuts, smart zoom punch-ins, B-roll overlays, and subtitles.',
    category: 'cinema',
    badge: '16:9 Talking Head',
    aspectRatio: '16:9',
    imageCard: 'https://res.cloudinary.com/dhouh9idx/image/upload/v1794744108/Professional_Studio_Presenter_with_Dream_Plan_Grow_Decor_vooqtc.png',
    icon: Sparkles,
    iconBgClass: 'bg-amber-500/10 border border-amber-500/20',
    iconColorClass: 'text-amber-600',
    publicHref: '/talking-head-video',
    singleHref: '/dashboard/talking-head-video',
    keywords: ['talking head', 'youtube', '16:9', 'zoom cuts', 'b-roll', 'silence removal'],
  },

  // 3. YouTube Subtitles (Unified Dual Aspect: 16:9 YouTube Subtitles & 9:16 Auto Captions)
  {
    id: 'youtube-subtitles',
    title: 'YouTube Subtitles',
    description: 'Add animated word-by-word karaoke captions with 32 presets. Choose between 16:9 YouTube Subtitles or 9:16 Auto Captions.',
    category: 'cinema',
    badge: '2 Free Trial',
    isFree: true,
    aspectRatio: '9:16 & 16:9',
    imageCard: 'https://res.cloudinary.com/dhouh9idx/image/upload/v1792946360/youtube_subtitles_generator_who62l.png',
    shortsImageCard: 'https://res.cloudinary.com/dhouh9idx/image/upload/v1792945595/file_00000000df688211bc2231047185512d_ifk1xc.png',
    icon: Subtitles,
    iconBgClass: 'bg-emerald-500/10 border border-emerald-500/20',
    iconColorClass: 'text-emerald-600',
    publicHref: '/youtube-subtitles-generator',
    modalData: {
      id: 'youtube-subtitles',
      title: 'YouTube Subtitles & Auto Captions',
      description: 'Select your subtitle format. New users get 2 free trial videos one-time across any studio with 32 presets and Whisper precision.',
      categoryBadge: 'New Users · 2 Free Videos',
      options: [
        {
          aspectRatio: '16:9',
          label: '16:9 YouTube Subtitles',
          sublabel: 'YouTube Videos · Landscape Captions',
          resolution: '1920×1080 Full HD',
          duration: 'Up to 5 Minutes',
          pricing: '1 Credit / min (2 Free Trial)',
          isFree: true,
          image: 'https://res.cloudinary.com/dhouh9idx/image/upload/v1792946360/youtube_subtitles_generator_who62l.png',
          href: '/dashboard/youtube-subtitles',
          features: [
            'Widescreen YouTube Subtitle Placement',
            'Burned Strips & Box Highlighting',
            'Dual-Language Subtitle Support',
            'High-Legibility Safe Zone Padding',
          ],
        },
        {
          aspectRatio: '9:16',
          label: '9:16 Vertical Captions',
          sublabel: 'Instagram Reels · Shorts · TikTok Vertical',
          resolution: '1080×1920 Full HD',
          duration: 'Up to 90 Seconds',
          pricing: '1 Credit (2 Free Trial)',
          isFree: true,
          image: 'https://res.cloudinary.com/dhouh9idx/image/upload/v1792945595/file_00000000df688211bc2231047185512d_ifk1xc.png',
          href: '/dashboard/auto-caption',
          features: [
            '32 TikTok & Reel Subtitle Presets',
            'Word-by-word Active Karaoke Glow',
            'Groq Whisper STT (±10ms sync)',
            'Custom Brand Font & Color Palettes',
          ],
        },
      ],
    },
    keywords: ['youtube', 'subtitles', 'captions', 'auto caption', 'karaoke', 'widescreen', '16:9', '9:16', 'free', 'whisper'],
  },


  // 6b. Screen Recording AI (Coming Soon)
  {
    id: 'screen-recording',
    title: 'Screen Recording AI',
    description: 'Upload multiple desktop or mobile screen recordings — AI trims setup/idle screens, applies semantic smart zoom, and renders.',
    category: 'explainers',
    badge: 'Coming Soon',
    comingSoon: true,
    aspectRatio: '9:16 & 16:9',
    imageCard: 'https://res.cloudinary.com/dhouh9idx/image/upload/v1793737269/Movies_Money_and_Big_Growth_ucpt53.png',
    shortsImageCard: 'https://res.cloudinary.com/dhouh9idx/image/upload/v1797794437/Laptop_Video_Zoom_Recording_Concept_puptly.png',
    icon: Scissors,
    iconBgClass: 'bg-orange-500/10 border border-orange-500/20',
    iconColorClass: 'text-orange-600',
    publicHref: '/dashboard/screen-recording',
    singleHref: '/dashboard/screen-recording',
    keywords: ['screen recording', 'tutorial', 'coding', 'walkthrough', 'smart zoom', 'mobile', 'desktop', '16:9', '9:16'],
  },

  // 6. Talking Head Video (9:16 Vertical)
  {
    id: 'ai-shorts-polisher',
    title: 'Talking Head Video',
    description: 'Face-tracked smart zoom punch-ins (+12%), silence trimmer (>0.4s), and kinetic word emphasis for talking head reels.',
    category: 'shorts',
    badge: '9:16 Talking Head',
    aspectRatio: '9:16',
    imageCard: 'https://res.cloudinary.com/dhouh9idx/image/upload/v1793737273/Enthusiastic_Creator_Explaining_Ideas_nvg1do.png',
    icon: Scissors,
    iconBgClass: 'bg-amber-500/10 border border-amber-500/20',
    iconColorClass: 'text-amber-600',
    publicHref: '/talking-head-shorts',
    singleHref: '/dashboard/talking-head-shorts',
    keywords: ['talking head', 'talking head video', 'shorts polisher', 'reels', 'zoom', 'silence', 'punch in'],
  },

  // 7. Whiteboard Animation (Dual Aspect)
  {
    id: 'whiteboard-video',
    title: 'Whiteboard Animation',
    description: 'Hand-drawn animated whiteboard stickman explainer videos with synchronized voiceover and doodle callouts.',
    category: 'explainers',
    badge: 'Doodle Explainer',
    aspectRatio: '9:16 & 16:9',
    imageCard: 'https://res.cloudinary.com/dhouh9idx/image/upload/v1794743849/Money_Saving_Tips_Infographic_sxwtuz.png',
    shortsImageCard: 'https://res.cloudinary.com/dhouh9idx/image/upload/v1792950977/file_00000000a8388211b1207dad39960dc7_ahvk9g.png',
    icon: PenTool,
    iconBgClass: 'bg-emerald-500/10 border border-emerald-500/20',
    iconColorClass: 'text-emerald-600',
    publicHref: '/whiteboard-video',
    singleHref: '/dashboard/whiteboard-video',
    keywords: ['whiteboard', 'animation', 'stickman', 'doodle', 'drawing', 'education', 'explainer'],
  },

  // 8. Compare Explainer Video (Dual Aspect)
  {
    id: 'compare-explainer',
    title: 'Compare Explainer Video',
    description: 'Side-by-side versus comparison showdowns with animated reaction characters, scorebars, and VS center badge.',
    category: 'explainers',
    badge: 'Versus Split',
    aspectRatio: '9:16 & 16:9',
    imageCard: 'https://res.cloudinary.com/dhouh9idx/image/upload/v1794744487/Option_A_vs_Option_B__Laptop_Comparison_tucwjk.png',
    shortsImageCard: 'https://res.cloudinary.com/dhouh9idx/image/upload/v1792946197/file_0000000035a48208ab4068beb2a66a7d_kctvo9.png',
    icon: Columns,
    iconBgClass: 'bg-violet-500/10 border border-violet-500/20',
    iconColorClass: 'text-violet-600',
    publicHref: '/compare-explainer',
    singleHref: '/dashboard/compare-explainer',
    keywords: ['compare', 'versus', 'vs', 'comparison', 'breakdown', 'side by side'],
  },

  // 9. Split Screen Explainer (Dual Aspect)
  {
    id: 'split-screen-explainer',
    title: 'Split Screen Explainer',
    description: 'Creator facecam at bottom with kinetic explainer graphics and chapter progress tracker at top.',
    category: 'explainers',
    badge: 'Creator Split',
    aspectRatio: '9:16 & 16:9',
    imageCard: 'https://res.cloudinary.com/dhouh9idx/image/upload/v1794744816/Smart_Investing__Build_Wealth_Wisely_aqdjgj.png',
    shortsImageCard: 'https://res.cloudinary.com/dhouh9idx/image/upload/v1792945581/file_0000000039948211a5955d513e5d104a_wzrget.png',
    icon: LayoutGrid,
    iconBgClass: 'bg-teal-500/10 border border-teal-500/20',
    iconColorClass: 'text-teal-600',
    publicHref: '/split-screen-explainer',
    singleHref: '/dashboard/split-screen-explainer',
    keywords: ['split screen', 'facecam', 'reaction', 'tutorial', 'chapters', 'pip'],
  },

  // 10. Viral Video Clips (Dual Aspect)
  {
    id: 'long-video-clips',
    title: 'Viral Video Clips',
    description: 'Turn long videos (up to 2 hours) into 60s viral Shorts in 1 click with AI hook detection scoring.',
    category: 'repurposing',
    badge: 'AI Hook Cutter',
    aspectRatio: '9:16 & 16:9',
    imageCard: 'https://res.cloudinary.com/dhouh9idx/image/upload/v1794744492/Long_Video_to_Multiple_Clips_Workflow_terxja.png',
    shortsImageCard: 'https://res.cloudinary.com/dhouh9idx/image/upload/v1792946357/viral_video_clips_rllgec.png',
    icon: Scissors,
    iconBgClass: 'bg-amber-500/10 border border-amber-500/20',
    iconColorClass: 'text-amber-600',
    publicHref: '/long-video-clips',
    singleHref: '/dashboard/long-video-clips',
    keywords: ['clips', 'viral', 'repurpose', 'podcast', 'hook', 'cutter', 'auto reframing'],
  },

  // 11. Long Video Promo (Dual Aspect)
  {
    id: 'long-video-promo',
    title: 'Long Video Promo',
    description: 'Turn your long video into a high-converting teaser promo reel and trailer for social media with channel CTA.',
    category: 'repurposing',
    badge: 'Teaser Promo',
    aspectRatio: '9:16 & 16:9',
    imageCard: 'https://res.cloudinary.com/dhouh9idx/image/upload/v1794745139/Promote_Your_Long_Video_w9w9ab.png',
    shortsImageCard: 'https://res.cloudinary.com/dhouh9idx/image/upload/v1792946358/longvideopromo_o0qheb.png',
    icon: Film,
    iconBgClass: 'bg-pink-500/10 border border-pink-500/20',
    iconColorClass: 'text-pink-600',
    publicHref: '/long-video-promo',
    singleHref: '/dashboard/long-video-promo',
    keywords: ['promo', 'trailer', 'teaser', 'youtube promo', 'social share'],
  },

  // 12. Image to Video AI (Dual Aspect)
  {
    id: 'image-to-video',
    title: 'Image to Video AI',
    description: 'Transform scripts and static photos into cinematic 3D parallax storytelling videos with motion pacing.',
    category: 'cinema',
    badge: 'Parallax Motion',
    aspectRatio: '9:16 & 16:9',
    imageCard: 'https://res.cloudinary.com/dhouh9idx/image/upload/v1792946349/imagetovideoai_w3hyci.jpg',
    shortsImageCard: 'https://res.cloudinary.com/dhouh9idx/image/upload/v1797794956/From_Financial_Worry_to_New_Beginnings_nsdvsr.png',
    icon: Sparkles,
    iconBgClass: 'bg-orange-500/10 border border-orange-500/20',
    iconColorClass: 'text-orange-600',
    publicHref: '/image-to-video-ai',
    singleHref: '/dashboard/image-to-video',
    keywords: ['image to video', 'photos', 'parallax', 'ken burns', 'storytelling'],
  },

  // 13. Book Summary Video (Dual Aspect)
  {
    id: 'book-summary',
    title: 'Book Summary Video',
    description: 'Turn book narration audio into a captivating cinematic chapter summary video with animated lessons and quotes.',
    category: 'explainers',
    badge: 'Cinema Chapters',
    aspectRatio: '9:16 & 16:9',
    imageCard: 'https://res.cloudinary.com/dhouh9idx/image/upload/v1792946358/book_summary_video_zbs4em.png',
    shortsImageCard: 'https://res.cloudinary.com/dhouh9idx/image/upload/v1797794602/Modern_Book_Summary_Learning_Scene_n26khy.png',
    icon: BookOpen,
    iconBgClass: 'bg-rose-500/10 border border-rose-500/20',
    iconColorClass: 'text-rose-600',
    publicHref: '/book-summary',
    singleHref: '/dashboard/book-summary',
    keywords: ['book summary', 'audiobook', 'lessons', 'quotes', 'chapters', 'education'],
  },

  // 14. AI Video Generator (Coming Soon)
  {
    id: 'ai-video-generator',
    title: 'AI Video Generator',
    description: 'Prompt-to-production studio: AI plans complete scenes, matches footage, records voiceover, and builds kinetic captions.',
    category: 'popular',
    badge: 'Coming Soon',
    comingSoon: true,
    aspectRatio: '9:16 & 16:9',
    imageCard: 'https://res.cloudinary.com/dhouh9idx/image/upload/v1794750594/AI_Video_Generator_Studio_j1fbid.png',
    shortsImageCard: 'https://res.cloudinary.com/dhouh9idx/image/upload/v1797794742/AI_Video_Creation_Flow_nhczbm.png',
    icon: Wand2,
    iconBgClass: 'bg-orange-500/10 border border-orange-500/20',
    iconColorClass: 'text-orange-500',
    publicHref: '/ai-video-generator',
    singleHref: '/dashboard/ai-video-generator',
    keywords: ['ai video generator', 'prompt to video', 'text to video', 'autonomous', 'generator'],
  },

  // 15. Wedding Video (Coming Soon)
  {
    id: 'wedding-video',
    title: 'Wedding Video',
    description: 'Upload 15–20 wedding clips + 1 song. Beat-synced cuts, warm wedding LUT color grading, and smooth highlight pacing.',
    category: 'cinema',
    badge: 'Coming Soon',
    comingSoon: true,
    aspectRatio: '16:9',
    imageCard: 'https://res.cloudinary.com/dhouh9idx/image/upload/v1797793748/SHOW682_20_1_g6eb2v.webp',
    icon: Heart,
    iconBgClass: 'bg-rose-500/10 border border-rose-500/20',
    iconColorClass: 'text-rose-600',
    publicHref: '/dashboard/wedding-video',
    singleHref: '/dashboard/wedding-video',
    keywords: ['wedding', 'wedding video', '16:9', 'highlights', 'beat sync', 'lut', 'librosa'],
  },

  // 16. AI Audio Cleaner (Utility)
  {
    id: 'audio-cleaner',
    title: 'AI Audio Cleaner & Studio',
    description: 'Remove background noise, hum, and room echo to studio broadcast standard in 1 click.',
    category: 'audio',
    badge: 'Studio Master',
    aspectRatio: 'Audio',
    imageCard: 'https://res.cloudinary.com/dhouh9idx/image/upload/v1792946356/audio_cleaner_pipcxj.png',
    icon: Music2,
    iconBgClass: 'bg-teal-500/10 border border-teal-500/20',
    iconColorClass: 'text-teal-600',
    publicHref: '/ai-audio-cleaner',
    singleHref: '/dashboard/audio-cleaner',
    keywords: ['audio cleaner', 'noise removal', 'voice enhance', 'studio sound', 'podcast audio'],
  },
];

const WIDESCREEN_STUDIOS = ALL_15_STUDIOS.filter((s) => s.aspectRatio.includes('16:9'));
const SHORTS_STUDIOS = ALL_15_STUDIOS.filter((s) => s.aspectRatio.includes('9:16'));
const AUDIO_STUDIOS = ALL_15_STUDIOS.filter((s) => s.aspectRatio === 'Audio');
const SHORTS_COUNT = SHORTS_STUDIOS.length;
const WIDESCREEN_COUNT = WIDESCREEN_STUDIOS.length;

export default function TenStudiosHubArchitecture() {
  const router = useRouter();
  const [selectedToolForModal, setSelectedToolForModal] = useState<UnifiedToolModalData | null>(null);

  const handleCardClick = (studio: StudioItem) => {
    if (studio.comingSoon) return;
    if (studio.modalData) {
      setSelectedToolForModal(studio.modalData);
      return;
    }
    if (studio.singleHref) {
      router.push(studio.singleHref);
      return;
    }
    router.push('/dashboard');
  };

  const renderStudioCard = (studio: StudioItem, layoutVariant: 'widescreen' | 'shorts' = 'widescreen') => {
    const Icon = studio.icon;
    const isVertical = layoutVariant === 'shorts';
    const isComingSoon = Boolean(studio.comingSoon);
    const cardImageUrl = isVertical && studio.shortsImageCard ? studio.shortsImageCard : studio.imageCard;
    return (
      <div
        key={studio.id}
        role={isComingSoon ? undefined : 'button'}
        tabIndex={isComingSoon ? undefined : 0}
        onClick={() => handleCardClick(studio)}
        onKeyDown={(e) => {
          if (!isComingSoon && (e.key === 'Enter' || e.key === ' ')) {
            e.preventDefault();
            handleCardClick(studio);
          }
        }}
        className={`group relative flex flex-col justify-between overflow-hidden rounded-2xl border transition-all duration-300 text-left ${
          isComingSoon
            ? 'border-dashed border-zinc-300 bg-zinc-50/90 cursor-default'
            : 'border-zinc-200/90 bg-white hover:border-orange-500/40 hover:shadow-[0_20px_40px_-15px_rgba(249,115,22,0.14)] hover:-translate-y-1.5 shadow-[0_4px_20px_-4px_rgba(0,0,0,0.04)] cursor-pointer'
        }`}
      >
        <div>
          {/* Curated Preview Canvas (Mobile-compact 4:5, full 9:16 on sm+ vs 16:9) */}
          <div
            className={`relative w-full overflow-hidden bg-zinc-100 border-b border-zinc-100 ${
              isVertical ? 'aspect-[4/5] sm:aspect-[9/16]' : 'aspect-[16/9]'
            }`}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={getOptimizedCloudinaryUrl(cardImageUrl, 640)}
              alt={studio.title}
              className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
              loading="lazy"
              onError={(e) => {
                (e.target as HTMLImageElement).src =
                  getOptimizedCloudinaryUrl('https://res.cloudinary.com/dhouh9idx/image/upload/v1792945592/file_000000004290821180a71f25ad75480e_nztpwe.png', 640);
              }}
            />

            {/* Top Right Aspect / Feature Badge */}
            <div className="absolute top-2.5 right-2.5 z-10 flex items-center gap-1.5">
              <span
                className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold backdrop-blur-md border ${
                  studio.isFree
                    ? 'bg-emerald-600/90 text-white border-emerald-400/30'
                    : isComingSoon
                    ? 'bg-slate-800/85 text-slate-100 border-white/15'
                    : 'bg-zinc-950/80 text-white border-white/10'
                }`}
              >
                {studio.badge || studio.aspectRatio}
              </span>
            </div>

            {/* Aspect Ratio Indicator Pill */}
            <div className="absolute bottom-2.5 left-2.5 z-10">
              <span className="px-2 py-0.5 rounded-full bg-zinc-950/80 text-[10px] font-mono font-medium text-white border border-white/10 backdrop-blur-md">
                {studio.aspectRatio}
              </span>
            </div>

            {/* Subtle Hover Gradient Accent */}
            <div className="absolute inset-0 bg-gradient-to-t from-black/30 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none" />
          </div>

          {/* Studio Information Area */}
          <div className="p-4 sm:p-5">
            <div className="flex items-center gap-2.5 mb-2">
              <div
                className={`flex h-8 w-8 items-center justify-center rounded-lg ${studio.iconBgClass} ${studio.iconColorClass} shrink-0`}
              >
                <Icon size={16} />
              </div>
              <h3 className="text-base font-bold text-zinc-950 tracking-tight group-hover:text-orange-600 transition-colors line-clamp-1">
                {studio.title}
              </h3>
            </div>

            <p className="text-xs text-zinc-600 leading-relaxed line-clamp-2 min-h-[34px]">
              {studio.description}
            </p>
          </div>
        </div>

        {/* Clean Bottom Bar with Micro-Action */}
        <div
          className="px-4 pb-4 pt-3 border-t border-zinc-100 flex items-center justify-between gap-2"
          onClick={(e) => e.stopPropagation()}
        >
          <Link
            href={studio.publicHref}
            title={`View ${studio.title} guide & specification`}
            className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-zinc-600 hover:text-orange-600 transition-colors"
          >
            <BookOpen size={13} className="text-zinc-400 group-hover:text-orange-600" />
            <span>What It Does</span>
          </Link>

          {isComingSoon ? (
            <span className="inline-flex items-center rounded-full bg-zinc-200/80 px-3 py-1 text-[11px] font-semibold text-zinc-600">
              Planned · In Development
            </span>
          ) : (
            <button
              type="button"
              onClick={() => handleCardClick(studio)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-zinc-100 hover:bg-orange-600 text-zinc-700 hover:text-white transition-all duration-200 text-xs font-bold cursor-pointer group/btn"
            >
              <span>Create</span>
              <ArrowRight size={13} className="transition-transform group-hover/btn:translate-x-0.5" />
            </button>
          )}
        </div>
      </div>
    );
  };

  return (
    <section
      id="video-types"
      className="relative w-full overflow-hidden bg-gradient-to-b from-white via-orange-50/25 to-white py-16 sm:py-24 text-zinc-950 border-y border-zinc-200/80"
    >
      {/* Soft Living Color Halos in Background (Apple/Stripe Style) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 left-1/4 h-[420px] w-[500px] rounded-full bg-gradient-to-br from-orange-400/12 via-amber-300/10 to-transparent blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-10 right-10 h-[380px] w-[460px] rounded-full bg-gradient-to-bl from-purple-500/8 via-indigo-400/5 to-transparent blur-3xl"
      />

      <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 w-full space-y-10 sm:space-y-12">
        
        {/* Modern Section Header with Signature Color Gradient */}
        <div className="text-center max-w-3xl mx-auto space-y-3 px-2">
          <h2 className="text-3xl font-black tracking-tight text-zinc-950 sm:text-5xl font-sans leading-[1.15]">
            AI Video Creation{' '}
            <span className="bg-gradient-to-r from-orange-600 via-amber-500 to-orange-500 bg-clip-text text-transparent">
              Studios
            </span>
          </h2>
          <p className="text-sm sm:text-base text-zinc-600 font-normal leading-relaxed max-w-2xl mx-auto">
            Choose from {ALL_15_STUDIOS.length} specialized studios — split clearly into {WIDESCREEN_COUNT} widescreen (16:9) and {SHORTS_COUNT} vertical Shorts (9:16) workflows.
          </p>
        </div>

        {/* All Studios Directly Visible in Natural Vertical Scroll (16:9 -> 9:16 -> Audio, No Tabs, No Read More) */}
        <div className="space-y-16 sm:space-y-24">
          {/* Group 1: 16:9 Widescreen Studios */}
          <div className="rounded-3xl border border-amber-200/80 bg-gradient-to-b from-amber-50/55 via-orange-50/20 to-white p-6 sm:p-10 shadow-xs space-y-7">
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-amber-200/70 pb-4">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-orange-500/10 border border-orange-500/20 text-orange-600">
                  <Monitor size={18} />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <span className="rounded-md bg-orange-600 px-2 py-0.5 text-[10px] font-bold tracking-wide text-white">
                      16:9 WIDESCREEN
                    </span>
                    <h3 className="text-lg sm:text-xl font-black text-zinc-950 tracking-tight">
                      16:9 Widescreen &amp; Cinema Studios
                    </h3>
                  </div>
                  <p className="mt-0.5 text-xs text-zinc-600">
                    YouTube videos, Wedding Highlights, Book Summaries &amp; widescreen explainers
                  </p>
                </div>
              </div>
              <span className="inline-flex items-center rounded-full border border-orange-200 bg-white px-3.5 py-1 text-xs font-bold text-orange-700 shadow-2xs">
                {WIDESCREEN_STUDIOS.length} Studios
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-7">
              {WIDESCREEN_STUDIOS.map((studio) => renderStudioCard(studio, 'widescreen'))}
            </div>
          </div>

          {/* Group 2: 9:16 Vertical Shorts & Reels Studios */}
          <div className="rounded-3xl border border-sky-200/80 bg-gradient-to-b from-sky-50/55 via-indigo-50/20 to-white p-6 sm:p-10 shadow-xs space-y-7">
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-sky-200/70 pb-4">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-sky-500/10 border border-sky-500/20 text-sky-600">
                  <Smartphone size={18} />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <span className="rounded-md bg-sky-600 px-2 py-0.5 text-[10px] font-bold tracking-wide text-white">
                      9:16 VERTICAL
                    </span>
                    <h3 className="text-lg sm:text-xl font-black text-zinc-950 tracking-tight">
                      9:16 Vertical Shorts &amp; Reels Studios
                    </h3>
                  </div>
                  <p className="mt-0.5 text-xs text-zinc-600">
                    Built for YouTube Shorts, Instagram Reels &amp; TikTok
                  </p>
                </div>
              </div>
              <span className="inline-flex items-center rounded-full border border-sky-200 bg-white px-3.5 py-1 text-xs font-bold text-sky-700 shadow-2xs">
                {SHORTS_STUDIOS.length} Studios
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {SHORTS_STUDIOS.map((studio) => renderStudioCard(studio, 'shorts'))}
            </div>
          </div>

          {/* Group 3: Audio Studio (Bottom) */}
          <div className="rounded-3xl border border-teal-200/80 bg-gradient-to-b from-teal-50/50 via-emerald-50/15 to-white p-6 sm:p-10 shadow-xs space-y-7">
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-teal-200/70 pb-4">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-teal-500/10 border border-teal-500/20 text-teal-600">
                  <Music2 size={18} />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <span className="rounded-md bg-teal-600 px-2 py-0.5 text-[10px] font-bold tracking-wide text-white">
                      AUDIO STUDIO
                    </span>
                    <h3 className="text-lg sm:text-xl font-black text-zinc-950 tracking-tight">
                      Audio Cleanup &amp; Mastering Studio
                    </h3>
                  </div>
                  <p className="mt-0.5 text-xs text-zinc-600">
                    Studio-grade noise removal, voice enhancement &amp; loudness mastering
                  </p>
                </div>
              </div>
              <span className="inline-flex items-center rounded-full border border-teal-200 bg-white px-3.5 py-1 text-xs font-bold text-teal-700 shadow-2xs">
                {AUDIO_STUDIOS.length} Studio
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-7">
              {AUDIO_STUDIOS.map((studio) => renderStudioCard(studio, 'widescreen'))}
            </div>
          </div>
        </div>

        {/* Bottom Accent Banner (Ready to create something amazing?) */}
        <div className="relative overflow-hidden rounded-2xl border border-orange-200/80 bg-gradient-to-r from-orange-50 via-amber-50 to-orange-50/60 p-6 sm:p-8 text-center sm:text-left flex flex-col sm:flex-row items-center justify-between gap-6 shadow-sm">
          <div className="space-y-1.5 max-w-2xl">
            <div className="flex items-center justify-center sm:justify-start gap-2">
              <div className="flex h-7 w-7 items-center justify-center rounded-full bg-orange-600 text-white shrink-0">
                <Zap size={14} />
              </div>
              <h3 className="text-base sm:text-lg font-black text-zinc-950">
                Ready to create something amazing?
              </h3>
            </div>
            <p className="text-xs sm:text-sm text-zinc-600 leading-relaxed">
              Start with any studio above or explore all {ALL_15_STUDIOS.length} specialized video creators. No video editing timeline required.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-center gap-3 shrink-0 w-full sm:w-auto">
            <Link
              href="/dashboard"
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-full bg-gradient-to-r from-orange-600 to-amber-600 hover:from-orange-500 hover:to-amber-500 px-6 py-3 text-xs sm:text-sm font-bold text-white shadow-md shadow-orange-500/20 active:scale-95 transition-all text-center"
            >
              <Sparkles size={15} />
              <span>Launch Any Studio</span>
              <ArrowRight size={15} />
            </Link>

            <Link
              href="/video-types"
              className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 rounded-full border border-zinc-300 bg-white hover:bg-zinc-50 px-5 py-3 text-xs sm:text-sm font-semibold text-zinc-700 hover:text-zinc-950 shadow-xs active:scale-95 transition-all text-center"
            >
              <BookOpen size={14} />
              <span>Explore All {ALL_15_STUDIOS.length} Specs</span>
            </Link>
          </div>
        </div>

      </div>

      {/* Format Selector Modal for Dual-Aspect Studios */}
      <FormatSelectorModal
        isOpen={!!selectedToolForModal}
        onClose={() => setSelectedToolForModal(null)}
        tool={selectedToolForModal}
      />
    </section>
  );
}
