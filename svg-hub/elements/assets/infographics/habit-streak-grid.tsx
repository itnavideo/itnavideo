import React from 'react';

export interface SvgAssetProps {
  size?: number;
  color?: string;
  strokeWidth?: number;
  className?: string;
}

export const HabitStreakGrid: React.FC<SvgAssetProps> = ({
  size = 150,
  color = '#EA580C',
  strokeWidth = 2,
  className,
}) => (
  <svg
    width={size}
    height={Math.round(size * (140 / 220))}
    viewBox="0 0 220 140"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
  >
    <rect x={22} y={18} width={176} height={104} rx={12} fill={color} fillOpacity={0.05} stroke={color} strokeOpacity={0.45} strokeWidth={strokeWidth} />
    <rect x={36} y={32} width={24} height={20} rx={5} fill={color} fillOpacity={0.32} stroke={color} strokeWidth={strokeWidth * 0.85} />
    <rect x={67} y={32} width={24} height={20} rx={5} fill={color} fillOpacity={0.32} stroke={color} strokeWidth={strokeWidth * 0.85} />
    <rect x={98} y={32} width={24} height={20} rx={5} fill={color} fillOpacity={0.22} stroke={color} strokeWidth={strokeWidth * 0.85} />
    <rect x={129} y={32} width={24} height={20} rx={5} fill={color} fillOpacity={0.32} stroke={color} strokeWidth={strokeWidth * 0.85} />
    <rect x={160} y={32} width={24} height={20} rx={5} fill={color} fillOpacity={0.32} stroke={color} strokeWidth={strokeWidth * 0.85} />
    <rect x={36} y={60} width={24} height={20} rx={5} fill={color} fillOpacity={0.32} stroke={color} strokeWidth={strokeWidth * 0.85} />
    <rect x={67} y={60} width={24} height={20} rx={5} fill={color} fillOpacity={0.08} stroke={color} strokeOpacity={0.4} strokeWidth={strokeWidth * 0.8} />
    <rect x={98} y={60} width={24} height={20} rx={5} fill={color} fillOpacity={0.32} stroke={color} strokeWidth={strokeWidth * 0.85} />
    <rect x={129} y={60} width={24} height={20} rx={5} fill={color} fillOpacity={0.32} stroke={color} strokeWidth={strokeWidth * 0.85} />
    <rect x={160} y={60} width={24} height={20} rx={5} fill={color} fillOpacity={0.32} stroke={color} strokeWidth={strokeWidth * 0.85} />
    <rect x={36} y={88} width={24} height={20} rx={5} fill={color} fillOpacity={0.32} stroke={color} strokeWidth={strokeWidth * 0.85} />
    <rect x={67} y={88} width={24} height={20} rx={5} fill={color} fillOpacity={0.32} stroke={color} strokeWidth={strokeWidth * 0.85} />
    <rect x={98} y={88} width={24} height={20} rx={5} fill={color} fillOpacity={0.32} stroke={color} strokeWidth={strokeWidth * 0.85} />
    <rect x={129} y={88} width={24} height={20} rx={5} fill={color} fillOpacity={0.32} stroke={color} strokeWidth={strokeWidth * 0.85} />
    <rect x={160} y={88} width={24} height={20} rx={5} fill={color} fillOpacity={0.08} stroke={color} strokeOpacity={0.4} strokeDasharray="3 3" strokeWidth={strokeWidth * 0.8} />
  </svg>
);

