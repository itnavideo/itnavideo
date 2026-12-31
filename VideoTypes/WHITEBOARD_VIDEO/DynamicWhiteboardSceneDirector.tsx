import { createGoogleFontLoader } from '@/services/engine/google-fonts';
const loadBalsamiqSans = createGoogleFontLoader('BalsamiqSans');
const loadPermanentMarker = createGoogleFontLoader('PermanentMarker');
const loadCaveat = createGoogleFontLoader('Caveat');
const loadComicNeue = createGoogleFontLoader('ComicNeue');
const loadHandlee = createGoogleFontLoader('Handlee');
const loadShadowsIntoLight = createGoogleFontLoader('ShadowsIntoLight');
const loadSchoolbell = createGoogleFontLoader('Schoolbell');
const loadIndieFlower = createGoogleFontLoader('IndieFlower');
const loadComicRelief = createGoogleFontLoader('ComicRelief');
const loadGochiHand = createGoogleFontLoader('GochiHand');
const loadKalam = createGoogleFontLoader('Kalam');
const loadArchitectsDaughter = createGoogleFontLoader('ArchitectsDaughter');
const loadJakarta = createGoogleFontLoader('PlusJakartaSans');
const loadNotoNastaliqUrdu = createGoogleFontLoader('NotoNastaliqUrdu');
const loadNotoSansDevanagari = createGoogleFontLoader('NotoSansDevanagari');

import React, { useMemo } from 'react';
import { Img, interpolate, spring, useCurrentFrame, useVideoConfig } from '@/services/engine/runtime';
import { safeResolveMediaSrc } from '../utils/safeMedia';
import { Whiteboard2DIcon } from '@/video-components/shared/graphics/Whiteboard2DIcon';
import { WhiteboardHand } from '@/video-components/shared/graphics/WhiteboardHand';
import { WhiteboardFlowArrow } from '@/video-components/shared/graphics/WhiteboardFlowArrow';
import type { WhiteboardScene, WhiteboardExplanationLine } from '@/services/ai/whiteboardPlanner';
import { useVideoVisualTheme } from '../theme/VideoVisualTheme';
import type { VideoVisualTheme } from '@/services/design/visualDesignSystem';

// Lazy font loader cache: loads ONLY the selected handwriting font + 1 base sans-serif family
const FONT_CACHE: Record<string, string> = {};

function loadSingleFont(key: string, loader: () => { fontFamily: string }, fallbackStack: string): string {
  if (!FONT_CACHE[key]) {
    try {
      const { fontFamily } = loader();
      FONT_CACHE[key] = `${fontFamily}, ${fallbackStack}`;
    } catch {
      FONT_CACHE[key] = fallbackStack;
    }
  }
  return FONT_CACHE[key];
}

const FONT_SANS = loadSingleFont('jakarta', loadJakarta, 'system-ui, sans-serif');

export const getWhiteboardFont = (
  personality: string = 'balsamiq',
  language: 'ur' | 'hi' | 'en' = 'en',
  direction: 'rtl' | 'ltr' = 'ltr'
): string => {
  if (language === 'ur' || direction === 'rtl') {
    return loadSingleFont('noto-nastaliq-urdu', loadNotoNastaliqUrdu, "'Noto Nastaliq Urdu', 'Gulzar', serif");
  }
  if (language === 'hi') {
    return loadSingleFont('noto-sans-devanagari', loadNotoSansDevanagari, "'Noto Sans Devanagari', 'Kalam', sans-serif");
  }
  switch (personality) {
    case 'balsamiq':
      return loadSingleFont('balsamiq', loadBalsamiqSans, "'Balsamiq Sans', cursive, sans-serif");
    case 'permanent':
    case 'permanent-marker':
      return loadSingleFont('permanent-marker', loadPermanentMarker, "'Permanent Marker', cursive, sans-serif");
    case 'kids-hand':
    case 'gochi-hand':
      return loadSingleFont('gochi-hand', loadGochiHand, "'Gochi Hand', cursive, sans-serif");
    case 'comic-neue':
      return loadSingleFont('comic-neue', loadComicNeue, "'Comic Neue', cursive, sans-serif");
    case 'caveat':
    case 'casual':
      return loadSingleFont('caveat', loadCaveat, "'Caveat', cursive, sans-serif");
    case 'shadows':
    case 'shadows-into-light':
      return loadSingleFont('shadows', loadShadowsIntoLight, "'Shadows Into Light', cursive, sans-serif");
    case 'schoolbell':
      return loadSingleFont('schoolbell', loadSchoolbell, "'Schoolbell', cursive, sans-serif");
    case 'handlee':
      return loadSingleFont('handlee', loadHandlee, "'Handlee', cursive, sans-serif");
    case 'indie':
    case 'indie-flower':
      return loadSingleFont('indie-flower', loadIndieFlower, "'Indie Flower', cursive, sans-serif");
    case 'comic-relief':
      return loadSingleFont('comic-relief', loadComicRelief, "'Comic Relief', cursive, sans-serif");
    case 'clean':
      return FONT_SANS;
    case 'architect':
      return loadSingleFont('architect', loadArchitectsDaughter, "'Architects Daughter', cursive, sans-serif");
    case 'marker':
    case 'kalam':
      return loadSingleFont('kalam', loadKalam, "'Kalam', cursive, sans-serif");
    default:
      return loadSingleFont('balsamiq', loadBalsamiqSans, "'Balsamiq Sans', cursive, sans-serif");
  }
};

export interface DynamicWhiteboardSceneDirectorProps {
  scenes: WhiteboardScene[];
  showHand?: boolean;
  handStyle?: string;
  markerColor?: string;
  fontPersonality?: string;
  visualTheme?: string | Partial<VideoVisualTheme>;
  language?: 'ur' | 'hi' | 'en';
  direction?: 'rtl' | 'ltr';
  irManifest?: Record<string, unknown>;
  renderManifest?: Record<string, unknown>;
}

/**
 * DynamicWhiteboardSceneDirector
 * Implements the 9:16 Vertical Archetype Layout Engine:
 * - Maps each 5-10s beat to a dedicated, dynamically chosen archetype.
 * - Enforces the 9:16 mobile safe area (x: 40-1040, y: 120-1500, bottom 20% clear for captions).
 * - Animates vector marker strokes and tracks pen tip coordinates with WhiteboardHand.
 * - Supports 12 archetypes: hero_center, keyword_slam, split_comparison, stat_callout, step_ladder, hub_spoke, etc.
 */

// Infinite Whiteboard Canvas Coordinates (Smooth camera pan & zoom between scenes)
const CANVAS_WAYPOINTS = [
  { x: 0, y: 0, zoom: 1.00 },        // Scene 0: Hook / Intro
  { x: 80, y: -45, zoom: 0.98 },     // Scene 1: Glide down-right
  { x: -90, y: 60, zoom: 1.04 },     // Scene 2: Glide left
  { x: 0, y: 90, zoom: 0.96 },       // Scene 3: Glide down
  { x: 100, y: 70, zoom: 1.02 },     // Scene 4: Diagonal
  { x: 0, y: 0, zoom: 1.08 },        // Scene 5: Zoom in on stat callout
  { x: -110, y: -50, zoom: 0.97 },   // Scene 6: Breakthrough launch
  { x: 90, y: 0, zoom: 1.00 },       // Scene 7: Step ladder
  { x: -70, y: 80, zoom: 1.03 },     // Scene 8: Split comparison
  { x: 0, y: 0, zoom: 1.00 },        // Scene 9: Final victory
];

