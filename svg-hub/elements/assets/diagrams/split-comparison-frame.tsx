import React from 'react';

export interface SvgAssetProps {
  size?: number;
  color?: string;
  strokeWidth?: number;
  className?: string;
}

export const SplitComparisonFrame: React.FC<SvgAssetProps> = ({
  size = 260,
  color = '#EA580C',
  strokeWidth = 1.8,
  className,
}) => {
  const thin = Math.min(2, strokeWidth);
  return (
    <svg
      width={size}
      height={Math.round(size * 0.56)}
      viewBox="0 0 360 200"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
    >
      <rect
        x="12"
        y="16"
        width="148"
        height="168"
        rx="14"
        pathLength={100}
        fill={color}
        fillOpacity={0.07}
        stroke={color}
        strokeWidth={thin}
      />
      <rect
        x="200"
        y="16"
        width="148"
        height="168"
        rx="14"
        pathLength={100}
        fill={color}
        fillOpacity={0.14}
        stroke={color}
        strokeWidth={thin}
      />
      <path
        d="M 180 24 V 78 M 180 122 V 176"
        pathLength={100}
        stroke={color}
        strokeOpacity={0.45}
        strokeWidth={1.5}
        strokeDasharray="4 4"
        strokeLinecap="round"
      />
      <circle
        cx="180"
        cy="100"
        r="16"
        fill={color}
        fillOpacity={0.2}
        stroke={color}
        strokeWidth={thin}
      />
      <path
        d="M 172 100 H 188 M 183 95 L 188 100 L 183 105 M 177 95 L 172 100 L 177 105"
        stroke={color}
        strokeWidth={1.6}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
};

