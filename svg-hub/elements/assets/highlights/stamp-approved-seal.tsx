import React from 'react';

export interface SvgAssetProps {
  size?: number;
  color?: string;
  strokeWidth?: number;
  className?: string;
}

export const StampApprovedSeal: React.FC<SvgAssetProps> = ({
  size = 150,
  color = '#EA580C',
  strokeWidth = 2,
  className,
}) => (
  <svg
    width={size}
    height={Math.round(size * (130 / 220))}
    viewBox="0 0 220 130"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
  >
    <g transform="rotate(-8 110 65)">
      <rect x={24} y={28} width={172} height={74} rx={10} fill={color} fillOpacity={0.1} stroke={color} strokeWidth={strokeWidth * 1.15} />
      <rect x={32} y={36} width={156} height={58} rx={6} stroke={color} strokeOpacity={0.5} strokeDasharray="5 3" strokeWidth={strokeWidth * 0.85} />
      <path d="M 54 66 L 64 76 L 82 54" pathLength={100} stroke={color} strokeWidth={strokeWidth * 1.25} strokeLinecap="round" strokeLinejoin="round" />
      <path d="M 96 60 L 164 60 M 96 73 L 146 73" pathLength={100} stroke={color} strokeOpacity={0.55} strokeWidth={strokeWidth} strokeLinecap="round" />
    </g>
  </svg>
);

