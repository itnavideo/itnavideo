import fs from 'fs';
import path from 'path';
import { createRequire } from 'module';

const require = createRequire(import.meta.url);
const { chromium } = require('../../node_modules/playwright');

const outDir = path.resolve(process.cwd(), 'docs/pdfs');
fs.mkdirSync(outDir, { recursive: true });

const VIDEO_TYPES = [
  { num: '01', slug: '01-ai-video-generator.pdf', md: '01_AI_VIDEO_GENERATOR.md', title: 'AI Video Generator', route: '/dashboard/ai-video-generator', aspect: '16:9', renderer: 'GCP Cloud Run (itnavideo-long-export)' },
  { num: '03', slug: '03-talking-head-video.pdf', md: '03_TALKING_HEAD_VIDEO.md', title: 'Talking Head Video (16:9)', route: '/dashboard/talking-head-video', aspect: '16:9', renderer: 'GCP Cloud Run (itnavideo-long-export)' },
  { num: '04', slug: '04-youtube-subtitles-generator.pdf', md: '04_YOUTUBE_SUBTITLES_GENERATOR.md', title: 'YouTube Subtitles Generator', route: '/dashboard/youtube-subtitles', aspect: '16:9', renderer: 'GCP Cloud Run (itnavideo-long-export) • Free Tier (5/day)' },
  { num: '05', slug: '05-auto-caption-generator.pdf', md: '05_AUTO_CAPTION_GENERATOR.md', title: 'Auto Caption Generator', route: '/dashboard/auto-caption', aspect: '9:16', renderer: 'AWS Shorts (itnavideo-shorts-export) • Free Tier (5/day)' },
  { num: '06', slug: '06-faceless-shorts.pdf', md: '06_FACELESS_SHORTS.md', title: 'Faceless Shorts Generator', route: '/dashboard/faceless-shorts', aspect: '9:16', renderer: 'AWS Shorts (itnavideo-shorts-export)' },
  { num: '07', slug: '07-talking-head-shorts.pdf', md: '07_TALKING_HEAD_SHORTS.md', title: 'Talking Head Shorts (AI Shorts Polisher)', route: '/dashboard/talking-head-shorts', aspect: '9:16', renderer: 'AWS Shorts (itnavideo-shorts-export)' },
  { num: '08', slug: '08-book-summary.pdf', md: '08_BOOK_SUMMARY.md', title: 'Book Summary Video Generator', route: '/dashboard/book-summary', aspect: '16:9', renderer: 'GCP Cloud Run (itnavideo-long-export)' },
  { num: '09', slug: '09-image-to-video-ai.pdf', md: '09_IMAGE_TO_VIDEO_AI.md', title: 'Image to Video AI', route: '/dashboard/image-to-video', aspect: '16:9', renderer: 'GCP Cloud Run (itnavideo-long-export)' },
  { num: '10', slug: '10-compare-explainer.pdf', md: '10_COMPARE_EXPLAINER.md', title: 'Compare Explainer Generator', route: '/dashboard/compare-explainer', aspect: '9:16', renderer: 'AWS Shorts (itnavideo-shorts-export)' },
  { num: '12', slug: '12-long-video-clips.pdf', md: '12_LONG_VIDEO_CLIPS.md', title: 'Long Video to Clips Generator', route: '/dashboard/long-video-clips', aspect: '9:16', renderer: 'AWS Shorts (itnavideo-shorts-export)' },
  { num: '13', slug: '13-long-video-promo.pdf', md: '13_LONG_VIDEO_PROMO.md', title: 'Long Video Promo Generator', route: '/dashboard/long-video-promo', aspect: '9:16', renderer: 'AWS Shorts (itnavideo-shorts-export)' },
  { num: '14', slug: '14-split-screen-explainer.pdf', md: '14_SPLIT_SCREEN_EXPLAINER.md', title: 'Split Screen Explainer Video', route: '/dashboard/split-screen-explainer', aspect: '9:16', renderer: 'AWS Shorts (itnavideo-shorts-export)' },
  { num: '15', slug: '15-ai-audio-cleaner.pdf', md: '15_AI_AUDIO_CLEANER.md', title: 'AI Audio Cleaner & Enhancer', route: '/dashboard/audio-cleaner', aspect: 'Audio', renderer: 'Server Audio Pipeline (MP3)' },
];

