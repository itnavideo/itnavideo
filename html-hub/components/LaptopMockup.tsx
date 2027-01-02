import React from 'react';
import { interpolate, useCurrentFrame } from '@/services/engine/runtime';
import { MotionFrameContainer } from '../MotionFrameContainer';
import { resolveHtmlTheme, type HtmlComponentBaseProps } from '../types';

export interface LaptopMockupProps extends HtmlComponentBaseProps {
  title?: string;
  subtitle?: string;
  stats?: Array<{ label: string; value: string }>;
}

export const LaptopMockup: React.FC<LaptopMockupProps> = ({
  title = '16:9 Studio Workspace',
  subtitle = 'Full-screen timeline editor, live preview & cloud export',
  stats = [
    { label: 'Resolution', value: '1080p HD' },
    { label: 'Frame Rate', value: '30 FPS' },
    { label: 'Audio', value: 'Auto-Duck' },
  ],
  palette,
  sceneFrame,
  animationPreset = 'rotate',
  animationSpeed = 1,
  accentColor,
  scale,
}) => {
  const ctxFrame = useCurrentFrame();
  const frame = sceneFrame ?? ctxFrame;
  const theme = resolveHtmlTheme(palette, accentColor);
  const prog = interpolate(frame, [6, 60], [18, 88], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });

  return (
    <MotionFrameContainer preset={animationPreset} speed={animationSpeed} sceneFrame={sceneFrame} scale={scale} maxWidth={1080}>
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
        {/* Screen Lid */}
        <div style={{ width: '100%', maxWidth: 820, height: 430, borderRadius: '22px 22px 6px 6px', padding: 14, backgroundColor: '#0F172A', border: '3px solid #334155', boxShadow: '0 24px 60px rgba(0,0,0,0.35)', display: 'flex', flexDirection: 'column' }}>
          <div style={{ flex: 1, borderRadius: 12, backgroundColor: theme.surface, padding: 28, display: 'flex', flexDirection: 'column', justifyContent: 'space-between', border: `1px solid ${theme.border}` }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <span style={{ fontSize: 11, fontWeight: 900, color: theme.accent, letterSpacing: '0.1em' }}>DESKTOP STUDIO</span>
                <h3 style={{ margin: '4px 0 0', fontSize: 28, fontWeight: 900, color: theme.textPrimary }}>{title}</h3>
              </div>
              <span style={{ padding: '7px 16px', borderRadius: 10, backgroundColor: theme.accent, color: '#FFFFFF', fontSize: 13, fontWeight: 900 }}>
                Export Video
              </span>
            </div>

            <p style={{ margin: 0, fontSize: 16, color: theme.textSecondary, fontWeight: 500 }}>{subtitle}</p>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: 14 }}>
              {stats.map((s) => (
                <div key={s.label} style={{ padding: 14, borderRadius: 12, backgroundColor: theme.surfaceAlt, border: `1px solid ${theme.border}` }}>
                  <div style={{ fontSize: 11, fontWeight: 700, color: theme.textSecondary }}>{s.label}</div>
                  <div style={{ fontSize: 20, fontWeight: 900, color: theme.textPrimary, marginTop: 2 }}>{s.value}</div>
                </div>
              ))}
            </div>

            <div style={{ height: 10, borderRadius: 99, backgroundColor: theme.surfaceAlt, overflow: 'hidden' }}>
              <div style={{ height: '100%', width: `${prog}%`, backgroundColor: theme.accent }} />
            </div>
          </div>
        </div>
        {/* Laptop Base */}
        <div style={{ width: '100%', maxWidth: 920, height: 18, borderRadius: '0 0 18px 18px', background: 'linear-gradient(180deg, #475569, #1E293B)' }} />
      </div>
    </MotionFrameContainer>
  );
};

