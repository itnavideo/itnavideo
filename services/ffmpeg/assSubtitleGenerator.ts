/**
 * Direct FFmpeg ASS (Advanced SubStation Alpha) Subtitle Generator
 *
 * Converts word-level transcript/caption timings into native `.ass` karaoke
 * and kinetic subtitle files burned directly by FFmpeg (`-vf ass=...`)
 * at 100+ FPS with zero browser/Remotion overhead.
 */

export interface AssWordTiming {
  word: string;
  start: number;
  end: number;
}

export interface AssCaptionChunk {
  text: string;
  start: number;
  end: number;
  words?: AssWordTiming[];
}

export interface AssStyleOptions {
  aspectRatio?: '16:9' | '9:16';
  fontName?: string;
  primaryColorHex?: string; // e.g. #FFFFFF
  highlightColorHex?: string; // e.g. #FFE600 or #EA580C
  outlineColorHex?: string; // e.g. #0F172A
  fontSize?: number;
}

function formatAssTime(sec: number): string {
  const safe = Math.max(0, sec);
  const h = Math.floor(safe / 3600);
  const m = Math.floor((safe % 3600) / 60);
  const s = Math.floor(safe % 60);
  const cs = Math.min(99, Math.floor((safe - Math.floor(safe)) * 100));
  return `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}.${String(cs).padStart(2, '0')}`;
}

/** Converts `#RRGGBB` to ASS `&H00BBGGRR` format */
function hexToAssColor(hex: string, alphaHex = '00'): string {
  const clean = (hex || '#FFFFFF').replace('#', '').padEnd(6, 'F').slice(0, 6);
  const r = clean.slice(0, 2);
  const g = clean.slice(2, 4);
  const b = clean.slice(4, 6);
  return `&H${alphaHex}${b}${g}${r}`.toUpperCase();
}

function escapeAssText(text: string): string {
  return (text || '').replace(/\\/g, '\\\\').replace(/\{/g, '\\{').replace(/\}/g, '\\}').replace(/\r?\n/g, '\\N');
}

export function buildAssSubtitleScript(
  chunks: AssCaptionChunk[],
  options: AssStyleOptions = {}
): string {
  const isVertical = options.aspectRatio === '9:16';
  const playResX = isVertical ? 1080 : 1920;
  const playResY = isVertical ? 1920 : 1080;
  const fontName = options.fontName || 'Montserrat';
  const fontSize = options.fontSize || (isVertical ? 64 : 52);
  const marginV = isVertical ? 280 : 88;

  const primaryAss = hexToAssColor(options.primaryColorHex || '#FFFFFF');
  const secondaryAss = hexToAssColor(options.highlightColorHex || '#FFE600');
  const outlineAss = hexToAssColor(options.outlineColorHex || '#090D16');
  const backAss = hexToAssColor('#000000', '80');

  const header = `[Script Info]
ScriptType: v4.00+
PlayResX: ${playResX}
PlayResY: ${playResY}
WrapStyle: 1
ScaledBorderAndShadow: yes

[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: Default,${fontName},${fontSize},${secondaryAss},${primaryAss},${outlineAss},${backAss},-1,0,0,0,100,100,0,0,1,4,2,2,80,80,${marginV},1

[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text`;

  const lines: string[] = [header];

  for (const chunk of chunks || []) {
    const startSec = Math.max(0, Number(chunk.start || 0));
    const endSec = Math.max(startSec + 0.25, Number(chunk.end || startSec + 1));
    let dialogueText = escapeAssText(chunk.text);

    if (Array.isArray(chunk.words) && chunk.words.length > 0) {
      dialogueText = chunk.words
        .map((w) => {
          const durCs = Math.max(5, Math.round((Number(w.end) - Number(w.start)) * 100));
          return `{\\kf${durCs}}${escapeAssText(w.word)}`;
        })
        .join(' ');
    }

    lines.push(
      `Dialogue: 0,${formatAssTime(startSec)},${formatAssTime(endSec)},Default,,0,0,0,,${dialogueText}`
    );
  }

  return lines.join('\n');
}

