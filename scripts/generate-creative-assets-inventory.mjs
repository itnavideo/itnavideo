#!/usr/bin/env node
/**
 * Automatically generates remotion/creative-assets/CREATIVE_ASSETS.md
 * from the live Creative Assets codebase & S3 asset manifests.
 *
 * Run: npm run creative-assets:sync
 */

import fs from 'node:fs';
import path from 'node:path';

const cwd = process.cwd();
const outPath = path.join(cwd, 'remotion/creative-assets/CREATIVE_ASSETS.md');

function readText(rel) {
  const full = path.join(cwd, rel);
  return fs.existsSync(full) ? fs.readFileSync(full, 'utf8') : '';
}

function readJson(rel) {
  const full = path.join(cwd, rel);
  if (!fs.existsSync(full)) return null;
  return JSON.parse(fs.readFileSync(full, 'utf8'));
}

function listTsxFiles(relDir) {
  const full = path.join(cwd, relDir);
  if (!fs.existsSync(full)) return [];
  return fs
    .readdirSync(full, { withFileTypes: true })
    .filter((e) => e.isFile() && /\.(ts|tsx)$/.test(e.name) && e.name !== 'index.ts' && e.name !== 'types.ts')
    .map((e) => e.name.replace(/\.(ts|tsx)$/, ''))
    .sort();
}

// 1. Curated Components from 16x9/library/registry.ts
const registrySrc = readText('remotion/creative-assets/16x9/library/registry.ts');
const registryEntries = [];
for (const m of registrySrc.matchAll(/\{\s*id:\s*'([^']+)',\s*name:\s*'([^']+)',\s*category:\s*'([^']+)'/g)) {
  registryEntries.push({ id: m[1], name: m[2], category: m[3] });
}

// 2. Text Elements, Graphics, Infographics, Overlays, Animations, Captions
const textFiles = [
  ...listTsxFiles('remotion/creative-assets/text'),
  ...listTsxFiles('remotion/creative-assets/16x9/text'),
  ...listTsxFiles('remotion/creative-assets/16x9/callouts'),
];
const graphicsFiles = [
  ...listTsxFiles('remotion/creative-assets/graphics'),
  ...listTsxFiles('remotion/creative-assets/shared/graphics'),
];
const infographicFiles = listTsxFiles('remotion/creative-assets/shared/infographics');
const overlayFiles = listTsxFiles('remotion/creative-assets/shared/overlays');
const animationFiles = listTsxFiles('remotion/creative-assets/animations');
const captionFiles = listTsxFiles('remotion/creative-assets/captions');

// Caption style IDs from captions/captionStyles.tsx
const captionSrc = readText('remotion/creative-assets/captions/captionStyles.tsx');
const captionIds = Array.from(captionSrc.matchAll(/id:\s*'([^']+)'/g)).map((m) => m[1]);

// 3. Fonts (fontCatalog.ts + assets.json fonts)
const fontCatalogSrc = readText('remotion/creative-assets/fonts/fontCatalog.ts');
const curatedFonts = Array.from(fontCatalogSrc.matchAll(/name:\s*'([^']+)'/g)).map((m) => m[1]);

// 4. Colors & Backgrounds (backgroundColors.ts + BackgroundCatalog.ts)
const bgColorsSrc = readText('remotion/creative-assets/backgrounds/backgroundColors.ts');
const bgColorNames = Array.from(
  bgColorsSrc.matchAll(/id:\s*'([^']+)',\s*\r?\n\s*name:\s*'([^']+)',\s*\r?\n\s*category:\s*'([^']+)',\s*\r?\n\s*hex:\s*'([^']+)'/g)
).map((m) => `${m[2]} (\`${m[4]}\`, ${m[3]})`);

const bgCatalogSrc = readText('remotion/creative-assets/backgrounds/BackgroundCatalog.ts');
const bgCatalogThemes = Array.from(
  bgCatalogSrc.matchAll(/id:\s*'([^']+)',\s*\r?\n\s*name:\s*'([^']+)'/g)
).map((m) => `${m[2]} (\`${m[1]}\`)`);

