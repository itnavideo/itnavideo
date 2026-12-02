import type { Metadata } from 'next';
import nextDynamic from 'next/dynamic';
import Hero from '@/components/landing/Hero';
import {
  HomepageFinalCta,
  HomepageTrustStrip,
} from '@/components/landing/HomepageValueSections';
import StickyMobileActionBar from '@/components/landing/StickyMobileActionBar';
import { pricingPlans } from '@/lib/billing/plans';
import { PLATFORM_MODE_CONFIG } from '@/lib/config/platformMode';

// Code-split below-the-fold sections for sub-2s mobile Speed Index
const BusyBusinessShowcase = nextDynamic(() => import('@/components/landing/BusyBusinessShowcase'), { ssr: true });
const PlatformMarqueeTicker = nextDynamic(() => import('@/components/landing/PlatformMarqueeTicker'), { ssr: true });
const TenStudiosHubArchitecture = nextDynamic(() => import('@/components/landing/TenStudiosHubArchitecture'), { ssr: true });
const TestimonialSection = nextDynamic(() => import('@/components/landing/TestimonialSection'), { ssr: true });
const HomepageFeedbackBanner = nextDynamic(() => import('@/components/feedback/HomepageFeedbackBanner'), { ssr: true });
const HomepagePricing = nextDynamic(() => import('@/components/landing/PricingSection'), { ssr: true });
const FAQSection = nextDynamic(() => import('@/components/FAQSection'), { ssr: true });

export const metadata: Metadata = {
  title: 'Free AI Video Generator & Maker | 15 AI Studios',
  description: `The all-in-one AI Video Generator. Create 16:9 YouTube videos (up to 5 min) and 9:16 Shorts with automated B-roll visuals, voiceovers, kinetic captions, and clips.`,
  keywords: [
    'faceless video generator',
    'AI faceless video generator',
    'faceless YouTube video creator',
    'AI video generator',
    'free AI video generator',
    'auto caption generator',
    'book summary video maker',
  ],
  alternates: {
    canonical: 'https://www.itnavideo.com',
    languages: {
      en: 'https://www.itnavideo.com',
      'en-US': 'https://www.itnavideo.com',
      'x-default': 'https://www.itnavideo.com',
    },
  },
  openGraph: {
    title: 'Free AI Video Generator & Maker | Faceless Video AI',
    description: `Create 16:9 YouTube Faceless Videos and 9:16 Shorts with automated storytelling, voiceovers, and B-roll visuals.`,
    url: 'https://www.itnavideo.com',
    siteName: 'Itnavideo',
    locale: 'en_US',
    type: 'website',
    images: [
      {
        url: '/og-image.png',
        width: 1200,
        height: 630,
        alt: 'Itnavideo Faceless Video AI Generator',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Free AI Video Generator & Maker | Faceless Video AI',
    description: `Create 16:9 YouTube Faceless Videos and 9:16 Shorts with automated B-roll, voiceover, and captions.`,
    images: ['/og-image.png'],
  },
};

const siteUrl = 'https://www.itnavideo.com';

const jsonLd = [
  {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    name: 'Itnavideo',
    url: siteUrl,
  },
  {
    '@context': 'https://schema.org',
    '@type': 'SoftwareApplication',
    name: 'Itnavideo Faceless Video AI',
    applicationCategory: 'MultimediaApplication',
    operatingSystem: 'Web',
    url: siteUrl,
    description: `AI Faceless video creation platform for 16:9 YouTube videos and 9:16 Shorts with automated storytelling, voiceovers, B-roll matching, and captions.`,
    offers: pricingPlans.map((plan) => ({
      '@type': 'Offer',
      name: plan.name,
      priceCurrency: 'USD',
      price: String((plan.quotes.USD?.amount || 0) / 100),
      availability: 'https://schema.org/InStock',
      category: plan.id === 'free' ? 'Free Trial' : 'Creator Plan',
    })),
  },
  {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: [
      {
        '@type': 'Question',
        name: 'What is Itnavideo AI Video Generator?',
        acceptedAnswer: {
          '@type': 'Answer',
          text: 'Itnavideo is an all-in-one AI video generator with 15 specialized video studios. Each studio has its own dedicated pipeline, controls, and 1080p Full HD output format.',
        },
      },
      {
        '@type': 'Question',
        name: 'Can I create 16:9 YouTube Faceless Videos on Itnavideo?',
        acceptedAnswer: {
          '@type': 'Answer',
          text: 'Yes. Itnavideo provides a dedicated 16:9 Widescreen Faceless Video studio for YouTubers and creators to make long-form videos up to 5 minutes with automated B-roll, infographics, and captions.',
        },
      },
      {
        '@type': 'Question',
        name: 'What video resolutions, quality, and durations are supported?',
        acceptedAnswer: {
          '@type': 'Answer',
          text: 'Every video exports in 1080p Full HD at 30 FPS. All 9:16 vertical short-form videos render at 1080×1920 up to 90 seconds, and 16:9 widescreen YouTube videos render at 1920×1080 up to 5 minutes (300s).',
        },
      },
      {
        '@type': 'Question',
        name: 'How does credit pricing and the welcome bonus work?',
        acceptedAnswer: {
          '@type': 'Answer',
          text: 'New users get a welcome bonus to try up to 5 free videos across any studio. On paid plans, all 9:16 vertical videos (up to 90s) cost 1 credit, 16:9 widescreen videos cost 1 credit per minute (up to 5 credits max), and paid exports are 100% watermark-free.',
        },
      },
      {
        '@type': 'Question',
        name: 'Do I own full commercial rights to my videos?',
        acceptedAnswer: {
          '@type': 'Answer',
          text: 'Yes, 100%. Every video exported on any paid plan includes full commercial and client usage rights with zero watermark.',
        },
      },
      {
        '@type': 'Question',
        name: 'Can I use bilingual audio, different accents, or regional speech?',
        acceptedAnswer: {
          '@type': 'Answer',
          text: 'Yes. Itnavideo transcribes spoken audio in English, Hindi, Hinglish, and regional accents with dialect awareness, pairing concepts with relevant HD B-roll and phonetic word-synced subtitles.',
        },
      },
      {
        '@type': 'Question',
        name: 'Do I need manual video editing skills?',
        acceptedAnswer: {
          '@type': 'Answer',
          text: 'No timeline editing is required. Upload your audio, video, or script, choose your studio options, and let AI generate a polished 1080p Full HD video.',
        },
      },
      {
        '@type': 'Question',
        name: 'How long does video generation take?',
        acceptedAnswer: {
          '@type': 'Answer',
          text: 'Most short videos and auto-captions render in under 60 seconds on our cloud rendering engine, with live progress stages in the dashboard.',
        },
      },
    ],
  },
];

export default function LandingPage() {
  return (
    <div className="relative flex flex-col overflow-x-hidden bg-white text-slate-900 selection:bg-orange-500/20 selection:text-orange-950 pb-16 md:pb-0">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, '\\u003c') }}
      />

      <Hero />
      <HomepageTrustStrip />
      <BusyBusinessShowcase />
      <PlatformMarqueeTicker />
      <TenStudiosHubArchitecture />
      <TestimonialSection />
      {PLATFORM_MODE_CONFIG.TEMPORARY_FREE_ACCESS ? (
        <HomepageFeedbackBanner />
      ) : (
        <HomepagePricing />
      )}
      <FAQSection />
      <HomepageFinalCta />
      <StickyMobileActionBar />
    </div>
  );
}
