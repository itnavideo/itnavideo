import React from 'react';
import { interpolate, spring, useCurrentFrame, useVideoConfig } from '@/services/engine/runtime';
import { MotionFrameContainer } from '../MotionFrameContainer';
import { resolveHtmlTheme, type HtmlComponentBaseProps } from '../types';

export interface VennDiagramProps extends HtmlComponentBaseProps {
  title?: string;
  leftTitle?: string;
  leftItems?: string[];
  rightTitle?: string;
  rightItems?: string[];
  centerLabel?: string;
}

export const VennDiagram: React.FC<VennDiagramProps> = ({
  title = 'The Sweet Spot Intersection',
  leftTitle = 'AI Speed',
  leftItems = ['Instant Scripts', 'Auto Captions'],
  rightTitle = 'Human Taste',
  rightItems = ['Storytelling', 'Brand Voice'],
  centerLabel = 'Viral Videos',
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

  const slideL = interpolate(spring({ frame: Math.max(0, frame - 4), fps, config: { damping: 16 } }), [0, 1], [-50, 0]);
  const slideR = interpolate(spring({ frame: Math.max(0, frame - 4), fps, config: { damping: 16 } }), [0, 1], [50, 0]);
  const centerOp = interpolate(frame, [18, 28], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });

  return (
    <MotionFrameContainer preset={animationPreset} speed={animationSpeed} sceneFrame={sceneFrame} scale={scale} maxWidth={1120}>
      <div style={{ borderRadius: 24, padding: 36, backgroundColor: theme.surface, border: `1.5px solid ${theme.border}`, boxShadow: '0 24px 64px rgba(0,0,0,0.22)', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 24 }}>
        <h3 style={{ margin: 0, fontSize: 30, fontWeight: 900, color: theme.textPrimary }}>{title}</h3>
        <div style={{ position: 'relative', width: 760, height: 340, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <div style={{ position: 'absolute', left: 70, width: 340, height: 340, borderRadius: '50%', backgroundColor: 'rgba(14,165,233,0.18)', border: '3px solid #0EA5E9', transform: `translateX(${slideL}px)`, display: 'flex', flexDirection: 'column', justifyContent: 'center', paddingLeft: 42, boxSizing: 'border-box' }}>
            <span style={{ fontSize: 22, fontWeight: 900, color: '#0EA5E9' }}>{leftTitle}</span>
            {leftItems.map((it) => <span key={it} style={{ fontSize: 14, fontWeight: 700, color: theme.textPrimary, marginTop: 6 }}>• {it}</span>)}
          </div>
          <div style={{ position: 'absolute', right: 70, width: 340, height: 340, borderRadius: '50%', backgroundColor: 'rgba(234,88,12,0.18)', border: `3px solid ${theme.accent}`, transform: `translateX(${slideR}px)`, display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'flex-end', paddingRight: 42, boxSizing: 'border-box' }}>
            <span style={{ fontSize: 22, fontWeight: 900, color: theme.accent }}>{rightTitle}</span>
            {rightItems.map((it) => <span key={it} style={{ fontSize: 14, fontWeight: 700, color: theme.textPrimary, marginTop: 6 }}>{it} •</span>)}
          </div>
          <div style={{ position: 'relative', zIndex: 5, opacity: centerOp, padding: '14px 22px', borderRadius: 16, backgroundColor: theme.surface, border: `2px solid ${theme.accent}`, boxShadow: '0 12px 28px rgba(0,0,0,0.2)', textAlign: 'center' }}>
            <span style={{ fontSize: 11, fontWeight: 800, textTransform: 'uppercase', color: theme.accent, display: 'block' }}>RESULT</span>
            <span style={{ fontSize: 20, fontWeight: 900, color: theme.textPrimary }}>{centerLabel}</span>
          </div>
        </div>
      </div>
    </MotionFrameContainer>
  );
};

