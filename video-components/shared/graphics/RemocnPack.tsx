/**
 * Remocn-Inspired Core Component Pack (Remotion 4.0.467 Compatible)
 *
 * Provides deterministic, zero-dependency versions of the most-used Remocn UI,
 * Chart, Cursor, and Kinetic Text blocks wired to Itnavideo's 60-30-10 palette:
 *   - TerminalSimulator
 *   - BrowserWindowFrame
 *   - AnimatedLineChart
 *   - ProgressRingKPI
 *   - MockCursorClick
 *   - SoftBlurReveal
 */

import React from 'react';
import { Easing, interpolate, spring, useCurrentFrame, useVideoConfig } from '@/services/engine/runtime';

/* ── 1. SoftBlurReveal ── */
export const SoftBlurReveal: React.FC<{
  text: string;
  fontSize?: number;
  fontFamily?: string;
  color?: string;
  sceneFrame?: number;
}> = ({ text, fontSize = 68, fontFamily = 'Inter, sans-serif', color = '#0F172A', sceneFrame }) => {
  const globalFrame = useCurrentFrame();
  const frame = sceneFrame !== undefined ? sceneFrame : globalFrame;
  const words = String(text || '').split(/\s+/).filter(Boolean);

  return (
    <div
      style={{
        display: 'flex',
        flexWrap: 'wrap',
        justifyContent: 'center',
        gap: '0.28em',
        fontFamily,
        fontSize,
        fontWeight: 800,
        lineHeight: 1.12,
        color,
        textAlign: 'center',
        maxWidth: '84%',
      }}
    >
      {words.map((word, idx) => {
        const start = idx * 3;
        const t = interpolate(frame, [start, start + 14], [0, 1], {
          easing: Easing.out(Easing.cubic),
          extrapolateLeft: 'clamp',
          extrapolateRight: 'clamp',
        });
        const blur = (1 - t) * 12;
        const y = (1 - t) * 18;
        return (
          <span
            key={`${idx}-${word}`}
            style={{
              opacity: t,
              filter: blur > 0.2 ? `blur(${blur.toFixed(1)}px)` : 'none',
              transform: `translateY(${y.toFixed(1)}px)`,
              display: 'inline-block',
            }}
          >
            {word}
          </span>
        );
      })}
    </div>
  );
};

/* ── 2. TerminalSimulator ── */
export const TerminalSimulator: React.FC<{
  title?: string;
  commands?: string[];
  accentColor?: string;
  sceneFrame?: number;
}> = ({
  title = 'terminal — bash',
  commands = ['npx itnavideo render --preset editorial-180', '✓ Audio & SFX synced (0 errors)', '✓ 1080p MP4 exported cleanly'],
  accentColor = '#10B981',
  sceneFrame,
}) => {
  const globalFrame = useCurrentFrame();
  const frame = sceneFrame !== undefined ? sceneFrame : globalFrame;
  const lines = commands.length > 0 ? commands : ['echo "Ready"'];

  return (
    <div
      style={{
        width: 920,
        borderRadius: 20,
        backgroundColor: '#0F172A',
        border: '1px solid rgba(148,163,184,0.22)',
        boxShadow: '0 24px 60px rgba(0,0,0,0.45)',
        overflow: 'hidden',
        fontFamily: '"JetBrains Mono", monospace',
      }}
    >
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 8,
          padding: '14px 18px',
          backgroundColor: '#1E293B',
          borderBottom: '1px solid rgba(148,163,184,0.16)',
        }}
      >
        <span style={{ width: 12, height: 12, borderRadius: '50%', backgroundColor: '#EF4444' }} />
        <span style={{ width: 12, height: 12, borderRadius: '50%', backgroundColor: '#F59E0B' }} />
        <span style={{ width: 12, height: 12, borderRadius: '50%', backgroundColor: '#10B981' }} />
        <span style={{ marginLeft: 10, fontSize: 14, color: '#94A3B8', fontWeight: 600 }}>{title}</span>
      </div>
      <div style={{ padding: '26px 28px', display: 'flex', flexDirection: 'column', gap: 14 }}>
        {lines.map((line, idx) => {
          const start = idx * 18;
          const chars = Math.floor(
            interpolate(frame, [start, start + 22], [0, line.length], {
              extrapolateLeft: 'clamp',
              extrapolateRight: 'clamp',
            })
          );
          const visible = frame >= start;
          return (
            <div
              key={`${idx}-${line}`}
              style={{
                fontSize: 22,
                color: line.startsWith('✓') ? accentColor : '#F8FAFC',
                opacity: visible ? 1 : 0,
                minHeight: 30,
              }}
            >
              <span style={{ color: '#64748B', marginRight: 10 }}>$</span>
              {line.slice(0, chars)}
            </div>
          );
        })}
      </div>
    </div>
  );
};

