import React from 'react';
import { interpolate, useCurrentFrame } from '@/services/engine/runtime';
import { MotionFrameContainer } from '../MotionFrameContainer';
import { resolveHtmlTheme, type HtmlComponentBaseProps } from '../types';

export interface BrainAnatomyProps extends HtmlComponentBaseProps {
  title?: string;
  regions?: Array<{ name: string; role: string; color: string }>;
}

export const BrainAnatomy: React.FC<BrainAnatomyProps> = ({
  title = 'How Decision & Memory Regions Work',
  regions = [
    { name: 'Prefrontal Cortex', role: 'Planning & Decision Making', color: '#EA580C' },
    { name: 'Hippocampus', role: 'Long-Term Memory Encoding', color: '#0EA5E9' },
    { name: 'Amygdala', role: 'Emotional Retention Trigger', color: '#10B981' },
  ],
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
  const activeIdx = Math.floor(frame / 25) % regions.length;

  return (
    <MotionFrameContainer preset={animationPreset} speed={animationSpeed} sceneFrame={sceneFrame} scale={scale} maxWidth={1120}>
      <div style={{ borderRadius: 24, padding: 36, backgroundColor: theme.surface, border: `1.5px solid ${theme.border}`, boxShadow: '0 24px 64px rgba(0,0,0,0.22)', display: 'grid', gridTemplateColumns: '1fr 1.2fr', gap: 36, alignItems: 'center' }}>
        <div style={{ display: 'flex', justifyContent: 'center' }}>
          <svg viewBox="0 0 220 180" style={{ width: 280 }}>
            <path d="M110 24 C64 24 34 52 38 88 C28 102 36 134 64 142 C76 154 98 154 110 144 C122 154 144 154 156 142 C184 134 192 102 182 88 C186 52 156 24 110 24 Z" fill={theme.surfaceAlt} stroke={theme.border} strokeWidth="3" />
            <circle cx="76" cy="70" r={activeIdx === 0 ? 18 : 12} fill="#EA580C" opacity={activeIdx === 0 ? 1 : 0.45} />
            <circle cx="136" cy="84" r={activeIdx === 1 ? 18 : 12} fill="#0EA5E9" opacity={activeIdx === 1 ? 1 : 0.45} />
            <circle cx="108" cy="116" r={activeIdx === 2 ? 18 : 12} fill="#10B981" opacity={activeIdx === 2 ? 1 : 0.45} />
          </svg>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <h3 style={{ margin: 0, fontSize: 28, fontWeight: 900, color: theme.textPrimary }}>{title}</h3>
          {regions.map((r, idx) => {
            const isActive = idx === activeIdx;
            const op = interpolate(frame, [4 + idx * 6, 12 + idx * 6], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
            return (
              <div key={r.name} style={{ opacity: op, padding: '14px 18px', borderRadius: 14, backgroundColor: theme.surfaceAlt, border: isActive ? `2px solid ${r.color}` : `1px solid ${theme.border}` }}>
                <div style={{ fontSize: 16, fontWeight: 800, color: r.color }}>{r.name}</div>
                <div style={{ fontSize: 14, fontWeight: 600, color: theme.textPrimary, marginTop: 2 }}>{r.role}</div>
              </div>
            );
          })}
        </div>
      </div>
    </MotionFrameContainer>
  );
};

