/**
 * MapFlyover
 *
 * Animated map flyover from Point A to Point B with editable coordinates,
 * location labels, great-circle route arc, and camera tracking along the path.
 * Pure TypeScript Web Mercator + SVG implementation for Remotion 4.0.467
 * (zero WebGL or external tile dependencies on Cloud Run headless Chromium).
 */

import React, { useMemo } from 'react';
import { Easing, interpolate, useCurrentFrame, useVideoConfig } from '@/services/engine/runtime';

export interface MapFlyoverProps {
  origin?: readonly [number, number]; // [lng, lat]
  destination?: readonly [number, number]; // [lng, lat]
  originLabel?: string;
  destinationLabel?: string;
  routeColor?: string;
  lineWidth?: number;
  sceneFrame?: number;
  isDark?: boolean;
  style?: React.CSSProperties;
}

const DEG_TO_RAD = Math.PI / 180;
const RAD_TO_DEG = 180 / Math.PI;

function unwrapLongitude(lng: number, ref: number): number {
  let out = lng;
  while (out - ref > 180) out -= 360;
  while (out - ref < -180) out += 360;
  return out;
}

function projectMercator(lng: number, lat: number): { x: number; y: number } {
  const clampedLat = Math.max(-82, Math.min(82, lat));
  const sin = Math.sin(clampedLat * DEG_TO_RAD);
  return {
    x: (lng + 180) / 360,
    y: 0.5 - Math.log((1 + sin) / (1 - sin)) / (4 * Math.PI),
  };
}

function createGreatCirclePoints(
  start: readonly [number, number],
  end: readonly [number, number],
  segments = 64
): Array<[number, number]> {
  const [lng1, lat1] = start;
  const [lng2, lat2] = end;
  if (Math.abs(lng1 - lng2) < 1e-5 && Math.abs(lat1 - lat2) < 1e-5) {
    return [
      [lng1, lat1],
      [lng1 + 0.01, lat1],
    ];
  }

  const phi1 = lat1 * DEG_TO_RAD;
  const lam1 = lng1 * DEG_TO_RAD;
  const phi2 = lat2 * DEG_TO_RAD;
  const lam2 = lng2 * DEG_TO_RAD;

  const d =
    2 *
    Math.asin(
      Math.sqrt(
        Math.sin((phi2 - phi1) / 2) ** 2 +
          Math.cos(phi1) * Math.cos(phi2) * Math.sin((lam2 - lam1) / 2) ** 2
      )
    );

  if (d < 1e-6) {
    return [
      [lng1, lat1],
      [lng2, lat2],
    ];
  }

  const pts: Array<[number, number]> = [];
  for (let i = 0; i <= segments; i++) {
    const f = i / segments;
    const A = Math.sin((1 - f) * d) / Math.sin(d);
    const B = Math.sin(f * d) / Math.sin(d);
    const x = A * Math.cos(phi1) * Math.cos(lam1) + B * Math.cos(phi2) * Math.cos(lam2);
    const y = A * Math.cos(phi1) * Math.sin(lam1) + B * Math.cos(phi2) * Math.sin(lam2);
    const z = A * Math.sin(phi1) + B * Math.sin(phi2);
    const lat = Math.atan2(z, Math.sqrt(x * x + y * y)) * RAD_TO_DEG;
    const rawLng = Math.atan2(y, x) * RAD_TO_DEG;
    const prevLng = pts.length > 0 ? pts[pts.length - 1][0] : rawLng;
    pts.push([unwrapLongitude(rawLng, prevLng), lat]);
  }
  return pts;
}

