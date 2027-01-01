import React from 'react';

export interface SvgAssetProps {
  size?: number;
  color?: string;
  strokeWidth?: number;
  className?: string;
}

export const StarRatingFive: React.FC<SvgAssetProps> = ({
  size = 160,
  color = '#EA580C',
  strokeWidth = 2,
  className,
}) => (
  <svg
    width={size}
    height={Math.round(size * (90 / 250))}
    viewBox="0 0 250 90"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
  >
    {[0, 1, 2, 3, 4].map((idx) => {
      const cx = 33 + idx * 46;
      return (
        <path
          key={idx}
          d={`M ${cx} 25 L ${cx + 5} 37 L ${cx + 18} 38 L ${cx + 8} 47 L ${cx + 11} 60 L ${cx} 53 L ${cx - 11} 60 L ${cx - 8} 47 L ${cx - 18} 38 L ${cx - 5} 37 Z`}
          pathLength={100}
          fill={color}
          fillOpacity={idx < 4 ? 0.28 : 0.12}
          stroke={color}
          strokeWidth={strokeWidth * 0.9}
          strokeLinejoin="round"
        />
      );
    })}
  </svg>
);

