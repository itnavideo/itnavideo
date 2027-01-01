import React from 'react';

export interface SvgAssetProps {
  size?: number;
  color?: string;
  strokeWidth?: number;
  tiers?: number;
  className?: string;
}

export const PyramidHierarchy: React.FC<SvgAssetProps> = ({
  size = 240,
  color = '#EA580C',
  strokeWidth = 2.5,
  tiers = 3,
  className,
}) => {
  const count = Math.max(2, Math.min(5, Math.round(tiers)));
  const topY = 18;
  const bottomY = 182;
  const gap = 8;
  const totalHeight = bottomY - topY - gap * (count - 1);
  const tierH = totalHeight / count;
  const centerX = 160;
  const maxHalfW = 136;

  return (
    <svg
      width={size}
      height={Math.round(size * 0.625)}
      viewBox="0 0 320 200"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
    >
      {Array.from({ length: count }).map((_, i) => {
        const y1 = topY + i * (tierH + gap);
        const y2 = y1 + tierH;
        const topHalfW = i === 0 ? 0 : (y1 - topY) / (bottomY - topY) * maxHalfW;
        const botHalfW = ((y2 - topY) / (bottomY - topY)) * maxHalfW;
        const d =
          i === 0
            ? `M ${centerX} ${y1.toFixed(1)} L ${(centerX + botHalfW).toFixed(1)} ${y2.toFixed(1)} H ${(centerX - botHalfW).toFixed(1)} Z`
            : `M ${(centerX - topHalfW).toFixed(1)} ${y1.toFixed(1)} H ${(centerX + topHalfW).toFixed(1)} L ${(centerX + botHalfW).toFixed(1)} ${y2.toFixed(1)} H ${(centerX - botHalfW).toFixed(1)} Z`;
        const opacity = 0.28 - (i / count) * 0.18;
        return (
          <path
            key={i}
            d={d}
            pathLength={100}
            fill={color}
            fillOpacity={Number(opacity.toFixed(2))}
            stroke={color}
            strokeWidth={strokeWidth}
            strokeLinejoin="round"
          />
        );
      })}
    </svg>
  );
};

