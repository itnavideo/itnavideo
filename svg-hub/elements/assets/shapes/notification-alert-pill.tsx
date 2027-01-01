import React from 'react';

export interface SvgAssetProps {
  size?: number;
  color?: string;
  strokeWidth?: number;
  className?: string;
}

export const NotificationAlertPill: React.FC<SvgAssetProps> = ({
  size = 160,
  color = '#EA580C',
  strokeWidth = 2,
  className,
}) => (
  <svg
    width={size}
    height={Math.round(size * (110 / 260))}
    viewBox="0 0 260 110"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
  >
    <rect
      x={18}
      y={26}
      width={224}
      height={58}
      rx={16}
      fill={color}
      fillOpacity={0.09}
      stroke={color}
      strokeWidth={strokeWidth}
    />
    <circle cx={48} cy={55} r={16} fill={color} fillOpacity={0.18} stroke={color} strokeWidth={strokeWidth * 0.9} />
    <path
      d="M 42 58 L 54 58 C 53 55, 53 49, 48 49 C 43 49, 43 55, 42 58 Z"
      pathLength={100}
      fill={color}
      fillOpacity={0.3}
      stroke={color}
      strokeWidth={strokeWidth * 0.85}
      strokeLinejoin="round"
    />
    <circle cx={48} cy={62} r={1.8} fill={color} />
    <circle cx={224} cy={42} r={4} fill={color} />
  </svg>
);

