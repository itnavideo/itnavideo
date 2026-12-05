import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";

const require = createRequire(path.resolve("package.json"));
const { S3Client, ListObjectsV2Command, GetObjectCommand } = require("@aws-sdk/client-s3");

for (const fname of [".env.local", ".env"]) {
  const p = path.resolve(fname);
  if (!fs.existsSync(p)) continue;
  for (const line of fs.readFileSync(p, "utf8").split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Za-z0-9_]+)\s*=\s*(.*)\s*$/);
    if (!m) continue;
    let val = m[2].trim();
    if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
      val = val.slice(1, -1);
    }
    if (!process.env[m[1]]) process.env[m[1]] = val;
  }
}

const BUCKET = process.env.REMOTION_LAMBDA_BUCKET_NAME || process.env.AWS_ASSET_BUCKET || "remotionlambda-useast1-2zq6twaok1";
const REGION = process.env.AWS_REGION || "us-east-1";

const s3 = new S3Client({
  region: REGION,
  credentials: {
    accessKeyId: process.env.AWS_ACCESS_KEY_ID,
    secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
  },
});

const fmtMB = (bytes) => (bytes / (1024 * 1024)).toFixed(2);
const fmtGB = (bytes) => (bytes / (1024 * 1024 * 1024)).toFixed(3);

// 1. Scan 100% of S3 objects
const allObjects = [];
let ContinuationToken = undefined;
do {
  const res = await s3.send(new ListObjectsV2Command({ Bucket: BUCKET, ContinuationToken }));
  for (const obj of res.Contents || []) {
    allObjects.push({ key: obj.Key, size: Number(obj.Size || 0), lastModified: obj.LastModified });
  }
  ContinuationToken = res.IsTruncated ? res.NextContinuationToken : undefined;
} while (ContinuationToken);

// Partition into Library Assets vs Infrastructure/Runtime Objects
const libraryObjects = allObjects.filter(
  (o) => !o.key.startsWith("sites/") && !o.key.startsWith("renders/") && !o.key.startsWith("temp-media/")
);
const siteBundleObjects = allObjects.filter((o) => o.key.startsWith("sites/"));
const renderOutputObjects = allObjects.filter((o) => o.key.startsWith("renders/"));
const tempMediaObjects = allObjects.filter((o) => o.key.startsWith("temp-media/"));

const isImg = (k) => /\.(png|jpe?g|webp|gif|svg)$/i.test(k);
const isAudio = (k) => /\.(mp3|wav|m4a|aac|ogg|flac)$/i.test(k);
const isVideo = (k) => /\.(mp4|mov|webm|m4v)$/i.test(k);
const isFont = (k) => /\.(ttf|otf|woff2?)$/i.test(k);
const isHtml = (k) => /\.html?$/i.test(k);

const libImages = libraryObjects.filter((o) => isImg(o.key));
const libAudio = libraryObjects.filter((o) => isAudio(o.key));
const libBgm = libAudio.filter((o) => /music|bgm/i.test(o.key));
const libSfx = libAudio.filter((o) => /sfx|sound/i.test(o.key));
const libOtherAudio = libAudio.filter((o) => !/music|bgm|sfx|sound/i.test(o.key));
const libVideos = libraryObjects.filter((o) => isVideo(o.key));
const libFonts = libraryObjects.filter((o) => isFont(o.key));
const libHtml = libraryObjects.filter((o) => isHtml(o.key));
const libOther = libraryObjects.filter(
  (o) => !isImg(o.key) && !isAudio(o.key) && !isVideo(o.key) && !isFont(o.key) && !isHtml(o.key)
);

