import React from 'react';
import { interpolate, useCurrentFrame } from '@/services/engine/runtime';
import { MotionFrameContainer } from '../MotionFrameContainer';
import { resolveHtmlTheme, type HtmlComponentBaseProps } from '../types';

export interface CompassBearingWidgetProps extends HtmlComponentBaseProps {
  headingTitle?: string;
  bearingDeg?: number;
  coordinates?: string;
}

export const CompassBearingWidget: React.FC<CompassBearingWidgetProps> = ({
  headingTitle = 'North-East Expedition Bearing',
  bearingDeg = 48,
  coordinates = '27.9881° N, 86.9250° E',
  palette,
  sceneFrame,
  animationPreset = 'scale',
  animationSpeed = 1,
  accentColor,
  scale,
  transparentBg,
}) => {
  const ctxFrame = useCurrentFrame();
  const frame = sceneFrame ?? ctxFrame;
  const theme = resolveHtmlTheme(palette, accentColor, transparentBg);

  const needleDeg = bearingDeg + Math.sin(frame * 0.08) * 6;
  const pulse = interpolate(Math.sin(frame * 0.1), [-1, 1], [0.95, 1.05]);

  return (
    <MotionFrameContainer preset={animationPreset} speed={animationSpeed} sceneFrame={sceneFrame} scale={scale} maxWidth={920}>
      <div style={{ borderRadius: 24, backgroundColor: theme.surface, border: `1.5px solid ${theme.border}`, padding: 34, boxShadow: transparentBg ? 'none' : '0 24px 64px rgba(0,0,0,0.2)', display: 'grid', gridTemplateColumns: '0.85fr 1.15fr', gap: 28, alignItems: 'center' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <div style={{ width: 190, height: 190, borderRadius: '50%', border: `4px solid ${theme.accent}`, backgroundColor: theme.surfaceAlt, position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'center', transform: `scale(${pulse})` }}>
            <span style={{ position: 'absolute', top: 10, fontSize: 13, fontWeight: 900, color: theme.accent }}>N</span>
            <span style={{ position: 'absolute', bottom: 10, fontSize: 13, fontWeight: 900, color: theme.textSecondary }}>S</span>
            <span style={{ position: 'absolute', left: 12, fontSize: 13, fontWeight: 900, color: theme.textSecondary }}>W</span>
            <span style={{ position: 'absolute', right: 12, fontSize: 13, fontWeight: 900, color: theme.textSecondary }}>E</span>
            <div style={{ width: 8, height: 110, borderRadius: 999, background: `linear-gradient(180deg, ${theme.accent} 50%, #64748B 50%)`, transform: `rotate(${needleDeg}deg)` }} />
          </div>
        </div>
        <div>
          <div style={{ fontSize: 12, fontWeight: 900, color: theme.accent, letterSpacing: '0.1em', marginBottom: 8 }}>COMPASS HEADING</div>
          <div style={{ fontSize: 30, fontWeight: 900, color: theme.textPrimary, marginBottom: 12 }}>{headingTitle}</div>
          <div style={{ fontSize: 44, fontWeight: 900, color: theme.accent, fontFamily: 'monospace', marginBottom: 8 }}>{Math.round(needleDeg)}° NE</div>
          <div style={{ fontSize: 14, color: theme.textSecondary, fontFamily: 'monospace' }}>{coordinates}</div>
        </div>
      </div>
    </MotionFrameContainer>
  );
};

