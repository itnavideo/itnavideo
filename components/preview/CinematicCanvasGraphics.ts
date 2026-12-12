/**
 * Pure HTML5 <canvas> Cinematic Motion Graphics Renderer (Zero Remotion / Zero CSS-UI Feel)
 *
 * Renders high-FPS motion graphics directly onto 2D Canvas:
 *   1. Smooth Number Counters (easeOutExpo)
 *   2. Animated Maps & Route Lines (curved arc + pulsing pins + labels)
 *   3. Clean Broadcast Lower-Thirds
 *   4. Dynamic Line / Area Charts
 */

export function easeOutExpo(t: number): number {
  const clamped = Math.max(0, Math.min(1, t));
  return clamped === 1 ? 1 : 1 - Math.pow(2, -10 * clamped);
}

export function easeInOutQuart(t: number): number {
  const x = Math.max(0, Math.min(1, t));
  return x < 0.5 ? 8 * x * x * x * x : 1 - Math.pow(-2 * x + 2, 4) / 2;
}

export interface CanvasPalette {
  bgHex: string;
  surfaceHex: string;
  textHex: string;
  accentHex: string;
}

export function drawCanvasNumberCounter(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  progress: number,
  palette: CanvasPalette,
  opts: { targetNumber: number; prefix?: string; suffix?: string; label: string }
) {
  const p = easeOutExpo(Math.min(1, progress / 0.72));
  const current = Math.round(opts.targetNumber * p).toLocaleString('en-US');
  const display = `${opts.prefix || ''}${current}${opts.suffix || ''}`;

  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  // Soft accent radial glow behind hero stat
  const grad = ctx.createRadialGradient(w / 2, h * 0.44, 10, w / 2, h * 0.44, w * 0.28);
  grad.addColorStop(0, `${palette.accentHex}33`);
  grad.addColorStop(1, 'transparent');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  ctx.fillStyle = palette.accentHex;
  ctx.font = `900 ${Math.round(h * 0.22)}px Inter, sans-serif`;
  ctx.fillText(display, w / 2, h * 0.44);

  ctx.fillStyle = palette.textHex;
  ctx.globalAlpha = easeOutExpo(Math.min(1, progress / 0.4));
  ctx.font = `700 ${Math.round(h * 0.055)}px Inter, sans-serif`;
  ctx.fillText(opts.label.slice(0, 48), w / 2, h * 0.64);
  ctx.restore();
}

export function drawCanvasAnimatedMapRoute(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  progress: number,
  palette: CanvasPalette,
  opts: { originLabel: string; destinationLabel: string }
) {
  const p = easeInOutQuart(Math.min(1, progress / 0.78));
  ctx.save();

  // Subtle graticule grid
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.14)';
  ctx.lineWidth = 1;
  const step = 48;
  for (let x = 0; x < w; x += step) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, h);
    ctx.stroke();
  }
  for (let y = 0; y < h; y += step) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(w, y);
    ctx.stroke();
  }

  const x0 = w * 0.22;
  const y0 = h * 0.62;
  const x1 = w * 0.78;
  const y1 = h * 0.34;
  const cx = (x0 + x1) / 2;
  const cy = Math.min(y0, y1) - h * 0.22;

  // Draw progressive quadratic Bezier route
  const steps = 48;
  const maxStep = Math.max(1, Math.floor(steps * p));
  ctx.beginPath();
  for (let i = 0; i <= maxStep; i++) {
    const t = i / steps;
    const mt = 1 - t;
    const px = mt * mt * x0 + 2 * mt * t * cx + t * t * x1;
    const py = mt * mt * y0 + 2 * mt * t * cy + t * t * y1;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.strokeStyle = palette.accentHex;
  ctx.lineWidth = 6;
  ctx.lineCap = 'round';
  ctx.stroke();

  // Origin & Destination Pins + Labels
  const drawPin = (px: number, py: number, label: string, alpha: number) => {
    ctx.globalAlpha = alpha;
    ctx.beginPath();
    ctx.arc(px, py, 10, 0, Math.PI * 2);
    ctx.fillStyle = palette.accentHex;
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = '#FFFFFF';
    ctx.stroke();

    ctx.fillStyle = palette.textHex;
    ctx.font = '700 18px Inter, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(label, px, py + 32);
  };

  drawPin(x0, y0, opts.originLabel, 1);
  if (p > 0.85) {
    drawPin(x1, y1, opts.destinationLabel, (p - 0.85) / 0.15);
  }
  ctx.restore();
}