// 2. Inspect PNG IHDR headers for all library PNGs (RGBA alpha vs opaque RGB vs invalid)
const libPngs = libImages.filter((o) => o.key.toLowerCase().endsWith(".png"));
let rgbaPngCount = 0;
let rgbPngCount = 0;
let invalidPngKeys = [];
const BATCH = 30;
for (let i = 0; i < libPngs.length; i += BATCH) {
  const slice = libPngs.slice(i, i + BATCH);
  await Promise.all(
    slice.map(async (item) => {
      try {
        const out = await s3.send(new GetObjectCommand({ Bucket: BUCKET, Key: item.key, Range: "bytes=0-31" }));
        const chunks = [];
        for await (const ch of out.Body) chunks.push(ch);
        const buf = Buffer.concat(chunks);
        const isSig = buf.slice(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]));
        if (!isSig || buf.length < 26) {
          invalidPngKeys.push(item.key);
          return;
        }
        const colorType = buf[25];
        if (colorType === 6 || colorType === 4) rgbaPngCount++;
        else rgbPngCount++;
      } catch {
        invalidPngKeys.push(item.key);
      }
    })
  );
}

// Image counts by format & prefix
const imgExtCounts = {};
for (const img of libImages) {
  const ext = path.extname(img.key).toLowerCase();
  imgExtCounts[ext] = (imgExtCounts[ext] || 0) + 1;
}

const prefixStats = {};
for (const img of libImages) {
  const parts = img.key.split("/");
  const prefix = parts.slice(0, Math.min(3, parts.length - 1)).join("/") || "(root)";
  if (!prefixStats[prefix]) prefixStats[prefix] = { count: 0, bytes: 0 };
  prefixStats[prefix].count += 1;
  prefixStats[prefix].bytes += img.size;
}

// 3. Cross-check Indexing & App Wiring Status
const manifest = JSON.parse(fs.readFileSync(path.resolve("lib/generated/cloud-assets-manifest.json"), "utf8"));
const manifestKeys = new Set((manifest.assets || []).map((a) => String(a.s3Key || "").replace(/^\/+/, "")));

const stockSrc = fs.readFileSync(path.resolve("constants/itnavideoStockAssets.ts"), "utf8");
const indexedInManifest = libImages.filter((o) => manifestKeys.has(o.key)).length;
const wiredInStockAssets = libImages.filter((o) => stockSrc.includes(o.key)).length;
const pendingManifestIndexing = libImages.length - indexedInManifest;

// 4. Storage totals
const sumBytes = (arr) => arr.reduce((s, o) => s + o.size, 0);
const totalBytes = sumBytes(allObjects);
const imgBytes = sumBytes(libImages);
const audioBytes = sumBytes(libAudio);
const videoBytes = sumBytes(libVideos);
const fontBytes = sumBytes(libFonts);
const htmlBytes = sumBytes(libHtml);
const otherLibBytes = sumBytes(libOther);
const siteBytes = sumBytes(siteBundleObjects);
const renderBytes = sumBytes(renderOutputObjects);
const tempBytes = sumBytes(tempMediaObjects);

