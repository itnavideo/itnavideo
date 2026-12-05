# VIDEO TYPES ERRORS & QUALITY AUDIT TRACKER (`VIDEO_TYPES_ERRORS.md`)

**Test Audio Source:** `"C:\Users\Akram Editor Studio\Downloads\Give me 15 Min, and I will improve your storytelling by 125%.mp3"` (`933.27s` / `15m 33s`, `48 kHz`, `81 kb/s`)  
**Test Fixtures (Trimmed):**
- `storytelling-90s.mp3` — 90-second clip for `9:16` shorts/reels
- `storytelling-300s.mp3` — 300-second (5-min) clip for `16:9` long-form videos
- `storytelling-45s.mp4` — 45-second 1280×720 MP4 with audio track for video-only studios (`LONG_VIDEO_CLIPS`, `SCREEN_RECORDING`)
- `fixture-card-a.png` & `fixture-card-b.png` — 1080×1080 test image fixtures

**Last Updated:** 2026-12-03

---

## Master Status Matrix

| # | Video Type (`mode`) | Composition ID | Aspect | Pipeline Status | Visual Quality | Key Issues Found & Status |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| 1 | `autoCaption` | `AUTO-CAPTION-GENERATOR` | `9:16` | **Passed** (`90.05s`, `7.95 MB`, `$0.016`) | **Good** | Fixed `ReferenceError: bgmUrl & bgmVolume is not defined` in `AUTO_CAPTION_GENERATOR/template.tsx`. |
| 1b | `autoCaption` | `AUTO-CAPTION-GENERATOR-LANDSCAPE` | `16:9` | **Passed** (`90.05s`, `7.34 MB`, `$0.017`) | **Good** | Fixed `COMPOSITION_TEMPLATE_MISMATCH` in `app/api/reels/jobs/route.ts` `validateBeforeRender`. |
| 2 | `youtubeSubtitleGenerator` | `AUTO-CAPTION-GENERATOR-LANDSCAPE` | `16:9` | **Passed** (`300.05s`, `16.45 MB`, `$0.048`) | **Good** | Crisp 16:9 subtitles verified on 5-min clip. |
| 3 | `longVideoPromo` | `LONG-VIDEO-PROMO` | `9:16` | **Passed** (`30.04s`, `8.71 MB`, `$0.044`) | **Fixed** | Fixed audio-only `<OffthreadVideo>` crash & replaced `"▶ Upload Promo Clip"` placeholder with `AUDIO HIGHLIGHT` waveform card. |
| 4 | `compare` | `comparisonImages` | `9:16` | **Passed** (`90.05s`, `16.81 MB`) | **Good** | Migrated dead `dhouh9idx` stickman URLs in `COMPARE_EXPLAINER/template.tsx` to AWS S3 (`assets/stickman/...`). Minor: header shows `LEFT`/`RIGHT` instead of `compareSubjectA`/`compareSubjectB`. |
| 5 | `whiteboardVideo` | `WHITEBOARD-VIDEO` | `9:16` | **Passed** (`90.05s`, `29.47 MB`, `$0.053`) | **Good** | Fixed audio `mediaType` inference in `route.ts` + `<OffthreadVideo>` guard in `WHITEBOARD_VIDEO/template.tsx`. |
| 6 | `longVideoClips` | `LONG-VIDEO-CLIPS` | `9:16` | **Passed** (`45.08s`, `3.86 MB`, `$0.016`) | **Needs Polish** | Fixed `effectiveScale is not defined` in `LONG_VIDEO_CLIPS/template.tsx`. Visual: center-bottom captions stacked 1 word per line (`SO / MANY / PEOPLE / SUCCEED`). |
| 7 | `facelessShorts` | `FACELESS-SHORTS` | `9:16` | **Passed** (`90.05s`, `32.32 MB`) | **Needs Fix** | Replaced 11 broken 133-byte S3 LFS pointers (`whoosh.wav`, etc.). Visual: `facelessMultiLayerEngine.ts` renders overlapping text & hardcoded `"01. Instant Hook & Context Alignment"` placeholder bullets. |
| 8 | `facelessVideo` | `FACELESS-VIDEO` | `16:9` | **Needs Re-test** | Pending | Fixed audio `mediaType` inference, `preRenderQualityAudit.ts` auto-dedupes consecutive duplicate headings instead of throwing `QUALITY_GATE_FAILED`, capped Lambda concurrency, and fixed UTF-16 encoding corruption in `lib/videos/jobs/constants.ts` + `helpers.ts` (render dispatch was completely broken). Re-render test required. |
| 9 | `aiVideoGenerator` | `AI-VIDEO-GENERATOR` | `16:9` | Pending re-test | Pending | Earlier run hit `Rate Exceeded`; concurrency now capped safely. |
| 10 | `imageToVideoAi` | `IMAGE-TO-VIDEO-AI` | `16:9` | Pending re-test | Pending | Earlier run hit `Rate Exceeded`; concurrency now capped safely. |
| 11 | `bookSummary` | `BOOK-SUMMARY` | `16:9` | Pending re-test | Pending | Needs 2-step `/api/reels/plan-book-summary` → `/api/reels/jobs` flow (wired in `e2e-runner.mjs`). |
| 12 | `splitScreenExplainer` | `SPLIT-SCREEN-EXPLAINER` | `9:16` | **Passed** (`90.05s`, `19.61 MB`, `$0.032`) | **Fixed** | Fixed `<Img src="...mp3">` crash & replaced `"Creator Video Feed"` placeholder with animated audio waveform + title card. Minor: top visual stayed static across 90s. |
| 13 | `aiVideoPolisher` | `AI-VIDEO-POLISHER` | `16:9` | Pending re-test | Pending | Fixed audio-only `<OffthreadVideo>` crash in `AI_VIDEO_POLISHER/template.tsx`. |
| 14 | `aiShortsPolisher` | `AI-SHORTS-POLISHER` | `9:16` | **Passed** (`90.05s`, `11.99 MB`) | **Needs Fix** | Fixed `activeKinetic is not defined` & audio-only `<OffthreadVideo>` crash. Visual: `KineticTypographyEngine` overlaps bottom fallback captions; static center title on audio-only. |
| 15 | `screenRecording` (16:9) | `SCREEN-RECORDING` | `16:9` | Pending re-test | Pending | Earlier run hit `Rate Exceeded`; concurrency now capped safely. |
| 15b | `screenRecording` (9:16) | `SCREEN-RECORDING-SHORTS` | `9:16` | **Passed** (`45.03s`, `2.02 MB`) | **Needs Polish** | Fixed `COMPOSITION_TEMPLATE_MISMATCH` in `route.ts`. Visual: uses default `"Screen Recording Tutorial"` title instead of passed `title`. |
| 16 | `audioClean` | `AUDIO-CLEAN-STUDIO` | `Audio` | **Passed** (`7.78s`, `89.45s` cleaned MP3) | **Good** | Fixed founder/email bypass in `app/api/audio-clean/route.ts` and verified NDJSON streaming output. |

