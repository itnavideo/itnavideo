import React from 'react';
import { interpolate, useCurrentFrame } from '@/services/engine/runtime';
import { MotionFrameContainer } from '../MotionFrameContainer';
import { resolveHtmlTheme, type HtmlComponentBaseProps } from '../types';

export interface LineGraphProps extends HtmlComponentBaseProps {
  title?: string;
  metricBadge?: string;
  points?: number[];
  labels?: string[];
}

const DEFAULT_POINTS = [18, 28, 24, 46, 62, 58, 84, 96];
const DEFAULT_LABELS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug'];

export const LineGraph: React.FC<LineGraphProps> = ({
  title = 'Subscriber Growth Trajectory',
  metricBadge = '+433% Growth',
  points = DEFAULT_POINTS,
  labels = DEFAULT_LABELS,
  palette,
  sceneFrame,
  animationPreset = 'scale',
  animationSpeed = 1,
  accentColor,
  scale,
}) => {
  const ctxFrame = useCurrentFrame();
  const frame = sceneFrame ?? ctxFrame;
  const theme = resolveHtmlTheme(palette, accentColor);

  const w = 960;
  const h = 300;
  const maxVal = Math.max(1, ...points);
  const coords = points.map((v, i) => ({
    x: 40 + (i / Math.max(1, points.length - 1)) * (w - 80),
    y: h - 30 - (v / maxVal) * (h - 60),
  }));
  const pathD = coords.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' ');
  const areaD = `${pathD} L ${coords[coords.length - 1].x} ${h - 20} L ${coords[0].x} ${h - 20} Z`;

  const drawPct = interpolate(frame, [6, 48], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  const dashTotal = 1400;
  const dashOffset = dashTotal * (1 - drawPct);

  return (
    <MotionFrameContainer preset={animationPreset} speed={animationSpeed} sceneFrame={sceneFrame} scale={scale} maxWidth={1160}>
      <div
        style={{
          borderRadius: 24,
          padding: 36,
          backgroundColor: theme.surface,
          border: `1.5px solid ${theme.border}`,
          boxShadow: '0 24px 64px rgba(0,0,0,0.22)',
          display: 'flex',
          flexDirection: 'column',
          gap: 18,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <h3 style={{ margin: 0, fontSize: 30, fontWeight: 800, color: theme.textPrimary, letterSpacing: '-0.02em' }}>
            {title}
          </h3>
          <span style={{ padding: '7px 16px', borderRadius: 999, backgroundColor: 'rgba(16,185,129,0.16)', color: '#10B981', fontSize: 14, fontWeight: 900 }}>
            {metricBadge}
          </span>
        </div>

        <svg viewBox={`0 0 ${w} ${h}`} style={{ width: '100%', height: 300 }}>
          <defs>
            <linearGradient id="lgFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={theme.accent} stopOpacity="0.32" />
              <stop offset="100%" stopColor={theme.accent} stopOpacity="0.0" />
            </linearGradient>
          </defs>
          {[0.25, 0.5, 0.75].map((g) => (
            <line key={g} x1={40} y1={h * g} x2={w - 40} y2={h * g} stroke={theme.border} strokeWidth="1" />
          ))}
          <path d={areaD} fill="url(#lgFill)" opacity={drawPct} />
          <path
            d={pathD}
            fill="none"
            stroke={theme.accent}
            strokeWidth="5"
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeDasharray={dashTotal}
            strokeDashoffset={dashOffset}
          />
          {coords.map((p, idx) => {
            const visible = drawPct >= idx / Math.max(1, coords.length - 1);
            return visible ? (
              <circle key={idx} cx={p.x} cy={p.y} r="7" fill="#FFFFFF" stroke={theme.accent} strokeWidth="4" />
            ) : null;
          })}
        </svg>

        <div style={{ display: 'flex', justifyContent: 'space-between', padding: '0 24px' }}>
          {labels.map((l) => (
            <span key={l} style={{ fontSize: 13, fontWeight: 700, color: theme.textSecondary }}>
              {l}
            </span>
          ))}
        </div>
      </div>
    </MotionFrameContainer>
  );
};

