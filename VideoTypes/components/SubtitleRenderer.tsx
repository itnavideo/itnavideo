// VideoTypes/components/SubtitleRenderer.tsx
// Single reusable subtitle component for ALL Itnavideo templates

import React from 'react';
import {useCurrentFrame, useVideoConfig, spring, interpolate} from '@/services/engine/runtime';
import {DEFAULT_FPS} from '../constants';
import {
  CaptionSegment,
  SubtitleConfig,
  DEFAULT_SUBTITLE_CONFIG,
  WordTiming,
} from '../types/subtitles';
import {
  getActiveCaption,
  getActiveWord,
  distributeWordTimings,
  getFontSize,
  isWordActive,
  cleanWord,
} from '../utils/subtitleUtils';
import {resolveFont, getFontForLanguage} from '../utils/fonts';

interface SubtitleRendererProps {
  captions: CaptionSegment[];
  config?: Partial<SubtitleConfig>;
}

// Caption entry animation — dramatic transition when a new chunk appears
type CaptionEntryType = 'slide-up' | 'zoom-in' | 'glitch' | 'flip';

function getResponsiveFontSize(
  caption: CaptionSegment,
  baseFontSize: number,
  style: SubtitleConfig['style'],
): number {
  const words = caption.text.trim().split(/\s+/).filter(Boolean);
  const longestWordLength = words.reduce((max, word) => Math.max(max, word.length), 0);
  const characterCount = caption.text.length;
  let scale = 1;

  if (longestWordLength >= 24) scale *= 0.62;
  else if (longestWordLength >= 18) scale *= 0.72;
  else if (longestWordLength >= 14) scale *= 0.80;
  else if (longestWordLength >= 12) scale *= 0.85; // Scale down words >= 12 chars by 15%

  if (characterCount >= 54) scale *= 0.76;
  else if (characterCount >= 42) scale *= 0.86;

  if (style === 'one-word' && longestWordLength >= 12) scale *= 0.75;
  if ((style === 'big-bold' || style === 'bold-outline') && characterCount >= 34) scale *= 0.82;

  return Math.max(28, Math.round(baseFontSize * scale));
}

function getCaptionEntryAnimation(
  localFrame: number,
  fps: number,
  style: CaptionEntryType = 'slide-up'
): React.CSSProperties {
  if (style === 'slide-up') {
    const y = spring({
      frame: localFrame, fps,
      config: { damping: 20, stiffness: 300, mass: 0.7 },
      from: 40, to: 0,
    });
    const opacity = interpolate(localFrame, [0, 8], [0, 1], { extrapolateRight: 'clamp' });
    return { transform: `translateY(${y}px)`, opacity };
  }

  if (style === 'zoom-in') {
    const scale = spring({
      frame: localFrame, fps,
      config: { damping: 16, stiffness: 380, mass: 0.5 },
      from: 0.6, to: 1,
    });
    const opacity = interpolate(localFrame, [0, 6], [0, 1], { extrapolateRight: 'clamp' });
    return { transform: `scale(${scale})`, opacity };
  }

  if (style === 'glitch') {
    const glitchOffsets = [8, -6, 4, -3, 2, -1, 0];
    const glitchX = localFrame < 7 ? glitchOffsets[Math.min(localFrame, 6)] : 0;
    const opacity = interpolate(localFrame, [0, 4], [0, 1], { extrapolateRight: 'clamp' });
    return {
      transform: `translateX(${glitchX}px)`,
      opacity,
      filter: localFrame < 4 ? `hue-rotate(${glitchX * 15}deg)` : 'none',
    };
  }

  if (style === 'flip') {
    const rotateX = interpolate(
      localFrame, [0, 12], [90, 0],
      { extrapolateRight: 'clamp', easing: (t: number) => 1 - Math.pow(1 - t, 3) }
    );
    const opacity = interpolate(localFrame, [0, 8], [0, 1], { extrapolateRight: 'clamp' });
    return {
      transform: `perspective(800px) rotateX(${rotateX}deg)`,
      opacity,
      transformOrigin: 'top center',
    };
  }

  return {};
}

export const SubtitleRenderer: React.FC<SubtitleRendererProps> = ({
  captions,
  config: configOverride = {},
}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const config: SubtitleConfig = {...DEFAULT_SUBTITLE_CONFIG, ...configOverride};

  if (config.style === 'none') return null;

  const currentTimeSec = frame / fps;
  const activeCaption = getActiveCaption(captions, currentTimeSec);
  if (!activeCaption) return null;

  // Resolve font — use loaded Google Font for Lambda render
  const resolvedFont = resolveFont(config.fontFamily) || getFontForLanguage(config.language);
  const resolvedConfig = {...config, fontFamily: resolvedFont};

  const captionWithWords: CaptionSegment = {
    ...activeCaption,
    words: activeCaption.words && activeCaption.words.length > 0
      ? activeCaption.words
      : distributeWordTimings(activeCaption.text, activeCaption.start, activeCaption.end),
  };
  const activeWordObj = getActiveWord(captionWithWords.words || [], currentTimeSec);
  const activeWord = activeWordObj ? activeWordObj.word : null;
  const fontSize = getResponsiveFontSize(
    captionWithWords,
    getFontSize(resolvedConfig.fontSize),
    resolvedConfig.style,
  );

  // === CAPTION ENTRY ANIMATION ===
  // Each new caption chunk gets a dramatic entry transition
  const captionStartFrame = Math.round(activeCaption.start * fps);
  const localFrame = frame - captionStartFrame;

  // Pick entry style based on caption style (energetic styles get zoom, clean styles get slide)
  const entryType = (['one-word', 'word-pop', 'big-bold', 'shatter', 'pill-bounce'] as string[]).includes(resolvedConfig.style)
    ? 'zoom-in'
    : (['neon', 'typewriter-code'] as string[]).includes(resolvedConfig.style)
      ? 'glitch'
      : 'slide-up';

  const entryAnimation = getCaptionEntryAnimation(localFrame, fps, entryType);

  const isScrubberSafe = configOverride?.youtubeSubtitleSafeZone === 'scrubber' || configOverride?.youtubeSubtitleSafeZone === 'high';
  const bottomOffset = isScrubberSafe ? '14%' : '23%';

  const positionStyle: React.CSSProperties = {
    position: 'absolute',
    left: 0, right: 0,
    display: 'flex', justifyContent: 'center', alignItems: 'center',
    paddingLeft: 40, paddingRight: 40,
    zIndex: 20,
    ...(resolvedConfig.position === 'top' && {top: 120}),
    ...(resolvedConfig.position === 'center' && {top: '50%', transform: 'translateY(-50%)'}),
    ...(resolvedConfig.position === 'bottom' && {bottom: bottomOffset}),
  };

  const renderStyle = () => {
    switch (resolvedConfig.style) {
      case 'normal':
        return <NormalStyle caption={captionWithWords} config={resolvedConfig} fontSize={fontSize} />;
      case 'highlight':
        return <HighlightStyle caption={captionWithWords} config={resolvedConfig} fontSize={fontSize} activeWord={activeWord} />;
      case 'big-bold':
        return <BigBoldStyle caption={captionWithWords} config={resolvedConfig} fontSize={fontSize} frame={frame} fps={fps} />;
      case 'word-pop':
        return <WordPopStyle caption={captionWithWords} config={resolvedConfig} fontSize={fontSize} activeWord={activeWord} />;
      case 'neon':
        return <NeonStyle caption={captionWithWords} config={resolvedConfig} fontSize={fontSize} activeWord={activeWord} />;
      case 'box':
        return <BoxStyle caption={captionWithWords} config={resolvedConfig} fontSize={fontSize} activeWord={activeWord} />;
      case 'split-color':
        return <SplitColorStyle caption={captionWithWords} config={resolvedConfig} fontSize={fontSize} activeWord={activeWord} />;
      case 'typewriter':
        return <TypewriterStyle caption={captionWithWords} config={resolvedConfig} fontSize={fontSize} currentTimeSec={currentTimeSec} />;
      case 'bold-outline':
        return <BoldOutlineStyle caption={captionWithWords} config={resolvedConfig} fontSize={fontSize} activeWord={activeWord} />;
      case 'one-word':
        return <OneWordStyle caption={captionWithWords} config={resolvedConfig} fontSize={fontSize} activeWord={activeWord} />;
      case 'gold-pill':
        return <GoldPillStyle caption={captionWithWords} config={resolvedConfig} fontSize={fontSize} />;
      case 'stacked':
        return <StackedStyle caption={captionWithWords} config={resolvedConfig} fontSize={fontSize} activeWord={activeWord} />;
      case 'inline-bg':
        return <InlineBgStyle caption={captionWithWords} config={resolvedConfig} fontSize={fontSize} activeWord={activeWord} />;
      case 'vollkorn':
        return <VollkornStyle caption={captionWithWords} config={resolvedConfig} fontSize={fontSize} activeWord={activeWord} />;
      case 'karaoke':
        return <KaraokeStyle caption={captionWithWords} config={resolvedConfig} fontSize={fontSize} activeWord={activeWord} currentTimeSec={currentTimeSec} />;
      case 'shorts-karaoke':
        return <ShortsKaraokeStyle caption={captionWithWords} config={resolvedConfig} fontSize={fontSize} currentTimeSec={currentTimeSec} />;
      case 'reels-clean':
        return <ReelsCleanStyle caption={captionWithWords} config={resolvedConfig} fontSize={fontSize} currentTimeSec={currentTimeSec} />;
      case 'bold-highlight-strip':
        return <BoldHighlightStripStyle caption={captionWithWords} config={resolvedConfig} fontSize={fontSize} currentTimeSec={currentTimeSec} />;
      case 'shatter':
        return <ShatterStyle caption={captionWithWords} config={resolvedConfig} fontSize={fontSize} activeWord={activeWord} />;
      case 'pill-bounce':
        return <PillBounceStyle caption={captionWithWords} config={resolvedConfig} fontSize={fontSize} activeWord={activeWord} />;
      case 'cinematic':
        return <CinematicStyle caption={captionWithWords} config={resolvedConfig} fontSize={fontSize} />;
      case 'typewriter-code':
        return <TypewriterCodeStyle caption={captionWithWords} config={resolvedConfig} fontSize={fontSize} currentTimeSec={currentTimeSec} />;
      case 'marker-highlight':
        return <MarkerHighlightStyle caption={captionWithWords} config={resolvedConfig} fontSize={fontSize} activeWord={activeWord} currentTimeSec={currentTimeSec} />;
      case 'floating-serif':
        return <FloatingSerifStyle caption={captionWithWords} config={resolvedConfig} fontSize={fontSize} activeWord={activeWord} />;
      case 'metallic-gradient':
        return <MetallicGradientStyle caption={captionWithWords} config={resolvedConfig} fontSize={fontSize} activeWord={activeWord} currentTimeSec={currentTimeSec} />;
      case 'neon-pulse':
        return <NeonPulseStyle caption={captionWithWords} config={resolvedConfig} fontSize={fontSize} activeWord={activeWord} currentTimeSec={currentTimeSec} />;
      case 'minimal-fade':
        return <MinimalFadeStyle caption={captionWithWords} config={resolvedConfig} fontSize={fontSize} activeWord={activeWord} />;
      case 'gradient-wave':
        return <GradientWaveStyle caption={captionWithWords} config={resolvedConfig} fontSize={fontSize} activeWord={activeWord} currentTimeSec={currentTimeSec} />;
      case 'retro-vhs':
        return <RetroVhsStyle caption={captionWithWords} config={resolvedConfig} fontSize={fontSize} activeWord={activeWord} currentTimeSec={currentTimeSec} />;
      case 'handwritten':
        return <HandwrittenStyle caption={captionWithWords} config={resolvedConfig} fontSize={fontSize} activeWord={activeWord} />;
      case 'glass-blur':
        return <GlassBlurStyle caption={captionWithWords} config={resolvedConfig} fontSize={fontSize} activeWord={activeWord} />;
      case 'm3-tonal-pill':
        return <M3TonalPillStyle caption={captionWithWords} config={resolvedConfig} fontSize={fontSize} activeWord={activeWord} />;
      case 'm3-dynamic-chip':
        return <M3DynamicChipStyle caption={captionWithWords} config={resolvedConfig} fontSize={fontSize} activeWord={activeWord} />;
      case 'm3-elevated-card':
        return <M3ElevatedCardStyle caption={captionWithWords} config={resolvedConfig} fontSize={fontSize} activeWord={activeWord} />;
      case 'm3-surface-outline':
        return <M3SurfaceOutlineStyle caption={captionWithWords} config={resolvedConfig} fontSize={fontSize} activeWord={activeWord} />;
      case 'm3-primary-container':
        return <M3PrimaryContainerStyle caption={captionWithWords} config={resolvedConfig} fontSize={fontSize} activeWord={activeWord} />;
      case 'warikoo-black-card':
        return <WarikooBlackCardStyle caption={captionWithWords} config={resolvedConfig} fontSize={fontSize} activeWord={activeWord} />;
      case 'active-blue-pill':
        return <ActiveBluePillStyle caption={captionWithWords} config={resolvedConfig} fontSize={fontSize} activeWord={activeWord} />;
      case 'ali-abdaal':
        return <AliAbdaalStyle caption={captionWithWords} config={resolvedConfig} fontSize={fontSize} activeWord={activeWord} />;
      case 'vox-docu':
        return <VoxDocuStyle caption={captionWithWords} config={resolvedConfig} fontSize={fontSize} activeWord={activeWord} />;
      case 'diary-of-ceo':
        return <DiaryOfCeoStyle caption={captionWithWords} config={resolvedConfig} fontSize={fontSize} activeWord={activeWord} />;
      case 'huberman-lecture':
        return <HubermanLectureStyle caption={captionWithWords} config={resolvedConfig} fontSize={fontSize} activeWord={activeWord} />;
      case 'mrbeast-16-9':
        return <MrBeast169Style caption={captionWithWords} config={resolvedConfig} fontSize={fontSize} activeWord={activeWord} />;
      case 'mkbhd-tech':
        return <MkbhdTechStyle caption={captionWithWords} config={resolvedConfig} fontSize={fontSize} activeWord={activeWord} />;
      case 'bbc-netflix-cc':
        return <BbcNetflixCcStyle caption={captionWithWords} config={resolvedConfig} fontSize={fontSize} activeWord={activeWord} />;
      case 'kurzgesagt':
        return <KurzgesagtStyle caption={captionWithWords} config={resolvedConfig} fontSize={fontSize} activeWord={activeWord} />;
      case 'lex-fridman':
        return <LexFridmanStyle caption={captionWithWords} config={resolvedConfig} fontSize={fontSize} activeWord={activeWord} />;
      case 'creator-3':
        return <Creator3Style caption={captionWithWords} config={resolvedConfig} fontSize={fontSize} activeWord={activeWord} />;
      case 'crazy-gradient':
        return <CrazyGradientStyle caption={captionWithWords} config={resolvedConfig} fontSize={fontSize} activeWord={activeWord} frame={frame} fps={fps} />;
      case 'crazy-cyan':
        return <CrazyCyanStyle caption={captionWithWords} config={resolvedConfig} fontSize={fontSize} activeWord={activeWord} />;
      case 'spark-glow':
        return <SparkGlowStyle caption={captionWithWords} config={resolvedConfig} fontSize={fontSize} activeWord={activeWord} />;
      case 'gamer-bold':
        return <GamerBoldStyle caption={captionWithWords} config={resolvedConfig} fontSize={fontSize} activeWord={activeWord} />;
      case 'cursive-contrast':
        return <CursiveContrastStyle caption={captionWithWords} config={resolvedConfig} fontSize={fontSize} activeWord={activeWord} />;
      case 'discipline-red':
        return <DisciplineRedStyle caption={captionWithWords} config={resolvedConfig} fontSize={fontSize} activeWord={activeWord} />;
      case 'kinetic-multicolor':
        return <KineticMulticolorStyle caption={captionWithWords} config={resolvedConfig} fontSize={fontSize} activeWord={activeWord} />;
      case 'impact-glow':
        return <ImpactGlowStyle caption={captionWithWords} config={resolvedConfig} fontSize={fontSize} activeWord={activeWord} />;
      case 'red-wipe':
        return <RedWipeStyle caption={captionWithWords} config={resolvedConfig} fontSize={fontSize} activeWord={activeWord} />;
      case 'punch-yellow':
        return <PunchYellowStyle caption={captionWithWords} config={resolvedConfig} fontSize={fontSize} activeWord={activeWord} />;
      case 'cook-chromatic':
        return <CookChromaticStyle caption={captionWithWords} config={resolvedConfig} fontSize={fontSize} activeWord={activeWord} />;
      case 'master-pill':
        return <MasterPillStyle caption={captionWithWords} config={resolvedConfig} fontSize={fontSize} activeWord={activeWord} />;
      case 'solo-pop':
        return <SoloPopStyle caption={captionWithWords} config={resolvedConfig} fontSize={fontSize} activeWord={activeWord} frame={frame} fps={fps} />;
      case 'estate-metallic':
        return <EstateMetallicStyle caption={captionWithWords} config={resolvedConfig} fontSize={fontSize} activeWord={activeWord} />;
      case 'story-serif':
        return <StorySerifStyle caption={captionWithWords} config={resolvedConfig} fontSize={fontSize} activeWord={activeWord} />;
      default:
        return <NormalStyle caption={captionWithWords} config={resolvedConfig} fontSize={fontSize} />;
    }
  };

  return (
    <div style={positionStyle}>
      <div style={{
        ...entryAnimation,
        display: 'flex',
        justifyContent: 'center',
        maxWidth: '100%',
        overflowWrap: 'anywhere',
        wordBreak: 'break-word',
      }}>
        {renderStyle()}
      </div>
    </div>
  );
};

