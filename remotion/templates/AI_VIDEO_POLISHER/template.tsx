import React from 'react';
import {
  AbsoluteFill,
  Audio,
  Composition,
  Img,
  OffthreadVideo,
  interpolate,
  spring,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';
import { BrandWatermark } from '../../components/BrandWatermark';
import { NeonStatCallout } from '@/Visual Library/engine/16x9/polisher-callouts/NeonStatCallout';
import { BlackoutRetentionCard } from '@/Visual Library/engine/16x9/polisher-callouts/BlackoutRetentionCard';
import { CurvedArrowCallout } from '@/Visual Library/engine/16x9/polisher-callouts/CurvedArrowCallout';
import { EquationFormulaCard, type EquationStep } from '@/Visual Library/engine/16x9/polisher-callouts/EquationFormulaCard';
import { SideBySideComparisonBanner, type ComparisonSide } from '@/Visual Library/engine/16x9/polisher-callouts/SideBySideComparisonBanner';
import { KineticTypographyEngine } from '@/Visual Library/engine/shared/overlays/KineticTypographyEngine';
import { MOTION_CURVES } from '@/Visual Library/engine/16x9/designSystem';
import { MicroTemplateRenderer } from '@/Visual Library/engine/micro-templates/MicroTemplateRenderer';
import { resolveVisualTokensFromMainPipeline } from '@/Visual Library/engine/core/mainPipelineBridge';
import type { FacecamVisualBeat, FaceSafePlacement } from '../../../services/ai/facecamBeatPlanner';
import {
  planAutonomousTypographyAndStyle,
  detectScreenSyncMoments,
  type PlannedTypographyItem,
} from '../../../services/ai/aiPolisherDirector';

export interface OverlayLayerItem {
  id: string;
  url: string;
  type: 'image' | 'video';
  title?: string;
  startSeconds?: number;
  durationSeconds?: number;
  position?: 'top-right' | 'top-left' | 'bottom-right' | 'center';
  isCutaway?: boolean; // When true, cuts away full screen like top creator B-roll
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
  punchInIntensity?: "subtle" | "medium" | "dramatic";
  silenceJumpCuts?: boolean;
  silenceSensitivity?: "tight" | "normal" | "gentle";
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

export function AiVideoPolisher({
  removeAiWatermark = false,
  mediaSrc = '',
  mediaItems = [],
  layerItems = [],
  title = 'AI YouTube Video Polisher',
  smartPunchIns = true,
  punchInIntensity = "medium",
  silenceJumpCuts = true,
  silenceSensitivity = "normal",
  captions = [],
  captionStyle = 'Pop Word',
  captionPosition = 'bottom',
  bgmUrl = '',
  bgmVolume = 0.12,
  enableSfx = true,
  durationSeconds = 60,
  sourceAudioVolume = 1,
  aspectRatio = '16:9',
  brandWatermark = false,
  retentionWords = [
    { word: 'RETHINK', atSeconds: 17 },
    { word: 'THE PROOF', atSeconds: 35 },
    { word: 'THE SECRET', atSeconds: 52 },
    { word: 'RULE #1', atSeconds: 70 },
  ],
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

  // 1. SMART CAMERA PUNCH-IN (+15% Zoom Cut on Alternating Sentence Rhythm)
  const zoomCycle = 135; // ~4.5 seconds at 30fps
  const isPunchedIn = smartPunchIns && (Math.floor(frame / zoomCycle) % 2 === 1);
  const zoomSpring = spring({
    frame: frame % zoomCycle,
    fps,
    config: { damping: 14, mass: 0.6 },
  });
  const maxZoom = punchInIntensity === 'subtle' ? 1.05 : punchInIntensity === 'dramatic' ? 1.18 : 1.12;
  const cameraScale = isPunchedIn
    ? interpolate(zoomSpring, [0, 1], [1.0, maxZoom])
    : interpolate(zoomSpring, [0, 1], [maxZoom, 1.0]);

  // 2. PRIMARY FULLSCREEN MEDIA RESOLUTION
  const activeMediaSrc = mediaSrc || (mediaItems.length > 0 ? mediaItems[0].url : '');
  const isAudioMedia = /\.(mp3|wav|m4a|aac|ogg|flac)(\?|$)/i.test(activeMediaSrc || '');

  // 3. OVERLAY LAYER (Picture-in-Picture Callout or Full B-Roll Cutaway)
  // Smart Screen Recording Sync: Auto-detects verbal triggers in speech ("as you can see", "look at my screen")
  const screenCues = React.useMemo(() => {
    return detectScreenSyncMoments(captions, layerItems as any);
  }, [captions, layerItems]);

  const activeOverlay = layerItems.find((layer) => {
    const matchedCue = screenCues.find((c) => c.matchedAssetId === layer.id || c.title === layer.title);
    const start = layer.startSeconds ?? (matchedCue?.timestampSeconds ?? 4);
    const dur = layer.durationSeconds ?? (matchedCue?.recommendedDurationSeconds ?? 4.5);
    return currentSeconds >= start && currentSeconds <= start + dur;
  }) || (layerItems.length > 0 && currentSeconds >= 4 && currentSeconds <= 8 ? layerItems[0] : null);

  const matchedActiveCue = screenCues.find(
    (c) => currentSeconds >= c.timestampSeconds && currentSeconds <= c.timestampSeconds + c.recommendedDurationSeconds
  );

  // Check if this overlay acts as a full B-roll cutaway (e.g. between seconds 4 and 8.5)
  const isFullCutaway = Boolean(
    activeOverlay && (activeOverlay.isCutaway || matchedActiveCue?.cutType === 'full-cutaway' || (currentSeconds >= 4 && currentSeconds <= 8.5))
  );

  // Entrance spring for overlay PIP
  const pipSpring = spring({
    frame: Math.max(0, frame - 15),
    fps,
    config: { damping: 13, mass: 0.7 },
  });
  const pipScale = interpolate(pipSpring, [0, 1], [0.85, 1.0]);
  const pipOpacity = interpolate(pipSpring, [0, 1], [0, 1], {
    easing: MOTION_CURVES.easeOutExpo,
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  // 4. AUTONOMOUS KINETIC TYPOGRAPHY (25 Kinetic Animations with Dynamic Duration)
  const allKineticSegments = React.useMemo(() => {
    if (kineticSegments && kineticSegments.length > 0) return kineticSegments;
    if (captions && captions.length > 0) return planAutonomousTypographyAndStyle(captions, fps);
    return [];
  }, [kineticSegments, captions, fps]);

  const activeKinetic = allKineticSegments.find(
    (seg) => currentSeconds >= seg.startSeconds && currentSeconds <= seg.startSeconds + seg.durationSeconds
  );

  // 5. ACTIVE SPOKEN CAPTIONS (Fallback)
  const activeCaption = captions.find(
    (c) => currentSeconds >= (c.start ?? 0) && currentSeconds <= (c.end ?? (c.start ?? 0) + 3)
  );

  // 6. TOP CREATOR FEATURE #1: NEON PROOF STAT DETECTION
  // Automatically detects numbers, currencies ($293,071 / 290,000 / 81% / 10x) and triggers neon callout
  const statRegex = /(?:[\$₹€£]\s*)?\d+(?:[,\.]\d+)*(?:\s*(?:k|m|b|%|x|cr|lakh))?/i;
  const statMatch = activeCaption?.text ? activeCaption.text.match(statRegex) : null;
  const hasStat = Boolean(statMatch && statMatch[0].trim().length >= 2);
  const detectedStat = statMatch ? statMatch[0].trim() : '';

  // 7. TOP CREATOR FEATURE #2: BLACKOUT RETENTION RESET
  const activeRetention = retentionWords.find(
    (r) => currentSeconds >= r.atSeconds && currentSeconds <= r.atSeconds + 1.2
  );

  // 8. FACE-SAFE TRANSPARENT-ALPHA MICRO-TEMPLATE BEAT OVERLAY (keeps 0.25s exit window alive)
  const activeFacecamBeat = React.useMemo(
    () =>
      (facecamBeats || []).find(
        (b) => b && b.enabled !== false && currentSeconds >= b.startSec && currentSeconds <= b.endSec + 0.25
      ) || null,
    [facecamBeats, currentSeconds]
  );

  const beatWordTimestamps = React.useMemo(() => {
    if (!activeFacecamBeat) return undefined;
    const collected: Array<{ word: string; start: number; end: number }> = [];
    for (const seg of captions || []) {
      if (Array.isArray(seg.words)) {
        for (const w of seg.words) {
          if (w.start >= activeFacecamBeat.startSec - 0.1 && w.start <= activeFacecamBeat.endSec + 0.1) {
            collected.push(w);
          }
        }
      }
    }
    return collected.length > 0 ? collected : undefined;
  }, [activeFacecamBeat, captions]);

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
          spokenLanguage: 'en',
        },
      }),
    [creatorStyle, captionStyle, captionPosition]
  );

  return (
    <AbsoluteFill style={{ backgroundColor: '#070B14', overflow: 'hidden' }}>
      {/* Background Music Loop (Ducked at 12% default) */}
      {bgmUrl && bgmUrl !== 'none' && (
        <Audio
          src={resolveAsset(bgmUrl)}
          volume={bgmVolume}
          loop
        />
      )}

      {/* PRIMARY FULLSCREEN VIDEO CANVAS with Dynamic +15% Zoom */}
      {isAudioMedia && activeMediaSrc && (
        <Audio src={resolveAsset(activeMediaSrc)} volume={sourceAudioVolume} />
      )}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          transform: `scale(${cameraScale})`,
          transformOrigin: 'center center',
          transition: 'transform 0.2s cubic-bezier(0.16, 1, 0.3, 1)',
        }}
      >
        {activeMediaSrc && !isAudioMedia ? (
          <OffthreadVideo
            src={resolveAsset(activeMediaSrc)}
            style={{
              width: '100%',
              height: '100%',
              objectFit: 'cover',
            }}
            volume={sourceAudioVolume}
          />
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
            AI YouTube Video Polisher
          </div>
        )}
      </div>

      {/* TOP CREATOR FEATURE #3: FULL B-ROLL CUTAWAY OR PIP CALLOUT */}
      {activeOverlay && (
        isFullCutaway ? (
          // Full-Screen B-Roll Cutaway (Like YouTube Channel Grid or Screenshot Demo at 0:04)
          <div
            style={{
              position: 'absolute',
              inset: 0,
              zIndex: 35,
              backgroundColor: '#FFFFFF',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              animation: 'fadeIn 0.25s ease-in',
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
          // Standard Top-Right Floating Picture-in-Picture Callout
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
        )
      )}

      {/* TOP CREATOR FEATURE #1: NEON PROOF STAT CALLOUT */}
      {hasStat && !activeRetention && (
        <NeonStatCallout
          statText={detectedStat}
          subText={activeCaption?.text && activeCaption.text.length > detectedStat.length ? activeCaption.text.replace(detectedStat, '').trim() : undefined}
          triggerFrame={Math.round((activeCaption?.start ?? 0) * fps)}
          neonColor="#22C55E"
        />
      )}

      {/* TOP CREATOR FEATURE #2: BLACKOUT RETENTION CARD RESET */}
      {activeRetention && (
        <BlackoutRetentionCard
          word={activeRetention.word}
          triggerFrame={Math.round(activeRetention.atSeconds * fps)}
          durationFrames={36}
        />
      )}

      {/* TOP CREATOR FEATURE #4: ANIMATED CURVED ARROW CALLOUT */}
      {(() => {
        const activeArrow = curvedArrows.find((arrow) => {
          const dur = arrow.durationSeconds ?? 3.5;
          return currentSeconds >= arrow.atSeconds && currentSeconds <= arrow.atSeconds + dur;
        }) || (activeOverlay && !isFullCutaway && currentSeconds >= (activeOverlay.startSeconds ?? 4) + 0.3 && currentSeconds <= (activeOverlay.startSeconds ?? 4) + 3.8 ? {
          label: 'KEY EVIDENCE',
          direction: 'down-left' as const,
          atSeconds: (activeOverlay.startSeconds ?? 4) + 0.3,
          x: '55%',
          y: '45px',
          color: '#EF4444',
        } : null);

        if (!activeArrow) return null;

        return (
          <div
            style={{
              position: 'absolute',
              left: activeArrow.x ?? '50%',
              top: activeArrow.y ?? '100px',
              zIndex: 48,
              pointerEvents: 'none',
            }}
          >
            <CurvedArrowCallout
              label={activeArrow.label}
              direction={activeArrow.direction}
              color={activeArrow.color || '#EF4444'}
              triggerFrame={Math.round(activeArrow.atSeconds * fps)}
            />
          </div>
        );
      })()}

      {/* TOP CREATOR FEATURE #5: MULTI-STEP EQUATION / FORMULA CARD */}
      {(() => {
        if (!equationFormula) return null;
        const dur = equationFormula.durationSeconds ?? 5;
        if (currentSeconds < equationFormula.atSeconds || currentSeconds > equationFormula.atSeconds + dur) return null;

        return (
          <EquationFormulaCard
            step1={equationFormula.step1}
            operator1={equationFormula.operator1}
            step2={equationFormula.step2}
            operator2={equationFormula.operator2}
            result={equationFormula.result}
            triggerFrame={Math.round(equationFormula.atSeconds * fps)}
          />
        );
      })()}

      {/* TOP CREATOR FEATURE #6: SIDE-BY-SIDE SPLIT COMPARISON BANNER */}
      {(() => {
        if (!comparisonBanner) return null;
        const dur = comparisonBanner.durationSeconds ?? 5.5;
        if (currentSeconds < comparisonBanner.atSeconds || currentSeconds > comparisonBanner.atSeconds + dur) return null;

        return (
          <SideBySideComparisonBanner
            left={comparisonBanner.left}
            right={comparisonBanner.right}
            triggerFrame={Math.round(comparisonBanner.atSeconds * fps)}
          />
        );
      })()}

      {/* CINEMA COLOR GRADE ADJUSTMENT LAYER (+15% Saturation, +20% Contrast, Lowered Shadows) */}
      {cinemaAdjustmentLayer && (
        <div
          style={{
            position: 'absolute',
            inset: 0,
            zIndex: 38,
            pointerEvents: 'none',
            backdropFilter: 'saturate(1.15) contrast(1.20) brightness(0.96)',
            WebkitBackdropFilter: 'saturate(1.15) contrast(1.20) brightness(0.96)',
          }}
        >
          <div
            style={{
              position: 'absolute',
              inset: 0,
              backgroundColor: '#0A0F1D',
              opacity: 0.06,
              mixBlendMode: 'color-burn',
              pointerEvents: 'none',
            }}
          />
        </div>
      )}

      {/* AUTONOMOUS KINETIC TYPOGRAPHY (25 KINETIC ANIMATIONS WITH DYNAMIC DURATION) */}
      {activeKinetic && !hasStat && !activeRetention ? (
        <KineticTypographyEngine
          segment={activeKinetic}
          aspectRatio="16:9"
        />
      ) : activeCaption && !hasStat && !activeRetention ? (
        <div
          style={{
            position: 'absolute',
            bottom: 72,
            left: '10%',
            right: '10%',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 40,
            pointerEvents: 'none',
          }}
        >
          <div
            style={{
              padding: '14px 28px',
              borderRadius: 18,
              background: 'rgba(7, 11, 20, 0.88)',
              backdropFilter: 'blur(16px)',
              border: '1.5px solid rgba(255, 109, 0, 0.55)',
              boxShadow: '0 16px 36px rgba(0, 0, 0, 0.75), 0 0 20px rgba(255, 87, 34, 0.25)',
              maxWidth: '85%',
              textAlign: 'center',
            }}
          >
            <span
              style={{
                fontFamily: 'Montserrat, sans-serif',
                fontSize: 34,
                fontWeight: 900,
                letterSpacing: '-0.02em',
                color: '#FFFFFF',
                textShadow: '0 2px 10px rgba(0, 0, 0, 0.8)',
              }}
            >
              {activeCaption.text}
            </span>
          </div>
        </div>
      ) : null}

      {/* FACE-SAFE MICRO-TEMPLATE OVERLAY (TRANSPARENT ALPHA + SMOOTH EXIT) */}
      {activeFacecamBeat && (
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

      {/* JUMP CUT / POLISHER STATUS WATERMARK (OPTIONAL) */}
      {brandWatermark && <BrandWatermark />}
    </AbsoluteFill>
  );
}

export const AiVideoPolisherComposition = () => (
  <Composition
    id="AI-VIDEO-POLISHER"
    component={AiVideoPolisher}
    durationInFrames={1800} // default 60s
    fps={30}
    width={1920}
    height={1080}
    defaultProps={{
      title: 'AI YouTube Video Polisher',
      smartPunchIns: true,
      silenceJumpCuts: true,
      durationSeconds: 60,
      aspectRatio: '16:9' as const,
      bgmVolume: 0.12,
      captionStyle: 'Pop Word',
    }}
    calculateMetadata={({ props }) => {
      const p = props as AiVideoPolisherProps;
      const rawDur = Number(p.durationSeconds) || 60;
      const durationSeconds = Math.max(5, Math.min(300, rawDur));
      return {
        durationInFrames: Math.round(durationSeconds * 30),
        fps: 30,
        width: 1920,
        height: 1080,
      };
    }}
  />
);
