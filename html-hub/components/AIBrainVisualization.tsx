import React from 'react';
import { interpolate, useCurrentFrame } from '@/services/engine/runtime';
import { MotionFrameContainer } from '../MotionFrameContainer';
import { resolveHtmlTheme, type HtmlComponentBaseProps } from '../types';

export interface AIBrainVisualizationProps extends HtmlComponentBaseProps {
  title?: string;
  capabilities?: Array<{ label: string; score: string }>;
}

export const AIBrainVisualization: React.FC<AIBrainVisualizationProps> = ({
  title = 'Autonomous AI Intelligence',
  capabilities = [
    { label: 'Semantic Planning', score: '99%' },
    { label: 'Visual Matching', score: '96%' },
    { label: 'Audio Mastering', score: '98%' },
    { label: 'Quality Auditing', score: '100%' },
  ],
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
  const pulse = 1 + Math.sin(frame / 8) * 0.04;

  return (
    <MotionFrameContainer preset={animationPreset} speed={animationSpeed} sceneFrame={sceneFrame} scale={scale} maxWidth={1120}>
      <div style={{ borderRadius: 24, padding: 36, backgroundColor: theme.surface, border: `1.5px solid ${theme.border}`, boxShadow: '0 24px 64px rgba(0,0,0,0.24)', display: 'grid', gridTemplateColumns: '1fr 1.15fr', gap: 36, alignItems: 'center' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', position: 'relative', height: 300 }}>
          <div style={{ width: 240, height: 240, borderRadius: '50%', background: `radial-gradient(circle, ${theme.accent}33 0%, transparent 70%)`, display: 'flex', alignItems: 'center', justifyContent: 'center', transform: `scale(${pulse})` }}>
            <svg viewBox="0 0 120 120" style={{ width: 170, height: 170 }}>
              <path d="M60 22 C36 22 22 38 24 58 C18 66 22 86 38 92 C44 100 56 100 60 94 C64 100 76 100 82 92 C98 86 102 66 96 58 C98 38 84 22 60 22 Z" fill="none" stroke={theme.accent} strokeWidth="4" />
              <line x1="60" y1="24" x2="60" y2="92" stroke="#38BDF8" strokeWidth="2.5" strokeDasharray="4 4" />
              {[[42, 46], [78, 46], [38, 70], [82, 70], [60, 58]].map(([cx, cy], i) => (
                <circle key={i} cx={cx} cy={cy} r="5" fill={i === 4 ? '#10B981' : '#38BDF8'} />
              ))}
            </svg>
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <span style={{ fontSize: 12, fontWeight: 900, letterSpacing: '0.12em', color: theme.accent }}>NEURAL ENGINE</span>
          <h3 style={{ margin: 0, fontSize: 32, fontWeight: 900, color: theme.textPrimary }}>{title}</h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {capabilities.map((cap, idx) => {
              const op = interpolate(frame, [6 + idx * 6, 14 + idx * 6], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
              return (
                <div key={cap.label} style={{ opacity: op, padding: '12px 16px', borderRadius: 12, backgroundColor: theme.surfaceAlt, border: `1px solid ${theme.border}`, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ fontSize: 16, fontWeight: 700, color: theme.textPrimary }}>{cap.label}</span>
                  <span style={{ fontSize: 15, fontWeight: 900, color: '#10B981' }}>{cap.score}</span>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </MotionFrameContainer>
  );
};