// ─── Style Components ────────────────────────────────────────────────────────

// Word emphasis — auto-scale important/power words
const EMPHASIS_WORDS_SET = new Set([
  'never', 'always', 'best', 'free', 'now', 'boom', 'new', 'first',
  'stop', 'must', 'only', 'biggest', 'secret', 'real', 'truth',
  'million', 'billion', 'guarantee', 'important', 'finally',
  'kabhi', 'zaroor', 'sabse', 'naya', 'pehla', 'sach', 'asli',
  'sirf', 'bilkul', 'pakka', 'seriously', 'literally',
]);

function isEmphasisWord(word: string): boolean {
  return EMPHASIS_WORDS_SET.has(word.toLowerCase().replace(/[^a-z]/g, ''));
}

type StyleProps = {
  caption: CaptionSegment;
  config: SubtitleConfig;
  fontSize: number;
  activeWord?: string | null;
  frame?: number;
  fps?: number;
  currentTimeSec?: number;
};

const captionBackground = (config: SubtitleConfig, fallback: string) =>
  config.showBackground ? (config.backgroundColor || fallback) : 'transparent';

const NormalStyle: React.FC<StyleProps> = ({caption, config, fontSize}) => (
  <div style={{
    color: config.textColor, fontSize, fontFamily: config.fontFamily,
    fontWeight: 700, textAlign: 'center',
    textShadow: '0 1px 3px rgba(0,0,0,0.5), 0 0 1px rgba(0,0,0,0.3)',
    backgroundColor: captionBackground(config, 'rgba(0,0,0,0.5)'),
    borderRadius: 12, padding: '10px 24px', maxWidth: 900,
  }}>
    {caption.text}
  </div>
);

const HighlightStyle: React.FC<StyleProps> = ({caption, config, fontSize, activeWord}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const currentTimeSec = frame / fps;
  return (
    <div style={{
      display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: 8,
      maxWidth: 950,
      backgroundColor: captionBackground(config, 'rgba(0,0,0,0.55)'),
      borderRadius: 16, padding: '12px 28px',
    }}>
      {caption.words?.map((w: WordTiming, i: number) => {
        const isActive = isWordActive(w.word, activeWord);
        // Spring-based scale pulse on active word
        const wordLocalFrame = isActive ? Math.round((currentTimeSec - w.start) * fps) : 0;
        const pulseScale = isActive
          ? 0.85 + 0.23 * spring({frame: wordLocalFrame, fps, config: {damping: 10, mass: 0.3, stiffness: 200}})
          : 1;
        // Word emphasis — auto-bold important words (NEVER, BEST, FREE, etc.)
        const isEmphasis = isEmphasisWord(w.word);
        const emphasisScale = isEmphasis && isActive
          ? spring({frame: wordLocalFrame, fps, config: {damping: 10, stiffness: 500}, from: 1.35, to: 1.15})
          : isEmphasis ? 1.08 : 1.0;
        return (
          <span key={i} style={{
            fontSize: isEmphasis ? fontSize * 1.05 : fontSize,
            fontFamily: config.fontFamily,
            fontWeight: isActive ? 800 : isEmphasis ? 800 : 600,
            color: isActive ? config.highlightColor : config.textColor,
            textShadow: isActive
              ? `0 0 12px ${config.highlightColor}66, 0 2px 4px rgba(0,0,0,0.4)`
              : '0 1px 2px rgba(0,0,0,0.4)',
            transform: `scale(${pulseScale * emphasisScale})`,
            display: 'inline-block',
            textTransform: isEmphasis ? 'uppercase' : 'none',
          }}>
            {w.word}
          </span>
        );
      })}
    </div>
  );
};

const BigBoldStyle: React.FC<StyleProps> = ({caption, config, fontSize, frame = 0, fps = DEFAULT_FPS}) => {
  const progress = Math.min(1, (frame % fps) / (fps * 0.15));
  const scale = 0.9 + 0.1 * progress;
  return (
    <div style={{
      color: config.textColor, fontSize: fontSize * 1.4,
      fontFamily: config.fontFamily, fontWeight: 900,
      textAlign: 'center', textTransform: 'uppercase', letterSpacing: 2,
      WebkitTextStroke: `2px ${config.highlightColor}`,
      paintOrder: 'stroke fill',
      transform: `scale(${scale})`, maxWidth: 900,
    }}>
      {caption.text}
    </div>
  );
};

const WordPopStyle: React.FC<StyleProps> = ({caption, config, fontSize, activeWord}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const currentTimeSec = frame / fps;
  const activeW = caption.words?.find((w: WordTiming) => isWordActive(w.word, activeWord));
  const wordLocalFrame = activeW ? Math.round((currentTimeSec - activeW.start) * fps) : 0;
  const popScale = activeWord
    ? spring({frame: wordLocalFrame, fps, config: {damping: 8, mass: 0.25, stiffness: 220}, from: 0.6, to: 1})
    : 0.8;
  return (
    <div style={{textAlign: 'center', maxWidth: 900}}>
      {activeWord ? (
        <div style={{
          color: config.highlightColor, fontSize: fontSize * 2,
          fontWeight: 900, fontFamily: config.fontFamily,
          textShadow: `0 0 24px ${config.highlightColor}55, 0 4px 12px rgba(0,0,0,0.4)`,
          textTransform: 'uppercase', letterSpacing: 4,
          transform: `scale(${popScale})`,
        }}>
          {activeWord}
        </div>
      ) : (
        <div style={{
          color: config.textColor, fontSize, fontWeight: 600,
          fontFamily: config.fontFamily, opacity: 0.4,
        }}>
          {caption.text}
        </div>
      )}
    </div>
  );
};

const NeonStyle: React.FC<StyleProps> = ({caption, config, fontSize, activeWord}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const currentTimeSec = frame / fps;
  return (
    <div style={{
      display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: 8,
      maxWidth: 950, padding: '12px 28px',
    }}>
      {caption.words?.map((w: WordTiming, i: number) => {
        const isActive = isWordActive(w.word, activeWord);
        const wordLocalFrame = isActive ? Math.round((currentTimeSec - w.start) * fps) : 0;
        const glowIntensity = isActive
          ? spring({frame: wordLocalFrame, fps, config: {damping: 12, mass: 0.3, stiffness: 160}})
          : 0;
        return (
          <span key={i} style={{
            fontSize, fontFamily: config.fontFamily, fontWeight: 700,
            color: isActive ? config.highlightColor : config.textColor,
            textShadow: isActive
              ? `0 0 ${6 + glowIntensity * 14}px ${config.highlightColor}, 0 0 ${2 + glowIntensity * 6}px ${config.highlightColor}aa`
              : '0 1px 2px rgba(0,0,0,0.4)',
            transform: isActive ? `scale(${1 + glowIntensity * 0.06})` : 'scale(1)',
            display: 'inline-block',
          }}>
            {w.word}
          </span>
        );
      })}
    </div>
  );
};

const BoxStyle: React.FC<StyleProps> = ({caption, config, fontSize, activeWord}) => (
  <div style={{
    display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: 10,
    maxWidth: 950, padding: '8px',
  }}>
    {caption.words?.map((w: WordTiming, i: number) => {
      const isActive = isWordActive(w.word, activeWord);
      return (
        <span key={i} style={{
          fontSize, fontFamily: config.fontFamily, fontWeight: 700,
          color: isActive ? '#000' : config.textColor,
          backgroundColor: isActive ? config.highlightColor : 'rgba(0,0,0,0.55)',
          borderRadius: 8, padding: '4px 14px', display: 'inline-block',
        }}>
          {w.word}
        </span>
      );
    })}
  </div>
);

const SplitColorStyle: React.FC<StyleProps> = ({caption, config, fontSize, activeWord}) => {
  const words = caption.words ?? [];
  const activeIndex = words.findIndex((w: WordTiming) => isWordActive(w.word, activeWord));
  return (
    <div style={{
      display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: 8,
      maxWidth: 950, padding: '12px 28px',
      backgroundColor: captionBackground(config, 'rgba(0,0,0,0.5)'), borderRadius: 16,
    }}>
      {words.map((w: WordTiming, i: number) => (
        <span key={i} style={{
          fontSize, fontFamily: config.fontFamily, fontWeight: 700,
          color: i <= activeIndex ? config.highlightColor : config.textColor,
          opacity: i <= activeIndex ? 1 : 0.5,
        }}>
          {w.word}
        </span>
      ))}
    </div>
  );
};

const TypewriterStyle: React.FC<StyleProps> = ({caption, config, fontSize, currentTimeSec = 0}) => {
  const elapsed = currentTimeSec - caption.start;
  const totalDuration = caption.end - caption.start;
  const progress = Math.min(1, elapsed / totalDuration);
  const visibleChars = Math.floor(caption.text.length * progress);
  const visibleText = caption.text.slice(0, visibleChars);
  return (
    <div style={{
      color: config.textColor, fontSize, fontFamily: config.fontFamily, fontWeight: 600,
      textAlign: 'center', textShadow: '0 2px 8px rgba(0,0,0,0.8)',
      backgroundColor: captionBackground(config, 'rgba(0,0,0,0.55)'), borderRadius: 12,
      padding: '10px 24px', maxWidth: 900, minHeight: fontSize * 1.6,
    }}>
      {visibleText}
      <span style={{opacity: Math.sin(currentTimeSec * 5) > 0 ? 1 : 0}}>|</span>
    </div>
  );
};

const BoldOutlineStyle: React.FC<StyleProps> = ({caption, config, fontSize, activeWord}) => (
  <div style={{
    display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: 8,
    maxWidth: 950, padding: '12px 28px',
  }}>
    {caption.words?.map((w: WordTiming, i: number) => {
      const isActive = isWordActive(w.word, activeWord);
      return (
        <span key={i} style={{
          fontSize: isActive ? fontSize * 1.1 : fontSize,
          fontFamily: config.fontFamily, fontWeight: 900,
          color: isActive ? config.highlightColor : config.textColor,
          WebkitTextStroke: `2px ${isActive ? config.highlightColor : 'rgba(0,0,0,0.7)'}`,
          paintOrder: 'stroke fill',
          display: 'inline-block',
        }}>
          {w.word}
        </span>
      );
    })}
  </div>
);

// ─── NEW STYLES (Competitor-Inspired) ────────────────────────────────────────

const OneWordStyle: React.FC<StyleProps> = ({caption, config, fontSize, activeWord}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const currentTimeSec = frame / fps;
  const activeW = caption.words?.find((w: WordTiming) => isWordActive(w.word, activeWord));
  const wordLocalFrame = activeW ? Math.round((currentTimeSec - activeW.start) * fps) : 0;
  const popScale = activeWord
    ? spring({frame: wordLocalFrame, fps, config: {damping: 9, mass: 0.25, stiffness: 240}, from: 0.5, to: 1})
    : 0.8;
  return (
    <div style={{
      width: '100%', textAlign: 'center',
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      minHeight: fontSize * 2.5,
    }}>
      <span style={{
        fontSize: fontSize * 2.2,
        fontFamily: config.fontFamily,
        fontWeight: 900,
        color: activeWord ? config.highlightColor : config.textColor,
        textTransform: 'uppercase',
        letterSpacing: 4,
        textShadow: `0 4px 16px rgba(0,0,0,0.5), 0 0 20px ${config.highlightColor}33`,
        transform: `scale(${popScale})`,
      }}>
        {activeWord || caption.words?.[0]?.word || caption.text.split(' ')[0] || ''}
      </span>
    </div>
  );
};

const GoldPillStyle: React.FC<StyleProps> = ({caption, config, fontSize}) => {
  const lines = splitIntoLines(caption.text, 5);
  return (
    <div style={{display: 'flex', flexDirection: 'column', gap: 8, alignItems: 'center'}}>
      {lines.map((line, i) => (
        <div key={i} style={{
          padding: '12px 28px',
          borderRadius: 50,
          backgroundColor: config.backgroundColor || '#000',
          display: 'inline-block',
        }}>
          <span style={{
            fontSize, fontFamily: config.fontFamily, fontWeight: 800,
            color: config.textColor || '#FFD700',
            letterSpacing: 1,
          }}>
            {line}
          </span>
        </div>
      ))}
    </div>
  );
};