export const DynamicWhiteboardSceneDirector: React.FC<DynamicWhiteboardSceneDirectorProps> = ({
  scenes = [],
  showHand = true,
  handStyle = 'classic',
  markerColor = 'auto',
  fontPersonality = 'marker',
  visualTheme,
  language = 'en',
  direction = 'ltr',
  irManifest,
  renderManifest,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const currentTime = frame / fps;
  const theme = useVideoVisualTheme();

  // 1. Identify active scene (prefer explicit scenes, fallback to compiled renderManifest.scenes or irManifest.scenes)
  const manifestScenes = useMemo(() => {
    if (Array.isArray(renderManifest?.scenes) && renderManifest.scenes.length > 0) {
      return renderManifest.scenes as unknown as WhiteboardScene[];
    }
    if (Array.isArray(irManifest?.scenes) && irManifest.scenes.length > 0) {
      return irManifest.scenes as unknown as WhiteboardScene[];
    }
    return [];
  }, [renderManifest, irManifest]);
  const safeScenes = Array.isArray(scenes) && scenes.length > 0 ? scenes : manifestScenes;
  const activeSceneIndex = useMemo(() => {
    if (!safeScenes.length) return 0;
    const idx = safeScenes.findIndex(s => currentTime >= s.startTime && currentTime < s.endTime);
    if (idx !== -1) return idx;
    // Never jump back to scene 0 on a gap: pick the latest scene that already started
    const precedingIdx = safeScenes.findLastIndex((s) => currentTime >= s.startTime);
    if (precedingIdx !== -1) return precedingIdx;
    return 0;
  }, [safeScenes, currentTime]);

  const scene = safeScenes[activeSceneIndex] || safeScenes[0];
  if (!scene) return null;

  // Scene relative timing
  const sceneStartFrame = Math.round(scene.startTime * fps);
  const sceneDurationFrames = Math.max(1, Math.round(scene.duration * fps));
  const sceneLocalFrame = Math.max(0, frame - sceneStartFrame);
  const sceneProgress = Math.min(1, sceneLocalFrame / sceneDurationFrames);

  // Entrance spring
  const entranceSpring = spring({
    frame: sceneLocalFrame,
    fps,
    config: { damping: 16, stiffness: 120, mass: 0.8 },
  });

  // Deterministic 4-mode transition dispatcher with predictable start/end frame ranges
  const transitionFrames = Math.round(0.4 * fps);
  const isExiting = sceneLocalFrame > sceneDurationFrames - transitionFrames;
  const exitProgress = isExiting
    ? interpolate(sceneLocalFrame, [sceneDurationFrames - transitionFrames, sceneDurationFrames], [0, 1], {
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
    })
    : 0;

  const transitionState = useMemo(() => {
    const mode = scene.animationPlan?.transitionOut || scene.transition || 'camera_pan';
    if (mode === 'erase_wipe') {
      return {
        stageOpacity: 1 - exitProgress * 0.25,
        stageTransform: `scale(${interpolate(entranceSpring, [0, 1], [0.96, 1])})`,
        showEraseWipe: exitProgress > 0,
      };
    }
    if (mode === 'element_exit') {
      const enterY = interpolate(entranceSpring, [0, 1], [44, 0]);
      const exitY = exitProgress * 70;
      return {
        stageOpacity: Math.min(entranceSpring, 1 - exitProgress),
        stageTransform: `translateY(${enterY + exitY}px) scale(${interpolate(entranceSpring, [0, 1], [0.95, 1])})`,
        showEraseWipe: false,
      };
    }
    if (mode === 'match_cut') {
      const enterScale = interpolate(entranceSpring, [0, 1], [1.08, 1]);
      const exitScale = 1 + exitProgress * 0.10;
      return {
        stageOpacity: 1,
        stageTransform: `scale(${enterScale * exitScale})`,
        showEraseWipe: false,
      };
    }
    // camera_pan (default)
    return {
      stageOpacity: 1 - exitProgress * 0.15,
      stageTransform: `translateX(${-exitProgress * 120}px) scale(${interpolate(entranceSpring, [0, 1], [0.96, 1])})`,
      showEraseWipe: false,
    };
  }, [scene.transition, scene.animationPlan?.transitionOut, entranceSpring, exitProgress]);


  const resolvedMarkerColor = markerColor === 'charcoal' ? '#0F172A'
    : markerColor === 'blue' ? '#2563EB'
      : markerColor === 'crimson' ? '#DC2626'
        : markerColor === 'emerald' ? '#059669'
          : markerColor === 'amber' ? '#D97706'
            : (markerColor && markerColor !== 'auto' ? markerColor : undefined);

  const manifestPalette = (renderManifest?.bible as { palette?: { primary?: string } } | undefined)?.palette;
  const manifestAccent = manifestPalette?.primary;
  const accentColor = resolvedMarkerColor || scene.accentColor || manifestAccent || theme?.colors?.primary || theme?.colors?.accent || '#2563EB';

  // ── Infinite Canvas Camera Panning & Zooming (SeeKen Canvas Glide) ─────────
  const prevWaypoint = CANVAS_WAYPOINTS[Math.max(0, activeSceneIndex - 1) % CANVAS_WAYPOINTS.length];
  const currWaypoint = CANVAS_WAYPOINTS[activeSceneIndex % CANVAS_WAYPOINTS.length];

  // Camera spring easing for smooth glide across the infinite whiteboard plane
  const cameraSpring = spring({
    frame: sceneLocalFrame,
    fps,
    config: { damping: 18, stiffness: 60, mass: 1.1 },
  });

  const panX = interpolate(cameraSpring, [0, 1], [prevWaypoint.x, currWaypoint.x]);
  const panY = interpolate(cameraSpring, [0, 1], [prevWaypoint.y, currWaypoint.y]);
  const zoom = interpolate(cameraSpring, [0, 1], [prevWaypoint.zoom, currWaypoint.zoom]);


  // Archetype- & drawing-aware pen-tip coordinate system synchronized with stroke reveal
  const handCoords = useMemo(() => {
    const arch = scene.archetype;
    const hasExpl = Boolean(scene.explanationLines?.length || scene.supportingItems?.length);
    const titleY = arch === 'keyword_slam' ? 480 : arch === 'split_story' ? 320 : 220;

    const heroBox =
      arch === 'split_story'
        ? { cx: 540, cy: 880, r: 170 }
        : arch === 'keyword_slam'
          ? { cx: 540, cy: 880, r: 160 }
          : arch === 'split_comparison' || arch === 'before_after'
            ? { cx: 540, cy: 840, r: 190 }
            : arch === 'stat_callout' || arch === 'chart_scene'
              ? { cx: 540, cy: 820, r: 210 }
              : arch === 'step_ladder' || arch === 'checklist' || arch === 'funnel_pyramid'
                ? { cx: 480, cy: 820, r: 200 }
                : arch === 'character_bubble'
                  ? { cx: 540, cy: 1120, r: 170 }
                  : { cx: 540, cy: hasExpl ? 920 : 800, r: 185 };

    const sampleWaypoints = (pts: Array<{ p: number; x: number; y: number }>, t: number) => {
      let segIdx = 0;
      for (let i = 0; i < pts.length - 1; i++) {
        if (t >= pts[i].p && t <= pts[i + 1].p) {
          segIdx = i;
          break;
        }
      }
      const p0 = pts[segIdx];
      const p1 = pts[segIdx + 1] || p0;
      const span = Math.max(0.001, p1.p - p0.p);
      const frac = Math.min(1, Math.max(0, (t - p0.p) / span));
      return {
        x: interpolate(frac, [0, 1], [p0.x, p1.x]),
        y: interpolate(frac, [0, 1], [p0.y, p1.y]),
      };
    };

    const getDrawingWaypoints = (drawingId: string, cx: number, cy: number, r: number) => {
      if (drawingId.includes('chart') || drawingId.includes('growth')) {
        return [
          { p: 0.0, x: cx - r, y: cy + r * 0.6 },
          { p: 0.25, x: cx - r * 0.4, y: cy + r * 0.2 },
          { p: 0.5, x: cx, y: cy + r * 0.35 },
          { p: 0.75, x: cx + r * 0.5, y: cy - r * 0.35 },
          { p: 1.0, x: cx + r * 0.9, y: cy - r * 0.7 },
        ];
      }
      if (drawingId.includes('target') || drawingId.includes('cycle') || drawingId.includes('jar') || drawingId.includes('bulb')) {
        return [
          { p: 0.0, x: cx, y: cy - r * 0.85 },
          { p: 0.25, x: cx + r * 0.85, y: cy },
          { p: 0.5, x: cx, y: cy + r * 0.85 },
          { p: 0.75, x: cx - r * 0.85, y: cy },
          { p: 1.0, x: cx, y: cy - r * 0.5 },
        ];
      }
      if (arch === 'step_ladder' || arch === 'checklist' || arch === 'funnel_pyramid') {
        return [
          { p: 0.0, x: cx - r * 0.7, y: cy - r * 0.8 },
          { p: 0.33, x: cx + r * 0.7, y: cy - r * 0.3 },
          { p: 0.66, x: cx - r * 0.6, y: cy + r * 0.25 },
          { p: 1.0, x: cx + r * 0.7, y: cy + r * 0.75 },
        ];
      }
      return [
        { p: 0.0, x: cx - r * 0.75, y: cy - r * 0.65 },
        { p: 0.25, x: cx + r * 0.75, y: cy - r * 0.65 },
        { p: 0.5, x: cx + r * 0.75, y: cy + r * 0.1 },
        { p: 0.75, x: cx - r * 0.75, y: cy + r * 0.1 },
        { p: 1.0, x: cx + r * 0.6, y: cy + r * 0.7 },
      ];
    };

    if (sceneProgress < 0.18) {
      const p = Math.min(1, sceneProgress / 0.16);
      return { x: interpolate(p, [0, 1], [160, 780]), y: titleY, isDrawing: true, opacity: 1 };
    } else if (sceneProgress < 0.25) {
      const p = Math.min(1, (sceneProgress - 0.18) / 0.07);
      return { x: interpolate(p, [0, 1], [160, 420]), y: titleY + 45, isDrawing: true, opacity: 1 };
    } else if (sceneProgress < 0.42 && hasExpl) {
      const p = Math.min(1, (sceneProgress - 0.25) / 0.17);
      const lineIdx = p < 0.5 ? 0 : 1;
      const lineP = (p - lineIdx * 0.5) / 0.5;
      const startX = arch === 'split_story' ? 560 : 180;
      const endX = arch === 'split_story' ? 940 : 760;
      return { x: interpolate(lineP, [0, 1], [startX, endX]), y: titleY + 110 + lineIdx * 52, isDrawing: true, opacity: 1 };
    } else if (sceneProgress < 0.78) {
      const sketchStart = hasExpl ? 0.42 : 0.25;
      const p = Math.min(1, Math.max(0, (sceneProgress - sketchStart) / (0.78 - sketchStart)));
      if (p < 0.75) {
        const outlineP = p / 0.75;
        const pts = getDrawingWaypoints(scene.heroVisual.drawingId || '', heroBox.cx, heroBox.cy, heroBox.r);
        const pt = sampleWaypoints(pts, outlineP);
        return { x: pt.x, y: pt.y, isDrawing: true, opacity: 1 };
      } else if (p < 0.90) {
        const colorP = (p - 0.75) / 0.15;
        const colorPts = [
          { p: 0.0, x: heroBox.cx - heroBox.r * 0.45, y: heroBox.cy - heroBox.r * 0.35 },
          { p: 0.5, x: heroBox.cx + heroBox.r * 0.45, y: heroBox.cy + heroBox.r * 0.1 },
          { p: 1.0, x: heroBox.cx, y: heroBox.cy + heroBox.r * 0.45 },
        ];
        const pt = sampleWaypoints(colorPts, colorP);
        return { x: pt.x, y: pt.y, isDrawing: true, opacity: 1 };
      } else {
        const exitP = (p - 0.90) / 0.10;
        return {
          x: interpolate(exitP, [0, 1], [heroBox.cx, 720]),
          y: interpolate(exitP, [0, 1], [heroBox.cy + heroBox.r * 0.45, 2200]),
          isDrawing: false,
          opacity: 1 - exitP * 0.5,
        };
      }
    } else if (arch === 'split_story' && scene.bottomCards?.length && sceneProgress < 0.92) {
      const p = Math.min(1, Math.max(0, (sceneProgress - 0.78) / 0.14));
      return {
        x: interpolate(p, [0, 1], [240, 840]),
        y: 1320,
        isDrawing: true,
        opacity: 1,
      };
    } else {
      return { x: 720, y: 2200, isDrawing: false, opacity: 0 };
    }
  }, [sceneProgress, scene.archetype, scene.explanationLines, scene.supportingItems, scene.bottomCards, scene.heroVisual.drawingId]);

  return (
    <div
      style={{
        position: 'absolute',
        inset: 0,
        width: 1080,
        height: 1920,
        overflow: 'hidden',
        pointerEvents: 'none',
      }}
    >
      {/* 0. Infinite Whiteboard Paper Texture with Parallax Dot Grid */}
      <div
        style={{
          position: 'absolute',
          inset: -300,
          backgroundImage: 'radial-gradient(#CBD5E1 2px, transparent 2px)',
          backgroundSize: '40px 40px',
          opacity: 0.38,
          transform: `translate(${panX * 0.3}px, ${panY * 0.3}px)`,
          willChange: 'transform',
          contain: 'strict',
          pointerEvents: 'none',
        }}
      />

      {/* Infinite Canvas Camera Viewport: Glides & Zooms smoothly between scenes */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          width: 1080,
          height: 1920,
          transform: `translate(${panX}px, ${panY}px) scale(${zoom})`,
          transformOrigin: '540px 960px',
        }}
      >
        {/* 9:16 Safe Area Stage Container */}
        <div
          dir={direction}
          style={{
            position: 'absolute',
            top: 140,
            left: 60,
            right: 60,
            bottom: 380, // Leaves bottom 20% safe for subtitles & platform UI
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'space-between',
            opacity: transitionState.stageOpacity,
            transform: transitionState.stageTransform,
          }}
        >
          {/* Render Specific Archetype with live writing & drawing reveals */}
          {renderArchetypeContent(scene, sceneLocalFrame, fps, accentColor, sceneProgress, fontPersonality, language, direction)}
        </div>

        {/* Real Photorealistic Hand Holding Marker */}
        {showHand && (
          <WhiteboardHand
            handStyle={handStyle}
            targetX={handCoords.x}
            targetY={handCoords.y}
            isDrawing={handCoords.isDrawing}
            opacity={handCoords.opacity}
            scale={1.25}
          />
        )}


      </div>

      {/* Erase Wipe Transition Overlay */}
      {transitionState.showEraseWipe && (
        <div
          style={{
            position: 'absolute',
            top: 0,
            bottom: 0,
            left: 0,
            width: `${exitProgress * 100}%`,
            background: 'linear-gradient(90deg, rgba(241,245,249,0.98) 85%, rgba(241,245,249,0) 100%)',
            borderRight: '6px dashed #94A3B8',
            zIndex: 40,
          }}
        />
      )}
    </div>
  );
};

