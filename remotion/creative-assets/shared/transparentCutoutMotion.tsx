import React from 'react';
import { Img, interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import type { AssetPaletteInput } from '../engine/types';

export type TransparentCutoutEffect =
  | 'float'
  | 'pop-in'
  | 'independent-move'
  | 'rim-light'
  | 'outline'
  | 'layered'
  | 'assembly'
  | 'idle';

export interface TransparentCutoutProps {
  src: string;
  parts?: string[];
  cutoutEffect?: TransparentCutoutEffect;
  outline?: boolean;
  rimLight?: boolean;
  palette?: AssetPaletteInput | null;
  sceneFrame?: number;
  durationSec?: number;
}

export function TransparentCutoutSubject({
  src,
  parts,
  cutoutEffect = 'float',
  outline = false,
  rimLight = false,
  palette,
  sceneFrame,
  durationSec = 5,
}: TransparentCutoutProps) {
  const globalFrame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const frame = sceneFrame ?? globalFrame;
  const totalFrames = Math.max(24, Math.round(durationSec * fps));
  const progress = Math.min(1, Math.max(0, frame / totalFrames));
  const isDark = palette?.isDark !== false;
  const accent = palette?.accent || palette?.primary || '#6366F1';

  const enter = spring({
    frame: Math.max(0, frame - 2),
    fps,
    config:
      cutoutEffect === 'pop-in'
        ? { damping: 10, mass: 0.7, stiffness: 210 }
        : { damping: 15, mass: 0.85, stiffness: 135 },
  });

  // Restrained idle breathing & micro-sway to preserve crispness without visual noise
  const idleBreath = 1 + Math.sin((frame / fps) * Math.PI * 0.8) * 0.01;
  const idleSwayDeg = Math.sin((frame / fps) * Math.PI * 0.6) * 0.6;
  const floatY = Math.sin((frame / fps) * Math.PI * 0.9) * 6;

  let tx = 0;
  let ty = cutoutEffect === 'idle' ? floatY * 0.35 : floatY;
  let scale = interpolate(enter, [0, 1], [0.9, 1]) * idleBreath;
  let rotateDeg = idleSwayDeg;

  if (cutoutEffect === 'pop-in') {
    scale = interpolate(enter, [0, 1], [0.68, 1]) * idleBreath;
    rotateDeg = interpolate(enter, [0, 1], [-4, 0]) + idleSwayDeg * 0.5;
    ty = floatY * 0.4;
  } else if (cutoutEffect === 'independent-move') {
    const glide = spring({
      frame,
      fps,
      config: { damping: 17, stiffness: 105 },
    });
    tx = interpolate(glide, [0, 1], [36, 0]) + Math.sin(progress * Math.PI * 2) * 10;
    ty = interpolate(glide, [0, 1], [18, 0]) + floatY * 0.6;
  }

  // Clean alpha-aware filter stack (avoids stacking excessive filters that degrade PNG edges)
  const filters: string[] = [];
  if (outline || cutoutEffect === 'outline') {
    const edgeColor = isDark ? 'rgba(255,255,255,0.82)' : 'rgba(15,23,42,0.24)';
    filters.push(`drop-shadow(0 0 1.5px ${edgeColor})`);
  }
  if (rimLight || cutoutEffect === 'rim-light') {
    filters.push(`drop-shadow(-2px -2px 6px ${accent}77)`);
  }
  filters.push('drop-shadow(0 18px 28px rgba(0,0,0,0.34))');
  const alphaFilter = filters.join(' ');

  // Object Assembly mode: multi-part staggered springs (or 3-slice assembly from single PNG)
  const assemblySlices = parts && parts.length > 1 ? parts : null;

  return (
    <div
      style={{
        position: 'relative',
        width: '100%',
        height: '100%',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      {/* Back depth layer: ambient rim/spotlight aura */}
      {(rimLight || cutoutEffect === 'rim-light' || cutoutEffect === 'layered') && (
        <div
          style={{
            position: 'absolute',
            width: '74%',
            height: '74%',
            borderRadius: '9999px',
            background: `radial-gradient(circle, ${accent}48 0%, transparent 72%)`,
            filter: 'blur(26px)',
            opacity: enter,
            transform: `translate(${(-tx * 0.35).toFixed(1)}px, ${(-floatY * 0.4).toFixed(1)}px) scale(${(0.92 + enter * 0.12).toFixed(3)})`,
            zIndex: 0,
          }}
        />
      )}

      {/* Mid depth ring for layered parallax */}
      {cutoutEffect === 'layered' && (
        <div
          style={{
            position: 'absolute',
            width: '62%',
            height: '62%',
            borderRadius: '9999px',
            border: `1.5px dashed ${accent}55`,
            opacity: enter * 0.75,
            transform: `translate(${(tx * 0.3).toFixed(1)}px, ${(floatY * 0.35).toFixed(1)}px) rotate(${(progress * 28).toFixed(1)}deg)`,
            zIndex: 1,
          }}
        />
      )}

      {/* Foreground Subject (Assembly or Single Alpha Cutout) */}
      {cutoutEffect === 'assembly' ? (
        <div
          style={{
            position: 'relative',
            width: '100%',
            height: '100%',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 2,
          }}
        >
          {assemblySlices ? (
            assemblySlices.map((partSrc, idx) => {
              const partSpring = spring({
                frame: Math.max(0, frame - idx * 5),
                fps,
                config: { damping: 14, stiffness: 150 },
              });
              const partOffset = (idx % 2 === 0 ? -1 : 1) * interpolate(partSpring, [0, 1], [36, 0]);
              return (
                <Img
                  key={idx}
                  src={partSrc}
                  style={{
                    position: idx === 0 ? 'relative' : 'absolute',
                    maxWidth: '100%',
                    maxHeight: '100%',
                    objectFit: 'contain',
                    opacity: partSpring,
                    transform: `translate(${partOffset.toFixed(1)}px, ${(floatY * 0.5).toFixed(1)}px) scale(${interpolate(partSpring, [0, 1], [0.82, 1]).toFixed(3)})`,
                    filter: alphaFilter,
                  }}
                />
              );
            })
          ) : (
            // 3-band staggered assembly from a single transparent PNG
            [0, 1, 2].map((band) => {
              const bandSpring = spring({
                frame: Math.max(0, frame - band * 4),
                fps,
                config: { damping: 15, stiffness: 145 },
              });
              const topPct = band * 33.33;
              const bottomPct = Math.max(0, 100 - (band + 1) * 33.33);
              const slideX = (band === 1 ? 1 : -1) * interpolate(bandSpring, [0, 1], [44, 0]);
              return (
                <Img
                  key={band}
                  src={src}
                  style={{
                    position: band === 0 ? 'relative' : 'absolute',
                    maxWidth: '100%',
                    maxHeight: '100%',
                    objectFit: 'contain',
                    clipPath: `inset(${topPct.toFixed(2)}% 0% ${bottomPct.toFixed(2)}% 0%)`,
                    opacity: bandSpring,
                    transform: `translate(${slideX.toFixed(1)}px, ${(floatY * 0.5).toFixed(1)}px) scale(${idleBreath.toFixed(4)})`,
                    filter: alphaFilter,
                  }}
                />
              );
            })
          )}
        </div>
      ) : (
        <Img
          src={src}
          style={{
            position: 'relative',
            zIndex: 2,
            maxWidth: '100%',
            maxHeight: '100%',
            objectFit: 'contain',
            opacity: enter,
            transform: `translate(${tx.toFixed(1)}px, ${ty.toFixed(1)}px) scale(${scale.toFixed(4)}) rotate(${rotateDeg.toFixed(2)}deg)`,
            filter: alphaFilter,
          }}
        />
      )}
    </div>
  );
}
