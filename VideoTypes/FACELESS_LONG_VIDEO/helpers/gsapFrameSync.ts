import { useEffect, useRef } from 'react';
import gsap from 'gsap';

/**
 * Deterministic frame-by-frame GSAP timeline hook for Chromium + FFmpeg rendering.
 *
 * Always creates a paused GSAP timeline and scrubs `.progress(p)` synchronously
 * from `sceneFrame`, ensuring identical pixels across preview and multi-worker MP4 exports.
 */
export function useGsapFrameProgress(
  buildTimeline: (tl: gsap.core.Timeline) => void,
  sceneFrame: number,
  durationInFrames: number,
  deps: React.DependencyList = []
): void {
  const tlRef = useRef<gsap.core.Timeline | null>(null);

  useEffect(() => {
    const tl = gsap.timeline({ paused: true });
    buildTimeline(tl);
    tlRef.current = tl;
    return () => {
      tl.kill();
      tlRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);

  const safeDur = Math.max(1, Number(durationInFrames) || 1);
  const progress = Math.max(0, Math.min(1, (Number(sceneFrame) || 0) / safeDur));
  if (tlRef.current) {
    tlRef.current.progress(progress);
  }
}

