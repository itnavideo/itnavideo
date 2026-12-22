import type { CreatorComponentStyle } from '../ali-abdaal/style';

export const alexHormoziStyle: CreatorComponentStyle = {
  id: 'alex-hormozi',
  name: 'Alex Hormozi',
  handle: '@hormozi',
  tagline: 'Ultra-punchy dark frames, kinetic word-pop captions & bold green/yellow stat callouts',
  palette: {
    background: '#09090B',
    surface: '#18181B',
    primaryText: '#FFFFFF',
    accent: '#FACC15',
    secondaryAccent: '#22C55E',
  },
  typography: {
    headingFont: 'Montserrat',
    bodyFont: 'Inter',
    accentFont: 'Montserrat',
  },
  motion: {
    pacing: 'dynamic',
    transition: 'hard-cut',
    captionStyle: 'hormozi-viral-pop',
    captionAnimation: 'mrbeast',
  },
  recommendedComponents: ['stat-counter', 'comparison', 'lower-third', 'callout-box'],
};