const StackedStyle: React.FC<StyleProps> = ({caption, config, fontSize, activeWord}) => {
  const words = caption.words ?? [];
  const displayWords = words.slice(0, 4);
  return (
    <div style={{
      display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6,
      padding: '20px 32px', borderRadius: 20,
      backgroundColor: config.backgroundColor || 'rgba(24,24,27,0.92)',
      backdropFilter: 'blur(8px)',
    }}>
      {displayWords.map((w: WordTiming, i: number) => {
        const isActive = isWordActive(w.word, activeWord);
        return (
          <span key={i} style={{
            fontSize: isActive ? fontSize * 1.4 : fontSize * 0.9,
            fontFamily: config.fontFamily, fontWeight: isActive ? 900 : 600,
            color: isActive ? config.highlightColor : config.textColor,
            textTransform: 'uppercase',
            transition: 'all 0.1s',
          }}>
            {w.word}
          </span>
        );
      })}
    </div>
  );
};

const InlineBgStyle: React.FC<StyleProps> = ({caption, config, fontSize, activeWord}) => (
  <div style={{
    display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: 6,
    maxWidth: 950, padding: '12px 24px',
  }}>
    {caption.words?.map((w: WordTiming, i: number) => {
      const isActive = isWordActive(w.word, activeWord);
      return (
        <span key={i} style={{
          fontSize, fontFamily: config.fontFamily, fontWeight: 700,
          color: config.textColor,
          backgroundColor: isActive ? config.highlightColor : 'transparent',
          borderRadius: 6,
          padding: isActive ? '2px 10px' : '2px 4px',
          display: 'inline-block',
          textShadow: isActive ? 'none' : '0 2px 6px rgba(0,0,0,0.8)',
        }}>
          {w.word}
        </span>
      );
    })}
  </div>
);

const VollkornStyle: React.FC<StyleProps> = ({caption, config, fontSize, activeWord}) => (
  <div style={{
    display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: 8,
    maxWidth: 950, padding: '14px 28px', borderRadius: 14,
    backgroundColor: config.backgroundColor || 'rgba(0,0,0,0.85)',
  }}>
    {caption.words?.map((w: WordTiming, i: number) => {
      const isActive = isWordActive(w.word, activeWord);
      return (
        <span key={i} style={{
          fontSize, fontFamily: config.fontFamily, fontWeight: 700,
          color: isActive ? config.highlightColor : config.textColor,
          textShadow: isActive ? `0 0 12px ${config.highlightColor}88` : 'none',
          transform: isActive ? 'scale(1.1)' : 'scale(1)',
          display: 'inline-block',
        }}>
          {w.word}
        </span>
      );
    })}
  </div>
);

// ─── NEW STYLES (CapCut-Killer Level) ────────────────────────────────────────

// Style: KARAOKE — words fill left-to-right like music karaoke
const KaraokeStyle: React.FC<StyleProps> = ({caption, config, fontSize, activeWord, currentTimeSec = 0}) => {
  const words = caption.words ?? [];
  const activeIndex = words.findIndex((w: WordTiming) => isWordActive(w.word, activeWord));

  return (
    <div style={{
      display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: 10,
      maxWidth: 950, padding: '14px 28px',
      backgroundColor: captionBackground(config, 'rgba(0,0,0,0.6)'),
      borderRadius: 16,
    }}>
      {words.map((w: WordTiming, i: number) => {
        // Calculate fill progress for current word
        let fillProgress = 0;
        if (i < activeIndex) {
          fillProgress = 1; // fully filled
        } else if (i === activeIndex && w.end > w.start) {
          fillProgress = Math.min(1, Math.max(0, (currentTimeSec - w.start) / (w.end - w.start)));
        }

        return (
          <div key={i} style={{ position: 'relative', display: 'inline-block' }}>
            {/* Base text (dim) */}
            <span style={{
              color: config.textColor,
              opacity: 0.35,
              fontSize, fontFamily: config.fontFamily, fontWeight: 800,
            }}>
              {w.word}
            </span>
            {/* Fill overlay — clips from left */}
            {fillProgress > 0 && (
              <span style={{
                position: 'absolute', left: 0, top: 0,
                color: config.highlightColor,
                clipPath: `inset(0 ${(1 - fillProgress) * 100}% 0 0)`,
                fontSize, fontFamily: config.fontFamily, fontWeight: 800,
                textShadow: `0 0 20px ${config.highlightColor}99`,
              }}>
                {w.word}
              </span>
            )}
          </div>
        );
      })}
    </div>
  );
};

// Style: SHORTS KARAOKE — YouTube Shorts-style capsule, active word only.
const ShortsKaraokeStyle: React.FC<StyleProps> = ({caption, config, fontSize, currentTimeSec = 0}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const words = caption.words ?? [];
  const activeIndex = words.findIndex((w: WordTiming) => currentTimeSec >= w.start && currentTimeSec < w.end);
  const activeWord = activeIndex >= 0 ? words[activeIndex] : null;
  const wordLocalFrame = activeWord ? Math.max(0, Math.round((currentTimeSec - activeWord.start) * fps)) : 0;
  const activeScale = activeWord
    ? spring({frame: wordLocalFrame, fps, config: {damping: 14, stiffness: 260, mass: 0.55}, from: 0.96, to: 1})
    : 1;
  const captionStartFrame = Math.round(caption.start * fps);
  const localFrame = frame - captionStartFrame;
  const fade = interpolate(localFrame, [0, 7], [0, 1], {extrapolateRight: 'clamp'});
  const slide = interpolate(localFrame, [0, 9], [18, 0], {extrapolateRight: 'clamp'});
  const capsuleFontSize = Math.max(42, Math.min(fontSize * 1.02, 78));

  return (
    <div style={{
      display: 'inline-flex',
      alignItems: 'center',
      justifyContent: 'center',
      width: 'fit-content',
      maxWidth: 900,
      padding: '24px 44px',
      borderRadius: 24,
      backgroundColor: captionBackground(config, '#F4F4F5'),
      boxShadow: '0 12px 28px rgba(0,0,0,0.22), inset 0 0 0 1px rgba(0,0,0,0.06)',
      opacity: fade,
      transform: `translateY(${slide}px)`,
      overflowWrap: 'anywhere',
      wordBreak: 'break-word',
    }}>
      <div style={{
        display: 'flex',
        flexWrap: 'wrap',
        justifyContent: 'center',
        columnGap: 12,
        rowGap: 2,
        lineHeight: 1.08,
        textAlign: 'center',
      }}>
        {words.map((w: WordTiming, i: number) => {
          const isActive = i === activeIndex;
          return (
            <span key={`${w.word}-${i}`} style={{
              display: 'inline-block',
              color: isActive ? (config.highlightColor || '#111827') : (config.textColor || '#9CA3AF'),
              fontFamily: config.fontFamily,
              fontSize: capsuleFontSize,
              fontWeight: isActive ? 950 : 850,
              letterSpacing: 0,
              transform: isActive ? `scale(${activeScale})` : 'scale(1)',
              transformOrigin: 'center',
              textShadow: 'none',
              whiteSpace: 'pre-wrap',
            }}>
              {w.word}
            </span>
          );
        })}
      </div>
    </div>
  );
};

// Style: REELS CLEAN — native Instagram/Reels-style white phrase, no box.
const ReelsCleanStyle: React.FC<StyleProps> = ({caption, config, fontSize, currentTimeSec = 0}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const words = caption.words ?? [];
  const activeIndex = words.findIndex((w: WordTiming) => currentTimeSec >= w.start && currentTimeSec < w.end);
  const activeWord = activeIndex >= 0 ? words[activeIndex] : null;
  const wordLocalFrame = activeWord ? Math.max(0, Math.round((currentTimeSec - activeWord.start) * fps)) : 0;
  const activeOpacity = activeWord
    ? spring({frame: wordLocalFrame, fps, config: {damping: 16, stiffness: 220, mass: 0.5}, from: 0.82, to: 1})
    : 1;
  const captionStartFrame = Math.round(caption.start * fps);
  const localFrame = frame - captionStartFrame;
  const fade = interpolate(localFrame, [0, 7], [0, 1], {extrapolateRight: 'clamp'});
  const slide = interpolate(localFrame, [0, 9], [14, 0], {extrapolateRight: 'clamp'});
  const cleanFontSize = Math.max(48, Math.min(fontSize * 0.96, 68));

  return (
    <div style={{
      display: 'flex',
      flexWrap: 'wrap',
      justifyContent: 'center',
      alignItems: 'center',
      columnGap: 8,
      rowGap: 2,
      maxWidth: 850,
      padding: '0 18px',
      textAlign: 'center',
      lineHeight: 1.15,
      opacity: fade,
      transform: `translateY(${slide}px)`,
      filter: 'drop-shadow(0 2px 2px rgba(0,0,0,0.65)) drop-shadow(0 0 5px rgba(0,0,0,0.45))',
    }}>
      {words.map((w: WordTiming, i: number) => {
        const isActive = i === activeIndex;
        return (
          <span key={`${w.word}-${i}`} style={{
            display: 'inline-block',
            color: isActive ? (config.highlightColor || '#FFFFFF') : (config.textColor || '#F8FAFC'),
            fontFamily: config.fontFamily,
            fontSize: cleanFontSize,
            fontWeight: isActive ? 560 : 420,
            letterSpacing: 0,
            opacity: isActive ? activeOpacity : 0.88,
            textShadow: [
              '0 1px 1px rgba(0,0,0,0.78)',
              '0 -1px 1px rgba(0,0,0,0.5)',
              '1px 0 1px rgba(0,0,0,0.55)',
              '-1px 0 1px rgba(0,0,0,0.55)',
            ].join(', '),
            whiteSpace: 'pre-wrap',
          }}>
            {w.word}
          </span>
        );
      })}
    </div>
  );
};

// Style: BOLD HIGHLIGHT STRIP — cartoon/religious kids-video style, high contrast.
const BoldHighlightStripStyle: React.FC<StyleProps> = ({caption, config, fontSize, currentTimeSec = 0}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const words = caption.words ?? [];
  const activeIndex = words.findIndex((w: WordTiming) => currentTimeSec >= w.start && currentTimeSec < w.end);
  const activeWord = activeIndex >= 0 ? words[activeIndex] : null;
  const wordLocalFrame = activeWord ? Math.max(0, Math.round((currentTimeSec - activeWord.start) * fps)) : 0;
  const activeScale = activeWord
    ? spring({frame: wordLocalFrame, fps, config: {damping: 11, stiffness: 340, mass: 0.45}, from: 0.94, to: 1})
    : 1;
  const captionStartFrame = Math.round(caption.start * fps);
  const localFrame = frame - captionStartFrame;
  const entryScale = spring({
    frame: Math.max(0, localFrame),
    fps,
    config: {damping: 16, stiffness: 260, mass: 0.55},
    from: 0.94,
    to: 1,
  });
  const fade = interpolate(localFrame, [0, 8], [0, 1], {extrapolateRight: 'clamp'});
  const slide = interpolate(localFrame, [0, 10], [26, 0], {extrapolateRight: 'clamp'});
  const stripFontSize = Math.max(58, Math.min(fontSize * 0.92, 86));

  return (
    <div style={{
      display: 'inline-flex',
      alignItems: 'center',
      justifyContent: 'center',
      maxWidth: 980,
      padding: '18px 42px 20px',
      borderRadius: 16,
      background: captionBackground(config, '#F59E0B'),
      boxShadow: [
        '0 12px 22px rgba(63,23,0,0.28)',
        'inset 0 -5px 0 rgba(139,56,0,0.18)',
        'inset 0 2px 0 rgba(255,255,255,0.22)',
      ].join(', '),
      opacity: fade,
      transform: `translateY(${slide}px) scale(${entryScale})`,
      overflowWrap: 'anywhere',
      wordBreak: 'break-word',
    }}>
      <div style={{
        display: 'flex',
        flexWrap: 'wrap',
        justifyContent: 'center',
        alignItems: 'center',
        columnGap: 13,
        rowGap: 4,
        maxHeight: stripFontSize * 2.45,
        overflow: 'hidden',
        textAlign: 'center',
        lineHeight: 1.08,
      }}>
        {words.map((w: WordTiming, i: number) => {
          const isActive = i === activeIndex;
          return (
            <span key={`${w.word}-${i}`} style={{
              display: 'inline-block',
              color: isActive ? (config.highlightColor || '#FFF3A3') : (config.textColor || '#FFFFFF'),
              fontFamily: config.fontFamily,
              fontSize: stripFontSize,
              fontWeight: 900,
              letterSpacing: 0,
              WebkitTextStroke: `${Math.max(4, Math.round(stripFontSize * 0.08))}px #7F1D1D`,
              paintOrder: 'stroke fill',
              transform: isActive ? `scale(${activeScale * 1.035})` : 'scale(1)',
              transformOrigin: 'center',
              textShadow: [
                '0 3px 0 #271010',
                '2px 2px 0 #271010',
                '-2px 2px 0 #271010',
                '0 8px 12px rgba(0,0,0,0.32)',
              ].join(', '),
              whiteSpace: 'pre-wrap',
            }}>
              {w.word}
            </span>
          );
        })}
      </div>
    </div>
  );
};

// Style: SHATTER — words drop in from above one by one with spring
const ShatterStyle: React.FC<StyleProps> = ({caption, config, fontSize, activeWord}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const words = caption.words ?? [];
  // Calculate frame offset relative to caption start
  const captionStartFrame = Math.round(caption.start * fps);
  const localBaseFrame = frame - captionStartFrame;

  return (
    <div style={{
      display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: 10,
      maxWidth: 950, padding: '12px 28px',
    }}>
      {words.map((w: WordTiming, i: number) => {
        const delay = i * 3; // 3 frame stagger per word
        const localF = Math.max(0, localBaseFrame - delay);
        const y = spring({
          frame: localF, fps,
          config: { damping: 14, stiffness: 300, mass: 0.8 },
          from: -80, to: 0,
        });
        const opacity = interpolate(localF, [0, 5], [0, 1], { extrapolateRight: 'clamp' });
        const isActive = isWordActive(w.word, activeWord);

        return (
          <span key={i} style={{
            transform: `translateY(${y}px)`,
            opacity,
            fontSize, fontFamily: config.fontFamily, fontWeight: 900,
            color: isActive ? config.highlightColor : config.textColor,
            textShadow: isActive
              ? `0 0 30px ${config.highlightColor}cc, 3px 3px 0 #000`
              : '3px 3px 0 #000',
            display: 'inline-block',
          }}>
            {w.word}
          </span>
        );
      })}
    </div>
  );
};

