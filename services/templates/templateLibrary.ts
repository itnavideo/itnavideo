export type AspectRatio = '9:16' | '16:9' | '1:1' | 'universal';

export interface CaptionThemePreset {
  id: string;
  name: string;
  description: string;
  aspectRatio: AspectRatio;
  styles: {
    fontFamily?: string;
    fontSize?: number;
    activeTextColor: string;
    inactiveTextColor: string;
    textShadow?: string;
    backgroundColor?: string;
    borderRadius?: number;
    padding?: string;
    animation:
      | 'glow'
      | 'pill'
      | 'neon'
      | 'slide-up'
      | 'marker'
      | 'pop'
      | 'smooth'
      | 'typewriter'
      | 'highlighter'
      | 'bouncy'
      | 'handwriting';
  };
}

export interface StickerPackPreset {
  id: string;
  name: string;
  description: string;
  category: 'stickman' | 'tech-icons' | 'emojis' | 'diagrams';
  stickers: Array<{
    id: string;
    name: string;
    src: string; // URL or staticFile path
    keywords: string[];
  }>;
}

export interface LayoutFramePreset {
  id: string;
  name: string;
  description: string;
  aspectRatio: AspectRatio;
  layoutType: 'split' | 'code-window' | 'pip-bubble' | 'floating-card';
  containerStyle: {
    borderColor?: string;
    borderWidth?: number;
    boxShadow?: string;
    borderRadius?: number;
    backgroundColor?: string;
  };
}

export interface LowerThirdPreset {
  id: string;
  name: string;
  description: string;
  aspectRatio: AspectRatio;
  badgeStyle: {
    backgroundColor: string;
    textColor: string;
    accentColor: string;
    position: 'top-left' | 'top-right' | 'bottom-left' | 'center-bottom';
    fontFamily?: string;
  };
}

export interface ProgressBarPreset {
  id: string;
  name: string;
  description: string;
  aspectRatio: AspectRatio;
  height: number;
  position: 'top' | 'bottom';
  barColor: string;
  backgroundColor: string;
  glow?: boolean;
}

export interface SfxPackPreset {
  id: string;
  name: string;
  description: string;
  sfx: {
    pop?: string;
    whoosh?: string;
    click?: string;
    transition?: string;
  };
}

