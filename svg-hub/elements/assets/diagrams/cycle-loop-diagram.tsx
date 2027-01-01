import React from 'react';

export interface SvgAssetProps {
  size?: number;
  color?: string;
  strokeWidth?: number;
  className?: string;
}

export const CycleLoopDiagram: React.FC<SvgAssetProps> = ({
  size = 220,
  color = '#EA580C',
  strokeWidth = 2.5,
  className,
}) => (
  <svg
    width={size}
    height={Math.round(size * 0.85)}
    viewBox="0 0 260 220"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
  >
    <rect x="90" y="18" width="80" height="38" rx="10" fill={color} fillOpacity={0.14} stroke={color} strokeWidth={strokeWidth} />
    <rect x="158" y="148" width="84" height="38" rx="10" fill={color} fillOpacity={0.18} stroke={color} strokeWidth={strokeWidth} />
    <rect x="18" y="148" width="84" height="38" rx="10" fill={color} fillOpacity={0.1} stroke={color} strokeWidth={strokeWidth} />
    <path
      d="M 178 44 C 206 64, 218 98, 208 136"
      pathLength={100}
      stroke={color}
      strokeWidth={strokeWidth}
      strokeLinecap="round"
    />
    <path
      d="M 200 128 L 208 138 L 217 130"
      pathLength={100}
      stroke={color}
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <path
      d="M 150 172 C 136 178, 124 178, 110 172"
      pathLength={100}
      stroke={color}
      strokeWidth={strokeWidth}
      strokeLinecap="round"
    />
    <path
      d="M 118 164 L 108 172 L 118 180"
      pathLength={100}
      stroke={color}
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <path
      d="M 52 138 C 42 98, 54 64, 82 44"
      pathLength={100}
      stroke={color}
      strokeWidth={strokeWidth}
      strokeLinecap="round"
    />
    <path
      d="M 73 41 L 84 43 L 80 54"
      pathLength={100}
      stroke={color}
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

