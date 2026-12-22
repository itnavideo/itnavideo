import type { CreatorComponentStyle } from '../ali-abdaal/style';

export const magnatesMediaStyle: CreatorComponentStyle = {
  id: 'magnates-media',
  name: 'MagnatesMedia',
  handle: '@MagnatesMedia',
  tagline: 'Cinematic dark-slate documentary essays, 3D globes, map flyovers & gold accents',
  palette: {
    background: '#0B1120',
    surface: '#1E293B',
    primaryText: '#F8FAFC',
    accent: '#F59E0B',
    secondaryAccent: '#38BDF8',
  },
  typography: {
    headingFont: 'Playfair Display',
    bodyFont: 'Inter',
    accentFont: 'Playfair Display',
  },
  motion: {
    pacing: 'clean',
    transition: 'crossfade',
    captionStyle: 'soft-focus',
    captionAnimation: 'smooth',
  },
  recommendedComponents: ['rotating-globe', 'map-flyover', 'lower-third', 'stat-counter'],
};