export function drawCanvasCleanLowerThird(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  progress: number,
  palette: CanvasPalette,
  opts: { title: string; subtitle?: string }
) {
  const enter = easeOutExpo(Math.min(1, progress / 0.25));
  const leftX = w * 0.06;
  const baseY = h * 0.84;

  ctx.save();
  // Borderless documentary bottom scrim (no boxed "website card")
  const scrim = ctx.createLinearGradient(0, h * 0.62, 0, h);
  scrim.addColorStop(0, 'rgba(0, 0, 0, 0)');
  scrim.addColorStop(1, 'rgba(0, 0, 0, 0.72)');
  ctx.fillStyle = scrim;
  ctx.fillRect(0, h * 0.62, w, h * 0.38);

  // Thin 3px vertical semantic accent marker
  const barH = h * 0.095 * enter;
  ctx.fillStyle = palette.accentHex;
  ctx.fillRect(leftX, baseY - barH, 3, barH);

  ctx.globalAlpha = enter;
  ctx.textAlign = 'left';
  ctx.fillStyle = '#FFFFFF';
  ctx.font = `800 ${Math.round(h * 0.044)}px Inter, sans-serif`;
  ctx.fillText(opts.title.slice(0, 42), leftX + 18, baseY - h * 0.048);
  if (opts.subtitle) {
    ctx.globalAlpha = 0.82 * enter;
    ctx.fillStyle = '#E2E8F0';
    ctx.font = `500 ${Math.round(h * 0.028)}px Inter, sans-serif`;
    ctx.fillText(opts.subtitle.slice(0, 62), leftX + 18, baseY - h * 0.01);
  }
  ctx.restore();
}

export function drawCanvasSplitComparison(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  progress: number,
  palette: CanvasPalette,
  opts: { leftLabel: string; rightLabel: string; leftColor?: string; rightColor?: string }
) {
  const p = easeOutExpo(Math.min(1, progress / 0.35));
  const midX = w / 2;
  ctx.save();

  // Left half (neutral / risk)
  ctx.fillStyle = opts.leftColor || '#DC262622';
  ctx.fillRect(0, 0, midX * p, h);

  // Right half (growth / recommended)
  ctx.fillStyle = opts.rightColor || '#10B98122';
  ctx.fillRect(w - midX * p, 0, midX * p, h);

  // Clean center divider line (3px fixed design token)
  ctx.fillStyle = palette.accentHex;
  ctx.fillRect(midX - 1.5, h * 0.14, 3, h * 0.72 * p);

  ctx.globalAlpha = p;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = `800 ${Math.round(h * 0.052)}px Inter, sans-serif`;
  ctx.fillStyle = palette.textHex;
  ctx.fillText(opts.leftLabel.slice(0, 26), midX * 0.5, h * 0.48);
  ctx.fillText(opts.rightLabel.slice(0, 26), midX * 1.5, h * 0.48);
  ctx.restore();
}

export function drawCanvasDynamicChart(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  progress: number,
  palette: CanvasPalette,
  opts: { values: number[]; label: string }
) {
  const p = easeOutExpo(Math.min(1, progress / 0.7));
  const vals = opts.values.length >= 2 ? opts.values : [18, 35, 30, 56, 74, 92];
  const min = Math.min(...vals);
  const max = Math.max(...vals);
  const range = Math.max(1, max - min);

  const padX = w * 0.14;
  const padTop = h * 0.24;
  const chartW = w - padX * 2;
  const chartH = h * 0.52;

  const pts = vals.map((v, i) => ({
    x: padX + (i / (vals.length - 1)) * chartW,
    y: padTop + chartH - ((v - min) / range) * chartH,
  }));

  const maxIdx = Math.max(1, Math.floor((pts.length - 1) * p));

  ctx.save();
  ctx.fillStyle = palette.textHex;
  ctx.font = `800 ${Math.round(h * 0.05)}px Inter, sans-serif`;
  ctx.textAlign = 'left';
  ctx.fillText(opts.label.slice(0, 40), padX, h * 0.16);

  // Area fill
  const areaGrad = ctx.createLinearGradient(0, padTop, 0, padTop + chartH);
  areaGrad.addColorStop(0, `${palette.accentHex}44`);
  areaGrad.addColorStop(1, 'transparent');

  ctx.beginPath();
  ctx.moveTo(pts[0].x, padTop + chartH);
  for (let i = 0; i <= maxIdx; i++) {
    ctx.lineTo(pts[i].x, pts[i].y);
  }
  ctx.lineTo(pts[maxIdx].x, padTop + chartH);
  ctx.closePath();
  ctx.fillStyle = areaGrad;
  ctx.fill();

  // Crisp stroke line
  ctx.beginPath();
  for (let i = 0; i <= maxIdx; i++) {
    if (i === 0) ctx.moveTo(pts[i].x, pts[i].y);
    else ctx.lineTo(pts[i].x, pts[i].y);
  }
  ctx.strokeStyle = palette.accentHex;
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.stroke();

  for (let i = 0; i <= maxIdx; i++) {
    ctx.beginPath();
    ctx.arc(pts[i].x, pts[i].y, 6, 0, Math.PI * 2);
    ctx.fillStyle = palette.accentHex;
    ctx.fill();
  }
  ctx.restore();
}

