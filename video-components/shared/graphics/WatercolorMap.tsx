/**
 * WatercolorMap
 *
 * Hand-drawn watercolor map journey between two editable coordinates,
 * with animated Lora pill labels, white-haloed markers, and quadratic route arc.
 * Adapted for Remotion 4.0.467.
 */

import React from 'react';
import {
  AbsoluteFill,
  Easing,
  Img,
  interpolate,
  useCurrentFrame,
  useVideoConfig,
} from '@/services/engine/runtime';

const TILE_SIZE = 256;
const TILE_BASE_URL = 'https://watercolormaps.collection.cooperhewitt.org/tile/watercolor';

export type WatercolorCoordinates = readonly [longitude: number, latitude: number];

export interface WatercolorMapProps {
  origin?: WatercolorCoordinates;
  destination?: WatercolorCoordinates;
  originLabel?: string;
  destinationLabel?: string;
  routeColor?: string;
  routeWidth?: number;
  sceneFrame?: number;
  style?: React.CSSProperties;
}

function getZoom(origin: WatercolorCoordinates, destination: WatercolorCoordinates): number {
  const longitudeDelta =
    ((((destination[0] - origin[0] + 540) % 360) + 360) % 360) - 180;
  const latitudeDelta = destination[1] - origin[1];
  const distanceInDegrees = Math.hypot(longitudeDelta, latitudeDelta);
  const preferredDistanceInTiles = 1920 / TILE_SIZE;
  const degreesPerTile = Math.max(0.01, distanceInDegrees) / preferredDistanceInTiles;
  let closestZoom = 2;
  let closestDifference = Infinity;

  for (let zoom = 1; zoom <= 14; zoom++) {
    const difference = Math.abs(360 / 2 ** zoom - degreesPerTile);
    if (difference < closestDifference) {
      closestDifference = difference;
      closestZoom = zoom;
    }
  }
  return closestZoom;
}

function projectCoordinates(coordinates: WatercolorCoordinates, zoom: number) {
  const worldSize = TILE_SIZE * 2 ** zoom;
  const latitude = Math.max(-85.05112, Math.min(85.05112, coordinates[1]));
  const latitudeRadians = (latitude * Math.PI) / 180;

  return {
    x: ((coordinates[0] + 180) / 360) * worldSize,
    y:
      (0.5 -
        Math.log(Math.tan(Math.PI / 4 + latitudeRadians / 2)) / (2 * Math.PI)) *
      worldSize,
  };
}

function getTiles({
  centerX,
  centerY,
  height,
  width,
  zoom,
}: {
  centerX: number;
  centerY: number;
  height: number;
  width: number;
  zoom: number;
}) {
  const tileCount = 2 ** zoom;
  const viewportLeft = centerX - width / 2;
  const viewportTop = centerY - height / 2;
  const firstColumn = Math.floor(viewportLeft / TILE_SIZE);
  const lastColumn = Math.floor((viewportLeft + width) / TILE_SIZE);
  const firstRow = Math.max(0, Math.floor(viewportTop / TILE_SIZE));
  const lastRow = Math.min(tileCount - 1, Math.floor((viewportTop + height) / TILE_SIZE));
  const tiles: Array<{ key: string; left: number; src: string; top: number }> = [];

  for (let column = firstColumn; column <= lastColumn; column++) {
    const wrappedColumn = ((column % tileCount) + tileCount) % tileCount;
    for (let row = firstRow; row <= lastRow; row++) {
      tiles.push({
        key: `${zoom}/${column}/${row}`,
        left: column * TILE_SIZE - viewportLeft,
        src: `${TILE_BASE_URL}/${zoom}/${wrappedColumn}/${row}.jpg`,
        top: row * TILE_SIZE - viewportTop,
      });
    }
  }
  return tiles;
}

