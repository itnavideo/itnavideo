import React from 'react';
import { interpolate, useCurrentFrame } from '@/services/engine/runtime';
import { MotionFrameContainer } from '../MotionFrameContainer';
import { resolveHtmlTheme, type HtmlComponentBaseProps } from '../types';

export interface MapHubPin {
  city: string;
  xPct: number;
  yPct: number;
  stat: string;
}

export interface WorldMapVisualizationProps extends HtmlComponentBaseProps {
  title?: string;
  badge?: string;
  pins?: MapHubPin[];
}

const DEFAULT_PINS: MapHubPin[] = [
  { city: 'New York', xPct: 27, yPct: 38, stat: '42% Users' },
  { city: 'London', xPct: 48, yPct: 31, stat: '24% Users' },
  { city: 'Mumbai', xPct: 68, yPct: 51, stat: '21% Users' },
  { city: 'Tokyo', xPct: 83, yPct: 39, stat: '13% Users' },
];

export const WorldMapVisualization: React.FC<WorldMapVisualizationProps> = ({
  title = 'Global Distribution Network',
  badge = '4 Active Regions',
  pins = DEFAULT_PINS,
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

  const pulseR = 12 + Math.sin(frame / 6) * 5;
  const arcProg = interpolate(frame, [8, 48], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });

  return (
    <MotionFrameContainer preset={animationPreset} speed={animationSpeed} sceneFrame={sceneFrame} scale={scale} maxWidth={1060}>
      <div
        style={{
          borderRadius: 24,
          padding: 32,
          backgroundColor: theme.surface,
          border: `1.5px solid ${theme.border}`,
          boxShadow: '0 24px 64px rgba(0,0,0,0.22)',
          display: 'flex',
          flexDirection: 'column',
          gap: 18,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <h3 style={{ margin: 0, fontSize: 28, fontWeight: 800, color: theme.textPrimary }}>{title}</h3>
          <span style={{ padding: '6px 14px', borderRadius: 999, backgroundColor: 'rgba(14,165,233,0.16)', color: '#0EA5E9', fontSize: 13, fontWeight: 800 }}>
            {badge}
          </span>
        </div>

        <div
          style={{
            position: 'relative',
            height: 380,
            borderRadius: 18,
            overflow: 'hidden',
            backgroundColor: theme.isDark ? '#080D18' : '#F1F5F9',
            border: `1px solid ${theme.border}`,
            backgroundImage: `radial-gradient(circle, ${theme.isDark ? 'rgba(148,163,184,0.2)' : 'rgba(15,23,42,0.14)'} 1.5px, transparent 1.5px)`,
            backgroundSize: '22px 22px',
          }}
        >
          {/* Stylized Continent Silhouettes */}
          <svg viewBox="0 0 1000 420" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%' }}>
            <g fill={theme.isDark ? 'rgba(56,189,248,0.12)' : 'rgba(15,23,42,0.08)'} stroke={theme.isDark ? 'rgba(56,189,248,0.3)' : 'rgba(15,23,42,0.18)'} strokeWidth="1.5">
              <path d="M120,90 Q200,60 300,110 Q320,180 260,210 Q180,200 130,150 Z" />
              <path d="M260,230 Q330,240 340,320 Q300,390 250,360 Q230,290 260,230 Z" />
              <path d="M440,85 Q540,70 600,115 Q560,165 460,155 Z" />
              <path d="M460,180 Q560,180 580,280 Q520,350 470,300 Q440,240 460,180 Z" />
              <path d="M610,100 Q790,80 860,160 Q820,240 680,235 Q610,180 610,100 Z" />
              <path d="M770,275 Q860,270 880,335 Q810,365 760,330 Z" />
            </g>

            {/* Connecting Route Arcs */}
            {pins.slice(1).map((p, idx) => (
              <path
                key={idx}
                d={`M ${pins[0].xPct * 10} ${pins[0].yPct * 4.2} Q ${(pins[0].xPct + p.xPct) * 5} ${Math.min(pins[0].yPct, p.yPct) * 2.2 - 30} ${p.xPct * 10} ${p.yPct * 4.2}`}
                fill="none"
                stroke={theme.accent}
                strokeWidth="2.5"
                strokeDasharray="600"
                strokeDashoffset={600 * (1 - arcProg)}
                opacity="0.85"
              />
            ))}
          </svg>

          {/* Pulsing Pins */}
          {pins.map((pin, idx) => {
            const op = interpolate(frame, [6 + idx * 6, 12 + idx * 6], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
            return (
              <div
                key={pin.city}
                style={{
                  position: 'absolute',
                  left: `${pin.xPct}%`,
                  top: `${pin.yPct}%`,
                  transform: 'translate(-50%, -50%)',
                  opacity: op,
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                }}
              >
                <div
                  style={{
                    width: pulseR * 2,
                    height: pulseR * 2,
                    borderRadius: '50%',
                    backgroundColor: 'rgba(234,88,12,0.22)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <div style={{ width: 12, height: 12, borderRadius: '50%', backgroundColor: theme.accent, border: '2px solid #FFFFFF' }} />
                </div>
                <div style={{ marginTop: 4, padding: '4px 10px', borderRadius: 8, backgroundColor: theme.surface, border: `1px solid ${theme.border}`, fontSize: 11, fontWeight: 800, color: theme.textPrimary, whiteSpace: 'nowrap', boxShadow: '0 4px 12px rgba(0,0,0,0.18)' }}>
                  {pin.city} · <span style={{ color: theme.accent }}>{pin.stat}</span>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </MotionFrameContainer>
  );
};

