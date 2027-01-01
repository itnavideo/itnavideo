# Visual Library Micro-Templates — Design, Motion & Technology Guidelines

This document defines the design, motion, technology, and engineering rules for all reusable Micro-Templates inside `Visual Library/engine/micro-templates/`. Micro-Templates are focused, high-retention video story beats (not full Canva-style posters) crafted to feel like work from top human video editors.

---

## 1. Advanced Technologies & Real End-to-End Wiring Rule (Mandatory)

All Micro-Templates and `Visual Library` scene renderers must actively leverage our advanced visual stack—and **every enabled technology must be genuinely implemented, connected, wired end-to-end, and actively rendered in generated videos**, never merely named, configured, stubbed, or left unconnected:

1. **HTML5 Canvas 2D (`MicroTemplateCanvasLayer.tsx` + `canvas2dPrimitives.ts`)**:
   - Deterministic radial spotlights, subtle editorial micro-grids, ambient floating particles, and synced audio waveforms (`drawCanvasBackgroundTexture`, `drawCanvasParticles`, `drawCanvasWaveform`).
2. **Three.js / WebGL (`LazyThreeSceneCanvas` + `threePresets.ts`)**:
   - Opt-in 3D perspective depth, camera orbit, and 3D card/device showcases driven deterministically by `timeSeconds`, with a clean CSS 3D-perspective fallback when WebGL is unavailable.
3. **Deterministic Motion Timeline (`createMotionTimeline`, `easeValue`, `seek(timeSeconds)`)**:
   - Frame-identical GSAP-compatible ease curves and staggered timelines across live browser previews and headless server renders.
4. **SVG Motion & Frameless Alpha Primitives (`svgMotionPrimitives.ts`, `alphaImagePrimitives.ts`)**:
   - Animated SVG stroke draws (`computeWhiteboardStrokeProps`, `buildCalloutArrowPath`) and frameless transparent PNG/SVG overlays (`evaluateAlphaImageStyle`).
5. **Skia + FFmpeg Server Assembly (`skiaOverlayRenderer.ts`, `serverRenderPipeline.ts`)**:
   - Deterministic server-side PNG overlay rendering and FFmpeg video assembly for `16:9` and `9:16` exports.

> **Enforcement Rule**: Never add a config flag, preset name, or prop without wiring it into actual rendering and `Main Pipeline` (`resolveApprovedMicroTemplateForBeat` / `MainPipelineVisualContext`). When adapting permissively licensed (MIT/Apache-2.0) open-source motion or Canvas/SVG primitives, extract **only** the minimal required code, remove all extra bloat/dependencies, and wire them deterministically via `seek(timeSeconds)`.

---

## 1A. Dynamic User Content, Voiceover Timestamps & Dashboard Overrides (Mandatory)

- **Zero Blind Default Copy-Paste**: Never leave hardcoded sample preview text, numbers, or placeholder items behind when a user provides script/audio content. Always extract the user's real points, steps, stats, comparisons, or phrases via `extractDynamicItemsFromText` (`contentExtractor.ts`) and `items`.
- **Voiceover Timestamp-Driven Sync**: Drive item reveals, highlights, and beat transitions from spoken voiceover timestamps (`itemTimestampsSec` / `wordTimestamps` relative to `beatStartSec`) via `resolveItemRevealTimes` rather than revealing everything at once or ignoring spoken timing.
- **Dynamic Item Count (Expand or Reduce)**: Never lock multi-item, step, tile, checklist, ranking, or comparison templates to a fixed count (such as always 3 items). Dynamically expand (4, 5, 6+ items) or reduce (1–2 items) to match the user's actual content across `16:9` and `9:16`.
- **Honor User Dashboard Selections**: Respect user-selected background colors (including white/light backgrounds via `isHexColorDark` automatic text/border/Canvas contrast adaptation), `fontFamily`, `scale`, and studio controls (`respectUserTheme`).

---

## 2. High Variety / No Fixed Cap Across Every Video Category

- **No Artificial Limits**: There is **no fixed or capped limit** on the number of micro-templates or variations per visual category.
- **Rich Variety Across All Categories**: Every visual component type used in videos—headings, callouts, comparison beats, stats/metrics, checklists/steps, cards, quotes, badges, and visual accents—should have multiple distinct, high-craft variations so repeat video generations stay fresh without boring repetition.
- **Zero Low-Effort Clones**: Every new variation must bring a genuinely distinct visual mechanic, layout structure, or motion rhythm (not a trivial color swap of an existing template).

---

## 3. Natural, Topic-Appropriate Colors (Never Force Website Brand Colors)

