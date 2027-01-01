import React from 'react';

export interface SvgAssetProps {
  size?: number;
  color?: string;
  strokeWidth?: number;
  className?: string;
}

export const SpeechBubbleCallout: React.FC<SvgAssetProps> = ({
  size = 160,
  color = '#EA580C',
  strokeWidth = 4,
  className,
}) => (
  <svg
    width={size}
    height={Math.round(size * 0.68)}
    viewBox="0 0 220 150"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
  >
    <path
      d="M 36 22 H 184 C 197 22, 206 31, 206 44 V 96 C 206 109, 197 118, 184 118 H 84 L 54 138 L 60 118 H 36 C 23 118, 14 109, 14 96 V 44 C 14 31, 23 22, 36 22 Z"
      pathLength={100}
      fill={color}
      fillOpacity={0.08}
      stroke={color}
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

