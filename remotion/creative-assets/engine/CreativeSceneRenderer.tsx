import React from 'react';
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from 'remotion';
import { getCreativeAssetById } from './registry';
import type { SceneCompositionPlan } from './types';

export interface CreativeSceneRendererProps {
  plan: SceneCompositionPlan;
  sceneFrame?: number;
}

/**
 * Universal Remotion renderer for ANY SceneCompositionPlan (16:9 or 9:16).
 * Sorts slots by zIndex, positions each slot at its validated rect, and injects adaptedProps.
 */
export function CreativeSceneRenderer({
  plan,
  sceneFrame,
}: CreativeSceneRendererProps) {
  const globalFrame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const frame = sceneFrame ?? globalFrame;

  const sortedSlots = [...plan.slots].sort((a, b) => a.zIndex - b.zIndex);

  return (
    <AbsoluteFill style={{ pointerEvents: 'none' }}>
      {sortedSlots.map((slot) => {
        const manifest = getCreativeAssetById(slot.assetId, plan.aspectRatio);
        if (!manifest) return null;

        const startFrame = Math.round((slot.timing.startMs / 1000) * fps);
        const exitFrame = Math.round((slot.timing.exitMs / 1000) * fps);
        if (frame < startFrame && slot.category !== 'layer') {
          return null;
        }
        if (frame > exitFrame + Math.round(0.35 * fps)) {
          return null;
        }

        const Component = manifest.component;
        const localSlotFrame = Math.max(0, frame - startFrame);

        return (
          <div
            key={slot.slotId}
            style={{
              position: 'absolute',
              left: slot.rect.x,
              top: slot.rect.y,
              width: slot.rect.w,
              height: slot.rect.h,
              zIndex: slot.zIndex,
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'center',
            }}
          >
            <Component {...slot.adaptedProps} sceneFrame={localSlotFrame} />
          </div>
        );
      })}
    </AbsoluteFill>
  );
}
