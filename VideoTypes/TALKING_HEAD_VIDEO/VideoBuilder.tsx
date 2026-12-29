import React from 'react';
import {
  AbsoluteFill,
  Audio,
  Composition,
  Img,
  OffthreadVideo,
  Sequence,
  interpolate,
  spring,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from '@/services/engine/runtime';
import { BrandWatermark } from '../components/BrandWatermark';
import { NeonStatCallout } from '@/video-components/16x9/polisher-callouts/NeonStatCallout';
import { BlackoutRetentionCard } from '@/video-components/16x9/polisher-callouts/BlackoutRetentionCard';
import { CurvedArrowCallout } from '@/video-components/16x9/polisher-callouts/CurvedArrowCallout';
import { EquationFormulaCard, type EquationStep } from '@/video-components/16x9/polisher-callouts/EquationFormulaCard';
import { SideBySideComparisonBanner, type ComparisonSide } from '@/video-components/16x9/polisher-callouts/SideBySideComparisonBanner';
import { KineticTypographyEngine } from '@/video-components/shared/overlays/KineticTypographyEngine';
import { MOTION_CURVES } from '@/video-components/16x9/designSystem';
import { MicroTemplateRenderer } from '@/video-components/scenes/MicroTemplateRenderer';
import { resolveVisualTokensFromMainPipeline } from '@/video-components/core/mainPipelineBridge';
import type { FacecamVisualBeat, FaceSafePlacement } from '../../services/ai/facecamBeatPlanner';
import {
  planAutonomousTypographyAndStyle,
  detectScreenSyncMoments,
  type PlannedTypographyItem,
} from '../../services/ai/aiPolisherDirector';

export interface OverlayLayerItem {
  id: string;
  url: string;
  type: 'image' | 'video';
  title?: string;
  startSeconds?: number;
  durationSeconds?: number;
  position?: 'top-right' | 'top-left' | 'bottom-right' | 'center';
  isCutaway?: boolean;
}

export interface PrimaryMediaItem {
  id: string;
  url: string;
  type?: 'video' | 'image';
  durationSeconds?: number;
}

export interface CaptionSegment {
  text: string;
  start: number;
  end: number;
  words?: Array<{ word: string; start: number; end: number }>;
}

export interface RetentionWordItem {
  word: string;
  atSeconds: number;
}

export interface ArrowItem {
  label?: string;
  direction?: 'down-left' | 'down-right' | 'up-right' | 'up-left';
  atSeconds: number;
  durationSeconds?: number;
  x?: number | string;
  y?: number | string;
  color?: string;
}

export interface EquationFormulaData {
  step1: EquationStep;
  operator1?: string;
  step2: EquationStep;
  operator2?: string;
  result: EquationStep;
  atSeconds: number;
  durationSeconds?: number;
}

export interface ComparisonBannerData {
  left: ComparisonSide;
  right: ComparisonSide;
  atSeconds: number;
  durationSeconds?: number;
}

export interface AiVideoPolisherProps {
  removeAiWatermark?: boolean;
  mediaSrc?: string;
  mediaItems?: PrimaryMediaItem[];
  layerItems?: OverlayLayerItem[];
  title?: string;
  smartPunchIns?: boolean;
  punchInIntensity?: 'subtle' | 'medium' | 'dramatic';
  silenceJumpCuts?: boolean;
  silenceSensitivity?: 'tight' | 'normal' | 'gentle';
  captions?: CaptionSegment[];
  captionStyle?: string;
  captionPosition?: 'bottom' | 'center' | 'top';
  bgmUrl?: string;
  bgmVolume?: number;
  enableSfx?: boolean;
  durationSeconds?: number;
  sourceAudioVolume?: number;
  aspectRatio?: '16:9';
  brandWatermark?: boolean;
  retentionWords?: RetentionWordItem[];
  curvedArrows?: ArrowItem[];
  equationFormula?: EquationFormulaData;
  comparisonBanner?: ComparisonBannerData;
  cinemaAdjustmentLayer?: boolean;
  kineticSegments?: PlannedTypographyItem[];
  creatorStyle?: string;
  facecamBeats?: FacecamVisualBeat[];
}

interface KeepSegment {
  origStart: number;
  origEnd: number;
  trimmedStart: number;
}

function getFaceSafeBeatContainerStyle(placement: FaceSafePlacement): React.CSSProperties {
  const base: React.CSSProperties = {
    position: 'absolute',
    zIndex: 35,
    pointerEvents: 'none',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
  };
  switch (placement) {
    case 'side-split-right':
      return { ...base, right: 48, top: '18%', bottom: '22%', width: 620 };
    case 'side-split-left':
      return { ...base, left: 48, top: '18%', bottom: '22%', width: 620 };
    case 'corner-top-right':
      return { ...base, right: 48, top: 44, width: 540 };
    case 'corner-bottom-right':
      return { ...base, right: 48, bottom: 130, width: 540 };
    case 'lower-third':
    default:
      return { ...base, left: '50%', transform: 'translateX(-50%)', bottom: 135, width: 760 };
  }
}

/** Resolve asset path: absolute web URLs pass through, relative paths use staticFile */
function resolveAsset(value: string): string {
  if (!value) return '';
  if (/^(https?:|data:|blob:|\/)/i.test(value)) return value;
  return staticFile(value.replace(/^\/+/, ''));
}

/** Build jump-cut keep segments from caption speech gaps */
function buildKeepSegments(
  captions: CaptionSegment[],
  totalDuration: number,
  enabled: boolean,
  sensitivity: 'tight' | 'normal' | 'gentle'
): KeepSegment[] {
  if (!enabled || !captions || captions.length === 0) {
    return [{ origStart: 0, origEnd: Math.max(1, totalDuration), trimmedStart: 0 }];
  }
  const minGap = sensitivity === 'tight' ? 0.35 : sensitivity === 'gentle' ? 1.1 : 0.65;
  const pad = sensitivity === 'tight' ? 0.08 : 0.14;
  const sorted = [...captions]
    .filter((c) => Number.isFinite(c.start) && Number.isFinite(c.end) && c.end > c.start)
    .sort((a, b) => a.start - b.start);

  if (sorted.length === 0) {
    return [{ origStart: 0, origEnd: Math.max(1, totalDuration), trimmedStart: 0 }];
  }

  const rawRanges: Array<{ start: number; end: number }> = [];
  for (const seg of sorted) {
    const s = Math.max(0, seg.start - pad);
    const e = Math.min(totalDuration, seg.end + pad);
    const prev = rawRanges[rawRanges.length - 1];
    if (prev && s - prev.end < minGap) {
      prev.end = Math.max(prev.end, e);
    } else {
      rawRanges.push({ start: s, end: e });
    }
  }

  let cursor = 0;
  return rawRanges.map((r) => {
    const item: KeepSegment = { origStart: r.start, origEnd: r.end, trimmedStart: cursor };
    cursor += Math.max(0.1, r.end - r.start);
    return item;
  });
}

function remapOrigToTrimmed(origTime: number, segments: KeepSegment[]): number {
  for (const seg of segments) {
    if (origTime <= seg.origEnd) {
      return seg.trimmedStart + Math.max(0, origTime - seg.origStart);
    }
  }
  const last = segments[segments.length - 1];
  return last ? last.trimmedStart + (last.origEnd - last.origStart) : origTime;
}

export function TalkingHeadVideo({
  removeAiWatermark = false,
  mediaSrc = '',
  mediaItems = [],
  layerItems = [],
  title = 'Talking Head Video',
  smartPunchIns = true,
  punchInIntensity = 'medium',
  silenceJumpCuts = true,
  silenceSensitivity = 'normal',
  captions = [],
  captionStyle = 'Pop Word',
  captionPosition = 'bottom',
  bgmUrl = '',
  bgmVolume = 0.12,
  enableSfx = true,
  durationSeconds = 60,
  sourceAudioVolume = 1,
  brandWatermark = false,
  retentionWords = [],
  curvedArrows = [],
  equationFormula,
  comparisonBanner,
  cinemaAdjustmentLayer = true,
  kineticSegments,
  creatorStyle,
  facecamBeats = [],
}: AiVideoPolisherProps) {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const currentSeconds = frame / fps;

  // 1. SMART CAMERA PUNCH-IN (starts at 1x on segment 0, alternates smoothly when smartPunchIns=true)
  const zoomCycle = Math.round(4.5 * fps);
  const zoomIndex = Math.floor(frame / zoomCycle);
  const punched = zoomIndex % 2 === 1;
  const zoomSpring = spring({
    frame: frame % zoomCycle,
    fps,
    config: { damping: 14, mass: 0.6 },
  });
  const maxZoom = punchInIntensity === 'subtle' ? 1.05 : punchInIntensity === 'dramatic' ? 1.18 : 1.12;
  const cameraScale =
    !smartPunchIns || zoomIndex === 0
      ? 1
      : interpolate(zoomSpring, [0, 1], punched ? [1, maxZoom] : [maxZoom, 1]);

  // 2. PRIMARY MEDIA + REAL JUMP-CUT KEEP SEGMENTS
  const primaryItems: PrimaryMediaItem[] = React.useMemo(() => {
    if (mediaSrc) return [{ id: 'primary', url: mediaSrc }];
    return mediaItems.filter((m) => Boolean(m?.url));
  }, [mediaSrc, mediaItems]);

  const activeMediaSrc = primaryItems[0]?.url || '';
  const isAudioMedia = /\.(mp3|wav|m4a|aac|ogg|flac)(\?|$)/i.test(activeMediaSrc);

  const keepSegments = React.useMemo(
    () => buildKeepSegments(captions, durationSeconds, silenceJumpCuts, silenceSensitivity),
    [captions, durationSeconds, silenceJumpCuts, silenceSensitivity]
  );

  // Remap captions to trimmed timeline
  const remappedCaptions = React.useMemo<CaptionSegment[]>(() => {
    return (captions || []).map((c) => {
      const start = remapOrigToTrimmed(c.start ?? 0, keepSegments);
      const end = Math.max(start + 0.1, remapOrigToTrimmed(c.end ?? (c.start ?? 0) + 2, keepSegments));
      const words = Array.isArray(c.words)
        ? c.words.map((w) => ({
            word: w.word,
            start: remapOrigToTrimmed(w.start, keepSegments),
            end: remapOrigToTrimmed(w.end, keepSegments),
          }))
        : undefined;
      return { ...c, start, end, words };
    });
  }, [captions, keepSegments]);

  // 3. OVERLAY LAYER (No hardcoded 4-8s fallbacks; Sequence-synced & smooth exit)
  const screenCues = React.useMemo(() => {
    return detectScreenSyncMoments(remappedCaptions, layerItems as any);
  }, [remappedCaptions, layerItems]);

  const resolvedOverlays = React.useMemo(() => {
    return layerItems.map((layer) => {
      const matchedCue = screenCues.find((c) => c.matchedAssetId === layer.id || c.title === layer.title);
      const rawStart = layer.startSeconds ?? matchedCue?.timestampSeconds;
      const start = typeof rawStart === 'number' ? remapOrigToTrimmed(rawStart, keepSegments) : -1;
      const dur = layer.durationSeconds ?? matchedCue?.recommendedDurationSeconds ?? 4.5;
      const isCutaway = Boolean(layer.isCutaway || matchedCue?.cutType === 'full-cutaway');
      return { layer, start, dur, isCutaway };
    });
  }, [layerItems, screenCues, keepSegments]);

  const activeOverlayEntry = resolvedOverlays.find(
    (entry) => entry.start >= 0 && currentSeconds >= entry.start && currentSeconds <= entry.start + entry.dur
  );
  const activeOverlay = activeOverlayEntry?.layer || null;
  const isFullCutaway = Boolean(activeOverlayEntry?.isCutaway);

  const overlayStartFrame = activeOverlayEntry ? Math.round(activeOverlayEntry.start * fps) : 0;
  const overlayDurFrames = activeOverlayEntry ? Math.max(15, Math.round(activeOverlayEntry.dur * fps)) : 30;
  const overlayLocalFrame = Math.max(0, frame - overlayStartFrame);

  const pipSpring = spring({
    frame: overlayLocalFrame,
    fps,
    config: { damping: 13, mass: 0.7 },
  });
  const fadeOutFrames = Math.min(8, Math.floor(overlayDurFrames / 4));
  const overlayExitOpacity = interpolate(
    overlayLocalFrame,
    [Math.max(0, overlayDurFrames - fadeOutFrames), overlayDurFrames],
    [1, 0],
    { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }
  );
  const pipScale = interpolate(pipSpring, [0, 1], [0.85, 1.0]);
  const pipOpacity =
    interpolate(pipSpring, [0, 1], [0, 1], {
      easing: MOTION_CURVES.easeOutExpo,
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
    }) * overlayExitOpacity;
  const cutawayOpacity =
    interpolate(overlayLocalFrame, [0, 8], [0, 1], {
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
    }) * overlayExitOpacity;

  // 4. ACTIVE SPOKEN CAPTIONS + DEVANAGARI LANGUAGE DETECTION
  const activeCaption = remappedCaptions.find(
    (c) => currentSeconds >= c.start && currentSeconds <= c.end
  );
  const hasDevanagari = React.useMemo(
    () => (remappedCaptions || []).some((c) => /[\u0900-\u097F]/.test(c.text || '')),
    [remappedCaptions]
  );

  // 5. STRICTER STAT DETECTION (avoids "5 minutes" -> "5 m", years, "crore" -> "ore")
  const statRegex =
    /[$₹€£]\s?\d[\d,.]*(?:\s?(?:crore|cr|lakh|million|billion|k|m|b)\b)?|\b\d[\d,.]*\s?(?:%|(?:x|crore|cr|lakh|million|billion|k|m|b)\b)|\b\d{1,3}(?:,\d{2,3})+\b/i;
  const statMatch = activeCaption?.text ? activeCaption.text.match(statRegex) : null;
  const detectedStat = statMatch ? statMatch[0].trim() : '';
  const hasStat = Boolean(detectedStat.length >= 2);

  // 6. BLACKOUT RETENTION RESET
  const activeRetention = retentionWords.find((r) => {
    const t = remapOrigToTrimmed(r.atSeconds, keepSegments);
    return currentSeconds >= t && currentSeconds <= t + 1.2;
  });

  // 7. COMPARISON / EQUATION / FACECAM BEAT / KINETIC
  const activeComparison = React.useMemo(() => {
    if (!comparisonBanner) return null;
    const start = remapOrigToTrimmed(comparisonBanner.atSeconds, keepSegments);
    const dur = comparisonBanner.durationSeconds ?? 5.5;
    return currentSeconds >= start && currentSeconds <= start + dur ? { ...comparisonBanner, atSeconds: start } : null;
  }, [comparisonBanner, keepSegments, currentSeconds]);

  const activeEquation = React.useMemo(() => {
    if (!equationFormula) return null;
    const start = remapOrigToTrimmed(equationFormula.atSeconds, keepSegments);
    const dur = equationFormula.durationSeconds ?? 5;
    return currentSeconds >= start && currentSeconds <= start + dur ? { ...equationFormula, atSeconds: start } : null;
  }, [equationFormula, keepSegments, currentSeconds]);

  const activeFacecamBeat = React.useMemo(
    () =>
      (facecamBeats || []).find((b) => {
        if (!b || b.enabled === false) return false;
        const s = remapOrigToTrimmed(b.startSec, keepSegments);
        const e = remapOrigToTrimmed(b.endSec, keepSegments);
        return currentSeconds >= s && currentSeconds <= e + 0.25;
      }) || null,
    [facecamBeats, keepSegments, currentSeconds]
  );

  const allKineticSegments = React.useMemo(() => {
    if (kineticSegments && kineticSegments.length > 0) return kineticSegments;
    if (remappedCaptions.length > 0) return planAutonomousTypographyAndStyle(remappedCaptions, fps);
    return [];
  }, [kineticSegments, remappedCaptions, fps]);

  const activeKinetic = allKineticSegments.find(
    (seg) => currentSeconds >= seg.startSeconds && currentSeconds <= seg.startSeconds + seg.durationSeconds
  );

  // 8. SINGLE OVERLAY PRIORITY SCHEDULER:
  // blackout > cutaway > comparison/equation > facecamBeat > stat > kinetic
  const showBlackout = Boolean(activeRetention);
  const showCutaway = !showBlackout && isFullCutaway;
  const showComparison = !showBlackout && !showCutaway && Boolean(activeComparison);
  const showEquation = !showBlackout && !showCutaway && !showComparison && Boolean(activeEquation);
  const showFacecamBeat =
    !showBlackout && !showCutaway && !showComparison && !showEquation && Boolean(activeFacecamBeat);
  const showStat =
    !showBlackout && !showCutaway && !showComparison && !showEquation && !showFacecamBeat && hasStat;
  const showKinetic =
    !showBlackout && !showCutaway && !showComparison && !showEquation && !showFacecamBeat && !showStat && Boolean(activeKinetic);

  const beatWordTimestamps = React.useMemo(() => {
    if (!activeFacecamBeat) return undefined;
    const collected: Array<{ word: string; start: number; end: number }> = [];
    for (const seg of remappedCaptions) {
      if (Array.isArray(seg.words)) {
        for (const w of seg.words) {
          if (w.start >= activeFacecamBeat.startSec - 0.1 && w.start <= activeFacecamBeat.endSec + 0.1) {
            collected.push(w);
          }
        }
      }
    }
    return collected.length > 0 ? collected : undefined;
  }, [activeFacecamBeat, remappedCaptions]);

  const faceSafeVisualContext = React.useMemo(
    () =>
      resolveVisualTokensFromMainPipeline({
        aspectRatio: '16:9',
        visualStyle: {
          backgroundTheme: creatorStyle === 'ali-abdaal' ? 'solid-white' : 'midnight-navy',
          fontFamily: creatorStyle === 'ali-abdaal' ? 'Lora' : 'Montserrat',
          accentFont: 'Caveat',
          customBgUrl: '',
          customBgFile: null,
          assetSourceMode: 'library',
          visualTheme: 'modern-saas',
        },
        captions: {
          captionsEnabled: true,
          captionStyle,
          captionPosition,
          captionFontSize: 'medium',
          captionAnimationStyle: 'smooth',
          spokenLanguage: hasDevanagari ? 'hi' : 'en',
        },
      }),
    [creatorStyle, captionStyle, captionPosition, hasDevanagari]
  );

  // 9. BGM DUCKING WHEN SPEAKING + WATERMARK RESPECTING removeAiWatermark
  const effectiveBgmVolume = activeCaption ? bgmVolume * 0.45 : bgmVolume;
  const showWatermark = Boolean(brandWatermark);

  // Caption vertical placement
  const captionBoxPosition: React.CSSProperties =
    captionPosition === 'top'
      ? { top: 56 }
      : captionPosition === 'center'
        ? { top: '50%', transform: 'translateY(-50%)' }
        : { bottom: 72 };

  const captionFadeOpacity = activeCaption
    ? interpolate(
        currentSeconds,
        [
          activeCaption.start,
          activeCaption.start + 0.12,
          Math.max(activeCaption.start + 0.13, activeCaption.end - 0.12),
          activeCaption.end,
        ],
        [0, 1, 1, 0],
        { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }
      )
    : 0;

  return (
    <AbsoluteFill style={{ backgroundColor: '#070B14', overflow: 'hidden' }}>
      <link
        rel="stylesheet"
        href="https://fonts.googleapis.com/css2?family=Inter:wght@600;700;800&family=Montserrat:wght@700;800;900&family=Noto+Sans+Devanagari:wght@600;700;800&display=swap"
      />

      {/* Background Music Loop (Ducked when speaker is talking) */}
      {bgmUrl && bgmUrl !== 'none' && (
        <Audio src={resolveAsset(bgmUrl)} volume={effectiveBgmVolume} loop />
      )}

      {/* Subtle SFX on punch-in cuts when enableSfx=true */}
      {enableSfx && smartPunchIns && zoomIndex > 0 && frame % zoomCycle === 0 && (
        <Sequence from={frame} durationInFrames={24} layout="none">
          <Audio src={resolveAsset('assets/reusable/sfx/whoosh.mp3')} volume={0.18} />
        </Sequence>
      )}

      {/* PRIMARY VIDEO / AUDIO WITH JUMP-CUT SEQUENCES + COLOR GRADE ON VIDEO WRAPPER ONLY */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          transform: `scale(${cameraScale})`,
          transformOrigin: 'center center',
          filter: cinemaAdjustmentLayer ? 'saturate(1.15) contrast(1.20) brightness(0.96)' : undefined,
        }}
      >
        {primaryItems.length > 0 ? (
          primaryItems.length > 1 && !mediaSrc ? (
            (() => {
              let offsetFrames = 0;
              return primaryItems.map((item, idx) => {
                const durFrames = Math.max(30, Math.round((item.durationSeconds || 10) * fps));
                const from = offsetFrames;
                offsetFrames += durFrames;
                const isAud = /\.(mp3|wav|m4a|aac|ogg|flac)(\?|$)/i.test(item.url);
                return (
                  <Sequence key={item.id || idx} from={from} durationInFrames={durFrames} layout="none">
                    {isAud ? (
                      <Audio src={resolveAsset(item.url)} volume={sourceAudioVolume} />
                    ) : item.type === 'image' ? (
                      <Img src={resolveAsset(item.url)} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                    ) : (
                      <OffthreadVideo
                        src={resolveAsset(item.url)}
                        style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                        volume={sourceAudioVolume}
                      />
                    )}
                  </Sequence>
                );
              });
            })()
          ) : (
            keepSegments.map((seg, idx) => {
              const from = Math.round(seg.trimmedStart * fps);
              const segDurFrames = Math.max(1, Math.round((seg.origEnd - seg.origStart) * fps));
              const startFrom = Math.round(seg.origStart * fps);
              return (
                <Sequence key={`keep-${idx}`} from={from} durationInFrames={segDurFrames} layout="none">
                  {isAudioMedia ? (
                    <Audio src={resolveAsset(activeMediaSrc)} startFrom={startFrom} volume={sourceAudioVolume} />
                  ) : (
                    <OffthreadVideo
                      src={resolveAsset(activeMediaSrc)}
                      startFrom={startFrom}
                      style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                      volume={sourceAudioVolume}
                    />
                  )}
                </Sequence>
              );
            })
          )
        ) : (
          <div
            style={{
              width: '100%',
              height: '100%',
              background: 'radial-gradient(ellipse at center, #1E293B 0%, #0F172A 70%, #020617 100%)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#FFFFFF',
              fontFamily: 'Montserrat, sans-serif',
              fontSize: 32,
              fontWeight: 800,
            }}
          >
            {title || 'Talking Head Video'}
          </div>
        )}
      </div>

      {/* OVERLAY LAYER: FULL CUTAWAY OR FLOATING PIP (Wrapped in Sequence for synced video playback) */}
      {!showBlackout && activeOverlay && activeOverlayEntry && (
        <Sequence from={overlayStartFrame} durationInFrames={overlayDurFrames} layout="none">
          {isFullCutaway ? (
            <div
              style={{
                position: 'absolute',
                inset: 0,
                zIndex: 35,
                backgroundColor: '#FFFFFF',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                opacity: cutawayOpacity,
              }}
            >
              {activeOverlay.type === 'video' ? (
                <OffthreadVideo
                  src={resolveAsset(activeOverlay.url)}
                  style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                  volume={0}
                />
              ) : (
                <Img
                  src={resolveAsset(activeOverlay.url)}
                  style={{ width: '100%', height: '100%', objectFit: 'contain' }}
                />
              )}
              {activeOverlay.title && (
                <div
                  style={{
                    position: 'absolute',
                    bottom: 44,
                    left: 56,
                    display: 'flex',
                    alignItems: 'center',
                    gap: 12,
                    padding: '10px 20px',
                    background: 'rgba(11, 14, 23, 0.86)',
                    border: '1px solid rgba(255, 255, 255, 0.16)',
                    color: '#FFFFFF',
                    borderRadius: 14,
                    fontFamily: 'Inter, "Plus Jakarta Sans", system-ui, sans-serif',
                    fontSize: 16,
                    fontWeight: 700,
                    letterSpacing: '-0.01em',
                    boxShadow: '0 14px 32px rgba(0, 0, 0, 0.45)',
                  }}
                >
                  <span
                    style={{
                      width: 4,
                      height: 18,
                      borderRadius: 2,
                      backgroundColor: '#EA580C',
                      flexShrink: 0,
                    }}
                  />
                  <span>{activeOverlay.title}</span>
                </div>
              )}
            </div>
          ) : (
            <div
              style={{
                position: 'absolute',
                ...(activeOverlay.position === 'top-left'
                  ? { top: 48, left: 56 }
                  : (activeOverlay.position as string) === 'bottom-left'
                    ? { bottom: 100, left: 56 }
                    : activeOverlay.position === 'bottom-right'
                      ? { bottom: 100, right: 56 }
                      : activeOverlay.position === 'center'
                        ? { top: '50%', left: '50%', marginLeft: -220, marginTop: -125 }
                        : { top: 48, right: 56 }),
                width: 440,
                height: 250,
                borderRadius: 20,
                overflow: 'hidden',
                border: '1.5px solid rgba(255, 255, 255, 0.28)',
                boxShadow: '0 24px 52px -14px rgba(0, 0, 0, 0.72), 0 0 0 1px rgba(234, 88, 12, 0.2)',
                backgroundColor: '#0F172A',
                opacity: pipOpacity,
                transform: `scale(${pipScale})`,
                zIndex: 30,
              }}
            >
              {activeOverlay.type === 'video' ? (
                <OffthreadVideo
                  src={resolveAsset(activeOverlay.url)}
                  style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                  volume={0}
                />
              ) : (
                <Img
                  src={resolveAsset(activeOverlay.url)}
                  style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                />
              )}

              {activeOverlay.title && (
                <div
                  style={{
                    position: 'absolute',
                    bottom: 0,
                    left: 0,
                    right: 0,
                    padding: '8px 14px',
                    background: 'linear-gradient(to top, rgba(0,0,0,0.85) 0%, transparent 100%)',
                    color: '#FFFFFF',
                    fontFamily: 'Inter, "Plus Jakarta Sans", system-ui, sans-serif',
                    fontSize: 13,
                    fontWeight: 700,
                    letterSpacing: '-0.01em',
                  }}
                >
                  {activeOverlay.title}
                </div>
              )}
            </div>
          )}
        </Sequence>
      )}

      {/* PRIORITY 1: BLACKOUT RETENTION CARD */}
      {showBlackout && activeRetention && (
        <BlackoutRetentionCard
          word={activeRetention.word}
          triggerFrame={Math.round(remapOrigToTrimmed(activeRetention.atSeconds, keepSegments) * fps)}
          durationFrames={36}
        />
      )}

      {/* PRIORITY 3: SIDE-BY-SIDE COMPARISON BANNER */}
      {showComparison && activeComparison && (
        <SideBySideComparisonBanner
          left={activeComparison.left}
          right={activeComparison.right}
          triggerFrame={Math.round(activeComparison.atSeconds * fps)}
        />
      )}

      {/* PRIORITY 3B: EQUATION FORMULA CARD */}
      {showEquation && activeEquation && (
        <EquationFormulaCard
          step1={activeEquation.step1}
          operator1={activeEquation.operator1}
          step2={activeEquation.step2}
          operator2={activeEquation.operator2}
          result={activeEquation.result}
          triggerFrame={Math.round(activeEquation.atSeconds * fps)}
        />
      )}

      {/* PRIORITY 4: FACE-SAFE MICRO-TEMPLATE OVERLAY */}
      {showFacecamBeat && activeFacecamBeat && (
        <div style={getFaceSafeBeatContainerStyle(activeFacecamBeat.placement)}>
          <MicroTemplateRenderer
            templateId={activeFacecamBeat.templateId}
            aspectRatio="16:9"
            timeSeconds={Math.max(0, currentSeconds - activeFacecamBeat.startSec)}
            durationSeconds={Math.max(1.2, activeFacecamBeat.endSec - activeFacecamBeat.startSec)}
            visualContext={faceSafeVisualContext}
            headline={activeFacecamBeat.headline}
            sfxHint={activeFacecamBeat.sfxHint}
            beatStartSec={activeFacecamBeat.startSec}
            wordTimestamps={beatWordTimestamps}
            placement={activeFacecamBeat.placement}
            scale={activeFacecamBeat.placement.startsWith('corner') ? 0.54 : 0.62}
            respectUserTheme={false}
          />
        </div>
      )}

      {/* PRIORITY 5: NEON PROOF STAT CALLOUT */}
      {showStat && (
        <NeonStatCallout
          statText={detectedStat}
          subText={
            activeCaption?.text && activeCaption.text.length > detectedStat.length
              ? activeCaption.text.replace(detectedStat, '').trim()
              : undefined
          }
          triggerFrame={Math.round((activeCaption?.start ?? 0) * fps)}
          neonColor="#22C55E"
        />
      )}

      {/* EXPLICIT USER-PASSED CURVED ARROWS ONLY */}
      {!showBlackout &&
        curvedArrows.map((arrow, idx) => {
          const at = remapOrigToTrimmed(arrow.atSeconds, keepSegments);
          const dur = arrow.durationSeconds ?? 3.5;
          if (currentSeconds < at || currentSeconds > at + dur) return null;
          return (
            <div
              key={`arrow-${idx}`}
              style={{
                position: 'absolute',
                left: arrow.x ?? '50%',
                top: arrow.y ?? '100px',
                zIndex: 48,
                pointerEvents: 'none',
              }}
            >
              <CurvedArrowCallout
                label={arrow.label}
                direction={arrow.direction}
                color={arrow.color || '#EF4444'}
                triggerFrame={Math.round(at * fps)}
              />
            </div>
          );
        })}

      {/* CAPTIONS: KINETIC OR WORD-BY-WORD HIGHLIGHTED FALLBACK (never hidden by stats) */}
      {showKinetic && activeKinetic ? (
        <KineticTypographyEngine segment={activeKinetic} aspectRatio="16:9" />
      ) : activeCaption && !showBlackout && !showCutaway ? (
        <div
          style={{
            position: 'absolute',
            ...captionBoxPosition,
            left: '10%',
            right: '10%',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 40,
            pointerEvents: 'none',
            opacity: captionFadeOpacity,
          }}
        >
          <div
            style={{
              padding: '14px 28px',
              borderRadius: 18,
              background:
                captionStyle === 'Clean Pill'
                  ? 'rgba(15, 23, 42, 0.92)'
                  : 'rgba(7, 11, 20, 0.88)',
              border: '1.5px solid rgba(255, 109, 0, 0.55)',
              boxShadow: '0 16px 36px rgba(0, 0, 0, 0.75), 0 0 20px rgba(255, 87, 34, 0.25)',
              maxWidth: '85%',
              textAlign: 'center',
            }}
          >
            <span
              style={{
                fontFamily: hasDevanagari
                  ? '"Noto Sans Devanagari", Montserrat, sans-serif'
                  : 'Montserrat, sans-serif',
                fontSize: 34,
                fontWeight: 900,
                letterSpacing: '-0.02em',
                color: '#FFFFFF',
                textShadow: '0 2px 10px rgba(0, 0, 0, 0.8)',
              }}
            >
              {Array.isArray(activeCaption.words) && activeCaption.words.length > 0
                ? activeCaption.words.map((w, wi) => {
                    const isSpoken = currentSeconds >= w.start && currentSeconds <= w.end;
                    return (
                      <span
                        key={wi}
                        style={{
                          color: isSpoken ? '#FF8A00' : '#FFFFFF',
                          marginRight: '0.24em',
                        }}
                      >
                        {w.word}
                      </span>
                    );
                  })
                : activeCaption.text}
            </span>
          </div>
        </div>
      ) : null}

      {/* WATERMARK (respects removeAiWatermark) */}
      <BrandWatermark watermark={showWatermark} isLandscape={true} />
    </AbsoluteFill>
  );
}

export const TalkingHeadVideoComposition = () => (
  <Composition
    id="TALKING-HEAD-VIDEO"
    component={TalkingHeadVideo}
    durationInFrames={1800}
    fps={30}
    width={1920}
    height={1080}
    defaultProps={{
      title: 'Talking Head Video',
      smartPunchIns: true,
      silenceJumpCuts: true,
      durationSeconds: 60,
      aspectRatio: '16:9' as const,
      bgmVolume: 0.12,
      captionStyle: 'Pop Word',
    }}
    calculateMetadata={({ props }) => {
      const p = props as AiVideoPolisherProps;
      const itemsDur = Array.isArray(p.mediaItems)
        ? p.mediaItems.reduce((acc, item) => acc + (Number(item.durationSeconds) || 0), 0)
        : 0;
      const rawDur = Number(p.durationSeconds) || itemsDur || 60;
      const durationSeconds = Math.max(5, Math.min(3600, rawDur));
      return {
        durationInFrames: Math.round(durationSeconds * 30),
        fps: 30,
        width: 1920,
        height: 1080,
      };
    }}
  />
);