export const WatercolorMap: React.FC<WatercolorMapProps> = ({
  origin = [-118.2437, 34.0522],
  destination = [8.5417, 47.3769],
  originLabel = 'Los Angeles',
  destinationLabel = 'Zurich',
  routeColor = '#EA580C',
  routeWidth = 16,
  sceneFrame,
  style,
}) => {
  const globalFrame = useCurrentFrame();
  const { durationInFrames, height, width } = useVideoConfig();
  const frame = sceneFrame !== undefined ? sceneFrame : globalFrame;

  const zoom = getZoom(origin, destination);
  const worldSize = TILE_SIZE * 2 ** zoom;
  const projectedOrigin = projectCoordinates(origin, zoom);
  const projectedDestination = projectCoordinates(destination, zoom);
  let destinationX = projectedDestination.x;

  while (destinationX - projectedOrigin.x > worldSize / 2) {
    destinationX -= worldSize;
  }
  while (destinationX - projectedOrigin.x < -worldSize / 2) {
    destinationX += worldSize;
  }

  const travelStart = Math.round(durationInFrames * 0.15);
  const travelEnd = Math.max(travelStart + 18, Math.round(durationInFrames * 0.7));
  const travelProgress = interpolate(frame, [travelStart, travelEnd], [0, 1], {
    easing: Easing.inOut(Easing.cubic),
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  const centerX = interpolate(travelProgress, [0, 1], [projectedOrigin.x, destinationX]);
  const interpolatedCenterY = interpolate(
    travelProgress,
    [0, 1],
    [projectedOrigin.y, projectedDestination.y]
  );
  const centerY = Math.max(height / 2, Math.min(worldSize - height / 2, interpolatedCenterY));
  const originX = projectedOrigin.x - centerX + width / 2;
  const originY = projectedOrigin.y - centerY + height / 2;
  const destinationScreenX = destinationX - centerX + width / 2;
  const destinationScreenY = projectedDestination.y - centerY + height / 2;

  const routeDistance = Math.hypot(destinationScreenX - originX, destinationScreenY - originY);
  const routeArcHeight = Math.min(400, height * 0.37, routeDistance * 0.35);
  const routePath = `M ${originX} ${originY} Q ${(originX + destinationScreenX) / 2} ${(originY + destinationScreenY) / 2 - routeArcHeight} ${destinationScreenX} ${destinationScreenY}`;
  const tiles = getTiles({ centerX, centerY, height, width, zoom });

  const originLabelIsAbove =
    originY > 120 && (originY > height - 120 || origin[1] > destination[1]);
  const destinationLabelIsAbove =
    destinationScreenY > 120 &&
    (destinationScreenY > height - 120 || destination[1] >= origin[1]);

  const destMarkerScale = interpolate(frame, [travelEnd - 2, travelEnd + 12], [0, 1], {
    easing: Easing.out(Easing.back(1.6)),
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const originLabelOpacity = interpolate(frame, [travelStart, travelStart + 14], [1, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const destLabelOpacity = interpolate(frame, [travelEnd - 2, travelEnd + 10], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  return (
    <AbsoluteFill
      style={{
        backgroundColor: '#FAF6F2',
        overflow: 'hidden',
        ...style,
      }}
    >
      {tiles.map((tile) => (
        <Img
          key={tile.key}
          src={tile.src}
          onError={(e) => {
            (e.currentTarget as HTMLImageElement).style.display = 'none';
          }}
          style={{
            height: TILE_SIZE + 1,
            left: tile.left,
            maxWidth: 'none',
            position: 'absolute',
            top: tile.top,
            width: TILE_SIZE + 1,
          }}
        />
      ))}

      <svg
        viewBox={`0 0 ${width} ${height}`}
        style={{
          height,
          inset: 0,
          overflow: 'visible',
          position: 'absolute',
          width,
        }}
      >
        <path
          d={routePath}
          fill="none"
          pathLength={1}
          stroke="#FFFFFF"
          strokeDasharray={1}
          strokeDashoffset={1 - travelProgress}
          strokeLinecap="round"
          strokeWidth={routeWidth + 20}
        />
        <path
          d={routePath}
          fill="none"
          pathLength={1}
          stroke={routeColor}
          strokeDasharray={1}
          strokeDashoffset={1 - travelProgress}
          strokeLinecap="round"
          strokeWidth={routeWidth}
        />
      </svg>

      {/* Origin Marker */}
      <div
        style={{
          left: originX,
          position: 'absolute',
          top: originY,
          transform: 'translate(-50%, -50%)',
        }}
      >
        <div
          style={{
            backgroundColor: routeColor,
            border: '10px solid #FFFFFF',
            borderRadius: '50%',
            boxSizing: 'border-box',
            height: 52,
            width: 52,
          }}
        />
      </div>

      {/* Destination Marker */}
      <div
        style={{
          left: destinationScreenX,
          position: 'absolute',
          top: destinationScreenY,
          transform: `translate(-50%, -50%) scale(${destMarkerScale})`,
        }}
      >
        <div
          style={{
            backgroundColor: routeColor,
            border: '10px solid #FFFFFF',
            borderRadius: '50%',
            boxSizing: 'border-box',
            height: 52,
            width: 52,
          }}
        />
      </div>

      {/* Origin Label */}
      <div
        style={{
          left: originX,
          position: 'absolute',
          top: originY,
          transform: `translate(-50%, ${originLabelIsAbove ? '-145%' : '45%'})`,
          opacity: originLabelOpacity,
        }}
      >
        <div
          style={{
            backgroundColor: '#FFFFFF',
            borderRadius: 32,
            boxShadow: '0 8px 28px rgba(15, 23, 42, 0.16)',
            color: '#182026',
            fontFamily: 'Lora, Georgia, serif',
            fontSize: 38,
            fontWeight: 700,
            padding: '12px 32px',
            whiteSpace: 'nowrap',
          }}
        >
          {originLabel}
        </div>
      </div>

      {/* Destination Label */}
      <div
        style={{
          left: destinationScreenX,
          position: 'absolute',
          top: destinationScreenY,
          transform: `translate(-50%, ${destinationLabelIsAbove ? '-145%' : '45%'})`,
          opacity: destLabelOpacity,
        }}
      >
        <div
          style={{
            backgroundColor: '#FFFFFF',
            borderRadius: 32,
            boxShadow: '0 8px 28px rgba(15, 23, 42, 0.16)',
            color: '#182026',
            fontFamily: 'Lora, Georgia, serif',
            fontSize: 38,
            fontWeight: 700,
            padding: '12px 32px',
            whiteSpace: 'nowrap',
          }}
        >
          {destinationLabel}
        </div>
      </div>

      <div
        style={{
          backgroundColor: 'rgba(255, 255, 255, 0.82)',
          borderRadius: 4,
          bottom: 8,
          color: '#182026',
          fontFamily: 'sans-serif',
          fontSize: 12,
          padding: '3px 6px',
          position: 'absolute',
          right: 8,
        }}
      >
        Map tiles by Stamen Design, under CC BY 3.0 · Data by OpenStreetMap, under CC BY-SA
      </div>
    </AbsoluteFill>
  );
};
