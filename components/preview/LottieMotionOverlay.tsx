"use client";

/**
 * Pure `lottie-web` Overlay Player (Zero Remotion Dependency)
 *
 * Loads After Effects Lottie `.json` animations directly via `lottie-web`
 * so organic, hand-crafted motion graphics layer cleanly over Canvas/FFmpeg scenes.
 */

import React, { useEffect, useRef } from "react";
import lottie, { type AnimationItem } from "lottie-web";

export interface LottieMotionOverlayProps {
  animationData?: Record<string, unknown>;
  path?: string;
  loop?: boolean;
  autoplay?: boolean;
  className?: string;
}

export function LottieMotionOverlay({
  animationData,
  path,
  loop = true,
  autoplay = true,
  className = "",
}: LottieMotionOverlayProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const el = containerRef.current;
    if (!el || (!animationData && !path)) return;

    const anim: AnimationItem = lottie.loadAnimation({
      container: el,
      renderer: "canvas",
      loop,
      autoplay,
      ...(animationData ? { animationData } : { path }),
    });

    return () => {
      anim.destroy();
    };
  }, [animationData, path, loop, autoplay]);

  return <div ref={containerRef} className={`pointer-events-none ${className}`} />;
}

