import React from 'react';
import {
  AbsoluteFill,
  Audio,
  Composition,
  Series,
  useVideoConfig,
} from '@/services/engine/runtime';
import { BrandWatermark } from '../components/BrandWatermark';
import {
  SmartScreenRecording,
} from '@/video-components/shared/SmartScreenRecording';
import type {
  RecordingSourceDevice,
  ScreenRecordingCategory,
  ScreenSegmentRange,
  ScreenTreatmentProfile,
  SmartZoomKeyframe,
} from '../../services/ai/screenRecordingCleaner';
import type { AspectRatio } from '@/video-components/core/types';

export interface ScreenRecordingClipInput {
  src: string;
  title?: string;
  durationSec?: number;
  sourceDevice?: RecordingSourceDevice;
  frameStyle?: ScreenTreatmentProfile['frameStyle'];
  keepRanges?: Array<Pick<ScreenSegmentRange, 'startSec' | 'endSec'>>;
  zoomKeyframes?: SmartZoomKeyframe[];
}

export interface ScreenRecordingProps {
  title?: string;
  topic?: string;
  category?: ScreenRecordingCategory;
  aspectRatio?: AspectRatio;
  clips?: ScreenRecordingClipInput[];
  mediaSrc?: string;
  bgmUrl?: string;
  bgmVolume?: number;
  watermark?: boolean;
}

const DEFAULT_DURATION_SEC = 10;

export const ScreenRecordingTemplate: React.FC<ScreenRecordingProps> = ({
  title = 'Screen Recording Tutorial',
  aspectRatio,
  clips = [],
  mediaSrc,
  bgmUrl,
  bgmVolume = 0.1,
  watermark = false,
}) => {
  const { fps, width, height, durationInFrames } = useVideoConfig();
  const targetRatio: AspectRatio =
    aspectRatio || (height > width ? '9:16' : '16:9');

  const resolvedClips: ScreenRecordingClipInput[] =
    clips.length > 0
      ? clips
      : mediaSrc
        ? [{ src: mediaSrc, title, durationSec: durationInFrames / fps }]
        : [];

  return (
    <AbsoluteFill
      style={{
        backgroundColor: targetRatio === '16:9' ? '#0B0E17' : '#09090B',
        padding: targetRatio === '9:16' ? '28px 20px' : '32px 48px',
        boxSizing: 'border-box',
      }}
    >
      {/* Subtle studio dot-grid & warm ambient glow for 16:9 framing (9:16 untouched) */}
      {targetRatio === '16:9' && (
        <>
          <div
            style={{
              position: 'absolute',
              inset: 0,
              backgroundImage: 'radial-gradient(circle, rgba(255,255,255,0.06) 1.25px, transparent 1.25px)',
              backgroundSize: '36px 36px',
              pointerEvents: 'none',
            }}
          />
          <div
            style={{
              position: 'absolute',
              top: '8%',
              left: '50%',
              transform: 'translateX(-50%)',
              width: '1400px',
              height: '680px',
              borderRadius: '50%',
              background: 'radial-gradient(circle, rgba(234,88,12,0.12) 0%, transparent 70%)',
              pointerEvents: 'none',
            }}
          />
        </>
      )}

      {bgmUrl ? <Audio src={bgmUrl} volume={bgmVolume} loop /> : null}

      <div
        style={{
          width: '100%',
          height: '100%',
          position: 'relative',
          ...(targetRatio === '16:9'
            ? {
                borderRadius: '20px',
                overflow: 'hidden',
                border: '1px solid rgba(255, 255, 255, 0.14)',
                boxShadow: '0 28px 64px -16px rgba(0, 0, 0, 0.72)',
              }
            : {}),
        }}
      >
        {resolvedClips.length > 0 ? (
          <Series>
            {resolvedClips.map((clip, idx) => {
              const keptSec =
                clip.keepRanges && clip.keepRanges.length > 0
                  ? clip.keepRanges.reduce(
                      (s, r) => s + Math.max(0.5, r.endSec - r.startSec),
                      0
                    )
                  : clip.durationSec || DEFAULT_DURATION_SEC;
              const frames = Math.max(30, Math.round(keptSec * fps));
              return (
                <Series.Sequence key={`${clip.src}-${idx}`} durationInFrames={frames}>
                  <SmartScreenRecording
                    src={clip.src}
                    title={clip.title || title}
                    keepRanges={clip.keepRanges}
                    zoomKeyframes={clip.zoomKeyframes}
                    sourceDevice={clip.sourceDevice || 'desktop'}
                    frameStyle={clip.frameStyle}
                    targetAspectRatio={targetRatio}
                    muted={false}
                  />
                </Series.Sequence>
              );
            })}
          </Series>
        ) : null}
      </div>

      <BrandWatermark watermark={watermark} />
    </AbsoluteFill>
  );
};

export const ScreenRecordingComposition: React.FC = () => (
  <>
    <Composition
      id="SCREEN-RECORDING"
      component={ScreenRecordingTemplate}
      durationInFrames={30 * 60}
      fps={30}
      width={1920}
      height={1080}
      defaultProps={{
        title: 'Screen Recording Tutorial',
        aspectRatio: '16:9',
        clips: [],
        watermark: false,
      }}
    />
    <Composition
      id="SCREEN-RECORDING-SHORTS"
      component={ScreenRecordingTemplate}
      durationInFrames={30 * 45}
      fps={30}
      width={1080}
      height={1920}
      defaultProps={{
        title: 'Screen Recording Tutorial',
        aspectRatio: '9:16',
        clips: [],
        watermark: false,
      }}
    />
  </>
);