// Master Universal Template Library Registry
export const UNIVERSAL_CAPTION_THEMES: CaptionThemePreset[] = [
  {
    id: 'mrbeast',
    name: 'MrBeast Yellow',
    description: 'Signature active yellow bounding box with punchy bold pop.',
    aspectRatio: 'universal',
    styles: {
      fontFamily: "'Titan One', cursive, sans-serif",
      fontSize: 50,
      activeTextColor: '#000000',
      inactiveTextColor: '#FFFFFF',
      textShadow: '0 4px 16px rgba(0, 0, 0, 0.95)',
      backgroundColor: '#FFEB3B',
      borderRadius: 10,
      padding: '4px 14px',
      animation: 'pill',
    },
  },
  {
    id: 'netflix-yellow',
    name: 'MrBeast Yellow (Cinema)',
    description: 'Classic yellow bold font with crisp black outline shadow for cinema feel.',
    aspectRatio: 'universal',
    styles: {
      fontFamily: "'Titan One', cursive, sans-serif",
      fontSize: 48,
      activeTextColor: '#FFEB3B',
      inactiveTextColor: '#FFFFFF',
      textShadow: '0 2px 10px rgba(0, 0, 0, 0.95), 0 0 15px rgba(0, 0, 0, 0.85)',
      animation: 'glow',
    },
  },
  {
    id: 'hormozi-bold',
    name: 'Hormozi Bold',
    description: 'High-contrast all-caps punchy yellow & lime bold typography for viral retention.',
    aspectRatio: 'universal',
    styles: {
      fontFamily: "'Anton', sans-serif",
      fontSize: 52,
      activeTextColor: '#22C55E',
      inactiveTextColor: '#FFFFFF',
      textShadow: '0 4px 0 #000000, 0 0 14px rgba(0, 0, 0, 0.9)',
      animation: 'glow',
    },
  },
  {
    id: 'neon-city',
    name: 'Neon City',
    description: 'Cyberpunk electric cyan and magenta neon pulse on dark backgrounds.',
    aspectRatio: 'universal',
    styles: {
      fontFamily: "'Bangers', cursive, sans-serif",
      fontSize: 52,
      activeTextColor: '#00F0FF',
      inactiveTextColor: '#FF007F',
      textShadow: '0 0 16px #00F0FF, 0 0 28px #FF007F',
      animation: 'neon',
    },
  },
  {
    id: 'daily-look',
    name: 'Daily Look',
    description: 'Friendly rounded cartoon stroke with warm sunny yellow glow for lifestyle & vlogs.',
    aspectRatio: 'universal',
    styles: {
      fontFamily: "'Londrina Solid', cursive, sans-serif",
      fontSize: 50,
      activeTextColor: '#FDE047',
      inactiveTextColor: '#FFFFFF',
      textShadow: '0 3px 0 #000000, 0 0 10px rgba(0, 0, 0, 0.8)',
      animation: 'glow',
    },
  },
  {
    id: 'blockbuster',
    name: 'Blockbuster',
    description: 'Heavyweight slab headlines with Flame Orange accents for drama and news.',
    aspectRatio: 'universal',
    styles: {
      fontFamily: "'Alfa Slab One', serif",
      fontSize: 48,
      activeTextColor: '#FF5722',
      inactiveTextColor: '#FFFFFF',
      textShadow: '0 4px 0 #000000, 0 8px 20px rgba(0, 0, 0, 0.9)',
      animation: 'glow',
    },
  },
  {
    id: 'handwriting-pop',
    name: 'Handwriting Pop',
    description: 'Authentic organic script handwriting with dynamic active underline.',
    aspectRatio: 'universal',
    styles: {
      fontFamily: "'Kaushan Script', cursive",
      fontSize: 46,
      activeTextColor: '#FB7185',
      inactiveTextColor: '#F8FAFC',
      textShadow: '0 2px 8px rgba(0, 0, 0, 0.85)',
      animation: 'slide-up',
    },
  },
  {
    id: 'vox-docu',
    name: 'Vox Docu',
    description: 'Editorial classical serif captions with frosted dark glass backdrop (BBC / Vox feel).',
    aspectRatio: 'universal',
    styles: {
      fontFamily: "'Cinzel', serif",
      fontSize: 44,
      activeTextColor: '#FFFFFF',
      inactiveTextColor: '#94A3B8',
      backgroundColor: 'rgba(7, 11, 20, 0.85)',
      borderRadius: 8,
      padding: '10px 20px',
      animation: 'slide-up',
    },
  },
  {
    id: 'ali-abdaal-editorial',
    name: 'Ali Abdaal Editorial Clean',
    description: 'High-signal editorial typography with warm yellow marker-tape highlight on active words.',
    aspectRatio: 'universal',
    styles: {
      fontFamily: "'Plus Jakarta Sans', 'Inter', sans-serif",
      fontSize: 42,
      activeTextColor: '#141414',
      inactiveTextColor: '#F8FAFC',
      backgroundColor: '#FFE600',
      borderRadius: 6,
      padding: '4px 12px',
      animation: 'marker',
    },
  },
  {
    id: 'minimal-clean',
    name: 'Minimal Clean',
    description: 'Ultra-crisp modern sans-serif with ice blue highlight pill.',
    aspectRatio: 'universal',
    styles: {
      fontFamily: "'Montserrat', sans-serif",
      fontSize: 44,
      activeTextColor: '#38BDF8',
      inactiveTextColor: '#E2E8F0',
      backgroundColor: 'rgba(15, 23, 42, 0.85)',
      borderRadius: 12,
      padding: '8px 18px',
      animation: 'pill',
    },
  },
  {
    id: 'cyber-ops',
    name: 'Cyber Ops',
    description: 'High-tech military stencil typography with radar green glow.',
    aspectRatio: 'universal',
    styles: {
      fontFamily: "'Black Ops One', cursive, sans-serif",
      fontSize: 48,
      activeTextColor: '#4ADE80',
      inactiveTextColor: '#FFFFFF',
      textShadow: '0 0 16px rgba(74, 222, 128, 0.9)',
      animation: 'glow',
    },
  },
  {
    id: 'premium-gold',
    name: 'Premium Gold',
    description: 'Rich warm metallic gold font for business, finance, and wealth explainers.',
    aspectRatio: 'universal',
    styles: {
      fontFamily: "'Outfit', sans-serif",
      fontSize: 46,
      activeTextColor: '#FBBF24',
      inactiveTextColor: '#E2E8F0',
      textShadow: '0 0 18px rgba(251, 191, 36, 0.75), 0 2px 8px rgba(0, 0, 0, 0.9)',
      animation: 'glow',
    },
  },
  {
    id: 'word-highlight',
    name: 'Word Highlight',
    description: 'Active word pops with vibrant Flame Orange and Amber highlight color.',
    aspectRatio: 'universal',
    styles: {
      fontFamily: "'Montserrat', sans-serif",
      fontSize: 46,
      activeTextColor: '#FF5722',
      inactiveTextColor: '#F8FAFC',
      textShadow: '0 0 16px rgba(255, 87, 34, 0.6), 0 2px 8px rgba(0, 0, 0, 0.9)',
      animation: 'glow',
    },
  },
  {
    id: 'classic-clean',
    name: 'Classic Clean',
    description: 'Timeless crisp white typography with deep drop shadow for documentaries.',
    aspectRatio: 'universal',
    styles: {
      fontFamily: "'Montserrat', sans-serif",
      fontSize: 44,
      activeTextColor: '#FFFFFF',
      inactiveTextColor: '#94A3B8',
      textShadow: '0 2px 12px rgba(0, 0, 0, 0.95)',
      animation: 'slide-up',
    },
  },
  {
    id: 'documentary-serif',
    name: 'Documentary Serif',
    description: 'Editorial serif captions with elegant dark glass backdrop (BBC / Vox feel).',
    aspectRatio: 'universal',
    styles: {
      fontFamily: "'Cinzel', serif",
      fontSize: 42,
      activeTextColor: '#F1F5F9',
      inactiveTextColor: '#64748B',
      backgroundColor: 'rgba(2, 6, 23, 0.75)',
      borderRadius: 8,
      padding: '10px 20px',
      animation: 'slide-up',
    },
  },
  {
    id: 'karaoke-glow',
    name: 'Karaoke Glow',
    description: 'Golden yellow electric glow that moves word-by-word with speech rhythm.',
    aspectRatio: 'universal',
    styles: {
      fontFamily: "'Titan One', cursive, sans-serif",
      fontSize: 48,
      activeTextColor: '#FFA000',
      inactiveTextColor: '#CBD5E1',
      textShadow: '0 0 24px rgba(255, 160, 0, 0.85), 0 0 8px rgba(0, 0, 0, 0.95)',
      animation: 'glow',
    },
  },
  {
    id: 'glow-viral',
    name: 'Glow Viral Yellow',
    description: 'High-energy glowing yellow active word highlight for viral retention.',
    aspectRatio: 'universal',
    styles: {
      fontSize: 52,
      activeTextColor: '#FFD700',
      inactiveTextColor: '#FFFFFF',
      textShadow: '0 0 20px rgba(255, 215, 0, 0.8), 0 0 10px rgba(0, 0, 0, 0.9)',
      animation: 'glow',
    },
  },
  {
    id: 'box-pill',
    name: 'Dark Box Pill',
    description: 'Clean solid dark pill background behind active spoken words.',
    aspectRatio: 'universal',
    styles: {
      fontSize: 48,
      activeTextColor: '#00FFCC',
      inactiveTextColor: '#E0E0E0',
      backgroundColor: 'rgba(15, 23, 42, 0.85)',
      borderRadius: 12,
      padding: '8px 16px',
      animation: 'pill',
    },
  },
  {
    id: 'neon-cyber',
    name: 'Cyberpunk Neon',
    description: 'High-contrast cyan & magenta glowing text effect for tech videos.',
    aspectRatio: 'universal',
    styles: {
      fontSize: 50,
      activeTextColor: '#00F0FF',
      inactiveTextColor: '#A0A0A0',
      textShadow: '0 0 15px #00F0FF, 0 0 30px #FF007F',
      animation: 'neon',
    },
  },
  {
    id: 'minimal-lower-third',
    name: 'Minimal Podcast Subtitle',
    description: 'Sleek, modern lower-third subtitle bar for clean podcasts and documentaries.',
    aspectRatio: '16:9',
    styles: {
      fontSize: 40,
      activeTextColor: '#FFFFFF',
      inactiveTextColor: '#888888',
      backgroundColor: 'rgba(0, 0, 0, 0.75)',
      borderRadius: 8,
      padding: '12px 24px',
      animation: 'slide-up',
    },
  },
  // ── 32 Production Studio Presets ──
  {
    id: 'pop-word',
    name: 'Pop Word',
    description: 'Punchy active word pops in flame orange',
    aspectRatio: 'universal',
    styles: {
      fontFamily: "'Montserrat', 'Inter', sans-serif",
      fontSize: 46,
      activeTextColor: '#EA580C',
      inactiveTextColor: '#FFFFFF',
      animation: 'pop',
    },
  },
  {
    id: 'karaoke-line',
    name: 'Karaoke Line',
    description: 'Smooth flowing golden line highlighter',
    aspectRatio: 'universal',
    styles: {
      fontFamily: "'Inter', sans-serif",
      fontSize: 44,
      activeTextColor: '#F59E0B',
      inactiveTextColor: 'rgba(255, 255, 255, 0.75)',
      animation: 'smooth',
    },
  },
  {
    id: 'box-highlight',
    name: 'Box Highlight',
    description: 'Solid sky blue bounding box behind active words',
    aspectRatio: 'universal',
    styles: {
      fontFamily: "'Inter', sans-serif",
      fontSize: 44,
      activeTextColor: '#FFFFFF',
      inactiveTextColor: '#FFFFFF',
      backgroundColor: '#0284C7',
      borderRadius: 8,
      padding: '4px 14px',
      animation: 'pop',
    },
  },
  {
    id: 'neon-glow',
    name: 'Neon Glow',
    description: 'Electric cyan and neon aura glow',
    aspectRatio: 'universal',
    styles: {
      fontFamily: "'Montserrat', sans-serif",
      fontSize: 46,
      activeTextColor: '#06B6D4',
      inactiveTextColor: 'rgba(255, 255, 255, 0.85)',
      animation: 'neon',
    },
  },
  {
    id: 'typewriter',
    name: 'Typewriter',
    description: 'Classic mechanical typewriter reveal with cursor',
    aspectRatio: 'universal',
    styles: {
      fontFamily: "'Courier Prime', 'Courier New', monospace",
      fontSize: 42,
      activeTextColor: '#FACC15',
      inactiveTextColor: 'rgba(254, 240, 138, 0.8)',
      backgroundColor: 'rgba(0, 0, 0, 0.75)',
      borderRadius: 4,
      padding: '4px 10px',
      animation: 'typewriter',
    },
  },
  {
    id: 'slam-headline',
    name: 'Slam Headline',
    description: 'Heavyweight slam headline with punch',
    aspectRatio: 'universal',
    styles: {
      fontFamily: "'Impact', 'Anton', sans-serif",
      fontSize: 50,
      activeTextColor: '#EF4444',
      inactiveTextColor: '#FFFFFF',
      animation: 'pop',
    },
  },
  {
    id: 'word-stack',
    name: 'Word Stack',
    description: 'Stacked vertical words with vibrant purple',
    aspectRatio: 'universal',
    styles: {
      fontFamily: "'Montserrat', sans-serif",
      fontSize: 46,
      activeTextColor: '#A855F7',
      inactiveTextColor: 'rgba(255, 255, 255, 0.88)',
      animation: 'pop',
    },
  },
  {
    id: 'editorial-mix',
    name: 'Editorial Mix',
    description: 'Refined editorial serif captioning',
    aspectRatio: 'universal',
    styles: {
      fontFamily: "'Playfair Display', 'Georgia', serif",
      fontSize: 46,
      activeTextColor: '#FEF08A',
      inactiveTextColor: 'rgba(254, 243, 199, 0.8)',
      animation: 'smooth',
    },
  },
  {
    id: 'pill-highlight',
    name: 'Pill Highlight',
    description: 'Rounded teal pill badge behind text',
    aspectRatio: 'universal',
    styles: {
      fontFamily: "'Inter', sans-serif",
      fontSize: 44,
      activeTextColor: '#FFFFFF',
      inactiveTextColor: '#FFFFFF',
      backgroundColor: '#0D9488',
      borderRadius: 9999,
      padding: '4px 18px',
      animation: 'pill',
    },
  },
  {
    id: 'subtitle-classic',
    name: 'Subtitle Classic',
    description: 'Timeless crisp broadcast subtitles',
    aspectRatio: 'universal',
    styles: {
      fontFamily: "'Inter', sans-serif",
      fontSize: 42,
      activeTextColor: '#FEF08A',
      inactiveTextColor: '#FFFFFF',
      animation: 'smooth',
    },
  },
  {
    id: 'highlighter',
    name: 'Highlighter',
    description: 'Bright yellow marker highlighter line',
    aspectRatio: 'universal',
    styles: {
      fontFamily: "'Montserrat', 'Inter', sans-serif",
      fontSize: 44,
      activeTextColor: '#0F172A',
      inactiveTextColor: '#FFFFFF',
      backgroundColor: '#FACC15',
      borderRadius: 6,
      padding: '4px 14px',
      animation: 'highlighter',
    },
  },
  {
    id: 'underline-track',
    name: 'Underline Track',
    description: 'Electric blue underline tracking speech',
    aspectRatio: 'universal',
    styles: {
      fontFamily: "'Inter', sans-serif",
      fontSize: 44,
      activeTextColor: '#38BDF8',
      inactiveTextColor: 'rgba(255, 255, 255, 0.8)',
      animation: 'smooth',
    },
  },
  {
    id: 'color-fill',
    name: 'Color Fill',
    description: 'Dynamic word color fill on spoken beats',
    aspectRatio: 'universal',
    styles: {
      fontFamily: "'Montserrat', sans-serif",
      fontSize: 46,
      activeTextColor: '#10B981',
      inactiveTextColor: '#94A3B8',
      animation: 'smooth',
    },
  },
  {
    id: 'bold-impact',
    name: 'Bold Impact',
    description: 'Ultra-bold lime green high-retention text',
    aspectRatio: 'universal',
    styles: {
      fontFamily: "'Impact', sans-serif",
      fontSize: 48,
      activeTextColor: '#22C55E',
      inactiveTextColor: '#FFFFFF',
      animation: 'pop',
    },
  },
  {
    id: 'headline-slam',
    name: 'Headline Slam',
    description: 'Punchy yellow bounding box with bold pop',
    aspectRatio: 'universal',
    styles: {
      fontFamily: "'Impact', 'Montserrat', sans-serif",
      fontSize: 48,
      activeTextColor: '#000000',
      inactiveTextColor: '#FFFFFF',
      backgroundColor: '#FFE500',
      borderRadius: 8,
      padding: '4px 16px',
      animation: 'pill',
    },
  },
  {
    id: 'solo-word-pop',
    name: 'Solo Word Pop',
    description: 'One high-impact word at a time in center',
    aspectRatio: 'universal',
    styles: {
      fontFamily: "'Impact', 'Montserrat', sans-serif",
      fontSize: 54,
      activeTextColor: '#F59E0B',
      inactiveTextColor: 'transparent',
      animation: 'pop',
    },
  },
  {
    id: 'crazy-kinetic',
    name: 'Crazy Kinetic',
    description: 'High-speed bouncing kinetic typography',
    aspectRatio: 'universal',
    styles: {
      fontFamily: "'Impact', sans-serif",
      fontSize: 48,
      activeTextColor: '#EC4899',
      inactiveTextColor: 'rgba(255, 255, 255, 0.85)',
      animation: 'bouncy',
    },
  },
  {
    id: 'neon-aura-glow',
    name: 'Neon Aura Glow',
    description: 'Vibrant purple magical outer aura glow',
    aspectRatio: 'universal',
    styles: {
      fontFamily: "'Montserrat', sans-serif",
      fontSize: 46,
      activeTextColor: '#C084FC',
      inactiveTextColor: 'rgba(255, 255, 255, 0.85)',
      animation: 'neon',
    },
  },
  {
    id: 'simple-clean',
    name: 'Simple Clean',
    description: 'Distraction-free minimal clean font',
    aspectRatio: 'universal',
    styles: {
      fontFamily: "'Inter', sans-serif",
      fontSize: 42,
      activeTextColor: '#FFFFFF',
      inactiveTextColor: 'rgba(255, 255, 255, 0.75)',
      animation: 'smooth',
    },
  },
  {
    id: 'clean-minimal-pill',
    name: 'Clean Minimal Pill',
    description: 'Subtle slate pill with sky blue active word',
    aspectRatio: 'universal',
    styles: {
      fontFamily: "'Inter', sans-serif",
      fontSize: 44,
      activeTextColor: '#38BDF8',
      inactiveTextColor: 'rgba(255, 255, 255, 0.85)',
      animation: 'pill',
    },
  },
  {
    id: 'doctor-pill',
    name: 'Doctor Pill',
    description: 'Clean medical teal pill container',
    aspectRatio: 'universal',
    styles: {
      fontFamily: "'Inter', sans-serif",
      fontSize: 44,
      activeTextColor: '#042F2E',
      inactiveTextColor: '#FFFFFF',
      backgroundColor: '#14B8A6',
      borderRadius: 9999,
      padding: '4px 18px',
      animation: 'pill',
    },
  },
  {
    id: 'devane-luxury-serif',
    name: 'Devane Luxury Serif',
    description: 'Rich gold serif for high-end cinematic docs',
    aspectRatio: 'universal',
    styles: {
      fontFamily: "'Playfair Display', 'Cinzel', serif",
      fontSize: 46,
      activeTextColor: '#D4AF37',
      inactiveTextColor: 'rgba(245, 245, 244, 0.8)',
      animation: 'smooth',
    },
  },
  {
    id: 'cinema-classic',
    name: 'Cinema Classic',
    description: 'Golden warm serif with dark cinematic backdrop',
    aspectRatio: 'universal',
    styles: {
      fontFamily: "'Cinzel', 'Georgia', serif",
      fontSize: 44,
      activeTextColor: '#EAB308',
      inactiveTextColor: 'rgba(255, 255, 255, 0.88)',
      animation: 'smooth',
    },
  },
  {
    id: 'podcast-studio-master',
    name: 'Podcast Studio Master',
    description: 'Warm amber highlight for deep studio conversations',
    aspectRatio: 'universal',
    styles: {
      fontFamily: "'Inter', sans-serif",
      fontSize: 44,
      activeTextColor: '#F59E0B',
      inactiveTextColor: 'rgba(226, 232, 240, 0.85)',
      animation: 'smooth',
    },
  },
  {
    id: 'deep-discussion',
    name: 'Deep Discussion',
    description: 'Muted slate backdrop with vibrant cyan accents',
    aspectRatio: 'universal',
    styles: {
      fontFamily: "'Inter', sans-serif",
      fontSize: 44,
      activeTextColor: '#38BDF8',
      inactiveTextColor: 'rgba(203, 213, 225, 0.85)',
      animation: 'smooth',
    },
  },
  {
    id: 'discipline-bold',
    name: 'Discipline Bold',
    description: 'High-contrast discipline red and white',
    aspectRatio: 'universal',
    styles: {
      fontFamily: "'Impact', 'Anton', sans-serif",
      fontSize: 48,
      activeTextColor: '#FFFFFF',
      inactiveTextColor: '#FFFFFF',
      backgroundColor: '#000000',
      borderRadius: 6,
      padding: '4px 12px',
      animation: 'pop',
    },
  },
  {
    id: 'red-wipe-highlight',
    name: 'Red Wipe Highlight',
    description: 'Smooth horizontal red wipe tracking audio',
    aspectRatio: 'universal',
    styles: {
      fontFamily: "'Montserrat', sans-serif",
      fontSize: 46,
      activeTextColor: '#FFFFFF',
      inactiveTextColor: '#FFFFFF',
      backgroundColor: '#DC2626',
      borderRadius: 8,
      padding: '4px 14px',
      animation: 'pop',
    },
  },
  {
    id: 'spark-yellow',
    name: 'Spark Yellow',
    description: 'Bright electric spark yellow pop with star glyph',
    aspectRatio: 'universal',
    styles: {
      fontFamily: "'Impact', 'Montserrat', sans-serif",
      fontSize: 48,
      activeTextColor: '#FACC15',
      inactiveTextColor: '#FFFFFF',
      animation: 'pop',
    },
  },
  {
    id: 'scribble-handwritten',
    name: 'Scribble Handwritten',
    description: 'Authentic organic handwritten script',
    aspectRatio: 'universal',
    styles: {
      fontFamily: "'Caveat', 'Kalam', cursive, sans-serif",
      fontSize: 50,
      activeTextColor: '#F43F5E',
      inactiveTextColor: 'rgba(255, 255, 255, 0.85)',
      animation: 'handwriting',
    },
  },
  {
    id: 'editorial-dark-gold',
    name: 'Editorial Dark Gold',
    description: 'Deep dark gold metallic editorial serif',
    aspectRatio: 'universal',
    styles: {
      fontFamily: "'Playfair Display', 'Cinzel', serif",
      fontSize: 46,
      activeTextColor: '#CA8A04',
      inactiveTextColor: 'rgba(214, 211, 209, 0.8)',
      animation: 'smooth',
    },
  },
  {
    id: 'gradient-word',
    name: 'Gradient Word',
    description: 'Smooth violet to orange gradient word shift',
    aspectRatio: 'universal',
    styles: {
      fontFamily: "'Montserrat', sans-serif",
      fontSize: 46,
      activeTextColor: '#8B5CF6',
      inactiveTextColor: 'rgba(255, 255, 255, 0.8)',
      animation: 'smooth',
    },
  },
  {
    id: 'zoom-punch',
    name: 'Zoom Punch',
    description: 'Snappy zoom scale punch on speech beats',
    aspectRatio: 'universal',
    styles: {
      fontFamily: "'Impact', sans-serif",
      fontSize: 50,
      activeTextColor: '#F97316',
      inactiveTextColor: '#FFFFFF',
      animation: 'pop',
    },
  },
];

