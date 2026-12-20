'use client';

import React, { forwardRef, useImperativeHandle } from 'react';
import { Film } from 'lucide-react';

export interface PlayerRef {
  play: () => void;
  pause: () => void;
  toggle: () => void;
  seekTo: (frame: number) => void;
  getCurrentFrame: () => number;
  isPlaying: () => boolean;
  addEventListener: (event: string, cb: (e: any) => void) => void;
  removeEventListener: (event: string, cb: (e: any) => void) => void;
}

export interface PreviewPlayerProps {
  component?: React.ComponentType<any>;
  inputProps?: Record<string, unknown>;
  durationInFrames?: number;
  compositionWidth?: number;
  compositionHeight?: number;
  fps?: number;
  initialFrame?: number;
  renderLoading?: () => React.ReactNode;
  clickToPlay?: boolean;
  spaceKeyToPlayOrPause?: boolean;
  style?: React.CSSProperties;
  className?: string;
  controls?: boolean;
  loop?: boolean;
  autoPlay?: boolean;
  acknowledgeRemotionLicense?: boolean;
}

export const PreviewComingSoon = forwardRef<PlayerRef, PreviewPlayerProps>(
  function PreviewComingSoon({ compositionWidth = 1920, compositionHeight = 1080, style, className }, ref) {
    useImperativeHandle(ref, () => ({
      play: () => {},
      pause: () => {},
      toggle: () => {},
      seekTo: () => {},
      getCurrentFrame: () => 0,
      isPlaying: () => false,
      addEventListener: () => {},
      removeEventListener: () => {},
    }));

    const isPortrait = compositionHeight > compositionWidth;

    return (
      <div
        className={`flex flex-col items-center justify-center rounded-2xl border border-slate-700/70 bg-slate-900/90 text-slate-200 p-6 text-center ${className || ''}`}
        style={{
          aspectRatio: `${compositionWidth} / ${compositionHeight}`,
          minHeight: isPortrait ? 280 : 200,
          ...style,
        }}
      >
        <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-xl bg-slate-800 border border-slate-700 text-orange-400">
          <Film className="h-6 w-6" />
        </div>
        <p className="text-sm font-semibold text-white">Preview coming soon</p>
        <p className="mt-1 max-w-xs text-xs text-slate-400">
          Configure your background, font, and options, then generate to render and download the final MP4.
        </p>
      </div>
    );
  }
);

export const Player = PreviewComingSoon;

