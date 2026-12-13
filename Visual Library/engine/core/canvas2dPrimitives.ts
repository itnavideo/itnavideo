/**
 * Lightweight, deterministic HTML5 Canvas (2D) rendering primitives for Visual Library.
 * Produces identical frames for a given (timeSeconds, seed) in browser previews and headless capture.
 */

export interface CanvasBackgroundOptions {
  primaryColor: string;
  secondaryColor?: string;
  accentColor?: string;
  isDark?: boolean;
  showGrid?: boolean;
}

export function drawCanvasBackgroundTexture(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  options: CanvasBackgroundOptions
): void {
  const { primaryColor, secondaryColor, accentColor, isDark = false, showGrid = false } = options;

  if (secondaryColor) {
    const grad = ctx.createLinearGradient(0, 0, width, height);
    grad.addColorStop(0, primaryColor);
    grad.addColorStop(1, secondaryColor);
    ctx.fillStyle = grad;
  } else {
    ctx.fillStyle = primaryColor;
  }
  ctx.fillRect(0, 0, width, height);

  if (accentColor) {
    const glow = ctx.createRadialGradient(
      width * 0.5,
      height * 0.35,
      10,
      width * 0.5,
      height * 0.35,
      Math.max(width, height) * 0.55
    );
    glow.addColorStop(0, accentColor);
    glow.addColorStop(1, 'transparent');
    ctx.save();
    ctx.globalAlpha = isDark ? 0.16 : 0.08;
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, width, height);
    ctx.restore();
  }

  if (showGrid) {
    ctx.save();
    ctx.strokeStyle = isDark ? 'rgba(255,255,255,0.05)' : 'rgba(15,23,42,0.05)';
    ctx.lineWidth = 1;
    const step = 64;
    for (let x = 0; x <= width; x += step) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, height);
      ctx.stroke();
    }
    for (let y = 0; y <= height; y += step) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(width, y);
      ctx.stroke();
    }
    ctx.restore();
  }
}

export interface CanvasWaveformOptions {
  barCount?: number;
  color: string;
  maxBarHeight?: number;
  yCenter?: number;
  amplitude?: number;
}

/**
 * Draws a deterministic animated audio waveform bar strip at `timeSeconds`.
 */
export function drawCanvasWaveform(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  timeSeconds: number,
  options: CanvasWaveformOptions
): void {
  const barCount = Math.max(8, options.barCount ?? 48);
  const maxBarHeight = options.maxBarHeight ?? Math.round(height * 0.18);
  const yCenter = options.yCenter ?? Math.round(height * 0.5);
  const amplitude = options.amplitude ?? 1;

  const totalGap = width * 0.25;
  const barWidth = Math.max(3, (width - totalGap) / barCount);
  const gap = (width - barWidth * barCount) / (barCount + 1);

  ctx.save();
  ctx.fillStyle = options.color;
  for (let i = 0; i < barCount; i++) {
    const waveA = Math.sin(timeSeconds * 4.2 + i * 0.45);
    const waveB = Math.cos(timeSeconds * 2.7 - i * 0.28);
    const norm = Math.max(0.12, ((waveA + waveB) * 0.25 + 0.5) * amplitude);
    const barH = Math.max(4, Math.round(maxBarHeight * norm));
    const x = Math.round(gap + i * (barWidth + gap));
    const y = Math.round(yCenter - barH / 2);
    ctx.beginPath();
    ctx.roundRect(x, y, Math.round(barWidth), barH, Math.round(barWidth / 2));
    ctx.fill();
  }
  ctx.restore();
}

export interface CanvasParticleOptions {
  count?: number;
  color: string;
  seed?: number;
  maxRadius?: number;
  opacity?: number;
}

/**
 * Draws deterministic ambient particles driven purely by (timeSeconds, seed).
 */
export function drawCanvasParticles(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  timeSeconds: number,
  options: CanvasParticleOptions
): void {
  const count = Math.max(4, options.count ?? 24);
  const seed = options.seed ?? 17;
  const maxRadius = options.maxRadius ?? 5;
  const baseOpacity = options.opacity ?? 0.35;

  ctx.save();
  ctx.fillStyle = options.color;
  for (let i = 0; i < count; i++) {
    const hashA = Math.sin((i + 1) * 12.9898 + seed * 78.233) * 43758.5453;
    const hashB = Math.sin((i + 1) * 93.9898 + seed * 19.133) * 24634.6345;
    const fracA = hashA - Math.floor(hashA);
    const fracB = hashB - Math.floor(hashB);

    const x = ((fracA * width + timeSeconds * (12 + (i % 5) * 4)) % width + width) % width;
    const y = ((fracB * height - timeSeconds * (16 + (i % 4) * 5)) % height + height) % height;
    const radius = 1.5 + fracA * maxRadius;

    ctx.globalAlpha = baseOpacity * (0.5 + 0.5 * Math.sin(timeSeconds * 2 + i));
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

