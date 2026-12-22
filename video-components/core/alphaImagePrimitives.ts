import type React from 'react';
import { clamp01, easeValue, interpolateRange } from './motionTimeline';

export type AlphaImageMotionPreset =
  | 'float'
  | 'pop-in'
  | 'glide-in'
  | 'gentle-zoom'
  | 'idle'
  | 'none';

export type AlphaImageAnchor = 'center' | 'left' | 'right' | 'top' | 'bottom';

export interface AlphaImageTransformOptions {
  aspectRatio: '16:9' | '9:16';
  timeSeconds: number;
  durationSeconds?: number;
  scale?: number;
  offsetX?: number;
  offsetY?: number;
  anchor?: AlphaImageAnchor;
  motion?: AlphaImageMotionPreset;
}

export interface EvaluatedAlphaImageTransform {
  opacity: number;
  scale: number;
  translateX: number;
  translateY: number;
  rotateDeg: number;
  justifyContent: 'flex-start' | 'center' | 'flex-end';
  alignItems: 'flex-start' | 'center' | 'flex-end';
  style: React.CSSProperties;
}

/**
 * Evaluates a frameless, borderless, shadow-free transform & CSS style for transparent PNG/WebP cutouts.
 * Never adds background boxes, borders, outlines, or drop-shadows so true alpha transparency is preserved.
 */
export function evaluateAlphaImageStyle(
  options: AlphaImageTransformOptions
): EvaluatedAlphaImageTransform {
  const {
    aspectRatio,
    timeSeconds,
    durationSeconds = 5,
    scale = 1,
    offsetX = 0,
    offsetY = 0,
    anchor = 'center',
    motion = 'float',
  } = options;

  const safeScale = Math.max(0.25, Math.min(2.5, Number.isFinite(scale) ? scale : 1));
  const dur = Math.max(0.2, durationSeconds);
  const enterDur = Math.min(0.55, dur * 0.35);

  const opacity =
    motion === 'none'
      ? 1
      : interpolateRange(timeSeconds, 0, Math.min(0.32, enterDur), 0, 1, 'power2.out');

  const breath = motion === 'none' ? 1 : 1 + Math.sin(timeSeconds * Math.PI * 0.75) * 0.012;
  const floatWave = Math.sin(timeSeconds * Math.PI * 0.9) * (aspectRatio === '9:16' ? 7 : 6);

  let motionScale = 1;
  let motionX = 0;
  let motionY = 0;
  let rotateDeg = 0;

  switch (motion) {
    case 'pop-in': {
      motionScale = interpolateRange(timeSeconds, 0, enterDur, 0.72, 1, 'back.out') * breath;
      motionY = floatWave * 0.35;
      rotateDeg = interpolateRange(timeSeconds, 0, enterDur, -3, 0, 'power2.out');
      break;
    }
    case 'glide-in': {
      motionX = interpolateRange(timeSeconds, 0, enterDur, 36, 0, 'power3.out');
      motionY = floatWave * 0.5;
      motionScale = breath;
      break;
    }
    case 'gentle-zoom': {
      const p = clamp01(timeSeconds / dur);
      motionScale = 1 + easeValue(p, 'sine.inOut') * 0.08;
      motionY = floatWave * 0.3;
      break;
    }
    case 'idle': {
      motionScale = breath;
      motionY = floatWave * 0.35;
      break;
    }
    case 'none':
      break;
    case 'float':
    default: {
      motionScale = interpolateRange(timeSeconds, 0, enterDur, 0.92, 1, 'power2.out') * breath;
      motionY = floatWave;
      rotateDeg = Math.sin(timeSeconds * Math.PI * 0.5) * 0.6;
      break;
    }
  }

  const finalScale = safeScale * motionScale;
  const translateX = offsetX + motionX;
  const translateY = offsetY + motionY;

  const justifyContent: 'flex-start' | 'center' | 'flex-end' =
    anchor === 'left' ? 'flex-start' : anchor === 'right' ? 'flex-end' : 'center';
  const alignItems: 'flex-start' | 'center' | 'flex-end' =
    anchor === 'top' ? 'flex-start' : anchor === 'bottom' ? 'flex-end' : 'center';

  const style: React.CSSProperties = {
    background: 'transparent',
    backgroundColor: 'transparent',
    border: 'none',
    outline: 'none',
    boxShadow: 'none',
    filter: 'none',
    objectFit: 'contain',
    maxWidth: '100%',
    maxHeight: '100%',
    opacity,
    transform: `translate(${translateX.toFixed(1)}px, ${translateY.toFixed(1)}px) scale(${finalScale.toFixed(4)}) rotate(${rotateDeg.toFixed(2)}deg)`,
    transformOrigin: 'center center',
  };

  return {
    opacity,
    scale: finalScale,
    translateX,
    translateY,
    rotateDeg,
    justifyContent,
    alignItems,
    style,
  };
}

/**
 * Draws a transparent image onto a 2D Canvas / Skia context preserving true alpha
 * with flexible scaling and positioning and zero background box or shadow.
 */
export function drawAlphaImageOnCanvas(
  ctx: CanvasRenderingContext2D,
  image: CanvasImageSource,
  imageWidth: number,
  imageHeight: number,
  canvasWidth: number,
  canvasHeight: number,
  options: AlphaImageTransformOptions
): void {
  const safeImgW = Math.max(1, imageWidth);
  const safeImgH = Math.max(1, imageHeight);
  const evaluated = evaluateAlphaImageStyle(options);

  const fitScale = Math.min(
    (canvasWidth * 0.72) / safeImgW,
    (canvasHeight * 0.72) / safeImgH
  );
  const drawW = safeImgW * fitScale * evaluated.scale;
  const drawH = safeImgH * fitScale * evaluated.scale;

  const baseX =
    evaluated.justifyContent === 'flex-start'
      ? canvasWidth * 0.08 + drawW / 2
      : evaluated.justifyContent === 'flex-end'
        ? canvasWidth * 0.92 - drawW / 2
        : canvasWidth / 2;
  const baseY =
    evaluated.alignItems === 'flex-start'
      ? canvasHeight * 0.1 + drawH / 2
      : evaluated.alignItems === 'flex-end'
        ? canvasHeight * 0.9 - drawH / 2
        : canvasHeight / 2;

  ctx.save();
  ctx.globalAlpha = evaluated.opacity;
  ctx.translate(baseX + evaluated.translateX, baseY + evaluated.translateY);
  ctx.rotate((evaluated.rotateDeg * Math.PI) / 180);
  ctx.drawImage(image, -drawW / 2, -drawH / 2, drawW, drawH);
  ctx.restore();
}

