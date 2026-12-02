# Itnavideo — Open Issues, Errors & Missing Features

> **Living tracker.** Only **open** items live here. When an item is fixed, **delete it from this file**.
> Keep entries specific: what's wrong, where (file + line), and the suggested fix.

---

## 🔴 Errors — Must Fix

### E1 — Typecheck not verified (shell broken)
- **Action:** Run `npm run typecheck` and fix any errors reported, then delete this entry.
- **Highest-risk files from recent changes:**
  - `remotion/templates/AI_VIDEO_GENERATOR/template.tsx` — new `calculateMetadata` block
  - `remotion/index.tsx` — `require()` inside TSX for conditional LibraryPreview
  - All 6 Remotion templates with new `BrandWatermark` + `watermark` prop
  - `app/api/reels/jobs/route.ts` — `requestedCreditUnits` now reassigned (confirm `let` not `const`)
  - 11 page clients with `FeaturePaywall` + `isFeatureLockedForUser` imports
  - All studios with `StudioStepper` import — check for missing `Check` icon import conflicts
  - `components/dashboard/CompareExplainerStudio.tsx` — now 5 steps, preview at step 5 not 4

---

## 🟠 Missing — Needs Manual Action

### M1 — Compare Explainer: stickman characters on Cloudinary, not S3
- **File:** `remotion/templates/COMPARE_EXPLAINER/template.tsx`
- **What:** All 16 stickman presenter poses are direct Cloudinary CDN URLs. If Cloudinary is slow during Lambda render, characters appear broken. All other Remotion assets are on S3.
- **Fix:** After generating new character poses (ChatGPT), upload to S3 (`remotionlambda-useast1-2zq6twaok1`) and swap URLs in the template character map.

### M2 — S3 designed SVG illustration library not populated
- **What:** `services/ai/svgLibrary.ts` and `resolveSvgFromMasterCatalog` prefer S3-hosted SVGs but no `.svg` files are uploaded/indexed. Procedural fallback renders in the meantime.
- **Fix:** Upload designed `.svg` files to S3, run `npm run assets:index`.

### M3 — Homepage demo video placeholder (upload when ready)
- **File:** `components/landing/HomepageDemoVideo.tsx`
- **Fix:** Set `DEMO_VIDEO_URL` and `DEMO_POSTER_URL` constants once you upload the video to Cloudinary.

### M4 — "How it works" tutorial video placeholder (upload when ready)
- **File:** `components/landing/HowItWorksVideo.tsx`
- **Fix:** Set `HOW_IT_WORKS_VIDEO_URL` once you record + upload the walkthrough video.

### M5 — CloudWatch alarms not configured for Lambda failures
- **Fix:** Add CloudWatch metric filter on Lambda error logs with an SNS alarm. ~$0.10/month.

### M6 — Lambda + Cloud Run not auto-updated on deploy
- **What:** After every code change, `npm run reel:lambda:deploy` must be manually re-run and the new `REMOTION_LAMBDA_FUNCTION_NAME` manually updated in Cloud Run.
- **Fix:** Add a `deploy:all` script that runs both and updates Cloud Run env vars automatically.

### M7 — S3 CORS not automated on fresh bucket
- **What:** `npm run aws:s3:cors` must be run manually after creating a new bucket. On fresh deployment, all browser uploads fail.
- **Fix:** Add to deployment checklist or call from the deploy script.

---

## 🟡 Open Decisions

### OD1 — Free trial (`free-signup-credit`) scope
- **Decision:** Should `free-signup-credit` trial users access paid features, or stay locked to only Auto Captions + YouTube Subtitles?
- **Current behavior:** Trial = locked. Change `isFreeTierUser` in `lib/billing/freeTierAccess.ts` if you want trial users to try paid features.

### OD2 — `removeAiWatermark` toggle: should it be paid-only?
- **What:** `WatermarkRemoverToggle` in `FacelessShortsStudio` and `AiShortsPolisherStudio` lets any user remove 3rd-party AI watermarks from source media. Not plan-gated.
- **Fix (if paid-only):** Add `locked` prop to `WatermarkRemoverToggle`, pass `locked={isFreeTierUser(billingEntitlement)}`.

### OD3 — Long Video Clips source duration: 2h vs 3h
- **What:** Docs say 2h. Some UI references say 3h. Confirm canonical limit and reconcile docs + jobs route constant.

### OD4 — Book Summary: YouTube chapter timestamps claimed in docs but not confirmed in code
- **File:** `docs/video-types/book-summary.md` §1 Features
- **What:** Docs claim auto-generated YouTube chapter timestamps. No corresponding service was found.
- **Fix:** Verify or remove the claim from docs.

### OD5 — `FACELESS_IMAGE_VISUALS_ENABLED` marked "temporary"
- **File:** `remotion/templates/FACELESS_SHORTS/template.tsx` line ~86
- **What:** Comment says "Temporary editorial setting." Value is `true`. Remove the "Temporary" comment if permanent.

### OD6 — Compare Explainer composition ID `comparisonImages` vs other UPPER-CASE-HYPHEN IDs
- **What:** Naming inconsistency. All compositions use `UPPER-CASE-HYPHEN`. Compare uses `comparisonImages`. Works but confusing.
- **Fix:** Migrate to `COMPARE-EXPLAINER` composition ID or document exception.

