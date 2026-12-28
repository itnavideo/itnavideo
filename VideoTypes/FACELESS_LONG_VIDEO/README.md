# Faceless Video 16:9 (`FACELESS_LONG_VIDEO`)

Self-contained 16:9 widescreen Faceless Video rendering module (native Chromium/FFmpeg engine, zero Remotion dependencies).

## Folder Guide

| Folder / File | Responsibility |
| :--- | :--- |
| `VideoBuilder.tsx` | Main 16:9 Faceless Video composition entry point |
| `LayoutGallery.tsx` | Layout gallery & preview entry |
| `config/` | Video props/types (`videoConfig.ts`), design tokens (`designSystem.ts`, `facelessTokens.ts`), and asset registries |
| `engine/` | Native frame, sequence, spring, and interpolation primitives (`nativePrimitives.tsx`) |
| `hooks/` | Media resolver, strict font loader, and caption processor hooks |
| `audio/` | Voiceover, background music, auto-ducking, and local-only SFX (`AudioRenderer.tsx`) |
| `captions/` | Subtitle rendering (`videocaptions.tsx`) |
| `fonts/` | Supported font catalog (`fontCatalog.ts`) |
| `backgrounds/` | Background canvas, colors, and catalog |
| `animations/` | Visual effects (`videoeffects.tsx`) and `motion-kits/` |
| `scenes/` | `SceneRenderer.tsx` + all active 16:9 scene templates |
| `components/` | Reusable cards, charts, `graphics/`, `icons/`, and `infographics/` |
| `layers/` | `LayerRenderer.tsx`, `CanvasGraphicsLayer.tsx`, and `overlays/` |
| `helpers/` | Caption validation, media URL resolution, and transition timing (`transitionEngine.ts`) |