function buildHtml(vt) {
  const accent = vt.aspect === '16:9' ? '#ea580c' : vt.aspect === '9:16' ? '#0284c7' : '#059669';
  return `<!DOCTYPE html>
<html>
<head>
<meta charset="utf-8" />
<style>
  * { box-sizing: border-box; }
  body { font-family: 'Segoe UI', Inter, Arial, sans-serif; color: #0f172a; line-height: 1.5; font-size: 10.5pt; margin: 0; padding: 0; }
  .hero { background: linear-gradient(135deg, #0f172a 0%, #1e293b 100%); color: #fff; padding: 22px 24px; border-radius: 12px; margin-bottom: 18px; border-left: 6px solid ${accent}; }
  .badge { display: inline-block; background: ${accent}; color: #fff; font-size: 8.5pt; font-weight: 800; padding: 3px 10px; border-radius: 999px; letter-spacing: 0.05em; text-transform: uppercase; margin-bottom: 8px; }
  .hero h1 { margin: 0 0 6px 0; font-size: 19pt; font-weight: 800; }
  .hero p { margin: 0; color: #cbd5e1; font-size: 9.8pt; }
  h2 { font-size: 13pt; font-weight: 800; color: #0f172a; border-bottom: 2px solid ${accent}; padding-bottom: 4px; margin: 18px 0 10px 0; }
  table { width: 100%; border-collapse: collapse; margin: 8px 0 14px 0; font-size: 9.5pt; }
  th, td { border: 1px solid #cbd5e1; padding: 7px 9px; text-align: left; vertical-align: top; }
  th { background: #f1f5f9; font-weight: 700; }
  code { font-family: Consolas, monospace; background: #f1f5f9; color: #c2410c; padding: 1px 5px; border-radius: 4px; font-size: 9pt; }
  .box { background: #f8fafc; border: 1px dashed #94a3b8; border-radius: 8px; padding: 12px 14px; margin: 10px 0; color: #475569; font-size: 9.5pt; }
</style>
</head>
<body>
  <div class="hero">
    <div class="badge">${vt.num} • ${vt.aspect} Architecture Spec</div>
    <h1>${vt.title} — Workflow & Hierarchy</h1>
    <p>Route: ${vt.route} • Source Spec: docs/video-types/${vt.md} • Target: ${vt.renderer}</p>
  </div>

  <h2>1. Core Metadata</h2>
  <table>
    <tr><th>Property</th><th>Value</th></tr>
    <tr><td><strong>Studio Name</strong></td><td>${vt.title}</td></tr>
    <tr><td><strong>Dashboard Route</strong></td><td><code>${vt.route}</code></td></tr>
    <tr><td><strong>Aspect Ratio</strong></td><td><code>${vt.aspect}</code></td></tr>
    <tr><td><strong>Cloud Render Target</strong></td><td>${vt.renderer}</td></tr>
    <tr><td><strong>Markdown Spec</strong></td><td><code>docs/video-types/${vt.md}</code></td></tr>
    <tr><td><strong>Status</strong></td><td>Scaffold Ready — Detailed Hierarchy &amp; Charts to be populated incrementally</td></tr>
  </table>

  <h2>2. End-to-End Workflow (Template)</h2>
  <div class="box">
    <strong>Placeholder Flow:</strong> Step 0 Overview → Step 1 Media / Audio Upload → Transcription &amp; AI Planning → Style &amp; Captions Customization → Live Preview → Cloud Export (<code>1% → 99% → 100%</code>) → Signed Download (<code>/api/download</code>).
  </div>

  <h2>3. 5-Layer Code Hierarchy (To Be Detailed)</h2>
  <table>
    <tr><th>Layer</th><th>Scope</th><th>Notes</th></tr>
    <tr><td><strong>L1: Studio UI</strong></td><td><code>components/dashboard/</code></td><td>To be documented</td></tr>
    <tr><td><strong>L2: Editor / Preview</strong></td><td><code>components/editor/</code> or Studio Preview</td><td>To be documented</td></tr>
    <tr><td><strong>L3: AI Planner &amp; Assets</strong></td><td><code>services/ai/</code></td><td>To be documented</td></tr>
    <tr><td><strong>L4: Composition Template</strong></td><td><code>VideoTypes/</code> / <code>remotion/templates/</code></td><td>To be documented</td></tr>
    <tr><td><strong>L5: API, Routing &amp; Export</strong></td><td><code>app/api/videos/jobs/</code> &amp; <code>InteractiveRenderEngine.tsx</code></td><td>To be documented</td></tr>
  </table>

  <h2>4. Change Log</h2>
  <div class="box">
    Created organized PDF scaffold via <code>scripts/docs/generate-video-type-pdfs.mjs</code>. Future updates to <code>docs/video-types/${vt.md}</code> can be synced into this PDF safely.
  </div>
</body>
</html>`;
}

async function launchBrowser() {
  for (const ch of ['chrome', 'msedge']) {
    try {
      return await chromium.launch({ headless: true, channel: ch });
    } catch {}
  }
  throw new Error('Neither Chrome nor Edge channel could be launched.');
}

async function run() {
  const browser = await launchBrowser();
  try {
    const page = await browser.newPage();
    for (const vt of VIDEO_TYPES) {
      await page.setContent(buildHtml(vt), { waitUntil: 'load' });
      await page.pdf({
        path: path.join(outDir, vt.slug),
        format: 'A4',
        printBackground: true,
        margin: { top: '14mm', bottom: '14mm', left: '12mm', right: '12mm' },
      });
    }
    console.log(`Generated ${VIDEO_TYPES.length} video-type PDFs in docs/pdfs/`);
  } finally {
    await browser.close();
  }
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});

