"use client";

import React from "react";

interface Studio3DIconProps {
  toolId: string;
  className?: string;
}

/**
 * Tactile 3D-styled custom SVG icons for each Itnavideo studio.
 * Uses multi-layered gradients, extruded 3D depth bevels, ambient occlusion shadows,
 * glossy specular highlights, and natural semantic colors per tool.
 */
export default function Studio3DIcon({ toolId, className = "h-14 w-14" }: Studio3DIconProps) {
  const p = `s3d-${toolId.replace(/[^a-z0-9]/gi, "")}`;

  switch (toolId) {
    case "audio-cleaner":
      return (
        <svg viewBox="0 0 64 64" className={className} fill="none" aria-hidden="true">
          <defs>
            <filter id={`${p}-sh`} x="-15%" y="-10%" width="130%" height="135%">
              <feDropShadow dx="0" dy="3" stdDeviation="2.5" floodColor="#1E3A8A" floodOpacity="0.28" />
            </filter>
            <radialGradient id={`${p}-bg`} cx="30%" cy="22%" r="85%">
              <stop offset="0%" stopColor="#EFF6FF" />
              <stop offset="100%" stopColor="#DBEAFE" />
            </radialGradient>
            <linearGradient id={`${p}-cap`} x1="22" y1="10" x2="42" y2="38" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#60A5FA" />
              <stop offset="45%" stopColor="#2563EB" />
              <stop offset="100%" stopColor="#1E3A8A" />
            </linearGradient>
            <linearGradient id={`${p}-metal`} x1="18" y1="28" x2="46" y2="54" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#64748B" />
              <stop offset="50%" stopColor="#334155" />
              <stop offset="100%" stopColor="#0F172A" />
            </linearGradient>
          </defs>
          <rect x="3" y="3" width="58" height="58" rx="16" fill={`url(#${p}-bg)`} stroke="#93C5FD" strokeWidth="1.5" />
          {/* Ambient contact shadow */}
          <ellipse cx="32" cy="54" rx="14" ry="2.5" fill="#1E3A8A" fillOpacity="0.18" />
          {/* Clean Studio Soundwaves */}
          <path d="M12.5 23C10 26.5 10 33.5 12.5 37" stroke="#2563EB" strokeWidth="2.6" strokeLinecap="round" />
          <path d="M17 26C15.5 28.5 15.5 31.5 17 34" stroke="#10B981" strokeWidth="2.4" strokeLinecap="round" />
          <path d="M51.5 23C54 26.5 54 33.5 51.5 37" stroke="#2563EB" strokeWidth="2.6" strokeLinecap="round" />
          <path d="M47 26C48.5 28.5 48.5 31.5 47 34" stroke="#10B981" strokeWidth="2.4" strokeLinecap="round" />
          {/* 3D Mic Body */}
          <g filter={`url(#${p}-sh)`}>
            <rect x="23.5" y="10.5" width="17" height="27" rx="8.5" fill={`url(#${p}-cap)`} />
            {/* Specular gloss highlight */}
            <rect x="26" y="13" width="4.2" height="15" rx="2.1" fill="#FFFFFF" fillOpacity="0.45" />
            {/* Grille rings */}
            <line x1="25.5" y1="21" x2="38.5" y2="21" stroke="#BFDBFE" strokeWidth="1.5" strokeOpacity="0.85" />
            <line x1="25.5" y1="26" x2="38.5" y2="26" stroke="#BFDBFE" strokeWidth="1.5" strokeOpacity="0.85" />
            <line x1="25.5" y1="31" x2="38.5" y2="31" stroke="#BFDBFE" strokeWidth="1.5" strokeOpacity="0.7" />
            {/* 3D Cradle & Weighted Base */}
            <path d="M19.5 29C19.5 36 25.1 41.5 32 41.5C38.9 41.5 44.5 36 44.5 29" stroke={`url(#${p}-metal)`} strokeWidth="3.2" strokeLinecap="round" />
            <line x1="32" y1="41.5" x2="32" y2="49.5" stroke={`url(#${p}-metal)`} strokeWidth="3.4" strokeLinecap="round" />
            <rect x="22" y="48.5" width="20" height="4.5" rx="2.25" fill={`url(#${p}-metal)`} />
          </g>
          {/* Denoise Sparkle */}
          <path d="M50 10L51.5 14L55.5 15.5L51.5 17L50 21L48.5 17L44.5 15.5L48.5 14L50 10Z" fill="#F59E0B" />
        </svg>
      );

    case "faceless-video":
      return (
        <svg viewBox="0 0 64 64" className={className} fill="none" aria-hidden="true">
          <defs>
            <filter id={`${p}-sh`} x="-15%" y="-10%" width="130%" height="135%">
              <feDropShadow dx="0" dy="3" stdDeviation="2.5" floodColor="#9A3412" floodOpacity="0.25" />
            </filter>
            <radialGradient id={`${p}-bg`} cx="28%" cy="22%" r="85%">
              <stop offset="0%" stopColor="#FFF7ED" />
              <stop offset="100%" stopColor="#FFEDD5" />
            </radialGradient>
            <linearGradient id={`${p}-frame`} x1="10" y1="18" x2="50" y2="50" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#334155" />
              <stop offset="100%" stopColor="#0F172A" />
            </linearGradient>
            <radialGradient id={`${p}-play`} cx="35%" cy="30%" r="75%">
              <stop offset="0%" stopColor="#FDBA74" />
              <stop offset="40%" stopColor="#F97316" />
              <stop offset="100%" stopColor="#C2410C" />
            </radialGradient>
          </defs>
          <rect x="3" y="3" width="58" height="58" rx="16" fill={`url(#${p}-bg)`} stroke="#FDBA74" strokeWidth="1.5" />
          {/* Back stacked 3D scene card */}
          <rect x="16" y="12" width="38" height="27" rx="7" fill="#FB923C" fillOpacity="0.55" />
          <g filter={`url(#${p}-sh)`}>
            {/* Extruded bottom bevel */}
            <rect x="9.5" y="21" width="43" height="30" rx="8" fill="#020617" />
            {/* Main 3D cinema card */}
            <rect x="9.5" y="18" width="43" height="30" rx="8" fill={`url(#${p}-frame)`} />
            {/* Top specular rim */}
            <rect x="11.5" y="19.5" width="39" height="3" rx="1.5" fill="#FFFFFF" fillOpacity="0.18" />
            {/* Raised 3D Play Orb */}
            <circle cx="31" cy="33" r="9.5" fill={`url(#${p}-play)`} />
            <path d="M28.2 28.8L36 33L28.2 37.2V28.8Z" fill="#FFFFFF" />
          </g>
          <path d="M51 10L52.4 13.6L56 15L52.4 16.4L51 20L49.6 16.4L46 15L49.6 13.6L51 10Z" fill="#EA580C" />
        </svg>
      );

    case "talking-head-video":
      return (
        <svg viewBox="0 0 64 64" className={className} fill="none" aria-hidden="true">
          <defs>
            <filter id={`${p}-sh`} x="-15%" y="-10%" width="130%" height="135%">
              <feDropShadow dx="0" dy="3" stdDeviation="2.5" floodColor="#7F1D1D" floodOpacity="0.25" />
            </filter>
            <radialGradient id={`${p}-bg`} cx="30%" cy="25%" r="85%">
              <stop offset="0%" stopColor="#FFF7ED" />
              <stop offset="100%" stopColor="#FEE2E2" />
            </radialGradient>
            <linearGradient id={`${p}-cam`} x1="10" y1="17" x2="45" y2="48" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#475569" />
              <stop offset="100%" stopColor="#0F172A" />
            </linearGradient>
            <radialGradient id={`${p}-lens`} cx="35%" cy="30%" r="75%">
              <stop offset="0%" stopColor="#38BDF8" />
              <stop offset="55%" stopColor="#0284C7" />
              <stop offset="100%" stopColor="#0F172A" />
            </radialGradient>
          </defs>
          <rect x="3" y="3" width="58" height="58" rx="16" fill={`url(#${p}-bg)`} stroke="#FCA5A5" strokeWidth="1.5" />
          <g filter={`url(#${p}-sh)`}>
            {/* Extruded bottom */}
            <rect x="9.5" y="20" width="36" height="28" rx="8" fill="#020617" />
            {/* 3D Camera Body */}
            <rect x="9.5" y="17" width="36" height="28" rx="8" fill={`url(#${p}-cam)`} />
            <rect x="12" y="18.5" width="31" height="2.5" rx="1.25" fill="#FFFFFF" fillOpacity="0.2" />
            {/* 3D Lens Hood */}
            <path d="M45.5 25L55 19.5V43.5L45.5 38V25Z" fill="#EA580C" />
            <path d="M45.5 25L55 19.5V24L45.5 28V25Z" fill="#FDBA74" fillOpacity="0.55" />
            {/* Multi-ring Glass Lens */}
            <circle cx="27.5" cy="31" r="9.5" fill="#1E293B" stroke="#CBD5E1" strokeWidth="2" />
            <circle cx="27.5" cy="31" r="6" fill={`url(#${p}-lens)`} />
            <circle cx="25.2" cy="28.8" r="2.2" fill="#FFFFFF" fillOpacity="0.8" />
            {/* Glowing REC indicator */}
            <circle cx="38.5" cy="22.5" r="2.6" fill="#EF4444" />
          </g>
        </svg>
      );

    case "youtube-subtitles":
      return (
        <svg viewBox="0 0 64 64" className={className} fill="none" aria-hidden="true">
          <defs>
            <filter id={`${p}-sh`} x="-15%" y="-10%" width="130%" height="135%">
              <feDropShadow dx="0" dy="3" stdDeviation="2.4" floodColor="#991B1B" floodOpacity="0.24" />
            </filter>
            <radialGradient id={`${p}-bg`} cx="30%" cy="22%" r="85%">
              <stop offset="0%" stopColor="#ECFDF5" />
              <stop offset="100%" stopColor="#D1FAE5" />
            </radialGradient>
            <linearGradient id={`${p}-yt`} x1="10" y1="14" x2="54" y2="46" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#EF4444" />
              <stop offset="100%" stopColor="#B91C1C" />
            </linearGradient>
          </defs>
          <rect x="3" y="3" width="58" height="58" rx="16" fill={`url(#${p}-bg)`} stroke="#6EE7B7" strokeWidth="1.5" />
          <g filter={`url(#${p}-sh)`}>
            {/* Extruded crimson bezel */}
            <rect x="10" y="17" width="44" height="29" rx="9" fill="#7F1D1D" />
            <rect x="10" y="14" width="44" height="29" rx="9" fill={`url(#${p}-yt)`} />
            <path d="M28 22L38 28.5L28 35V22Z" fill="#FFFFFF" />
            {/* Raised 3D Subtitle Pill */}
            <rect x="14" y="37" width="36" height="13" rx="6.5" fill="#0F172A" />
            <rect x="18" y="41.5" width="12" height="4" rx="2" fill="#10B981" />
            <rect x="32" y="41.5" width="14" height="4" rx="2" fill="#FDE047" />
          </g>
        </svg>
      );

    case "auto-caption":
      return (
        <svg viewBox="0 0 64 64" className={className} fill="none" aria-hidden="true">
          <defs>
            <filter id={`${p}-sh`} x="-15%" y="-10%" width="130%" height="135%">
              <feDropShadow dx="0" dy="3" stdDeviation="2.5" floodColor="#065F46" floodOpacity="0.28" />
            </filter>
            <radialGradient id={`${p}-bg`} cx="28%" cy="22%" r="85%">
              <stop offset="0%" stopColor="#ECFDF5" />
              <stop offset="100%" stopColor="#A7F3D0" />
            </radialGradient>
            <linearGradient id={`${p}-clay`} x1="12" y1="14" x2="52" y2="48" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#34D399" />
              <stop offset="55%" stopColor="#10B981" />
              <stop offset="100%" stopColor="#047857" />
            </linearGradient>
          </defs>
          <rect x="3" y="3" width="58" height="58" rx="16" fill={`url(#${p}-bg)`} stroke="#6EE7B7" strokeWidth="1.5" />
          <g filter={`url(#${p}-sh)`}>
            {/* Extruded shadow wall */}
            <rect x="11" y="18" width="42" height="29" rx="10" fill="#065F46" />
            {/* 3D Clay Speech Bubble */}
            <rect x="11" y="14" width="42" height="29" rx="10" fill={`url(#${p}-clay)`} />
            <path d="M21 43L15.5 51.5L29 43H21Z" fill="#047857" />
            {/* Specular gloss */}
            <rect x="15" y="16.5" width="34" height="3" rx="1.5" fill="#FFFFFF" fillOpacity="0.35" />
            {/* 3D Highlighted Karaoke Words */}
            <rect x="17" y="22" width="13" height="5.5" rx="2.75" fill="#FFFFFF" />
            <rect x="32.5" y="22" width="14.5" height="5.5" rx="2.75" fill="#FDE047" />
            <rect x="17" y="31" width="23" height="5" rx="2.5" fill="#FFFFFF" fillOpacity="0.88" />
          </g>
          <circle cx="49" cy="13" r="4" fill="#F59E0B" />
        </svg>
      );

    case "faceless-shorts":
      // Distinct from Talking Head Shorts: AI B-roll Storyboard + Emerald Viral Coin/Sparkle (NO face/camera)
      return (
        <svg viewBox="0 0 64 64" className={className} fill="none" aria-hidden="true">
          <defs>
            <filter id={`${p}-sh`} x="-15%" y="-10%" width="130%" height="135%">
              <feDropShadow dx="0" dy="3" stdDeviation="2.5" floodColor="#065F46" floodOpacity="0.25" />
            </filter>
            <radialGradient id={`${p}-bg`} cx="30%" cy="22%" r="85%">
              <stop offset="0%" stopColor="#ECFDF5" />
              <stop offset="100%" stopColor="#D1FAE5" />
            </radialGradient>
            <linearGradient id={`${p}-card`} x1="16" y1="12" x2="46" y2="52" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#10B981" />
              <stop offset="100%" stopColor="#047857" />
            </linearGradient>
            <radialGradient id={`${p}-coin`} cx="35%" cy="30%" r="75%">
              <stop offset="0%" stopColor="#FEF08A" />
              <stop offset="55%" stopColor="#F59E0B" />
              <stop offset="100%" stopColor="#B45309" />
            </radialGradient>
          </defs>
          <rect x="3" y="3" width="58" height="58" rx="16" fill={`url(#${p}-bg)`} stroke="#6EE7B7" strokeWidth="1.5" />
          {/* Tilted B-roll card behind */}
          <rect x="24" y="13" width="24" height="36" rx="7" transform="rotate(8 24 13)" fill="#34D399" fillOpacity="0.45" />
          <g filter={`url(#${p}-sh)`}>
            {/* Extruded base */}
            <rect x="15" y="14" width="28" height="40" rx="8" fill="#064E3B" />
            {/* Vertical AI Scene Deck */}
            <rect x="15" y="11" width="28" height="40" rx="8" fill={`url(#${p}-card)`} />
            <rect x="18.5" y="15.5" width="21" height="16" rx="4" fill="#0F172A" />
            {/* Mountain B-roll inside */}
            <path d="M20.5 29.5L26.5 22L31.5 27L34.5 24L37.5 29.5H20.5Z" fill="#38BDF8" />
            {/* Soundwave bars */}
            <rect x="19" y="36" width="3.5" height="8" rx="1.75" fill="#FFFFFF" />
            <rect x="24.5" y="34" width="3.5" height="12" rx="1.75" fill="#FDE047" />
            <rect x="30" y="37" width="3.5" height="6" rx="1.75" fill="#FFFFFF" />
            <rect x="35.5" y="35" width="3.5" height="10" rx="1.75" fill="#FFFFFF" fillOpacity="0.85" />
            {/* 3D Gold Viral Bolt Orb */}
            <circle cx="46" cy="44" r="8.5" fill={`url(#${p}-coin)`} stroke="#FFFFFF" strokeWidth="1.8" />
            <path d="M46.5 39L42.5 44.5H46L45 49L49.5 43.5H46L46.5 39Z" fill="#FFFFFF" />
          </g>
        </svg>
      );

    case "talking-head-shorts":
      // Distinct from Faceless Shorts: 3D Presenter / Creator Portrait + Ring-Light Studio Cam
      return (
        <svg viewBox="0 0 64 64" className={className} fill="none" aria-hidden="true">
          <defs>
            <filter id={`${p}-sh`} x="-15%" y="-10%" width="130%" height="135%">
              <feDropShadow dx="0" dy="3" stdDeviation="2.5" floodColor="#0369A1" floodOpacity="0.26" />
            </filter>
            <radialGradient id={`${p}-bg`} cx="30%" cy="22%" r="85%">
              <stop offset="0%" stopColor="#F0F9FF" />
              <stop offset="100%" stopColor="#E0F2FE" />
            </radialGradient>
            <linearGradient id={`${p}-phone`} x1="18" y1="10" x2="46" y2="54" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#38BDF8" />
              <stop offset="50%" stopColor="#0284C7" />
              <stop offset="100%" stopColor="#0C4A6E" />
            </linearGradient>
          </defs>
          <rect x="3" y="3" width="58" height="58" rx="16" fill={`url(#${p}-bg)`} stroke="#7DD3FC" strokeWidth="1.5" />
          <g filter={`url(#${p}-sh)`}>
            {/* Extruded smartphone depth */}
            <rect x="18" y="13" width="28" height="42" rx="8" fill="#082F49" />
            {/* 3D Vertical Presenter Frame */}
            <rect x="18" y="10" width="28" height="42" rx="8" fill={`url(#${p}-phone)`} />
            <rect x="27" y="12.5" width="10" height="2" rx="1" fill="#FFFFFF" fillOpacity="0.4" />
            {/* Creator Portrait Silhouette + Ring Light Halo */}
            <circle cx="32" cy="27" r="9.5" stroke="#FDBA74" strokeWidth="2.2" fill="#0F172A" fillOpacity="0.35" />
            <circle cx="32" cy="24.5" r="4.2" fill="#FFFFFF" />
            <path d="M24.5 34C25.5 30.5 28.5 29 32 29C35.5 29 38.5 30.5 39.5 34" fill="#FFFFFF" />
            {/* Punch-in / Caption Bar */}
            <rect x="22.5" y="41" width="19" height="5" rx="2.5" fill="#F97316" />
            {/* Zoom Punch-In Badge */}
            <circle cx="46" cy="18" r="6.5" fill="#EA580C" stroke="#FFFFFF" strokeWidth="1.6" />
            <path d="M46 15.2V20.8M43.2 18H48.8" stroke="#FFFFFF" strokeWidth="1.8" strokeLinecap="round" />
          </g>
        </svg>
      );

    case "long-video-clips":
      return (
        <svg viewBox="0 0 64 64" className={className} fill="none" aria-hidden="true">
          <defs>
            <filter id={`${p}-sh`} x="-15%" y="-10%" width="130%" height="135%">
              <feDropShadow dx="0" dy="3" stdDeviation="2.5" floodColor="#0369A1" floodOpacity="0.25" />
            </filter>
            <radialGradient id={`${p}-bg`} cx="30%" cy="22%" r="85%">
              <stop offset="0%" stopColor="#F0F9FF" />
              <stop offset="100%" stopColor="#DBEAFE" />
            </radialGradient>
            <linearGradient id={`${p}-blade`} x1="18" y1="14" x2="46" y2="48" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#F87171" />
              <stop offset="100%" stopColor="#DC2626" />
            </linearGradient>
          </defs>
          <rect x="3" y="3" width="58" height="58" rx="16" fill={`url(#${p}-bg)`} stroke="#93C5FD" strokeWidth="1.5" />
          <g filter={`url(#${p}-sh)`}>
            <rect x="11" y="21" width="42" height="22" rx="6" fill="#0F172A" />
            <rect x="15" y="25" width="13" height="14" rx="3" fill="#38BDF8" />
            <rect x="32" y="25" width="17" height="14" rx="3" fill="#F59E0B" />
            <circle cx="20" cy="47" r="5.5" stroke={`url(#${p}-blade)`} strokeWidth="3.2" fill="#FFFFFF" />
            <circle cx="35" cy="47" r="5.5" stroke={`url(#${p}-blade)`} strokeWidth="3.2" fill="#FFFFFF" />
            <path d="M23 42.5L42 14.5" stroke="#94A3B8" strokeWidth="3.4" strokeLinecap="round" />
            <path d="M32 42.5L21 16.5" stroke="#CBD5E1" strokeWidth="3.4" strokeLinecap="round" />
          </g>
        </svg>
      );

    case "long-video-promo":
      return (
        <svg viewBox="0 0 64 64" className={className} fill="none" aria-hidden="true">
          <defs>
            <filter id={`${p}-sh`} x="-15%" y="-10%" width="130%" height="135%">
              <feDropShadow dx="0" dy="3" stdDeviation="2.5" floodColor="#9A3412" floodOpacity="0.25" />
            </filter>
            <radialGradient id={`${p}-bg`} cx="30%" cy="22%" r="85%">
              <stop offset="0%" stopColor="#FFF7ED" />
              <stop offset="100%" stopColor="#FEF3C7" />
            </radialGradient>
            <linearGradient id={`${p}-mega`} x1="14" y1="16" x2="48" y2="44" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#FB923C" />
              <stop offset="100%" stopColor="#DC2626" />
            </linearGradient>
          </defs>
          <rect x="3" y="3" width="58" height="58" rx="16" fill={`url(#${p}-bg)`} stroke="#FCD34D" strokeWidth="1.5" />
          <g filter={`url(#${p}-sh)`}>
            <path d="M16 28L43 15V43L16 34V28Z" fill={`url(#${p}-mega)`} />
            <rect x="42" y="14" width="4" height="30" rx="2" fill="#F59E0B" />
            <rect x="11" y="27" width="6" height="9" rx="2.5" fill="#1E293B" />
            <path d="M20 35L23.5 47H18L15 35" fill="#0F172A" />
          </g>
          <path d="M49 21L55 18M50 29H56M49 37L55 40" stroke="#EA580C" strokeWidth="2.8" strokeLinecap="round" />
        </svg>
      );

    case "whiteboard-video":
      return (
        <svg viewBox="0 0 64 64" className={className} fill="none" aria-hidden="true">
          <defs>
            <filter id={`${p}-sh`} x="-15%" y="-10%" width="130%" height="135%">
              <feDropShadow dx="0" dy="3" stdDeviation="2.5" floodColor="#4C1D95" floodOpacity="0.22" />
            </filter>
            <radialGradient id={`${p}-bg`} cx="30%" cy="22%" r="85%">
              <stop offset="0%" stopColor="#F5F3FF" />
              <stop offset="100%" stopColor="#EDE9FE" />
            </radialGradient>
            <linearGradient id={`${p}-pen`} x1="36" y1="12" x2="54" y2="38" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#A78BFA" />
              <stop offset="100%" stopColor="#5B21B6" />
            </linearGradient>
          </defs>
          <rect x="3" y="3" width="58" height="58" rx="16" fill={`url(#${p}-bg)`} stroke="#C4B5FD" strokeWidth="1.5" />
          <g filter={`url(#${p}-sh)`}>
            <rect x="10.5" y="17.5" width="39" height="32" rx="7" fill="#94A3B8" />
            <rect x="10.5" y="14.5" width="39" height="32" rx="7" fill="#FFFFFF" stroke="#475569" strokeWidth="2.2" />
            <path d="M16.5 34C20.5 24 27 24 29 31C31 37 37 35 41.5 26" stroke="#EA580C" strokeWidth="3" strokeLinecap="round" />
            <path d="M39.5 31L51.5 13L56 16L44 34L38.5 36.5L39.5 31Z" fill={`url(#${p}-pen)`} />
          </g>
        </svg>
      );

    case "compare-explainer":
      return (
        <svg viewBox="0 0 64 64" className={className} fill="none" aria-hidden="true">
          <defs>
            <filter id={`${p}-sh`} x="-15%" y="-10%" width="130%" height="135%">
              <feDropShadow dx="0" dy="3" stdDeviation="2.5" floodColor="#1E293B" floodOpacity="0.25" />
            </filter>
            <radialGradient id={`${p}-bg`} cx="30%" cy="22%" r="85%">
              <stop offset="0%" stopColor="#F5F3FF" />
              <stop offset="100%" stopColor="#E0E7FF" />
            </radialGradient>
            <radialGradient id={`${p}-vs`} cx="35%" cy="30%" r="75%">
              <stop offset="0%" stopColor="#FDE047" />
              <stop offset="55%" stopColor="#F97316" />
              <stop offset="100%" stopColor="#C2410C" />
            </radialGradient>
          </defs>
          <rect x="3" y="3" width="58" height="58" rx="16" fill={`url(#${p}-bg)`} stroke="#A5B4FC" strokeWidth="1.5" />
          <g filter={`url(#${p}-sh)`}>
            <rect x="9.5" y="18" width="20" height="32" rx="6" fill="#0F172A" />
            <rect x="9.5" y="15" width="20" height="32" rx="6" fill="#2563EB" />
            <rect x="34.5" y="18" width="20" height="32" rx="6" fill="#7C2D12" />
            <rect x="34.5" y="15" width="20" height="32" rx="6" fill="#EA580C" />
            <rect x="13.5" y="23" width="12" height="4" rx="2" fill="#BFDBFE" />
            <rect x="38.5" y="23" width="12" height="4" rx="2" fill="#FED7AA" />
            <circle cx="32" cy="31" r="8" fill={`url(#${p}-vs)`} stroke="#FFFFFF" strokeWidth="2" />
            <path d="M29 28.5L32 34.5L35 28.5" stroke="#FFFFFF" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
          </g>
        </svg>
      );

    case "split-screen-explainer":
      return (
        <svg viewBox="0 0 64 64" className={className} fill="none" aria-hidden="true">
          <defs>
            <filter id={`${p}-sh`} x="-15%" y="-10%" width="130%" height="135%">
              <feDropShadow dx="0" dy="3" stdDeviation="2.5" floodColor="#312E81" floodOpacity="0.25" />
            </filter>
            <radialGradient id={`${p}-bg`} cx="30%" cy="22%" r="85%">
              <stop offset="0%" stopColor="#EEF2FF" />
              <stop offset="100%" stopColor="#E0E7FF" />
            </radialGradient>
          </defs>
          <rect x="3" y="3" width="58" height="58" rx="16" fill={`url(#${p}-bg)`} stroke="#A5B4FC" strokeWidth="1.5" />
          <g filter={`url(#${p}-sh)`}>
            <rect x="13" y="11" width="38" height="19" rx="6" fill="#4F46E5" />
            <rect x="19" y="17.5" width="26" height="5.5" rx="2.75" fill="#FFFFFF" />
            <rect x="13" y="34" width="38" height="19" rx="6" fill="#0F172A" />
            <circle cx="32" cy="43.5" r="5.5" fill="#F97316" />
          </g>
        </svg>
      );

    case "image-to-video":
      return (
        <svg viewBox="0 0 64 64" className={className} fill="none" aria-hidden="true">
          <defs>
            <filter id={`${p}-sh`} x="-15%" y="-10%" width="130%" height="135%">
              <feDropShadow dx="0" dy="3" stdDeviation="2.5" floodColor="#4C1D95" floodOpacity="0.25" />
            </filter>
            <radialGradient id={`${p}-bg`} cx="30%" cy="22%" r="85%">
              <stop offset="0%" stopColor="#F5F3FF" />
              <stop offset="100%" stopColor="#FCE7F3" />
            </radialGradient>
            <linearGradient id={`${p}-pic`} x1="12" y1="15" x2="50" y2="48" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#0EA5E9" />
              <stop offset="100%" stopColor="#6366F1" />
            </linearGradient>
          </defs>
          <rect x="3" y="3" width="58" height="58" rx="16" fill={`url(#${p}-bg)`} stroke="#DDD6FE" strokeWidth="1.5" />
          <g filter={`url(#${p}-sh)`}>
            <rect x="11" y="18" width="40" height="31" rx="8" fill="#312E81" />
            <rect x="11" y="15" width="40" height="31" rx="8" fill={`url(#${p}-pic)`} stroke="#FFFFFF" strokeWidth="2" />
            <circle cx="22.5" cy="25" r="4" fill="#FDE047" />
            <path d="M15 41L26.5 29.5L34.5 36.5L40.5 30.5L47 41H15Z" fill="#10B981" />
            <circle cx="48" cy="44" r="7.5" fill="#EA580C" stroke="#FFFFFF" strokeWidth="2" />
            <path d="M46 40.8L51.5 44L46 47.2V40.8Z" fill="#FFFFFF" />
          </g>
        </svg>
      );

    case "book-summary":
      return (
        <svg viewBox="0 0 64 64" className={className} fill="none" aria-hidden="true">
          <defs>
            <filter id={`${p}-sh`} x="-15%" y="-10%" width="130%" height="135%">
              <feDropShadow dx="0" dy="3" stdDeviation="2.5" floodColor="#78350F" floodOpacity="0.25" />
            </filter>
            <radialGradient id={`${p}-bg`} cx="30%" cy="22%" r="85%">
              <stop offset="0%" stopColor="#FFFBEB" />
              <stop offset="100%" stopColor="#FEF3C7" />
            </radialGradient>
          </defs>
          <rect x="3" y="3" width="58" height="58" rx="16" fill={`url(#${p}-bg)`} stroke="#FCD34D" strokeWidth="1.5" />
          <g filter={`url(#${p}-sh)`}>
            <path d="M11 19C11 16.2 13.2 14 16 14H31V48H16C13.2 48 11 45.8 11 43V19Z" fill="#D97706" />
            <path d="M53 19C53 16.2 50.8 14 48 14H33V48H48C50.8 48 53 45.8 53 43V19Z" fill="#B45309" />
            <path d="M14 18H30V44H14V18Z" fill="#FFFBEB" />
            <path d="M34 18H50V44H34V18Z" fill="#FEF3C7" />
            <rect x="17" y="23" width="9.5" height="3" rx="1.5" fill="#D97706" />
            <rect x="17" y="29" width="9.5" height="3" rx="1.5" fill="#F59E0B" />
            <rect x="37.5" y="23" width="9.5" height="3" rx="1.5" fill="#B45309" />
            <rect x="37.5" y="29" width="9.5" height="3" rx="1.5" fill="#D97706" />
          </g>
        </svg>
      );

    case "screen-recording":
      return (
        <svg viewBox="0 0 64 64" className={className} fill="none" aria-hidden="true">
          <defs>
            <filter id={`${p}-sh`} x="-15%" y="-10%" width="130%" height="135%">
              <feDropShadow dx="0" dy="3" stdDeviation="2.4" floodColor="#0F172A" floodOpacity="0.22" />
            </filter>
          </defs>
          <rect x="3" y="3" width="58" height="58" rx="16" fill="#F0FDFA" stroke="#99F6E4" strokeWidth="1.5" />
          <g filter={`url(#${p}-sh)`}>
            <rect x="11" y="14" width="42" height="29" rx="6" fill="#0F172A" />
            <rect x="14" y="17" width="36" height="21" rx="3" fill="#0D9488" />
            <rect x="25" y="43" width="14" height="5" fill="#475569" />
            <rect x="20" y="48" width="24" height="3.5" rx="1.75" fill="#1E293B" />
            <path d="M36 25L46 38.5L40.5 39L42.5 44L39 45.5L37 40.5L33 43L36 25Z" fill="#F97316" stroke="#FFFFFF" strokeWidth="1.4" />
          </g>
        </svg>
      );

    case "wedding-video":
      return (
        <svg viewBox="0 0 64 64" className={className} fill="none" aria-hidden="true">
          <defs>
            <filter id={`${p}-sh`} x="-15%" y="-10%" width="130%" height="135%">
              <feDropShadow dx="0" dy="3" stdDeviation="2.4" floodColor="#9F1239" floodOpacity="0.24" />
            </filter>
          </defs>
          <rect x="3" y="3" width="58" height="58" rx="16" fill="#FFF1F2" stroke="#FECDD3" strokeWidth="1.5" />
          <g filter={`url(#${p}-sh)`}>
            <circle cx="25.5" cy="35" r="10.5" stroke="#D97706" strokeWidth="4.5" />
            <circle cx="38.5" cy="35" r="10.5" stroke="#F59E0B" strokeWidth="4.5" />
            <path d="M32 13L34 17.5L38.5 19.5L34 21.5L32 26L30 21.5L25.5 19.5L30 17.5L32 13Z" fill="#E11D48" />
          </g>
        </svg>
      );

    default:
      // ai-video-generator & fallback
      return (
        <svg viewBox="0 0 64 64" className={className} fill="none" aria-hidden="true">
          <defs>
            <filter id={`${p}-sh`} x="-15%" y="-10%" width="130%" height="135%">
              <feDropShadow dx="0" dy="3" stdDeviation="2.5" floodColor="#5B21B6" floodOpacity="0.26" />
            </filter>
            <linearGradient id={`${p}-cube`} x1="14" y1="14" x2="50" y2="50" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#F97316" />
              <stop offset="100%" stopColor="#7C3AED" />
            </linearGradient>
          </defs>
          <rect x="3" y="3" width="58" height="58" rx="16" fill="#FAF5FF" stroke="#DDD6FE" strokeWidth="1.5" />
          <g filter={`url(#${p}-sh)`}>
            <rect x="14" y="17" width="36" height="36" rx="11" fill="#4C1D95" />
            <rect x="14" y="13" width="36" height="36" rx="11" fill={`url(#${p}-cube)`} />
            <rect x="18" y="16" width="28" height="3.5" rx="1.75" fill="#FFFFFF" fillOpacity="0.3" />
            <path d="M32 20L34.7 27.3L42 30L34.7 32.7L32 40L29.3 32.7L22 30L29.3 27.3L32 20Z" fill="#FFFFFF" />
          </g>
        </svg>
      );
  }
}
