import React from 'react';
import { interpolate, useCurrentFrame } from '@/services/engine/runtime';
import { MotionFrameContainer } from '../MotionFrameContainer';
import { resolveHtmlTheme, type HtmlComponentBaseProps } from '../types';

export interface CircuitBoardProps extends HtmlComponentBaseProps {
  chipLabel?: string;
  title?: string;
  specs?: string[];
}

export const CircuitBoard: React.FC<CircuitBoardProps> = ({
  chipLabel = 'AI CORE v4',
  title = 'Silicon Architecture & Data Bus',
  specs = ['16-Core Compute', 'NVMe Cache', 'Hardware Encode'],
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
  const pulse = interpolate(Math.sin(frame / 7), [-1, 1], [0.5, 1]);

  return (
    <MotionFrameContainer preset={animationPreset} speed={animationSpeed} sceneFrame={sceneFrame} scale={scale} maxWidth={1120}>
      <div style={{ borderRadius: 24, padding: 36, backgroundColor: '#050912', border: '1.5px solid rgba(16,185,129,0.3)', boxShadow: '0 24px 64px rgba(0,0,0,0.45)', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 22 }}>
        <h3 style={{ margin: 0, fontSize: 28, fontWeight: 900, color: '#F8FAFC' }}>{title}</h3>

        <div style={{ position: 'relative', width: '100%', maxWidth: 760, height: 280, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <svg viewBox="0 0 760 280" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%' }}>
            <g stroke="#10B981" strokeWidth="2.5" fill="none" opacity={pulse}>
              <path d="M 40 70 H 240 L 280 110 H 320" />
              <path d="M 40 140 H 320" />
              <path d="M 40 210 H 240 L 280 170 H 320" />
              <path d="M 440 110 H 480 L 520 70 H 720" />
              <path d="M 440 140 H 720" />
              <path d="M 440 170 H 480 L 520 210 H 720" />
            </g>
            {[70, 140, 210].map((y) => (
              <React.Fragment key={y}>
                <circle cx={40} cy={y} r={5} fill={theme.accent} />
                <circle cx={720} cy={y} r={5} fill="#38BDF8" />
              </React.Fragment>
            ))}
          </svg>

          <div style={{ position: 'relative', zIndex: 5, width: 170, height: 150, borderRadius: 20, backgroundColor: '#0F172A', border: `2.5px solid ${theme.accent}`, boxShadow: `0 0 36px ${theme.accent}44`, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 6 }}>
            <span style={{ fontSize: 11, fontFamily: 'monospace', fontWeight: 800, color: '#10B981' }}>ACTIVE</span>
            <span style={{ fontSize: 22, fontWeight: 900, color: '#FFFFFF' }}>{chipLabel}</span>
          </div>
        </div>

        <div style={{ display: 'flex', gap: 14 }}>
          {specs.map((s) => (
            <span key={s} style={{ padding: '7px 16px', borderRadius: 999, backgroundColor: 'rgba(16,185,129,0.14)', border: '1px solid rgba(16,185,129,0.3)', color: '#34D399', fontSize: 13, fontWeight: 800 }}>
              {s}
            </span>
          ))}
        </div>
      </div>
    </MotionFrameContainer>
  );
};