// Style: PILL BOUNCE — active word gets a bouncy colored pill background (TikTok style)
const PillBounceStyle: React.FC<StyleProps> = ({caption, config, fontSize, activeWord}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const currentTimeSec = frame / fps;
  const words = caption.words ?? [];

  return (
    <div style={{
      display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: 8,
      maxWidth: 950, padding: '12px 24px',
    }}>
      {words.map((w: WordTiming, i: number) => {
        const isActive = isWordActive(w.word, activeWord);
        const wordLocalFrame = isActive ? Math.round((currentTimeSec - w.start) * fps) : 0;
        const scale = isActive
          ? spring({ frame: wordLocalFrame, fps, config: { damping: 10, stiffness: 400, mass: 0.5 }, from: 0.85, to: 1 })
          : 1;

        return (
          <span key={i} style={{
            display: 'inline-block',
            transform: `scale(${scale})`,
            padding: isActive ? '8px 20px' : '8px 12px',
            borderRadius: 100,
            background: isActive ? config.highlightColor : 'rgba(255,255,255,0.08)',
            color: isActive ? '#000' : config.textColor,
            fontSize, fontFamily: config.fontFamily, fontWeight: 800,
            boxShadow: isActive ? `0 4px 16px ${config.highlightColor}55` : 'none',
          }}>
            {w.word}
          </span>
        );
      })}
    </div>
  );
};

// Style: CINEMATIC — Netflix-style clean bar with serif font
const CinematicStyle: React.FC<StyleProps> = ({caption, config, fontSize}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const captionStartFrame = Math.round(caption.start * fps);
  const localFrame = frame - captionStartFrame;
  const fadeIn = interpolate(localFrame, [0, 6], [0, 1], { extrapolateRight: 'clamp' });
  const slideUp = interpolate(localFrame, [0, 8], [12, 0], { extrapolateRight: 'clamp' });

  return (
    <div style={{
      display: 'inline-block',
      background: captionBackground(config, 'rgba(0,0,0,0.72)'),
      backdropFilter: 'blur(8px)',
      padding: '14px 32px',
      borderRadius: 8,
      opacity: fadeIn,
      transform: `translateY(${slideUp}px)`,
    }}>
      <p style={{
        color: config.textColor,
        fontSize: fontSize * 0.95,
        fontWeight: 600,
        letterSpacing: '0.02em',
        margin: 0,
        fontFamily: config.fontFamily,
        textShadow: '1px 1px 3px rgba(0,0,0,0.5)',
        textAlign: 'center',
      }}>
        {caption.text}
      </p>
    </div>
  );
};

// Style: TYPEWRITER CODE — hacker terminal style with green cursor + left border
const TypewriterCodeStyle: React.FC<StyleProps> = ({caption, config, fontSize, currentTimeSec = 0}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const elapsed = currentTimeSec - caption.start;
  const totalDuration = caption.end - caption.start;
  const progress = Math.min(1, elapsed / (totalDuration * 0.7)); // finish typing at 70% of chunk
  const visibleChars = Math.floor(caption.text.length * progress);
  const visibleText = caption.text.slice(0, visibleChars);
  const cursorBlink = Math.sin(frame / fps * 6) > 0;

  return (
    <div style={{
      fontFamily: config.fontFamily,
      fontSize: fontSize * 0.9,
      color: config.highlightColor || '#00FF88',
      textShadow: `0 0 12px ${config.highlightColor || '#00FF88'}66`,
      padding: '16px 24px',
      background: captionBackground(config, 'rgba(0,0,0,0.8)'),
      borderLeft: `4px solid ${config.highlightColor || '#00FF88'}`,
      borderRadius: 8,
      minHeight: fontSize * 1.8,
      maxWidth: 900,
    }}>
      {visibleText}
      <span style={{ opacity: cursorBlink ? 1 : 0 }}>▌</span>
    </div>
  );
};

// Style: MARKER HIGHLIGHT — organic highlighter stroke with active-word emphasis.
const MarkerHighlightStyle: React.FC<StyleProps> = ({caption, config, fontSize, activeWord, currentTimeSec = 0}) => {
  const {fps} = useVideoConfig();
  const words = caption.words ?? [];

  return (
    <div style={{
      display: 'flex',
      flexWrap: 'wrap',
      justifyContent: 'center',
      alignItems: 'center',
      columnGap: 10,
      rowGap: 8,
      maxWidth: 920,
      padding: '10px 18px',
      textAlign: 'center',
      lineHeight: 1.08,
    }}>
      {words.map((w: WordTiming, i: number) => {
        const isActive = isWordActive(w.word, activeWord);
        const wordLocalFrame = isActive ? Math.max(0, Math.round((currentTimeSec - w.start) * fps)) : 0;
        const activeScale = isActive
          ? spring({frame: wordLocalFrame, fps, config: {damping: 13, stiffness: 260, mass: 0.45}, from: 0.96, to: 1})
          : 1;
        const strokeSkew = i % 2 === 0 ? -1.4 : 1.2;

        return (
          <span key={`${w.word}-${i}`} style={{
            position: 'relative',
            zIndex: 0,
            display: 'inline-block',
            padding: '2px 8px 4px',
            color: config.textColor,
            fontFamily: config.fontFamily,
            fontSize: Math.max(44, Math.min(fontSize * 0.98, 76)),
            fontWeight: isActive ? 900 : 820,
            letterSpacing: 0,
            textShadow: [
              '0 2px 2px rgba(0,0,0,0.72)',
              '0 0 5px rgba(0,0,0,0.46)',
            ].join(', '),
            transform: `scale(${activeScale})`,
            transformOrigin: 'center',
            whiteSpace: 'pre-wrap',
          }}>
            <span style={{
              position: 'absolute',
              left: 0,
              right: 0,
              bottom: 2,
              height: '56%',
              borderRadius: 8,
              background: isActive ? (config.highlightColor || '#FDE68A') : (config.backgroundColor || '#F59E0B'),
              opacity: isActive ? 0.96 : 0.76,
              transform: `rotate(${strokeSkew}deg)`,
              boxShadow: isActive ? `0 0 14px ${(config.highlightColor || '#FDE68A')}55` : 'none',
              zIndex: -1,
            }} />
            {w.word}
          </span>
        );
      })}
    </div>
  );
};

// Style: FLOATING SERIF — calm editorial caption with no box.
const FloatingSerifStyle: React.FC<StyleProps> = ({caption, config, fontSize, activeWord}) => {
  const words = caption.words ?? [];

  return (
    <div style={{
      display: 'flex',
      flexWrap: 'wrap',
      justifyContent: 'center',
      alignItems: 'baseline',
      columnGap: 9,
      rowGap: 3,
      maxWidth: 860,
      padding: '2px 18px',
      textAlign: 'center',
      lineHeight: 1.18,
      filter: 'drop-shadow(0 2px 3px rgba(0,0,0,0.72)) drop-shadow(0 0 7px rgba(0,0,0,0.48))',
    }}>
      {words.map((w: WordTiming, i: number) => {
        const isActive = isWordActive(w.word, activeWord);
        return (
          <span key={`${w.word}-${i}`} style={{
            display: 'inline-block',
            color: isActive ? (config.highlightColor || '#E5E7EB') : config.textColor,
            fontFamily: config.fontFamily,
            fontSize: Math.max(40, Math.min(fontSize * 0.78, 58)),
            fontWeight: isActive ? 700 : 520,
            letterSpacing: 0,
            opacity: isActive ? 1 : 0.9,
            textShadow: '0 2px 8px rgba(0,0,0,0.82)',
            transform: isActive ? 'translateY(-1px)' : 'translateY(0)',
            whiteSpace: 'pre-wrap',
          }}>
            {w.word}
          </span>
        );
      })}
    </div>
  );
};

// Style: METALLIC GRADIENT — premium silver-gold text with a subtle active sheen.
const MetallicGradientStyle: React.FC<StyleProps> = ({caption, config, fontSize, activeWord, currentTimeSec = 0}) => {
  const {fps} = useVideoConfig();
  const words = caption.words ?? [];
  const metallicFontSize = Math.max(48, Math.min(fontSize * 0.92, 78));

  return (
    <div style={{
      display: 'inline-flex',
      justifyContent: 'center',
      alignItems: 'center',
      maxWidth: 940,
      padding: '16px 30px',
      borderRadius: 14,
      background: captionBackground(config, 'linear-gradient(180deg, rgba(17,24,39,0.72), rgba(2,6,23,0.58))'),
      border: '1px solid rgba(255,255,255,0.12)',
      boxShadow: [
        '0 12px 24px rgba(0,0,0,0.26)',
        'inset 0 1px 0 rgba(255,255,255,0.18)',
        'inset 0 -1px 0 rgba(0,0,0,0.28)',
      ].join(', '),
      overflowWrap: 'anywhere',
      wordBreak: 'break-word',
    }}>
      <div style={{
        display: 'flex',
        flexWrap: 'wrap',
        justifyContent: 'center',
        alignItems: 'center',
        columnGap: 12,
        rowGap: 2,
        textAlign: 'center',
        lineHeight: 1.04,
      }}>
        {words.map((w: WordTiming, i: number) => {
          const isActive = isWordActive(w.word, activeWord);
          const wordLocalFrame = isActive ? Math.max(0, Math.round((currentTimeSec - w.start) * fps)) : 0;
          const activeScale = isActive
            ? spring({frame: wordLocalFrame, fps, config: {damping: 13, stiffness: 280, mass: 0.45}, from: 0.96, to: 1})
            : 1;

          return (
            <span key={`${w.word}-${i}`} style={{
              display: 'inline-block',
              background: isActive
                ? 'linear-gradient(100deg, #FFFFFF 0%, #D9B76E 32%, #94A3B8 68%, #FFFFFF 100%)'
                : 'linear-gradient(100deg, #F8FAFC 0%, #B8C2D8 46%, #E5E7EB 100%)',
              WebkitBackgroundClip: 'text',
              backgroundClip: 'text',
              color: 'transparent',
              fontFamily: config.fontFamily,
              fontSize: metallicFontSize,
              fontWeight: 900,
              letterSpacing: 0,
              WebkitTextStroke: isActive ? '1px rgba(255,255,255,0.2)' : '1px rgba(15,23,42,0.18)',
              paintOrder: 'stroke fill',
              filter: isActive ? `drop-shadow(0 0 10px ${(config.highlightColor || '#D9B76E')}55)` : 'drop-shadow(0 2px 2px rgba(0,0,0,0.62))',
              transform: `scale(${activeScale})`,
              transformOrigin: 'center',
              whiteSpace: 'pre-wrap',
            }}>
              {w.word}
            </span>
          );
        })}
      </div>
    </div>
  );
};

// Helper
function splitIntoLines(text: string, wordsPerLine: number): string[] {
  const words = text.split(' ').filter(Boolean);
  const lines: string[] = [];
  for (let i = 0; i < words.length; i += wordsPerLine) {
    lines.push(words.slice(i, i + wordsPerLine).join(' '));
  }
  return lines.length ? lines : [text];
}


// Style: NEON PULSE — cyberpunk glow with pulsing active word border
const NeonPulseStyle: React.FC<StyleProps> = ({caption, config, fontSize, activeWord, currentTimeSec = 0}) => {
  const words = caption.words ?? [];
  const neonSize = Math.max(44, Math.min(fontSize * 0.88, 72));
  const pulseGlow = Math.sin(currentTimeSec * 8) * 0.3 + 0.7;
  return (
    <div style={{display: 'inline-flex', justifyContent: 'center', maxWidth: 940, padding: '14px 28px', borderRadius: 12, background: captionBackground(config, 'rgba(0,0,0,0.78)'), border: '1px solid rgba(0,255,136,0.25)', boxShadow: `0 0 ${20 * pulseGlow}px rgba(0,255,136,${0.15 * pulseGlow})`}}>
      <div style={{display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: '0 10px', lineHeight: 1.1}}>
        {words.map((w: WordTiming, i: number) => {
          const isActive = isWordActive(w.word, activeWord);
          return (
            <span key={`${w.word}-${i}`} style={{display: 'inline-block', fontSize: neonSize, fontWeight: 900, fontFamily: config.fontFamily, color: isActive ? '#00FF88' : '#FFFFFF', textShadow: isActive ? `0 0 12px #00FF88, 0 0 24px #00FF8866` : '0 2px 8px rgba(0,0,0,0.8)', transform: isActive ? `scale(1.08)` : 'scale(1)', transition: 'all 0.1s'}}>
              {w.word}
            </span>
          );
        })}
      </div>
    </div>
  );
};

// Style: MINIMAL FADE — ultra clean white text, soft fade between words
const MinimalFadeStyle: React.FC<StyleProps> = ({caption, config, fontSize, activeWord}) => {
  const words = caption.words ?? [];
  const minSize = Math.max(40, Math.min(fontSize * 0.85, 66));
  return (
    <div style={{display: 'inline-flex', justifyContent: 'center', maxWidth: 900, padding: '12px 24px'}}>
      <div style={{display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: '0 10px', lineHeight: 1.15}}>
        {words.map((w: WordTiming, i: number) => {
          const isActive = isWordActive(w.word, activeWord);
          return (
            <span key={`${w.word}-${i}`} style={{display: 'inline-block', fontSize: minSize, fontWeight: 600, fontFamily: config.fontFamily, color: isActive ? '#FFFFFF' : 'rgba(255,255,255,0.55)', textShadow: '0 2px 12px rgba(0,0,0,0.5)', transition: 'color 0.2s, opacity 0.2s'}}>
              {w.word}
            </span>
          );
        })}
      </div>
    </div>
  );
};

// Style: GRADIENT WAVE — rainbow gradient flows across text
const GradientWaveStyle: React.FC<StyleProps> = ({caption, config, fontSize, activeWord, currentTimeSec = 0}) => {
  const words = caption.words ?? [];
  const waveSize = Math.max(44, Math.min(fontSize * 0.9, 72));
  const offset = Math.round(currentTimeSec * 60) % 360;
  return (
    <div style={{display: 'inline-flex', justifyContent: 'center', maxWidth: 940, padding: '14px 26px', borderRadius: 14, background: captionBackground(config, 'rgba(0,0,0,0.62)'), border: '1px solid rgba(139,92,246,0.3)'}}>
      <div style={{display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: '0 10px', lineHeight: 1.08}}>
        {words.map((w: WordTiming, i: number) => {
          const isActive = isWordActive(w.word, activeWord);
          const hue = (offset + i * 35) % 360;
          return (
            <span key={`${w.word}-${i}`} style={{display: 'inline-block', fontSize: waveSize, fontWeight: 900, fontFamily: config.fontFamily, background: isActive ? `linear-gradient(90deg, hsl(${hue},85%,65%), hsl(${(hue+60)%360},85%,65%))` : 'linear-gradient(90deg, #E2E8F0, #94A3B8)', WebkitBackgroundClip: 'text', backgroundClip: 'text', color: 'transparent', transform: isActive ? 'scale(1.05)' : 'scale(1)'}}>
              {w.word}
            </span>
          );
        })}
      </div>
    </div>
  );
};

