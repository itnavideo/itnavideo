import React from 'react';
import { interpolate, useCurrentFrame } from '@/services/engine/runtime';
import { MotionFrameContainer } from '../MotionFrameContainer';
import { resolveHtmlTheme, type HtmlComponentBaseProps } from '../types';

export interface CyberTechBlueprintProps extends HtmlComponentBaseProps {
  mode?: 'radar-scan' | 'neural-net' | 'waveform';
  title?: string;
  statusText?: string;
}

export const CyberTechBlueprint: React.FC<CyberTechBlueprintProps> = ({
  mode = 'radar-scan',
  title = 'AI Neural & Signal Telemetry',
  statusText = 'ACTIVE SCAN · 99.8% PRECISION',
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
  const sweepAngle = (frame * 4) % 360;

  return (
    <MotionFrameContainer preset={animationPreset} speed={animationSpeed} sceneFrame={sceneFrame} scale={scale} maxWidth={1120}>
      <div
        style={{
          borderRadius: 24,
          padding: 36,
          backgroundColor: '#070B14',
          border: '1.5px solid rgba(56, 189, 248, 0.3)',
          boxShadow: '0 24px 64px rgba(0,0,0,0.45)',
          display: 'grid',
          gridTemplateColumns: '1fr 1.2fr',
          gap: 32,
          alignItems: 'center',
        }}
      >
        {/* Left: Radar / Waveform / Neural Visual */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: 300, position: 'relative' }}>
          {mode === 'radar-scan' ? (
            <div
              style={{
                width: 260,
                height: 260,
                borderRadius: '50%',
                border: '2px solid rgba(56, 189, 248, 0.45)',
                position: 'relative',
                background: `conic-gradient(from ${sweepAngle}deg, rgba(56, 189, 248, 0.38) 0deg, transparent 70deg)`,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <div style={{ width: 170, height: 170, borderRadius: '50%', border: '1px dashed rgba(56,189,248,0.35)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <div style={{ width: 80, height: 80, borderRadius: '50%', border: '1px solid rgba(56,189,248,0.5)' }} />
              </div>
              <span style={{ position: 'absolute', top: '26%', right: '28%', height: 10, width: 10, borderRadius: '50%', backgroundColor: theme.accent, boxShadow: `0 0 12px ${theme.accent}` }} />
            </div>
          ) : (
            <div style={{ display: 'flex', alignItems: 'flex-end', gap: 10, height: 200 }}>
              {Array.from({ length: 14 }).map((_, i) => {
                const h = 36 + Math.abs(Math.sin((frame + i * 5) / 6)) * 140;
                return (
                  <div
                    key={i}
                    style={{
                      width: 12,
                      height: h,
                      borderRadius: 99,
                      background: `linear-gradient(180deg, #38BDF8, ${theme.accent})`,
                    }}
                  />
                );
              })}
            </div>
          )}
        </div>

        {/* Right: Technical Telemetry Readout */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <span style={{ fontSize: 12, fontFamily: 'monospace', fontWeight: 800, color: '#38BDF8', letterSpacing: '0.1em' }}>
            {statusText}
          </span>
          <h3 style={{ margin: 0, fontSize: 32, fontWeight: 900, color: '#F8FAFC', letterSpacing: '-0.02em' }}>
            {title}
          </h3>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
            {[
              { k: 'LATENCY', v: '12 ms' },
              { k: 'NODES', v: '1,024' },
              { k: 'THROUGHPUT', v: '9.4 GB/s' },
              { k: 'STATUS', v: 'ONLINE' },
            ].map((item) => (
              <div
                key={item.k}
                style={{
                  padding: '12px 16px',
                  borderRadius: 12,
                  backgroundColor: 'rgba(15, 23, 42, 0.85)',
                  border: '1px solid rgba(56, 189, 248, 0.2)',
                }}
              >
                <div style={{ fontSize: 10, fontFamily: 'monospace', color: '#94A3B8' }}>{item.k}</div>
                <div style={{ fontSize: 18, fontFamily: 'monospace', fontWeight: 800, color: '#F8FAFC', marginTop: 2 }}>{item.v}</div>
              </div>
            ))}
          </div>
          <div style={{ height: 6, borderRadius: 99, backgroundColor: 'rgba(255,255,255,0.1)', overflow: 'hidden' }}>
            <div style={{ height: '100%', width: `${interpolate(frame, [0, 60], [35, 98], { extrapolateRight: 'clamp' })}%`, backgroundColor: '#38BDF8' }} />
          </div>
        </div>
      </div>
    </MotionFrameContainer>
  );
};

