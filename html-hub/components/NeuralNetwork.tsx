import React from 'react';
import { interpolate, useCurrentFrame } from '@/services/engine/runtime';
import { MotionFrameContainer } from '../MotionFrameContainer';
import { resolveHtmlTheme, type HtmlComponentBaseProps } from '../types';

export interface NeuralNetworkProps extends HtmlComponentBaseProps {
  title?: string;
  subtitle?: string;
}

export const NeuralNetwork: React.FC<NeuralNetworkProps> = ({
  title = 'Deep Neural Processing Layers',
  subtitle = 'Multi-stage AI inference across Input, Hidden & Output nodes',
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

  const layers = [
    { x: 160, ys: [90, 180, 270], label: 'Input Layer' },
    { x: 420, ys: [60, 140, 220, 300], label: 'Hidden 1' },
    { x: 680, ys: [90, 180, 270], label: 'Hidden 2' },
    { x: 880, ys: [135, 225], label: 'Output' },
  ];
  const pulsePct = (frame * 2.5) % 100;

  return (
    <MotionFrameContainer preset={animationPreset} speed={animationSpeed} sceneFrame={sceneFrame} scale={scale} maxWidth={1160}>
      <div style={{ borderRadius: 24, padding: 32, backgroundColor: '#070B14', border: '1.5px solid rgba(56,189,248,0.28)', boxShadow: '0 24px 64px rgba(0,0,0,0.45)', display: 'flex', flexDirection: 'column', gap: 16 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div>
            <h3 style={{ margin: 0, fontSize: 28, fontWeight: 900, color: '#F8FAFC' }}>{title}</h3>
            <p style={{ margin: '4px 0 0', fontSize: 14, color: '#94A3B8' }}>{subtitle}</p>
          </div>
          <span style={{ padding: '6px 14px', borderRadius: 999, backgroundColor: 'rgba(56,189,248,0.16)', color: '#38BDF8', fontSize: 12, fontWeight: 800 }}>
            AI ACTIVE
          </span>
        </div>

        <svg viewBox="0 0 1040 360" style={{ width: '100%', height: 340 }}>
          {layers.slice(0, -1).map((l1, li) =>
            l1.ys.map((y1, i1) =>
              layers[li + 1].ys.map((y2, i2) => {
                const active = (li + i1 + i2) % 3 === Math.floor(frame / 10) % 3;
                return (
                  <line
                    key={`${li}-${i1}-${i2}`}
                    x1={l1.x}
                    y1={y1}
                    x2={layers[li + 1].x}
                    y2={y2}
                    stroke={active ? theme.accent : 'rgba(56,189,248,0.22)'}
                    strokeWidth={active ? 2.5 : 1.2}
                  />
                );
              })
            )
          )}
          {layers.map((l, li) =>
            l.ys.map((y, yi) => {
              const glow = interpolate(Math.sin((frame + li * 6 + yi * 4) / 6), [-1, 1], [12, 17]);
              return (
                <g key={`${li}-${yi}`}>
                  <circle cx={l.x} cy={y} r={glow + 4} fill={li === 3 ? 'rgba(16,185,129,0.25)' : 'rgba(56,189,248,0.2)'} />
                  <circle cx={l.x} cy={y} r={12} fill={li === 3 ? '#10B981' : li === 0 ? '#38BDF8' : theme.accent} stroke="#FFFFFF" strokeWidth="2.5" />
                </g>
              );
            })
          )}
          {layers.map((l) => (
            <text key={l.label} x={l.x} y={345} textAnchor="middle" fill="#94A3B8" fontSize="13" fontWeight="700">
              {l.label}
            </text>
          ))}
          <circle cx={160 + (pulsePct / 100) * 720} cy={180} r={5} fill="#FFFFFF" opacity="0.85" />
        </svg>
      </div>
    </MotionFrameContainer>
  );
};

