import React from 'react';
import {
  OffthreadVideo,
  Series,
  interpolate,
  spring,
  useCurrentFrame,
  useVideoConfig,
} from '@/services/engine/runtime';
import type {
  RecordingSourceDevice,
  ScreenSegmentRange,
  ScreenTreatmentProfile,
  SmartZoomKeyframe,
} from '@/services/ai/screenRecordingCleaner';
import type { AspectRatio, AssetPaletteInput } from '@/video-components/core/types';

export interface SmartScreenRecordingProps {
  src: string;
  keepRanges?: Array<Pick<ScreenSegmentRange, 'startSec' | 'endSec'>>;
  zoomKeyframes?: SmartZoomKeyframe[];
  sourceDevice?: RecordingSourceDevice;
  frameStyle?: ScreenTreatmentProfile['frameStyle'];
  targetAspectRatio?: AspectRatio;
  tutorialStartSec?: number;
  tutorialEndSec?: number;
  title?: string;
  palette?: AssetPaletteInput | null;
  sceneFrame?: number;
  muted?: boolean;
  focusZoom?: number;
}

/**
 * Renders a screen recording in a clean studio frame while automatically skipping
 * unwanted segments (app launch, login, loading, recording UI, idle mouse pauses).
 */
export function SmartScreenRecording({
  src,
  keepRanges,
  zoomKeyframes = [],
  sourceDevice = 'desktop',
  frameStyle,
  targetAspectRatio,
  tutorialStartSec = 0,
  tutorialEndSec,
  title,
  palette,
  sceneFrame,
  muted = true,
  focusZoom = 1.0,
}: SmartScreenRecordingProps) {
  const globalFrame = useCurrentFrame();
  const { fps, durationInFrames, width, height } = useVideoConfig();
  const frame = sceneFrame ?? globalFrame;
  const currentSec = frame / fps;
  const isDark = palette?.isDark !== false;
  const accent = palette?.accent || palette?.primary || '#10B981';
  const resolvedRatio: AspectRatio = targetAspectRatio || (height > width ? '9:16' : '16:9');
  const resolvedFrameStyle = frameStyle || (sourceDevice === 'mobile' ? 'phone' : 'browser');
  const isMobileIn16x9 = sourceDevice === 'mobile' && resolvedRatio === '16:9';
  const isDesktopIn9x16 = sourceDevice === 'desktop' && resolvedRatio === '9:16';

  const enter = spring({
    frame: Math.max(0, frame - 2),
    fps,
    config: { damping: 16, mass: 0.85, stiffness: 135 },
  });

  // Resolve active action-driven smart zoom keyframe (never random)
  const activeIdx = zoomKeyframes.findIndex(
    (k) => currentSec >= k.startSec && currentSec <= k.endSec
  );
  const activeKf = activeIdx >= 0 ? zoomKeyframes[activeIdx] : undefined;
  const prevKf = activeIdx > 0 ? zoomKeyframes[activeIdx - 1] : undefined;
  const localKfFrame = activeKf ? Math.max(0, Math.round((currentSec - activeKf.startSec) * fps)) : 0;
  const zoomSpring = spring({
    frame: localKfFrame,
    fps,
    config: { damping: 18, mass: 0.9, stiffness: 120 },
  });

  const fromScale = prevKf ? prevKf.zoomScale : focusZoom;
  const toScale = activeKf ? activeKf.zoomScale : focusZoom;
  const currentZoom = activeKf ? interpolate(zoomSpring, [0, 1], [fromScale, toScale]) : focusZoom;
  const fx = activeKf
    ? interpolate(zoomSpring, [0, 1], [prevKf?.focusPoint.x ?? 50, activeKf.focusPoint.x])
    : 50;
  const fy = activeKf
    ? interpolate(zoomSpring, [0, 1], [prevKf?.focusPoint.y ?? 50, activeKf.focusPoint.y])
    : 50;

  const normalizedRanges =
    keepRanges && keepRanges.length > 0
      ? keepRanges
      : [
          {
            startSec: tutorialStartSec,
            endSec:
              tutorialEndSec !== undefined
                ? Math.max(tutorialStartSec + 0.5, tutorialEndSec)
                : tutorialStartSec + durationInFrames / fps,
          },
        ];

  const isPhoneFrame = resolvedFrameStyle === 'phone';
  const isEditorFrame = resolvedFrameStyle === 'editor';
  const videoObjectFit: 'cover' | 'contain' =
    isDesktopIn9x16 && currentZoom <= 1.12 ? 'contain' : 'cover';

  return (
    <div
      style={{
        position: 'relative',
        width: '100%',
        height: '100%',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        borderRadius: isPhoneFrame ? '32px' : '18px',
        overflow: 'hidden',
        backgroundColor: isEditorFrame
          ? '#0F172A'
          : isDark
            ? '#18181B'
            : '#FFFFFF',
        border: isDark
          ? '1.5px solid rgba(255,255,255,0.14)'
          : '1.5px solid rgba(15,23,42,0.12)',
        boxShadow: isDark
          ? '0 24px 60px rgba(0,0,0,0.42)'
          : '0 20px 50px rgba(15,23,42,0.12)',
        opacity: enter,
        transform: `scale(${interpolate(enter, [0, 1], [0.95, 1])})`,
      }}
    >
      {/* Ambient studio backdrop when source orientation differs from target ratio */}
      {(isMobileIn16x9 || isDesktopIn9x16) && (
        <div
          style={{
            position: 'absolute',
            inset: 0,
            background: isDark
              ? `radial-gradient(circle at 50% 45%, ${accent}24 0%, #09090B 72%)`
              : `radial-gradient(circle at 50% 45%, ${accent}18 0%, #F1F5F9 72%)`,
            zIndex: 0,
          }}
        />
      )}

      {/* Inner Frame (centered 9:16 phone bezel when mobile is placed in 16:9) */}
      <div
        style={{
          position: 'relative',
          zIndex: 1,
          width: isMobileIn16x9 ? 'auto' : '100%',
          height: isMobileIn16x9 ? '92%' : '100%',
          aspectRatio: isMobileIn16x9 ? '9 / 16' : undefined,
          borderRadius: isPhoneFrame ? '30px' : undefined,
          border: isMobileIn16x9
            ? isDark
              ? '3px solid rgba(255,255,255,0.22)'
              : '3px solid rgba(15,23,42,0.18)'
            : undefined,
          overflow: 'hidden',
          display: 'flex',
          flexDirection: 'column',
          backgroundColor: isEditorFrame ? '#0B1120' : isDark ? '#18181B' : '#FFFFFF',
          boxShadow: isMobileIn16x9 ? '0 24px 60px rgba(0,0,0,0.55)' : undefined,
        }}
      >
        {/* Top Bar: Phone Dynamic Island OR Desktop/Editor/Browser Header */}
        {isPhoneFrame ? (
          <div
            style={{
              position: 'absolute',
              top: '12px',
              left: '50%',
              transform: 'translateX(-50%)',
              width: '88px',
              height: '22px',
              borderRadius: '9999px',
              backgroundColor: '#09090B',
              border: '1px solid rgba(255,255,255,0.12)',
              zIndex: 10,
            }}
          />
        ) : (
          <div
            style={{
              height: '36px',
              padding: '0 14px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              backgroundColor: isEditorFrame ? '#0F172A' : undefined,
              borderBottom: isDark
                ? '1px solid rgba(255,255,255,0.08)'
                : '1px solid rgba(15,23,42,0.08)',
              flexShrink: 0,
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '7px' }}>
              <span style={{ width: 10, height: 10, borderRadius: '50%', backgroundColor: '#EF4444' }} />
              <span style={{ width: 10, height: 10, borderRadius: '50%', backgroundColor: '#F59E0B' }} />
              <span style={{ width: 10, height: 10, borderRadius: '50%', backgroundColor: '#10B981' }} />
            </div>
            {title && (
              <span
                style={{
                  fontSize: '13px',
                  fontWeight: 600,
                  fontFamily: isEditorFrame ? 'JetBrains Mono, monospace' : undefined,
                  color: isDark ? '#94A3B8' : '#64748B',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  whiteSpace: 'nowrap',
                }}
              >
                {title}
              </span>
            )}
            <div style={{ width: 42 }} />
          </div>
        )}

        {/* Auto-trimmed Screen Recording Playback with Semantic Smart Zoom */}
        <div style={{ position: 'relative', flex: 1, overflow: 'hidden' }}>
          <div
            style={{
              position: 'relative',
              width: '100%',
              height: '100%',
              transform: `scale(${currentZoom.toFixed(4)})`,
              transformOrigin: `${fx.toFixed(1)}% ${fy.toFixed(1)}%`,
            }}
          >
            <Series>
              {normalizedRanges.map((seg, idx) => {
                const startFrom = Math.max(0, Math.round(seg.startSec * fps));
                const endAt = Math.max(startFrom + 15, Math.round(seg.endSec * fps));
                const segFrames = Math.max(15, endAt - startFrom);
                return (
                  <Series.Sequence key={`${startFrom}-${idx}`} durationInFrames={segFrames}>
                    <OffthreadVideo
                      src={src}
                      startFrom={startFrom}
                      endAt={endAt}
                      muted={muted}
                      style={{
                        width: '100%',
                        height: '100%',
                        objectFit: videoObjectFit,
                        objectPosition: `${fx.toFixed(1)}% ${fy.toFixed(1)}%`,
                      }}
                    />
                  </Series.Sequence>
                );
              })}
            </Series>

            {/* Subtle click pulse when clicking a button */}
            {activeKf?.action === 'button-click' && localKfFrame <= 24 && (
              <div
                style={{
                  position: 'absolute',
                  left: `${activeKf.focusPoint.x}%`,
                  top: `${activeKf.focusPoint.y}%`,
                  width: '44px',
                  height: '44px',
                  borderRadius: '9999px',
                  border: `3px solid ${accent}`,
                  transform: `translate(-50%, -50%) scale(${interpolate(localKfFrame, [0, 24], [0.5, 1.8]).toFixed(2)})`,
                  opacity: interpolate(localKfFrame, [0, 24], [0.95, 0]),
                  pointerEvents: 'none',
                }}
              />
            )}

            {/* Readable instruction highlight box */}
            {activeKf?.action === 'read-instruction' && activeKf.highlightBox && (
              <div
                style={{
                  position: 'absolute',
                  left: `${activeKf.highlightBox.x}%`,
                  top: `${activeKf.highlightBox.y}%`,
                  width: `${activeKf.highlightBox.w}%`,
                  height: `${activeKf.highlightBox.h}%`,
                  borderRadius: '10px',
                  border: `2px solid ${accent}`,
                  backgroundColor: `${accent}18`,
                  boxShadow: `0 0 0 9999px rgba(0,0,0,0.28)`,
                  opacity: zoomSpring,
                  pointerEvents: 'none',
                }}
              />
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