/* ── 3. BrowserWindowFrame ── */
export const BrowserWindowFrame: React.FC<{
  url?: string;
  headline?: string;
  subtext?: string;
  accentColor?: string;
  isDark?: boolean;
  sceneFrame?: number;
}> = ({
  url = 'app.itnavideo.com',
  headline = 'Automated Studio Workflow',
  subtext = 'Consistent pacing, clean typography, and synced audio.',
  accentColor = '#EA580C',
  isDark = false,
  sceneFrame,
}) => {
  const globalFrame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const frame = sceneFrame !== undefined ? sceneFrame : globalFrame;
  const pop = spring({ frame, fps, config: { damping: 16, stiffness: 140 } });

  return (
    <div
      style={{
        width: 960,
        borderRadius: 22,
        backgroundColor: isDark ? '#111827' : '#FFFFFF',
        border: `1px solid ${isDark ? 'rgba(248,250,252,0.16)' : 'rgba(15,23,42,0.12)'}`,
        boxShadow: '0 24px 60px rgba(15,23,42,0.22)',
        overflow: 'hidden',
        transform: `scale(${interpolate(pop, [0, 1], [0.94, 1])})`,
        opacity: pop,
      }}
    >
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 12,
          padding: '12px 18px',
          backgroundColor: isDark ? '#1E293B' : '#F1F5F9',
          borderBottom: `1px solid ${isDark ? 'rgba(248,250,252,0.1)' : 'rgba(15,23,42,0.08)'}`,
        }}
      >
        <div style={{ display: 'flex', gap: 6 }}>
          <span style={{ width: 10, height: 10, borderRadius: '50%', backgroundColor: '#EF4444' }} />
          <span style={{ width: 10, height: 10, borderRadius: '50%', backgroundColor: '#F59E0B' }} />
          <span style={{ width: 10, height: 10, borderRadius: '50%', backgroundColor: '#10B981' }} />
        </div>
        <div
          style={{
            flex: 1,
            backgroundColor: isDark ? '#0F172A' : '#FFFFFF',
            borderRadius: 8,
            padding: '6px 14px',
            fontSize: 14,
            fontFamily: 'Inter, sans-serif',
            color: isDark ? '#94A3B8' : '#475569',
          }}
        >
          {url}
        </div>
      </div>
      <div style={{ padding: '44px 48px', textAlign: 'left' }}>
        <div
          style={{
            display: 'inline-block',
            padding: '5px 12px',
            borderRadius: 999,
            backgroundColor: accentColor,
            color: '#FFFFFF',
            fontSize: 13,
            fontWeight: 700,
            marginBottom: 16,
          }}
        >
          LIVE PREVIEW
        </div>
        <div
          style={{
            fontSize: 44,
            fontWeight: 800,
            color: isDark ? '#F8FAFC' : '#0F172A',
            lineHeight: 1.15,
            marginBottom: 14,
          }}
        >
          {headline}
        </div>
        <div
          style={{
            fontSize: 22,
            color: isDark ? '#CBD5E1' : '#475569',
            lineHeight: 1.4,
          }}
        >
          {subtext}
        </div>
      </div>
    </div>
  );
};