// ─────────────────────────────────────────────────────────────────────────────
// ARCHETYPE RENDERERS (Clean Named Slots & Responsive 9:16 Flow)
// ─────────────────────────────────────────────────────────────────────────────

function renderBidiSegment(text: string): React.ReactNode {
  const tokens = text.split(/([A-Za-z0-9][A-Za-z0-9:._\-\/ ]*[A-Za-z0-9]|[A-Za-z0-9]+)/g);
  return tokens.map((tok, i) => {
    if (!tok) return null;
    if (/^[A-Za-z0-9]/.test(tok)) {
      return (
        <bdi key={i} dir="ltr" style={{ unicodeBidi: 'isolate' }}>
          {tok}
        </bdi>
      );
    }
    return <React.Fragment key={i}>{tok}</React.Fragment>;
  });
}

function renderHighlightedText(line: WhiteboardExplanationLine, isRtl: boolean = false) {
  if (!line.highlightWord || !line.text.toLowerCase().includes(line.highlightWord.toLowerCase())) {
    return <span>{isRtl ? renderBidiSegment(line.text) : line.text}</span>;
  }
  const escaped = line.highlightWord.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const parts = line.text.split(new RegExp(`(${escaped})`, 'gi'));
  return (
    <>
      {parts.map((part, pIdx) => {
        const isMatch = part.toLowerCase() === line.highlightWord!.toLowerCase();
        if (isMatch) {
          return (
            <span
              key={pIdx}
              style={{
                color: line.highlightColor || '#DC2626',
                fontWeight: 900,
                textDecoration: 'underline',
                textDecorationThickness: '3px',
                textUnderlineOffset: '6px',
                textDecorationColor: line.highlightColor || '#DC2626',
              }}
            >
              {isRtl ? renderBidiSegment(part) : part}
            </span>
          );
        }
        return <span key={pIdx}>{isRtl ? renderBidiSegment(part) : part}</span>;
      })}
    </>
  );
}

function renderSceneTopHeader(
  scene: WhiteboardScene,
  activeHandwritingFont: string,
  accentColor: string,
  titleWriteProgress: number,
  underlineProgress: number,
  isRtl: boolean = false,
  language: 'ur' | 'hi' | 'en' = 'en'
) {
  const revealClip = isRtl
    ? `inset(0 0 0 ${(1 - titleWriteProgress) * 100}%)`
    : `inset(0 ${(1 - titleWriteProgress) * 100}% 0 0)`;
  return (
    <div className="w-full text-center px-4 flex flex-col items-center">
      {/* Scene Timing Tag: e.g. SCENE 1 (0:00 - 0:04) */}
      <div
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: 8,
          padding: '6px 18px',
          borderRadius: 999,
          backgroundColor: '#FFFFFF',
          border: '2px solid #E2E8F0',
          fontFamily: activeHandwritingFont,
          fontSize: 22,
          fontWeight: 700,
          color: '#64748B',
          marginBottom: 10,
          boxShadow: '0 2px 8px rgba(0,0,0,0.04)',
        }}
      >
        <span>📍</span>
        <span>{scene.timeLabel || `SCENE ${scene.sceneIndex + 1}`}</span>
      </div>

      {/* Main Punchy Headline with Live Writing Clip Path */}
      <div
        dir={isRtl ? 'rtl' : 'ltr'}
        style={{
          fontFamily: activeHandwritingFont,
          fontSize: isRtl
            ? (scene.headline.length > 28 ? 42 : 50)
            : (scene.headline.length > 26 ? 44 : 54),
          fontWeight: 800,
          color: '#0F172A',
          lineHeight: isRtl ? 1.65 : language === 'hi' ? 1.35 : 1.15,
          textTransform: isRtl || language === 'hi' ? 'none' : 'uppercase',
          unicodeBidi: 'plaintext',
          clipPath: revealClip,
          display: 'inline-block',
          maxWidth: '94%',
        }}
      >
        {isRtl ? renderBidiSegment(scene.headline) : scene.headline}
      </div>
      <div
        style={{
          height: 4,
          width: 140 * underlineProgress,
          backgroundColor: accentColor,
          margin: '10px auto 0',
          borderRadius: 2,
          opacity: underlineProgress > 0 ? 1 : 0,
        }}
      />
    </div>
  );
}

function renderExplanationBlock(
  explanationLines: WhiteboardExplanationLine[] | undefined,
  activeHandwritingFont: string,
  accentColor: string,
  revealProgress: number,
  isRtl: boolean = false
) {
  if (!explanationLines || explanationLines.length === 0) return null;

  return (
    <div
      style={{
        width: '100%',
        maxWidth: 880,
        backgroundColor: '#FFFFFF',
        border: '2.5px solid #E2E8F0',
        borderRadius: 22,
        padding: '18px 26px',
        boxShadow: '0 6px 20px -4px rgba(15,23,42,0.06)',
        opacity: revealProgress,
        transform: `translateY(${(1 - revealProgress) * 16}px)`,
        display: 'flex',
        flexDirection: 'column',
        gap: 12,
      }}
    >
      {explanationLines.map((line, idx) => {
        const lineReveal = Math.min(1, Math.max(0, (revealProgress - idx * 0.25) / 0.5));
        return (
          <div
            key={idx}
            style={{
              display: 'flex',
              alignItems: 'flex-start',
              gap: 14,
              opacity: lineReveal,
              transform: `translateX(${(1 - lineReveal) * 20}px)`,
            }}
          >
            <span
              style={{
                fontFamily: activeHandwritingFont,
                fontSize: 26,
                fontWeight: 900,
                color: line.highlightColor || accentColor,
                lineHeight: 1.3,
                flexShrink: 0,
              }}
            >
              ✓
            </span>
            <div
              dir={isRtl ? 'rtl' : 'ltr'}
              style={{
                fontFamily: activeHandwritingFont,
                fontSize: isRtl ? 28 : 30,
                fontWeight: 700,
                color: '#1E293B',
                lineHeight: isRtl ? 1.85 : 1.35,
                textAlign: isRtl ? 'right' : 'left',
                unicodeBidi: 'plaintext',
                flex: 1,
              }}
            >
              {renderHighlightedText(line, isRtl)}
            </div>
          </div>
        );
      })}
    </div>
  );
}

