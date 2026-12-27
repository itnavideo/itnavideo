import React from 'react';
import { AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig } from '@/services/engine/runtime';
import { getCreativeAssetById } from './registry';
import type { CanvasRegionId, SceneCompositionPlan } from './types';

const REGION_OFFSET_HINTS: Partial<Record<CanvasRegionId, { x: number; y: number }>> = {
  'left-half': { x: -1, y: 0 },
  'right-half': { x: 1, y: 0 },
  'top-half': { x: 0, y: -1 },
  'bottom-half': { x: 0, y: 1 },
  'top-band': { x: 0, y: -1 },
  'middle-band': { x: 0, y: 0 },
  'bottom-band': { x: 0, y: 1 },
};

export interface CreativeSceneRendererProps {
  plan: SceneCompositionPlan;
  sceneFrame?: number;
  sceneDurationFrames?: number;
}

/**
 * Returns true if the plan has at least one foreground slot whose asset manifest
 * is registered in the current runtime bundle.
 */
export function canRenderCreativePlan(plan?: SceneCompositionPlan | null): boolean {
  if (!plan || !Array.isArray(plan.slots) || plan.slots.length === 0) return false;
  return plan.slots.some(
    (slot) => slot.category !== 'layer' && Boolean(getCreativeAssetById(slot.assetId, plan.aspectRatio))
  );
}

/**
 * Universal Remotion renderer for ANY SceneCompositionPlan (16:9 or 9:16).
 * Sorts slots by zIndex, positions each slot at its validated rect, and injects adaptedProps.
 */
export function CreativeSceneRenderer({
  plan,
  sceneFrame,
  sceneDurationFrames,
}: CreativeSceneRendererProps) {
  const globalFrame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const frame = sceneFrame ?? globalFrame;

  const sortedSlots = [...plan.slots].sort((a, b) => a.zIndex - b.zIndex);

  return (
    <AbsoluteFill style={{ pointerEvents: 'none' }}>
      {sortedSlots.map((slot, slotIndex) => {
        const manifest = getCreativeAssetById(slot.assetId, plan.aspectRatio);
        if (!manifest) return null;

        const startFrame = Math.round((slot.timing.startMs / 1000) * fps);
        const rawExitFrame = Math.round((slot.timing.exitMs / 1000) * fps);
        const exitWindowFrames = Math.max(6, Math.round(0.32 * fps));
        const exitFrame = sceneDurationFrames
          ? Math.max(rawExitFrame, sceneDurationFrames - exitWindowFrames)
          : rawExitFrame;
        if (frame < startFrame && slot.category !== 'layer') {
          return null;
        }
        if (frame > exitFrame + exitWindowFrames) {
          return null;
        }

        const exitProgress =
          slot.category === 'layer' || frame <= exitFrame
            ? 1
            : interpolate(
                frame,
                [exitFrame, exitFrame + exitWindowFrames],
                [1, 0],
                { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }
              );
        const exitTranslateY =
          slot.category === 'layer' || frame <= exitFrame
            ? 0
            : interpolate(exitProgress, [1, 0], [0, -10]);

        const Component = manifest.component;
        const localSlotFrame = Math.max(0, frame - startFrame);
        const isForegroundSlot = slot.category !== 'layer' && slot.category !== 'caption';
        const isVisualFloatSlot =
          slot.category === 'diagram' ||
          slot.category === 'chart' ||
          slot.category === 'card' ||
          slot.category === 'ui-mockup' ||
          slot.category === 'number' ||
          slot.category === 'graphic' ||
          slot.category === 'svg' ||
          slot.category === 'callout';

        const slotEnterSpring = isForegroundSlot
          ? spring({
              frame: localSlotFrame,
              fps,
              config: { damping: 16, stiffness: 145, mass: 0.8 },
            })
          : 1;
        const enterOpacity = isForegroundSlot
          ? interpolate(slotEnterSpring, [0, 1], [0.2, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' })
          : 1;
        const enterTranslateY = isForegroundSlot
          ? interpolate(slotEnterSpring, [0, 1], [14, 0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' })
          : 0;
        const enterScale = isForegroundSlot
          ? interpolate(slotEnterSpring, [0, 1], [0.96, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' })
          : 1;

        const tSec = localSlotFrame / Math.max(1, fps);
        const ambientFloatY = isVisualFloatSlot
          ? Math.sin(tSec * 1.45 + slotIndex * 1.2) * 4.5
          : 0;
        const ambientScale = isVisualFloatSlot
          ? 1 + Math.sin(tSec * 0.9 + slotIndex * 0.8) * 0.008
          : isForegroundSlot
            ? 1 + Math.sin(tSec * 0.7) * 0.004
            : 1;

        const isLibraryVisualSlot =
          slot.category === 'diagram' ||
          slot.category === 'chart' ||
          slot.category === 'card' ||
          slot.category === 'ui-mockup' ||
          slot.category === 'number' ||
          slot.category === 'graphic';
        const stageScale = isLibraryVisualSlot
          ? plan.aspectRatio === '9:16'
            ? 1.22
            : 1.32
          : 1;

        let continuityTransform = '';
        if (
          slot.continuity &&
          (slot.continuity.state === 'carried-over' || slot.continuity.state === 'transformed')
        ) {
          const glide = spring({
            frame: localSlotFrame,
            fps,
            config: { damping: 18, stiffness: 110 },
          });
          const fromHint = slot.continuity.fromRegion
            ? REGION_OFFSET_HINTS[slot.continuity.fromRegion]
            : undefined;
          const toHint = REGION_OFFSET_HINTS[slot.region];
          const dx =
            fromHint && toHint && slot.continuity.fromRegion !== slot.region
              ? (fromHint.x - toHint.x) * 140
              : 0;
          const dy =
            fromHint && toHint && slot.continuity.fromRegion !== slot.region
              ? (fromHint.y - toHint.y) * 90
              : 0;
          const tx = interpolate(glide, [0, 1], [dx, 0]);
          const ty = interpolate(glide, [0, 1], [dy, 0]);
          const morphScale = interpolate(glide, [0, 1], [0.94, 1]);
          continuityTransform = `translate(${tx.toFixed(1)}px, ${ty.toFixed(1)}px) scale(${morphScale.toFixed(3)})`;
        }

        const totalTranslateY = enterTranslateY + ambientFloatY + exitTranslateY;
        const combinedScale = enterScale * ambientScale;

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
              alignItems: 'center',
              justifyContent: 'center',
              opacity: enterOpacity * exitProgress,
              transform:
                [
                  continuityTransform,
                  Math.abs(totalTranslateY) > 0.05 ? `translateY(${totalTranslateY.toFixed(1)}px)` : '',
                  Math.abs(combinedScale - 1) > 0.001 ? `scale(${combinedScale.toFixed(4)})` : '',
                ]
                  .filter(Boolean)
                  .join(' ') || undefined,
            }}
          >
            <div
              style={{
                width: stageScale !== 1 ? Math.round(slot.rect.w / stageScale) : '100%',
                height: stageScale !== 1 ? Math.round(slot.rect.h / stageScale) : '100%',
                transform: stageScale !== 1 ? `scale(${stageScale})` : undefined,
                transformOrigin: 'center center',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'center',
              }}
            >
              <Component {...slot.adaptedProps} sceneFrame={localSlotFrame} />
            </div>
          </div>
        );
      })}
    </AbsoluteFill>
  );
}
