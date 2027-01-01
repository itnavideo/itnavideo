import React from 'react';

export interface SvgAssetProps {
  size?: number;
  color?: string;
  strokeWidth?: number;
  className?: string;
}

export const DecisionForkDiagram: React.FC<SvgAssetProps> = ({
  size = 240,
  color = '#EA580C',
  strokeWidth = 2,
  className,
}) => (
  <svg
    width={size}
    height={Math.round(size * 0.625)}
    viewBox="0 0 320 200"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
  >
    <path d="M 20 100 H 64" pathLength={100} stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" />
    <path
      d="M 100 66 L 136 100 L 100 134 L 64 100 Z"
      pathLength={100}
      fill={color}
      fillOpacity={0.14}
      stroke={color}
      strokeWidth={strokeWidth}
      strokeLinejoin="round"
    />
    <circle cx="100" cy="100" r="4.5" fill={color} />
    <path
      d="M 100 66 V 44 C 100 38, 104 34, 110 34 H 192"
      pathLength={100}
      stroke={color}
      strokeWidth={strokeWidth}
      strokeLinecap="round"
    />
    <path
      d="M 185 28 L 194 34 L 185 40"
      pathLength={100}
      stroke={color}
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <rect x="200" y="14" width="104" height="44" rx="10" fill={color} fillOpacity={0.18} stroke={color} strokeWidth={strokeWidth} />
    <path
      d="M 100 134 V 156 C 100 162, 104 166, 110 166 H 192"
      pathLength={100}
      stroke={color}
      strokeOpacity={0.55}
      strokeWidth={strokeWidth}
      strokeDasharray="5 4"
      strokeLinecap="round"
    />
    <path
      d="M 185 160 L 194 166 L 185 172"
      pathLength={100}
      stroke={color}
      strokeOpacity={0.55}
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <rect x="200" y="142" width="104" height="44" rx="10" fill={color} fillOpacity={0.06} stroke={color} strokeOpacity={0.65} strokeWidth={strokeWidth} />
  </svg>
);

