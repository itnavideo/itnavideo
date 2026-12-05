# Itnavideo AWS S3 Asset Inventory & Infrastructure Guide (`AWS_S3.md`)

> **Last Synced from AWS S3:** 2026-12-02
> **Auto-Sync Command:** `node scripts/sync-aws-s3-doc.mjs`
> **Mandatory Policy:** Whenever assets are added, removed, indexed, or wired into the app, run `node scripts/sync-aws-s3-doc.mjs` to keep this file accurate.

---

## 1. AWS S3 Bucket & Region Information

| Setting | Value |
| :--- | :--- |
| **Bucket Name** | `remotionlambda-useast1-2zq6twaok1` |
| **AWS Region Code** | `us-east-1` |
| **AWS Region Location** | US East (Northern Virginia, United States) |
| **Public Base URL** | `https://remotionlambda-useast1-2zq6twaok1.s3.us-east-1.amazonaws.com` |
| **Remotion Lambda Serve URL** | `https://remotionlambda-useast1-2zq6twaok1.s3.us-east-1.amazonaws.com/sites/itnavideo-render-30fps/index.html` |
| **Environment Variables** | `AWS_REGION`, `AWS_ASSET_BUCKET`, `REMOTION_BUCKET_NAME`, `REMOTION_LAMBDA_BUCKET_NAME` |

---

## 2. Storage Usage & Capacity

- **Total Available Storage Capacity:** **Unlimited** (AWS S3 standard pay-as-you-go; no fixed bucket size cap configured).
- **Total Storage Currently Used:** **2.942 GB** (3012.66 MB) across **4,643** objects.
- **Remaining Available Storage:** Unlimited (pay-as-you-go).

| Asset / Storage Category | Object Count | Storage Used (MB) | Storage Used (GB) |
| :--- | ---: | ---: | ---: |
| **Library Images** (PNG, SVG, JPG, WEBP) | 2212 | 672.11 MB | 0.656 GB |
| **Audio (BGM + SFX)** | 213 | 97.65 MB | 0.095 GB |
| **Video Clips (Library)** | 0 | 0.00 MB | 0.000 GB |
| **Fonts** | 129 | 2.67 MB | 0.003 GB |
| **HTML Motion Widgets** | 0 | 0.00 MB | 0.000 GB |
| **Other Library Files** | 31 | 9.17 MB | 0.009 GB |
| **Remotion Lambda Deploy Bundle (`sites/`)** | 1807 | 665.84 MB | 0.650 GB |
| **User Render Outputs (`renders/`)** | 249 | 1561.14 MB | 1.525 GB |
| **Temp User Uploads (`temp-media/`)** | 2 | 4.07 MB | 0.004 GB |
| **Total Bucket Usage** | **4643** | **3012.66 MB** | **2.942 GB** |

---

## 3. Image Inventory (Library Images Only)

| Metric | Count | Notes |
| :--- | ---: | :--- |
| **Total Library Images** | **2212** | Excludes `sites/` deploy bundle, `renders/`, and `temp-media/` |
| **Transparent PNGs (True RGBA Alpha)** | **97** | Includes 63 cutouts (`assets/reusable/images/cutouts/`), 24 stickmen, 6 realistic RGBA, 4 UI/hand PNGs |
| **Opaque / Normal PNGs (RGB, No Alpha)** | **253** | Primarily `assets/reusable/images/realistic/` & `assets/direct/images/` |
| **Invalid PNG Headers** | **3** | `assets/reusable/backgrounds/cinematic-studio-bg.png`, `assets/reusable/backgrounds/blueprint-grid-3d.png`, `assets/reusable/backgrounds/studio-whiteboard-dark.png` |
| **Vector SVGs** | **1802** | Icons, diagrams, characters, Oracle DB diagrams, stock SVGs |
| **JPG / JPEG** | **56** | Thumbnails & realistic photos |
| **WEBP** | **1** | — |

### Image Breakdown by S3 Prefix

