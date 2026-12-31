import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { S3Client, PutObjectCommand } from '@aws-sdk/client-s3';

function loadEnv() {
  for (const fname of ['.env.local', '.env']) {
    const p = path.resolve(fname);
    if (!fs.existsSync(p)) continue;
    for (const line of fs.readFileSync(p, 'utf8').split(/\r?\n/)) {
      const m = line.match(/^\s*([A-Za-z0-9_]+)\s*=\s*(.*)\s*$/);
      if (!m) continue;
      let val = m[2].trim();
      if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
        val = val.slice(1, -1);
      }
      if (!process.env[m[1]]) process.env[m[1]] = val;
    }
  }
}

loadEnv();

const R2_ENDPOINT = (process.env.R2_ENDPOINT || '').trim();
const R2_ACCESS_KEY_ID = (process.env.R2_ACCESS_KEY_ID || '').trim();
const R2_SECRET_ACCESS_KEY = (process.env.R2_SECRET_ACCESS_KEY || '').trim();
const R2_BUCKET = (process.env.R2_BUCKET || 'itnavideo-media-assets').trim();
const R2_PUBLIC_BASE = (process.env.R2_PUBLIC_BASE_URL || 'https://media.itnavideo.com').replace(/\/+$/, '');

if (!R2_ENDPOINT || !R2_ACCESS_KEY_ID || !R2_SECRET_ACCESS_KEY) {
  console.error('Missing R2_ENDPOINT / R2_ACCESS_KEY_ID / R2_SECRET_ACCESS_KEY in .env.local');
  process.exit(1);
}

const r2 = new S3Client({
  region: 'auto',
  endpoint: R2_ENDPOINT,
  forcePathStyle: true,
  credentials: {
    accessKeyId: R2_ACCESS_KEY_ID,
    secretAccessKey: R2_SECRET_ACCESS_KEY,
  },
});

const OFL_NOTICE = (family) =>
  `${family} — SIL Open Font License (OFL 1.1)\nSource: Google Fonts (self-hosted on Itnavideo Cloudflare R2)\nPermitted for commercial & video rendering use.\n`;

const APACHE_NOTICE = (family) =>
  `${family} — Apache License 2.0\nSource: Google Fonts (self-hosted on Itnavideo Cloudflare R2)\nPermitted for commercial & video rendering use.\n`;

// 15 Main Fonts + 6 Handwriting Fonts + 7 Script Fallbacks
const FONT_STOCK = [
  // ── 15 Main Fonts ──────────────────────────────────────────────────────────
  { id: 'Inter', slug: 'inter', role: 'body', weights: [400, 500, 600, 700, 800, 900], scripts: ['latin'], license: 'OFL-1.1' },
  { id: 'Poppins', slug: 'poppins', role: 'display', weights: [400, 500, 600, 700, 800, 900], scripts: ['latin', 'devanagari'], license: 'OFL-1.1' },
  { id: 'Mukta', slug: 'mukta', role: 'body', weights: [400, 500, 600, 700, 800], scripts: ['latin', 'devanagari'], license: 'OFL-1.1' },
  { id: 'Noto Sans Devanagari', slug: 'noto-sans-devanagari', role: 'body', weights: [400, 500, 600, 700, 800, 900], scripts: ['devanagari', 'latin'], license: 'OFL-1.1' },
  { id: 'Montserrat', slug: 'montserrat', role: 'display', weights: [400, 500, 600, 700, 800, 900], scripts: ['latin'], license: 'OFL-1.1' },
  { id: 'Anton', slug: 'anton', role: 'display', weights: [400], scripts: ['latin'], license: 'OFL-1.1' },
  { id: 'Bebas Neue', slug: 'bebas-neue', role: 'display', weights: [400], scripts: ['latin'], license: 'OFL-1.1' },
  { id: 'Lora', slug: 'lora', role: 'editorial', weights: [400, 500, 600, 700], scripts: ['latin'], license: 'OFL-1.1' },
  { id: 'Playfair Display', slug: 'playfair-display', role: 'editorial', weights: [400, 500, 600, 700, 800, 900], scripts: ['latin'], license: 'OFL-1.1' },
  { id: 'Plus Jakarta Sans', slug: 'plus-jakarta-sans', role: 'display', weights: [400, 500, 600, 700, 800], scripts: ['latin'], license: 'OFL-1.1' },
  { id: 'DM Sans', slug: 'dm-sans', role: 'body', weights: [400, 500, 600, 700, 800, 900], scripts: ['latin'], license: 'OFL-1.1' },
  { id: 'Oswald', slug: 'oswald', role: 'display', weights: [400, 500, 600, 700], scripts: ['latin'], license: 'OFL-1.1' },
  { id: 'Space Grotesk', slug: 'space-grotesk', role: 'display', weights: [400, 500, 600, 700], scripts: ['latin'], license: 'OFL-1.1' },
  { id: 'Outfit', slug: 'outfit', role: 'display', weights: [400, 500, 600, 700, 800, 900], scripts: ['latin'], license: 'OFL-1.1' },
  { id: 'Roboto', slug: 'roboto', role: 'body', weights: [400, 500, 700, 900], scripts: ['latin'], license: 'Apache-2.0' },

  // ── 6 Handwriting Fonts ────────────────────────────────────────────────────
  { id: 'Kalam', slug: 'kalam', role: 'handwriting', weights: [400, 700], scripts: ['latin', 'devanagari'], license: 'OFL-1.1' },
  { id: 'Caveat', slug: 'caveat', role: 'handwriting', weights: [400, 500, 600, 700], scripts: ['latin'], license: 'OFL-1.1' },
  { id: 'Patrick Hand', slug: 'patrick-hand', role: 'handwriting', weights: [400], scripts: ['latin'], license: 'OFL-1.1' },
  { id: 'Shadows Into Light', slug: 'shadows-into-light', role: 'handwriting', weights: [400], scripts: ['latin'], license: 'OFL-1.1' },
  { id: 'Architects Daughter', slug: 'architects-daughter', role: 'handwriting', weights: [400], scripts: ['latin'], license: 'OFL-1.1' },
  { id: 'Indie Flower', slug: 'indie-flower', role: 'handwriting', weights: [400], scripts: ['latin'], license: 'OFL-1.1' },

  // ── 7 Script Fallbacks ─────────────────────────────────────────────────────
  { id: 'Noto Sans Bengali', slug: 'noto-sans-bengali', role: 'fallback', weights: [400, 600, 700], scripts: ['bengali', 'latin'], license: 'OFL-1.1' },
  { id: 'Noto Sans Tamil', slug: 'noto-sans-tamil', role: 'fallback', weights: [400, 600, 700], scripts: ['tamil', 'latin'], license: 'OFL-1.1' },
  { id: 'Noto Sans Telugu', slug: 'noto-sans-telugu', role: 'fallback', weights: [400, 600, 700], scripts: ['telugu', 'latin'], license: 'OFL-1.1' },
  { id: 'Noto Naskh Arabic', slug: 'noto-naskh-arabic', role: 'fallback', weights: [400, 600, 700], scripts: ['arabic'], license: 'OFL-1.1' },
  { id: 'Noto Sans JP', slug: 'noto-sans-jp', role: 'fallback', weights: [400, 700], scripts: ['japanese', 'latin'], license: 'OFL-1.1' },
  { id: 'Noto Sans KR', slug: 'noto-sans-kr', role: 'fallback', weights: [400, 700], scripts: ['korean', 'latin'], license: 'OFL-1.1' },
  { id: 'Noto Sans SC', slug: 'noto-sans-sc', role: 'fallback', weights: [400, 700], scripts: ['chinese', 'latin'], license: 'OFL-1.1' },
];

