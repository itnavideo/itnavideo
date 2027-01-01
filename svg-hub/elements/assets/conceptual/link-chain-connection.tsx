import React from 'react';

export interface SvgAssetProps {
  size?: number;
  color?: string;
  strokeWidth?: number;
  className?: string;
}

export const LinkChainConnection: React.FC<SvgAssetProps> = ({
  size = 140,
  color = '#EA580C',
  strokeWidth = 2,
  className,
}) => (
  <svg
    width={size}
    height={Math.round(size * (130 / 210))}
    viewBox="0 0 210 130"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
  >
    <g transform="rotate(-25 105 65)">
      <rect
        x={38}
        y={44}
        width={76}
        height={42}
        rx={21}
        fill={color}
        fillOpacity={0.1}
        stroke={color}
        strokeWidth={strokeWidth * 1.15}
      />
      <rect
        x={96}
        y={44}
        width={76}
        height={42}
        rx={21}
        fill={color}
        fillOpacity={0.16}
        stroke={color}
        strokeWidth={strokeWidth * 1.15}
      />
    </g>
  </svg>
);

