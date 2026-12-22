/**
 * 16:9 YouTube Subtitles Catalog (strictly isolated from 9:16 AutoCaption presets)
 */

// Isolated 16:9 YouTube Subtitles broadcast presets (intentionally separated from
// the 32 kinetic/fancy 9:16 AutoCaption presets).
export interface YoutubeSubtitleStylePreset {
  id: string;
  name: string;
  category: string;
  color: string;
  fontFamily: string;
  badge: string;
  desc: string;
}

export const YOUTUBE_SUBTITLE_STYLES: YoutubeSubtitleStylePreset[] = [
  { id: "classic-clean", name: "Classic Clean", category: "clean", color: "#FFFFFF", fontFamily: "Inter", badge: "16:9", desc: "Crisp white broadcast subtitle with subtle dark outline" },
  { id: "netflix-box", name: "Documentary Box", category: "clean", color: "#F8FAFC", fontFamily: "Inter", badge: "Broadcast", desc: "High-contrast translucent bottom bar for widescreen viewing" },
  { id: "cinema-yellow", name: "Cinema Yellow", category: "classic", color: "#FACC15", fontFamily: "Roboto", badge: "Film", desc: "Classic theater yellow subtitle ideal for documentary dialogue" },
  { id: "clean-minimal-pill", name: "Minimal Pill", category: "minimal", color: "#E2E8F0", fontFamily: "Plus Jakarta Sans", badge: "Minimal", desc: "Low-profile pill subtitle that protects lower-thirds" },
  { id: "amber-editorial", name: "Editorial Amber", category: "editorial", color: "#F59E0B", fontFamily: "Lora", badge: "Editorial", desc: "Warm serif highlight for essays, podcasts, and explainers" },
  { id: "news-lower-third", name: "News Broadcast", category: "broadcast", color: "#38BDF8", fontFamily: "Inter", badge: "News", desc: "Structured broadcast-grade legibility for commentary videos" },
];

export interface CloudinarySampleVideo {
  id: string;
  name: string;
  category: string;
  videoUrl: string;
  posterUrl: string;
  durationSeconds: number;
  sampleTranscript: string;
  sampleCaptions: Array<{ start: number; end: number; text: string }>;
}

export const CLOUDINARY_SAMPLE_VIDEOS: CloudinarySampleVideo[] = [
  {
    id: "podcast-interview",
    name: "Tech & Podcast Interview",
    category: "Podcast",
    videoUrl:
      "https://res.cloudinary.com/dhouh9idx/video/upload/v1790440433/itnavideo-assets/youtube-subtitles/youtube_subtitle_preview.mp4",
    posterUrl:
      "https://res.cloudinary.com/dhouh9idx/video/upload/v1790440433/itnavideo-assets/youtube-subtitles/youtube_subtitle_preview.jpg",
    durationSeconds: 18,
    sampleTranscript:
      "The mystery behind quantum computing is that particles can exist in multiple states simultaneously.",
    sampleCaptions: [
      { start: 0, end: 4.5, text: "The mystery behind quantum computing..." },
      { start: 4.5, end: 9.8, text: "particles can exist in multiple states simultaneously" },
      { start: 9.8, end: 14.5, text: "which completely revolutionizes computational power" },
      { start: 14.5, end: 18.0, text: "and unlocks answers to previously unsolvable problems." },
    ],
  },
  {
    id: "cinematic-documentary",
    name: "Cinematic Parallax Story",
    category: "Cinematic",
    videoUrl:
      "https://res.cloudinary.com/dhouh9idx/video/upload/v1791489914/InShot_20261009_011644112_vtrkhq.mp4",
    posterUrl:
      "https://res.cloudinary.com/dhouh9idx/video/upload/so_3/v1791489914/InShot_20261009_011644112_vtrkhq.jpg",
    durationSeconds: 22,
    sampleTranscript:
      "In the heart of the ancient ruins, archaeologists uncovered a secret that rewritten history.",
    sampleCaptions: [
      { start: 0, end: 5.0, text: "In the heart of the ancient ruins..." },
      { start: 5.0, end: 11.0, text: "archaeologists uncovered a secret that rewritten history" },
      { start: 11.0, end: 16.5, text: "a lost civilization powered by mysterious energy" },
      { start: 16.5, end: 22.0, text: "buried deep beneath the golden sands." },
    ],
  },
  {
    id: "creator-explainer",
    name: "Creator Studio Explainer",
    category: "Explainer",
    videoUrl:
      "https://res.cloudinary.com/dhouh9idx/video/upload/v1791489914/InShot_20261009_011245820_oqja39.mp4",
    posterUrl:
      "https://res.cloudinary.com/dhouh9idx/video/upload/so_3/v1791489914/InShot_20261009_011245820_oqja39.jpg",
    durationSeconds: 20,
    sampleTranscript:
      "Every top YouTube creator knows that retaining viewers requires high-contrast motion subtitles.",
    sampleCaptions: [
      { start: 0, end: 4.8, text: "Every top YouTube creator knows the secret..." },
      { start: 4.8, end: 10.2, text: "retaining viewers requires high-contrast motion subtitles" },
      { start: 10.2, end: 15.0, text: "keeping audience engagement above 70 percent" },
      { start: 15.0, end: 20.0, text: "throughout the entire 10-minute broadcast." },
    ],
  },
];