// 5. Audio (SFX & BGM from s3AudioCatalog.ts + assets.json)
const audioSrc = readText('remotion/creative-assets/audio/s3AudioCatalog.ts');
const sfxItems = [];
const bgmItems = [];
for (const m of audioSrc.matchAll(/\{\s*id:\s*'([^']+)',\s*title:\s*'([^']+)',[\s\S]*?kind:\s*'(sound-effect|background-music)'/g)) {
  if (m[3] === 'sound-effect') sfxItems.push(`${m[2]} (\`${m[1]}\`)`);
  else bgmItems.push(`${m[2]} (\`${m[1]}\`)`);
}

// 6. S3 Images, Video Clips, Audio & Fonts from public/assets/assets.json & cloud-assets-manifest.json
const assetsJson = readJson('public/assets/assets.json');
const assetsList = Array.isArray(assetsJson?.assets) ? assetsJson.assets : [];
const cloudManifest = readJson('lib/generated/cloud-assets-manifest.json');
const cloudList = Array.isArray(cloudManifest?.assets) ? cloudManifest.assets : [];

const seenMediaUrls = new Set();
const realisticLabeled = [];
const realisticUnlabeled = [];
const images2d = [];
const images3d = [];
const imagesSvg = [];
const imagesDirect = [];
const videoClips = [];
const s3Fonts = [];
const s3Audio = [];

function ingestMediaItem(item) {
  const src = String(item.src || item.file || item.url || item.s3Url || item.s3Key || '').trim();
  if (!src) return;
  if (item.safeToUse === false) return;

  if (item.type === 'font') {
    s3Fonts.push(item.title || path.basename(src));
    return;
  }
  if (item.type === 'audio' || item.kind === 'sound-effect' || item.kind === 'background-music') {
    s3Audio.push(item.title || path.basename(src));
    return;
  }

  if (seenMediaUrls.has(src)) return;
  seenMediaUrls.add(src);

  const label = `${item.title || path.basename(src)} (\`${path.basename(src)}\`)`;
  if (item.type === 'video' || /\.(mp4|webm|mov)(\?.*)?$/i.test(src)) {
    videoClips.push(label);
    return;
  }
  if (item.type === 'image' || /\.(png|jpe?g|webp|svg|avif)(\?.*)?$/i.test(src)) {
    if (src.includes('/realistic/')) {
      if (item.needsLabel) realisticUnlabeled.push(path.basename(src));
      else realisticLabeled.push(label);
    } else if (src.startsWith('/assets/direct/') || src.includes('/direct/')) {
      imagesDirect.push(label);
    } else if (src.endsWith('.svg') || item.kind === 'svg') {
      imagesSvg.push(label);
    } else if (src.includes('/3d/')) {
      images3d.push(label);
    } else {
      images2d.push(label);
    }
  }
}

for (const item of assetsList) ingestMediaItem(item);
for (const item of cloudList) ingestMediaItem(item);

const totalImages =
  realisticLabeled.length +
  realisticUnlabeled.length +
  images2d.length +
  images3d.length +
  imagesSvg.length +
  imagesDirect.length;

// Build grouped component list
const compByCat = new Map();
for (const c of registryEntries) {
  if (!compByCat.has(c.category)) compByCat.set(c.category, []);
  compByCat.get(c.category).push(`${c.name} (\`${c.id}\`)`);
}

function formatBullets(items, maxInline = 200) {
  if (items.length === 0) return '_None_\n';
  if (items.length <= maxInline) {
    return items.map((x) => `- ${x}`).join('\n') + '\n';
  }
  const head = items.slice(0, maxInline).map((x) => `- ${x}`).join('\n');
  return `${head}\n- _...and ${items.length - maxInline} more (see \`public/assets/assets.json\` / \`lib/generated/cloud-assets-manifest.json\`)_\n`;
}

const now = new Date().toISOString().split('T')[0];

const md = `# CREATIVE ASSETS — Master Inventory

> [!NOTE]
> **Auto-Generated Single Source of Truth**: This file is automatically maintained by \`scripts/generate-creative-assets-inventory.mjs\`.
> Run \`npm run creative-assets:sync\` after adding, modifying, or removing any asset (also runs automatically on build and git commit).
> **Last Synced:** ${now}

---

## Inventory Summary

| Category | Total Count | Primary Source |
| :--- | ---: | :--- |
| **Visual Components (Registry)** | ${registryEntries.length} | \`remotion/creative-assets/16x9/library/registry.ts\` |
| **Text Elements** | ${textFiles.length} | \`remotion/creative-assets/text/\`, \`16x9/text/\`, \`16x9/callouts/\` |
| **Graphics & Icons** | ${graphicsFiles.length} | \`remotion/creative-assets/graphics/\`, \`shared/graphics/\` |
| **Infographics** | ${infographicFiles.length} | \`remotion/creative-assets/shared/infographics/\` |
| **Overlays & Layer Effects** | ${overlayFiles.length} | \`remotion/creative-assets/shared/overlays/\` |
| **Animations & Transitions** | ${animationFiles.length} | \`remotion/creative-assets/animations/\` |
| **Caption Presets** | ${captionIds.length} | \`remotion/creative-assets/captions/captionStyles.ts\` |
| **Curated Google Fonts** | ${curatedFonts.length} | \`remotion/creative-assets/fonts/fontCatalog.ts\` |
| **S3 Font Files** | ${s3Fonts.length} | \`public/assets/assets.json\` |
| **Background Colors & Swatches** | ${bgColorNames.length} | \`remotion/creative-assets/backgrounds/backgroundColors.ts\` |
| **Background Themes (Catalog)** | ${bgCatalogThemes.length} | \`remotion/creative-assets/backgrounds/BackgroundCatalog.ts\` |
| **Sound Effects (SFX)** | ${sfxItems.length} | \`remotion/creative-assets/audio/s3AudioCatalog.ts\` |
| **Background Music (BGM)** | ${bgmItems.length} | \`remotion/creative-assets/audio/s3AudioCatalog.ts\` |
| **S3 Images (Total)** | ${totalImages} | \`public/assets/assets.json\` & \`cloud-assets-manifest.json\` |
| **S3 Video Clips** | ${videoClips.length} | \`public/assets/assets.json\` & \`cloud-assets-manifest.json\` |

---

## 1. Visual Components (${registryEntries.length})

${Array.from(compByCat.entries())
  .map(([cat, list]) => `### ${cat} (${list.length})\n${formatBullets(list)}`)
  .join('\n')}