export const UNIVERSAL_STICKER_PACKS: StickerPackPreset[] = [
  {
    id: '3d-presenter-man',
    name: '3D Presenter Character Pack',
    description: 'High-quality 3D rendered character presenter for explainers, questions, warnings, and celebrations.',
    category: 'stickman',
    stickers: [
      { id: 'teacher-welcome', name: 'Welcome & Introduction', src: 'assets/stickman/3d-presenter-man/teacher-welcome.png', keywords: ['welcome', 'intro', 'start', 'hello', 'presentation', 'topic'] },
      { id: 'teacher-thinking', name: 'Thinking & Analysis', src: 'assets/stickman/3d-presenter-man/teacher-thinking.png', keywords: ['think', 'thought', 'question', 'why', 'mystery', 'analysis', 'wonder'] },
      { id: 'teacher-success', name: 'Success & Winning', src: 'assets/stickman/3d-presenter-man/teacher-success.png', keywords: ['success', 'win', 'rich', 'profit', 'goal', 'achievement', 'great', 'champion'] },
      { id: 'teacher-warning', name: 'Warning & Caution', src: 'assets/stickman/3d-presenter-man/teacher-warning.png', keywords: ['warning', 'danger', 'mistake', 'loss', 'trap', 'avoid', 'careful', 'risk'] },
      { id: 'teacher-left', name: 'Pointing Left', src: 'assets/stickman/3d-presenter-man/teacher-left.png', keywords: ['look', 'point', 'option', 'left', 'key', 'rule'] },
      { id: 'teacher-right', name: 'Pointing Right', src: 'assets/stickman/3d-presenter-man/teacher-right.png', keywords: ['look', 'point', 'detail', 'right', 'important', 'action'] },
    ],
  },
  {
    id: '2d-presenter-man',
    name: '2D Presenter Character Pack',
    description: 'Clean 2D vector style character presenter for whiteboard and modern explainer videos.',
    category: 'stickman',
    stickers: [
      { id: 'teacher-welcome', name: 'Welcome & Introduction', src: 'assets/stickman/2d-presenter-man/teacher-welcome.png', keywords: ['welcome', 'intro', 'start', 'hello'] },
      { id: 'teacher-thinking', name: 'Thinking & Analysis', src: 'assets/stickman/2d-presenter-man/teacher-thinking.png', keywords: ['think', 'question', 'analysis'] },
      { id: 'teacher-success', name: 'Success & Celebration', src: 'assets/stickman/2d-presenter-man/teacher-success.png', keywords: ['success', 'win', 'profit', 'goal'] },
      { id: 'teacher-warning', name: 'Warning & Mistake', src: 'assets/stickman/2d-presenter-man/teacher-warning.png', keywords: ['warning', 'danger', 'mistake', 'risk'] },
      { id: 'teacher-left', name: 'Pointing Left', src: 'assets/stickman/2d-presenter-man/teacher-left.png', keywords: ['left', 'point', 'rule'] },
      { id: 'teacher-right', name: 'Pointing Right', src: 'assets/stickman/2d-presenter-man/teacher-right.png', keywords: ['right', 'point', 'note'] },
    ],
  },
  {
    id: 'stickman-dev',
    name: 'Stickman Creator & Dev Pack',
    description: 'Animated character drawings for coding, ideas, confusion, graphs, and excitement.',
    category: 'stickman',
    stickers: [
      { id: 'teacher-welcome', name: 'Welcome & Intro', src: 'assets/stickman/3d-presenter-man/teacher-welcome.png', keywords: ['welcome', 'intro', 'start'] },
      { id: 'teacher-thinking', name: 'Thinking & Question', src: 'assets/stickman/3d-presenter-man/teacher-thinking.png', keywords: ['idea', 'think', 'thought', 'solution'] },
      { id: 'teacher-success', name: 'Success / Growth', src: 'assets/stickman/3d-presenter-man/teacher-success.png', keywords: ['growth', 'analytics', 'chart', 'profit', 'win'] },
      { id: 'teacher-warning', name: 'Warning / Problem', src: 'assets/stickman/3d-presenter-man/teacher-warning.png', keywords: ['question', 'problem', 'confused', 'why', 'warning'] },
    ],
  },
  {
    id: 'tech-icons',
    name: 'Tech & Vector Motion Icons',
    description: 'Clean vector icons for software, databases, servers, and code callouts.',
    category: 'tech-icons',
    stickers: [
      { id: 'tech-terminal', name: 'Terminal Window', src: 'assets/stickman/3d-presenter-man/teacher-thinking.png', keywords: ['terminal', 'command', 'cli'] },
      { id: 'tech-database', name: 'Database Stack', src: 'assets/stickman/3d-presenter-man/teacher-left.png', keywords: ['database', 'data', 'sql'] },
      { id: 'tech-rocket', name: 'Rocket Launch', src: 'assets/stickman/3d-presenter-man/teacher-success.png', keywords: ['launch', 'fast', 'speed', 'scale'] },
    ],
  },
];