const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36';

async function uploadToR2(key, body, contentType) {
  await r2.send(
    new PutObjectCommand({
      Bucket: R2_BUCKET,
      Key: key,
      Body: body,
      ContentType: contentType,
      CacheControl: 'public, max-age=31536000',
    })
  );
  return `${R2_PUBLIC_BASE}/${key}`;
}

async function processFont(font) {
  const familyParam = encodeURIComponent(font.id).replace(/%20/g, '+');
  const wghtParam = font.weights.length > 1 ? `:wght@${font.weights.join(';')}` : font.weights[0] !== 400 ? `:wght@${font.weights[0]}` : '';
  const cssUrl = `https://fonts.googleapis.com/css2?family=${familyParam}${wghtParam}&display=swap`;

  const res = await fetch(cssUrl, { headers: { 'User-Agent': UA } });
  if (!res.ok) {
    throw new Error(`Google Fonts CSS fetch failed for ${font.id}: ${res.status}`);
  }
  let css = await res.text();

  const matches = [...css.matchAll(/url\((https:\/\/fonts\.gstatic\.com\/[^)]+\.woff2)\)/g)];
  const uniqueUrls = [...new Set(matches.map((m) => m[1]))];
  const urlMap = new Map();

  for (const remoteUrl of uniqueUrls) {
    const hash = crypto.createHash('sha1').update(remoteUrl).digest('hex').slice(0, 12);
    const woffRes = await fetch(remoteUrl, { headers: { 'User-Agent': UA } });
    if (!woffRes.ok) continue;
    const buf = Buffer.from(await woffRes.arrayBuffer());
    const key = `assets/fonts/${font.slug}/${hash}.woff2`;
    const publicUrl = await uploadToR2(key, buf, 'font/woff2');
    urlMap.set(remoteUrl, publicUrl);
  }

  for (const [remoteUrl, publicUrl] of urlMap.entries()) {
    css = css.split(remoteUrl).join(publicUrl);
  }

  const fontCssUrl = await uploadToR2(
    `assets/fonts/${font.slug}/font.css`,
    Buffer.from(css, 'utf8'),
    'text/css; charset=utf-8'
  );

  const licenseText = font.license === 'Apache-2.0' ? APACHE_NOTICE(font.id) : OFL_NOTICE(font.id);
  const licenseUrl = await uploadToR2(
    `assets/fonts/${font.slug}/LICENSE.txt`,
    Buffer.from(licenseText, 'utf8'),
    'text/plain; charset=utf-8'
  );

  return {
    id: font.id,
    slug: font.slug,
    role: font.role,
    weights: font.weights,
    scripts: font.scripts,
    license: font.license,
    woff2Count: urlMap.size,
    cssUrl: fontCssUrl,
    licenseUrl,
  };
}

async function main() {
  const manifestItems = [];
  for (const font of FONT_STOCK) {
    try {
      const entry = await processFont(font);
      manifestItems.push(entry);
      console.log(`[fonts:r2] ${entry.id} -> ${entry.woff2Count} woff2 files + font.css + LICENSE.txt`);
    } catch (err) {
      console.error(`[fonts:r2] FAILED ${font.id}:`, err.message);
    }
  }

  const outPath = path.resolve('lib', 'fonts', 'fontStockManifest.json');
  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  fs.writeFileSync(
    outPath,
    JSON.stringify(
      {
        version: 1,
        generatedAt: new Date().toISOString(),
        baseUrl: `${R2_PUBLIC_BASE}/assets/fonts`,
        count: manifestItems.length,
        items: manifestItems,
      },
      null,
      2
    )
  );
  console.log(`\nSaved manifest (${manifestItems.length} fonts) -> ${outPath}`);
}

main();