// Style: RETRO VHS — CRT scanlines aesthetic with glitch on active word
const RetroVhsStyle: React.FC<StyleProps> = ({caption, config, fontSize, activeWord, currentTimeSec = 0}) => {
  const words = caption.words ?? [];
  const vhsSize = Math.max(44, Math.min(fontSize * 0.88, 70));
  const glitchX = Math.sin(currentTimeSec * 12) * 2;
  return (
    <div style={{display: 'inline-flex', justifyContent: 'center', maxWidth: 940, padding: '16px 28px', borderRadius: 6, background: captionBackground(config, 'rgba(0,0,0,0.88)'), border: '1px solid rgba(255,107,107,0.3)', boxShadow: '0 0 0 1px rgba(255,255,255,0.05) inset'}}>
      {/* Scanline overlay */}
      <div style={{position: 'absolute', inset: 0, backgroundImage: 'repeating-linear-gradient(0deg, transparent, transparent 2px, rgba(0,0,0,0.15) 2px, rgba(0,0,0,0.15) 4px)', borderRadius: 6, pointerEvents: 'none'}} />
      <div style={{display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: '0 10px', lineHeight: 1.1, position: 'relative'}}>
        {words.map((w: WordTiming, i: number) => {
          const isActive = isWordActive(w.word, activeWord);
          return (
            <span key={`${w.word}-${i}`} style={{display: 'inline-block', fontSize: vhsSize, fontWeight: 900, fontFamily: config.fontFamily, color: isActive ? '#FF6B6B' : '#FFFFFF', textShadow: isActive ? `${glitchX}px 0 #00FFFF, ${-glitchX}px 0 #FF0066` : '1px 1px 0 rgba(0,0,0,0.8)', letterSpacing: 1}}>
              {w.word}
            </span>
          );
        })}
      </div>
    </div>
  );
};

// Style: HANDWRITTEN — wobbly underline on active word, serif feel
const HandwrittenStyle: React.FC<StyleProps> = ({caption, config, fontSize, activeWord}) => {
  const words = caption.words ?? [];
  const handSize = Math.max(44, Math.min(fontSize * 0.9, 72));
  return (
    <div style={{display: 'inline-flex', justifyContent: 'center', maxWidth: 940, padding: '14px 28px'}}>
      <div style={{display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: '0 12px', lineHeight: 1.2}}>
        {words.map((w: WordTiming, i: number) => {
          const isActive = isWordActive(w.word, activeWord);
          return (
            <span key={`${w.word}-${i}`} style={{display: 'inline-block', fontSize: handSize, fontWeight: 700, fontFamily: 'Georgia, serif', fontStyle: 'italic', color: isActive ? '#FBBF24' : '#F8FAFC', textShadow: '0 3px 12px rgba(0,0,0,0.7)', borderBottom: isActive ? '3px wavy #FBBF24' : 'none', paddingBottom: isActive ? 2 : 0, transform: isActive ? 'rotate(-0.8deg)' : 'none'}}>
              {w.word}
            </span>
          );
        })}
      </div>
    </div>
  );
};

// Style: GLASS BLUR — frosted glass card behind captions
const GlassBlurStyle: React.FC<StyleProps> = ({caption, config, fontSize, activeWord}) => {
  const words = caption.words ?? [];
  const glassSize = Math.max(44, Math.min(fontSize * 0.88, 72));
  return (
    <div style={{display: 'inline-flex', justifyContent: 'center', maxWidth: 940, padding: '18px 32px', borderRadius: 18, background: 'rgba(15,23,42,0.45)', backdropFilter: 'blur(16px) saturate(1.5)', WebkitBackdropFilter: 'blur(16px) saturate(1.5)', border: '1px solid rgba(255,255,255,0.15)', boxShadow: '0 16px 40px rgba(0,0,0,0.3), inset 0 1px 0 rgba(255,255,255,0.12)'}}>
      <div style={{display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: '0 10px', lineHeight: 1.08}}>
        {words.map((w: WordTiming, i: number) => {
          const isActive = isWordActive(w.word, activeWord);
          return (
            <span key={`${w.word}-${i}`} style={{display: 'inline-block', fontSize: glassSize, fontWeight: 900, fontFamily: config.fontFamily, color: isActive ? '#60A5FA' : '#F1F5F9', textShadow: isActive ? '0 0 12px rgba(96,165,250,0.5)' : '0 2px 8px rgba(0,0,0,0.5)', transform: isActive ? 'scale(1.06)' : 'scale(1)', transition: 'all 0.1s'}}>
              {w.word}
            </span>
          );
        })}
      </div>
    </div>
  );
};

// Style: M3 TONAL PILL — Google Material 3 Elevated Full Pill with Primary Container active word
const M3TonalPillStyle: React.FC<StyleProps> = ({caption, config, fontSize, activeWord}) => {
  const words = caption.words ?? [];
  const pillSize = Math.max(44, Math.min(fontSize * 0.9, 74));
  const accentColor = config.highlightColor || '#38BDF8';
  return (
    <div
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        maxWidth: 960,
        padding: '16px 32px',
        borderRadius: 9999,
        background: 'rgba(24, 24, 27, 0.82)',
        backdropFilter: 'blur(24px)',
        WebkitBackdropFilter: 'blur(24px)',
        border: '1px solid rgba(255, 255, 255, 0.18)',
        boxShadow: '0 12px 36px rgba(0, 0, 0, 0.5), inset 0 1px 0 rgba(255, 255, 255, 0.22)',
      }}
    >
      <div style={{display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'center', gap: '8px 10px', lineHeight: 1.15}}>
        {words.map((w: WordTiming, i: number) => {
          const isActive = isWordActive(w.word, activeWord);
          return (
            <span
              key={`${w.word}-${i}`}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                fontSize: pillSize,
                fontWeight: isActive ? 900 : 700,
                fontFamily: config.fontFamily,
                color: isActive ? accentColor : '#F8FAFC',
                letterSpacing: '-0.02em',
                padding: isActive ? '2px 14px' : '2px 4px',
                borderRadius: 9999,
                background: isActive ? `${accentColor}24` : 'transparent',
                border: isActive ? `1px solid ${accentColor}66` : '1px solid transparent',
                boxShadow: isActive ? `0 0 20px ${accentColor}33, inset 0 1px 0 rgba(255, 255, 255, 0.25)` : 'none',
                transform: isActive ? 'scale(1.06)' : 'scale(1)',
                transition: 'all 0.1s cubic-bezier(0.05, 0.7, 0.1, 1.0)',
              }}
            >
              {w.word}
            </span>
          );
        })}
      </div>
    </div>
  );
};

// Style: M3 DYNAMIC CHIP — Google Material 3 Assist & Filter Chip container tokens
const M3DynamicChipStyle: React.FC<StyleProps> = ({caption, config, fontSize, activeWord}) => {
  const words = caption.words ?? [];
  const chipSize = Math.max(40, Math.min(fontSize * 0.84, 68));
  const accentColor = config.highlightColor || '#10B981';
  return (
    <div
      style={{
        display: 'inline-flex',
        flexWrap: 'wrap',
        alignItems: 'center',
        justifyContent: 'center',
        gap: '10px 12px',
        maxWidth: 960,
        padding: '12px 20px',
      }}
    >
      {words.map((w: WordTiming, i: number) => {
        const isActive = isWordActive(w.word, activeWord);
        return (
          <div
            key={`${w.word}-${i}`}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              padding: '6px 18px',
              borderRadius: 9999,
              background: isActive ? `linear-gradient(135deg, ${accentColor}, #059669)` : 'rgba(24, 24, 27, 0.72)',
              border: isActive ? '1px solid rgba(255, 255, 255, 0.3)' : '1px solid rgba(255, 255, 255, 0.14)',
              backdropFilter: 'blur(20px)',
              WebkitBackdropFilter: 'blur(20px)',
              boxShadow: isActive
                ? `0 8px 24px ${accentColor}55, inset 0 1px 0 rgba(255, 255, 255, 0.35)`
                : '0 4px 16px rgba(0, 0, 0, 0.3)',
              transform: isActive ? 'scale(1.1) translateY(-2px)' : 'scale(1)',
              transition: 'all 0.12s cubic-bezier(0.05, 0.7, 0.1, 1.0)',
            }}
          >
            <span
              style={{
                fontSize: chipSize,
                fontWeight: isActive ? 900 : 700,
                fontFamily: config.fontFamily,
                color: isActive ? '#FFFFFF' : 'rgba(255, 255, 255, 0.85)',
                letterSpacing: '-0.015em',
                lineHeight: 1.1,
              }}
            >
              {w.word}
            </span>
          </div>
        );
      })}
    </div>
  );
};

// Style: M3 ELEVATED CARD — Google Material 3 Level 2/3 Surface Container with active accent
const M3ElevatedCardStyle: React.FC<StyleProps> = ({caption, config, fontSize, activeWord}) => {
  const words = caption.words ?? [];
  const cardSize = Math.max(42, Math.min(fontSize * 0.88, 70));
  const accentColor = config.highlightColor || '#A855F7';
  return (
    <div
      style={{
        display: 'inline-flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        maxWidth: 940,
        padding: '20px 36px',
        borderRadius: 24,
        background: 'rgba(28, 27, 31, 0.88)',
        backdropFilter: 'blur(28px)',
        WebkitBackdropFilter: 'blur(28px)',
        border: '1px solid rgba(255, 255, 255, 0.14)',
        boxShadow: '0 16px 48px rgba(0, 0, 0, 0.55), inset 0 1px 0 rgba(255, 255, 255, 0.2)',
      }}
    >
      {/* Top M3 Assist tag indicator */}
      <div
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: 6,
          padding: '4px 12px',
          borderRadius: 9999,
          background: `${accentColor}22`,
          border: `1px solid ${accentColor}44`,
          marginBottom: 12,
        }}
      >
        <div style={{width: 6, height: 6, borderRadius: '50%', background: accentColor, boxShadow: `0 0 8px ${accentColor}`}} />
        <span
          style={{
            fontSize: 12,
            fontWeight: 800,
            fontFamily: config.fontFamily,
            color: accentColor,
            textTransform: 'uppercase',
            letterSpacing: '0.1em',
          }}
        >
          M3 Live Captions
        </span>
      </div>

      <div style={{display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: '0 10px', lineHeight: 1.18}}>
        {words.map((w: WordTiming, i: number) => {
          const isActive = isWordActive(w.word, activeWord);
          return (
            <span
              key={`${w.word}-${i}`}
              style={{
                display: 'inline-block',
                fontSize: cardSize,
                fontWeight: isActive ? 900 : 700,
                fontFamily: config.fontFamily,
                color: isActive ? accentColor : '#F4EFF4',
                textShadow: isActive ? `0 0 16px ${accentColor}66` : '0 2px 8px rgba(0,0,0,0.5)',
                transform: isActive ? 'scale(1.08)' : 'scale(1)',
                transition: 'all 0.1s ease-out',
              }}
            >
              {w.word}
            </span>
          );
        })}
      </div>
    </div>
  );
};

// Style: M3 SURFACE OUTLINE — Material 3 minimal outlined container card (m3.material.io)
const M3SurfaceOutlineStyle: React.FC<StyleProps> = ({caption, config, fontSize, activeWord}) => {
  const words = caption.words ?? [];
  const accentColor = config.highlightColor || '#38BDF8';
  return (
    <div
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        maxWidth: 960,
        padding: '14px 28px',
        borderRadius: 14,
        background: 'rgba(15, 23, 42, 0.82)',
        backdropFilter: 'blur(20px)',
        WebkitBackdropFilter: 'blur(20px)',
        border: '1.5px solid #94A3B8',
        boxShadow: '0 8px 24px rgba(0, 0, 0, 0.4)',
      }}
    >
      <div style={{display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: '0 10px', lineHeight: 1.2}}>
        {words.map((w: WordTiming, i: number) => {
          const isActive = isWordActive(w.word, activeWord);
          return (
            <span
              key={`${w.word}-${i}`}
              style={{
                fontFamily: config.fontFamily,
                fontSize: Math.max(38, Math.min(fontSize * 0.9, 64)),
                fontWeight: isActive ? 800 : 600,
                color: isActive ? accentColor : '#F8FAFC',
                transform: isActive ? 'scale(1.05)' : 'scale(1)',
                transition: 'all 0.1s ease',
              }}
            >
              {w.word}
            </span>
          );
        })}
      </div>
    </div>
  );
};

// Style: M3 PRIMARY CONTAINER — Material 3 deep sapphire tonal container (m3.material.io)
const M3PrimaryContainerStyle: React.FC<StyleProps> = ({caption, config, fontSize, activeWord}) => {
  const words = caption.words ?? [];
  const accentColor = config.highlightColor || '#67E8F9';
  return (
    <div
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        maxWidth: 960,
        padding: '16px 32px',
        borderRadius: 16,
        background: config.backgroundColor || 'rgba(30, 58, 138, 0.88)',
        backdropFilter: 'blur(24px)',
        WebkitBackdropFilter: 'blur(24px)',
        border: '1px solid rgba(103, 232, 249, 0.3)',
        boxShadow: '0 12px 32px rgba(15, 23, 42, 0.6), inset 0 1px 0 rgba(255, 255, 255, 0.2)',
      }}
    >
      <div style={{display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: '0 10px', lineHeight: 1.2}}>
        {words.map((w: WordTiming, i: number) => {
          const isActive = isWordActive(w.word, activeWord);
          return (
            <span
              key={`${w.word}-${i}`}
              style={{
                fontFamily: config.fontFamily,
                fontSize: Math.max(40, Math.min(fontSize * 0.9, 68)),
                fontWeight: isActive ? 850 : 650,
                color: isActive ? accentColor : '#FFFFFF',
                textShadow: isActive ? `0 0 16px ${accentColor}88` : 'none',
                transform: isActive ? 'scale(1.06)' : 'scale(1)',
                transition: 'all 0.1s ease',
              }}
            >
              {w.word}
            </span>
          );
        })}
      </div>
    </div>
  );
};

// Style: WARIKOO BLACK CARD — Demo Video 3 reference (Ankur Warikoo talking head)
const WarikooBlackCardStyle: React.FC<StyleProps> = ({caption, config, fontSize}) => {
  const padY = Math.max(8, Math.round(fontSize * 0.22));
  const padX = Math.max(16, Math.round(fontSize * 0.48));
  return (
    <div
      style={{
        display: 'inline-block',
        backgroundColor: config.backgroundColor || 'rgba(0, 0, 0, 0.88)',
        borderRadius: 10,
        padding: `${padY}px ${padX}px`,
        boxShadow: '0 4px 16px rgba(0, 0, 0, 0.45)',
        textAlign: 'center',
        maxWidth: '92%',
      }}
    >
      <span
        style={{
          fontFamily: config.fontFamily || 'Inter, sans-serif',
          fontSize,
          fontWeight: 600,
          color: config.textColor || '#FFFFFF',
          lineHeight: 1.25,
          letterSpacing: '-0.01em',
        }}
      >
        {caption.text}
      </span>
    </div>
  );
};