export const UNIVERSAL_LAYOUT_FRAMES: LayoutFramePreset[] = [
  {
    id: 'split-16x9',
    name: '16:9 Split Screen Frame',
    description: 'Speaker on left half + B-roll / media / chart container on right half.',
    aspectRatio: '16:9',
    layoutType: 'split',
    containerStyle: {
      borderColor: '#3B82F6',
      borderWidth: 2,
      boxShadow: '0 10px 30px rgba(59, 130, 246, 0.3)',
      borderRadius: 16,
      backgroundColor: '#0F172A',
    },
  },
  {
    id: 'code-window-dark',
    name: 'VS Code Dark Frame',
    description: 'Glowing dark mode window wrapper for code snippets and terminal recordings.',
    aspectRatio: 'universal',
    layoutType: 'code-window',
    containerStyle: {
      borderColor: '#1E293B',
      borderWidth: 1,
      boxShadow: '0 20px 40px rgba(0,0,0,0.8), 0 0 15px rgba(59, 130, 246, 0.4)',
      borderRadius: 12,
      backgroundColor: '#1E1E1E',
    },
  },
  {
    id: 'pip-bubble',
    name: 'Picture-in-Picture Bubble',
    description: 'Rounded floating speaker bubble in bottom-left or bottom-right corner.',
    aspectRatio: 'universal',
    layoutType: 'pip-bubble',
    containerStyle: {
      borderColor: '#10B981',
      borderWidth: 3,
      boxShadow: '0 8px 24px rgba(0,0,0,0.5)',
      borderRadius: 9999,
    },
  },
];

