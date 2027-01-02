import React from 'react';
import { interpolate, spring, useCurrentFrame, useVideoConfig } from '@/services/engine/runtime';
import { MotionFrameContainer } from '../MotionFrameContainer';
import { resolveHtmlTheme, type HtmlComponentBaseProps } from '../types';

export interface SecurityVaultLockProps extends HtmlComponentBaseProps {
  title?: string;
  encryption?: string;
  status?: string;
}

export const SecurityVaultLock: React.FC<SecurityVaultLockProps> = ({
  title = 'Zero-Trust Cloud Vault',
  encryption = 'AES-256-GCM · RLS PROTECTED',
  status = 'VERIFIED & ENCRYPTED',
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

  const p = spring({ frame: Math.max(0, frame - 6), fps, config: { damping: 12, stiffness: 130 } });

  return (
    <MotionFrameContainer preset={animationPreset} speed={animationSpeed} sceneFrame={sceneFrame} scale={scale} maxWidth={920}>
      <div style={{ borderRadius: 24, backgroundColor: theme.surface, border: `1.5px solid ${theme.border}`, padding: 36, boxShadow: transparentBg ? 'none' : '0 24px 64px rgba(0,0,0,0.22)', textAlign: 'center' }}>
        <div style={{ width: 96, height: 96, margin: '0 auto 18px', borderRadius: 24, backgroundColor: '#10B98122', border: '2px solid #10B981', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 44, transform: `scale(${interpolate(p, [0, 1], [0.8, 1])})` }}>
          🔒
        </div>
        <div style={{ fontSize: 12, fontWeight: 900, color: '#10B981', letterSpacing: '0.12em', marginBottom: 8 }}>{status}</div>
        <div style={{ fontSize: 34, fontWeight: 900, color: theme.textPrimary, marginBottom: 10 }}>{title}</div>
        <div style={{ display: 'inline-block', padding: '8px 18px', borderRadius: 999, backgroundColor: theme.surfaceAlt, border: `1px solid ${theme.border}`, fontSize: 13, fontWeight: 800, color: theme.textSecondary, fontFamily: 'monospace' }}>
          {encryption}
        </div>
      </div>
    </MotionFrameContainer>
  );
};

