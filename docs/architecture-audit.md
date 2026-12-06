# Itnavideo — Complete Architecture Audit & Migration Roadmap

> **Audit Mode**: Read-Only Inspection (no production files moved, renamed, or deleted).  
> **Scope**: `app/`, `components/`, `constants/`, `contracts/`, `docs/`, `gcp-renderer/`, `lib/`, `public/`, `remotion/`, `services/`, `scripts/`, `supabase/`.

---

## 1. Current Architecture Map

| Layer | Folder(s) | Current Role | Status |
| :--- | :--- | :--- | :--- |
| **Application & HTTP** | `app/` | Next.js App Router pages, studios, `app/api/**` handlers | Active (some planning orchestration inside API routes) |
| **UI & Studio Pickers** | `components/` | Dashboard studios, landing, UI primitives, `components/creative-assets/` | Active (separate definitions from `remotion/creative-assets/`) |
| **Pure Shared Contracts** | `contracts/` | Pure TypeScript composition & curated SVG ID contracts | Added (`contracts/index.ts`) |
| **Constants** | `constants/` | Stock asset catalogs and static constants | Active |
| **Business & AI Logic** | `services/` | 10 domain subfolders (`ai`, `billing`, `design`, `media`, `rateLimit`, `supabase`, `templates`, `typography`, `video-pipeline`, `vision`) | Active (overlaps with `lib/`) |
| **Infrastructure & Utils** | `lib/` | 33 subfolders (`aws`, `gcs`, `gcp-renderer`, `supabase`, `media`, `videos`, `captions`, `typography`, etc.) | Overloaded (mixes infra SDKs + domain helpers) |
| **Video Render Engine** | `remotion/` | `templates/`, `creative-assets/`, `entries/` (`lambda-9x16.tsx`, `cloudrun-16x9.tsx`), `index.tsx` | Active (ESLint boundary guarded) |
| **16:9 Cloud Run Worker** | `gcp-renderer/` | Isolated Docker worker (`render-worker.mjs`, `deploy-gcp-renderer.mjs`, `sync-s3-assets-to-gcs.mjs`) | Active (bundles `remotion/entries/cloudrun-16x9.tsx`) |
| **Automation & Ops** | `scripts/` | Deploy, asset sync, doc sync, and parity verification scripts | Active |
| **Database** | `supabase/` | PostgreSQL migrations & schema config | Protected (do not reorganize) |

---

## 2. Actual Dependency & Boundary Findings

- **Remotion Server/Next.js Leak Check**: Verified via `scripts/tests/verify-creative-assets-parity.mjs` and `eslint.config.mjs` (`no-restricted-imports` on `remotion/**/*.{ts,tsx}`):
  - **0** imports of `next/*`, `@/app/*`, `@/components/*`, `@/lib/aws/*`, `@/lib/supabase/*`, `@/lib/gcp-renderer/*`, `@aws-sdk/*`, or `@supabase/*` inside `remotion/`.
  - `remotion/` does import `import type` from `services/` and lightweight helpers from `lib/captions`, `lib/motion`, `lib/typography`, `lib/whiteboard`.
- **Creative Assets Split (`components/creative-assets/` vs `remotion/creative-assets/`)**:
  - `components/creative-assets/*.tsx` had **0** imports from `remotion/creative-assets` prior to `contracts/index.ts` wiring. Pickers (colors, fonts, captions, animations) currently maintain separate definitions from the Remotion renderers.
- **API Route Fragmentation (`app/api/videos/`)**:
  - Planning endpoints are split across multiple route folders (`plan`, `plan-ai-video`, `plan-book-summary`, `plan-faceless-video`, `ai-storyboard`, `subtitles`, `transcribe`, `jobs`, `jobs/status`, `jobs/cancel`).

---

## 3. Misplaced & Duplicated Folder Report

| Domain | In `services/` | In `lib/` | Risk / Notes |
| :--- | :--- | :--- | :--- |
| **Billing** | `services/billing/` | `lib/billing/` | Duplicate domain folder name |
| **Media** | `services/media/` | `lib/media/` | Duplicate domain folder name |
| **Supabase** | `services/supabase/` | `lib/supabase/` | Duplicate domain folder name |
| **Typography** | `services/typography/` | `lib/typography/` | Duplicate domain folder name |
| **Video Pipeline / Jobs** | `services/video-pipeline/` | `lib/videos/`, `lib/jobs/`, `lib/render/` | Business orchestration mixed with infra helpers |

---

## 4. Video-Type Inventory (`remotion/templates/` — 17 Named Folders + `shared/`)

