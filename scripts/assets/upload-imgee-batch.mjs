import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { S3Client, PutObjectCommand } from '@aws-sdk/client-s3';
import { loadEnvLocal } from '../deploy/load-env-local.mjs';

const rootDir = process.cwd();
loadEnvLocal(rootDir);

const SOURCE_DIR = 'C:\\Users\\Akram Editor Studio\\Downloads\\imgee';
const BUCKET = process.env.REMOTION_LAMBDA_BUCKET_NAME || process.env.AWS_ASSET_BUCKET || 'remotionlambda-useast1-2zq6twaok1';
const REGION = process.env.REMOTION_AWS_REGION || process.env.AWS_REGION || 'us-east-1';

if (!process.env.AWS_ACCESS_KEY_ID || !process.env.AWS_SECRET_ACCESS_KEY) {
  console.error('Missing AWS_ACCESS_KEY_ID or AWS_SECRET_ACCESS_KEY in .env.local');
  process.exit(1);
}

const s3 = new S3Client({
  region: REGION,
  credentials: {
    accessKeyId: process.env.AWS_ACCESS_KEY_ID,
    secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
  },
});

const CATEGORY_MAP = [
  [/delivery|scooter|takeout|order confirmation/i, 'delivery_gig'],
  [/rupee|coins|growth chart|laptop|analytics/i, 'finance'],
  [/color grading|video editing|creator setup|phone moment/i, 'creator'],
  [/book summary/i, 'education'],
  [/bullseye|light bulb|stopwatch|office workspace/i, 'business'],
  [/boutique|shopping|supermarket|grocery|mall/i, 'shopping'],
  [/taxi|airport/i, 'travel'],
  [/house|skyline/i, 'architecture'],
];

function inferCategory(title) {
  for (const [re, cat] of CATEGORY_MAP) {
    if (re.test(title)) return cat;
  }
  return 'business';
}

function toSlug(name) {
  return name
    .replace(/\.png$/i, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

async function main() {
  const files = fs.readdirSync(SOURCE_DIR).filter((f) => /\.(png|jpg|jpeg|webp)$/i.test(f));
  console.log(`Found ${files.length} images in ${SOURCE_DIR}`);

  const assetsJsonPath = path.join(rootDir, 'public', 'assets', 'assets.json');
  const assetsDoc = JSON.parse(fs.readFileSync(assetsJsonPath, 'utf8'));
  const existingBySrc = new Map((assetsDoc.assets || []).map((a) => [a.src, a]));

  const uploadedUrls = [];

  for (const fileName of files) {
    const fullPath = path.join(SOURCE_DIR, fileName);
    const buf = fs.readFileSync(fullPath);
    const title = fileName.replace(/\.(png|jpg|jpeg|webp)$/i, '').trim();
    const slug = toSlug(fileName);
    const s3Key = `assets/reusable/images/realistic/${slug}.png`;
    const localRel = `reusable/images/realistic/${slug}.png`;
    const localSrc = `/assets/${localRel}`;
    const shortHash = createHash('sha1').update(localSrc).digest('hex').slice(0, 10);
    const id = `reusable-images-realistic-${slug.slice(0, 32)}-${shortHash}`;

    await s3.send(
      new PutObjectCommand({
        Bucket: BUCKET,
        Key: s3Key,
        Body: buf,
        ContentType: 'image/png',
        CacheControl: 'public, max-age=31536000, immutable',
      })
    );

    const words = title
      .toLowerCase()
      .split(/[^a-z0-9]+/)
      .filter((w) => w.length > 2);
    const isTransparent = /angled smartphone|book summary|bullseye|stopwatch|growth chart|light bulb|rupee|scooter|delivery bag|silver laptop|transparent office/i.test(title);
    const tags = Array.from(
      new Set([
        ...words,
        inferCategory(title),
        ...(isTransparent ? ['transparent', 'alpha', 'cutout', 'png', '3d', 'isolated'] : ['realistic', 'scene', 'b-roll']),
      ])
    );

    const entry = {
      id,
      title,
      suggestedFilename: null,
      detailedDescription: `${title}. ${isTransparent ? 'Clean transparent alpha cutout visual prop suitable for light or dark video backgrounds.' : 'High-resolution realistic scene visual for video storytelling.'}`,
      scope: 'reusable',
      kind: 'image',
      type: 'image',
      category: inferCategory(title),
      file: localRel,
      src: localSrc,
      extension: 'png',
      sizeBytes: buf.length,
      style: 'realistic',
      tags,
      useCase: `Video scenes covering ${words.slice(0, 5).join(', ')}.`,
      qualityScore: 95,
      needsLabel: false,
      safeToUse: true,
      awsRecommended: true,
    };

    if (existingBySrc.has(localSrc)) {
      const idx = assetsDoc.assets.findIndex((a) => a.src === localSrc);
      if (idx >= 0) assetsDoc.assets[idx] = entry;
    } else {
      assetsDoc.assets.push(entry);
    }

    const s3Url = `https://${BUCKET}.s3.${REGION}.amazonaws.com/${s3Key}`;
    uploadedUrls.push({ fileName, s3Url, id });
    console.log(`Uploaded S3: ${s3Key}`);
  }

  assetsDoc.generatedAt = new Date().toISOString();
  assetsDoc.counts = assetsDoc.counts || {};
  assetsDoc.counts.total = assetsDoc.assets.length;
  assetsDoc.counts.reusable = assetsDoc.assets.filter((a) => a.scope === 'reusable').length;
  assetsDoc.counts.images = assetsDoc.assets.filter((a) => a.type === 'image').length;
  assetsDoc.counts.safeToUse = assetsDoc.assets.filter((a) => a.safeToUse).length;

  fs.writeFileSync(assetsJsonPath, JSON.stringify(assetsDoc, null, 2));
  console.log(`\nUpdated public/assets/assets.json (total=${assetsDoc.counts.total}, images=${assetsDoc.counts.images})`);
}

main().catch((err) => {
  console.error('UPLOAD ERROR:', err);
  process.exit(1);
});

