# Media

`Media` is reserved for **raw or general media files** (as distinct from curated storytelling and motion elements in `Visual Library/`).

| Folder | What Goes Here |
| :--- | :--- |
| `video/` | Raw video clips, source footage, stock downloads (reference via S3/CDN in production) |
| `audio/` | Raw voiceovers, background music tracks, SFX source files |
| `images/` | General photos, stills, thumbnails, source textures |

## Storage & Live Resolution Note
`Media/video/`, `Media/audio/`, and `Media/images/` are **empty staging folders** (`.gitkeep` only).
- Do **not** commit heavy raw binaries here.
- Active platform media (stock footage, BGM, SFX) is resolved from **AWS S3 / Cloudinary** catalogs (`constants/itnavideoStockAssets.ts`, `AWS_BGM_TRACKS`).
- User-uploaded files are strictly isolated under `uploads/raw/{userId}/{category}/...` via `lib/assets/assetBoundary.ts`.
- Existing media helpers live in `services/media/mediaClipper.ts`.

