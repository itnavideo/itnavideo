# Visual Library

> **Status:** Active, ongoing upgrade (not a finished state).  
> Every item added here must raise actual video quality—clean framing, consistent stroke weight, natural colors, and smooth motion—instead of adding random/cluttered SVGs.

## Purpose
`Visual Library` houses **curated visual storytelling and motion elements** for Itnavideo's video pipeline:

| Folder | What Goes Here |
| :--- | :--- |
| `lottie/` | Curated Lottie (`.json`) animation files or manifests |
| `icons/` | Vetted vector icon specs (unified stroke weight, no ad-hoc SVGs) |
| `maps/` | Map styles, route templates, and coordinate presets |
| `motion-graphics/` | Canvas/FFmpeg graphic recipes (lower-thirds, stats, comparisons) |
| `b-roll/` | Curated B-roll catalog entries & semantic tags (pointers to S3/CDN) |

## Relationship with `Media/`
- **`Visual Library/`** = Curated storytelling, motion, and reusable visual system assets (`catalog.ts` + `index.ts`).
- **`Media/`** = Raw or general video, audio, and image files (`video/`, `audio/`, `images/`).
- Production binaries should stay on **AWS S3 / Cloudinary** rather than bloating the git repository or local 4GB RAM machine.

## Live 9:16 Asset Resolution (No Dead Local Assumptions)
The subfolders `lottie/`, `icons/`, `maps/`, `motion-graphics/`, and `b-roll/` are **empty staging folders** (`.gitkeep` only). Active 9:16 studios resolve live visual assets through:
- `Visual Library/engine/9x16/register9x16.ts` & `registerCuratedLibrary9x16.ts` (charts, cards, diagrams, mockups, infographics)
- `Visual Library/engine/9x16/images/s3Images.ts` → `RAW_ITNAVIDEO_STOCK_ASSETS` / `toAbsoluteS3AssetUrl()` (AWS S3)
- `lib/assets/assetBoundary.ts` (strictly separates `platform-visual-library`, `platform-media`, and `user-upload`)

## Migration Status (Legacy `creative-assets` Removed)
- `components/creative-assets/` (19 files) → migrated to `Visual Library/ui/`
- `remotion/creative-assets/` (177 files) → migrated to `Visual Library/engine/`
- Both legacy `creative-assets` directories have been removed and all imports across the codebase have been updated.

