export interface CreatorComponentStyle {
  id: string;
  name: string;
  handle: string;
  tagline: string;
  avatarUrl?: string;
  palette: {
    background: string;
    surface: string;
    primaryText: string;
    accent: string;
    secondaryAccent: string;
  };
  typography: {
    headingFont: string;
    bodyFont: string;
    accentFont: string;
  };
  motion: {
    pacing: 'clean' | 'dynamic';
    transition: 'crossfade' | 'hard-cut';
    captionStyle: string;
    captionAnimation: 'smooth' | 'bouncy' | 'handwriting' | 'mrbeast';
  };
  recommendedComponents: string[];
}

export const aliAbdaalStyle: CreatorComponentStyle = {
  id: 'ali-abdaal',
  name: 'Ali Abdaal',
  handle: '@aliabdaal',
  tagline: 'Warm paper-editorial explainers, Lora serif headings & calm clean-pill captions',
  avatarUrl: 'https://res.cloudinary.com/dhouh9idx/image/upload/v1795673159/ali_abdaal_uodbfo.jpg',
  palette: {
    background: '#FAF6F2',
    surface: '#FFFFFF',
    primaryText: '#141414',
    accent: '#FB923C',
    secondaryAccent: '#9A3412',
  },
  typography: {
    headingFont: 'Lora',
    bodyFont: 'Inter',
    accentFont: 'Caveat',
  },
  motion: {
    pacing: 'clean',
    transition: 'crossfade',
    captionStyle: 'clean-minimal-pill',
    captionAnimation: 'smooth',
  },
  recommendedComponents: ['quote-card', 'step-list', 'numbered-title', 'drawing-story'],
};