export const UNIVERSAL_LOWER_THIRDS: LowerThirdPreset[] = [
  {
    id: 'chapter-badge',
    name: 'Animated Chapter Badge',
    description: 'Top-left or side banner displaying topic step numbers ("01. Mindset", "02. Execution").',
    aspectRatio: 'universal',
    badgeStyle: {
      backgroundColor: '#1E1B4B',
      textColor: '#FFFFFF',
      accentColor: '#6366F1',
      position: 'top-left',
    },
  },
  {
    id: 'speaker-tag',
    name: 'Speaker Designation Tag',
    description: 'Lower-third sleek name & title banner for founders and commentators.',
    aspectRatio: '16:9',
    badgeStyle: {
      backgroundColor: 'rgba(15, 23, 42, 0.9)',
      textColor: '#F8FAFC',
      accentColor: '#38BDF8',
      position: 'bottom-left',
    },
  },
];

export const UNIVERSAL_PROGRESS_BARS: ProgressBarPreset[] = [
  {
    id: 'bottom-neon-bar',
    name: 'Bottom Neon Line Progress',
    description: 'Thin glowing progress line at the bottom edge of the video.',
    aspectRatio: 'universal',
    height: 6,
    position: 'bottom',
    barColor: '#38BDF8',
    backgroundColor: 'rgba(255,255,255,0.1)',
    glow: true,
  },
  {
    id: 'top-timer-bar',
    name: 'Top Solid Progress Bar',
    description: 'Clean progress bar at the top edge.',
    aspectRatio: 'universal',
    height: 8,
    position: 'top',
    barColor: '#F59E0B',
    backgroundColor: 'rgba(0,0,0,0.3)',
    glow: false,
  },
];

