import React from 'react';

export interface SvgAssetProps {
  size?: number;
  color?: string;
  strokeWidth?: number;
  className?: string;
}

export const TwoColumnComparisonTable: React.FC<SvgAssetProps> = ({
  size = 160,
  color = '#EA580C',
  strokeWidth = 2,
  className,
}) => {
  const outerStroke = strokeWidth * 0.52;
  const innerStroke = strokeWidth * 0.4;

  return (
    <svg
      width={size}
      height={Math.round(size * (176 / 260))}
      viewBox="0 0 260 176"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
    >
      <path
        d="M 18 28 C 18 21.4, 23.4 16, 30 16 L 230 16 C 236.6 16, 242 21.4, 242 28 L 242 50 L 18 50 Z"
        fill={color}
        fillOpacity={0.14}
      />
      <rect x={18} y={86} width={224} height={36} fill={color} fillOpacity={0.04} />
      <rect
        x={18}
        y={16}
        width={224}
        height={142}
        rx={10}
        stroke={color}
        strokeWidth={outerStroke}
      />
      <path d="M 18 50 L 242 50" pathLength={100} stroke={color} strokeWidth={outerStroke} />
      <path d="M 18 86 L 242 86" pathLength={100} stroke={color} strokeOpacity={0.45} strokeWidth={innerStroke} />
      <path d="M 18 122 L 242 122" pathLength={100} stroke={color} strokeOpacity={0.45} strokeWidth={innerStroke} />
      <path d="M 130 16 L 130 158" pathLength={100} stroke={color} strokeOpacity={0.75} strokeWidth={outerStroke} />
    </svg>
  );
};

