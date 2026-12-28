/**
 * RotatingGlobe
 *
 * 3D orthographic globe rotating around its vertical axis with editable
 * speed, starting longitude, and directional sphere shading.
 * Pure TypeScript + SVG orthographic projection (zero WebGL overhead on Cloud Run).
 */

import React, { useId, useMemo } from 'react';
import { useCurrentFrame, useVideoConfig } from '@/services/engine/runtime';

export interface RotatingGlobeProps {
  speed?: number; // degrees per second multiplier (default 1 = 24 deg/sec)
  initialLongitude?: number; // starting longitude in degrees
  shadingIntensity?: number; // 0 to 1
  accentColor?: string;
  size?: number;
  sceneFrame?: number;
  isDark?: boolean;
  style?: React.CSSProperties;
}

const DEG_TO_RAD = Math.PI / 180;

// Simplified continent outlines [lng, lat] for crisp vector landmass silhouettes
const CONTINENT_POLYGONS: Array<Array<[number, number]>> = [
  // North America
  [[-165, 62], [-140, 68], [-95, 70], [-62, 52], [-75, 35], [-82, 25], [-96, 18], [-112, 28], [-125, 48], [-152, 58]],
  // South America
  [[-80, 10], [-62, 10], [-36, -6], [-40, -22], [-58, -38], [-68, -54], [-74, -44], [-76, -15]],
  // Europe + Africa
  [[-10, 36], [5, 44], [25, 58], [45, 62], [58, 52], [38, 36], [34, 30], [48, 12], [40, -10], [28, -34], [15, -32], [8, 4], [-16, 14], [-8, 34]],
  // Asia
  [[42, 42], [65, 58], [105, 72], [155, 66], [142, 46], [122, 34], [108, 16], [96, 18], [78, 8], [62, 24], [46, 30]],
  // Australia
  [[114, -22], [132, -12], [146, -18], [152, -32], [138, -38], [116, -34]],
];

function projectOrtho(lngDeg: number, latDeg: number, rotLngDeg: number, radius: number, cx: number, cy: number) {
  const lam = (lngDeg - rotLngDeg) * DEG_TO_RAD;
  const phi = latDeg * DEG_TO_RAD;
  const cosPhi = Math.cos(phi);
  const z = cosPhi * Math.cos(lam);
  const x = cx + radius * cosPhi * Math.sin(lam);
  const y = cy - radius * Math.sin(phi);
  return { x, y, visible: z >= 0, z };
}

export const RotatingGlobe: React.FC<RotatingGlobeProps> = ({
  speed = 1,
  initialLongitude = -20,
  shadingIntensity = 0.75,
  accentColor = '#EA580C',
  size = 520,
  sceneFrame,
  isDark = true,
  style,
}) => {
  const globalFrame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const frame = sceneFrame !== undefined ? sceneFrame : globalFrame;
  const uid = useId().replaceAll(':', '');

  const rotLng = initialLongitude + (frame / Math.max(1, fps)) * 24 * speed;
  const radius = size * 0.42;
  const cx = size / 2;
  const cy = size / 2;
  const clampedShade = Math.max(0, Math.min(1, shadingIntensity));

  const meridianPaths = useMemo(() => {
    const paths: string[] = [];
    for (let lng = -180; lng < 180; lng += 30) {
      let d = '';
      let penDown = false;
      for (let lat = -85; lat <= 85; lat += 5) {
        const pt = projectOrtho(lng, lat, rotLng, radius, cx, cy);
        if (pt.visible) {
          d += `${penDown ? 'L' : 'M'} ${pt.x.toFixed(1)} ${pt.y.toFixed(1)} `;
          penDown = true;
        } else {
          penDown = false;
        }
      }
      if (d) paths.push(d.trim());
    }
    return paths;
  }, [rotLng, radius, cx, cy]);

  const parallelPaths = useMemo(() => {
    const paths: string[] = [];
    for (let lat = -60; lat <= 60; lat += 30) {
      let d = '';
      let penDown = false;
      for (let lng = -180; lng <= 180; lng += 6) {
        const pt = projectOrtho(lng, lat, rotLng, radius, cx, cy);
        if (pt.visible) {
          d += `${penDown ? 'L' : 'M'} ${pt.x.toFixed(1)} ${pt.y.toFixed(1)} `;
          penDown = true;
        } else {
          penDown = false;
        }
      }
      if (d) paths.push(d.trim());
    }
    return paths;
  }, [rotLng, radius, cx, cy]);

  const landPaths = useMemo(() => {
    return CONTINENT_POLYGONS.map((poly) => {
      const visiblePts = poly
        .map(([lng, lat]) => projectOrtho(lng, lat, rotLng, radius, cx, cy))
        .filter((p) => p.visible);
      if (visiblePts.length < 3) return null;
      return visiblePts
        .map((p, idx) => `${idx === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
        .join(' ') + ' Z';
    }).filter((d): d is string => Boolean(d));
  }, [rotLng, radius, cx, cy]);

  const oceanBase = isDark ? '#0F172A' : '#E0F2FE';
  const gridStroke = isDark ? 'rgba(148,163,184,0.28)' : 'rgba(15,23,42,0.18)';
  const landFill = accentColor;

  return (
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        width: size,
        height: size,
        ...style,
      }}
    >
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
        <defs>
          <clipPath id={`globe-clip-${uid}`}>
            <circle cx={cx} cy={cy} r={radius} />
          </clipPath>
          <radialGradient id={`globe-shade-${uid}`} cx="34%" cy="32%" r="72%">
            <stop offset="0%" stopColor="rgba(255,255,255,0.22)" />
            <stop offset="55%" stopColor="rgba(0,0,0,0)" />
            <stop offset="100%" stopColor={`rgba(0,0,0,${(0.68 * clampedShade).toFixed(2)})`} />
          </radialGradient>
        </defs>

        {/* Sphere Base */}
        <circle cx={cx} cy={cy} r={radius} fill={oceanBase} />

        {/* Clipped Graticule + Continents */}
        <g clipPath={`url(#globe-clip-${uid})`}>
          {meridianPaths.map((d, i) => (
            <path key={`m-${i}`} d={d} fill="none" stroke={gridStroke} strokeWidth={1.25} />
          ))}
          {parallelPaths.map((d, i) => (
            <path key={`p-${i}`} d={d} fill="none" stroke={gridStroke} strokeWidth={1.25} />
          ))}
          {landPaths.map((d, i) => (
            <path key={`l-${i}`} d={d} fill={landFill} fillOpacity={0.82} stroke={landFill} strokeWidth={1.5} />
          ))}
        </g>

        {/* Directional 3D Sphere Shading + Crisp Rim */}
        <circle
          cx={cx}
          cy={cy}
          r={radius}
          fill={`url(#globe-shade-${uid})`}
          stroke={isDark ? 'rgba(248,250,252,0.22)' : 'rgba(15,23,42,0.18)'}
          strokeWidth={2}
        />
      </svg>
    </div>
  );
};
