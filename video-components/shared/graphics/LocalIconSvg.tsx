import React from 'react';
import { interpolate, spring, useCurrentFrame, useVideoConfig } from '@/services/engine/runtime';
import {
  getIconPixelSize,
  resolveIconSvg,
  type IconMotionType,
  type IconRole,
} from '@/lib/icons/iconRegistry';

export interface LocalIconSvgProps {
  iconId: string;
  role?: IconRole;
  shortSidePx?: number;
  sizePx?: number;
  color?: string;
  motion?: IconMotionType;
  startFrame?: number;
  style?: React.CSSProperties;
}

/**
 * Renders a verified local Iconify SVG (lucide / ph / noto) at role-scaled sizes
 * (Hero 36%, Main 22%, Supporting 10% of 1080px short side; min 7% floor),
 * driven strictly by useCurrentFrame() with zero CSS transitions or network fetches.
 */
export const LocalIconSvg: React.FC<LocalIconSvgProps> = ({
  iconId,
  role = 'main',
  shortSidePx = 1080,
  sizePx,
  color = '#EA580C',
  motion = 'pop',
  startFrame = 0,
  style,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const resolved = resolveIconSvg(iconId);
  if (!resolved) return null;

  const finalSize = sizePx
    ? Math.max(Math.round(shortSidePx * 0.07), sizePx)
    : getIconPixelSize(role, shortSidePx);

  const localFrame = Math.max(0, frame - startFrame);
  const entrySpring = spring({
    frame: localFrame,
    fps: fps || 30,
    config: { damping: 14, stiffness: 140, mass: 0.8 },
  });

  // Outline draw-on clip sweep vs pop scale vs slide vs gentle pulse
  let opacity = interpolate(localFrame, [0, 8], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  let transform = `scale(${interpolate(entrySpring, [0, 1], [0.72, 1])})`;
  let clipPath: string | undefined;

  if (motion === 'draw_on' && resolved.set === 'lucide') {
    const drawProg = interpolate(localFrame, [0, 18], [0, 1], {
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
    });
    const pct = Math.round(drawProg * 100);
    clipPath = pct < 100 ? `inset(0 ${100 - pct}% 0 0)` : undefined;
    transform = `scale(${0.92 + drawProg * 0.08})`;
    opacity = drawProg > 0.02 ? 1 : 0;
  } else if (motion === 'slide') {
    const tx = interpolate(entrySpring, [0, 1], [-28, 0]);
    transform = `translateX(${tx}px) scale(${0.92 + entrySpring * 0.08})`;
  } else if (motion === 'pulse') {
    const subtlePulse = 1 + Math.sin(localFrame * 0.14) * 0.035;
    transform = `scale(${interpolate(entrySpring, [0, 1], [0.8, 1]) * subtlePulse})`;
  }

  return (
    <div
      style={{
        width: finalSize,
        height: finalSize,
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        color: resolved.isMulticolor ? undefined : color,
        opacity,
        transform,
        clipPath,
        transformOrigin: 'center center',
        flexShrink: 0,
        ...style,
      }}
    >
      <svg
        viewBox={resolved.viewBox}
        width="100%"
        height="100%"
        fill={resolved.set === 'lucide' ? 'none' : 'currentColor'}
        stroke={resolved.set === 'lucide' ? 'currentColor' : 'none'}
        strokeWidth={resolved.set === 'lucide' ? 1.85 : undefined}
        strokeLinecap="round"
        strokeLinejoin="round"
        dangerouslySetInnerHTML={{ __html: resolved.body }}
      />
    </div>
  );
};

export default LocalIconSvg;

