import React, { useEffect, useRef } from 'react';
import lottie, { type AnimationItem } from 'lottie-web';
import { useFrame, useVideoInfo } from './runtime';

export type LottieAnimationData = Record<string, unknown>;

export const Lottie: React.FC<{
  animationData: LottieAnimationData;
  style?: React.CSSProperties;
  className?: string;
  loop?: boolean;
  playbackRate?: number;
}> = ({ animationData, style, className, loop = true, playbackRate = 1 }) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const animRef = useRef<AnimationItem | null>(null);
  const frame = useFrame();
  const { fps } = useVideoInfo();

  useEffect(() => {
    if (!containerRef.current) return;
    const anim = lottie.loadAnimation({
      container: containerRef.current,
      renderer: 'svg',
      loop: false,
      autoplay: false,
      animationData,
    });
    animRef.current = anim;
    return () => {
      anim.destroy();
      animRef.current = null;
    };
  }, [animationData]);

  useEffect(() => {
    const anim = animRef.current;
    if (!anim || !anim.totalFrames) return;
    const animFps = anim.frameRate || fps || 30;
    const targetFrame = (frame / (fps || 30)) * animFps * playbackRate;
    const clamped = loop
      ? ((targetFrame % anim.totalFrames) + anim.totalFrames) % anim.totalFrames
      : Math.min(anim.totalFrames - 1, Math.max(0, targetFrame));
    anim.goToAndStop(clamped, true);
  }, [frame, fps, loop, playbackRate]);

  return <div ref={containerRef} className={className} style={style} />;
};

