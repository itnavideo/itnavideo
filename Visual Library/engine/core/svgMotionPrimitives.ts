import { clamp01, easeValue } from './motionTimeline';
import { VIDEO_DESIGN_FLOORS } from './themeBridge';

export interface SvgPoint {
  x: number;
  y: number;
}

export interface WhiteboardStrokeRevealProps {
  strokeDasharray: number;
  strokeDashoffset: number;
  opacity: number;
}

/**
 * Computes deterministic SVG stroke reveal props for whiteboard drawings and underlines.
 */
export function computeWhiteboardStrokeProps(
  pathLength: number,
  progress: number
): WhiteboardStrokeRevealProps {
  const safeLen = Math.max(1, pathLength);
  const p = easeValue(clamp01(progress), 'power2.out');
  return {
    strokeDasharray: safeLen,
    strokeDashoffset: safeLen * (1 - p),
    opacity: p > 0.01 ? 1 : 0,
  };
}

export interface SvgCalloutArrowGeometry {
  d: string;
  headPoints: string;
  estimatedLength: number;
}

/**
 * Generates a curved SVG callout arrow path + arrowhead polygon between two points.
 */
export function buildCalloutArrowPath(
  from: SvgPoint,
  to: SvgPoint,
  curvature = 0.25
): SvgCalloutArrowGeometry {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const dist = Math.hypot(dx, dy) || 1;
  const midX = (from.x + to.x) / 2;
  const midY = (from.y + to.y) / 2;
  const ctrlX = midX - dy * curvature;
  const ctrlY = midY + dx * curvature;

  const angle = Math.atan2(to.y - ctrlY, to.x - ctrlX);
  const headLen = Math.min(22, Math.max(12, dist * 0.12));
  const p1x = to.x - headLen * Math.cos(angle - Math.PI / 6);
  const p1y = to.y - headLen * Math.sin(angle - Math.PI / 6);
  const p2x = to.x - headLen * Math.cos(angle + Math.PI / 6);
  const p2y = to.y - headLen * Math.sin(angle + Math.PI / 6);

  return {
    d: `M ${from.x.toFixed(1)} ${from.y.toFixed(1)} Q ${ctrlX.toFixed(1)} ${ctrlY.toFixed(1)} ${to.x.toFixed(1)} ${to.y.toFixed(1)}`,
    headPoints: `${to.x.toFixed(1)},${to.y.toFixed(1)} ${p1x.toFixed(1)},${p1y.toFixed(1)} ${p2x.toFixed(1)},${p2y.toFixed(1)}`,
    estimatedLength: Math.round(dist * 1.15),
  };
}

export interface AnimatedBarDatum {
  label: string;
  value: number;
  x: number;
  y: number;
  width: number;
  height: number;
  displayValue: number;
}

/**
 * Deterministic animated bar-chart layout for SVG / Canvas data scenes.
 */
export function buildAnimatedBarChartData(
  items: Array<{ label: string; value: number }>,
  progress: number,
  bounds: { x: number; y: number; width: number; height: number }
): AnimatedBarDatum[] {
  if (!items.length) return [];
  const p = easeValue(clamp01(progress), 'power3.out');
  const maxVal = Math.max(1, ...items.map((i) => Math.abs(i.value)));
  const gap = Math.max(12, Math.round(bounds.width * 0.04));
  const barWidth = Math.max(18, (bounds.width - gap * (items.length - 1)) / items.length);

  return items.map((item, idx) => {
    const ratio = Math.max(0.04, Math.abs(item.value) / maxVal);
    const barHeight = Math.round(bounds.height * ratio * p);
    return {
      label: item.label,
      value: item.value,
      x: Math.round(bounds.x + idx * (barWidth + gap)),
      y: Math.round(bounds.y + bounds.height - barHeight),
      width: Math.round(barWidth),
      height: barHeight,
      displayValue: Math.round(item.value * p),
    };
  });
}

export interface KineticTextLayoutBox {
  maxWidth: number;
  centerX: number;
  centerY: number;
  headingFontSize: number;
  bodyFontSize: number;
}

/**
 * Computes safe 16:9 / 9:16 typography layout boxes respecting VIDEO_DESIGN_FLOORS.
 */
export function buildKineticTextLayout(
  aspectRatio: '16:9' | '9:16',
  position: 'top' | 'center' | 'bottom' = 'center'
): KineticTextLayoutBox {
  const isLandscape = aspectRatio === '16:9';
  const width = isLandscape ? 1920 : 1080;
  const height = isLandscape ? 1080 : 1920;

  const centerY =
    position === 'top'
      ? Math.round(height * (isLandscape ? 0.18 : 0.22))
      : position === 'bottom'
        ? Math.round(height * (isLandscape ? 0.82 : 0.76))
        : Math.round(height * 0.5);

  return {
    maxWidth: isLandscape ? 1480 : 900,
    centerX: Math.round(width / 2),
    centerY,
    headingFontSize: Math.max(VIDEO_DESIGN_FLOORS.minHeadingPx, isLandscape ? 64 : 58),
    bodyFontSize: Math.max(VIDEO_DESIGN_FLOORS.minBodyLabelPx, isLandscape ? 32 : 30),
  };
}