// Style: ACTIVE BLUE WORD PILL — Demo Video 2 reference (Word-highlight electric blue pill tag)
const ActiveBluePillStyle: React.FC<StyleProps> = ({caption, config, fontSize, activeWord}) => {
  const words = caption.words ?? [];
  const pillColor = config.highlightColor || '#2563EB';
  return (
    <div
      style={{
        display: 'inline-flex',
        flexWrap: 'wrap',
        justifyContent: 'center',
        alignItems: 'center',
        gap: '8px 12px',
        maxWidth: '94%',
        lineHeight: 1.15,
      }}
    >
      {words.map((w: WordTiming, i: number) => {
        const isActive = isWordActive(w.word, activeWord);
        return (
          <span
            key={`${w.word}-${i}`}
            style={{
              display: 'inline-block',
              fontFamily: config.fontFamily || 'Montserrat, sans-serif',
              fontSize,
              fontWeight: 800,
              textTransform: 'uppercase',
              color: '#FFFFFF',
              padding: isActive ? '4px 16px' : '4px 4px',
              borderRadius: isActive ? 9999 : 0,
              backgroundColor: isActive ? pillColor : 'transparent',
              boxShadow: isActive ? `0 4px 16px ${pillColor}88` : 'none',
              textShadow: isActive ? 'none' : '0 2px 4px rgba(0,0,0,0.8), 0 0 2px #000000',
              transform: isActive ? 'scale(1.06)' : 'scale(1)',
              transition: 'all 0.08s ease-out',
            }}
          >
            {w.word}
          </span>
        );
      })}
    </div>
  );
};

// ── 1. ALI ABDAAL CLEAN PILL (UK Productivity / Study / Desk Setup) ──
const AliAbdaalStyle: React.FC<StyleProps> = ({caption, config, fontSize, activeWord}) => {
  const words = caption.words ?? [];
  const highlightColor = config.highlightColor || '#FDE047';
  const padY = Math.max(8, Math.round(fontSize * 0.24));
  const padX = Math.max(18, Math.round(fontSize * 0.52));
  return (
    <div
      style={{
        display: 'inline-flex',
        flexWrap: 'wrap',
        justifyContent: 'center',
        alignItems: 'center',
        gap: '6px 10px',
        backgroundColor: config.backgroundColor || 'rgba(15, 23, 42, 0.85)',
        border: '1px solid rgba(255, 255, 255, 0.12)',
        borderRadius: 14,
        padding: `${padY}px ${padX}px`,
        boxShadow: '0 8px 24px rgba(0, 0, 0, 0.45), 0 2px 6px rgba(0,0,0,0.3)',
        maxWidth: '92%',
        textAlign: 'center',
      }}
    >
      {words.length > 0 ? (
        words.map((w: WordTiming, i: number) => {
          const isActive = isWordActive(w.word, activeWord);
          return (
            <span
              key={`${w.word}-${i}`}
              style={{
                fontFamily: config.fontFamily || 'Inter, sans-serif',
                fontSize,
                fontWeight: isActive ? 700 : 550,
                color: isActive ? highlightColor : (config.textColor || '#FFFFFF'),
                textShadow: isActive ? `0 0 12px ${highlightColor}66` : 'none',
                transform: isActive ? 'scale(1.04)' : 'scale(1)',
                transition: 'all 0.08s ease-out',
              }}
            >
              {w.word}
            </span>
          );
        })
      ) : (
        <span
          style={{
            fontFamily: config.fontFamily || 'Inter, sans-serif',
            fontSize,
            fontWeight: 600,
            color: config.textColor || '#FFFFFF',
          }}
        >
          {caption.text}
        </span>
      )}
    </div>
  );
};

// ── 2. VOX DOCUMENTARY (USA Investigative Video Essays / Journalism) ──
const VoxDocuStyle: React.FC<StyleProps> = ({caption, config, fontSize, activeWord}) => {
  const words = caption.words ?? [];
  const highlightGold = config.highlightColor || '#F59E0B';
  const padY = Math.max(8, Math.round(fontSize * 0.22));
  const padX = Math.max(18, Math.round(fontSize * 0.55));
  return (
    <div
      style={{
        display: 'inline-flex',
        flexWrap: 'wrap',
        justifyContent: 'center',
        alignItems: 'center',
        gap: '6px 10px',
        backgroundColor: config.backgroundColor || 'rgba(12, 10, 9, 0.90)',
        borderBottom: `2.5px solid ${highlightGold}`,
        borderRadius: 4,
        padding: `${padY}px ${padX}px`,
        boxShadow: '0 6px 20px rgba(0, 0, 0, 0.65)',
        maxWidth: '94%',
        textAlign: 'center',
      }}
    >
      {words.length > 0 ? (
        words.map((w: WordTiming, i: number) => {
          const isActive = isWordActive(w.word, activeWord);
          return (
            <span
              key={`${w.word}-${i}`}
              style={{
                fontFamily: config.fontFamily || 'Georgia, Newsreader, serif',
                fontSize,
                fontWeight: isActive ? 700 : 500,
                color: isActive ? highlightGold : (config.textColor || '#FFFBEB'),
                letterSpacing: '0.01em',
                transition: 'color 0.08s ease-out',
              }}
            >
              {w.word}
            </span>
          );
        })
      ) : (
        <span
          style={{
            fontFamily: config.fontFamily || 'Georgia, Newsreader, serif',
            fontSize,
            fontWeight: 500,
            color: config.textColor || '#FFFBEB',
          }}
        >
          {caption.text}
        </span>
      )}
    </div>
  );
};

// ── 3. DIARY OF A CEO (UK #1 Luxury Studio Podcast — Steven Bartlett) ──
const DiaryOfCeoStyle: React.FC<StyleProps> = ({caption, config, fontSize, activeWord}) => {
  const words = caption.words ?? [];
  return (
    <div
      style={{
        display: 'inline-flex',
        flexWrap: 'wrap',
        justifyContent: 'center',
        alignItems: 'center',
        gap: '6px 12px',
        maxWidth: '92%',
        textAlign: 'center',
        padding: '6px 12px',
      }}
    >
      {words.length > 0 ? (
        words.map((w: WordTiming, i: number) => {
          const isActive = isWordActive(w.word, activeWord);
          return (
            <span
              key={`${w.word}-${i}`}
              style={{
                fontFamily: config.fontFamily || 'Inter, sans-serif',
                fontSize,
                fontWeight: 700,
                color: config.textColor || '#FFFFFF',
                opacity: isActive ? 1 : 0.88,
                transform: isActive ? 'scale(1.04)' : 'scale(1)',
                textShadow: '0 2px 10px rgba(0, 0, 0, 0.95), 0 4px 20px rgba(0, 0, 0, 0.85)',
                transition: 'all 0.08s ease-out',
              }}
            >
              {w.word}
            </span>
          );
        })
      ) : (
        <span
          style={{
            fontFamily: config.fontFamily || 'Inter, sans-serif',
            fontSize,
            fontWeight: 700,
            color: config.textColor || '#FFFFFF',
            textShadow: '0 2px 10px rgba(0, 0, 0, 0.95), 0 4px 20px rgba(0, 0, 0, 0.85)',
          }}
        >
          {caption.text}
        </span>
      )}
    </div>
  );
};

// ── 4. HUBERMAN LAB LECTURE (USA Stanford Science / High-Legibility Education) ──
const HubermanLectureStyle: React.FC<StyleProps> = ({caption, config, fontSize, activeWord}) => {
  const words = caption.words ?? [];
  const cyanHighlight = config.highlightColor || '#38BDF8';
  const padY = Math.max(8, Math.round(fontSize * 0.22));
  const padX = Math.max(16, Math.round(fontSize * 0.50));
  return (
    <div
      style={{
        display: 'inline-flex',
        flexWrap: 'wrap',
        justifyContent: 'center',
        alignItems: 'center',
        gap: '6px 11px',
        backgroundColor: config.backgroundColor || 'rgba(10, 10, 10, 0.92)',
        border: '1px solid rgba(255, 255, 255, 0.1)',
        borderRadius: 6,
        padding: `${padY}px ${padX}px`,
        boxShadow: '0 4px 18px rgba(0, 0, 0, 0.65)',
        maxWidth: '94%',
        textAlign: 'center',
      }}
    >
      {words.length > 0 ? (
        words.map((w: WordTiming, i: number) => {
          const isActive = isWordActive(w.word, activeWord);
          return (
            <span
              key={`${w.word}-${i}`}
              style={{
                fontFamily: config.fontFamily || 'Inter, sans-serif',
                fontSize,
                fontWeight: 650,
                color: isActive ? cyanHighlight : (config.textColor || '#F8FAFC'),
                textShadow: isActive ? `0 0 10px ${cyanHighlight}66` : 'none',
                transition: 'color 0.08s ease-out',
              }}
            >
              {w.word}
            </span>
          );
        })
      ) : (
        <span
          style={{
            fontFamily: config.fontFamily || 'Inter, sans-serif',
            fontSize,
            fontWeight: 650,
            color: config.textColor || '#F8FAFC',
          }}
        >
          {caption.text}
        </span>
      )}
    </div>
  );
};

// ── 5. MRBEAST 16:9 PUNCH (USA High-Energy Entertainment / Retention) ──
const MrBeast169Style: React.FC<StyleProps> = ({caption, config, fontSize, activeWord}) => {
  const words = caption.words ?? [];
  const yellowPop = config.highlightColor || '#FACC15';
  return (
    <div
      style={{
        display: 'inline-flex',
        flexWrap: 'wrap',
        justifyContent: 'center',
        alignItems: 'center',
        gap: '6px 12px',
        maxWidth: '96%',
        textAlign: 'center',
        lineHeight: 1.15,
      }}
    >
      {words.length > 0 ? (
        words.map((w: WordTiming, i: number) => {
          const isActive = isWordActive(w.word, activeWord);
          return (
            <span
              key={`${w.word}-${i}`}
              style={{
                fontFamily: config.fontFamily || 'Impact, Montserrat, sans-serif',
                fontSize: Math.round(fontSize * 1.08),
                fontWeight: 900,
                textTransform: 'uppercase',
                color: isActive ? yellowPop : (config.textColor || '#FFFFFF'),
                WebkitTextStroke: '2.2px #000000',
                textShadow: '0 4px 14px rgba(0, 0, 0, 0.95), 0 2px 0 #000000',
                transform: isActive ? 'scale(1.08)' : 'scale(1)',
                transition: 'all 0.06s ease-out',
                display: 'inline-block',
              }}
            >
              {w.word}
            </span>
          );
        })
      ) : (
        <span
          style={{
            fontFamily: config.fontFamily || 'Impact, Montserrat, sans-serif',
            fontSize: Math.round(fontSize * 1.08),
            fontWeight: 900,
            textTransform: 'uppercase',
            color: config.textColor || '#FFFFFF',
            WebkitTextStroke: '2.2px #000000',
            textShadow: '0 4px 14px rgba(0, 0, 0, 0.95), 0 2px 0 #000000',
          }}
        >
          {caption.text}
        </span>
      )}
    </div>
  );
};

// ── 6. MKBHD TECH STUDIO (USA Modern Tech Reviewer) ──
const MkbhdTechStyle: React.FC<StyleProps> = ({caption, config, fontSize, activeWord}) => {
  const words = caption.words ?? [];
  const accentRed = config.highlightColor || '#EF4444';
  const padY = Math.max(8, Math.round(fontSize * 0.22));
  const padX = Math.max(16, Math.round(fontSize * 0.48));
  return (
    <div
      style={{
        display: 'inline-flex',
        flexWrap: 'wrap',
        justifyContent: 'center',
        alignItems: 'center',
        gap: '6px 11px',
        backgroundColor: config.backgroundColor || 'rgba(24, 24, 27, 0.92)',
        border: '1px solid rgba(255, 255, 255, 0.1)',
        borderRadius: 10,
        padding: `${padY}px ${padX}px`,
        boxShadow: '0 8px 24px rgba(0, 0, 0, 0.55)',
        maxWidth: '94%',
        textAlign: 'center',
      }}
    >
      <span
        style={{
          width: 8,
          height: 8,
          borderRadius: 9999,
          backgroundColor: accentRed,
          boxShadow: `0 0 8px ${accentRed}`,
          display: 'inline-block',
          marginRight: 4,
        }}
      />
      {words.length > 0 ? (
        words.map((w: WordTiming, i: number) => {
          const isActive = isWordActive(w.word, activeWord);
          return (
            <span
              key={`${w.word}-${i}`}
              style={{
                fontFamily: config.fontFamily || 'Inter, sans-serif',
                fontSize,
                fontWeight: isActive ? 700 : 550,
                color: isActive ? '#FFFFFF' : '#D4D4D8',
                backgroundColor: isActive ? 'rgba(255, 255, 255, 0.15)' : 'transparent',
                borderRadius: 4,
                padding: isActive ? '2px 8px' : '2px 0',
                transition: 'all 0.08s ease-out',
              }}
            >
              {w.word}
            </span>
          );
        })
      ) : (
        <span
          style={{
            fontFamily: config.fontFamily || 'Inter, sans-serif',
            fontSize,
            fontWeight: 600,
            color: config.textColor || '#FFFFFF',
          }}
        >
          {caption.text}
        </span>
      )}
    </div>
  );
};

// ── 7. BBC / NETFLIX CLOSED CAPTIONS (UK/USA Broadcast Standard — FCC / Ofcom Compliant) ──
const BbcNetflixCcStyle: React.FC<StyleProps> = ({caption, config, fontSize}) => {
  const padY = Math.max(6, Math.round(fontSize * 0.18));
  const padX = Math.max(14, Math.round(fontSize * 0.40));
  return (
    <div
      style={{
        display: 'inline-block',
        backgroundColor: config.backgroundColor || 'rgba(0, 0, 0, 0.88)',
        padding: `${padY}px ${padX}px`,
        maxWidth: '92%',
        textAlign: 'center',
        boxShadow: '0 2px 8px rgba(0, 0, 0, 0.6)',
      }}
    >
      <span
        style={{
          fontFamily: config.fontFamily || 'Inter, sans-serif',
          fontSize,
          fontWeight: 600,
          color: config.textColor || '#FFFFFF',
          lineHeight: 1.35,
          letterSpacing: '0.02em',
        }}
      >
        {caption.text}
      </span>
    </div>
  );
};

