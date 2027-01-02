import React from 'react';
import { interpolate, spring, useCurrentFrame, useVideoConfig } from '@/services/engine/runtime';
import { MotionFrameContainer } from '../MotionFrameContainer';
import { resolveHtmlTheme, type HtmlComponentBaseProps } from '../types';

export interface GlassShatterProps extends HtmlComponentBaseProps {
  headline?: string;
  subline?: string;
  badge?: string;
}

export const GlassShatter: React.FC<GlassShatterProps> = ({
  headline = 'Break Through The Noise',
  subline = '6-shard prismatic glass assembly transition with specular edge highlights',
  badge = 'GLASS PRISM FX',
  palette,
  sceneFrame,
  animationPreset = 'scale',
  animationSpeed = 1,
  accentColor,
  scale,
}) => {
  const ctxFrame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const frame = sceneFrame ?? ctxFrame;
  const theme = resolveHtmlTheme(palette, accentColor);

  const shards = [
    { id: 0, dx: -38, dy: -28, rot: -10, clip: 'polygon(0 0, 52% 0, 38% 55%, 0 42%)' },
    { id: 1, dx: 36, dy: -24, rot: 9, clip: 'polygon(52% 0, 100% 0, 100% 48%, 38% 55%)' },
    { id: 2, dx: -44, dy: 20, rot: -7, clip: 'polygon(0 42%, 38% 55%, 28% 100%, 0 100%)' },
    { id: 3, dx: 42, dy: 26, rot: 8, clip: 'polygon(38% 55%, 100% 48%, 100% 100%, 28% 100%)' },
  ];

  const assemble = spring({ frame: Math.max(0, frame - 6), fps, config: { damping: 14, stiffness: 120 } });

  return (
    <MotionFrameContainer preset={animationPreset} speed={animationSpeed} sceneFrame={sceneFrame} scale={scale} maxWidth={1020}>
      <div
        style={{
          position: 'relative',
          borderRadius: 26,
          padding: 40,
          background: `linear-gradient(135deg, ${theme.isDark ? '#0F172A' : '#1E293B'}, #090D16)`,
          border: `1.5px solid ${theme.border}`,
          boxShadow: '0 26px 70px rgba(0,0,0,0.34)',
          overflow: 'hidden',
          minHeight: 340,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        {shards.map((s) => {
          const offsetX = interpolate(assemble, [0, 1], [s.dx, 0]);
          const offsetY = interpolate(assemble, [0, 1], [s.dy, 0]);
          const rot = interpolate(assemble, [0, 1], [s.rot, 0]);
          return (
            <div
              key={s.id}
              style={{
                position: 'absolute',
                inset: 14,
                clipPath: s.clip,
                background: `linear-gradient(135deg, rgba(255,255,255,0.14), ${theme.accent}22)`,
                border: '1px solid rgba(255,255,255,0.22)',
                transform: `translate(${offsetX}px, ${offsetY}px) rotate(${rot}deg)`,
              }}
            />
          );
        })}

        <div style={{ position: 'relative', zIndex: 3, textAlign: 'center', maxWidth: 680 }}>
          <div style={{ display: 'inline-block', padding: '6px 14px', borderRadius: 999, backgroundColor: `${theme.accent}28`, border: `1px solid ${theme.accent}`, color: '#FFFFFF', fontSize: 12, fontWeight: 900, letterSpacing: '0.08em', marginBottom: 16 }}>
            {badge}
          </div>
          <div style={{ fontSize: 44, fontWeight: 900, color: '#FFFFFF', lineHeight: 1.12, marginBottom: 12, textShadow: '0 8px 30px rgba(0,0,0,0.45)' }}>
            {headline}
          </div>
          <div style={{ fontSize: 17, color: '#CBD5E1', lineHeight: 1.5 }}>{subline}</div>
        </div>
      </div>
    </MotionFrameContainer>
  );
};