| Template Folder | Files | Registered Composition ID | Target | Status |
| :--- | ---: | :--- | :--- | :--- |
| `AUTO_CAPTION_GENERATOR` | 1 | `AUTO-CAPTION-GENERATOR` (9:16) & `AUTO-CAPTION-GENERATOR-LANDSCAPE` (16:9) | AWS Lambda + GCP Cloud Run | **Active** |
| `COMPARE_EXPLAINER` | 2 | `COMPARE-EXPLAINER` | AWS Lambda (`9:16`) | **Active** |
| `LONG_VIDEO_PROMO` | 1 | `LONG-VIDEO-PROMO` | AWS Lambda (`9:16`) | **Active** |
| `WHITEBOARD_VIDEO` | 3 | `WHITEBOARD-VIDEO` | AWS Lambda (`9:16`) | **Active** |
| `LONG_VIDEO_CLIPS` | 1 | `LONG-VIDEO-CLIPS` | AWS Lambda (`9:16`) | **Active** |
| `FACELESS_SHORTS` | 40 | `FACELESS-SHORTS` | AWS Lambda (`9:16`) | **Active** |
| `SPLIT_SCREEN_EXPLAINER` | 1 | `SPLIT-SCREEN-EXPLAINER` | AWS Lambda (`9:16`) | **Active** |
| `AI_SHORTS_POLISHER` | 6 | `AI-SHORTS-POLISHER` | AWS Lambda (`9:16`) | **Active** |
| `FACELESS_VIDEO` | 1 | `FACELESS-VIDEO` | GCP Cloud Run (`16:9`) | **Active** (wrapper) |
| `FACELESS_LONG_VIDEO` | 80 | *(Used internally by `FACELESS_VIDEO`)* | GCP Cloud Run (`16:9`) | **Internal** (do not delete) |
| `IMAGE_TO_VIDEO_AI` | 1 | `IMAGE-TO-VIDEO-AI` | GCP Cloud Run (`16:9`) | **Active** |
| `BOOK_SUMMARY` | 2 | `BOOK-SUMMARY` | GCP Cloud Run (`16:9`) | **Active** |
| `AI_VIDEO_POLISHER` | 6 | `AI-VIDEO-POLISHER` | GCP Cloud Run (`16:9`) | **Active** |
| `AI_VIDEO_GENERATOR` | 1 | `AI-VIDEO-GENERATOR` | GCP Cloud Run (`16:9`) | **Active** |
| `SCREEN_RECORDING` | 1 | `SCREEN-RECORDING` | GCP Cloud Run (`16:9`) | **Active** |
| `LONG_VIDEO` | 1 | *(None — merged into `FACELESS-VIDEO`)* | — | **Legacy / Unused** |
| `AI_DIRECTOR_REEL` | 1 | *(None — 0 imports across repo)* | — | **Legacy / Unused** |
| `shared` | 2 | *(Shared template utilities)* | Both | **Shared** |

---

## 5. Creative Assets Ownership Report

- **Render Engine (`remotion/creative-assets/`)**:
  - `16x9/` & `9x16/` (motion graphic libraries), `captions/`, `text/`, `fonts/`, `backgrounds/`, `audio/`, `animations/`, `engine/`, `graphics/`, `shared/`.
  - `shared/icons/VectorIconRegistry.tsx` (**131 Lucide icons**) + `shared/graphics/curatedConnectorSvgs.ts` (**26 curated arrow/highlight SVGs**) + `shared/contracts.ts`.
- **UI Pickers (`components/creative-assets/`)**:
  - 16 components (`BackgroundMusic.tsx`, `SoundEffects.tsx`, `AudioDucking.tsx`, `VideoFontPicker.tsx`, `VideoBackgroundColorPicker.tsx`, `VideoCaptionStylePicker.tsx`, `SubtitleStylePicker.tsx`, `VideoAnimationPicker.tsx`, `KineticCaptionLiveRenderer.tsx`, `UniversalCaptionLiveRenderer.tsx`, `WhiteStairCaptionRenderer.tsx`, `ThreeDimensionalIcons.tsx`, `VideoNarrationInput.tsx`, `videoscenes.tsx`, `svg-library/SvgAssetPicker.tsx`).
  - Now re-exports `contracts/` via `components/creative-assets/index.ts`.
- **Media Binary Storage**:
  - **568 reusable assets** (`assets/reusable/*`) stored in AWS S3 (`9:16`) and mirrored in Google Cloud Storage `itnavideo-assets` (`16:9`). Not stored inside `remotion/creative-assets/` to keep bundles lean.

---

## 6. AWS & GCP Deployment Dependency Report