/* ── 4. AnimatedLineChart ── */
export const AnimatedLineChart: React.FC<{
  values?: number[];
  label?: string;
  accentColor?: string;
  isDark?: boolean;
  sceneFrame?: number;
}> = ({
  values = [18, 32, 28, 49, 64, 88],
  label = 'Growth Trajectory',
  accentColor = '#EA580C',
  isDark = false,
  sceneFrame,
}) => {
  const globalFrame = useCurrentFrame();
  const { durationInFrames } = useVideoConfig();
  const frame = sceneFrame !== undefined ? sceneFrame : globalFrame;

  const w = 780;
  const h = 320;
  const pad = 32;
  const pts = values.length >= 2 ? values : [20, 50, 80];
  const min = Math.min(...pts);
  const max = Math.max(...pts);
  const range = Math.max(1, max - min);

  const coords = pts.map((v, i) => ({
    x: pad + (i / (pts.length - 1)) * (w - pad * 2),
    y: h - pad - ((v - min) / range) * (h - pad * 2),
  }));
  const d = coords.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' ');
  const drawProgress = interpolate(frame, [0, Math.max(24, Math.round(durationInFrames * 0.6))], [0, 1], {
    easing: Easing.out(Easing.cubic),
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  return (
    <div
      style={{
        padding: '28px 36px',
        borderRadius: 24,
        backgroundColor: isDark ? '#0F172A' : '#FFFFFF',
        border: `1px solid ${isDark ? 'rgba(248,250,252,0.14)' : 'rgba(15,23,42,0.1)'}`,
        boxShadow: '0 18px 48px rgba(15,23,42,0.14)',
      }}
    >
      <div
        style={{
          fontSize: 22,
          fontWeight: 800,
          color: isDark ? '#F8FAFC' : '#0F172A',
          marginBottom: 14,
          fontFamily: 'Inter, sans-serif',
        }}
      >
        {label}
      </div>
      <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`}>
        <path
          d={d}
          fill="none"
          pathLength={1}
          stroke={accentColor}
          strokeWidth={6}
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeDasharray={1}
          strokeDashoffset={1 - drawProgress}
        />
        {coords.map((p, i) => (
          <circle
            key={i}
            cx={p.x}
            cy={p.y}
            r={7}
            fill={accentColor}
            opacity={drawProgress >= i / Math.max(1, coords.length - 1) ? 1 : 0}
          />
        ))}
      </svg>
    </div>
  );
};

/* ── 5. ProgressRingKPI ── */
export const ProgressRingKPI: React.FC<{
  percent?: number;
  label?: string;
  accentColor?: string;
  isDark?: boolean;
  sceneFrame?: number;
}> = ({
  percent = 84,
  label = 'Retention Score',
  accentColor = '#EA580C',
  isDark = false,
  sceneFrame,
}) => {
  const globalFrame = useCurrentFrame();
  const { durationInFrames } = useVideoConfig();
  const frame = sceneFrame !== undefined ? sceneFrame : globalFrame;

  const clamped = Math.max(0, Math.min(100, percent));
  const progress = interpolate(frame, [0, Math.max(20, Math.round(durationInFrames * 0.55))], [0, clamped / 100], {
    easing: Easing.out(Easing.exp),
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const r = 110;
  const circ = 2 * Math.PI * r;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 18 }}>
      <div style={{ position: 'relative', width: 260, height: 260 }}>
        <svg width={260} height={260} viewBox="0 0 260 260">
          <circle
            cx={130}
            cy={130}
            r={r}
            fill="none"
            stroke={isDark ? 'rgba(248,250,252,0.14)' : 'rgba(15,23,42,0.1)'}
            strokeWidth={20}
          />
          <circle
            cx={130}
            cy={130}
            r={r}
            fill="none"
            stroke={accentColor}
            strokeWidth={20}
            strokeLinecap="round"
            strokeDasharray={circ}
            strokeDashoffset={circ * (1 - progress)}
            transform="rotate(-90 130 130)"
          />
        </svg>
        <div
          style={{
            position: 'absolute',
            inset: 0,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: 56,
            fontWeight: 900,
            fontVariantNumeric: 'tabular-nums',
            color: isDark ? '#F8FAFC' : '#0F172A',
          }}
        >
          {Math.round(progress * 100)}%
        </div>
      </div>
      <div
        style={{
          fontSize: 28,
          fontWeight: 700,
          color: isDark ? '#CBD5E1' : '#334155',
        }}
      >
        {label}
      </div>
    </div>
  );
};

/* ── 6. MockCursorClick ── */
export const MockCursorClick: React.FC<{
  targetX?: number;
  targetY?: number;
  accentColor?: string;
  sceneFrame?: number;
}> = ({ targetX = 960, targetY = 540, accentColor = '#EA580C', sceneFrame }) => {
  const globalFrame = useCurrentFrame();
  const frame = sceneFrame !== undefined ? sceneFrame : globalFrame;

  const moveT = interpolate(frame, [4, 24], [0, 1], {
    easing: Easing.out(Easing.cubic),
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const x = interpolate(moveT, [0, 1], [targetX - 180, targetX]);
  const y = interpolate(moveT, [0, 1], [targetY + 120, targetY]);
  const rippleT = interpolate(frame, [24, 42], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  return (
    <div style={{ position: 'absolute', inset: 0, pointerEvents: 'none', zIndex: 48 }}>
      {rippleT > 0 && rippleT < 1 && (
        <div
          style={{
            position: 'absolute',
            left: targetX,
            top: targetY,
            width: 56,
            height: 56,
            borderRadius: '50%',
            border: `3px solid ${accentColor}`,
            transform: `translate(-50%, -50%) scale(${0.4 + rippleT * 1.4})`,
            opacity: 1 - rippleT,
          }}
        />
      )}
      <svg
        width={34}
        height={34}
        viewBox="0 0 24 24"
        style={{
          position: 'absolute',
          left: x,
          top: y,
          filter: 'drop-shadow(0 4px 10px rgba(0,0,0,0.35))',
        }}
      >
        <path
          d="M4 2L20 11L13 13L10 20L4 2Z"
          fill="#FFFFFF"
          stroke="#0F172A"
          strokeWidth="1.8"
          strokeLinejoin="round"
        />
      </svg>
    </div>
  );
};

