import type { CreatorComponentStyle } from '../ali-abdaal/style';

export const saraFinanceStyle: CreatorComponentStyle = {
  id: 'sara-finance',
  name: 'Sara Finance',
  handle: '@sarafinance',
  tagline: 'High-energy royal indigo backgrounds, Montserrat bold titles & yellow box highlights',
  avatarUrl: 'https://res.cloudinary.com/dhouh9idx/image/upload/v1795673158/sara_finance_d52i6w.jpg',
  palette: {
    background: '#3B1FD4',
    surface: '#4F46E5',
    primaryText: '#FFFFFF',
    accent: '#FFF000',
    secondaryAccent: '#38BDF8',
  },
  typography: {
    headingFont: 'Montserrat',
    bodyFont: 'Plus Jakarta Sans',
    accentFont: 'Montserrat',
  },
  motion: {
    pacing: 'dynamic',
    transition: 'hard-cut',
    captionStyle: 'box-highlight',
    captionAnimation: 'bouncy',
  },
  recommendedComponents: ['stat-counter', 'comparison', 'numbered-title', 'chart-scene'],
};

