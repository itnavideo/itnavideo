import React from 'react';

export interface SvgAssetProps {
  size?: number;
  color?: string;
  strokeWidth?: number;
  className?: string;
}

export const StickyNoteCallout: React.FC<SvgAssetProps> = ({
  size = 140,
  color = '#EA580C',
  strokeWidth = 2,
  className,
}) => (
  <svg
    width={size}
    height={Math.round(size * (165 / 210))}
    viewBox="0 0 210 165"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
  >
    <g transform="rotate(-1.5 105 90)">
      <path
        d="M 27 34 L 183 34 L 183 122 L 159 146 L 27 146 Z"
        pathLength={100}
        fill={color}
        fillOpacity={0.09}
        stroke={color}
        strokeWidth={strokeWidth}
        strokeLinejoin="round"
      />
      <path
        d="M 159 146 L 159 122 L 183 122"
        pathLength={100}
        fill={color}
        fillOpacity={0.2}
        stroke={color}
        strokeWidth={strokeWidth}
        strokeLinejoin="round"
        strokeLinecap="round"
      />
      <rect
        x={82}
        y={22}
        width={46}
        height={15}
        rx={3}
        fill={color}
        fillOpacity={0.22}
        stroke={color}
        strokeWidth={strokeWidth * 0.9}
      />
    </g>
  </svg>
);