function renderArchetypeContent(
  scene: WhiteboardScene,
  localFrame: number,
  fps: number,
  accentColor: string,
  sceneProgress: number = 0,
  fontPersonality: string = 'marker',
  language: 'ur' | 'hi' | 'en' = 'en',
  direction: 'rtl' | 'ltr' = 'ltr'
) {
  const isRtl = direction === 'rtl' || language === 'ur';
  const activeHandwritingFont = getWhiteboardFont(fontPersonality, language, direction);
  const { archetype, headline, heroVisual, supportingItems, statData, comparisonData } = scene;
  const titleClipPath = isRtl
    ? `inset(0 0 0 ${(1 - Math.min(1, Math.max(0, sceneProgress / 0.24))) * 100}%)`
    : `inset(0 ${(1 - Math.min(1, Math.max(0, sceneProgress / 0.24))) * 100}% 0 0)`;

  // Progressive Writing & Drawing Timing (anchored to exact spoken timestamps when available)
  const currentTimeSec = scene.startTime + localFrame / fps;
  const syncProgress = (appearAtSec: number | undefined, fallbackProgress: number, animDurSec: number = 0.55): number => {
    if (typeof appearAtSec === 'number' && Number.isFinite(appearAtSec)) {
      const leadStart = appearAtSec - 0.12;
      return Math.min(1, Math.max(0, (currentTimeSec - leadStart) / animDurSec));
    }
    return fallbackProgress;
  };

  const anim = scene.animationPlan;
  const titleWriteProgress = syncProgress(
    anim?.headlineAppearSec,
    Math.min(1, Math.max(0, sceneProgress / 0.24)),
    0.55
  );
  const underlineProgress = syncProgress(
    anim?.highlightAppearSec,
    Math.min(1, Math.max(0, (sceneProgress - 0.26) / 0.08)),
    0.35
  );
  const textRevealProgress = syncProgress(
    anim?.highlightAppearSec,
    Math.min(1, Math.max(0, (sceneProgress - 0.22) / 0.22)),
    0.50
  );
  const heroDrawProgress = syncProgress(
    anim?.heroDrawSec ?? scene.heroVisual?.appearAtSec,
    Math.min(1, Math.max(0, (sceneProgress - 0.34) / 0.38)),
    0.75
  );
  const bottomRevealProgress = Math.min(1, Math.max(0, (sceneProgress - 0.72) / 0.15));

  // 0. SPLIT STORY (Rich 4-Zone Visual Storyboard — authored dynamically by AI Director)
  if (archetype === 'split_story') {
    const thoughtProg = syncProgress(anim?.characterAppearSec ?? scene.thoughtAppearAtSec, Math.min(1, Math.max(0, (sceneProgress - 0.14) / 0.18)), 0.55);
    const bracketProg = syncProgress(anim?.arrowDrawSec, Math.min(1, Math.max(0, (sceneProgress - 0.26) / 0.20)), 0.50);
    const centerProg = syncProgress(anim?.arrowDrawSec, Math.min(1, Math.max(0, (sceneProgress - 0.40) / 0.22)), 0.55);
    const sideNoteProg = syncProgress(scene.sideNoteAppearAtSec, Math.min(1, Math.max(0, (sceneProgress - 0.56) / 0.18)), 0.55);
    const bottomGridProg = Math.min(1, Math.max(0, (sceneProgress - 0.70) / 0.20));

    const upperItems = (supportingItems && supportingItems.length > 0
      ? supportingItems
      : (scene.explanationLines || []).map((el, i) => ({
          id: `expl-${i}`,
          text: el.text,
          drawingId: heroVisual.drawingId,
        }))
    ).slice(0, 3);

    const payoffCards = (scene.bottomCards && scene.bottomCards.length > 0
      ? scene.bottomCards
      : upperItems.map((u) => ({ label: u.text, drawingId: u.drawingId || heroVisual.drawingId }))
    ).slice(0, 3);

    const headlineWords = headline.split(' ').filter(Boolean);
    const splitAt = Math.max(1, Math.ceil(headlineWords.length * 0.45));
    const titlePart1 = headlineWords.slice(0, splitAt).join(' ');
    const titlePart2 = headlineWords.slice(splitAt).join(' ');

    return (
      <div style={{ width: '100%', height: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', padding: '8px 8px' }}>
        {/* ZONE 1: Hand-Drawn Title with Sparkle Dashes & Underline */}
        <div style={{ width: '100%', display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center', paddingTop: 4 }}>
          <div
            dir={isRtl ? 'rtl' : 'ltr'}
            style={{
              fontFamily: activeHandwritingFont,
              fontSize: isRtl ? 44 : 46,
              fontWeight: 900,
              color: '#0F172A',
              lineHeight: isRtl ? 1.5 : 1.12,
              textTransform: 'none',
              unicodeBidi: 'plaintext',
              clipPath: titleClipPath,
            }}
          >
            {isRtl ? (
              renderBidiSegment(headline)
            ) : (
              <>
                <div>{titlePart1}</div>
                {titlePart2 && (
                  <div style={{ color: accentColor || '#2563EB', position: 'relative', display: 'inline-block', padding: '0 26px' }}>
                    <span style={{ position: 'absolute', left: 0, top: 2, fontSize: 24, color: accentColor || '#2563EB' }}>╲</span>
                    {titlePart2}
                    <span style={{ position: 'absolute', right: 0, top: 2, fontSize: 24, color: accentColor || '#2563EB' }}>╱</span>
                  </div>
                )}
              </>
            )}
          </div>
          <svg width="340" height="14" viewBox="0 0 340 14" style={{ marginTop: 2, opacity: underlineProgress }}>
            <path
              d="M 10 8 Q 170 2 330 9"
              fill="none"
              stroke={accentColor || '#38BDF8'}
              strokeWidth="5"
              strokeLinecap="round"
              strokeDasharray="340"
              strokeDashoffset={340 * (1 - underlineProgress)}
            />
          </svg>
        </div>

        {/* ZONE 2: Upper Story — Left Character + Thought Bubble + Curved Arrow -> Curly Bracket List */}
        <div
          style={{
            width: '100%',
            display: 'flex',
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 8,
            padding: '0 4px',
            minHeight: 270,
            opacity: thoughtProg > 0.02 ? 1 : 0,
          }}
        >
          {/* Left: Character + Thought Bubble */}
          <div style={{ width: '48%', display: 'flex', flexDirection: 'row', alignItems: 'flex-start', gap: 4 }}>
            <div style={{ flexShrink: 0, transform: `scale(${0.88 + thoughtProg * 0.12})` }}>
              <Whiteboard2DIcon
                type={scene.characterDrawingId || 'thinking-person'}
                size={185}
                drawProgress={thoughtProg}
                animated={false}
              />
            </div>
            <div
              dir={isRtl ? 'rtl' : 'ltr'}
              style={{
                backgroundColor: '#FFFFFF',
                border: '3px solid #1E293B',
                borderRadius: '26px',
                padding: '12px 14px',
                fontFamily: activeHandwritingFont,
                fontSize: isRtl ? 20 : 21,
                fontWeight: 700,
                color: '#0F172A',
                lineHeight: isRtl ? 1.65 : 1.22,
                textAlign: 'center',
                boxShadow: '3px 4px 0px #CBD5E1',
                transform: `scale(${thoughtProg})`,
                marginTop: 6,
                maxWidth: 210,
              }}
            >
              {isRtl ? renderBidiSegment(scene.thoughtText || headline) : (scene.thoughtText || headline)}
            </div>
          </div>

          {/* Center Curved Arrow -> Curly Bracket */}
          <div style={{ opacity: bracketProg, marginLeft: -6, marginRight: -6, flexShrink: 0 }}>
            <WhiteboardFlowArrow direction="right" drawProgress={bracketProg} color="#0F172A" width={46} height={40} />
          </div>

          {/* Right: Bracket Header + Curly Brace + 3 Mini 2D Icons & Labels */}
          <div style={{ width: '46%', display: 'flex', flexDirection: 'column', alignItems: 'flex-start', opacity: bracketProg }}>
            <div
              style={{
                fontFamily: activeHandwritingFont,
                fontSize: 22,
                fontWeight: 800,
                color: '#0F172A',
                marginBottom: 4,
                paddingLeft: 18,
              }}
            >
              {scene.bracketHeader || 'Key Points...'}
            </div>
            <div style={{ display: 'flex', flexDirection: 'row', alignItems: 'center', gap: 8, width: '100%' }}>
              {/* Hand-drawn Curly Brace SVG */}
              <svg width="24" height="190" viewBox="0 0 24 190" style={{ flexShrink: 0 }}>
                <path
                  d="M 20 8 Q 10 8 10 30 L 10 78 Q 10 95 2 95 Q 10 95 10 112 L 10 160 Q 10 182 20 182"
                  fill="none"
                  stroke="#0F172A"
                  strokeWidth="3.5"
                  strokeLinecap="round"
                  strokeDasharray="240"
                  strokeDashoffset={240 * (1 - bracketProg)}
                />
              </svg>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 12, flex: 1 }}>
                {upperItems.map((item, idx) => {
                  const itemProg = syncProgress((item as any).appearAtSec, bracketProg, 0.45);
                  return (
                  <div key={item.id || idx} style={{ display: 'flex', flexDirection: 'row', alignItems: 'center', gap: 8, opacity: itemProg }}>
                    <Whiteboard2DIcon
                      type={item.drawingId || heroVisual.drawingId}
                      size={58}
                      drawProgress={itemProg}
                      animated={false}
                    />
                    <span
                      dir={isRtl ? 'rtl' : 'ltr'}
                      style={{
                        fontFamily: activeHandwritingFont,
                        fontSize: isRtl ? 20 : 21,
                        fontWeight: 700,
                        color: '#1E293B',
                        lineHeight: isRtl ? 1.6 : 1.18,
                      }}
                    >
                      {isRtl ? renderBidiSegment(item.text) : item.text}
                    </span>
                  </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>

        {/* ZONE 3: Middle Focal Zone — Statement + Hero 2D Illustration + Tilted Side Note */}
        <div style={{ width: '100%', display: 'flex', flexDirection: 'column', alignItems: 'center', position: 'relative', opacity: centerProg > 0.02 ? 1 : 0 }}>
          <div
            dir={isRtl ? 'rtl' : 'ltr'}
            style={{
              fontFamily: activeHandwritingFont,
              fontSize: isRtl ? 28 : 30,
              fontWeight: 800,
              color: '#0F172A',
              textAlign: 'center',
              lineHeight: isRtl ? 1.6 : 1.2,
              marginBottom: 4,
              maxWidth: '88%',
            }}
          >
            {isRtl
              ? renderBidiSegment(scene.explanationLines?.[0]?.text || headline)
              : (scene.explanationLines?.[0]?.text || headline)}
          </div>

          <div style={{ width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', position: 'relative', minHeight: 290 }}>
            {/* Curved Arrow from Upper Left pointing into Hero */}
            <div style={{ position: 'absolute', left: 105, top: 8, opacity: centerProg }}>
              <WhiteboardFlowArrow direction="curved_down" drawProgress={centerProg} color="#0F172A" width={72} height={72} />
            </div>

            {/* Hero 2D Illustration with Accent Sparkle Rays */}
            <div style={{ position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <Whiteboard2DIcon
                type={heroVisual.drawingId}
                size={290}
                drawProgress={heroDrawProgress}
                animated={false}
              />
            </div>

            {/* Right Tilted Handwritten Side Note + Curved Pointer Arrow */}
            {scene.sideNote && (
              <div
                style={{
                  position: 'absolute',
                  right: 12,
                  top: 36,
                  width: 220,
                  opacity: sideNoteProg,
                  transform: `rotate(-4deg) translateY(${(1 - sideNoteProg) * 14}px)`,
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                }}
              >
                <div
                  dir={isRtl ? 'rtl' : 'ltr'}
                  style={{
                    fontFamily: activeHandwritingFont,
                    fontSize: isRtl ? 20 : 22,
                    fontWeight: 700,
                    color: '#1E293B',
                    textAlign: 'center',
                    lineHeight: isRtl ? 1.6 : 1.22,
                  }}
                >
                  {isRtl ? renderBidiSegment(scene.sideNote) : scene.sideNote}
                </div>
                <div style={{ marginTop: 4, transform: 'scaleX(-1) rotate(-20deg)' }}>
                  <WhiteboardFlowArrow direction="right" drawProgress={sideNoteProg} color="#0F172A" width={54} height={42} />
                </div>
              </div>
            )}
          </div>
        </div>

        {/* ZONE 4: Bottom Payoff — Subhead + Underline + Downward Arrows + 3 Mini 2D Cards */}
        <div style={{ width: '100%', display: 'flex', flexDirection: 'column', alignItems: 'center', paddingBottom: 4, opacity: bottomGridProg }}>
          <div
            dir={isRtl ? 'rtl' : 'ltr'}
            style={{
              fontFamily: activeHandwritingFont,
              fontSize: isRtl ? 26 : 28,
              fontWeight: 800,
              color: '#0F172A',
              textAlign: 'center',
              lineHeight: isRtl ? 1.6 : 1.2,
            }}
          >
            {isRtl
              ? renderBidiSegment(scene.bottomSubhead || scene.visualIntent?.takeaway || headline)
              : (scene.bottomSubhead || scene.visualIntent?.takeaway || headline)}
          </div>
          <svg width="320" height="12" viewBox="0 0 320 12" style={{ marginTop: 2, marginBottom: 4 }}>
            <path
              d="M 8 6 Q 160 2 312 7"
              fill="none"
              stroke="#F59E0B"
              strokeWidth="4.5"
              strokeLinecap="round"
              strokeDasharray="320"
              strokeDashoffset={320 * (1 - bottomGridProg)}
            />
          </svg>

          <div style={{ width: '100%', display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: 12, padding: '0 8px' }}>
            {payoffCards.map((card, cIdx) => {
              const cardProg = syncProgress((card as any).appearAtSec, bottomGridProg, 0.45);
              return (
              <div key={cIdx} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center', gap: 4, opacity: cardProg }}>
                <WhiteboardFlowArrow direction="down" drawProgress={cardProg} color="#0F172A" width={36} height={32} />
                <Whiteboard2DIcon
                  type={card.drawingId || heroVisual.drawingId}
                  size={84}
                  drawProgress={cardProg}
                  animated={false}
                />
                <div
                  dir={isRtl ? 'rtl' : 'ltr'}
                  style={{
                    fontFamily: activeHandwritingFont,
                    fontSize: isRtl ? 19 : 20,
                    fontWeight: 700,
                    color: '#0F172A',
                    lineHeight: isRtl ? 1.55 : 1.18,
                  }}
                >
                  {isRtl ? renderBidiSegment(card.label) : card.label}
                </div>
              </div>
              );
            })}
          </div>
        </div>
      </div>
    );
  }

  // 1. HERO CENTER (Distinct Clean Focal Explainer — Title + Explanation + Hero 2D + Tilted Side Note + Badge)
  if (archetype === 'hero_center') {
    const sideNoteProg = Math.min(1, Math.max(0, (sceneProgress - 0.55) / 0.2));
    return (
      <div style={{ width: '100%', height: '100%', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'space-between', padding: '16px 8px' }}>
        {renderSceneTopHeader(scene, activeHandwritingFont, accentColor, titleWriteProgress, underlineProgress, isRtl, language)}

        {scene.explanationLines && scene.explanationLines.length > 0 ? (
          <div style={{ width: '100%', padding: '0 8px', margin: '8px 0' }}>
            {renderExplanationBlock(scene.explanationLines, activeHandwritingFont, accentColor, textRevealProgress, isRtl)}
          </div>
        ) : null}

        <div style={{ width: '100%', position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: 'auto 0' }}>
          <Whiteboard2DIcon
            type={heroVisual.drawingId}
            size={scene.explanationLines?.length ? 360 : 420}
            drawProgress={heroDrawProgress}
            animated={false}
          />
          {scene.sideNote && (
            <div
              dir={isRtl ? 'rtl' : 'ltr'}
              style={{
                position: 'absolute',
                right: 10,
                top: 16,
                width: 210,
                opacity: sideNoteProg,
                transform: `rotate(-4deg) translateY(${(1 - sideNoteProg) * 12}px)`,
                fontFamily: activeHandwritingFont,
                fontSize: isRtl ? 20 : 22,
                fontWeight: 700,
                color: '#1E293B',
                textAlign: 'center',
                lineHeight: isRtl ? 1.6 : 1.22,
                backgroundColor: '#FFFBEB',
                border: '2px dashed #F59E0B',
                borderRadius: 16,
                padding: '10px 12px',
              }}
            >
              {isRtl ? renderBidiSegment(scene.sideNote) : scene.sideNote}
            </div>
          )}
        </div>

        <div
          dir={isRtl ? 'rtl' : 'ltr'}
          style={{
            fontFamily: activeHandwritingFont,
            fontSize: isRtl ? 28 : 30,
            fontWeight: 800,
            color: '#1E293B',
            backgroundColor: '#FFFFFF',
            border: `3px solid ${accentColor}`,
            borderRadius: 24,
            padding: '14px 32px',
            boxShadow: '0 8px 24px -6px rgba(0,0,0,0.08)',
            opacity: bottomRevealProgress,
            transform: `scale(${0.9 + bottomRevealProgress * 0.1})`,
            textAlign: 'center',
          }}
        >
          {isRtl ? renderBidiSegment(heroVisual.label || headline) : (heroVisual.label || headline)}
        </div>
      </div>
    );
  }

  // 2. KEYWORD SLAM
  if (archetype === 'keyword_slam') {
    const slamFontSize = isRtl
      ? (headline.length > 22 ? 54 : 68)
      : (headline.length > 22 ? 64 : 84);
    return (
      <div style={{ width: '100%', height: '100%', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 28, padding: '24px 20px' }}>
        <div
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 8,
            padding: '6px 18px',
            borderRadius: 999,
            backgroundColor: '#FFFFFF',
            border: '2px solid #E2E8F0',
            fontFamily: activeHandwritingFont,
            fontSize: 22,
            fontWeight: 700,
            color: '#64748B',
            boxShadow: '0 2px 8px rgba(0,0,0,0.04)',
          }}
        >
          <span>📍</span>
          <span>{scene.timeLabel || `SCENE ${scene.sceneIndex + 1}`}</span>
        </div>
        <div
          dir={isRtl ? 'rtl' : 'ltr'}
          style={{
            fontFamily: activeHandwritingFont,
            fontSize: slamFontSize,
            fontWeight: 900,
            color: '#0F172A',
            letterSpacing: isRtl ? '0' : '-0.04em',
            textAlign: 'center',
            lineHeight: isRtl ? 1.55 : language === 'hi' ? 1.25 : 1.05,
            unicodeBidi: 'plaintext',
            clipPath: titleClipPath,
            maxWidth: '94%',
          }}
        >
          {isRtl ? (
            renderBidiSegment(headline)
          ) : (
            <>
              <span style={{ color: accentColor }}>{headline.split(' ')[0]}</span>{' '}
              {headline.split(' ').slice(1).join(' ')}
            </>
          )}
        </div>

        <div className="flex items-center justify-center">
          <Whiteboard2DIcon
            type={heroVisual.drawingId}
            size={360}
            drawProgress={heroDrawProgress}
            animated={false}
          />
        </div>

        {(scene.explanationLines?.[0]?.text || scene.visualIntent?.takeaway) && (
          <div
            dir={isRtl ? 'rtl' : 'ltr'}
            style={{
              fontFamily: activeHandwritingFont,
              fontSize: isRtl ? 34 : 38,
              fontWeight: 700,
              color: '#334155',
              textAlign: 'center',
              lineHeight: isRtl ? 1.85 : 1.35,
              unicodeBidi: 'plaintext',
              opacity: bottomRevealProgress,
            }}
          >
            {isRtl
              ? renderBidiSegment(scene.explanationLines?.[0]?.text || scene.visualIntent?.takeaway || '')
              : (scene.explanationLines?.[0]?.text || scene.visualIntent?.takeaway)}
          </div>
        )}
      </div>
    );
  }

  // 3. VERTICAL SPLIT COMPARISON
  if (archetype === 'split_comparison') {
    return (
      <div className="w-full h-full flex flex-col justify-between py-4">
        {/* Top Headline + Scene Timing */}
        <div className="w-full text-center flex flex-col items-center">
          <div
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 8,
              padding: '6px 18px',
              borderRadius: 999,
              backgroundColor: '#FFFFFF',
              border: '2px solid #E2E8F0',
              fontFamily: activeHandwritingFont,
              fontSize: 22,
              fontWeight: 700,
              color: '#64748B',
              marginBottom: 10,
              boxShadow: '0 2px 8px rgba(0,0,0,0.04)',
            }}
          >
            <span>📍</span>
            <span>{scene.timeLabel || `SCENE ${scene.sceneIndex + 1}`}</span>
          </div>
          <div
            style={{
              fontFamily: activeHandwritingFont,
              fontSize: 56,
              fontWeight: 700,
              color: '#0F172A',
              textAlign: 'center',
            }}
          >
            {headline}
          </div>
        </div>

        {/* Comparison Cards Stage */}
        <div className="flex-1 flex flex-col justify-center gap-6 my-auto">
          {/* Top Card: Left / Traditional / Problem */}
          <div
            style={{
              backgroundColor: '#FFFFFF',
              border: '3px solid #EF4444',
              borderRadius: 24,
              padding: '24px 32px',
              display: 'flex',
              alignItems: 'center',
              gap: 24,
              boxShadow: '0 8px 20px -6px rgba(239,68,68,0.15)',
            }}
          >
            <div
              style={{
                width: 56,
                height: 56,
                borderRadius: 16,
                backgroundColor: '#FEE2E2',
                color: '#DC2626',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: 32,
                fontWeight: 900,
              }}
            >
              ✕
            </div>
            <div>
              <div style={{ fontFamily: activeHandwritingFont, fontSize: 26, fontWeight: 700, color: '#991B1B' }}>
                {comparisonData?.leftTitle || 'Before'}
              </div>
              <div style={{ fontFamily: activeHandwritingFont, fontSize: 36, fontWeight: 700, color: '#0F172A' }}>
                {comparisonData?.leftItem || scene.explanationLines?.[0]?.text || headline}
              </div>
            </div>
          </div>

          {/* Central VS Badge */}
          <div className="flex items-center justify-center">
            <span
              style={{
                fontFamily: activeHandwritingFont,
                fontSize: 24,
                fontWeight: 900,
                color: '#FFFFFF',
                backgroundColor: '#0F172A',
                padding: '8px 24px',
                borderRadius: 999,
                letterSpacing: 2,
              }}
            >
              VS
            </span>
          </div>

          {/* Bottom Card: Right / Modern / Solution */}
          <div
            style={{
              backgroundColor: '#FFFFFF',
              border: `3px solid ${accentColor}`,
              borderRadius: 24,
              padding: '24px 32px',
              display: 'flex',
              alignItems: 'center',
              gap: 24,
              boxShadow: `0 8px 24px -6px ${accentColor}33`,
            }}
          >
            <div
              style={{
                width: 56,
                height: 56,
                borderRadius: 16,
                backgroundColor: `${accentColor}1A`,
                color: accentColor,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: 32,
                fontWeight: 900,
              }}
            >
              ✓
            </div>
            <div>
              <div style={{ fontFamily: activeHandwritingFont, fontSize: 26, fontWeight: 700, color: accentColor }}>
                {comparisonData?.rightTitle || 'After'}
              </div>
              <div style={{ fontFamily: activeHandwritingFont, fontSize: 36, fontWeight: 700, color: '#0F172A' }}>
                {comparisonData?.rightItem || scene.explanationLines?.[1]?.text || headline}
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // 4. STAT CALLOUT
  if (archetype === 'stat_callout') {
    const statSpring = spring({
      frame: localFrame,
      fps,
      config: { damping: 14, stiffness: 140 },
    });

    return (
      <div className="w-full h-full flex flex-col items-center justify-between py-8">
        <div className="w-full text-center flex flex-col items-center">
          <div
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 8,
              padding: '6px 18px',
              borderRadius: 999,
              backgroundColor: '#FFFFFF',
              border: '2px solid #E2E8F0',
              fontFamily: activeHandwritingFont,
              fontSize: 22,
              fontWeight: 700,
              color: '#64748B',
              marginBottom: 10,
              boxShadow: '0 2px 8px rgba(0,0,0,0.04)',
            }}
          >
            <span>📍</span>
            <span>{scene.timeLabel || `SCENE ${scene.sceneIndex + 1}`}</span>
          </div>
          <div
            style={{
              fontFamily: activeHandwritingFont,
              fontSize: 60,
              fontWeight: 700,
              color: '#0F172A',
              textAlign: 'center',
            }}
          >
            {headline}
          </div>
        </div>

        {/* Big Number Circle */}
        <div
          style={{
            width: 480,
            height: 480,
            borderRadius: '50%',
            border: `6px dashed ${accentColor}`,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            backgroundColor: '#FFFFFF',
            boxShadow: '0 12px 32px -8px rgba(0,0,0,0.1)',
            transform: `scale(${statSpring})`,
            margin: 'auto 0',
          }}
        >
          <div
            style={{
              fontFamily: activeHandwritingFont,
              fontSize: 120,
              fontWeight: 900,
              color: accentColor,
              lineHeight: 1,
            }}
          >
            {statData?.number || headline}
          </div>
          <div
            style={{
              fontFamily: activeHandwritingFont,
              fontSize: 36,
              fontWeight: 700,
              color: '#475569',
              marginTop: 12,
            }}
          >
            {statData?.metric || 'Key Insight'}
          </div>
        </div>

        <div
          style={{
            fontFamily: activeHandwritingFont,
            fontSize: 30,
            fontWeight: 700,
            color: '#0F172A',
            backgroundColor: '#FFFFFF',
            border: '2px solid #E2E8F0',
            borderRadius: 16,
            padding: '16px 32px',
          }}
        >
          {statData?.context ? `📌 ${statData.context}` : headline}
        </div>
      </div>
    );
  }

  // 5. STEP LADDER / VERTICAL TIMELINE
  if (archetype === 'step_ladder') {
    const rawItems =
      supportingItems && supportingItems.length > 0
        ? supportingItems.map((item) => item.text)
        : (scene.explanationLines || []).map((el) => el.text);
    const stepTexts = (rawItems.length > 0 ? rawItems : [headline]).slice(0, 4);
    const steps = stepTexts.map((txt, idx) => ({
      num: String(idx + 1),
      title: txt,
      desc: scene.explanationLines?.[idx]?.highlightWord
        ? `Focus: ${scene.explanationLines[idx].highlightWord}`
        : '',
    }));






    return (
      <div className="w-full h-full flex flex-col justify-between py-6">
        <div className="w-full text-center flex flex-col items-center">
          <div
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 8,
              padding: '6px 18px',
              borderRadius: 999,
              backgroundColor: '#FFFFFF',
              border: '2px solid #E2E8F0',
              fontFamily: activeHandwritingFont,
              fontSize: 22,
              fontWeight: 700,
              color: '#64748B',
              marginBottom: 10,
              boxShadow: '0 2px 8px rgba(0,0,0,0.04)',
            }}
          >
            <span>📍</span>
            <span>{scene.timeLabel || `SCENE ${scene.sceneIndex + 1}`}</span>
          </div>
          <div
            style={{
              fontFamily: activeHandwritingFont,
              fontSize: 60,
              fontWeight: 700,
              color: '#0F172A',
              textAlign: 'center',
            }}
          >
            {headline}
          </div>
        </div>

        <div className="flex-1 flex flex-col justify-center gap-8 my-auto px-6">
          {steps.map((step, idx) => {
            const stepSpring = spring({
              frame: Math.max(0, localFrame - idx * 10),
              fps,
              config: { damping: 14, stiffness: 120 },
            });

            const arrowProgress = Math.min(1, Math.max(0, (localFrame - (idx - 1) * 12) / 14));

            return (
              <React.Fragment key={step.num}>
                {idx > 0 && (
                  <div className="flex justify-center my-[-10px] z-10">
                    <WhiteboardFlowArrow
                      direction="down"
                      drawProgress={arrowProgress}
                      color={accentColor}
                      width={48}
                      height={48}
                      fontFamily={activeHandwritingFont}
                    />
                  </div>
                )}
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 24,
                    backgroundColor: '#FFFFFF',
                    border: `2px solid ${idx === 1 ? accentColor : '#CBD5E1'}`,
                    borderRadius: 20,
                    padding: '20px 24px',
                    boxShadow: '0 6px 18px -4px rgba(0,0,0,0.06)',
                    transform: `translateX(${(1 - stepSpring) * 60}px)`,
                    opacity: stepSpring,
                  }}
                >
                  <div
                    style={{
                      width: 52,
                      height: 52,
                      borderRadius: '50%',
                      backgroundColor: idx === 1 ? accentColor : '#0F172A',
                      color: '#FFFFFF',
                      fontFamily: activeHandwritingFont,
                      fontSize: 26,
                      fontWeight: 900,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      flexShrink: 0,
                    }}
                  >
                    {step.num}
                  </div>
                  <div>
                    <div style={{ fontFamily: activeHandwritingFont, fontSize: 28, fontWeight: 800, color: '#0F172A' }}>
                      {step.title}
                      {idx === 0 && (
                        <Img
                          src={safeResolveMediaSrc('/assets/hand-gestures/hand-pointing-at-viewer.png', '9:16')}
                          style={{ width: 44, height: 44, objectFit: 'contain', display: 'inline-block', marginLeft: 10, verticalAlign: 'middle' }}
                        />
                      )}
                    </div>
                    <div style={{ fontFamily: activeHandwritingFont, fontSize: 26, color: '#64748B' }}>
                      {step.desc}
                    </div>
                  </div>
                </div>
              </React.Fragment>
            );
          })}
        </div>
      </div>
    );
  }

  // 6. BEFORE / AFTER TRANSFORMATION
  if (archetype === 'before_after') {
    const beforeText = comparisonData?.leftItem || supportingItems?.[0]?.text || scene.explanationLines?.[0]?.text || headline;
    const afterText = comparisonData?.rightItem || supportingItems?.[1]?.text || scene.explanationLines?.[1]?.text || headline;
    const arrowProg = Math.min(1, Math.max(0, (localFrame - 12) / 14));

    return (
      <div className="w-full h-full flex flex-col justify-between py-6 px-6">
        <div className="w-full text-center flex flex-col items-center">
          <div style={{ fontFamily: activeHandwritingFont, fontSize: 56, fontWeight: 800, color: '#0F172A' }}>
            {headline}
          </div>
        </div>
        <div className="flex-1 flex flex-col justify-center gap-4 my-auto">
          <div style={{ backgroundColor: '#FEF2F2', border: '3px dashed #EF4444', borderRadius: 24, padding: '24px 28px' }}>
            <div style={{ fontFamily: activeHandwritingFont, fontSize: 22, fontWeight: 900, color: '#DC2626', marginBottom: 8 }}>
              {comparisonData?.leftTitle || 'BEFORE'}
            </div>
            <div style={{ fontFamily: activeHandwritingFont, fontSize: 32, fontWeight: 700, color: '#0F172A' }}>
              {beforeText}
            </div>
          </div>
          <div className="flex justify-center my-[-6px] z-10">
            <WhiteboardFlowArrow direction="down" drawProgress={arrowProg} color={accentColor} width={60} height={60} label="Shift ->" fontFamily={activeHandwritingFont} />
          </div>
          <div style={{ backgroundColor: '#ECFDF5', border: '3px solid #10B981', borderRadius: 24, padding: '24px 28px', boxShadow: '0 8px 20px rgba(16,185,129,0.12)' }}>
            <div style={{ fontFamily: activeHandwritingFont, fontSize: 22, fontWeight: 900, color: '#059669', marginBottom: 8 }}>
              {comparisonData?.rightTitle || 'AFTER'}
            </div>
            <div style={{ fontFamily: activeHandwritingFont, fontSize: 32, fontWeight: 800, color: '#0F172A' }}>
              {afterText}
            </div>
          </div>
        </div>
      </div>
    );
  }

  // 7. CHECKLIST (Animated Tick Marks + Per-Item 2D Icons, word-synced)
  if (archetype === 'checklist') {
    const checkItems = (
      supportingItems && supportingItems.length > 0
        ? supportingItems.map((i) => ({ text: i.text, drawingId: i.drawingId, appearAtSec: (i as any).appearAtSec as number | undefined }))
        : (scene.explanationLines || []).map((el) => ({ text: el.text, drawingId: undefined, appearAtSec: undefined as number | undefined }))
    ).slice(0, 4);
    const itemsToRender = checkItems.length > 0 ? checkItems : [{ text: headline, drawingId: heroVisual.drawingId, appearAtSec: undefined }];

    return (
      <div className="w-full h-full flex flex-col justify-between py-6 px-6">
        <div className="w-full text-center flex flex-col items-center">
          <div style={{ fontFamily: activeHandwritingFont, fontSize: 56, fontWeight: 800, color: '#0F172A' }}>
            {headline}
          </div>
        </div>
        <div className="flex-1 flex flex-col justify-center gap-5 my-auto">
          {itemsToRender.map((item, idx) => {
            const fallbackSpring = spring({ frame: Math.max(0, localFrame - idx * 10), fps, config: { damping: 14, stiffness: 120 } });
            const itemProg = syncProgress(item.appearAtSec, fallbackSpring, 0.45);
            const tickProg = Math.min(1, Math.max(0, itemProg * 1.25 - 0.2));
            return (
              <div
                key={idx}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 18,
                  backgroundColor: '#FFFFFF',
                  border: '2px solid #CBD5E1',
                  borderRadius: 20,
                  padding: '18px 22px',
                  opacity: itemProg,
                  transform: `translateY(${(1 - itemProg) * 24}px)`,
                }}
              >
                <svg width="40" height="40" viewBox="0 0 40 40" style={{ flexShrink: 0 }}>
                  <rect x="4" y="4" width="32" height="32" rx="8" fill="#ECFDF5" stroke="#10B981" strokeWidth="3" />
                  <path
                    d="M11 20 L18 27 L30 13"
                    fill="none"
                    stroke="#059669"
                    strokeWidth="4"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeDasharray="32"
                    strokeDashoffset={32 * (1 - tickProg)}
                  />
                </svg>
                {item.drawingId && (
                  <Whiteboard2DIcon type={item.drawingId} size={64} drawProgress={itemProg} animated={false} />
                )}
                <div style={{ fontFamily: activeHandwritingFont, fontSize: 28, fontWeight: 800, color: '#0F172A', flex: 1 }}>
                  {item.text}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  // 8. CYCLE LOOP (Circular Process Nodes + Per-Node 2D Icons, word-synced)
  if (archetype === 'cycle_loop') {
    const loopItems = (
      supportingItems && supportingItems.length > 0
        ? supportingItems.map((i) => ({ text: i.text, drawingId: i.drawingId, appearAtSec: (i as any).appearAtSec as number | undefined }))
        : (scene.explanationLines || []).map((el) => ({ text: el.text, drawingId: undefined, appearAtSec: undefined as number | undefined }))
    ).slice(0, 4);
    const nodes = loopItems.length > 0 ? loopItems : [{ text: headline, drawingId: heroVisual.drawingId, appearAtSec: undefined }];

    return (
      <div className="w-full h-full flex flex-col items-center justify-between py-6 px-6">
        <div style={{ fontFamily: activeHandwritingFont, fontSize: 54, fontWeight: 800, color: '#0F172A', textAlign: 'center' }}>
          {headline}
        </div>
        <div className="relative flex items-center justify-center my-4">
          <Whiteboard2DIcon type={heroVisual.drawingId} size={240} drawProgress={heroDrawProgress} animated={false} />
        </div>
        <div className="w-full grid grid-cols-2 gap-4 my-auto">
          {nodes.map((node, idx) => {
            const fallbackP = Math.min(1, Math.max(0, (sceneProgress - 0.14 - idx * 0.16) / 0.18));
            const nodeProg = syncProgress(node.appearAtSec, fallbackP, 0.45);
            return (
              <div
                key={idx}
                style={{
                  backgroundColor: '#FFFFFF',
                  border: `2.5px solid ${idx % 2 === 0 ? accentColor : '#0F172A'}`,
                  borderRadius: 20,
                  padding: '14px 16px',
                  fontFamily: activeHandwritingFont,
                  fontSize: 24,
                  fontWeight: 800,
                  color: '#0F172A',
                  textAlign: 'center',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  gap: 6,
                  opacity: nodeProg,
                  transform: `translateY(${(1 - nodeProg) * 18}px) scale(${0.92 + nodeProg * 0.08})`,
                }}
              >
                <div style={{ fontSize: 17, color: accentColor }}>PHASE {idx + 1}</div>
                {node.drawingId && (
                  <Whiteboard2DIcon type={node.drawingId} size={56} drawProgress={nodeProg} animated={false} />
                )}
                <div>{node.text}</div>
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  // 9. FUNNEL / PYRAMID (Narrowing Stages + Per-Stage 2D Icons, word-synced)
  if (archetype === 'funnel_pyramid') {
    const stageItems = (
      supportingItems && supportingItems.length > 0
        ? supportingItems.map((i) => ({ text: i.text, drawingId: i.drawingId, appearAtSec: (i as any).appearAtSec as number | undefined }))
        : (scene.explanationLines || []).map((el) => ({ text: el.text, drawingId: undefined, appearAtSec: undefined as number | undefined }))
    ).slice(0, 4);
    const stages = stageItems.length > 0 ? stageItems : [{ text: headline, drawingId: heroVisual.drawingId, appearAtSec: undefined }];
    const widths = ['100%', '86%', '72%', '58%'];

    return (
      <div className="w-full h-full flex flex-col items-center justify-between py-6 px-6">
        <div style={{ fontFamily: activeHandwritingFont, fontSize: 54, fontWeight: 800, color: '#0F172A', textAlign: 'center' }}>
          {headline}
        </div>
        <div className="w-full flex-1 flex flex-col items-center justify-center gap-4 my-auto">
          {stages.map((st, idx) => {
            const fallbackSpring = spring({ frame: Math.max(0, localFrame - idx * 8), fps, config: { damping: 14, stiffness: 120 } });
            const stageProg = syncProgress(st.appearAtSec, fallbackSpring, 0.45);
            return (
              <div
                key={idx}
                style={{
                  width: widths[idx] || '58%',
                  backgroundColor: idx === stages.length - 1 ? accentColor : '#FFFFFF',
                  color: idx === stages.length - 1 ? '#FFFFFF' : '#0F172A',
                  border: `2.5px solid ${idx === stages.length - 1 ? accentColor : '#0F172A'}`,
                  borderRadius: 18,
                  padding: '14px 18px',
                  fontFamily: activeHandwritingFont,
                  fontSize: 25,
                  fontWeight: 800,
                  textAlign: 'center',
                  transform: `scale(${0.85 + stageProg * 0.15})`,
                  opacity: stageProg,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 12,
                }}
              >
                {st.drawingId && (
                  <Whiteboard2DIcon type={st.drawingId} size={52} drawProgress={stageProg} animated={false} />
                )}
                <span>{st.text}</span>
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  // 10. CHARACTER BUBBLE (Presenter + Hand-Drawn Speech Bubble)
  if (archetype === 'character_bubble') {
    const bubbleText = scene.explanationLines?.[0]?.text || supportingItems?.[0]?.text || headline;
    return (
      <div className="w-full h-full flex flex-col items-center justify-between py-6 px-6">
        <div style={{ fontFamily: activeHandwritingFont, fontSize: 54, fontWeight: 800, color: '#0F172A', textAlign: 'center' }}>
          {headline}
        </div>
        <div
          style={{
            position: 'relative',
            backgroundColor: '#FFFFFF',
            border: `3px solid ${accentColor}`,
            borderRadius: 28,
            padding: '28px 32px',
            fontFamily: activeHandwritingFont,
            fontSize: 34,
            fontWeight: 800,
            color: '#0F172A',
            textAlign: 'center',
            boxShadow: '0 10px 25px rgba(0,0,0,0.06)',
            maxWidth: '92%',
          }}
        >
          "{bubbleText}"
        </div>
        <div className="flex items-center justify-center my-auto">
          <Whiteboard2DIcon type={heroVisual.drawingId || 'character_happy'} size={380} drawProgress={heroDrawProgress} animated={false} />
        </div>
      </div>
    );
  }

  // 11. CHART SCENE (Data-Driven Hand-Drawn Bar Chart)
  if (archetype === 'chart_scene') {
    const chart = scene.chartData;
    const labels = chart?.labels && chart.labels.length > 0 ? chart.labels : (supportingItems || []).map((i) => i.text).slice(0, 3);
    const values = chart?.values && chart.values.length > 0 ? chart.values : [];
    const maxVal = Math.max(1, ...values.map((v) => Math.abs(v)));

    return (
      <div className="w-full h-full flex flex-col items-center justify-between py-6 px-6">
        <div style={{ fontFamily: activeHandwritingFont, fontSize: 54, fontWeight: 800, color: '#0F172A', textAlign: 'center' }}>
          {headline}
        </div>
        {values.length > 0 ? (
          <div className="w-full flex-1 flex items-end justify-center gap-8 px-6 py-8 my-auto" style={{ borderBottom: '4px solid #0F172A' }}>
            {values.slice(0, 5).map((val, idx) => {
              const barSpring = spring({ frame: Math.max(0, localFrame - idx * 8), fps, config: { damping: 14, stiffness: 100 } });
              const heightPct = Math.max(15, Math.round((Math.abs(val) / maxVal) * 100));
              return (
                <div key={idx} className="flex flex-col items-center gap-3 flex-1 h-full justify-end">
                  <div style={{ fontFamily: activeHandwritingFont, fontSize: 28, fontWeight: 900, color: accentColor }}>
                    {val}{chart?.unit || ''}
                  </div>
                  <div
                    style={{
                      width: '100%',
                      maxWidth: 110,
                      height: `${heightPct * 0.65 * barSpring}%`,
                      backgroundColor: idx === values.length - 1 ? accentColor : '#1E40AF',
                      borderRadius: '14px 14px 0 0',
                      border: '3px solid #0F172A',
                    }}
                  />
                  <div style={{ fontFamily: activeHandwritingFont, fontSize: 22, fontWeight: 700, color: '#0F172A', textAlign: 'center' }}>
                    {labels[idx] || `#${idx + 1}`}
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="flex-1 flex flex-col items-center justify-center my-auto">
            <Whiteboard2DIcon type={heroVisual.drawingId || 'growth_chart'} size={360} drawProgress={heroDrawProgress} animated={false} />
            {statData?.number && (
              <div style={{ fontFamily: activeHandwritingFont, fontSize: 72, fontWeight: 900, color: accentColor, marginTop: 12 }}>
                {statData.number}
              </div>
            )}
          </div>
        )}
      </div>
    );
  }

  // 12. HUB AND SPOKE (Default Fallback)
  return (
    <div className="w-full h-full flex flex-col items-center justify-between py-6">
      <div className="w-full text-center flex flex-col items-center">
        <div
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 8,
            padding: '6px 18px',
            borderRadius: 999,
            backgroundColor: '#FFFFFF',
            border: '2px solid #E2E8F0',
            fontFamily: activeHandwritingFont,
            fontSize: 22,
            fontWeight: 700,
            color: '#64748B',
            marginBottom: 10,
            boxShadow: '0 2px 8px rgba(0,0,0,0.04)',
          }}
        >
          <span>📍</span>
          <span>{scene.timeLabel || `SCENE ${scene.sceneIndex + 1}`}</span>
        </div>
        <div
          style={{
            fontFamily: activeHandwritingFont,
            fontSize: 60,
            fontWeight: 700,
            color: '#0F172A',
            textAlign: 'center',
          }}
        >
          {headline}
        </div>
      </div>

      {/* Central Hub with Progressive Stroke Reveal */}
      <div className="relative flex items-center justify-center my-auto">
        <Whiteboard2DIcon
          type={heroVisual.drawingId}
          size={380}
          drawProgress={heroDrawProgress}
          animated={false}
        />
      </div>

      {/* Connecting Flow Arrows from Central Hub to Spokes */}
      <div className="w-full flex justify-around px-12 my-[-8px] z-10">
        <WhiteboardFlowArrow
          direction="curved_down"
          drawProgress={heroDrawProgress}
          color={accentColor}
          width={68}
          height={56}
          fontFamily={activeHandwritingFont}
        />
        <WhiteboardFlowArrow
          direction="down"
          drawProgress={heroDrawProgress}
          color="#0F172A"
          width={68}
          height={56}
          fontFamily={activeHandwritingFont}
        />
      </div>

      {/* Spoke Badges */}
      <div className="w-full grid grid-cols-2 gap-4 px-4">
        {((supportingItems && supportingItems.length > 0
          ? supportingItems
          : (scene.explanationLines && scene.explanationLines.length > 0
              ? scene.explanationLines.map((el, i) => ({ id: `expl-${i}`, text: el.text, drawingId: undefined as string | undefined }))
              : [{ id: 'headline-0', text: headline, drawingId: heroVisual.drawingId as string | undefined }]))
        ).slice(0, 2).map((item, idx) => (
          <div
            key={item.id}
            style={{
              backgroundColor: '#FFFFFF',
              border: `2px solid ${idx === 0 ? accentColor : '#CBD5E1'}`,
              borderRadius: 16,
              padding: '14px 16px',
              fontFamily: activeHandwritingFont,
              fontSize: 23,
              fontWeight: 800,
              color: '#0F172A',
              textAlign: 'center',
              boxShadow: '0 4px 12px -2px rgba(0,0,0,0.06)',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: 8,
            }}
          >
            {item.drawingId && (
              <Whiteboard2DIcon type={item.drawingId} size={64} drawProgress={heroDrawProgress} animated={false} />
            )}
            <span>{item.text}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
