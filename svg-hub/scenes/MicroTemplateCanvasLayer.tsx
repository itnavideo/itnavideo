'use client';

import React, { useEffect, useRef } from 'react';
import { continueRender, delayRender } from '@/services/engine/runtime';
import {
  drawCanvasBackgroundTexture,
  drawCanvasParticles,
  drawCanvasWaveform,
} from '@/video-components/core/canvas2dPrimitives';

export interface MicroTemplateCanvasLayerProps {
  width: number;
  height: number;
  timeSeconds: number;
  backgroundColor: string;
  secondaryBackgroundColor?: string;
  accentColor: string;
  transparentBackground?: boolean;
  isDark?: boolean;
  showGrid?: boolean;
  showParticles?: boolean;
  particleOpacity?: number;
  particleCount?: number;
  showWaveform?: boolean;
  waveformColor?: string;
  waveformYCenter?: number;
  waveformHeight?: number;
  waveformBarCount?: number;
}

/**
 * Lightweight deterministic Canvas 2D backdrop & motion FX layer for Micro-Templates.
 * Produces identical frames for any given `timeSeconds` with zero external runtime dependencies.
 */
export function MicroTemplateCanvasLayer({
  width,
  height,
  timeSeconds,
  backgroundColor,
  secondaryBackgroundColor,
  accentColor,
  transparentBackground = true,
  isDark = true,
  showGrid = false,
  showParticles = true,
  particleOpacity = 0.14,
  particleCount = 18,
  showWaveform = false,
  waveformColor,
  waveformYCenter,
  waveformHeight,
  waveformBarCount = 36,
}: MicroTemplateCanvasLayerProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let handle: number | null = null;
    try {
      handle = delayRender('MicroTemplateCanvasLayer draw');
    } catch {
      handle = null;
    }

    const dpr = Math.min(typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1, 2);
    const targetW = Math.round(width * dpr);
    const targetH = Math.round(height * dpr);
    if (canvas.width !== targetW || canvas.height !== targetH) {
      canvas.width = targetW;
      canvas.height = targetH;
    }

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, width, height);

    if (!transparentBackground) {
      drawCanvasBackgroundTexture(ctx, width, height, {
        primaryColor: backgroundColor,
        secondaryColor: secondaryBackgroundColor,
        accentColor,
        isDark,
        showGrid,
      });
    } else if (showGrid) {
      ctx.save();
      ctx.strokeStyle = isDark ? 'rgba(255,255,255,0.045)' : 'rgba(15,23,42,0.045)';
      ctx.lineWidth = 1;
      const step = 64;
      for (let x = 0; x <= width; x += step) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, height);
        ctx.stroke();
      }
      for (let y = 0; y <= height; y += step) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(width, y);
        ctx.stroke();
      }
      ctx.restore();
    }

    if (showParticles) {
      drawCanvasParticles(ctx, width, height, timeSeconds, {
        count: particleCount,
        color: accentColor,
        seed: 29,
        maxRadius: 2.6,
        opacity: particleOpacity,
      });
    }

    if (showWaveform) {
      drawCanvasWaveform(ctx, width, height, timeSeconds, {
        barCount: waveformBarCount,
        color: waveformColor ?? accentColor,
        maxBarHeight: waveformHeight ?? Math.round(height * 0.15),
        yCenter: waveformYCenter ?? Math.round(height * 0.74),
        amplitude: 0.95,
      });
    }

    if (handle !== null) {
      const h = handle;
      let cancelled = false;
      const raf = requestAnimationFrame(() => {
        if (!cancelled) {
          try {
            continueRender(h);
          } catch {
            // ignore outside Remotion context
          }
        }
      });
      return () => {
        cancelled = true;
        cancelAnimationFrame(raf);
        try {
          continueRender(h);
        } catch {
          // ignore
        }
      };
    }
  }, [
    accentColor,
    backgroundColor,
    height,
    isDark,
    particleCount,
    particleOpacity,
    secondaryBackgroundColor,
    showGrid,
    showParticles,
    showWaveform,
    timeSeconds,
    transparentBackground,
    waveformBarCount,
    waveformColor,
    waveformHeight,
    waveformYCenter,
    width,
  ]);

  return (
    <canvas
      ref={canvasRef}
      width={width}
      height={height}
      aria-hidden
      className="absolute inset-0 w-full h-full pointer-events-none"
    />
  );
}