export interface TemplateLibraryConfig {
  captionThemeId?: string;
  stickerPackId?: string;
  layoutFrameId?: string;
  lowerThirdId?: string;
  progressBarId?: string;
}

export function getCaptionThemePreset(id?: string): CaptionThemePreset {
  return UNIVERSAL_CAPTION_THEMES.find((t) => t.id === id) || UNIVERSAL_CAPTION_THEMES[0];
}

export function getStickerPackPreset(id?: string): StickerPackPreset {
  return UNIVERSAL_STICKER_PACKS.find((s) => s.id === id) || UNIVERSAL_STICKER_PACKS[0];
}

export function getLayoutFramePreset(id?: string): LayoutFramePreset {
  return UNIVERSAL_LAYOUT_FRAMES.find((f) => f.id === id) || UNIVERSAL_LAYOUT_FRAMES[0];
}

export function getLowerThirdPreset(id?: string): LowerThirdPreset {
  return UNIVERSAL_LOWER_THIRDS.find((l) => l.id === id) || UNIVERSAL_LOWER_THIRDS[0];
}

export function getProgressBarPreset(id?: string): ProgressBarPreset {
  return UNIVERSAL_PROGRESS_BARS.find((p) => p.id === id) || UNIVERSAL_PROGRESS_BARS[0];
}

