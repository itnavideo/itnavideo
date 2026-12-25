import type { Metadata } from 'next';
import TalkingHeadShortsDetail from '../video-types/talking-head-shorts/TalkingHeadShortsDetail';

export const metadata: Metadata = {
  title: 'Talking Head Video (9:16) — Auto Subtitles, Zoom Cuts & Emojis for Reels | Itnavideo',
  description:
    'Transform raw phone recordings into viral Instagram Reels, YouTube Shorts, and TikToks. AI automatically adds animated karaoke subtitles, rapid zoom punch-ins, kinetic emojis, and trims awkward pauses.',
  keywords: [
    'AI shorts polisher',
    'instagram reels video editor ai',
    'tiktok caption generator',
    'hormozi style subtitles online',
    'vertical video polisher',
    'auto zoom cuts for reels',
    'silence remover for shorts',
    'viral shorts maker',
    'short form video editor ai',
  ],
  alternates: { canonical: 'https://www.itnavideo.com/talking-head-shorts' },
  openGraph: {
    title: 'Talking Head Video (9:16) — Subtitles & Zoom Cuts for Reels | Itnavideo',
    description:
      'Transform raw phone videos into viral Reels and Shorts with animated karaoke subtitles, zoom punch-ins, and sound effects.',
    url: 'https://www.itnavideo.com/talking-head-shorts',
    siteName: 'Itnavideo',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Talking Head Video (9:16) — Turn Raw Videos into Viral Reels',
    description:
      'Add animated karaoke subtitles, dynamic zoom cuts, and sound effects to vertical videos in under 45 seconds.',
  },
};

export default function TalkingHeadShortsPage() {
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'SoftwareApplication',
    name: 'Itnavideo Talking Head Video (9:16)',
    applicationCategory: 'MultimediaApplication',
    operatingSystem: 'Web Browser',
    url: 'https://www.itnavideo.com/talking-head-shorts',
    offers: {
      '@type': 'Offer',
      price: '0.00',
      priceCurrency: 'USD',
    },
    description:
      'Talking Head Video (9:16) transforms raw vertical phone recordings into viral Reels, Shorts, and TikToks with automated subtitles, zoom cuts, and emojis.',
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <TalkingHeadShortsDetail />
    </>
  );
}