---

## 2. Text Elements (${textFiles.length})

${formatBullets(textFiles.map((f) => `\`${f}\``))}

---

## 3. Graphics & Icons (${graphicsFiles.length})

${formatBullets(graphicsFiles.map((f) => `\`${f}\``))}

---

## 4. Infographics (${infographicFiles.length})

${formatBullets(infographicFiles.map((f) => `\`${f}\``))}

---

## 5. Overlays & Layer Effects (${overlayFiles.length})

${formatBullets(overlayFiles.map((f) => `\`${f}\``))}

---

## 6. Animations, Transitions & Effects (${animationFiles.length})

${formatBullets(animationFiles.map((f) => `\`${f}\``))}

---

## 7. Caption Presets (${captionIds.length})

**Caption Modules (${captionFiles.length}):** ${captionFiles.map((f) => `\`${f}\``).join(', ')}

${formatBullets(captionIds.map((id) => `\`${id}\``))}

---

## 8. Fonts (${curatedFonts.length} Curated Google Fonts + ${s3Fonts.length} S3 Fonts)

### Curated Google Fonts (${curatedFonts.length})
${formatBullets(curatedFonts)}

### S3 Font Files (${s3Fonts.length})
${formatBullets(s3Fonts, 150)}

---

## 9. Colors & Backgrounds (${bgColorNames.length} Colors, ${bgCatalogThemes.length} Themes)

### Creative Background Colors (${bgColorNames.length})
${formatBullets(bgColorNames)}

### Background Catalog Themes (${bgCatalogThemes.length})
${formatBullets(bgCatalogThemes)}

---

## 10. Sound Effects & Background Music (${sfxItems.length} SFX, ${bgmItems.length} BGM, ${s3Audio.length} S3 Audio Entries)

### Sound Effects (${sfxItems.length})
${formatBullets(sfxItems)}

### Background Music (${bgmItems.length})
${formatBullets(bgmItems)}

---

## 11. Images (${totalImages} Total)

### Realistic Photos — Labeled & Searchable (${realisticLabeled.length})
${formatBullets(realisticLabeled)}

### Realistic Photos — Pending Vision Labels / \`needsLabel: true\` (${realisticUnlabeled.length})
${formatBullets(realisticUnlabeled.map((f) => `\`${f}\``), 60)}

### Direct / Editorial Images (${imagesDirect.length})
${formatBullets(imagesDirect)}

### 2D Illustrations (${images2d.length})
${formatBullets(images2d)}

### 3D Graphics (${images3d.length})
${formatBullets(images3d)}

### SVG Vectors (${imagesSvg.length})
${formatBullets(imagesSvg, 120)}

---

## 12. Video Clips (${videoClips.length})

${formatBullets(videoClips)}
`;

fs.writeFileSync(outPath, md);
console.log(`Generated ${path.relative(cwd, outPath)} (${registryEntries.length} components, ${totalImages} images, ${videoClips.length} videos, ${sfxItems.length} SFX, ${bgmItems.length} BGM).`);
