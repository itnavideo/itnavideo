import React, { useContext } from 'react';
import { EngineContext } from './runtime';

/**
 * Sub-frame accumulation motion blur wrapper.
 * Renders `samples` sub-frames across the shutter window and composites them.
 */
export const CameraMotionBlur: React.FC<{
  shutterAngle?: number;
  samples?: number;
  children: React.ReactNode;
}> = ({ shutterAngle = 180, samples = 4, children }) => {
  const ctx = useContext(EngineContext);
  const count = Math.max(1, Math.min(8, Math.round(samples)));
  if (count <= 1 || shutterAngle <= 0) {
    return <>{children}</>;
  }
  const shutterFrames = shutterAngle / 360;
  return (
    <div style={{ position: 'relative', width: '100%', height: '100%' }}>
      {Array.from({ length: count }).map((_, i) => {
        const subOffset = ((i / Math.max(1, count - 1)) - 0.5) * shutterFrames;
        const opacity = 1 / (count - i);
        return (
          <div
            key={i}
            style={{
              position: 'absolute',
              inset: 0,
              opacity: i === 0 ? 1 : opacity,
              pointerEvents: 'none',
            }}
          >
            <EngineContext.Provider value={{ ...ctx, frame: ctx.frame + subOffset }}>
              {children}
            </EngineContext.Provider>
          </div>
        );
      })}
    </div>
  );
};

