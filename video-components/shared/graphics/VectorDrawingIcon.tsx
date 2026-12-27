import React from 'react';
import { interpolate, useCurrentFrame } from '@/services/engine/runtime';
import { resolveTheme, ThemeMode } from './themeTokens';
import { resolveCuratedConnectorSvg } from './curatedConnectorSvgs';
import { resolveVectorIcon } from '../icons/VectorIconRegistry';

export interface VectorDrawingIconProps {
  /** Explicit drawing ID (curated connector SVG ID or Lucide icon ID) */
  drawingId?: string;
  /** Semantic keyword to auto-resolve icon/connector if ID is not provided */
  keyword?: string;
  /** Primary stroke color override */
  color?: string;
  /** Stroke width in pixels */
  strokeWidth?: number;
  /** Animate stroke / icon entrance */
  animated?: boolean;
  delayFrames?: number;
  drawDurationFrames?: number;
  theme?: ThemeMode;
  canvasBgColor?: string;
  size?: number | string;
  style?: React.CSSProperties;
  className?: string;
  frameOverride?: number;
}

/**
 * Unified visual icon & connector renderer for 16:9 and 9:16 videos:
 * - Uses 26 curated SVGs strictly for arrows, connectors, underlines, circles, brackets & growth curves.
 * - Uses crisp, scalable vector icons from VectorIconRegistry for all concepts & objects.
 */
export const VectorDrawingIcon: React.FC<VectorDrawingIconProps> = ({
  drawingId,
  keyword,
  color,
  strokeWidth,
  animated = false,
  delayFrames = 0,
  drawDurationFrames = 20,
  theme = 'auto',
  canvasBgColor,
  size = 64,
  style = {},
  className = '',
  frameOverride,
}) => {
  const frame = useCurrentFrame();
  const activeFrame = frameOverride !== undefined ? frameOverride : frame;
  const palette = resolveTheme(theme, canvasBgColor);

  const progress = animated
    ? interpolate(activeFrame, [delayFrames, delayFrames + drawDurationFrames], [0, 1], {
        extrapolateLeft: 'clamp',
        extrapolateRight: 'clamp',
      })
    : 1;

  const getColorForStroke = (colorKey?: string): string => {
    if (color) return color;
    switch (colorKey) {
      case 'accent':
        return palette.accent;
      case 'highlight':
        return '#F59E0B';
      case 'primary':
      default:
        return palette.textPrimary;
    }
  };

  // 1. Curated Connector / Arrow / Highlight SVGs (strictly 26 clean shapes)
  const curatedSvg = resolveCuratedConnectorSvg(drawingId, keyword);
  if (curatedSvg) {
    return (
      <svg
        viewBox={curatedSvg.viewBox}
        preserveAspectRatio="xMidYMid meet"
        className={className}
        style={{
          width: size,
          height: size,
          overflow: 'visible',
          display: 'inline-block',
          ...style,
        }}
      >
        {curatedSvg.paths.map((p, idx) => {
          const strokeColor = getColorForStroke(p.colorKey);
          const pathLen = 300;
          const dashOffset = animated ? pathLen * (1 - progress) : 0;
          return (
            <path
              key={idx}
              d={p.d}
              fill="none"
              stroke={strokeColor}
              strokeWidth={strokeWidth ?? p.strokeWidth ?? 4}
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeDasharray={animated ? pathLen : undefined}
              strokeDashoffset={animated ? dashOffset : undefined}
              opacity={animated ? Math.min(1, progress * 1.4) : 1}
            />
          );
        })}
      </svg>
    );
  }

  // 2. Crisp Vector Icon for all concepts & objects
  const { Icon, name } = resolveVectorIcon(drawingId, keyword);
  const numericSize = typeof size === 'number' ? size : 120;
  const iconSize = Math.max(24, Math.round(numericSize * 0.72));
  const resolvedColor = color || palette.accent || palette.textPrimary;
  const resolvedStroke = strokeWidth ?? (numericSize >= 140 ? 1.85 : 2.15);
  const scale = animated ? 0.84 + 0.16 * progress : 1;

  return (
    <div
      className={className}
      aria-label={name}
      style={{
        width: size,
        height: size,
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        borderRadius: numericSize >= 96 ? Math.round(numericSize * 0.22) : 16,
        background: numericSize >= 96 ? `${resolvedColor}14` : 'transparent',
        border: numericSize >= 96 ? `2px solid ${resolvedColor}30` : 'none',
        boxShadow: numericSize >= 96 ? `0 14px 36px ${resolvedColor}18` : 'none',
        transform: `scale(${scale})`,
        opacity: animated ? Math.min(1, progress * 1.3) : 1,
        ...style,
      }}
    >
      <Icon
        size={iconSize}
        color={resolvedColor}
        strokeWidth={resolvedStroke}
      />
    </div>
  );
};

export default VectorDrawingIcon;
