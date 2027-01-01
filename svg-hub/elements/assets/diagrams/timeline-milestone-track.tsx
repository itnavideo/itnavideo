import React from 'react';

export interface SvgAssetProps {
  size?: number;
  color?: string;
  strokeWidth?: number;
  className?: string;
}

export const TimelineMilestoneTrack: React.FC<SvgAssetProps> = ({
  size = 260,
  color = '#EA580C',
  strokeWidth = 2.5,
  className,
}) => (
  <svg
    width={size}
    height={Math.round(size * 0.5)}
    viewBox="0 0 360 180"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
  >
    <path
      d="M 24 90 H 336"
      pathLength={100}
      stroke={color}
      strokeOpacity={0.3}
      strokeWidth={strokeWidth}
      strokeLinecap="round"
    />
    <path
      d="M 24 90 H 180"
      pathLength={100}
      stroke={color}
      strokeWidth={strokeWidth}
      strokeLinecap="round"
    />
    <path d="M 68 90 V 62" pathLength={100} stroke={color} strokeWidth={Math.max(1.8, strokeWidth - 0.5)} strokeLinecap="round" />
    <rect x="20" y="18" width="96" height="44" rx="10" fill={color} fillOpacity={0.12} stroke={color} strokeWidth={strokeWidth} />
    <circle cx="68" cy="90" r="7" fill={color} />
    <path d="M 180 90 V 118" pathLength={100} stroke={color} strokeWidth={Math.max(1.8, strokeWidth - 0.5)} strokeLinecap="round" />
    <rect x="132" y="118" width="96" height="44" rx="10" fill={color} fillOpacity={0.18} stroke={color} strokeWidth={strokeWidth} />
    <circle cx="180" cy="90" r="9" fill={color} fillOpacity={0.18} stroke={color} strokeWidth={strokeWidth} />
    <circle cx="180" cy="90" r="3.5" fill={color} />
    <path d="M 292 90 V 62" pathLength={100} stroke={color} strokeOpacity={0.55} strokeWidth={Math.max(1.8, strokeWidth - 0.5)} strokeLinecap="round" />
    <rect x="244" y="18" width="96" height="44" rx="10" fill={color} fillOpacity={0.05} stroke={color} strokeOpacity={0.65} strokeWidth={strokeWidth} />
    <circle cx="292" cy="90" r="7" fill="none" stroke={color} strokeOpacity={0.65} strokeWidth={strokeWidth} />
  </svg>
);

