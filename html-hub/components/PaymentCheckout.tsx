import React from 'react';
import { interpolate, spring, useCurrentFrame, useVideoConfig } from '@/services/engine/runtime';
import { MotionFrameContainer } from '../MotionFrameContainer';
import { resolveHtmlTheme, type HtmlComponentBaseProps } from '../types';

export interface PaymentCheckoutProps extends HtmlComponentBaseProps {
  merchant?: string;
  amount?: string;
  planName?: string;
}

export const PaymentCheckout: React.FC<PaymentCheckoutProps> = ({
  merchant = 'Itnavideo Pro',
  amount = '$29.00',
  planName = 'Creator Monthly Subscription',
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

  const paid = frame >= 38;
  const checkPop = spring({ frame: Math.max(0, frame - 38), fps, config: { damping: 12, stiffness: 170 } });

  return (
    <MotionFrameContainer preset={animationPreset} speed={animationSpeed} sceneFrame={sceneFrame} scale={scale} maxWidth={860}>
      <div style={{ borderRadius: 24, padding: 36, backgroundColor: theme.surface, border: `1.5px solid ${theme.border}`, boxShadow: '0 24px 64px rgba(0,0,0,0.24)', display: 'flex', flexDirection: 'column', gap: 24 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingBottom: 18, borderBottom: `1px solid ${theme.border}` }}>
          <div>
            <span style={{ fontSize: 12, fontWeight: 800, color: theme.accent, letterSpacing: '0.08em' }}>SECURE CHECKOUT</span>
            <h3 style={{ margin: '4px 0 0', fontSize: 26, fontWeight: 900, color: theme.textPrimary }}>{merchant}</h3>
            <p style={{ margin: '2px 0 0', fontSize: 14, color: theme.textSecondary }}>{planName}</p>
          </div>
          <span style={{ fontSize: 36, fontWeight: 900, color: theme.textPrimary }}>{amount}</span>
        </div>

        <div style={{ padding: 20, borderRadius: 16, backgroundColor: theme.surfaceAlt, border: `1px solid ${theme.border}`, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
            <div style={{ width: 52, height: 34, borderRadius: 8, background: 'linear-gradient(135deg, #1E293B, #0284C7)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#FFFFFF', fontSize: 11, fontWeight: 900 }}>VISA</div>
            <div>
              <div style={{ fontSize: 16, fontWeight: 800, color: theme.textPrimary }}>•••• •••• •••• 4242</div>
              <div style={{ fontSize: 12, color: theme.textSecondary }}>Expires 09/29 · Encrypted SSL</div>
            </div>
          </div>
          <span style={{ fontSize: 12, fontWeight: 800, color: '#10B981' }}>Verified</span>
        </div>

        <div
          style={{
            padding: '16px 24px',
            borderRadius: 14,
            backgroundColor: paid ? '#10B981' : theme.accent,
            color: '#FFFFFF',
            fontSize: 17,
            fontWeight: 900,
            textAlign: 'center',
            transform: paid ? `scale(${interpolate(checkPop, [0, 1], [0.95, 1.02])})` : undefined,
          }}
        >
          {paid ? 'Payment Successful ✓ Instant Access Unlocked' : `Pay ${amount} Now`}
        </div>
      </div>
    </MotionFrameContainer>
  );
};