---

## Global Infrastructure & Pipeline Root Causes Resolved (2026-12-03)

1. **Audio `mediaType` Misdetection (`app/api/reels/jobs/route.ts`)**
   - **Root Cause:** Omitted `body.mediaType` defaulted to `'video'`, breaking `facelessVideo`, `whiteboardVideo`, and `longVideoPromo` on `.wav`/`.mp3` uploads.
   - **Fix:** Inferred `mediaType = 'audio'` from `contentType` (`audio/*`) and audio file extensions.
2. **11 Broken 133-Byte Git LFS Pointers on AWS S3 (`remotionlambda-useast1-2zq6twaok1/assets/reusable/`)**
   - **Root Cause:** `whoosh.wav`, `boom.wav`, `chime.mp3`, `click.wav`, `ding.mp3`, `hit.mp3`, `pop.mp3`, `rise.wav`, and 3 background PNGs were 133-byte LFS pointers on S3, causing `ffprobe: Invalid data found when processing input` on Lambda.
   - **Fix:** Replaced all 11 files in S3 with their real binary assets from `public/assets/reusable/`.
3. **AWS Lambda Concurrency Quota (`ConcurrentExecutions: 10` in `us-east-1`)**
   - **Root Cause:** `REMOTION_LAMBDA_CONCURRENCY=6` spawned 7+ concurrent Lambdas per render, causing `Rate Exceeded` on retries/overlaps.
   - **Fix:** Capped `safeConcurrency` in `app/api/reels/jobs/route.ts` to `4` (short-form) and `5` (long-form).
4. **Dead `dhouh9idx` Stickman URLs (`COMPARE_EXPLAINER/template.tsx`)**
   - **Fix:** Migrated `STICKER_SETS` to verified AWS S3 `assets/stickman/` URLs.
5. **Template Runtime ReferenceErrors & Audio `<OffthreadVideo>` Crashes**
   - `AUTO_CAPTION_GENERATOR/template.tsx`: Destructured `bgmUrl` & `bgmVolume`.
   - `LONG_VIDEO_CLIPS/template.tsx`: Defined `effectiveScale = currentScale`.
   - `LONG_VIDEO_PROMO/template.tsx`, `SPLIT_SCREEN_EXPLAINER/template.tsx`, `AI_SHORTS_POLISHER/template.tsx`, `AI_VIDEO_POLISHER/template.tsx`, `WHITEBOARD_VIDEO/template.tsx`: Guarded `<OffthreadVideo>` / `<Img>` against audio URLs.
   - `AI_SHORTS_POLISHER/template.tsx`: Added missing `allKineticSegments` & `activeKinetic` computation.
6. **PostHog Production Fixes**
   - `services/ai/preRenderQualityAudit.ts`: Auto-heals consecutive duplicate headings & duplicate `statValue`s instead of throwing `QUALITY_GATE_FAILED`.
   - `app/api/reels/history/route.ts`: Guards non-UUID `userId` (e.g. `dev-user-001`) to prevent `500` PostgreSQL UUID cast errors.
