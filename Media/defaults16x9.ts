/**
 * CENTRALIZED 16:9 PLATFORM MEDIA & DEFAULT AUDIO/SFX REGISTRY
 * ============================================================================
 * Single source of truth for default 16:9 background music, transition SFX,
 * sample scene imagery, and fallback cover/demo media references.
 *
 * Existing runtime paths (`/assets/reusable/...` and CDN URLs) are preserved
 * verbatim so nothing breaks at runtime while removing duplication across
 * individual 16:9 studios and render templates.
 */

export const DEFAULT_16X9_BGM_PATH =
  'assets/reusable/music/parasail-silent-partner.mp3';

export const DEFAULT_16X9_DEMO_AUDIO_PATH = '/assets/reusable/testing1.mp3';

export const DEFAULT_16X9_BOOK_COVER_URL =
  'https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?auto=format&fit=crop&w=600&q=80';

/**
 * Default SFX paths grouped cleanly under one registry.
 * Note: preserves both existing runtime buckets (`sfx/` MP3 and `sound-effects/` WAV)
 * until cloud bucket normalization is explicitly performed.
 */
export const DEFAULT_16X9_SFX = {
  /** MP3 editorial cues used by BOOK_SUMMARY & IMAGE_TO_VIDEO_AI */
  chime: 'assets/reusable/sfx/chime.mp3',
  ding: 'assets/reusable/sfx/ding.mp3',
  pop: 'assets/reusable/sfx/pop.mp3',
  /** WAV cinematic cues used by AI_VIDEO_GENERATOR */
  cinematicBoom: 'assets/reusable/sound-effects/cinematic-boom.wav',
  whooshFast: 'assets/reusable/sound-effects/whoosh-fast.wav',
  popMedium: 'assets/reusable/sound-effects/pop-medium.wav',
} as const;

export const DEFAULT_16X9_AI_VIDEO_SAMPLE_IMAGES = {
  podcaster:
    'https://res.cloudinary.com/dhouh9idx/image/upload/c_crop,g_north_west,w_0.96,h_0.94/f_auto,q_auto,w_1200/v1793807678/itnavideo12345/blog_podcaster_new_york.png',
  videoProducer:
    'https://res.cloudinary.com/dhouh9idx/image/upload/c_crop,g_north_west,w_0.96,h_0.94/f_auto,q_auto,w_1200/v1793807713/itnavideo12345/blog_video_producer_studio.png',
  youtubeCreator:
    'https://res.cloudinary.com/dhouh9idx/image/upload/c_crop,g_north_west,w_0.96,h_0.94/f_auto,q_auto,w_1200/v1793807603/itnavideo12345/blog_youtube_creator_usa.png',
} as const;

