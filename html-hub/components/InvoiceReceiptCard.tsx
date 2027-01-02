import React from 'react';
import { interpolate, spring, useCurrentFrame, useVideoConfig } from '@/services/engine/runtime';
import { MotionFrameContainer } from '../MotionFrameContainer';
import { resolveHtmlTheme, type HtmlComponentBaseProps } from '../types';

export interface InvoiceReceiptCardProps extends HtmlComponentBaseProps {
  invoiceNo?: string;
  client?: string;
  total?: string;
  items?: Array<{ desc: string; qty: string; amount: string }>;
}

export const InvoiceReceiptCard: React.FC<InvoiceReceiptCardProps> = ({
  invoiceNo = 'INV-2027-084',
  client = 'Acme Media Studio',
  total = '$4,850.00',
  items = [
    { desc: 'AI Video Production Retainer', qty: '1 mo', amount: '$3,200.00' },
    { desc: '4K Cloud Render Pipeline', qty: '40 renders', amount: '$1,250.00' },
    { desc: 'Custom Motion Graphics Pack', qty: '1 pack', amount: '$400.00' },
  ],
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

  const stamp = spring({ frame: Math.max(0, frame - 24), fps, config: { damping: 10, stiffness: 180 } });

  return (
    <MotionFrameContainer preset={animationPreset} speed={animationSpeed} sceneFrame={sceneFrame} scale={scale} maxWidth={920}>
      <div style={{ borderRadius: 24, backgroundColor: theme.surface, border: `1.5px solid ${theme.border}`, padding: 34, boxShadow: transparentBg ? 'none' : '0 24px 64px rgba(0,0,0,0.2)', position: 'relative' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 22, paddingBottom: 16, borderBottom: `1px solid ${theme.border}` }}>
          <div>
            <div style={{ fontSize: 12, fontWeight: 900, color: theme.accent, letterSpacing: '0.1em' }}>{invoiceNo}</div>
            <div style={{ fontSize: 26, fontWeight: 900, color: theme.textPrimary }}>{client}</div>
          </div>
          <div
            style={{
              padding: '8px 18px',
              borderRadius: 10,
              border: '2.5px solid #10B981',
              color: '#10B981',
              fontSize: 16,
              fontWeight: 900,
              letterSpacing: '0.12em',
              transform: `scale(${interpolate(stamp, [0, 1], [1.6, 1])}) rotate(-6deg)`,
              opacity: stamp,
            }}
          >
            PAID
          </div>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginBottom: 20 }}>
          {items.map((item) => (
            <div key={item.desc} style={{ display: 'grid', gridTemplateColumns: '1.6fr 0.6fr 0.8fr', padding: '12px 16px', borderRadius: 12, backgroundColor: theme.surfaceAlt, alignItems: 'center' }}>
              <span style={{ fontSize: 15, fontWeight: 700, color: theme.textPrimary }}>{item.desc}</span>
              <span style={{ fontSize: 13, fontWeight: 600, color: theme.textSecondary }}>{item.qty}</span>
              <span style={{ fontSize: 15, fontWeight: 800, color: theme.textPrimary, textAlign: 'right', fontFamily: 'monospace' }}>{item.amount}</span>
            </div>
          ))}
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingTop: 14, borderTop: `1px solid ${theme.border}` }}>
          <span style={{ fontSize: 15, fontWeight: 800, color: theme.textSecondary }}>TOTAL SETTLED</span>
          <span style={{ fontSize: 30, fontWeight: 900, color: theme.accent, fontFamily: 'monospace' }}>{total}</span>
        </div>
      </div>
    </MotionFrameContainer>
  );
};

