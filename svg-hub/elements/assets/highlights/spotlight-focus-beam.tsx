import React from 'react';

export interface SvgAssetProps {
  size?: number;
  color?: string;
  strokeWidth?: number;
  className?: string;
}

export const SpotlightFocusBeam: React.FC<SvgAssetProps> = ({
  size = 140,
  color = '#EA580C',
  strokeWidth = 2,
  className,
}) => (
  <svg
    width={size}
    height={Math.round(size * (160 / 200))}
    viewBox="0 0 200 160"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
  >
    <rect x={82} y={14} width={36} height={14} rx={5} fill={color} fillOpacity={0.25} stroke={color} strokeWidth={strokeWidth} />
    <path
      d="M 86 28 L 34 128 L 166 128 L 114 28 Z"
      pathLength={100}
      fill={color}
      fillOpacity={0.1}
      stroke={color}
      strokeOpacity={0.45}
      strokeDasharray="5 4"
      strokeWidth={strokeWidth * 0.85}
      strokeLinejoin="round"
    />
    <ellipse
      cx={100}
      cy={128}
      rx={66}
      ry={14}
      fill={color}
      fillOpacity={0.22}
      stroke={color}
      strokeWidth={strokeWidth}
    />
  </svg>
);

