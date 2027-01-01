import React from 'react';

export interface SvgAssetProps {
  size?: number;
  color?: string;
  strokeWidth?: number;
  className?: string;
}

export const SegmentedProgressBar: React.FC<SvgAssetProps> = ({
  size = 160,
  color = '#EA580C',
  strokeWidth = 2,
  className,
}) => (
  <svg
    width={size}
    height={Math.round(size * (100 / 250))}
    viewBox="0 0 250 100"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
  >
    <rect
      x={16}
      y={28}
      width={218}
      height={44}
      rx={12}
      fill={color}
      fillOpacity={0.05}
      stroke={color}
      strokeOpacity={0.45}
      strokeWidth={strokeWidth}
    />
    <rect x={26} y={37} width={36} height={26} rx={6} fill={color} fillOpacity={0.34} stroke={color} strokeWidth={strokeWidth * 0.85} />
    <rect x={67} y={37} width={36} height={26} rx={6} fill={color} fillOpacity={0.28} stroke={color} strokeWidth={strokeWidth * 0.85} />
    <rect x={108} y={37} width={36} height={26} rx={6} fill={color} fillOpacity={0.22} stroke={color} strokeWidth={strokeWidth * 0.85} />
    <rect x={149} y={37} width={36} height={26} rx={6} fill={color} fillOpacity={0.16} stroke={color} strokeWidth={strokeWidth * 0.85} />
    <rect x={190} y={37} width={34} height={26} rx={6} fill={color} fillOpacity={0.04} stroke={color} strokeOpacity={0.4} strokeDasharray="3 3" strokeWidth={strokeWidth * 0.8} />
  </svg>
);

