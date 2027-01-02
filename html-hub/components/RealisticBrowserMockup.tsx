import React from 'react';
import { interpolate, useCurrentFrame } from '@/services/engine/runtime';
import { MotionFrameContainer } from '../MotionFrameContainer';
import { resolveHtmlTheme, type HtmlComponentBaseProps } from '../types';

export interface RealisticBrowserMockupProps extends HtmlComponentBaseProps {
  url?: string;
  pageTitle?: string;
  headline?: string;
  subheadline?: string;
  ctaLabel?: string;
  badges?: string[];
}

export const RealisticBrowserMockup: React.FC<RealisticBrowserMockupProps> = ({
  url = 'https://itnavideo.com/studio',
  pageTitle = 'Itnavideo Studio — AI Video Production',
  headline = 'Turn Voiceovers into 1080p Studio Videos',
  subheadline = 'Automated scene direction, kinetic typography, and cloud rendering in under 2 minutes.',
  ctaLabel = 'Generate Video →',
  badges = ['16:9 Cinema', 'Word-Synced Captions', 'Auto B-Roll'],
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
  const urlReveal = Math.floor(interpolate(frame, [4, 28], [0, url.length], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }));

  return (
    <MotionFrameContainer preset={animationPreset} speed={animationSpeed} sceneFrame={sceneFrame} scale={scale} maxWidth={1060}>
      <div
        style={{
          borderRadius: 22,
          overflow: 'hidden',
          backgroundColor: theme.surface,
          border: `1.5px solid ${theme.border}`,
          boxShadow: '0 28px 70px rgba(0,0,0,0.28)',
        }}
      >
        {/* Browser Chrome */}
        <div
          style={{
            padding: '14px 20px',
            display: 'flex',
            alignItems: 'center',
            gap: 16,
            backgroundColor: theme.surfaceAlt,
            borderBottom: `1px solid ${theme.border}`,
          }}
        >
          <div style={{ display: 'flex', gap: 8 }}>
            <span style={{ height: 12, width: 12, borderRadius: '50%', backgroundColor: '#FF5F56' }} />
            <span style={{ height: 12, width: 12, borderRadius: '50%', backgroundColor: '#FFBD2E' }} />
            <span style={{ height: 12, width: 12, borderRadius: '50%', backgroundColor: '#27C93F' }} />
          </div>
          <div
            style={{
              flex: 1,
              padding: '8px 16px',
              borderRadius: 10,
              backgroundColor: theme.surface,
              border: `1px solid ${theme.border}`,
              fontSize: 13,
              fontFamily: 'monospace',
              fontWeight: 600,
              color: theme.textSecondary,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
            }}
          >
            <span>🔒 {url.slice(0, urlReveal)}</span>
            <span style={{ fontSize: 11, color: '#10B981', fontWeight: 800 }}>HTTPS</span>
          </div>
          <span style={{ fontSize: 12, fontWeight: 700, color: theme.textSecondary }}>{pageTitle.split('—')[0]}</span>
        </div>

        {/* Webpage Body */}
        <div style={{ padding: '48px 56px', display: 'grid', gridTemplateColumns: '1.3fr 0.9fr', gap: 36, alignItems: 'center' }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
              {badges.map((b) => (
                <span
                  key={b}
                  style={{
                    padding: '5px 12px',
                    borderRadius: 999,
                    fontSize: 12,
                    fontWeight: 800,
                    backgroundColor: 'rgba(234,88,12,0.14)',
                    color: theme.accent,
                  }}
                >
                  {b}
                </span>
              ))}
            </div>
            <h3 style={{ margin: 0, fontSize: 38, fontWeight: 900, lineHeight: 1.15, letterSpacing: '-0.02em', color: theme.textPrimary }}>
              {headline}
            </h3>
            <p style={{ margin: 0, fontSize: 17, fontWeight: 500, lineHeight: 1.5, color: theme.textSecondary }}>
              {subheadline}
            </p>
            <div>
              <span
                style={{
                  display: 'inline-block',
                  padding: '12px 24px',
                  borderRadius: 12,
                  backgroundColor: theme.accent,
                  color: '#FFFFFF',
                  fontSize: 15,
                  fontWeight: 800,
                }}
              >
                {ctaLabel}
              </span>
            </div>
          </div>

          {/* Right App Preview Card */}
          <div
            style={{
              borderRadius: 18,
              padding: 24,
              backgroundColor: theme.surfaceAlt,
              border: `1px solid ${theme.border}`,
              display: 'flex',
              flexDirection: 'column',
              gap: 14,
            }}
          >
            <div style={{ height: 140, borderRadius: 12, background: `linear-gradient(135deg, ${theme.accent}, #7C3AED)`, display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#FFFFFF', fontSize: 22, fontWeight: 900 }}>
              16:9 Live Stage
            </div>
            <div style={{ height: 10, borderRadius: 999, backgroundColor: theme.border, overflow: 'hidden' }}>
              <div style={{ height: '100%', width: `${interpolate(frame, [10, 70], [20, 95], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' })}%`, backgroundColor: '#10B981' }} />
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, fontWeight: 700, color: theme.textSecondary }}>
              <span>AI Scene Sync</span>
              <span style={{ color: '#10B981' }}>Ready</span>
            </div>
          </div>
        </div>
      </div>
    </MotionFrameContainer>
  );
};

