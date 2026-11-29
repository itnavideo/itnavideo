# CREATIVE ASSETS (`remotion/creative-assets/`)

Central programmable visual asset library and scene composition engine for all Itnavideo studios (`16:9` and `9:16`).

## Directory Structure

- **`engine/`**
  - `types.ts` — Studio-agnostic `CreativeAssetManifest`, `SceneCompositionRequest`, `SceneCompositionPlan`, `SlotTiming` (`startMs`, `enterDurationMs`, `exitMs`), and `AssetPaletteInput`.
  - `registry.ts` — `Map`-indexed central catalog keyed by `(aspectRatio + id)` for `O(1)` lookup and zero `16:9` / `9:16` collisions.
  - `composer.ts` — 4-stage AI selector (`filterSuitableAssets` → `rankAssets` → `composeSceneAssets` → `validateAndRepairScenePlan`).
- **`16x9/`**
  - `register16x9.ts` — `register16x9Assets()` helper (auto-stamps `aspectRatio: '16:9'`).
- **`9x16/`**
  - `register9x16.ts` — `register9x16Assets()` helper (auto-stamps `aspectRatio: '9:16'`).
- **`index.ts`** — Single public entry point importing all registered asset packs.

## Registered Packs

### 16:9 Faceless Video (`remotion/templates/FACELESS_LONG_VIDEO/components/`)
- **12 Main Headings** (`headings/registerHeadings.ts` & `headings/headingRegistry.ts`):
  `editorial-marker`, `mask-line-reveal`, `left-accent-bar`, `split-weight`, `outline-to-fill`, `numbered-chapter`, `bracket-frame`, `underline-draw`, `terminal-cursor`, `inverted-box`, `kinetic-skew`, `minimal-quote`
- **6 Supporting Subheadings** (`subheadings/registerSubheadings.ts` & `subheadings/subheadingRegistry.ts`):
  `clean-muted`, `eyebrow-pill`, `hairline-rule`, `lead-dash`, `monospace-tag`, `accent-dot`

### 9:16 Faceless Shorts (`remotion/templates/FACELESS_SHORTS/components/`)
- `registerShortsHeadingsToCreativeAssets.tsx`: `shorts-punch`, `shorts-box-hook`, `shorts-centered`

## Built-in Validation Rules (`validateAndRepairScenePlan`)
1. **Caption Safe-Zone**: Clamps elements above caption band (`y <= 840` in `16:9`, `y <= 1500` in `9:16`); automatically reclaims caption space when `captionsEnabled: false`.
2. **Overlap Detection**: Flags colliding bounding boxes across active slots.
3. **Max 1 Hero**: Demotes extra `hero` slots to `primary`.
4. **Max 2 Concurrent Animations**: Checks `[startMs, startMs + enterDurationMs]` and auto-staggers 3rd+ overlapping entrances.
5. **>= 30% Whitespace Budget**: Preserves breathing room by trimming secondary slots when occupancy exceeds 70%.
