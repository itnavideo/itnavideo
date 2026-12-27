import React from 'react';
import {
  AbsoluteFill,
  Audio,
  Composition,
  Img,
  Loop,
  OffthreadVideo,
  Sequence,
  interpolate,
  spring,
  useCurrentFrame,
  useDelayRender,
  useVideoConfig,
} from '@/services/engine/runtime';

/**
 * Faceless Video 16:9 — Native Chromium Capture Primitives
 * Centralizes frame-driven rendering, media elements, and asset readiness
 * with runtime validation guards at the template boundary.
 */

export const StageFill = AbsoluteFill;
export const VideoComposition = Composition;

export const lerp = interpolate;
export const springMotion = spring;

export const useVideoFrame = useCurrentFrame;
export const useVideoSettings = useVideoConfig;
export const useAssetReadiness = useDelayRender;

export const NativeImg: React.FC<React.ComponentProps<typeof Img>> = ({ src, ...rest }) => {
  if (!src || typeof src !== 'string' || !src.trim()) return null;
  return <Img src={src} {...rest} />;
};

export const NativeVideo: React.FC<React.ComponentProps<typeof OffthreadVideo>> = ({
  src,
  ...rest
}) => {
  if (!src || typeof src !== 'string' || !src.trim()) return null;
  return <OffthreadVideo src={src} {...rest} />;
};

export const NativeAudio: React.FC<React.ComponentProps<typeof Audio>> = ({ src, ...rest }) => {
  if (!src || typeof src !== 'string' || !src.trim()) return null;
  return <Audio src={src} {...rest} />;
};

export const FrameSequence: React.FC<React.ComponentProps<typeof Sequence>> = ({
  from = 0,
  durationInFrames,
  children,
  ...rest
}) => {
  const safeFrom = Number.isFinite(Number(from)) ? Math.round(Number(from)) : 0;
  if (durationInFrames !== undefined) {
    const numDur = Number(durationInFrames);
    if (!Number.isFinite(numDur) || numDur <= 0) return null;
    return (
      <Sequence from={safeFrom} durationInFrames={Math.round(numDur)} {...rest}>
        {children}
      </Sequence>
    );
  }
  return (
    <Sequence from={safeFrom} {...rest}>
      {children}
    </Sequence>
  );
};

export const FrameLoop: React.FC<React.ComponentProps<typeof Loop>> = ({
  durationInFrames,
  children,
  ...rest
}) => {
  const numDur = Number(durationInFrames);
  const safeDur = Number.isFinite(numDur) && numDur > 0 ? Math.max(1, Math.round(numDur)) : 1;
  return (
    <Loop durationInFrames={safeDur} {...rest}>
      {children}
    </Loop>
  );
};
