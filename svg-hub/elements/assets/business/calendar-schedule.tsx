import React from 'react';

export interface SvgAssetProps {
  size?: number;
  color?: string;
  strokeWidth?: number;
  className?: string;
}

export const CalendarSchedule: React.FC<SvgAssetProps> = ({
  size = 130,
  color = '#EA580C',
  strokeWidth = 2,
  className,
}) => (
  <svg
    width={size}
    height={Math.round(size * (160 / 180))}
    viewBox="0 0 180 160"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
  >
    <rect
      x={26}
      y={28}
      width={128}
      height={110}
      rx={12}
      fill={color}
      fillOpacity={0.07}
      stroke={color}
      strokeWidth={strokeWidth}
    />
    <path
      d="M 26 56 L 154 56"
      pathLength={100}
      stroke={color}
      strokeWidth={strokeWidth}
    />
    <path
      d="M 26 40 C 26 33, 31 28, 38 28 L 142 28 C 149 28, 154 33, 154 40 L 154 56 L 26 56 Z"
      fill={color}
      fillOpacity={0.16}
    />
    <path
      d="M 60 18 L 60 36"
      pathLength={100}
      stroke={color}
      strokeWidth={strokeWidth * 1.25}
      strokeLinecap="round"
    />
    <path
      d="M 120 18 L 120 36"
      pathLength={100}
      stroke={color}
      strokeWidth={strokeWidth * 1.25}
      strokeLinecap="round"
    />
    <rect x={42} y={68} width={18} height={14} rx={4} fill={color} fillOpacity={0.18} />
    <rect x={68} y={68} width={18} height={14} rx={4} fill={color} fillOpacity={0.18} />
    <rect x={94} y={68} width={18} height={14} rx={4} fill={color} fillOpacity={0.18} />
    <rect x={120} y={68} width={18} height={14} rx={4} fill={color} fillOpacity={0.18} />
    <rect x={42} y={90} width={18} height={14} rx={4} fill={color} fillOpacity={0.18} />
    <rect x={68} y={90} width={18} height={14} rx={4} fill={color} fillOpacity={0.18} />
    <rect
      x={94}
      y={90}
      width={18}
      height={14}
      rx={4}
      fill={color}
      fillOpacity={0.35}
      stroke={color}
      strokeWidth={strokeWidth * 0.9}
    />
    <rect x={120} y={90} width={18} height={14} rx={4} fill={color} fillOpacity={0.18} />
    <rect x={42} y={112} width={18} height={14} rx={4} fill={color} fillOpacity={0.18} />
    <rect x={68} y={112} width={18} height={14} rx={4} fill={color} fillOpacity={0.18} />
    <rect x={94} y={112} width={18} height={14} rx={4} fill={color} fillOpacity={0.12} />
    <rect x={120} y={112} width={18} height={14} rx={4} fill={color} fillOpacity={0.12} />
  </svg>
);

