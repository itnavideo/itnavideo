# Itnavideo Media Library (`media-library/`)

Centralized local master asset library for **Itnavideo**, mirrored 1:1 to **Cloudflare R2** (`https://media.itnavideo.com/`).

## Rules & Architecture
1. **Local Master First:** New assets are added, visually reviewed, and approved here locally before uploading to Cloudflare R2.
2. **1:1 Folder Structure:** Relative paths under `media-library/` match Cloudflare R2 object keys exactly (e.g., `images/realistic/16x9/example.png` -> `https://media.itnavideo.com/images/realistic/16x9/example.png`).
3. **Asset Manifest & True Dimensions:** Every approved image tracks `filename`, `category`, `width`, `height`, `aspectRatio`, `orientation` (`landscape` / `portrait` / `square`), `format`, `sizeBytes`, `sha256`, and `cloudflareUrl`. Image matching always verifies **actual pixel dimensions and aspect ratio** rather than relying solely on folder names.
4. **Zero Duplicate Uploads:** SHA-256 content hashing prevents uploading identical files twice.
5. **Icons & Stickers Policy:** Icons use `lucide-react` / `VectorIconRegistry.tsx` (no static icon files). Stickers will live in `stickers/` when created separately.

## Folder Structure (Phase 1 — Images Only)
```text
media-library/
└── images/
    ├── realistic/
    │   ├── 16x9/         # YouTube & landscape videos (1.66 - 1.90)
    │   ├── 9x16/         # Instagram Reels, Shorts & vertical videos (0.50 - 0.60)
    │   ├── 4x5/          # Portrait cards / feed (0.78 - 0.84)
    │   ├── 3x2/          # Standard landscape photos (1.45 - 1.55)
    │   ├── 2x3/          # Standard portrait photos (0.64 - 0.72)
    │   └── other-ratios/ # 1:1, 4:3, 5:4, 16:10, 2:1, etc.
    ├── transparent/      # PNG cutouts, objects & isolated subjects (all ratios)
    └── backgrounds/      # Clean editorial / studio backgrounds
```
