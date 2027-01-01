'use client';

import React, { useEffect, useRef, useState } from 'react';
import { Pause, Play, RotateCcw } from 'lucide-react';
import { EngineContext } from '@/services/engine/runtime';

export interface NativeLivePlayerProps {
  component: React.ComponentType<any>;
  inputProps?: Record<string, unknown>;
  durationInFrames?: number;
  fps?: number;
  compositionWidth?: number;
  compositionHeight?: number;
  initialFrame?: number;
  autoPlay?: boolean;
  loop?: boolean;
  controls?: boolean;
  className?: string;
  style?: React.CSSProperties;
  acknowledgeRemotionLicense?: boolean;
}

export const NativeLivePlayer: React.FC<NativeLivePlayerProps> = ({
  component: Component,
  inputProps = {},
  durationInFrames = 180,
  fps = 30,
  compositionWidth = 1920,
  compositionHeight = 1080,
  initialFrame = 0,
  autoPlay = true,
  loop = true,
  controls = true,
  className = 'w-full h-full',
  style,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(0.4);
  const [frame, setFrame] = useState(initialFrame);
  const [playing, setPlaying] = useState(autoPlay);

  useEffect(() => {
    setFrame(initialFrame);
    setPlaying(autoPlay);
  }, [initialFrame, autoPlay, Component, JSON.stringify(inputProps)]);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const updateScale = () => {
      const w = el.clientWidth;
      const h = el.clientHeight;
      if (w > 0 && h > 0) {
        setScale(Math.min(w / compositionWidth, h / compositionHeight));
      }
    };
    updateScale();
    const ro = new ResizeObserver(updateScale);
    ro.observe(el);
    return () => ro.disconnect();
  }, [compositionWidth, compositionHeight]);

  useEffect(() => {
    if (!playing) return;
    let rafId = 0;
    let lastTime = performance.now();
    const frameDurationMs = 1000 / fps;

    const tick = (now: number) => {
      const elapsed = now - lastTime;
      if (elapsed >= frameDurationMs) {
        const steps = Math.floor(elapsed / frameDurationMs);
        lastTime = now - (elapsed % frameDurationMs);
        setFrame((prev) => {
          const next = prev + steps;
          if (next >= durationInFrames) {
            if (loop) return 0;
            setPlaying(false);
            return durationInFrames - 1;
          }
          return next;
        });
      }
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [playing, fps, durationInFrames, loop]);

  return (
    <div ref={containerRef} style={style} className={`relative overflow-hidden select-none ${className}`}>
      <div
        style={{
          width: compositionWidth,
          height: compositionHeight,
          transform: `translate(-50%, -50%) scale(${scale})`,
          transformOrigin: 'center center',
          position: 'absolute',
          top: '50%',
          left: '50%',
        }}
      >
        <EngineContext.Provider
          value={{
            frame,
            fps,
            width: compositionWidth,
            height: compositionHeight,
            durationInFrames,
            offsetFrame: 0,
          }}
        >
          <Component {...inputProps} />
        </EngineContext.Provider>
      </div>

      {controls && (
        <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between gap-2 pointer-events-none">
          <div className="flex items-center gap-1.5 pointer-events-auto rounded-lg bg-black/70 backdrop-blur-md border border-white/10 px-2.5 py-1.5">
            <button
              type="button"
              onClick={() => setPlaying((p) => !p)}
              className="text-white hover:text-orange-400 transition cursor-pointer"
              title={playing ? 'Pause' : 'Play'}
            >
              {playing ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
            </button>
            <button
              type="button"
              onClick={() => {
                setFrame(0);
                setPlaying(true);
              }}
              className="text-zinc-300 hover:text-white transition cursor-pointer"
              title="Restart"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
            <span className="text-[11px] font-mono text-zinc-300 ml-1">
              {frame}/{durationInFrames}
            </span>
          </div>
        </div>
      )}
    </div>
  );
};
