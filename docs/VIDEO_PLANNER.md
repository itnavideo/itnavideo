# Itnavideo — Central Video Planner (`services/video-planner/`)

A modular, single-source-of-truth video planning architecture for all Itnavideo video types, replacing fragmented per-type planners and legacy `/api/reels/*` naming with **`videos`**.

---

## 1. Core Design Principles

1. **AI Director = Intent Only (`aiDirector.ts`)**
   - Understands the story, emotion, pacing, and what each scene needs.
   - **Strict Rule:** Never generates real asset IDs, URLs, pixel coordinates, or timestamps.
2. **Employees = Domain Ownership (`employees/`)**
   - Each employee owns one complete responsibility across the video (where to place things + resolving real assets + returning exact timeline items).
   - Controlled by `profiles.ts` so each video type only activates the employees it needs.
3. **Creative Assets = Single Source of Truth (`remotion/creative-assets/`)**
   - `services/video-planner/` never maintains its own image, font, music, or SFX catalog.
   - All asset discovery and layout composition flow through `services/ai/creativeAssetsBridge.ts` and `remotion/creative-assets/`.
4. **Scene-by-Scene Processing + Scene Cache (`sceneCache.ts`)**
   - Global config is resolved once; each scene is planned and cached independently by a deterministic hash key.
   - Editing or retrying one scene does not re-plan the entire video.
5. **Quality Control Inspector (`qualityValidator.ts`)**
   - Runs pre-render checks (broken assets, duplicate images/layouts, text overflow, overlap, empty scenes, missing animations, transition timing).
   - Always applies **deterministic auto-heal first**; AI retry is reserved only for genuine creative mismatches.

---

## 2. Folder Structure

```text
services/video-planner/
├── index.ts                          # Central orchestrator: planVideo(VideoPlanRequest)
├── types.ts                          # Unified VideoMode, VideoBlueprint, EmployeeId, Telemetry
├── profiles.ts                       # Per-video-type employee activation & duration limits
├── aiDirector.ts                     # Stage 1: Pure semantic story & visual intent
├── sceneCache.ts                     # Per-scene deterministic cache
├── qualityValidator.ts               # Pre-render QC checks & deterministic auto-heal
└── employees/
    ├── transcriptEmployee.ts         # Word alignment & natural sentence-boundary timing
    ├── visualMediaEmployee.ts        # Photos & clips from Creative Assets / user uploads
    ├── graphicsEmployee.ts           # Stats, steps, comparisons, and icons
    ├── textEmployee.ts               # Headings, subheadings, bullets, and captions
    ├── audioEmployee.ts              # Music Employee (BGM + ducking) & SFX Employee
    └── layoutAndMotionEmployee.ts    # Creative Assets Bridge layout + camera motion/transitions
```

---

## 3. API Routes (`app/api/videos/`)

| Endpoint | Purpose | File |
| :--- | :--- | :--- |
| `POST /api/videos/plan` | Runs `planVideo()` and returns `VideoBlueprint` + telemetry | [app/api/videos/plan/route.ts](../../app/api/videos/plan/route.ts) |
| `POST /api/videos/jobs` | Canonical render job dispatcher | [app/api/videos/jobs/route.ts](../../app/api/videos/jobs/route.ts) |
| `GET /api/videos/jobs/status` | Render progress & status poller | [app/api/videos/jobs/status/route.ts](../../app/api/videos/jobs/status/route.ts) |
| `POST /api/videos/jobs/cancel` | Cancel active render job | [app/api/videos/jobs/cancel/route.ts](../../app/api/videos/jobs/cancel/route.ts) |
| `POST /api/videos/preview` | Preview plan generator | [app/api/videos/preview/route.ts](../../app/api/videos/preview/route.ts) |
| `GET/POST/DELETE /api/videos/history` | User render history | [app/api/videos/history/route.ts](../../app/api/videos/history/route.ts) |

> **Migration Status:**
> - All real route implementations (`jobs`, `jobs/status`, `jobs/cancel`, `jobs/presign`, `history`, `preview`, `transcribe`, `generate-metadata`, `subtitles/export`, `ai-storyboard`, `plan-*`) now live in `app/api/videos/`.
> - Dead 410 routes (`reels/plan`, `reels/plan-faceless-shorts`, `reels/jobs/worker`) have been removed.
> - Remaining files in `app/api/reels/` are thin re-export aliases to `app/api/videos/` for backward compatibility.
> - Frontend components and studios now call `/api/videos/*`.

---

## 4. Pipeline Flow

```text
Request (VideoPlanRequest)
  │
  ▼
[1] Video Type Profile (profiles.ts) ──► Decides active employees & max duration
  │
  ▼
[2] Transcript Employee              ──► Natural sentence timeline (deterministic timestamps)
  │
  ▼
[3] AI Director                      ──► Story beats, emotion, pacing, visual requirements
  │
  ▼
[4] Scene Cache Check                ──► Reuses unchanged scenes instantly
  │
  ▼
[5] Active Employees (Parallel/Batch)──► Visuals, Graphics, Text, Music, SFX, Layout & Motion
  │                                      (via Creative Assets Single Source of Truth)
  ▼
[6] Quality Validator                ──► Auto-heals overflow, duplicates, broken assets, timing
  │
  ▼
Output: VideoBlueprint + PlannerTelemetry
```