export const MapFlyover: React.FC<MapFlyoverProps> = ({
  origin = [-0.1276, 51.5072],
  destination = [139.6917, 35.6895],
  originLabel = 'London',
  destinationLabel = 'Tokyo',
  routeColor = '#EA580C',
  lineWidth = 10,
  sceneFrame,
  isDark = true,
  style,
}) => {
  const globalFrame = useCurrentFrame();
  const { durationInFrames, width, height } = useVideoConfig();
  const frame = sceneFrame !== undefined ? sceneFrame : globalFrame;

  const routeData = useMemo(() => {
    const geoPoints = createGreatCirclePoints(origin, destination, 64);
    const mercPts = geoPoints.map(([lng, lat]) => projectMercator(lng, lat));
    const minX = Math.min(...mercPts.map((p) => p.x));
    const maxX = Math.max(...mercPts.map((p) => p.x));
    const minY = Math.min(...mercPts.map((p) => p.y));
    const maxY = Math.max(...mercPts.map((p) => p.y));
    const spanX = Math.max(0.02, maxX - minX);
    const spanY = Math.max(0.02, maxY - minY);

    const plateWidth = Math.round(width * 1.8);
    const plateHeight = Math.round(height * 1.8);
    const scale = Math.min((plateWidth * 0.65) / spanX, (plateHeight * 0.65) / spanY);
    const midX = (minX + maxX) / 2;
    const midY = (minY + maxY) / 2;

    const projected = mercPts.map((m) => ({
      x: (m.x - midX) * scale + plateWidth / 2,
      y: (m.y - midY) * scale + plateHeight / 2,
    }));

    let cum = 0;
    const withDist: Array<{ x: number; y: number; dist: number }> = [];
    for (let i = 0; i < projected.length; i++) {
      const pt = projected[i];
      if (i > 0) {
        cum += Math.hypot(pt.x - projected[i - 1].x, pt.y - projected[i - 1].y);
      }
      withDist.push({ ...pt, dist: cum });
    }

    const pathD = withDist
      .map((p, idx) => `${idx === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
      .join(' ');

    return {
      plateWidth,
      plateHeight,
      points: withDist,
      totalDist: cum || 1,
      pathD,
      start: withDist[0],
      end: withDist[withDist.length - 1],
    };
  }, [origin, destination, width, height]);

  const travelEnd = Math.max(24, Math.min(durationInFrames - 20, Math.round(durationInFrames * 0.72)));
  const travelProgress = interpolate(frame, [0, travelEnd], [0, 1], {
    easing: Easing.inOut(Easing.quad),
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  const targetDist = routeData.totalDist * travelProgress;
  const idx = routeData.points.findIndex((p) => p.dist >= targetDist);
  const nextIdx = idx === -1 ? routeData.points.length - 1 : Math.max(1, idx);
  const pPrev = routeData.points[nextIdx - 1];
  const pNext = routeData.points[nextIdx];
  const segT =
    pNext.dist === pPrev.dist ? 0 : (targetDist - pPrev.dist) / (pNext.dist - pPrev.dist);
  const currentPoint = {
    x: interpolate(segT, [0, 1], [pPrev.x, pNext.x]),
    y: interpolate(segT, [0, 1], [pPrev.y, pNext.y]),
  };

  const originLabelOpacity = interpolate(frame, [0, 16], [1, 0.35], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const destLabelOpacity = interpolate(frame, [travelEnd - 6, travelEnd + 10], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const destScale = interpolate(frame, [travelEnd - 4, travelEnd + 10], [0.4, 1], {
    easing: Easing.out(Easing.back(1.6)),
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  const plateTransform = `translate(${width / 2 - currentPoint.x}px, ${height / 2 - currentPoint.y}px)`;
  const markerRadius = Math.max(12, lineWidth * 1.15);

  const bgColor = isDark ? '#0B1220' : '#E2E8F0';
  const gridColor = isDark ? 'rgba(148, 163, 184, 0.14)' : 'rgba(15, 23, 42, 0.12)';
  const labelBg = isDark ? 'rgba(15, 23, 42, 0.85)' : 'rgba(255, 255, 255, 0.92)';
  const labelColor = isDark ? '#F8FAFC' : '#0F172A';

  return (
    <div
      style={{
        position: 'relative',
        width: '100%',
        height: '100%',
        overflow: 'hidden',
        backgroundColor: bgColor,
        ...style,
      }}
    >
      <svg
        width={routeData.plateWidth}
        height={routeData.plateHeight}
        viewBox={`0 0 ${routeData.plateWidth} ${routeData.plateHeight}`}
        style={{
          position: 'absolute',
          transform: plateTransform,
          transformOrigin: '0 0',
          willChange: 'transform',
        }}
      >
        <defs>
          <pattern id="map-flyover-grid" width="80" height="80" patternUnits="userSpaceOnUse">
            <path d="M 80 0 L 0 0 0 80" fill="none" stroke={gridColor} strokeWidth="1" />
          </pattern>
        </defs>
        <rect width={routeData.plateWidth} height={routeData.plateHeight} fill="url(#map-flyover-grid)" />

        {/* Subtle Route Shadow */}
        <path
          d={routeData.pathD}
          fill="none"
          pathLength={1}
          stroke="rgba(0,0,0,0.28)"
          strokeDasharray={1}
          strokeDashoffset={1 - travelProgress}
          strokeLinecap="round"
          strokeWidth={lineWidth + 4}
        />

        {/* Animated Route Path */}
        <path
          d={routeData.pathD}
          fill="none"
          pathLength={1}
          stroke={routeColor}
          strokeDasharray={1}
          strokeDashoffset={1 - travelProgress}
          strokeLinecap="round"
          strokeWidth={lineWidth}
        />

        {/* Origin Marker & Label */}
        <circle cx={routeData.start.x} cy={routeData.start.y} r={markerRadius} fill={routeColor} />
        <circle cx={routeData.start.x} cy={routeData.start.y} r={markerRadius * 0.35} fill="#FFFFFF" />
        <g opacity={originLabelOpacity} transform={`translate(${routeData.start.x}, ${routeData.start.y + markerRadius + 28})`}>
          <rect x={-90} y={-20} width={180} height={32} rx={8} fill={labelBg} />
          <text x={0} y={2} textAnchor="middle" fill={labelColor} fontSize={18} fontWeight={700} fontFamily="Inter, sans-serif">
            {originLabel}
          </text>
        </g>

        {/* Destination Marker & Label */}
        <g transform={`translate(${routeData.end.x}, ${routeData.end.y}) scale(${destScale})`}>
          <circle cx={0} cy={0} r={markerRadius} fill={routeColor} />
          <circle cx={0} cy={0} r={markerRadius * 0.35} fill="#FFFFFF" />
        </g>
        <g opacity={destLabelOpacity} transform={`translate(${routeData.end.x}, ${routeData.end.y + markerRadius + 28})`}>
          <rect x={-90} y={-20} width={180} height={32} rx={8} fill={labelBg} />
          <text x={0} y={2} textAnchor="middle" fill={labelColor} fontSize={18} fontWeight={700} fontFamily="Inter, sans-serif">
            {destinationLabel}
          </text>
        </g>
      </svg>
    </div>
  );
};
