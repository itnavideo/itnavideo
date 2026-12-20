# Third-Party Licenses & Render-Path Dependencies

This document lists every third-party dependency shipped or invoked in the Itnavideo render path (`services/native-renderer/`, `services/engine/`, `gcp-renderer/`, `aws-renderer/`), its license, and commercial-use status.

> [!NOTE]
> Verify your exact FFmpeg static build flags (`ffmpeg -buildconf`) inside your production container images (`gcp-renderer/Dockerfile` and `aws-renderer/Dockerfile`) before distributing binaries externally. Running FFmpeg as an external CLI process (not linking libav* into proprietary binaries) avoids viral GPL linking in SaaS server environments, but codec-specific patent/license terms still apply if you redistribute container images.

| Dependency | Version / Source | License Type | Commercial Use Allowed? | Notes & Flags |
| :--- | :--- | :--- | :--- | :--- |
| **Chromium** | Installed via Playwright (`playwright`) & Debian/Amazon Linux packages | **BSD-3-Clause** (Chromium) + various permissive/LGPL system libs | **Yes** | Headless browser used for deterministic frame rendering. |
| **Playwright** | `^1.63.0` (`playwright`) | **Apache-2.0** | **Yes** | Drives Chromium CDP `Page.captureScreenshot` in `renderNativeVideo.ts`. |
| **FFmpeg (`ffmpeg-static` / system `ffmpeg`)** | `^5.3.0` (`ffmpeg-static`), `^3.1.0` (`ffprobe-static`), Debian `apt` / Amazon Linux `dnf` `ffmpeg` | **LGPL v2.1+ or GPL v2+/v3+** (depends on build flags) | **Yes (SaaS execution)**; **Flagged if GPL build is redistributed** | Invoked as a separate CLI subprocess (`spawn('ffmpeg', ...)`). Uses **libx264** (GPL v2+ unless commercially licensed from VideoLAN/x264) for H.264 video encoding and **AAC** (FFmpeg native `aac` encoder, LGPL) for audio. **UNCLEAR / FLAG**: Check `ffmpeg-static` binary build (`--enable-gpl --enable-libx264`) if you ever ship desktop/on-prem containers to third parties. |
| **Three.js** | `^0.187.0` (`three`) + `@react-three/fiber` (`^9.8.2`) | **MIT** | **Yes** | Used for 3D globe/canvas scenes in `services/engine/three.tsx`. |
| **lottie-web** | `^5.13.0` (`lottie-web`) | **MIT** | **Yes** | Renders Lottie JSON animations in `services/engine/lottie.tsx`. |
| **esbuild** | Transitive / installed for native engine bundling | **MIT** | **Yes** | Bundles template React trees into IIFE JS for Playwright frame rendering. |
| **React & React DOM** | `^19.0.0` (`react`, `react-dom`) | **MIT** | **Yes** | UI and frame-driven scene tree rendering. |
| **GSAP** | **Not shipped** | N/A (Standard GSAP is no-charge commercial; Club plugins require paid license) | N/A | **Not currently in `package.json` or render path.** If added later, verify whether any Club GSAP plugins are used. |
| **Skia / CanvasKit** | **Not shipped directly** (Chromium ships Skia internally under BSD-3-Clause) | **BSD-3-Clause** (Chromium internal Skia) | **Yes** | No standalone `canvaskit-wasm` or `skia-canvas` npm package is shipped. |
| **Google Fonts** | Loaded at runtime via `https://fonts.googleapis.com/css2?...` (`services/engine/google-fonts.ts`) + `fonts-liberation` in Docker | **OFL-1.1 (SIL Open Font License)** / **Apache-2.0** (font-dependent) | **Yes** | **FLAG**: Most Google Fonts (Inter, Plus Jakarta Sans, Poppins, Montserrat, Kalam, Caveat, etc.) are OFL-1.1 or Apache-2.0, which allow commercial SaaS rendering. Verify individual custom/user-uploaded fonts separately. |
| **roughjs / rough-notation / d3-geo / topojson-client / culori** | Listed in `package.json` | **MIT** (`roughjs`, `rough-notation`, `culori`) / **ISC** (`d3-geo`, `topojson-client`) | **Yes** | Used by whiteboard/map/color scenes. |

---

## Cloudflare R2 Lifecycle Rules (Dashboard Reference)

Bucket: `itnavideo-media-assets` (Custom Domain: `https://media.itnavideo.com`)

1. **`uploads/` prefix**: Auto-delete objects after **2 days** (`172800` seconds); abort incomplete multipart uploads after **1 day** (`86400` seconds).
2. **`outputs/` prefix**: Auto-delete objects after **7 days** (`604800` seconds); abort incomplete multipart uploads after **1 day** (`86400` seconds).
3. **All other prefixes (`images/`, `assets/`, `sfx/`, `music/`)**: No expiration (permanent reusable platform assets).