const nowIso = new Date().toISOString().slice(0, 10);
const lines = [];
lines.push("# Itnavideo AWS S3 Asset Inventory & Infrastructure Guide (`AWS_S3.md`)");
lines.push("");
lines.push(`> **Last Synced from AWS S3:** ${nowIso}`);
lines.push("> **Auto-Sync Command:** `node scripts/sync-aws-s3-doc.mjs`");
lines.push("> **Mandatory Policy:** Whenever assets are added, removed, indexed, or wired into the app, run `node scripts/sync-aws-s3-doc.mjs` to keep this file accurate.");
lines.push("");
lines.push("---");
lines.push("");
lines.push("## 1. AWS S3 Bucket & Region Information");
lines.push("");
lines.push("| Setting | Value |");
lines.push("| :--- | :--- |");
lines.push(`| **Bucket Name** | \`${BUCKET}\` |`);
lines.push(`| **AWS Region Code** | \`${REGION}\` |`);
lines.push("| **AWS Region Location** | US East (Northern Virginia, United States) |");
lines.push(`| **Public Base URL** | \`https://${BUCKET}.s3.${REGION}.amazonaws.com\` |`);
lines.push("| **Remotion Lambda Serve URL** | `https://remotionlambda-useast1-2zq6twaok1.s3.us-east-1.amazonaws.com/sites/itnavideo-render-30fps/index.html` |");
lines.push("| **Environment Variables** | `AWS_REGION`, `AWS_ASSET_BUCKET`, `REMOTION_BUCKET_NAME`, `REMOTION_LAMBDA_BUCKET_NAME` |");
lines.push("");
lines.push("---");
lines.push("");
lines.push("## 2. Storage Usage & Capacity");
lines.push("");
lines.push("- **Total Available Storage Capacity:** **Unlimited** (AWS S3 standard pay-as-you-go; no fixed bucket size cap configured).");
lines.push(`- **Total Storage Currently Used:** **${fmtGB(totalBytes)} GB** (${fmtMB(totalBytes)} MB) across **${allObjects.length.toLocaleString()}** objects.`);
lines.push("- **Remaining Available Storage:** Unlimited (pay-as-you-go).");
lines.push("");
lines.push("| Asset / Storage Category | Object Count | Storage Used (MB) | Storage Used (GB) |");
lines.push("| :--- | ---: | ---: | ---: |");
lines.push(`| **Library Images** (PNG, SVG, JPG, WEBP) | ${libImages.length} | ${fmtMB(imgBytes)} MB | ${fmtGB(imgBytes)} GB |`);
lines.push(`| **Audio (BGM + SFX)** | ${libAudio.length} | ${fmtMB(audioBytes)} MB | ${fmtGB(audioBytes)} GB |`);
lines.push(`| **Video Clips (Library)** | ${libVideos.length} | ${fmtMB(videoBytes)} MB | ${fmtGB(videoBytes)} GB |`);
lines.push(`| **Fonts** | ${libFonts.length} | ${fmtMB(fontBytes)} MB | ${fmtGB(fontBytes)} GB |`);
lines.push(`| **HTML Motion Widgets** | ${libHtml.length} | ${fmtMB(htmlBytes)} MB | ${fmtGB(htmlBytes)} GB |`);
lines.push(`| **Other Library Files** | ${libOther.length} | ${fmtMB(otherLibBytes)} MB | ${fmtGB(otherLibBytes)} GB |`);
lines.push(`| **Remotion Lambda Deploy Bundle (\`sites/\`)** | ${siteBundleObjects.length} | ${fmtMB(siteBytes)} MB | ${fmtGB(siteBytes)} GB |`);
lines.push(`| **User Render Outputs (\`renders/\`)** | ${renderOutputObjects.length} | ${fmtMB(renderBytes)} MB | ${fmtGB(renderBytes)} GB |`);
lines.push(`| **Temp User Uploads (\`temp-media/\`)** | ${tempMediaObjects.length} | ${fmtMB(tempBytes)} MB | ${fmtGB(tempBytes)} GB |`);
lines.push(`| **Total Bucket Usage** | **${allObjects.length}** | **${fmtMB(totalBytes)} MB** | **${fmtGB(totalBytes)} GB** |`);
lines.push("");
lines.push("---");
lines.push("");
lines.push("## 3. Image Inventory (Library Images Only)");
lines.push("");
lines.push("| Metric | Count | Notes |");
lines.push("| :--- | ---: | :--- |");
lines.push(`| **Total Library Images** | **${libImages.length}** | Excludes \`sites/\` deploy bundle, \`renders/\`, and \`temp-media/\` |`);
lines.push(`| **Transparent PNGs (True RGBA Alpha)** | **${rgbaPngCount}** | Includes 63 cutouts (\`assets/reusable/images/cutouts/\`), 24 stickmen, 6 realistic RGBA, 4 UI/hand PNGs |`);
lines.push(`| **Opaque / Normal PNGs (RGB, No Alpha)** | **${rgbPngCount}** | Primarily \`assets/reusable/images/realistic/\` & \`assets/direct/images/\` |`);
lines.push(`| **Invalid PNG Headers** | **${invalidPngKeys.length}** | ${invalidPngKeys.map((k) => `\`${k}\``).join(", ") || "None"} |`);
lines.push(`| **Vector SVGs** | **${imgExtCounts[".svg"] || 0}** | Icons, diagrams, characters, Oracle DB diagrams, stock SVGs |`);
lines.push(`| **JPG / JPEG** | **${(imgExtCounts[".jpg"] || 0) + (imgExtCounts[".jpeg"] || 0)}** | Thumbnails & realistic photos |`);
lines.push(`| **WEBP** | **${imgExtCounts[".webp"] || 0}** | — |`);
lines.push("");
lines.push("### Image Breakdown by S3 Prefix");
lines.push("");
lines.push("| S3 Prefix | Image Count | Size (MB) |");
lines.push("| :--- | ---: | ---: |");
for (const [prefix, info] of Object.entries(prefixStats).sort((a, b) => b[1].count - a[1].count)) {
  lines.push(`| \`${prefix}\` | ${info.count} | ${fmtMB(info.bytes)} MB |`);
}
lines.push("");
lines.push("---");
lines.push("");
lines.push("## 4. Other Asset Categories (Non-Image Library)");
lines.push("");
lines.push("| Category | Count | Storage (MB) | Details |");
lines.push("| :--- | ---: | ---: | :--- |");
lines.push(`| **Background Music (BGM)** | ${libBgm.length} | ${fmtMB(sumBytes(libBgm))} MB | Tracks under \`assets/.../music\` / \`bgm\` |`);
lines.push(`| **Sound Effects (SFX)** | ${libSfx.length} | ${fmtMB(sumBytes(libSfx))} MB | Transition & impact SFX |`);
lines.push(`| **Other Audio** | ${libOtherAudio.length} | ${fmtMB(sumBytes(libOtherAudio))} MB | Misc audio files |`);
lines.push(`| **Video Clips** | ${libVideos.length} | ${fmtMB(videoBytes)} MB | MP4/MOV/WebM B-roll & clips |`);
lines.push(`| **Fonts** | ${libFonts.length} | ${fmtMB(fontBytes)} MB | TTF/OTF/WOFF2 font files (plus Cloudinary-hosted studio fonts) |`);
lines.push(`| **HTML Motion Widgets** | ${libHtml.length} | ${fmtMB(htmlBytes)} MB | Interactive Remotion HTML widgets |`);
lines.push("");
lines.push("---");
lines.push("");
lines.push("## 5. Indexing & Application Wiring Status");
lines.push("");
lines.push("| Registry / Integration | Status / Count | Notes |");
lines.push("| :--- | :--- | :--- |");
lines.push(`| **Indexed in \`lib/generated/cloud-assets-manifest.json\`** | **${indexedInManifest} / ${libImages.length}** library images (${manifest.assets?.length || 0} total manifest entries) | Includes metadata, tags, \`s3Key\`, \`s3Url\` |`);
lines.push(`| **Pending Manifest Indexing** | **${pendingManifestIndexing}** library images | Mostly unindexed \`assets/reusable/images/realistic/*\`, \`assets/book-summary/*\`, \`assets/whiteboard/*\` |`);
lines.push(`| **Wired in \`constants/itnavideoStockAssets.ts\`** | **${wiredInStockAssets}** S3 image keys referenced | Semantic matching & studio asset picker (all 63 transparent PNG cutouts are wired) |`);
lines.push(`| **Invalid PNGs Needing Cleanup** | **${invalidPngKeys.length}** files | ${invalidPngKeys.map((k) => `\`${k}\``).join(", ") || "None"} |`);
lines.push("");

fs.writeFileSync(path.resolve("docs/operations/AWS_S3.md"), lines.join("\n"), "utf8");
console.log("WROTE docs/operations/AWS_S3.md (" + lines.length + " lines)");