// ── 8. KURZGESAGT EXPLAINER (Global Educational Storytelling) ──
const KurzgesagtStyle: React.FC<StyleProps> = ({caption, config, fontSize, activeWord}) => {
  const words = caption.words ?? [];
  const cyanAccent = config.highlightColor || '#67E8F9';
  const padY = Math.max(8, Math.round(fontSize * 0.24));
  const padX = Math.max(18, Math.round(fontSize * 0.52));
  return (
    <div
      style={{
        display: 'inline-flex',
        flexWrap: 'wrap',
        justifyContent: 'center',
        alignItems: 'center',
        gap: '6px 10px',
        backgroundColor: config.backgroundColor || 'rgba(30, 41, 59, 0.88)',
        border: '1.5px solid rgba(103, 232, 249, 0.25)',
        borderRadius: 16,
        padding: `${padY}px ${padX}px`,
        boxShadow: '0 8px 24px rgba(0, 0, 0, 0.45)',
        maxWidth: '94%',
        textAlign: 'center',
      }}
    >
      {words.length > 0 ? (
        words.map((w: WordTiming, i: number) => {
          const isActive = isWordActive(w.word, activeWord);
          return (
            <span
              key={`${w.word}-${i}`}
              style={{
                fontFamily: config.fontFamily || 'Poppins, sans-serif',
                fontSize,
                fontWeight: isActive ? 700 : 500,
                color: isActive ? cyanAccent : (config.textColor || '#F8FAFC'),
                transform: isActive ? 'scale(1.05)' : 'scale(1)',
                transition: 'all 0.08s ease-out',
              }}
            >
              {w.word}
            </span>
          );
        })
      ) : (
        <span
          style={{
            fontFamily: config.fontFamily || 'Poppins, sans-serif',
            fontSize,
            fontWeight: 600,
            color: config.textColor || '#F8FAFC',
          }}
        >
          {caption.text}
        </span>
      )}
    </div>
  );
};

// ── 9. LEX FRIDMAN MINIMALIST (USA Deep-Dive 2-Hour Longform Interview) ──
const LexFridmanStyle: React.FC<StyleProps> = ({caption, config, fontSize, activeWord}) => {
  const words = caption.words ?? [];
  return (
    <div
      style={{
        display: 'inline-flex',
        flexWrap: 'wrap',
        justifyContent: 'center',
        alignItems: 'center',
        gap: '5px 9px',
        maxWidth: '92%',
        textAlign: 'center',
        padding: '4px 8px',
      }}
    >
      {words.length > 0 ? (
        words.map((w: WordTiming, i: number) => {
          const isActive = isWordActive(w.word, activeWord);
          return (
            <span
              key={`${w.word}-${i}`}
              style={{
                fontFamily: config.fontFamily || 'Inter, sans-serif',
                fontSize,
                fontWeight: 600,
                color: isActive ? '#FFFFFF' : '#CBD5E1',
                textShadow: '0 2px 8px rgba(0, 0, 0, 0.95), 0 1px 2px #000000',
                opacity: isActive ? 1 : 0.85,
                transform: isActive ? 'scale(1.03)' : 'scale(1)',
                transition: 'all 0.08s ease-out',
              }}
            >
              {w.word}
            </span>
          );
        })
      ) : (
        <span
          style={{
            fontFamily: config.fontFamily || 'Inter, sans-serif',
            fontSize,
            fontWeight: 600,
            color: config.textColor || '#CBD5E1',
            textShadow: '0 2px 8px rgba(0, 0, 0, 0.95), 0 1px 2px #000000',
          }}
        >
          {caption.text}
        </span>
      )}
    </div>
  );
};

// ── 10. COMPETITOR SPECIAL: CREATOR 3 (Neon Green Double Glow) ──
const Creator3Style: React.FC<StyleProps> = ({caption, config, fontSize, activeWord}) => {
  const words = caption.words ?? [];
  return (
    <div style={{
      display: 'inline-flex', flexWrap: 'wrap', justifyContent: 'center', alignItems: 'center',
      gap: '8px 14px', maxWidth: '92%', textAlign: 'center',
      backgroundColor: captionBackground(config, 'rgba(0,0,0,0.85)'),
      borderRadius: 20, padding: '12px 24px',
      border: '1px solid rgba(74, 222, 128, 0.3)',
      boxShadow: '0 0 24px rgba(34, 197, 94, 0.25)',
    }}>
      {words.length > 0 ? (
        words.map((w: WordTiming, i: number) => {
          const isActive = isWordActive(w.word, activeWord);
          return (
            <span key={`${w.word}-${i}`} style={{
              fontFamily: config.fontFamily || 'Montserrat, sans-serif',
              fontSize, fontWeight: 900, textTransform: 'uppercase',
              color: isActive ? '#4ADE80' : '#FFFFFF',
              textShadow: isActive
                ? '0 0 10px #4ADE80, 0 0 20px #22C55E, 0 0 35px #16A34A'
                : '0 2px 6px rgba(0,0,0,0.8)',
              transform: isActive ? 'scale(1.12)' : 'scale(1)',
              transition: 'all 0.08s ease-out',
            }}>
              {w.word}
            </span>
          );
        })
      ) : (
        <span style={{
          fontFamily: config.fontFamily || 'Montserrat, sans-serif',
          fontSize, fontWeight: 900, textTransform: 'uppercase',
          color: '#4ADE80',
          textShadow: '0 0 16px #22C55E',
        }}>
          {caption.text}
        </span>
      )}
    </div>
  );
};

// ── 11. COMPETITOR SPECIAL: CRAZY (Fiery Molten Gradient) ──
const CrazyGradientStyle: React.FC<StyleProps> = ({caption, config, fontSize, activeWord}) => {
  const words = caption.words ?? [];
  return (
    <div style={{
      display: 'inline-flex', flexWrap: 'wrap', justifyContent: 'center', alignItems: 'center',
      gap: '6px 12px', maxWidth: '94%', textAlign: 'center',
    }}>
      {words.length > 0 ? (
        words.map((w: WordTiming, i: number) => {
          const isActive = isWordActive(w.word, activeWord);
          return (
            <span key={`${w.word}-${i}`} style={{
              fontFamily: config.fontFamily || 'Impact, sans-serif',
              fontSize: isActive ? fontSize * 1.15 : fontSize,
              fontWeight: 900, textTransform: 'uppercase',
              background: isActive
                ? 'linear-gradient(180deg, #FDE047 0%, #F97316 55%, #EF4444 100%)'
                : 'linear-gradient(180deg, #FFFFFF 0%, #D1D5DB 100%)',
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent',
              filter: isActive ? 'drop-shadow(0 4px 12px rgba(234, 88, 12, 0.85))' : 'drop-shadow(0 2px 4px rgba(0,0,0,0.9))',
              transform: isActive ? 'scale(1.12)' : 'scale(1)',
              transition: 'all 0.08s ease-out',
            }}>
              {w.word}
            </span>
          );
        })
      ) : (
        <span style={{
          fontFamily: config.fontFamily || 'Impact, sans-serif',
          fontSize, fontWeight: 900, textTransform: 'uppercase',
          background: 'linear-gradient(180deg, #FDE047 0%, #EA580C 100%)',
          WebkitBackgroundClip: 'text',
          WebkitTextFillColor: 'transparent',
          filter: 'drop-shadow(0 4px 12px rgba(234, 88, 12, 0.85))',
        }}>
          {caption.text}
        </span>
      )}
    </div>
  );
};

// ── 12. COMPETITOR SPECIAL: CRAZY 2 (Electric Cyan Outline) ──
const CrazyCyanStyle: React.FC<StyleProps> = ({caption, config, fontSize, activeWord}) => {
  const words = caption.words ?? [];
  return (
    <div style={{
      display: 'inline-flex', flexWrap: 'wrap', justifyContent: 'center', alignItems: 'center',
      gap: '6px 12px', maxWidth: '90%', textAlign: 'center',
      backgroundColor: 'rgba(0, 0, 0, 0.94)',
      borderRadius: 18, padding: '10px 22px',
      border: '2px solid #38BDF8',
      boxShadow: '0 0 20px rgba(56, 189, 248, 0.35)',
    }}>
      {words.length > 0 ? (
        words.map((w: WordTiming, i: number) => {
          const isActive = isWordActive(w.word, activeWord);
          return (
            <span key={`${w.word}-${i}`} style={{
              fontFamily: config.fontFamily || 'Montserrat, sans-serif',
              fontSize, fontWeight: 900, textTransform: 'uppercase',
              color: isActive ? '#38BDF8' : '#FFFFFF',
              textShadow: isActive
                ? '0 0 10px #38BDF8, 0 0 20px #0284C7'
                : '0 2px 4px rgba(0,0,0,0.8)',
              transform: isActive ? 'scale(1.1)' : 'scale(1)',
            }}>
              {w.word}
            </span>
          );
        })
      ) : (
        <span style={{
          fontFamily: config.fontFamily || 'Montserrat, sans-serif',
          fontSize, fontWeight: 900, textTransform: 'uppercase', color: '#38BDF8',
        }}>
          {caption.text}
        </span>
      )}
    </div>
  );
};

// ── 13. COMPETITOR SPECIAL: SPARK (Radio-Wave Electric Green) ──
const SparkGlowStyle: React.FC<StyleProps> = ({caption, config, fontSize, activeWord}) => {
  const words = caption.words ?? [];
  return (
    <div style={{
      display: 'inline-flex', flexWrap: 'wrap', justifyContent: 'center', alignItems: 'center',
      gap: '6px 10px', maxWidth: '92%', textAlign: 'center',
    }}>
      {words.length > 0 ? (
        words.map((w: WordTiming, i: number) => {
          const isActive = isWordActive(w.word, activeWord);
          return (
            <span key={`${w.word}-${i}`} style={{
              fontFamily: config.fontFamily || 'Inter, sans-serif',
              fontSize, fontWeight: 800,
              color: isActive ? '#22C55E' : '#F8FAFC',
              backgroundColor: isActive ? 'rgba(34, 197, 94, 0.16)' : 'transparent',
              borderRadius: 8, padding: isActive ? '2px 8px' : '2px 0',
              textShadow: isActive
                ? '0 0 12px #22C55E, 0 0 24px rgba(34, 197, 94, 0.7)'
                : '0 2px 6px rgba(0,0,0,0.9)',
              transform: isActive ? 'scale(1.08)' : 'scale(1)',
            }}>
              {w.word}
            </span>
          );
        })
      ) : (
        <span style={{
          fontFamily: config.fontFamily || 'Inter, sans-serif',
          fontSize, fontWeight: 800, color: '#22C55E', textShadow: '0 0 12px #22C55E',
        }}>
          {caption.text}
        </span>
      )}
    </div>
  );
};

// ── 14. COMPETITOR SPECIAL: GAMER (Cerulean Blue Gaming Heavy Bold) ──
const GamerBoldStyle: React.FC<StyleProps> = ({caption, config, fontSize, activeWord}) => {
  const words = caption.words ?? [];
  return (
    <div style={{
      display: 'inline-flex', flexWrap: 'wrap', justifyContent: 'center', alignItems: 'center',
      gap: '8px 14px', maxWidth: '94%', textAlign: 'center',
    }}>
      {words.length > 0 ? (
        words.map((w: WordTiming, i: number) => {
          const isActive = isWordActive(w.word, activeWord);
          return (
            <span key={`${w.word}-${i}`} style={{
              fontFamily: config.fontFamily || 'Impact, sans-serif',
              fontSize: isActive ? fontSize * 1.15 : fontSize,
              fontWeight: 900, textTransform: 'uppercase',
              color: isActive ? '#0284C7' : '#FFFFFF',
              WebkitTextStroke: '2px #000000',
              textShadow: '0 4px 0 #000000, 0 8px 16px rgba(0,0,0,0.8)',
              transform: isActive ? 'scale(1.12)' : 'scale(1)',
            }}>
              {w.word}
            </span>
          );
        })
      ) : (
        <span style={{
          fontFamily: config.fontFamily || 'Impact, sans-serif',
          fontSize, fontWeight: 900, textTransform: 'uppercase', color: '#0284C7',
          WebkitTextStroke: '2px #000000', textShadow: '0 4px 0 #000000',
        }}>
          {caption.text}
        </span>
      )}
    </div>
  );
};

// ── 15. COMPETITOR SPECIAL: CURSIVE (Sans Bold + Hot Pink Script) ──
const CursiveContrastStyle: React.FC<StyleProps> = ({caption, config, fontSize, activeWord}) => {
  const words = caption.words ?? [];
  return (
    <div style={{
      display: 'inline-flex', flexWrap: 'wrap', justifyContent: 'center', alignItems: 'center',
      gap: '6px 12px', maxWidth: '92%', textAlign: 'center',
    }}>
      {words.length > 0 ? (
        words.map((w: WordTiming, i: number) => {
          const isActive = isWordActive(w.word, activeWord);
          const isScript = isActive || i % 2 === 1;
          return (
            <span key={`${w.word}-${i}`} style={{
              fontFamily: isScript ? 'Caveat, "Brush Script MT", cursive' : (config.fontFamily || 'Inter, sans-serif'),
              fontSize: isScript ? fontSize * 1.25 : fontSize,
              fontWeight: isScript ? 700 : 900,
              fontStyle: isScript ? 'italic' : 'normal',
              color: isScript ? '#EC4899' : '#FFFFFF',
              textShadow: isScript
                ? '0 0 14px rgba(236, 72, 153, 0.7), 0 2px 4px #000000'
                : '0 2px 8px rgba(0,0,0,0.9)',
              transform: isScript ? 'rotate(-3deg) scale(1.08)' : 'scale(1)',
            }}>
              {w.word}
            </span>
          );
        })
      ) : (
        <span style={{
          fontFamily: 'Caveat, cursive',
          fontSize: fontSize * 1.25, fontWeight: 700, fontStyle: 'italic',
          color: '#EC4899', textShadow: '0 0 14px rgba(236, 72, 153, 0.7)',
        }}>
          {caption.text}
        </span>
      )}
    </div>
  );
};

