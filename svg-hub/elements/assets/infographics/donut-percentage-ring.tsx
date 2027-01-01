import React from 'react';

export interface SvgAssetProps {
  size?: number;
  color?: string;
  strokeWidth?: number;
  percentage?: number;
  className?: string;
}

export const DonutPercentageRing: React.FC<SvgAssetProps> = ({
  size = 180,
  color = '#EA580C',
  strokeWidth = 2.5,
  percentage = 75,
  className,
}) => {
  const pct = Math.max(0, Math.min(100, percentage));
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 180 180"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
    >
      <circle
        cx="90"
        cy="90"
        r="64"
        stroke={color}
        strokeOpacity={0.16}
        strokeWidth={strokeWidth * 4.5}
      />
      <circle
        cx="90"
        cy="90"
        r="64"
        pathLength={100}
        stroke={color}
        strokeWidth={strokeWidth * 4.5}
        strokeLinecap="round"
        strokeDasharray={`${pct} 100`}
        transform="rotate(-90 90 90)"
      />
      <circle
        cx="90"
        cy="90"
        r="44"
        stroke={color}
        strokeOpacity={0.25}
        strokeWidth={1.5}
        strokeDasharray="4 4"
      />
    </svg>
  );
};

