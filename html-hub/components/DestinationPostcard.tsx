import React from 'react';
import { interpolate, spring, useCurrentFrame, useVideoConfig } from '@/services/engine/runtime';
import { MotionFrameContainer } from '../MotionFrameContainer';
import { resolveHtmlTheme, type HtmlComponentBaseProps } from '../types';

export interface DestinationPostcardProps extends HtmlComponentBaseProps {
  place?: string;
  country?: string;
  coordinates?: string;
  bestSeason?: string;
  highlight?: string;
}

export const DestinationPostcard: React.FC<DestinationPostcardProps> = ({
  place = 'Santorini Caldera',
  country = 'Greece · Aegean Sea',
  coordinates = '36.3932° N, 25.4615° E',
  bestSeason = 'May – October',
  highlight = 'Iconic whitewashed cliffside villages & volcanic sunset views.',
  palette,
  sceneFrame,
  animationPreset = 'scale',
  animationSpeed = 1,
  accentColor,
  scale,
  transparentBg,
}) => {
  const ctxFrame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const frame = sceneFrame ?? ctxFrame;
  const theme = resolveHtmlTheme(palette, accentColor, transparentBg);

  const p = spring({ frame: Math.max(0, frame - 4), fps, config: { damping: 14, stiffness: 120 } });

  return (
    <MotionFrameContainer preset={animationPreset} speed={animationSpeed} sceneFrame={sceneFrame} scale={scale} maxWidth={980}>
      <div style={{ borderRadius: 24, backgroundColor: theme.surface, border: `1.5px solid ${theme.border}`, padding: 34, boxShadow: transparentBg ? 'none' : '0 24px 64px rgba(0,0,0,0.2)', display: 'grid', gridTemplateColumns: '0.9fr 1.1fr', gap: 28, alignItems: 'center' }}>
        <div style={{ height: 240, borderRadius: 20, background: `linear-gradient(155deg, #0284C7, ${theme.accent})`, padding: 24, color: '#FFFFFF', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', transform: `scale(${interpolate(p, [0, 1], [0.92, 1])})` }}>
          <div style={{ fontSize: 12, fontWeight: 900, letterSpacing: '0.1em' }}>TRAVEL SPOTLIGHT</div>
          <div>
            <div style={{ fontSize: 32, fontWeight: 900, lineHeight: 1.1 }}>{place}</div>
            <div style={{ fontSize: 14, opacity: 0.9, marginTop: 6 }}>{country}</div>
          </div>
        </div>
        <div>
          <div style={{ fontSize: 13, fontWeight: 800, color: theme.accent, fontFamily: 'monospace', marginBottom: 10 }}>{coordinates}</div>
          <div style={{ fontSize: 20, fontWeight: 700, color: theme.textPrimary, lineHeight: 1.45, marginBottom: 18 }}>{highlight}</div>
          <div style={{ display: 'inline-block', padding: '8px 16px', borderRadius: 12, backgroundColor: theme.surfaceAlt, border: `1px solid ${theme.border}`, fontSize: 14, fontWeight: 800, color: theme.textPrimary }}>
            Best Season: {bestSeason}
          </div>
        </div>
      </div>
    </MotionFrameContainer>
  );
};

