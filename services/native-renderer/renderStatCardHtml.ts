import type { SceneBlueprintItem } from '@/services/ai/sceneBlueprintTypes';

function escapeHtml(str: string): string {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

/**
 * Generates a self-contained deterministic 1920x1080 HTML document for `stat_card`
 * with `window.__setFrame(frame, totalFrames)` for native Chromium capture.
 */
export function buildStatCardHtml(
  scene: SceneBlueprintItem,
  options: { headingFont?: string; bodyFont?: string } = {}
): string {
  const headingFont = options.headingFont || 'Montserrat';
  const bodyFont = options.bodyFont || 'Inter';
  const statVal = scene.statValue || '85%';
  const statTitle = scene.statLabel || scene.heading || 'Key Performance Indicator';
  const supporting =
    scene.supportingText && scene.supportingText !== statTitle
      ? scene.supportingText
      : scene.heading && scene.heading !== statTitle
        ? scene.heading
        : '';

  const trendColor =
    scene.statTrend === 'down' ? '#E11D48' : scene.statTrend === 'neutral' ? '#0284C7' : '#059669';
  const iconAccent = scene.accentColor || '#EA580C';

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=${encodeURIComponent(headingFont)}:wght@700;800;900&family=${encodeURIComponent(bodyFont)}:wght@400;500;600;700&display=swap" rel="stylesheet" />
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    html, body {
      width: 1920px;
      height: 1080px;
      overflow: hidden;
      background: radial-gradient(circle at 50% 45%, #F6F2EE 0%, #EFEAE4 65%, #EAE4DD 100%);
      font-family: '${bodyFont}', 'Plus Jakarta Sans', sans-serif;
    }
    .aura {
      position: absolute;
      left: 50%;
      top: 50%;
      width: 1400px;
      height: 820px;
      transform: translate(-50%, -50%);
      border-radius: 9999px;
      background: radial-gradient(ellipse at center, rgba(16, 185, 129, 0.14) 0%, rgba(16, 185, 129, 0.04) 55%, transparent 75%);
      pointer-events: none;
    }
    .progress-bar {
      position: absolute;
      top: 0;
      left: 0;
      height: 6px;
      width: 0%;
      background: linear-gradient(90deg, #EA580C 0%, #F59E0B 100%);
      z-index: 50;
    }
    .stage {
      position: relative;
      width: 100%;
      height: 100%;
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 84px 128px 156px 128px;
    }
    .card {
      width: 100%;
      max-width: 1620px;
      display: flex;
      flex-direction: row;
      align-items: center;
      justify-content: space-between;
      gap: 72px;
    }
    .left {
      flex: 1.3;
      display: flex;
      flex-direction: column;
      align-items: flex-start;
      text-align: left;
    }
    .metric {
      font-family: '${headingFont}', 'Plus Jakarta Sans', sans-serif;
      font-size: 136px;
      font-weight: 900;
      letter-spacing: -0.035em;
      line-height: 0.98;
      font-variant-numeric: tabular-nums;
      color: ${trendColor};
      margin-bottom: 20px;
    }
    .title {
      font-family: '${headingFont}', 'Plus Jakarta Sans', sans-serif;
      font-size: 72px;
      font-weight: 800;
      letter-spacing: -0.03em;
      line-height: 1.15;
      color: #141414;
      margin-bottom: ${supporting ? '16px' : '0'};
    }
    .supporting {
      font-family: '${bodyFont}', 'Plus Jakarta Sans', sans-serif;
      font-size: 32px;
      font-weight: 500;
      line-height: 1.5;
      color: #2C2B29;
      max-width: 740px;
    }
    .right {
      width: 380px;
      height: 380px;
      display: flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;
    }
    .icon-box {
      width: 340px;
      height: 340px;
      border-radius: 64px;
      background: rgba(234, 88, 12, 0.11);
      border: 1.5px solid rgba(234, 88, 12, 0.22);
      display: flex;
      align-items: center;
      justify-content: center;
      box-shadow: 0 20px 45px -12px rgba(180, 160, 140, 0.16), 0 4px 14px -2px rgba(26, 25, 24, 0.05);
    }
  </style>
</head>
<body>
  <div class="progress-bar" id="progressBar"></div>
  <div class="aura"></div>
  <div class="stage">
    <div class="card" id="card">
      <div class="left">
        <div class="metric" id="metricVal">${escapeHtml(statVal)}</div>
        <h2 class="title">${escapeHtml(statTitle)}</h2>
        ${supporting ? `<p class="supporting">${escapeHtml(supporting)}</p>` : ''}
      </div>
      <div class="right" id="iconBox">
        <div class="icon-box">
          <svg width="210" height="210" viewBox="0 0 24 24" fill="none" stroke="${iconAccent}" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round">
            <polyline points="22 7 13.5 15.5 8.5 10.5 2 17"></polyline>
            <polyline points="16 7 22 7 22 13"></polyline>
          </svg>
        </div>
      </div>
    </div>
  </div>
  <script>
    const RAW_STAT = ${JSON.stringify(statVal)};
    function clamp(v, min, max) { return Math.min(max, Math.max(min, v)); }
    function springVal(frame, fps, damping, stiffness) {
      if (frame <= 0) return 0;
      const t = frame / fps;
      const w0 = Math.sqrt(stiffness);
      const zeta = damping / (2 * w0);
      if (zeta < 1) {
        const wd = w0 * Math.sqrt(1 - zeta * zeta);
        return clamp(1 - Math.exp(-zeta * w0 * t) * (Math.cos(wd * t) + (zeta / Math.sqrt(1 - zeta * zeta)) * Math.sin(wd * t)), 0, 1.05);
      }
      return clamp(1 - Math.exp(-w0 * t) * (1 + w0 * t), 0, 1);
    }
    function formatCountUp(raw, frame, durFrames) {
      const m = String(raw || '').match(/^([^\\d\\-]*)([\\d,]+(?:\\.\\d+)?)(.*)$/);
      if (!m) return raw;
      const target = Number(m[2].replace(/,/g, ''));
      if (!isFinite(target)) return raw;
      const t = clamp(frame / Math.max(1, durFrames), 0, 1);
      const eased = 1 - Math.pow(1 - t, 3);
      const cur = target * eased;
      const hasDec = m[2].includes('.');
      const fmt = hasDec ? cur.toFixed((m[2].split('.')[1] || '').length) : Math.round(cur).toLocaleString('en-US');
      return m[1] + fmt + m[3];
    }
    window.__setFrame = function(frame, totalFrames) {
      const fps = 30;
      const pct = clamp((frame / Math.max(1, totalFrames)) * 100, 0, 100);
      document.getElementById('progressBar').style.width = pct.toFixed(3) + '%';

      const p = springVal(frame, fps, 14, 120);
      const card = document.getElementById('card');
      card.style.opacity = clamp(frame / 10, 0, 1).toFixed(3);
      card.style.transform = 'translateY(' + ((1 - p) * 24).toFixed(2) + 'px)';

      const countDur = Math.max(18, Math.round(totalFrames * 0.55));
      document.getElementById('metricVal').textContent = formatCountUp(RAW_STAT, frame, countDur);

      const iconP = springVal(Math.max(0, frame - 4), fps, 13, 130);
      document.getElementById('iconBox').style.transform = 'scale(' + (0.85 + 0.15 * iconP).toFixed(4) + ')';
    };
  </script>
</body>
</html>`;
}