- **Topic-First Palettes**: Every Micro-Template must default to natural, domain-appropriate colors that match the subject matter rather than forcing the platform's own website brand colors (`#EA580C`, etc.).
  - Example (`hero-stat-reveal` for money, revenue, or salary stats): neutral dark charcoal (`#111315`), crisp off-white text (`#F8FAFC`), and refined green accent (`#22C55E`) reserved for the money icon/detail.
- **Full Customizability**: Define each template's defaults in `defaultColors` inside `microTemplateRegistry.ts`, while always allowing `backgroundColor`, `textColor`, `accentColor`, `fontFamily`, `scale`, and text overrides from `/dashboard/micro-templates` and `Main Pipeline`.

---

## 3. Zero On-Screen Technical Tags or `SFX:` Labels

- **Strictly Internal Audio Metadata**: Never render `SFX: ...` labels, sound-cue badges, or technical debug tags anywhere inside the video canvas/frame (corners or center).
- **Clean Frame Rule**: `sfxHint` (`ding`, `pop`, `whoosh`, `hit`, `none`) exists solely as internal audio-routing metadata for sound design and timeline assembly—never as visible pixels in the video.

---

## 4. Creator-Grade Typography & Kinetic Motion (No Basic/Flat Text)

- **Strong Display Hierarchy**: Never use flat, default-weight, unstyled text. Display headlines must use intentional weight (`800`–`900` for bold statements, or deliberate `300` vs `900` split-weight contrast), tight negative letter-spacing (`-0.025em` to `-0.03em`), and compact line-height (`1.05`–`1.14`).
- **Intentional Keyword Emphasis**: Break up uniform lines by emphasizing the focal word or phrase via accent color contrast, slanted highlighter tape sweeps, inverted contrast boxes, or weight contrast.
- **Animate Values, Not Just Pop-Ins**: Numeric hero stats should count up smoothly from `0` to the target number using an ease-out curve (e.g., `power3.out`) with a subtle settle pulse upon landing.
- **No Horizontal Digit Jitter**: Always apply `fontVariantNumeric: 'tabular-nums'` to animated numbers and support clean prefixes/suffixes (`$`, `₹`, `+`, `K`, `X`, `%`).
- **Expressive Staggered Motion**: Give headings, focal highlights, icons, and optional sublabels staggered ease-out entrances or clip/sweep reveals (`seek(timeSeconds)`) so every beat feels editor-crafted.
- **Keep Badges & Unspoken Subheadings Optional**: Eyebrow/growth pill badges and unspoken supporting subheadings should be optional and off by default when a clean, focused beat is stronger without extra filler text.

---

## 5. Frameless Transparent (Alpha-Channel) Media

- **Zero Unwanted Framing**: Transparent PNG/SVG icons and overlays must render cleanly with **no** unwanted borders, boxes, cards, backgrounds, or drop shadows—preserving true alpha transparency.
- **Flexible Sizing & Motion**: Use `evaluateAlphaImageStyle` from `../core/alphaImagePrimitives` so transparent images support flexible scaling, positioning, and smooth motion across scenes.

---

## 6. Dual Aspect Ratio, Deterministic Seeking & Review Workflow

- **Both `16:9` and `9:16`**: Every Micro-Template must frame cleanly in both widescreen (`16:9`) and vertical (`9:16`) layouts without clipping or awkward whitespace.
- **Deterministic Timeline (`seek(timeSeconds)`)**: All animations must be driven purely by `timeSeconds` and `durationSeconds` via `createMotionTimeline`, `easeValue`, Canvas 2D, and opt-in Three.js so browser previews and cloud renders produce frame-identical output.
- **Draft-First Review on `localhost`**:
  1. New or updated templates start with `status: 'draft'` in `microTemplateRegistry.ts`.
  2. Visually inspect and tune timing, typography, scale, and colors on `/dashboard/micro-templates`.
  3. Only mark a template `status: 'approved'` after passing reverse-engineering & quality checks across `16:9` and `9:16`.

---

## 7. Reference Files

- `types.ts` — `MicroTemplateDefinition` and `MicroTemplateRenderProps` contracts
- `microTemplateRegistry.ts` — Template registry, `defaultColors`, `status`, and `resolveApprovedMicroTemplateForBeat`
- `MicroTemplateCanvasLayer.tsx` — Deterministic Canvas 2D backdrop, particle, and waveform renderer
- `MicroTemplateRenderer.tsx` — Deterministic renderer connected to `MainPipelineVisualContext`, Canvas 2D, and opt-in Three.js
- `app/dashboard/micro-templates/MicroTemplatesPreviewClient.tsx` — Live `localhost` preview & tuning studio