- **AWS Lambda (`9:16`)**:
  - Current deploy script: `scripts/deploy/remotion-lambda-deploy.mjs` (currently points to `remotion/index.tsx` for backward compatibility; `remotion/entries/lambda-9x16.tsx` is ready for isolated `9:16` deploys once Cloud Run `16:9` is live).
- **Google Cloud Run (`16:9` up to 5 min)**:
  - Isolated in `gcp-renderer/` (`Dockerfile`, `cloudbuild.yaml`, `render-worker.mjs`, `deploy-gcp-renderer.mjs`).
  - `gcp-renderer/Dockerfile` copies `remotion/`, `services/`, `lib/`, `constants/`, `public/`, `gcp-renderer/` and bundles `remotion/entries/cloudrun-16x9.tsx`.
  - `render-worker.mjs` automatically rewrites S3 reusable asset URLs to `https://storage.googleapis.com/itnavideo-assets/assets/reusable/`.

---

## 7. Target Folder Structure (Incremental Adoption)

```text
app/                    # Next.js routes & thin API handlers
components/             # UI primitives, studio shells, components/creative-assets/
contracts/              # Pure TS schemas, composition registry, creative-asset IDs
constants/              # Static stock catalogs & constants
services/
  ├── video-planner/    # Central orchestrator + per-type profiles (gradual)
  ├── ai/               # Transcription, scene planning, asset matching
  └── render-manager/   # AWS Lambda (9:16) vs GCP Cloud Run (16:9) routing
lib/
  ├── aws/              # S3 & Lambda SDK clients
  ├── gcs/ & gcp-renderer/ # GCS & Cloud Run job triggers
  ├── supabase/         # DB & Auth clients
  └── media/ & utils/   # Pure helpers
remotion/
  ├── entries/          # lambda-9x16.tsx & cloudrun-16x9.tsx
  ├── templates/        # 15 active compositions + shared/
  └── creative-assets/  # Motion, icons (131), curated SVGs (26), captions, scenes
gcp-renderer/           # Isolated Cloud Run Docker worker
supabase/               # Migrations (untouched)
scripts/                # Deploy, sync, and parity verification scripts
```

---

## 8. Files & Paths That Must NOT Be Moved (Protected Contracts)

- `compositionId` strings (`FACELESS-VIDEO`, `FACELESS-SHORTS`, `AUTO-CAPTION-GENERATOR`, etc.)
- `app/api/**` HTTP route URLs and request/response shapes
- `gcp-renderer/` location and `Dockerfile` `COPY` paths
- `supabase/migrations/` history and DB schemas
- `public/assets/**` and S3/GCS `assets/reusable/*` object paths
- Environment variable names (`GCP_RENDER_JOB_NAME`, `REMOTION_LAMBDA_*`, etc.)

---

## 9. Phased Migration Roadmap (With Risk Levels)

- **Phase 1 — Safe Cleanup & Guardrails (`LOW` Risk — Completed)**
  - ESLint boundary rule in `eslint.config.mjs`, pure `contracts/index.ts`, `verify-creative-assets-parity.mjs`.
- **Phase 2 — Creative Assets Centralization (`LOW–MEDIUM` Risk)**
  - Migrate one category at a time (e.g., background colors → fonts → captions → animations) so `components/creative-assets/` pickers read from `contracts/`/`remotion/creative-assets/` metadata.
  - **Verify**: Run `node scripts/tests/verify-creative-assets-parity.mjs` + preview in studio.
- **Phase 3 — Central Video Planner (`MEDIUM` Risk)**
  - Introduce `services/video-planner/` wrapping existing planners (`plan-faceless-video`, `plan-book-summary`, `plan-ai-video`) via thin adapters, starting with `facelessVideo`.
  - **Verify**: Run E2E upload → transcription → scene JSON trace.
- **Phase 4 — Remotion Shared Architecture (`MEDIUM` Risk)**
  - Apply the "Promotion Rule" (extract to `remotion/templates/shared/` only when 3+ templates share a scene/caption block).
  - **Verify**: Render still/smoke test on both `9:16` and `16:9`.
- **Phase 5 — AWS/GCP Bundle Optimization (`HIGH` Risk — Deploy Sensitive)**
  - Deploy `gcp-renderer` (`itnavideo-16x9-renderer` using `remotion/entries/cloudrun-16x9.tsx`), verify `16:9` render, then switch `scripts/deploy/remotion-lambda-deploy.mjs` to `remotion/entries/lambda-9x16.tsx`.
  - **Verify**: Live `9:16` Lambda render + live `16:9` Cloud Run render.
- **Phase 6 — Legacy Cleanup (`LOW` Risk — Last)**
  - Archive or remove `LONG_VIDEO` and `AI_DIRECTOR_REEL` only after confirming zero DB/job references.