### OD7 — Compare Explainer now has 5 steps — step content (Subjects, Character) not yet separated
- **What:** `COMPARE_STEPS` was updated to 5 entries but the studio JSX still shows all subject/character content inside the original Step 1 and Step 3. Step 2 (Subjects) and Step 4 (Character) are new step numbers with no dedicated content blocks yet.
- **Fix:** Add `{currentStep === 2 && ...}` and `{currentStep === 4 && ...}` content blocks in `CompareExplainerStudio.tsx`, moving the subjects upload and character picker into their own steps.

### OD8 — LongVideoClips now has 3 steps — Step 2 "Settings" needs content split from Step 1
- **What:** `CLIPS_STEPS` was updated to 3 entries but content that was at Step 2 (Music) and Step 3 (Style) in the old 4-step flow is not yet reorganized into the new Step 2 "Settings" and Step 3 "Preview".
- **Fix:** Reorganize `LongVideoClipsStudio.tsx` step content to match new 3-step structure.

### OD9 — YouTubeSubtitles now 3 steps — Step 2 "Style" combines Music + Subtitle settings
- **What:** Step 2 now shows subtitle style + BGM picker combined (was separate steps). UX should confirm this combination works or split into 3-step like before but without the "Music" label.
- **Fix:** Review Step 2 content in `YoutubeSubtitlesStudio.tsx` and ensure the Music picker + Subtitle picker are both accessible in one clean step.

---

## 🔍 Deep Frontend & Backend Audit Findings (2026-12-02)

### 🔴 Critical & High Severity

#### A3 — Unsanitized CMS HTML Rendering / Stored XSS Risk (High)
- **File:** `app/p/[slug]/page.tsx` (line 82)
- **What:** Renders `dangerouslySetInnerHTML={{ __html: page.content || '' }}` directly without `sanitizeCmsHtml(...)` (whereas `app/blog/[slug]/page.tsx:375` properly sanitizes).
- **Impact:** Any unsafe `<script>` or inline event handler stored in CMS `pages.content` executes in visitors' browsers.

#### A4 — Unnecessary `dangerouslySetInnerHTML` on Heading (Medium–High)
- **File:** `app/video-types/page.tsx` (line 692)
- **What:** Renders `<h3 dangerouslySetInnerHTML={{ __html: title }} />` instead of standard JSX `{title}`.
- **Impact:** Unnecessary XSS surface and potential HTML entity rendering issues.

#### A5 — Wrong Studio Name in YouTube Subtitles Header (High UX Bug)
- **File:** `components/dashboard/subpages/YoutubeSubtitlesPageClient.tsx` (line 485)
- **What:** `<StudioHeader studioName="Auto Caption Generator" ... />` is hardcoded on `/dashboard/youtube-subtitles` instead of `"YouTube Subtitles Generator"`.
- **Impact:** Users see the wrong studio name in the top navigation bar.

---

### 🟠 Medium Severity

#### A6 — Hardcoded `http://localhost:3333` Link in Production UI
- **File:** `app/dashboard/components-library/ComponentsLibraryClient.tsx` (line 109)
- **What:** Contains a hardcoded `href="http://localhost:3333"` link.
- **Impact:** Broken link in production.

#### A7 — Image-to-Video AI Hard-Blocks Audio > 5 Minutes Instead of Window Selection
- **File:** `components/dashboard/subpages/ImageToVideoPageClient.tsx` (line 383)
- **What:** Blocks audio > 300s with `alert(...)` instead of opening `DurationWindowModal` + 50-minute upload policy.
- **Impact:** Violates the universal 50-minute upload + 5-minute window rule.

#### A8 — Blocking Browser `alert()` Dialogs Across Studios
- **Files:** `components/dashboard/subpages/*.tsx` (20+ calls), `components/dashboard/ImageToVideoStudio.tsx` (lines 470, 525), `components/render/InteractiveRenderEngine.tsx` (line 271), `app/admin/feedback/page.tsx` (line 122)
- **What:** Uses blocking `window.alert()` instead of non-blocking `toast.error()` / inline banners.
- **Impact:** Freezes browser tab interaction and degrades mobile UX.

#### A9 — Duplicated Admin Auth Helper Across 3 Admin Routes
- **Files:** `app/api/admin/free-tier/route.ts`, `app/api/admin/creator-invites/route.ts`, `app/api/admin/platform-overview/route.ts`
- **What:** Each defines a local `isAuthorized()` instead of importing `isAdminRequestAuthorized()` from `lib/admin/auth.ts`.
- **Impact:** Duplicated auth logic across admin endpoints.

---

### 🟡 Low Severity

#### A10 — TypeScript Suppression (`@ts-ignore`)
- **File:** `components/auth/AuthShell.tsx` (line 76)
- **What:** Uses `// @ts-ignore` instead of proper typing.

#### A11 — Leftover Debug `console.log`
- **File:** `app/admin/blog/new/page.tsx` (line 83)
- **What:** Logs `[BLOG] SQL hint:` to the browser console.

#### A12 — Legacy Route Pending Alignment
- **Location:** `app/dashboard/components-library/`
- **What:** Pending migration to `/dashboard/creative-assets/` to match `remotion/creative-assets/` (logged in `IMPLEMENT_SOON.md`).