// ── 16. COMPETITOR SPECIAL: DISCIPLINE (White Bold + Crimson Script Accent) ──
const DisciplineRedStyle: React.FC<StyleProps> = ({caption, config, fontSize, activeWord}) => {
  const words = caption.words ?? [];
  return (
    <div style={{
      display: 'inline-flex', flexWrap: 'wrap', justifyContent: 'center', alignItems: 'center',
      gap: '6px 12px', maxWidth: '92%', textAlign: 'center',
    }}>
      {words.length > 0 ? (
        words.map((w: WordTiming, i: number) => {
          const isActive = isWordActive(w.word, activeWord);
          return (
            <span key={`${w.word}-${i}`} style={{
              fontFamily: isActive ? 'Caveat, Georgia, cursive' : (config.fontFamily || 'Montserrat, sans-serif'),
              fontSize: isActive ? fontSize * 1.2 : fontSize,
              fontWeight: 900,
              fontStyle: isActive ? 'italic' : 'normal',
              color: isActive ? '#EF4444' : '#FFFFFF',
              textShadow: isActive
                ? '0 0 16px rgba(239, 68, 68, 0.8), 0 2px 4px #000000'
                : '0 2px 8px rgba(0,0,0,0.95)',
              transform: isActive ? 'rotate(-2deg) scale(1.1)' : 'scale(1)',
            }}>
              {w.word}
            </span>
          );
        })
      ) : (
        <span style={{
          fontFamily: 'Montserrat, sans-serif', fontSize, fontWeight: 900, color: '#FFFFFF',
        }}>
          {caption.text}
        </span>
      )}
    </div>
  );
};

// ── 17. COMPETITOR SPECIAL: KINETIC (Multi-color Staggered TikTok Words) ──
const KineticMulticolorStyle: React.FC<StyleProps> = ({caption, config, fontSize, activeWord}) => {
  const words = caption.words ?? [];
  const colorCycle = ['#FFFFFF', '#FACC15', '#38BDF8', '#F43F5E', '#A855F7'];
  return (
    <div style={{
      display: 'inline-flex', flexWrap: 'wrap', justifyContent: 'center', alignItems: 'center',
      gap: '6px 10px', maxWidth: '94%', textAlign: 'center',
    }}>
      {words.length > 0 ? (
        words.map((w: WordTiming, i: number) => {
          const isActive = isWordActive(w.word, activeWord);
          const assignedColor = colorCycle[i % colorCycle.length];
          return (
            <span key={`${w.word}-${i}`} style={{
              fontFamily: config.fontFamily || 'Impact, sans-serif',
              fontSize, fontWeight: 900, textTransform: 'uppercase',
              color: isActive ? assignedColor : '#FFFFFF',
              WebkitTextStroke: '1.5px #000000',
              textShadow: isActive ? `0 0 12px ${assignedColor}` : '0 2px 4px #000000',
              transform: isActive ? 'scale(1.14)' : 'scale(1)',
            }}>
              {w.word}
            </span>
          );
        })
      ) : (
        <span style={{
          fontFamily: config.fontFamily || 'Impact, sans-serif',
          fontSize, fontWeight: 900, textTransform: 'uppercase', color: '#FACC15',
        }}>
          {caption.text}
        </span>
      )}
    </div>
  );
};

// ── 18. COMPETITOR SPECIAL: IMPACT (Bold Red Glow Box) ──
const ImpactGlowStyle: React.FC<StyleProps> = ({caption, config, fontSize, activeWord}) => {
  const words = caption.words ?? [];
  return (
    <div style={{
      display: 'inline-flex', flexWrap: 'wrap', justifyContent: 'center', alignItems: 'center',
      gap: '8px 14px', maxWidth: '92%', textAlign: 'center',
      backgroundColor: 'rgba(0, 0, 0, 0.92)',
      borderRadius: 18, padding: '12px 26px',
      border: '2px solid rgba(239, 68, 68, 0.65)',
      boxShadow: '0 0 28px rgba(239, 68, 68, 0.35)',
    }}>
      {words.length > 0 ? (
        words.map((w: WordTiming, i: number) => {
          const isActive = isWordActive(w.word, activeWord);
          return (
            <span key={`${w.word}-${i}`} style={{
              fontFamily: config.fontFamily || 'Impact, sans-serif',
              fontSize, fontWeight: 900, textTransform: 'uppercase',
              color: isActive ? '#EF4444' : '#FFFFFF',
              textShadow: isActive ? '0 0 16px #EF4444' : '0 2px 4px #000000',
              transform: isActive ? 'scale(1.12)' : 'scale(1)',
            }}>
              {w.word}
            </span>
          );
        })
      ) : (
        <span style={{
          fontFamily: config.fontFamily || 'Impact, sans-serif',
          fontSize, fontWeight: 900, textTransform: 'uppercase', color: '#EF4444',
          textShadow: '0 0 16px #EF4444',
        }}>
          {caption.text}
        </span>
      )}
    </div>
  );
};

// ── 19. COMPETITOR SPECIAL: RED WIPE (Active Keyword Rounded Red Badge) ──
const RedWipeStyle: React.FC<StyleProps> = ({caption, config, fontSize, activeWord}) => {
  const words = caption.words ?? [];
  return (
    <div style={{
      display: 'inline-flex', flexWrap: 'wrap', justifyContent: 'center', alignItems: 'center',
      gap: '6px 10px', maxWidth: '92%', textAlign: 'center',
      backgroundColor: 'rgba(15, 23, 42, 0.85)',
      borderRadius: 16, padding: '10px 20px',
    }}>
      {words.length > 0 ? (
        words.map((w: WordTiming, i: number) => {
          const isActive = isWordActive(w.word, activeWord);
          return (
            <span key={`${w.word}-${i}`} style={{
              fontFamily: config.fontFamily || 'Inter, sans-serif',
              fontSize, fontWeight: 800,
              color: '#FFFFFF',
              backgroundColor: isActive ? '#DC2626' : 'transparent',
              borderRadius: isActive ? 8 : 0,
              padding: isActive ? '3px 10px' : '3px 0',
              boxShadow: isActive ? '0 4px 12px rgba(220, 38, 38, 0.5)' : 'none',
              transform: isActive ? 'scale(1.05)' : 'scale(1)',
            }}>
              {w.word}
            </span>
          );
        })
      ) : (
        <span style={{
          fontFamily: config.fontFamily || 'Inter, sans-serif',
          fontSize, fontWeight: 800, color: '#FFFFFF', backgroundColor: '#DC2626',
          borderRadius: 8, padding: '3px 10px',
        }}>
          {caption.text}
        </span>
      )}
    </div>
  );
};

// ── 20. COMPETITOR SPECIAL: PUNCH (Bright Yellow Bold Hero Word) ──
const PunchYellowStyle: React.FC<StyleProps> = ({caption, config, fontSize, activeWord}) => {
  const words = caption.words ?? [];
  return (
    <div style={{
      display: 'inline-flex', flexWrap: 'wrap', justifyContent: 'center', alignItems: 'center',
      gap: '6px 12px', maxWidth: '92%', textAlign: 'center',
    }}>
      {words.length > 0 ? (
        words.map((w: WordTiming, i: number) => {
          const isActive = isWordActive(w.word, activeWord);
          return (
            <span key={`${w.word}-${i}`} style={{
              fontFamily: config.fontFamily || 'Impact, sans-serif',
              fontSize: isActive ? fontSize * 1.15 : fontSize,
              fontWeight: 900, textTransform: 'uppercase',
              color: isActive ? '#FACC15' : '#FFFFFF',
              textShadow: '0 3px 0 #000000, 0 6px 12px rgba(0,0,0,0.85)',
              transform: isActive ? 'scale(1.12)' : 'scale(1)',
            }}>
              {w.word}
            </span>
          );
        })
      ) : (
        <span style={{
          fontFamily: config.fontFamily || 'Impact, sans-serif',
          fontSize, fontWeight: 900, textTransform: 'uppercase', color: '#FACC15',
        }}>
          {caption.text}
        </span>
      )}
    </div>
  );
};

// ── 21. COMPETITOR SPECIAL: COOK (Sunset Chromatic Gradient) ──
const CookChromaticStyle: React.FC<StyleProps> = ({caption, config, fontSize, activeWord}) => {
  const words = caption.words ?? [];
  return (
    <div style={{
      display: 'inline-flex', flexWrap: 'wrap', justifyContent: 'center', alignItems: 'center',
      gap: '6px 12px', maxWidth: '92%', textAlign: 'center',
    }}>
      {words.length > 0 ? (
        words.map((w: WordTiming, i: number) => {
          const isActive = isWordActive(w.word, activeWord);
          return (
            <span key={`${w.word}-${i}`} style={{
              fontFamily: config.fontFamily || 'Montserrat, sans-serif',
              fontSize: isActive ? fontSize * 1.12 : fontSize,
              fontWeight: 900, textTransform: 'uppercase',
              background: 'linear-gradient(90deg, #FB923C 0%, #F43F5E 40%, #C084FC 75%, #60A5FA 100%)',
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent',
              filter: isActive ? 'drop-shadow(0 0 14px rgba(244, 63, 94, 0.6))' : 'drop-shadow(0 2px 4px rgba(0,0,0,0.9))',
              transform: isActive ? 'scale(1.1)' : 'scale(1)',
            }}>
              {w.word}
            </span>
          );
        })
      ) : (
        <span style={{
          fontFamily: config.fontFamily || 'Montserrat, sans-serif',
          fontSize, fontWeight: 900, textTransform: 'uppercase',
          background: 'linear-gradient(90deg, #FB923C, #F43F5E, #C084FC, #60A5FA)',
          WebkitBackgroundClip: 'text',
          WebkitTextFillColor: 'transparent',
        }}>
          {caption.text}
        </span>
      )}
    </div>
  );
};

// ── 22. COMPETITOR SPECIAL: MASTER (Clean Lowercase Glowing Cyan Pill) ──
const MasterPillStyle: React.FC<StyleProps> = ({caption, config, fontSize, activeWord}) => {
  const words = caption.words ?? [];
  return (
    <div style={{
      display: 'inline-flex', flexWrap: 'wrap', justifyContent: 'center', alignItems: 'center',
      gap: '5px 9px', maxWidth: '90%', textAlign: 'center',
      backgroundColor: 'rgba(15, 23, 42, 0.9)',
      borderRadius: 20, padding: '10px 22px',
      border: '1px solid rgba(56, 189, 248, 0.25)',
      boxShadow: '0 8px 24px rgba(0,0,0,0.6)',
    }}>
      {words.length > 0 ? (
        words.map((w: WordTiming, i: number) => {
          const isActive = isWordActive(w.word, activeWord);
          return (
            <span key={`${w.word}-${i}`} style={{
              fontFamily: config.fontFamily || 'Inter, sans-serif',
              fontSize, fontWeight: 700,
              color: isActive ? '#38BDF8' : '#F1F5F9',
              textShadow: isActive ? '0 0 10px #38BDF8' : 'none',
              transform: isActive ? 'scale(1.08)' : 'scale(1)',
            }}>
              {w.word}
            </span>
          );
        })
      ) : (
        <span style={{
          fontFamily: config.fontFamily || 'Inter, sans-serif',
          fontSize, fontWeight: 700, color: '#38BDF8',
        }}>
          {caption.text}
        </span>
      )}
    </div>
  );
};

// ── 23. COMPETITOR SPECIAL: SOLO (1-Word-At-A-Time Center Punch) ──
const SoloPopStyle: React.FC<StyleProps> = ({caption, config, fontSize, activeWord}) => {
  const wordToShow = activeWord || caption.words?.[0]?.word || caption.text;
  return (
    <div style={{
      display: 'flex', justifyContent: 'center', alignItems: 'center',
      textAlign: 'center',
    }}>
      <span style={{
        fontFamily: config.fontFamily || 'Impact, sans-serif',
        fontSize: fontSize * 1.45,
        fontWeight: 900,
        textTransform: 'uppercase',
        color: '#FACC15',
        WebkitTextStroke: '2.5px #000000',
        textShadow: '0 6px 0 #000000, 0 10px 20px rgba(0,0,0,0.8)',
        transform: 'scale(1.15)',
      }}>
        {wordToShow}
      </span>
    </div>
  );
};

// ── 24. COMPETITOR SPECIAL: ESTATE (3D Metallic Chrome Bevel) ──
const EstateMetallicStyle: React.FC<StyleProps> = ({caption, config, fontSize, activeWord}) => {
  const words = caption.words ?? [];
  return (
    <div style={{
      display: 'inline-flex', flexWrap: 'wrap', justifyContent: 'center', alignItems: 'center',
      gap: '6px 14px', maxWidth: '92%', textAlign: 'center',
      backgroundColor: 'rgba(10, 10, 12, 0.92)',
      borderRadius: 18, padding: '12px 24px',
      border: '1px solid rgba(255, 255, 255, 0.2)',
    }}>
      {words.length > 0 ? (
        words.map((w: WordTiming, i: number) => {
          const isActive = isWordActive(w.word, activeWord);
          return (
            <span key={`${w.word}-${i}`} style={{
              fontFamily: config.fontFamily || 'Montserrat, sans-serif',
              fontSize, fontWeight: 900, textTransform: 'uppercase',
              background: isActive
                ? 'linear-gradient(180deg, #FFFFFF 0%, #CBD5E1 45%, #94A3B8 50%, #E2E8F0 100%)'
                : 'linear-gradient(180deg, #E2E8F0 0%, #94A3B8 100%)',
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent',
              filter: 'drop-shadow(0 3px 6px rgba(0,0,0,0.9))',
              transform: isActive ? 'scale(1.08)' : 'scale(1)',
            }}>
              {w.word}
            </span>
          );
        })
      ) : (
        <span style={{
          fontFamily: config.fontFamily || 'Montserrat, sans-serif',
          fontSize, fontWeight: 900, textTransform: 'uppercase',
          background: 'linear-gradient(180deg, #FFFFFF, #94A3B8)',
          WebkitBackgroundClip: 'text',
          WebkitTextFillColor: 'transparent',
        }}>
          {caption.text}
        </span>
      )}
    </div>
  );
};

// ── 25. COMPETITOR SPECIAL: STORY (High-End Editorial Serif with Red Accent) ──
const StorySerifStyle: React.FC<StyleProps> = ({caption, config, fontSize, activeWord}) => {
  const words = caption.words ?? [];
  return (
    <div style={{
      display: 'inline-flex', flexWrap: 'wrap', justifyContent: 'center', alignItems: 'center',
      gap: '6px 10px', maxWidth: '92%', textAlign: 'center',
    }}>
      {words.length > 0 ? (
        words.map((w: WordTiming, i: number) => {
          const isActive = isWordActive(w.word, activeWord);
          return (
            <span key={`${w.word}-${i}`} style={{
              fontFamily: config.fontFamily || 'Georgia, "Playfair Display", serif',
              fontSize, fontWeight: isActive ? 800 : 600,
              fontStyle: isActive ? 'italic' : 'normal',
              color: isActive ? '#EF4444' : '#F8FAFC',
              textShadow: '0 2px 8px rgba(0, 0, 0, 0.95)',
              transform: isActive ? 'scale(1.08)' : 'scale(1)',
            }}>
              {w.word}
            </span>
          );
        })
      ) : (
        <span style={{
          fontFamily: config.fontFamily || 'Georgia, serif',
          fontSize, fontWeight: 600, color: '#F8FAFC', textShadow: '0 2px 8px rgba(0,0,0,0.95)',
        }}>
          {caption.text}
        </span>
      )}
    </div>
  );
};