| S3 Prefix | Image Count | Size (MB) |
| :--- | ---: | ---: |
| `assets/reusable/images` | 360 | 622.98 MB |
| `reusable-assets/icons/lucide-core` | 177 | 0.08 MB |
| `assets/database-svgs` | 110 | 0.09 MB |
| `reusable-assets/illustrations/characters` | 105 | 0.07 MB |
| `reusable-assets/icons/tabler-specialized` | 98 | 0.05 MB |
| `assets/whiteboard/topic-specific-illustrations` | 50 | 0.02 MB |
| `reusable-assets/oracle-database/modeling` | 45 | 0.35 MB |
| `reusable-assets/oracle-database/administration` | 40 | 0.31 MB |
| `reusable-assets/oracle-database/architecture` | 40 | 0.31 MB |
| `reusable-assets/oracle-database/performance` | 40 | 0.31 MB |
| `reusable-assets/oracle-database/plsql` | 40 | 0.31 MB |
| `reusable-assets/oracle-database/sql-engine` | 40 | 0.31 MB |
| `reusable-assets/whiteboard/doodles` | 40 | 0.02 MB |
| `assets/whiteboard/educational-illustrations` | 35 | 0.01 MB |
| `assets/whiteboard/hand-drawn-elements` | 35 | 0.01 MB |
| `reusable-assets/oracle-database/fundamentals` | 35 | 0.27 MB |
| `assets/whiteboard/diagram-components` | 30 | 0.01 MB |
| `reusable-assets/oracle-database/transactions` | 30 | 0.23 MB |
| `assets/book-summary/books` | 25 | 0.01 MB |
| `assets/book-summary/business` | 25 | 0.01 MB |
| `assets/book-summary/metaphors` | 25 | 0.01 MB |
| `assets/book-summary/mindset` | 25 | 0.01 MB |
| `assets/book-summary/psychology` | 25 | 0.01 MB |
| `assets/whiteboard/drawing-and-reveal-effects` | 25 | 0.01 MB |
| `assets/whiteboard/people-and-action-poses` | 25 | 0.01 MB |
| `reusable-assets/stock-images/automotive` | 25 | 0.02 MB |
| `reusable-assets/stock-images/business` | 25 | 0.02 MB |
| `reusable-assets/stock-images/education` | 25 | 0.02 MB |
| `reusable-assets/stock-images/finance` | 25 | 0.02 MB |
| `reusable-assets/stock-images/lifestyle` | 25 | 0.02 MB |
| `reusable-assets/stock-images/technology` | 25 | 0.02 MB |
| `reusable-assets/stock-videos/abstract-particles` | 25 | 0.02 MB |
| `reusable-assets/stock-videos/cyber-grid-motion` | 25 | 0.02 MB |
| `reusable-assets/stock-videos/gradient-ambient-flow` | 25 | 0.02 MB |
| `reusable-assets/stock-videos/market-chart-pulse` | 25 | 0.02 MB |
| `reusable-assets/icons/technology` | 21 | 0.01 MB |
| `assets/book-summary/diagrams` | 20 | 0.01 MB |
| `assets/book-summary/finance` | 20 | 0.01 MB |
| `assets/book-summary/productivity` | 20 | 0.01 MB |
| `reusable-assets/backgrounds/blueprint` | 20 | 0.01 MB |
| `reusable-assets/backgrounds/glow` | 20 | 0.01 MB |
| `reusable-assets/backgrounds/gradient` | 20 | 0.01 MB |
| `reusable-assets/backgrounds/matrix` | 20 | 0.01 MB |
| `reusable-assets/backgrounds/paper` | 20 | 0.01 MB |
| `reusable-assets/diagrams/comparison` | 20 | 0.02 MB |
| `reusable-assets/diagrams/funnel` | 20 | 0.02 MB |
| `reusable-assets/diagrams/matrix` | 20 | 0.02 MB |
| `reusable-assets/diagrams/pyramid` | 20 | 0.02 MB |
| `reusable-assets/diagrams/timeline` | 20 | 0.02 MB |
| `reusable-assets/icons/finance` | 17 | 0.01 MB |
| `reusable-assets/icons/media` | 17 | 0.01 MB |
| `reusable-assets/icons/education` | 15 | 0.01 MB |
| `reusable-assets/icons/arrows-flow` | 14 | 0.00 MB |
| `assets/stickman/compare_characters` | 12 | 19.33 MB |
| `assets/direct` | 10 | 1.23 MB |
| `reusable-assets/icons/specialized` | 10 | 0.01 MB |
| `reusable-assets/mockups/iphone-clay` | 10 | 0.00 MB |
| `reusable-assets/mockups/safari-browser` | 10 | 0.01 MB |
| `reusable-assets/mockups/terminal-dark` | 10 | 0.01 MB |
| `assets/direct/images` | 7 | 12.74 MB |
| `assets/stickman/2d-presenter-man` | 6 | 0.69 MB |
| `assets/stickman/3d-presenter-man` | 6 | 0.93 MB |
| `assets` | 3 | 5.24 MB |
| `assets/reusable/backgrounds` | 3 | 0.00 MB |
| `assets/workflows` | 2 | 3.98 MB |
| `reusable-assets/backgrounds/grids` | 2 | 0.00 MB |
| `assets/auth` | 1 | 1.70 MB |
| `reusable-assets/backgrounds/gradients` | 1 | 0.00 MB |

---

## 4. Other Asset Categories (Non-Image Library)

| Category | Count | Storage (MB) | Details |
| :--- | ---: | ---: | :--- |
| **Background Music (BGM)** | 43 | 85.74 MB | Tracks under `assets/.../music` / `bgm` |
| **Sound Effects (SFX)** | 162 | 9.82 MB | Transition & impact SFX |
| **Other Audio** | 8 | 2.10 MB | Misc audio files |
| **Video Clips** | 0 | 0.00 MB | MP4/MOV/WebM B-roll & clips |
| **Fonts** | 129 | 2.67 MB | TTF/OTF/WOFF2 font files (plus Cloudinary-hosted studio fonts) |
| **HTML Motion Widgets** | 0 | 0.00 MB | Interactive Remotion HTML widgets |

---

## 5. Indexing & Application Wiring Status

| Registry / Integration | Status / Count | Notes |
| :--- | :--- | :--- |
| **Indexed in `lib/generated/cloud-assets-manifest.json`** | **1267 / 2212** library images (1397 total manifest entries) | Includes metadata, tags, `s3Key`, `s3Url` |
| **Pending Manifest Indexing** | **945** library images | Mostly unindexed `assets/reusable/images/realistic/*`, `assets/book-summary/*`, `assets/whiteboard/*` |
| **Wired in `constants/itnavideoStockAssets.ts`** | **63** S3 image keys referenced | Semantic matching & studio asset picker (all 63 transparent PNG cutouts are wired) |
| **Invalid PNGs Needing Cleanup** | **3** files | `assets/reusable/backgrounds/cinematic-studio-bg.png`, `assets/reusable/backgrounds/blueprint-grid-3d.png`, `assets/reusable/backgrounds/studio-whiteboard-dark.png` |