export interface DemoPresetBlueprint {
  id: string;
  title: string;
  category: 'explainer' | 'podcast' | 'code-tutorial';
  description: string;
  sampleTopic: string;
  aspectRatio: AspectRatio;
  templateConfig: TemplateLibraryConfig;
  sampleData: {
    captions: Array<{
      start: number;
      end: number;
      text: string;
      words?: Array<{ word: string; start: number; end: number }>;
    }>;
    chapterEvents: Array<{
      id: string;
      title: string;
      subtitle?: string;
      stepNumber?: number;
      start: number;
      end: number;
    }>;
    stickerEvents: Array<{
      id: string;
      stickerId: string;
      start: number;
      end: number;
      position?: 'top-right' | 'top-left' | 'center-right' | 'center-left' | 'bottom-right';
    }>;
  };
}

export const UNIVERSAL_DEMO_PRESETS: DemoPresetBlueprint[] = [
  {
    id: 'demo-tech-explainer',
    title: 'Computer Science Explainer',
    category: 'explainer',
    description: '16:9 Explainer layout with active word highlights, stickman graphics, step badges, and bottom progress line.',
    sampleTopic: 'How Memory Allocation Works (Stack vs Heap)',
    aspectRatio: '16:9',
    templateConfig: {
      captionThemeId: 'glow-viral',
      stickerPackId: 'stickman-dev',
      layoutFrameId: 'split-16x9',
      lowerThirdId: 'chapter-badge',
      progressBarId: 'bottom-neon-bar',
    },
    sampleData: {
      captions: [
        {
          start: 0,
          end: 3.5,
          text: 'In programming, RAM memory is divided into two primary regions: Stack and Heap.',
          words: [
            { word: 'In', start: 0, end: 0.3 },
            { word: 'programming,', start: 0.3, end: 0.8 },
            { word: 'RAM', start: 0.8, end: 1.1 },
            { word: 'memory', start: 1.1, end: 1.5 },
            { word: 'is', start: 1.5, end: 1.7 },
            { word: 'divided', start: 1.7, end: 2.1 },
            { word: 'into', start: 2.1, end: 2.4 },
            { word: 'Stack', start: 2.4, end: 2.8 },
            { word: 'and', start: 2.8, end: 3.0 },
            { word: 'Heap.', start: 3.0, end: 3.5 },
          ],
        },
        {
          start: 3.5,
          end: 7.0,
          text: 'Stack handles fast, static function variables automatically allocated at compile time.',
        },
        {
          start: 7.0,
          end: 10.5,
          text: 'Heap handles dynamic runtime objects, managed manually or via Garbage Collection.',
        },
      ],
      chapterEvents: [
        { id: 'c1', title: 'Memory Overview', subtitle: 'Stack vs Heap Breakdown', stepNumber: 1, start: 0, end: 3.5 },
        { id: 'c2', title: 'The Stack Structure', subtitle: 'Fast LIFO Memory Allocation', stepNumber: 2, start: 3.5, end: 7.0 },
        { id: 'c3', title: 'The Heap & GC', subtitle: 'Dynamic Objects & Memory Cleanup', stepNumber: 3, start: 7.0, end: 10.5 },
      ],
      stickerEvents: [
        { id: 's1', stickerId: 'stickman-idea', start: 0.5, end: 3.2, position: 'center-right' },
        { id: 's2', stickerId: 'stickman-code', start: 3.8, end: 6.8, position: 'center-right' },
        { id: 's3', stickerId: 'stickman-graph', start: 7.2, end: 10.2, position: 'center-right' },
      ],
    },
  },
  {
    id: 'demo-founder-podcast',
    title: 'Founder Podcast & Story',
    category: 'podcast',
    description: 'Clean lower-third subtitles, speaker designation tag, top progress timer, and subtle stickman reactions.',
    sampleTopic: '0 to 1M Users Founder Story',
    aspectRatio: 'universal',
    templateConfig: {
      captionThemeId: 'minimal-lower-third',
      stickerPackId: 'stickman-dev',
      layoutFrameId: 'pip-bubble',
      lowerThirdId: 'speaker-tag',
      progressBarId: 'top-timer-bar',
    },
    sampleData: {
      captions: [
        { start: 0, end: 3.0, text: 'When we launched our AI tool, the first 6 months were completely silent.' },
        { start: 3.0, end: 6.5, text: 'Then we pivoted from complex settings to a one-click template library.' },
        { start: 6.5, end: 10.0, text: 'In 90 days, organic word of mouth took us to over one million active creators.' },
      ],
      chapterEvents: [
        { id: 'p1', title: 'Syed Rohi', subtitle: 'Founder Story & Initial Struggles', start: 0, end: 3.0 },
        { id: 'p2', title: 'The Pivot Strategy', subtitle: 'Simplifying UI & One-Click Presets', start: 3.0, end: 6.5 },
        { id: 'p3', title: 'Hyper Growth Phase', subtitle: '1,000,000+ Active Users', start: 6.5, end: 10.0 },
      ],
      stickerEvents: [
        { id: 'ps1', stickerId: 'stickman-confused', start: 0.5, end: 2.8, position: 'top-right' },
        { id: 'ps2', stickerId: 'stickman-idea', start: 3.2, end: 6.2, position: 'top-right' },
        { id: 'ps3', stickerId: 'stickman-happy', start: 6.8, end: 9.8, position: 'top-right' },
      ],
    },
  },
  {
    id: 'demo-code-tutorial',
    title: 'Code & Terminal Walkthrough',
    category: 'code-tutorial',
    description: 'VS Code dark window frame, cyan neon captions, tech icons, and step badges.',
    sampleTopic: 'Building a High-Speed REST API in Express',
    aspectRatio: '16:9',
    templateConfig: {
      captionThemeId: 'neon-cyber',
      stickerPackId: 'tech-icons',
      layoutFrameId: 'code-window-dark',
      lowerThirdId: 'chapter-badge',
      progressBarId: 'bottom-neon-bar',
    },
    sampleData: {
      captions: [
        { start: 0, end: 3.5, text: 'To build a high-performance Node API, start by initializing an Express server instance.' },
        { start: 3.5, end: 7.0, text: 'Attach JSON middleware and define your async route handlers with error boundaries.' },
        { start: 7.0, end: 10.5, text: 'Deploy your serverless function bundle with automated edge caching.' },
      ],
      chapterEvents: [
        { id: 't1', title: 'Express Setup', subtitle: 'Initialize App Instance', stepNumber: 1, start: 0, end: 3.5 },
        { id: 't2', title: 'Route Handlers', subtitle: 'Async Middleware & Validation', stepNumber: 2, start: 3.5, end: 7.0 },
        { id: 't3', title: 'Edge Deployment', subtitle: 'Serverless Deploy & Caching', stepNumber: 3, start: 7.0, end: 10.5 },
      ],
      stickerEvents: [
        { id: 'ts1', stickerId: 'tech-terminal', start: 0.5, end: 3.2, position: 'top-right' },
        { id: 'ts2', stickerId: 'tech-database', start: 3.8, end: 6.8, position: 'top-right' },
        { id: 'ts3', stickerId: 'tech-rocket', start: 7.2, end: 10.2, position: 'top-right' },
      ],
    },
  },
];

export function getDemoPresetBlueprint(id?: string): DemoPresetBlueprint {
  return UNIVERSAL_DEMO_PRESETS.find((d) => d.id === id) || UNIVERSAL_DEMO_PRESETS[0];
}

