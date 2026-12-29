# ItnaVideo — Whiteboard Video Studio (9:16) Architecture Audit & Independent AI Review Brief

> **Companion Code Package:** `WHITEBOARD_VIDEO_COMPLETE_CODE_PACKAGE.md` (`357.8 KB`, `19` source files)
> **Scope:** Strictly `9:16` Vertical Portrait (`1080×1920`, `30 FPS`).
> **Purpose:** Complete engineering audit, data-flow documentation, long-form JSON scaling architecture, prioritized issue list, and independent review questions for ChatGPT / Gemini.

---

## Deliverable 1: Complete Frontend & Backend Code Audit

### 1.1 User-Facing Frontend Controls (`WhiteboardStudio.tsx` & `WhiteboardVideoPageClient.tsx`)
| Control / Setting | Frontend File | Passed to `/api/videos/jobs`? | Actually Used by Backend / Renderer? | Status |
| :--- | :--- | :--- | :--- | :--- |
| Voiceover Audio File | `WhiteboardStudio.tsx` | Yes (`mediaKey`, `sourceAudioUrl`) | Yes (transcription + audio track) | Connected |
| Topic Title | `WhiteboardStudio.tsx` | Yes (`topicTitle`) | Yes (`wbPlan.title` fallback) | Connected |
| Editorial Transcript | `WhiteboardStudio.tsx` | Yes (`editorialTranscript`, `editedTranscript`) | Partially (passed to `planWhiteboardVideo`, which is bypassed when `body.plan` is sent!) | **Broken by `body.plan` bypass** |
| Font Personality (12 handwriting fonts) | `WhiteboardStudio.tsx` / `whiteboardCatalog.ts` | Yes (`fontPersonality`) | Yes (`getWhiteboardFont(fontPersonality)` in `DynamicWhiteboardSceneDirector.tsx`), **16 Google Fonts eagerly loaded at module init** | Connected (Inefficient) |
| Marker Color (`auto`, `charcoal`, `blue`, `crimson`, `emerald`, `amber`) | `WhiteboardStudio.tsx` | Yes (`markerColor`) | Passed to `VideoBuilder.tsx`, used selectively | Partial |
| Hand Drawing Style (`right`, `left`, `none`) | `WhiteboardStudio.tsx` | Yes (`handStyle`, `showHand`) | Yes (`WhiteboardHand` in `DynamicWhiteboardSceneDirector.tsx`) | Connected |
| Visual Theme (`educational`, etc.) | `WhiteboardStudio.tsx` | Yes (`visualTheme`) | Yes (`VideoVisualThemeProvider`) | Connected |
| Background Music (`bgmTrackId`, `bgmVolume`, `customBgmFile`) | `WhiteboardStudio.tsx` / `WhiteboardVideoPageClient.tsx` | Yes (`bgmTrackId`, `bgmVolume`, `customBgmUrl`) | **BUG:** `onCustomBgmFileSelect` not destructured in `WhiteboardStudio.tsx`; `jobs/route.ts` falls back to deleted `assets/reusable/music/parasail-silent-partner.mp3` | **Broken / Failing** |
| Sound Effects (`enableSfx`) | `WhiteboardStudio.tsx` | Yes (`enableSfx`) | **BUG:** `VideoBuilder.tsx` hardcodes deleted `assets/reusable/sound-effects/swipe-right.wav` instead of `public/assets/sound-effects/` | **Broken** |
| Remove AI Watermark | `WhiteboardVideoPageClient.tsx` | Yes (`removeAiWatermark`) | Yes (entitlement + `BrandWatermark`) | Connected |
| Client Scene Beats (`generatedScenes`) | `WhiteboardStudio.tsx` | Yes (`plan: { title, scenes, durationSeconds }`) | **CRITICAL BUG:** Client sends naive regex-split 8-scene stub as `body.plan`, causing `jobs/route.ts` to skip `planWhiteboardVideo()` completely | **Critical Bypass** |
| Unused Drawers/Modals (`WhiteboardEditableWorkspace`, `WhiteboardPreviewModal`, `WhiteboardDrawingPickerModal`, `WhiteboardFontDrawer`, `WhiteboardMarkerDrawer`, `WhiteboardHandDrawer`, `WhiteboardMusicDrawer`) | `components/dashboard/whiteboard/` | Not mounted in `WhiteboardStudio.tsx` | N/A | **Dead/Duplicate UI** |

### 1.2 Handwriting Font Pipeline Audit
- **Catalog:** `WHITEBOARD_FONTS_CATALOG` (`video-components/9x16/whiteboardCatalog.ts`) defines 12 fonts (`balsamiq` default, `permanent-marker`, `kids-hand`, `comic-neue`, `caveat`, `kalam`, `architect`, `handlee`, `shadows`, `schoolbell`, `indie-flower`, `comic-relief`).
- **Renderer Loading:** `DynamicWhiteboardSceneDirector.tsx` calls `createGoogleFontLoader(...)` for **13 Google Fonts** at module top-level, plus `VideoBuilder.tsx` loads 3 more (`Kalam`, `PlusJakartaSans`, `Inter`). Every render job triggers 16 Google Font loads regardless of which 1 font the user picked, and relies on external Google Fonts network requests inside Chromium.
- **Minor Mapping Mismatch:** `WHITEBOARD_FONTS_CATALOG` defines `comic-relief` with `cssFamily: "'Comic Neue', cursive, sans-serif"`, whereas `DynamicWhiteboardSceneDirector.tsx` loads `ComicRelief` separately.

---

## Deliverable 3: Architecture & Data-Flow Documentation

```mermaid
flowchart TD
    User["User Uploads Audio (9:16 WhiteboardStudio)"] -->|transcribeViaMainPipeline| TranscribeAPI["/api/videos/transcribe (Groq Whisper)"]
    TranscribeAPI -->|transcript| StudioUI["WhiteboardStudio.tsx"]
    StudioUI -->|Naive regex split, max 8 scenes, emoji placeholders| ClientPlan["generatedScenes (body.plan)"]
    User -->|Clicks Create Whiteboard Video| PageClient["WhiteboardVideoPageClient.tsx"]
    PageClient -->|POST /api/videos/jobs with body.plan| JobsAPI["/api/videos/jobs/route.ts"]
    JobsAPI -->|body.plan is truthy -> SKIPS planWhiteboardVideo!| Props["WHITEBOARD-VIDEO inputProps"]
    JobsAPI -.->|Bypassed!| AIPlanner["services/ai/whiteboardPlanner.ts (Groq Qwen / Gemini)"]
    Props -->|AWS Lambda 9:16| VideoBuilder["VideoTypes/WHITEBOARD_VIDEO/VideoBuilder.tsx"]
    VideoBuilder -->|scenes[]| Director["DynamicWhiteboardSceneDirector.tsx (1080x1920)"]
    PageClient -->|Polls every 3s WITHOUT bucketName| StatusAPI["/api/videos/jobs/status"]
```

---

## Deliverable 4: Identified Bugs, Architectural Mistakes & Limitations

### Critical (Must Fix Immediately)
1. **Frontend Bypasses AI `planWhiteboardVideo()` Completely**
   - **What is wrong:** `WhiteboardStudio.tsx` generates a naive client-side `generatedScenes` array (splitting transcript on punctuation, slicing `.slice(0, 8)`, dividing duration equally, assigning hardcoded emoji/icons by `idx % 6`) and passes it to `onGenerate(generatedScenes)`. `WhiteboardVideoPageClient.tsx` sends this as `body.plan`, and `app/api/videos/jobs/route.ts` (line 2527) executes `(isRecord(body.plan) ? body.plan : null) || await planWhiteboardVideo(...)` — skipping the AI Director completely.
   - **Why & Where:** `WhiteboardStudio.tsx` (lines 305–360, 1344), `WhiteboardVideoPageClient.tsx` (lines 235–239), `app/api/videos/jobs/route.ts` (line 2527).
   - **Impact:** Users never get AI-planned whiteboard archetypes (`split_comparison`, `stat_callout`, `step_ladder`, `hub_spoke`, `chart_scene`), word-level Whisper timing sync, or semantic drawing selection — every video is capped at 8 naive evenly-timed beats.
   - **Recommended Solution:** Remove automatic `body.plan` generation from `onGenerate`; either call a dedicated `/api/videos/plan-whiteboard` endpoint in Step 3/4 (just like Faceless Video's `/api/videos/plan-faceless-video`) or omit `body.plan` unless the user explicitly edited scenes in an editor.
   - **Verification:** Submit a 45s audio file, verify `[WHITEBOARD_PLANNER]` logs `source: 'groq-qwen'` (not `'client-plan'`), and inspect rendered scenes for word-synced timestamps and varied archetypes.

2. **Deleted Default BGM & Legacy SFX Paths Cause Render Failures**
   - **What is wrong:** `app/api/videos/jobs/route.ts` (line 2570) falls back to `'assets/reusable/music/parasail-silent-partner.mp3'` (deleted from R2/S3, confirmed in PostHog `video_render_failed` at `2026-12-28T20:11:41Z`), and `VideoBuilder.tsx` (line 1277) hardcodes `assets/reusable/sound-effects/swipe-right.wav` instead of our new `public/assets/sound-effects/` local catalog.
   - **Impact:** Any Whiteboard render without a custom BGM upload fails at audio muxing (`No such file or directory`).
   - **Recommended Solution:** Apply the same clean BGM policy as Faceless Video (custom upload or `undefined`/muted, never deleted `assets/reusable/music/*`), and route Whiteboard SFX through `services/ai/localSfxCatalog.ts` (`/assets/sound-effects/...`).
   - **Verification:** Render a Whiteboard MP4 with BGM disabled and with custom uploaded BGM; confirm `ffprobe` shows valid `1080×1920` video + `48kHz` AAC audio.

3. **Status Polling Missing `bucketName` + No In-Flight Lock**
   - **What is wrong:** `WhiteboardVideoPageClient.tsx` (line 113) polls `/api/videos/jobs/status?renderId=${jobStatus.renderId}` **without `bucketName`**, while `app/api/videos/jobs/status/route.ts` (line 24) returns HTTP `400` if `bucketName` is empty and `REMOTION_LAMBDA_BUCKET_NAME` is unset. Also uses `setInterval` without an in-flight request guard.
   - **Impact:** Status polling can fail with 400 or overlap requests on slow connections.
   - **Recommended Solution:** Pass `bucketName` (from `jobPayload.bucketName`) and `userId`, and use an in-flight lock + recursive `setTimeout` with retry recovery.

### High (Major Impact on Reliability or Output Quality)
4. **Hard 90-Second / 8-Scene Caps Block Long-Form Whiteboard Videos**
   - **Where:** `WhiteboardStudio.tsx` (`Math.min(90, ...)`, `lines.slice(0, 8)`), `WhiteboardVideoPageClient.tsx` (`Math.min(90, ...)`), `VideoBuilder.tsx` (`Math.min(90, ...)`), and `whiteboardPlanner.ts` (`wordIndexSummary.slice(0, 3000)`).
   - **Impact:** Any narration over 90s or >8 sentences is truncated; long-form (>5 min) whiteboard videos cannot be planned in a single prompt.
   - **Recommended Solution:** Implement chunked hierarchical planning (see Deliverable 5) and remove arbitrary `.slice(0, 8)` / `3000`-char prompt truncation.

5. **Disconnected `customBgmFile` Prop in `WhiteboardStudio.tsx`**
   - **Where:** `WhiteboardVideoPageClient.tsx` passes `customBgmFile` and `onCustomBgmFileSelect` to `WhiteboardStudio`, but `WhiteboardStudio.tsx` does not destructure or call `onCustomBgmFileSelect` in its props!
   - **Impact:** Custom BGM uploaded inside `WhiteboardStudio` stays in local `customBgmUrl` blob state and never reaches `WhiteboardVideoPageClient.tsx`'s `uploadCustomBgm()`.

6. **Step Numbering Mismatch (`WHITEBOARD_STEPS` vs `currentStep === 4`)**
   - **Where:** `WhiteboardStudio.tsx` (`WHITEBOARD_STEPS` has `0..3`, while Preview/Generate UI renders at `currentStep === 4`).
   - **Impact:** Stepper UI highlights no active step on the final preview/generate screen.

7. **2D PNG / Hand-Gesture / Custom SVG Assets Not Integrated into Whiteboard Planner**
   - **Where:** `whiteboardPlanner.ts` and `DynamicWhiteboardSceneDirector.tsx` only use `WHITEBOARD_VECTOR_DRAWINGS` (`Whiteboard2DIcon`), and `WhiteboardStudio.tsx` preview renders Unicode emojis (`📈`, `🎯`, `💰`).
   - **Impact:** Our `22` transparent hand-gesture PNGs (`public/assets/hand-gestures/`), `30` animated WebPs (`public/assets/animated-emojis/`), and custom SVG components are unused by Whiteboard.

### Medium (Performance & Maintainability)
8. **Eager Loading of 16 Google Fonts on Every Render**
   - **Where:** `DynamicWhiteboardSceneDirector.tsx` (13 top-level `createGoogleFontLoader` calls) + `VideoBuilder.tsx` (3 calls).
   - **Impact:** Unnecessary network latency and font-loading risk inside headless Chromium. Only load the selected `fontPersonality` + base UI sans font.
9. **Dead/Orphaned Subcomponents in `components/dashboard/whiteboard/`**
   - **Where:** `WhiteboardEditableWorkspace.tsx`, `WhiteboardDrawingPickerModal.tsx`, `WhiteboardFontDrawer.tsx`, `WhiteboardMarkerDrawer.tsx`, `WhiteboardHandDrawer.tsx`, `WhiteboardMusicDrawer.tsx`, `WhiteboardPreviewModal.tsx` are not wired into `WhiteboardStudio.tsx`.
10. **Dark `bg-zinc-950` Wrapper on `MainPipelineDraftBanner`**
    - **Where:** `WhiteboardVideoPageClient.tsx` (line 264) still wraps the draft banner in `bg-zinc-950`.

---

## Deliverable 5: Recommended Architecture for Accurate Long-Form (>5 Min) 9:16 Whiteboard Videos

Generating raw SVG code or a monolithic JSON for a 5–15 minute video in one LLM call fails due to output token limits, malformed JSON, and lost context. The recommended architecture is a **3-Layer Hierarchical Manifest**:

1. **Layer 1 — Global Video Bible (Generated Once, ~1 KB):**
   - `title`, `topicSummary`, `tone`, `visualTheme`, `fontPersonality`, `markerColor`, `handStyle`, `glossary` (key entities/terms so later chunks stay consistent).
2. **Layer 2 — Chunked, Context-Aware Scene Beats (30–45s Windows with Sliding Context):**
   - Process the Whisper word-aligned transcript in natural sentence/chapter windows (~6–8 scenes per chunk), passing the **Global Video Bible** + **last 2 scenes' summary** (for transition & archetype non-repetition).
   - Each scene outputs **compact semantic references**, NEVER raw inline SVG paths:
     - `archetype` (`split_story`, `stat_callout`, `step_ladder`, `chart_scene`, etc.)
     - `visualAssetRef`: `{ kind: 'vector_drawing' | 'hand_gesture' | 'svg_component' | 'png_2d', id: 'hand-holding-books-stack', customization: { accentColor, label, scale } }`
     - `wordStartIndex` / `wordEndIndex` (anchored deterministically in code to exact Whisper word timestamps — never LLM-guessed seconds).
3. **Layer 3 — Deterministic Scene Compiler & Pre-Render Validator:**
   - Resolves every `visualAssetRef.id` against `WHITEBOARD_VECTOR_DRAWINGS`, `HAND_GESTURE_CATALOG`, and `LOCAL_SFX_CATALOG` *before* rendering.
   - Supports **partial scene regeneration** (re-running 1 failed/edited scene without regenerating the whole 10-minute video).

---

## Deliverable 6: Prioritized Implementation Roadmap & Independent AI Review Questions

### Implementation Roadmap
- **Phase 1 (Critical):** Remove naive `body.plan` bypass in `WhiteboardStudio.tsx`, fix deleted BGM/SFX references (`localSfxCatalog.ts`), fix `bucketName` in status polling, and wire `onCustomBgmFileSelect`.
- **Phase 2 (High):** Unify `WHITEBOARD_STEPS` (`0..4`), replace emoji preview with real SVG/PNG preview, lift the 90s/8-scene cap, and integrate `HAND_GESTURE_CATALOG` + `WHITEBOARD_VECTOR_DRAWINGS` into `whiteboardPlanner.ts`.
- **Phase 3 (Long-Form Scaling & Performance):** Implement the 3-Layer Hierarchical Manifest + chunked planner in `whiteboardPlanner.ts`, lazy-load only the active `fontPersonality` font, and consolidate or remove unused `components/dashboard/whiteboard/` drawers.

### Questions for Independent AI Review (ChatGPT / Gemini)
Please evaluate the attached `WHITEBOARD_VIDEO_COMPLETE_CODE_PACKAGE.md` independently and answer:
1. Looking at `DynamicWhiteboardSceneDirector.tsx` and `VideoBuilder.tsx`, are there subtle timing, SVG stroke-dasharray, or `WhiteboardHand` coordinate bugs when scenes exceed 60–90 seconds or switch between `points[]` mode and `scenes[]` mode?
2. What is the cleanest intermediate representation (IR) between `whiteboardPlanner.ts` and `DynamicWhiteboardSceneDirector.tsx` to combine procedural SVG drawings, 2D transparent PNGs (`hand-gestures`), and animated charts without bloating JSON?
3. Are there race conditions or state-sync bugs in `WhiteboardVideoPageClient.tsx` / `WhiteboardStudio.tsx` around draft restoration, `editorialTranscript` edits, and `useMainPipeline`?
4. What rendering optimizations (Chromium/Canvas/SVG caching) would have the biggest speed impact for 5+ minute 9:16 whiteboard renders?



---

# ItnaVideo — Complete Whiteboard Video (9:16) Consolidated Code Package

> **Purpose:** Consolidated, secret-scrubbed frontend + backend + renderer source code for independent architectural review (ChatGPT / Gemini).
> **Target Format:** Strictly `9:16` vertical portrait (`1080×1920`, `30 FPS`).

## Table of Contents

1. `components/dashboard/subpages/WhiteboardVideoPageClient.tsx` — *1. Frontend — Page Client, Studio UI & Drawers*
2. `components/dashboard/WhiteboardStudio.tsx` — *1. Frontend — Page Client, Studio UI & Drawers*
3. `components/dashboard/WhiteboardPreviewModal.tsx` — *1. Frontend — Page Client, Studio UI & Drawers*
4. `components/dashboard/whiteboard/WhiteboardEditableWorkspace.tsx` — *1. Frontend — Page Client, Studio UI & Drawers*
5. `components/dashboard/whiteboard/WhiteboardFontDrawer.tsx` — *1. Frontend — Page Client, Studio UI & Drawers*
6. `components/dashboard/whiteboard/WhiteboardMarkerDrawer.tsx` — *1. Frontend — Page Client, Studio UI & Drawers*
7. `components/dashboard/whiteboard/WhiteboardHandDrawer.tsx` — *1. Frontend — Page Client, Studio UI & Drawers*
8. `components/dashboard/whiteboard/WhiteboardMusicDrawer.tsx` — *1. Frontend — Page Client, Studio UI & Drawers*
9. `components/dashboard/whiteboard/WhiteboardDrawingPickerModal.tsx` — *1. Frontend — Page Client, Studio UI & Drawers*
10. `lib/whiteboard/whiteboardConstants.ts` — *2. Configuration, Geometry & Catalogs*
11. `video-components/9x16/whiteboardCatalog.ts` — *2. Configuration, Geometry & Catalogs*
12. `services/ai/whiteboardPlanner.ts` — *3. Backend — AI Planner, Ledger & Prompts*
13. `services/ai/whiteboardLedger.ts` — *3. Backend — AI Planner, Ledger & Prompts*
14. `services/ai/prompts/whiteboard.prompt.ts` — *3. Backend — AI Planner, Ledger & Prompts*
15. `app/api/videos/jobs/route.ts` (lines 2505–2590) — *4. Backend — Jobs API (Whiteboard Dispatch & Status)*
16. `app/api/videos/jobs/status/route.ts` — *4. Backend — Jobs API (Whiteboard Dispatch & Status)*
17. `VideoTypes/WHITEBOARD_VIDEO/VideoBuilder.tsx` — *5. Rendering Engine — 9:16 Whiteboard Composition & Scene Director*
18. `VideoTypes/WHITEBOARD_VIDEO/DynamicWhiteboardSceneDirector.tsx` — *5. Rendering Engine — 9:16 Whiteboard Composition & Scene Director*
19. `VideoTypes/WHITEBOARD_VIDEO/WhiteboardStoryInfographic.tsx` — *5. Rendering Engine — 9:16 Whiteboard Composition & Scene Director*

---

## 1. Frontend — Page Client, Studio UI & Drawers

### File: `components/dashboard/subpages/WhiteboardVideoPageClient.tsx` (383 lines)

```tsx
"use client";
import { toast } from "sonner";

import { WatermarkRemoverToggle } from "@/components/dashboard/WatermarkRemoverToggle";
import React, { useState, useEffect, useRef } from "react";
import Link from "next/link";
import StudioHeader from "@/components/dashboard/shared/StudioHeader";
import { useRouter } from "next/navigation";
import { MainPipelineCancelModal, MainPipelineDraftBanner, useMainPipeline } from "@/components/dashboard/main-pipeline";
import {
  Sparkles,
  ArrowLeft,
  Upload,
  Layers3,
  Columns,
  Film,
  Clapperboard,
  CheckCircle2,
  AlertCircle,
  Download,
  RefreshCw,
  Loader2,
  Clock,
  History,
  PenTool,
} from "lucide-react";
import BrandLogo from "@/components/brand/BrandLogo";
import { WhiteboardStudio } from "@/components/dashboard/WhiteboardStudio";
import InteractiveRenderEngine from "@/components/render/InteractiveRenderEngine";
import { FeaturePaywall } from "@/components/dashboard/FeaturePaywall";


type JobStatus = {
  state: "idle" | "uploading" | "starting" | "rendering" | "ready" | "error";
  message?: string;
  progress?: number;
  outputFile?: string;
  renderId?: string;
  bucketName?: string;
  title?: string;
  diagnostics?: string[];
};

type RecentRender = {
  id: string;
  title: string;
  mode: string;
  outputFile: string;
  createdAt: number;
  expiresAt: number;
};

export default function WhiteboardVideoPage() {
  const router = useRouter();

  // Studio Form Options
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [topicTitle, setTopicTitle] = useState("");
  const [markerColor, setMarkerColor] = useState<string>("auto");
  const [handStyle, setHandStyle] = useState<string>("right");
  const [fontPersonality, setFontPersonality] = useState<string>("balsamiq");
  const [editorialTranscript, setEditorialTranscript] = useState("");
  const [hasUserEditedTranscript, setHasUserEditedTranscript] = useState(false);

  // Job & render states
  const [jobStatus, setJobStatus] = useState<JobStatus>({ state: "idle" });

  const {
    user,
    authLoading,
    entitlement: billingEntitlement,
    isLocked,
    uploadMedia,
    draft,
    audio,
    updateAudio,
    uploadCustomBgm,
    visualStyle,
    updateVisualStyle,
    removeAiWatermark,
    setRemoveAiWatermark,
    showCancelModal,
    setShowCancelModal,
    isCancelling,
    confirmCancelRender,
  } = useMainPipeline({
    mode: "whiteboardVideo",
    initialRemoveAiWatermark: false,
    initialVisualStyle: { visualTheme: "educational" },
    draft: {
      step: 1,
      title: topicTitle || "Whiteboard Explainer",
      enabled: jobStatus.state === "idle",
      state: {
        topicTitle,
        markerColor,
        handStyle,
        fontPersonality,
        editorialTranscript,
      },
    },
  });
  const { bgmTrackId, bgmVolume, customBgmFile, enableSfx } = audio;
  const { visualTheme } = visualStyle;
  const [isSubmitting, setIsSubmitting] = useState(false);

  const renderRequestInFlightRef = useRef(false);

  // Poll for render progress if rendering
  useEffect(() => {
    let interval: NodeJS.Timeout | null = null;
    if (jobStatus.state === "rendering" && jobStatus.renderId) {
      interval = setInterval(async () => {
        try {
          const res = await fetch(`/api/videos/jobs/status?renderId=${jobStatus.renderId}`);
          if (!res.ok) return;
          const data = await res.json();
          const isDone = Boolean(data.done || data.state === "ready" || data.state === "completed" || data.outputFile);
          const isFailed = Boolean(data.state === "error" || data.state === "failed" || (data.done && !data.outputFile && data.errors?.length));

          if (isDone && data.outputFile) {
            setJobStatus((prev) => ({
              ...prev,
              state: "ready",
              progress: 1,
              outputFile: data.outputFile || data.url,
              message: "Render complete! Your Whiteboard Animation is ready to download.",
            }));
          } else if (isFailed) {
            setJobStatus((prev) => ({
              ...prev,
              state: "error",
              message: data.error || data.errors?.[0]?.message || "Render encountered an error. Please try again.",
            }));
          } else if (data.progress !== undefined) {
            setJobStatus((prev) => ({
              ...prev,
              progress: Math.max(0.4, Number(data.progress)),
              message: data.stageMessage || "Drawing whiteboard animation...",
            }));
          }
        } catch { }
      }, 3000);
    }
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [jobStatus.state, jobStatus.renderId]);

  const handleStartRender = async (customScenes?: any[]) => {
    if (!user) {
      router.push("/login?returnUrl=/dashboard/whiteboard-video");
      return;
    }
    if (!selectedFile) {
      toast.error("Please upload a voiceover audio file first.");
      return;
    }
    if (renderRequestInFlightRef.current) return;
    renderRequestInFlightRef.current = true;
    setIsSubmitting(true);

    try {
      if (typeof window !== "undefined") {
        window.scrollTo({ top: 0, behavior: "smooth" });
      }

      setJobStatus({
        state: "uploading",
        message: "Uploading voiceover audio...",
        progress: 0.10,
      });

      // 1. Upload voiceover narration
      const mediaUpload = await uploadMedia(selectedFile);
      const mediaKey = mediaUpload.key;

      // 2. Upload Custom BGM if provided
      let customBgmUrl: string | undefined = undefined;
      if (customBgmFile) {
        setJobStatus({
          state: "uploading",
          message: "Uploading background audio...",
          progress: 0.22,
        });
        customBgmUrl = await uploadCustomBgm();
      }

      // 3. Submit Render Job
      setJobStatus({
        state: "starting",
        message: "Planning whiteboard scenes & speech sync...",
        progress: 0.35,
      });

      const plannedTitle =
        topicTitle.trim() ||
        selectedFile.name.replace(/\.[^/.]+$/, "").replace(/[-_]/g, " ") ||
        "Whiteboard Explainer";

      const jobResponse = await fetch("/api/videos/jobs", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mediaKey: String(mediaKey),
          sourceAudioUrl: String(mediaKey),
          fileName: selectedFile.name,
          contentType: selectedFile.type || "audio/mpeg",
          mediaType: "audio",
          mode: "whiteboardVideo",
          removeAiWatermark: Boolean(removeAiWatermark),
          templateName: "WHITEBOARD_VIDEO",
          topicTitle: plannedTitle,
          userId: user.id,
          userEmail: user.email || undefined,
          fontPersonality,
          markerColor,
          handStyle,
          visualTheme,
          aspectRatio: "9:16",
          mediaAspect: "portrait",
          durationSeconds:
            customScenes && Array.isArray(customScenes) && customScenes.length > 0
              ? Math.min(90, Math.max(5, Math.round(customScenes[customScenes.length - 1]?.endTime || 60)))
              : 60,
          bgmTrackId,
          bgmVolume,
          customBgmUrl,
          enableSfx,
          editorialTranscript: editorialTranscript.trim() || undefined,
          editedTranscript: hasUserEditedTranscript && editorialTranscript.trim() ? editorialTranscript.trim() : undefined,
          plan: customScenes && Array.isArray(customScenes) && customScenes.length > 0 ? {
            title: plannedTitle,
            scenes: customScenes,
            durationSeconds: Math.round(customScenes[customScenes.length - 1]?.endTime || 60),
          } : undefined,
        }),
      });

      const jobPayload = await jobResponse.json().catch(() => ({}));
      if (!jobResponse.ok || !jobPayload.ok) {
        throw new Error(jobPayload.error || "Failed to start Whiteboard render job.");
      }

      const renderId = jobPayload.renderId || jobPayload.jobId;
      const bucketName = jobPayload.bucketName;

      // 4. Poll render status
      setJobStatus({
        state: "rendering",
        message: "Creating your 9:16 whiteboard video...",
        progress: 0.45,
        renderId,
        bucketName,
        title: plannedTitle,
      });
    } catch (err: any) {
      setJobStatus({
        state: "error",
        message: err.message || "Failed to process video render. Please retry.",
      });
    } finally {
      renderRequestInFlightRef.current = false;
      setIsSubmitting(false);
    }
  };

  const handleCancelRender = async () => {
    await confirmCancelRender({
      renderId: jobStatus.renderId,
      onAfterCancel: () => setJobStatus({ state: "idle" }),
    });
  };

  return (
    <div className="h-dvh bg-white text-slate-900 flex flex-col selection:bg-orange-500/20 selection:text-orange-600 overflow-hidden font-sans">
      {/* Top Navigation Bar (Clean White Surface - Full Bleed, matching Image to Video AI) */}
      <StudioHeader
        studioName="Whiteboard Explainer"
        aspectRatioLabel="9:16 Shorts"
        badgeLabel="Stickman Animation"
        userRemainingCredits={billingEntitlement?.usage?.remaining ?? 0}
        isWorking={Boolean(isSubmitting || (jobStatus.state !== 'idle' && jobStatus.state !== 'ready'))}
      />

      {/* Main Canvas - Full Screen Fluid Workspace */}
      <main className="flex-1 w-full overflow-hidden flex flex-col">
        {draft.pendingDraft && jobStatus.state === "idle" && !isLocked && (
          <div className="px-4 pt-2 bg-zinc-950">
            <MainPipelineDraftBanner
              pendingDraft={draft.pendingDraft}
              saveStatus={draft.saveStatus}
              lastSavedAt={draft.lastSavedAt}
              onRestore={(d) => {
                const s = d.state as Record<string, unknown>;
                if (typeof s.topicTitle === "string") setTopicTitle(s.topicTitle);
                if (typeof s.markerColor === "string") setMarkerColor(s.markerColor);
                if (typeof s.handStyle === "string") setHandStyle(s.handStyle);
                if (typeof s.fontPersonality === "string") setFontPersonality(s.fontPersonality);
                if (typeof s.bgmTrackId === "string") updateAudio({ bgmTrackId: s.bgmTrackId });
                if (typeof s.bgmVolume === "number") updateAudio({ bgmVolume: s.bgmVolume });
                if (typeof s.enableSfx === "boolean") updateAudio({ enableSfx: s.enableSfx });
                if (typeof s.visualTheme === "string") updateVisualStyle({ visualTheme: s.visualTheme });
                if (typeof s.editorialTranscript === "string") {
                  setEditorialTranscript(s.editorialTranscript);
                  setHasUserEditedTranscript(true);
                }
                if (typeof s.removeAiWatermark === "boolean") setRemoveAiWatermark(s.removeAiWatermark);
                draft.dismissDraftPrompt();
                toast.success("Resumed your saved draft.");
              }}
              onDiscard={draft.clearDraft}
            />
          </div>
        )}
        {billingEntitlement && isLocked ? (
          <FeaturePaywall featureName="Whiteboard Animation" description="Turn voiceover into hand-drawn whiteboard animations. Upgrade to access Whiteboard Studio." />
        ) : jobStatus.state !== "idle" ? (
          <div className="max-w-4xl mx-auto py-6 px-4 overflow-y-auto w-full">
            <InteractiveRenderEngine
              mode="whiteboardVideo"
              title={topicTitle || "Whiteboard Explainer"}
              fileName={selectedFile?.name}
              status={jobStatus}
              onRetry={() => handleStartRender()}
              onCancel={() => setShowCancelModal(true)}
              onReset={() => setJobStatus({ state: "idle" })}
            />
          </div>
        ) : (
          <WhiteboardStudio
            selectedFile={selectedFile}
            onSelectFile={(file) => {
              setSelectedFile(file);
              if (!file) {
                setEditorialTranscript("");
                setHasUserEditedTranscript(false);
              }
            }}
            topicTitle={topicTitle}
            onTopicTitleChange={setTopicTitle}
            fontPersonality={fontPersonality}
            onFontPersonalityChange={setFontPersonality}
            markerColor={markerColor}
            onMarkerColorChange={setMarkerColor}
            handStyle={handStyle}
            onHandStyleChange={setHandStyle}
            bgmTrackId={bgmTrackId}
            onBgmTrackIdChange={(id) => updateAudio({ bgmTrackId: id })}
            bgmVolume={bgmVolume}
            onBgmVolumeChange={(v) => updateAudio({ bgmVolume: v })}
            customBgmFile={customBgmFile}
            onCustomBgmFileSelect={(f) => updateAudio({ customBgmFile: f })}
            enableSfx={enableSfx}
            onEnableSfxChange={(v) => updateAudio({ enableSfx: v })}
            visualTheme={visualTheme}
            onVisualThemeChange={(t) => updateVisualStyle({ visualTheme: t })}
            editorialTranscript={editorialTranscript}
            onEditorialTranscriptChange={(text, isManual = false) => {
              setEditorialTranscript(text);
              if (isManual) {
                setHasUserEditedTranscript(true);
              }
            }}
            onGenerate={handleStartRender}
            isGenerating={isSubmitting || (jobStatus.state !== "idle" && jobStatus.state !== "ready")}
            renderedVideoUrl={jobStatus.outputFile}
            removeAiWatermark={removeAiWatermark}
            onRemoveAiWatermarkChange={setRemoveAiWatermark}
          />
        )}
      </main>

      <MainPipelineCancelModal
        open={showCancelModal}
        isCancelling={isCancelling}
        onClose={() => setShowCancelModal(false)}
        onConfirm={handleCancelRender}
      />
    </div>
  );
}

```

### File: `components/dashboard/WhiteboardStudio.tsx` (1392 lines)

```tsx
/* eslint-disable @next/next/no-img-element */
"use client";

import React, { useState, useRef, useEffect, useMemo } from "react";
import { transcribeViaMainPipeline } from "@/lib/main-pipeline";
import { EditorialTranscriptPanel } from "@/components/dashboard/script-and-scenes/EditorialTranscriptPanel";
import {
  Sparkles,
  Upload,
  UploadCloud,
  Check,
  CheckCircle2,
  Trash2,
  Play,
  Pause,
  AlertCircle,
  RefreshCw,
  FileText,
  Volume2,
  VolumeX,
  Sliders,
  Layers,
  Film,
  Eye,
  Edit3,
  ChevronRight,
  ChevronLeft,
  Music,
  Hand,
  Palette,
  RotateCcw,
  Clock,
  AudioWaveform,
  Headphones,
  PenTool,
  Search,
  X,
  Plus,
  ArrowLeft,
  Settings2,
  Download,
} from "lucide-react";
import { WatermarkRemoverToggle } from "@/components/dashboard/WatermarkRemoverToggle";
import StudioHeader from "@/components/dashboard/shared/StudioHeader";
import StudioSfxToggle from "@/components/dashboard/shared/StudioSfxToggle";
import { StudioStepper, StudioBottomBar } from "@/components/dashboard/shared/StudioStepper";
import { StudioOverviewStep } from "@/components/dashboard/shared/StudioOverviewStep";
import { BackgroundMusic } from "@/UILibrary/BackgroundMusic";
import { AudioDucking } from "@/UILibrary/AudioDucking";
import { SoundEffects } from "@/UILibrary/SoundEffects";
import { AWS_BGM_TRACKS, getBgmTrackAudioUrl } from "@/UILibrary/BackgroundMusic";
import type { WhiteboardScene } from "@/services/ai/whiteboardPlanner";
import { MASTER_THEMES, type VideoVisualTheme } from "@/services/design/visualDesignSystem";

import {
  WHITEBOARD_FONTS_CATALOG,
  MARKER_COLOR_PALETTE,
  HAND_DRAWING_STYLES,
} from "@/video-components/9x16/whiteboardCatalog";
export { WHITEBOARD_FONTS_CATALOG, MARKER_COLOR_PALETTE, HAND_DRAWING_STYLES };

export const WHITEBOARD_STEPS = [
  { step: 0, title: "Overview", desc: "Process & Time" },
  { step: 1, title: "Upload", desc: "Audio & Script" },
  { step: 2, title: "Music", desc: "Soundtrack & SFX" },
  { step: 3, title: "Style", desc: "Hand, Marker & Fonts" },
] as const;

import { WAVE_BARS } from "@/UILibrary/waveformBars";

export interface WhiteboardStudioProps {
  selectedFile: File | null;
  onSelectFile: (file: File | null) => void;
  topicTitle?: string;
  onTopicTitleChange?: (val: string) => void;
  fontPersonality: string;
  onFontPersonalityChange: (val: string) => void;
  markerColor: string;
  onMarkerColorChange: (val: string) => void;
  handStyle?: string;
  onHandStyleChange?: (val: string) => void;
  bgmTrackId: string;
  onBgmTrackIdChange: (trackId: string) => void;
  bgmVolume: number;
  onBgmVolumeChange: (vol: number) => void;
  customBgmFile?: File | null;
  onCustomBgmFileSelect?: (file: File | null) => void;
  enableSfx: boolean;
  onEnableSfxChange: (val: boolean) => void;
  editorialTranscript: string;
  onEditorialTranscriptChange: (text: string, isManual?: boolean) => void;
  onGenerate: (customScenes?: WhiteboardScene[]) => void;
  isGenerating: boolean;
  renderedVideoUrl?: string;
  removeAiWatermark?: boolean;
  onRemoveAiWatermarkChange?: (enabled: boolean) => void;
  visualTheme?: string;
  onVisualThemeChange?: (themeId: string) => void;
}

type TranscribeState = "idle" | "uploading" | "processing" | "transcribing" | "ready" | "error";

export function WhiteboardStudio({
  selectedFile,
  onSelectFile,
  topicTitle = "",
  onTopicTitleChange = () => { },
  fontPersonality = "balsamiq",
  onFontPersonalityChange,
  markerColor = "auto",
  onMarkerColorChange,
  handStyle = "right",
  onHandStyleChange = () => { },
  bgmTrackId = "parasail",
  onBgmTrackIdChange,
  bgmVolume = 0.12,
  onBgmVolumeChange,
  enableSfx = true,
  onEnableSfxChange,
  editorialTranscript,
  onEditorialTranscriptChange,
  onGenerate,
  isGenerating,
  renderedVideoUrl,
  removeAiWatermark = true,
  onRemoveAiWatermarkChange,
  visualTheme = "educational",
  onVisualThemeChange,
}: WhiteboardStudioProps) {
  // ── Flexible Step State (supports any number of steps) ──
  const [currentStep, setCurrentStep] = useState<number>(0);

  const [activeVisualTheme, setActiveVisualTheme] = useState<string>(visualTheme || "educational");

  useEffect(() => {
    if (visualTheme) {
      setActiveVisualTheme(visualTheme);
    }
  }, [visualTheme]);

  // Audio Playback State for Voiceover
  const [voiceoverAudioUrl, setVoiceoverAudioUrl] = useState<string | null>(null);
  const [isVoiceoverPlaying, setIsVoiceoverPlaying] = useState<boolean>(false);
  const [voiceoverDuration, setVoiceoverDuration] = useState<number>(0);
  const [voiceoverCurrentTime, setVoiceoverCurrentTime] = useState<number>(0);
  const [isVoiceoverMuted, setIsVoiceoverMuted] = useState<boolean>(false);
  const voiceoverAudioRef = useRef<HTMLAudioElement | null>(null);

  // Step 2 BGM State
  const [bgmCategory, setBgmCategory] = useState<string>("All");
  const [playingBgmId, setPlayingBgmId] = useState<string | null>(null);
  const bgmAudioRef = useRef<HTMLAudioElement | null>(null);
  const [bgmSourceMode, setBgmSourceMode] = useState<"library" | "custom">("library");
  const [customBgmUrl, setCustomBgmUrl] = useState<string>("");
  const [customBgmName, setCustomBgmName] = useState<string>("");
  const [duckingStrength, setDuckingStrength] = useState<"gentle" | "balanced" | "podcast">("balanced");
  const [autoDucking, setAutoDucking] = useState<boolean>(true);

  // Step 3 Font Search & State
  const [fontSearch, setFontSearch] = useState<string>("");

  // Step 4 Scene Monitor State
  const [activeSceneIndex, setActiveSceneIndex] = useState<number>(0);
  const [isMonitorPlaying, setIsMonitorPlaying] = useState<boolean>(true);
  const [monitorTime, setMonitorTime] = useState<number>(0);

  // Transcription State
  const [transcribeState, setTranscribeState] = useState<TranscribeState>("idle");
  const [transcribeError, setTranscribeError] = useState<string | null>(null);
  const [isDraggingFile, setIsDraggingFile] = useState(false);
  const audioInputRef = useRef<HTMLInputElement | null>(null);

  // Create voiceover audio object URL
  useEffect(() => {
    if (selectedFile) {
      const url = URL.createObjectURL(selectedFile);
      setVoiceoverAudioUrl(url);

      const audio = new Audio();
      audio.src = url;
      audio.onloadedmetadata = () => {
        if (audio.duration && !isNaN(audio.duration)) {
          setVoiceoverDuration(Math.min(90, Math.round(audio.duration)));
        }
      };

      triggerDirectTranscription(selectedFile);

      return () => {
        URL.revokeObjectURL(url);
      };
    } else {
      setVoiceoverAudioUrl(null);
      setVoiceoverDuration(0);
      setTranscribeState("idle");
    }
  }, [selectedFile]);

  // Transcribe audio using /api/videos/transcribe
  const triggerDirectTranscription = async (file: File) => {
    setTranscribeState("transcribing");
    setTranscribeError(null);

    try {
      const data = await transcribeViaMainPipeline({
        file,
        fileName: file.name,
        maxSeconds: 90,
        mode: "whiteboardVideo",
      });
      if (data.transcript) {
        onEditorialTranscriptChange(data.transcript, false);
        setTranscribeState("ready");
      } else {
        setTranscribeState("error");
        setTranscribeError("Could not transcribe audio. You can type or paste script manually.");
      }
    } catch (err: any) {
      setTranscribeState("error");
      setTranscribeError(err?.message || "Transcription failed. Please check network connection.");
    }
  };

  // Toggle Voiceover Play/Pause
  const togglePlayVoiceover = () => {
    if (!voiceoverAudioRef.current) return;
    if (isVoiceoverPlaying) {
      voiceoverAudioRef.current.pause();
      setIsVoiceoverPlaying(false);
    } else {
      voiceoverAudioRef.current.play().catch(() => { });
      setIsVoiceoverPlaying(true);
    }
  };

  // Toggle BGM Auditioning
  const handleTogglePlayBgm = (track: { id: string; path: string }) => {
    if (track.id === "none") {
      if (bgmAudioRef.current) bgmAudioRef.current.pause();
      setPlayingBgmId(null);
      onBgmTrackIdChange("none");
      return;
    }

    if (playingBgmId === track.id) {
      if (bgmAudioRef.current) bgmAudioRef.current.pause();
      setPlayingBgmId(null);
    } else {
      if (bgmAudioRef.current) bgmAudioRef.current.pause();
      const audioUrl = getBgmTrackAudioUrl(track.path);
      const audio = new Audio(audioUrl);
      audio.volume = bgmVolume;
      audio.onended = () => setPlayingBgmId(null);
      audio.play().catch((e) => console.warn("Audio playback failed:", e));
      bgmAudioRef.current = audio;
      setPlayingBgmId(track.id);
      onBgmTrackIdChange(track.id);
    }
  };

  useEffect(() => {
    return () => {
      if (bgmAudioRef.current) bgmAudioRef.current.pause();
    };
  }, []);

  // Filtered BGM tracks
  const filteredBgmTracks = useMemo(() => {
    return AWS_BGM_TRACKS.filter((t) => {
      if (bgmCategory !== "All" && t.category !== bgmCategory) return false;
      return true;
    });
  }, [bgmCategory]);

  // Filtered Fonts
  const filteredFonts = useMemo(() => {
    return WHITEBOARD_FONTS_CATALOG.filter((f) => {
      if (fontSearch.trim()) {
        const q = fontSearch.toLowerCase().trim();
        return f.name.toLowerCase().includes(q) || f.desc.toLowerCase().includes(q);
      }
      return true;
    });
  }, [fontSearch]);

  // Storyboard Scene Generation from Transcript
  const generatedScenes: WhiteboardScene[] = useMemo(() => {
    const rawText = editorialTranscript.trim();
    if (!rawText) return [];

    const lines = rawText
      .split(/[.!?\n]+/)
      .map((s) => s.trim())
      .filter((s) => s.length > 5);

    if (lines.length === 0) return [];

    const colors = ["#2563EB", "#DC2626", "#059669", "#D97706", "#7C3AED", "#0891B2"];
    const icons = [
      "growth_chart",
      "target_bullseye",
      "handshake_deal",
      "savings_jar",
      "lightbulb_idea",
      "character_happy",
    ];

    const sceneDuration = Math.max(5, Math.round((voiceoverDuration || 30) / Math.max(1, lines.length)));

    return lines.slice(0, 8).map((line, idx) => ({
      id: `scene-${idx}`,
      sceneIndex: idx,
      startTime: idx * sceneDuration,
      endTime: (idx + 1) * sceneDuration,
      duration: sceneDuration,
      archetype: "hero_center" as const,
      modality: "illustrative_doodle" as const,
      visualIntent: {
        beatIndex: idx,
        role: "explain" as const,
        takeaway: line,
        type: "concept" as const,
        entities: [],
        action: "draw",
        emotion: "inspirational",
        metaphors: [],
        soundOffTest: line,
      },
      headline: line,
      heroVisual: {
        drawingId: icons[idx % icons.length],
        label: line.slice(0, 24),
      },
      transition: "erase_wipe" as const,
      accentColor: colors[idx % colors.length],
    }));
  }, [editorialTranscript, voiceoverDuration]);

  // Active scene for monitor preview
  const currentScene: WhiteboardScene = generatedScenes[activeSceneIndex] || generatedScenes[0] || {
    id: "demo",
    sceneIndex: 0,
    startTime: 0,
    endTime: 10,
    duration: 10,
    archetype: "hero_center" as const,
    modality: "illustrative_doodle" as const,
    visualIntent: {
      beatIndex: 0,
      role: "explain" as const,
      takeaway: "Transform your ideas with whiteboard drawings",
      type: "concept" as const,
      entities: [],
      action: "draw",
      emotion: "inspirational",
      metaphors: [],
      soundOffTest: "Transform your ideas with whiteboard drawings",
    },
    headline: "Transform your ideas with whiteboard drawings",
    heroVisual: { drawingId: "lightbulb_idea", label: "Core Concept" },
    transition: "erase_wipe" as const,
    accentColor: "#2563EB",
  };

  const selectedFontObj =
    WHITEBOARD_FONTS_CATALOG.find((f) => f.id === fontPersonality) || WHITEBOARD_FONTS_CATALOG[0];

  const formatTime = (sec: number) => {
    if (isNaN(sec) || sec < 0) return "0:00";
    const m = Math.floor(sec / 60);
    const s = Math.floor(sec % 60);
    return `${m}:${s < 10 ? "0" : ""}${s}`;
  };

  const isReadyToCreate = Boolean(selectedFile);

  return (
    <div className="h-full w-full flex flex-col overflow-hidden bg-slate-50/70 text-slate-900 select-text font-sans">
      <StudioHeader
        studioName="Whiteboard Video"
        badgeLabel="AWS Lambda"
        aspectRatioLabel="9:16"
        isWorking={isGenerating}
      />
      {/* Hidden Voiceover Audio Element */}
      {voiceoverAudioUrl && (
        <audio
          ref={voiceoverAudioRef}
          src={voiceoverAudioUrl}
          onTimeUpdate={() => {
            if (voiceoverAudioRef.current) {
              setVoiceoverCurrentTime(voiceoverAudioRef.current.currentTime);
            }
          }}
          onEnded={() => setIsVoiceoverPlaying(false)}
        />
      )}

      {/* Hidden File Input */}
      <input
        ref={audioInputRef}
        type="file"
        accept="audio/*,.mp3,.wav,.m4a,.aac,.ogg"
        onChange={(e) => {
          if (e.target.files?.[0]) onSelectFile(e.target.files[0]);
          e.currentTarget.value = "";
        }}
        className="hidden"
      />

      {/* ========================================================================= */}
      {/* ROW 1: GUIDED STEPPER NAVIGATION BAR (Unified Creative Dashboard Stepper) */}
      {/* ========================================================================= */}
      {/* Unified Shared Studio Stepper */}
      <div className="w-full max-w-6xl mx-auto px-3 sm:px-6 lg:px-8 pt-3 shrink-0">
        <StudioStepper
          steps={WHITEBOARD_STEPS}
          currentStep={currentStep}
          onStepClick={setCurrentStep}
        />
      </div>

      {/* ========================================================================= */}
      {/* ROW 2: ACTIVE STEP CONTENT REGION (Internal scroll with smooth clearance)  */}
      {/* ========================================================================= */}
      <main className="flex-1 overflow-y-auto overscroll-contain scroll-smooth px-3 sm:px-6 lg:px-8 py-4 sm:py-6 pb-28 sm:pb-32 w-full">
        {/* STEP 0: OVERVIEW */}
        {currentStep === 0 && (
          <div className="max-w-6xl mx-auto w-full">
            <StudioOverviewStep
              badgeTop="⚡ 4h Drawing Edit → 45s with AI"
              planBadge="Paid Plan • 1 Credit"
              pipelineBadge="9:16 Hand-Drawn Whiteboard"
              titlePrefix="Whiteboard Animation – "
              titleHighlight="9:16 Explainer"
              description="Upload your explainer voiceover, add background music and SFX, customize the drawing hand, marker, and board theme, and generate a synced 9:16 whiteboard reel."
              aspectRatio="9:16"
              timelineMarkers={["0:00", "0:20", "0:45", "1:10", "90s Max"]}
              timelineHandNote="Up to 90 Seconds"
              totalTimeLabel="~45s"
              onStartCreating={() => setCurrentStep(1)}
              onSelectStep={(s) => setCurrentStep(s)}
              pipelineCards={[
                {
                  stepNumber: 1,
                  phase: "Upload",
                  title: "Audio & Script",
                  time: "~15s",
                  icon: PenTool,
                  tone: "orange",
                  sticker: "✍️ Required",
                  bullets: ["Voiceover Narration", "AI Lesson Director"],
                },
                {
                  stepNumber: 2,
                  phase: "Music",
                  title: "Soundtrack & SFX",
                  time: "~10s",
                  icon: Music,
                  tone: "sky",
                  sticker: "🎵 14 Tracks",
                  bullets: ["Background Track", "Drawing Sound FX"],
                },
                {
                  stepNumber: 3,
                  phase: "Style",
                  title: "Hand, Marker & Fonts",
                  time: "~15s",
                  icon: Palette,
                  tone: "emerald",
                  sticker: "🎨 Board Themes",
                  bullets: ["Drawing Hand Style", "Marker & Export"],
                },
              ]}
            />
          </div>
        )}

        {/* ======================================================================= */}
        {/* STEP 1: UPLOAD (Voiceover Audio & Script)                               */}
        {/* ======================================================================= */}
        {currentStep === 1 && (
          <div className="max-w-7xl mx-auto w-full space-y-6 animate-in fade-in duration-200">
            <div>
              <h2 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight font-sans">
                1. Upload your voiceover &amp; script
              </h2>
              <p className="text-xs sm:text-sm text-slate-500 mt-1">
                Upload your explainer voiceover to automatically transcribe speech, generate scene layouts, and calibrate drawing speeds.
              </p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              {/* Main Media Upload Card (Col 8) */}
              <div className="lg:col-span-8 space-y-4">
                <div className="rounded-[28px] sm:rounded-[32px] border-2 border-orange-500/30 bg-gradient-to-b from-orange-50/20 via-white to-white p-4 sm:p-8 shadow-sm space-y-4 sm:space-y-5">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div className="flex h-11 w-11 sm:h-12 sm:w-12 items-center justify-center rounded-2xl bg-orange-500 text-white shadow-md shadow-orange-500/25 shrink-0">
                        <AudioWaveform size={20} className="stroke-[2.5]" />
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <h2 className="text-base sm:text-xl font-black text-slate-900 tracking-tight">
                            Spoken Voiceover Audio
                          </h2>
                          <span className="px-2 py-0.5 rounded-md bg-orange-100 text-orange-700 text-[10px] font-black uppercase tracking-wider">
                            Required
                          </span>
                        </div>
                        <p className="text-xs text-slate-500 mt-0.5">
                          Explainer narration, business pitch, or tutorial voiceover track
                        </p>
                      </div>
                    </div>

                    {selectedFile && (
                      <span className="inline-flex items-center self-start sm:self-auto gap-1.5 px-3 py-1.5 rounded-full bg-emerald-50 border border-emerald-300 text-emerald-700 text-xs font-mono font-bold shadow-xs">
                        <Check size={13} className="stroke-[3]" />
                        <span>{formatTime(voiceoverDuration)} · 1 Credit</span>
                      </span>
                    )}
                  </div>

                  {/* Dropzone */}
                  {!selectedFile ? (
                    <div
                      onClick={() => !isGenerating && audioInputRef.current?.click()}
                      onDragOver={(e) => {
                        e.preventDefault();
                        setIsDraggingFile(true);
                      }}
                      onDragLeave={(e) => {
                        e.preventDefault();
                        setIsDraggingFile(false);
                      }}
                      onDrop={(e) => {
                        e.preventDefault();
                        setIsDraggingFile(false);
                        if (e.dataTransfer.files?.[0]) onSelectFile(e.dataTransfer.files[0]);
                      }}
                      className={`group relative flex flex-col items-center justify-center rounded-[24px] sm:rounded-[28px] border-2 border-dashed min-h-[200px] sm:min-h-[240px] p-5 sm:p-10 text-center transition-all duration-200 cursor-pointer shadow-sm hover:shadow-md ${isDraggingFile
                        ? "border-orange-500 bg-orange-50/70 scale-[1.005]"
                        : "border-orange-300 hover:border-orange-500 bg-white hover:bg-orange-50/40"
                        }`}
                    >
                      <div className="flex h-14 w-14 sm:h-16 sm:w-16 items-center justify-center rounded-2xl bg-orange-100 group-hover:bg-orange-500 text-orange-600 group-hover:text-white transition-all duration-200 shadow-sm mb-3 sm:mb-4">
                        <UploadCloud size={28} className="stroke-[2.5]" />
                      </div>

                      <p className="text-sm sm:text-lg font-black text-slate-900 mb-1">
                        Drop your narration audio here, or{" "}
                        <span className="text-orange-600 underline underline-offset-4">Browse File</span>
                      </p>

                      <p className="text-[11px] sm:text-xs text-slate-500 max-w-sm leading-relaxed mb-3 sm:mb-4">
                        Supports MP3, WAV, M4A, AAC · Videos and audio longer than 90 seconds are supported. Only the first 90 seconds will be used.
                      </p>

                      <div className="flex flex-wrap items-center justify-center gap-2.5">
                        <div className="inline-flex items-center gap-2 rounded-xl bg-slate-900 hover:bg-black text-white px-4 sm:px-5 py-2 sm:py-2.5 text-xs font-bold transition shadow-sm">
                          <Upload size={14} />
                          <span>Select Voiceover Audio</span>
                        </div>
                        <div
                          onClick={async (e) => {
                            e.stopPropagation();
                            try {
                              const res = await fetch("/assets/reusable/testing1.mp3");
                              const blob = await res.blob();
                              const sampleFile = new File([blob], "whiteboard_sample.mp3", {
                                type: "audio/mpeg",
                              });
                              onSelectFile(sampleFile);
                            } catch (err) {
                              console.warn("Could not load sample audio:", err);
                            }
                          }}
                          className="inline-flex items-center gap-1.5 rounded-xl border border-orange-200 bg-orange-50 hover:bg-orange-100 text-xs font-bold text-orange-600 px-3.5 py-2 sm:py-2.5 transition shadow-2xs"
                        >
                          <Sparkles size={13} />
                          <span>Try Sample Voiceover</span>
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="rounded-2xl sm:rounded-3xl border-2 border-orange-300/80 bg-gradient-to-b from-orange-50/40 via-white to-white p-4 sm:p-6 shadow-xs space-y-4">
                      {/* File Info Bar */}
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <div className="flex items-center gap-3 min-w-0">
                          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-tr from-amber-500 to-orange-600 text-white shadow-md shadow-orange-500/25">
                            <Headphones size={22} className="stroke-[2.5]" />
                          </div>
                          <div className="min-w-0">
                            <div className="flex items-center gap-2">
                              <p className="text-sm font-black text-slate-900 truncate max-w-[200px] sm:max-w-xs">
                                {selectedFile.name}
                              </p>
                              <span className="px-2 py-0.5 rounded-md bg-emerald-100 text-emerald-800 text-[10px] font-black uppercase tracking-wider shrink-0">
                                Verified
                              </span>
                            </div>
                            <p className="text-xs text-slate-500 mt-0.5">
                              {(selectedFile.size / 1024 / 1024).toFixed(2)} MB · Duration:{" "}
                              <strong className="text-slate-900 font-bold">{formatTime(voiceoverDuration)}</strong> · 9:16 Whiteboard
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          <button
                            type="button"
                            onClick={() => audioInputRef.current?.click()}
                            className="px-3.5 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-100 text-xs font-bold text-slate-700 transition cursor-pointer shadow-xs"
                          >
                            Replace Audio
                          </button>
                          <button
                            type="button"
                            onClick={() => onSelectFile(null)}
                            className="p-2 rounded-xl border border-slate-200 bg-white hover:bg-red-50 text-slate-400 hover:text-red-600 transition cursor-pointer shadow-xs"
                            title="Remove audio"
                          >
                            <X size={16} />
                          </button>
                        </div>
                      </div>

                      {/* Custom Audio Waveform Visualizer */}
                      <div className="space-y-2 pt-2">
                        <div className="relative flex items-center justify-between gap-0.5 sm:gap-1 h-14 sm:h-16 w-full px-2.5 sm:px-3 py-2 rounded-2xl bg-slate-50/80 border border-slate-200/80 select-none shadow-inner">
                          {WAVE_BARS.map((barHeight, idx) => {
                            const totalBars = WAVE_BARS.length;
                            const barPct = (idx / (totalBars - 1)) * 100;
                            const currentPct = voiceoverDuration > 0 ? (voiceoverCurrentTime / voiceoverDuration) * 100 : 0;
                            const isPlayed = barPct <= currentPct;
                            return (
                              <div key={idx} className="flex-1 flex items-center justify-center h-full">
                                <div
                                  style={{ height: `${barHeight}%` }}
                                  className={`w-full max-w-[4px] sm:max-w-[6px] rounded-full transition-all duration-150 ${isPlayed
                                    ? "bg-gradient-to-t from-orange-600 to-amber-500 shadow-2xs"
                                    : "bg-slate-200"
                                    }`}
                                />
                              </div>
                            );
                          })}
                        </div>

                        {/* Scrubber & Audio Controls Bar */}
                        <div className="flex items-center justify-between gap-3 px-1 pt-1">
                          <div className="flex items-center gap-3">
                            <button
                              type="button"
                              onClick={togglePlayVoiceover}
                              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-r from-orange-600 to-amber-600 hover:from-orange-500 hover:to-amber-500 text-white shadow-md shadow-orange-500/25 active:scale-95 transition cursor-pointer"
                              title={isVoiceoverPlaying ? "Pause voiceover" : "Play voiceover"}
                            >
                              {isVoiceoverPlaying ? <Pause size={16} /> : <Play size={16} className="ml-0.5" />}
                            </button>

                            <div className="flex items-center gap-1.5 font-mono text-xs font-bold text-slate-700">
                              <span>{formatTime(voiceoverCurrentTime)}</span>
                              <span className="text-slate-400">/</span>
                              <span>{formatTime(voiceoverDuration)}</span>
                            </div>
                          </div>

                          <div className="flex-1 max-w-xs hidden sm:block">
                            <input
                              type="range"
                              min="0"
                              max={voiceoverDuration || 60}
                              step="0.1"
                              value={voiceoverCurrentTime}
                              onChange={(e) => {
                                const val = parseFloat(e.target.value);
                                setVoiceoverCurrentTime(val);
                                if (voiceoverAudioRef.current) voiceoverAudioRef.current.currentTime = val;
                              }}
                              className="w-full accent-orange-500 cursor-pointer"
                            />
                          </div>

                          <button
                            type="button"
                            onClick={() => {
                              if (voiceoverAudioRef.current) {
                                voiceoverAudioRef.current.muted = !isVoiceoverMuted;
                                setIsVoiceoverMuted(!isVoiceoverMuted);
                              }
                            }}
                            className="p-2 rounded-xl text-slate-500 hover:text-slate-800 hover:bg-slate-100 transition cursor-pointer"
                            title={isVoiceoverMuted ? "Unmute" : "Mute"}
                          >
                            {isVoiceoverMuted ? <VolumeX size={16} className="text-red-500" /> : <Volume2 size={16} />}
                          </button>
                        </div>
                      </div>

                      {/* AI Speech Transcription Status Banner */}
                      <div className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 flex items-center justify-between gap-3 text-xs">
                        <div className="flex items-center gap-2.5 text-emerald-900 font-bold min-w-0">
                          <CheckCircle2 size={16} className="text-emerald-600 shrink-0" />
                          <span className="truncate">
                            Speech Transcribed &amp; Scene Storyboard Ready (Groq Whisper Cloud AI)
                          </span>
                        </div>
                        <span className="text-[10px] font-mono font-bold text-emerald-700 bg-emerald-100/80 px-2.5 py-0.5 rounded-md shrink-0">
                          30 FPS Hand Sync
                        </span>
                      </div>
                    </div>
                  )}

                  {/* Editorial Paragraph Transcript Reader & Editor */}
                  {selectedFile && (
                    <EditorialTranscriptPanel
                      transcript={editorialTranscript}
                      onTranscriptChange={(next: string) => onEditorialTranscriptChange(next, true)}
                      isLoading={transcribeState === "transcribing"}
                      loadingMessage="Transcribing voiceover into clean paragraphs for whiteboard scenes..."
                      title="Transcript & Scene Dialogue Review"
                      subtitle="Read paragraph by paragraph and edit any sentence before AI builds your whiteboard scenes"
                      showWhenEmpty={true}
                      emptyPlaceholder="Transcription from your audio will appear here in clean paragraphs."
                    />
                  )}
                </div>
              </div>

              {/* Sidebar Project Title & Video Info (Col 4) */}
              <div className="lg:col-span-4 space-y-4">
                <div className="rounded-[28px] border border-slate-200 bg-white p-5 sm:p-6 shadow-sm space-y-4">
                  <div className="flex items-center gap-2 pb-2 border-b border-slate-100">
                    <Settings2 size={16} className="text-orange-600" />
                    <h3 className="text-xs font-black uppercase tracking-wider text-slate-800">
                      Project Settings
                    </h3>
                  </div>

                  {/* Topic Title */}
                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-slate-700">Project Title / Topic</label>
                    <input
                      type="text"
                      value={topicTitle}
                      onChange={(e) => onTopicTitleChange(e.target.value)}
                      placeholder="e.g. The 1% Rule for Growth"
                      className="w-full rounded-xl border border-slate-200 bg-slate-50/70 hover:bg-slate-50 px-3.5 py-2.5 text-xs font-bold text-slate-900 focus:border-orange-500 focus:outline-none transition shadow-2xs"
                    />
                  </div>

                  {/* Canvas Format Info */}
                  <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-2 text-xs">
                    <div className="flex items-center justify-between text-slate-600">
                      <span>Aspect Ratio</span>
                      <strong className="text-slate-900">9:16 Vertical</strong>
                    </div>
                    <div className="flex items-center justify-between text-slate-600">
                      <span>Resolution</span>
                      <strong className="text-slate-900">1080×1920 Full HD</strong>
                    </div>
                    <div className="flex items-center justify-between text-slate-600">
                      <span>FPS</span>
                      <strong className="text-slate-900">30 Frames/Sec</strong>
                    </div>
                    <div className="flex items-center justify-between text-slate-600">
                      <span>Drawing Speed</span>
                      <strong className="text-emerald-600">Dynamic Voice-Synced</strong>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Step 1 Continue Bar */}
            <div className="flex items-center justify-between pt-4 border-t border-slate-200">
              <p className="text-xs text-slate-500 font-medium">
                Step 1 of 4 completed · Next: Select backing soundtrack and sound effects.
              </p>
              <button
                type="button"
                onClick={() => setCurrentStep(2)}
                className="inline-flex items-center gap-2 rounded-2xl bg-gradient-to-r from-orange-600 to-amber-600 hover:from-orange-500 hover:to-amber-500 text-white font-black text-xs px-7 py-3.5 shadow-md shadow-orange-500/20 transition cursor-pointer"
              >
                <span>Continue to Step 2: Music &amp; SFX</span>
                <ChevronRight size={16} />
              </button>
            </div>
          </div>
        )}

        {/* ======================================================================= */}
        {/* STEP 2: MUSIC & AUDIO (SOUNDTRACK & SFX)                                */}
        {/* ======================================================================= */}
        {currentStep === 2 && (
          <div className="max-w-7xl mx-auto w-full space-y-6 animate-in fade-in duration-200">
            <BackgroundMusic
              enabled={bgmTrackId !== "none"}
              onEnabledChange={(en) => {
                if (!en) onBgmTrackIdChange("none");
                else if (bgmTrackId === "none") onBgmTrackIdChange("parasail");
              }}
              sourceMode={bgmSourceMode}
              onSourceModeChange={setBgmSourceMode}
              selectedTrackId={bgmTrackId || "parasail"}
              onSelectTrack={(trackId) => onBgmTrackIdChange(trackId)}
              volume={Math.round((bgmVolume ?? 0.12) * 100)}
              onVolumeChange={(v) => onBgmVolumeChange(v / 100)}
              customUrl={customBgmUrl}
              customName={customBgmName}
              onCustomUpload={(file) => {
                const url = URL.createObjectURL(file);
                setCustomBgmUrl(url);
                setCustomBgmName(file.name);
                setBgmSourceMode("custom");
              }}
              onClearCustom={() => {
                setCustomBgmUrl("");
                setCustomBgmName("");
              }}
            />

            <AudioDucking
              autoDucking={autoDucking}
              onAutoDuckingChange={setAutoDucking}
              duckingStrength={duckingStrength}
              onDuckingStrengthChange={setDuckingStrength}
              isBgmActive={bgmTrackId !== "none"}
              selectedBgmTrack={bgmTrackId || "parasail"}
              bgmSourceMode={bgmSourceMode}
              customBgmUrl={customBgmUrl}
            />

            <StudioSfxToggle
              enabled={enableSfx}
              onChange={onEnableSfxChange}
              title="Dynamic Drawing & Whoosh SFX"
              subtitle="Syncs subtle marker strokes, pops, and swipe transitions to scenes"
            />

            <SoundEffects
              enabled={enableSfx}
              onToggle={onEnableSfxChange}
            />

            {/* Navigation Action Buttons */}
            <div className="pt-4 flex flex-col sm:flex-row items-center justify-between gap-3 border-t border-slate-200">
              <button
                type="button"
                onClick={() => setCurrentStep(1)}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-bold text-slate-700 px-5 py-3 transition cursor-pointer"
              >
                <ArrowLeft size={14} />
                <span>Back to Step 1</span>
              </button>

              <button
                type="button"
                onClick={() => setCurrentStep(3)}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-orange-600 to-amber-600 hover:from-orange-500 hover:to-amber-500 text-white font-black text-xs px-7 py-3.5 shadow-md shadow-orange-500/20 transition cursor-pointer"
              >
                <span>Continue to Step 3: Drawing Style</span>
                <ChevronRight size={16} />
              </button>
            </div>
          </div>
        )}

        {/* ======================================================================= */}
        {/* STEP 3: STYLE (HAND, MARKER & TYPOGRAPHY)                               */}
        {/* ======================================================================= */}
        {currentStep === 3 && (
          <div className="max-w-7xl mx-auto w-full space-y-6 animate-in fade-in duration-200">
            <div>
              <h2 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight font-sans">
                3. Choose Drawing Hand, Marker &amp; Handwriting Typography
              </h2>
              <p className="text-xs sm:text-sm text-slate-500 mt-1">
                Customize your executive whiteboard aesthetic: pick a unified visual theme, drawing hand, marker ink palette, and handwriting font.
              </p>
            </div>

            {/* SECTION 0: UNIFIED VISUAL DESIGN SYSTEM (6 MASTER THEMES) */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <label className="text-xs font-black uppercase tracking-wider text-slate-800 flex items-center gap-1.5">
                    <Sparkles size={14} className="text-orange-500" />
                    Unified Visual Design Themes
                  </label>
                  <p className="text-[11px] text-slate-500 font-medium">
                    Harmonizes canvas tones, marker ink, accents, and typography hierarchy.
                  </p>
                </div>
                <span className="text-[11px] font-bold text-orange-600 bg-orange-50 px-2.5 py-0.5 rounded-full border border-orange-200">
                  6 Master Themes
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {Object.values(MASTER_THEMES).map((theme) => {
                  const isSelected = activeVisualTheme === theme.id;
                  return (
                    <button
                      key={theme.id}
                      type="button"
                      onClick={() => {
                        setActiveVisualTheme(theme.id);
                        onVisualThemeChange?.(theme.id);
                      }}
                      className={`group relative flex flex-col p-4 rounded-xl border text-left transition cursor-pointer ${isSelected
                        ? "border-orange-500 bg-orange-50/40 shadow-xs ring-2 ring-orange-400/40"
                        : "border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50/60"
                        }`}
                    >
                      <div className="flex items-center justify-between w-full mb-2.5">
                        <span className="text-xs font-black text-slate-900 tracking-tight">
                          {theme.name}
                        </span>
                        {isSelected ? (
                          <div className="h-5 w-5 rounded-full bg-orange-500 text-white flex items-center justify-center shrink-0">
                            <Check size={11} strokeWidth={3} />
                          </div>
                        ) : (
                          <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-md bg-slate-100 text-slate-500">
                            {theme.colors.mode}
                          </span>
                        )}
                      </div>

                      {/* Color Palette Swatches */}
                      <div className="flex items-center gap-1.5 mb-2.5">
                        {[
                          theme.colors.primary,
                          theme.colors.secondary,
                          theme.colors.accent,
                          theme.colors.background,
                          theme.colors.text,
                        ].map((hex, i) => (
                          <span
                            key={i}
                            className="h-3.5 w-6 rounded-md border border-slate-300/60 shadow-2xs"
                            style={{ backgroundColor: hex }}
                            title={hex}
                          />
                        ))}
                      </div>

                      {/* Typography & Background details */}
                      <div className="flex items-center justify-between text-[11px] text-slate-500 font-medium border-t border-slate-100 pt-2 w-full mt-auto">
                        <span className="truncate">{theme.typography.headingFont}</span>
                        <span className="capitalize font-semibold text-slate-700">{theme.background.category}</span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* SECTION 1: 12 POPULAR WHITEBOARD FONTS */}
            <div className="space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <label className="text-xs font-black uppercase tracking-wider text-slate-800">
                  12 Handwriting Typography Personalities
                </label>
                <div className="relative w-full sm:w-64">
                  <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    placeholder="Search handwriting font..."
                    value={fontSearch}
                    onChange={(e) => setFontSearch(e.target.value)}
                    className="w-full pl-8 pr-3 py-1.5 text-xs rounded-xl border border-slate-200 bg-slate-50 focus:outline-none focus:border-orange-500 font-medium"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
                {filteredFonts.map((font) => {
                  const isSelected = fontPersonality === font.id;

                  return (
                    <div
                      key={font.id}
                      onClick={() => onFontPersonalityChange(font.id)}
                      className={`rounded-2xl border p-4 transition-all cursor-pointer flex flex-col justify-between gap-3 text-left ${isSelected
                        ? "border-orange-500 bg-orange-50/40 ring-2 ring-orange-500/20 shadow-sm"
                        : "border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50/50"
                        }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className="text-xs font-black text-slate-900">{font.name}</p>
                          <span className="text-[10px] text-slate-400 font-medium">{font.desc}</span>
                        </div>
                        {isSelected && (
                          <span className="h-5 w-5 rounded-full bg-orange-500 text-white flex items-center justify-center shrink-0">
                            <Check size={12} className="stroke-[3]" />
                          </span>
                        )}
                      </div>

                      {/* Font Sample Text */}
                      <div className="p-3 rounded-xl bg-slate-50 border border-slate-100 flex items-center justify-center min-h-[48px]">
                        <span
                          style={{ fontFamily: font.cssFamily }}
                          className="text-sm font-bold text-slate-900 text-center truncate"
                        >
                          {font.sample}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* SECTION 2: DRAWING HAND & MARKER PALETTE */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 pt-2">
              {/* Drawing Hand Style */}
              <div className="rounded-3xl border border-slate-200 bg-white p-5 sm:p-6 shadow-sm space-y-3">
                <label className="text-xs font-black uppercase tracking-wider text-slate-800">
                  Drawing Hand Style
                </label>
                <div className="grid grid-cols-3 gap-2.5">
                  {HAND_DRAWING_STYLES.map((hand) => {
                    const isSelected = handStyle === hand.id;

                    return (
                      <div
                        key={hand.id}
                        onClick={() => onHandStyleChange(hand.id)}
                        className={`rounded-2xl border p-3.5 transition-all cursor-pointer flex flex-col items-center justify-center gap-1.5 text-center ${isSelected
                          ? "border-orange-500 bg-orange-50/50 ring-2 ring-orange-500/20 shadow-xs"
                          : "border-slate-200 bg-white hover:border-slate-300"
                          }`}
                      >
                        <span className="text-2xl">{hand.icon}</span>
                        <p className="text-xs font-black text-slate-900">{hand.name}</p>
                        <span className="text-[9px] font-bold text-slate-400">{hand.desc}</span>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Marker Ink Color Palette */}
              <div className="rounded-3xl border border-slate-200 bg-white p-5 sm:p-6 shadow-sm space-y-3">
                <label className="text-xs font-black uppercase tracking-wider text-slate-800">
                  Marker Ink Palette
                </label>
                <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
                  {MARKER_COLOR_PALETTE.map((color) => {
                    const isSelected = markerColor === color.id;

                    return (
                      <div
                        key={color.id}
                        onClick={() => onMarkerColorChange(color.id)}
                        className={`rounded-xl border p-2 transition-all cursor-pointer flex flex-col items-center justify-center gap-1 text-center ${isSelected
                          ? "border-orange-500 ring-2 ring-orange-500/30 scale-105"
                          : "border-slate-200 bg-white hover:border-slate-300"
                          }`}
                      >
                        <span
                          className="w-5 h-5 rounded-full border border-black/20"
                          style={{ backgroundColor: color.hex }}
                        />
                        <span className="text-[10px] font-bold text-slate-700 truncate">{color.name}</span>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Navigation Action Buttons */}
            <div className="pt-4 flex flex-col sm:flex-row items-center justify-between gap-3 border-t border-slate-200">
              <button
                type="button"
                onClick={() => setCurrentStep(2)}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-bold text-slate-700 px-5 py-3 transition cursor-pointer"
              >
                <ArrowLeft size={14} />
                <span>Back to Step 2</span>
              </button>

              <button
                type="button"
                onClick={() => setCurrentStep(4)}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-orange-600 to-amber-600 hover:from-orange-500 hover:to-amber-500 text-white font-black text-xs px-7 py-3.5 shadow-md shadow-orange-500/20 transition cursor-pointer"
              >
                <span>Continue to Step 4: Live Whiteboard Monitor</span>
                <ChevronRight size={16} />
              </button>
            </div>
          </div>
        )}

        {/* ======================================================================= */}
        {/* STEP 4 (final): PREVIEW (STUDIO MONITOR & SCENE STORYBOARD)             */}
        {/* ======================================================================= */}
        {currentStep === WHITEBOARD_STEPS.length && (
          <div className="max-w-7xl mx-auto w-full space-y-6 animate-in fade-in duration-200">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight font-sans">
                  4. Studio Monitor &amp; Scene Storyboard
                </h2>
                <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
                  Inspect simulated whiteboard scenes, fine-tune headlines and visual drawings, and launch 1080p render.
                </p>
              </div>
              <div className="flex items-center gap-2 self-start sm:self-auto">
                <span className="text-xs font-mono font-bold text-slate-600 px-3 py-1 rounded-xl bg-slate-100 border border-slate-200">
                  1080×1920 · 30 FPS
                </span>
                <span className="text-xs font-black text-orange-600 px-3 py-1 rounded-xl bg-orange-50 border border-orange-200">
                  1 Video Credit
                </span>
              </div>
            </div>

            {/* 2-Column Stage */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
              {/* Left Column: 9:16 Vertical Boardroom Whiteboard Monitor (5 cols) */}
              <div className="lg:col-span-5 flex flex-col items-center justify-between rounded-3xl border border-slate-200 bg-white p-4 sm:p-6 shadow-xs space-y-4">
                <div className="w-full flex items-center justify-between text-xs">
                  <div className="flex items-center gap-2">
                    <span className="h-2 w-2 rounded-full bg-orange-500 animate-pulse" />
                    <span className="font-black text-slate-900 uppercase tracking-wider text-[11px]">
                      9:16 Whiteboard Canvas
                    </span>
                  </div>
                  <span className="font-mono text-slate-500 text-xs font-bold">
                    Scene {activeSceneIndex + 1} of {Math.max(1, generatedScenes.length)}
                  </span>
                </div>

                {/* Dry-Erase Whiteboard Canvas Frame */}
                <div className="relative aspect-[9/16] w-full max-w-[280px] sm:max-w-[300px] rounded-[32px] overflow-hidden border-[8px] border-slate-300 shadow-2xl flex flex-col items-center justify-between p-6 bg-[#FCFDFE]">
                  {/* Subtle Whiteboard Grid Texture */}
                  <div className="absolute inset-0 bg-[linear-gradient(to_right,#00000005_1px,transparent_1px),linear-gradient(to_bottom,#00000005_1px,transparent_1px)] bg-[size:24px_24px] pointer-events-none" />

                  {/* Top Scene Headline in Hand-Drawn Font */}
                  <div className="relative z-10 w-full text-center mt-6">
                    <span
                      style={{ fontFamily: selectedFontObj.cssFamily }}
                      className="text-base sm:text-lg font-bold text-slate-900 leading-snug block"
                    >
                      {currentScene.headline || "Transform your vision with hand-drawn visuals"}
                    </span>
                    {/* Hand-Drawn Underline */}
                    <div
                      className="h-1 mx-auto mt-2 rounded-full transition-all"
                      style={{
                        width: "65%",
                        backgroundColor: currentScene.accentColor || "#2563EB",
                      }}
                    />
                  </div>

                  {/* Hero Visual Icon in Center */}
                  <div className="relative z-10 flex flex-col items-center justify-center gap-3 my-auto">
                    <div className="w-20 h-20 rounded-2xl bg-slate-50 border-2 border-slate-200 flex items-center justify-center text-4xl shadow-inner">
                      {currentScene.heroVisual?.drawingId === "growth_chart"
                        ? "📈"
                        : currentScene.heroVisual?.drawingId === "target_bullseye"
                          ? "🎯"
                          : currentScene.heroVisual?.drawingId === "savings_jar"
                            ? "💰"
                            : currentScene.heroVisual?.drawingId === "character_happy"
                              ? "😊"
                              : "💡"}
                    </div>
                    <span
                      style={{ fontFamily: selectedFontObj.cssFamily }}
                      className="text-xs font-bold text-slate-600 uppercase tracking-wider"
                    >
                      {currentScene.heroVisual?.label || "Key Concept"}
                    </span>
                  </div>

                  {/* Active Drawing Hand in Bottom Corner */}
                  <div className="relative z-10 w-full flex items-center justify-between pt-4 border-t border-slate-100">
                    <span className="text-[10px] font-mono text-slate-400">
                      Font: {selectedFontObj.name}
                    </span>
                    <span className="text-xl">
                      {handStyle === "left" ? "🤚" : handStyle === "none" ? "⚡" : "✋"}
                    </span>
                  </div>
                </div>

                {/* Scene Controls & Scrubber */}
                <div className="w-full flex items-center justify-between gap-2 pt-2 border-t border-slate-100">
                  <button
                    type="button"
                    onClick={() => setActiveSceneIndex((prev) => Math.max(0, prev - 1))}
                    disabled={activeSceneIndex === 0}
                    className="p-2 rounded-xl border border-slate-200 text-slate-700 hover:bg-slate-50 disabled:opacity-40 transition cursor-pointer"
                  >
                    <ChevronLeft size={16} />
                  </button>

                  <div className="flex items-center gap-1 font-mono text-xs font-bold text-slate-700">
                    <span>Scene {activeSceneIndex + 1}</span>
                    <span className="text-slate-400">/</span>
                    <span>{Math.max(1, generatedScenes.length)}</span>
                  </div>

                  <button
                    type="button"
                    onClick={() =>
                      setActiveSceneIndex((prev) => Math.min(generatedScenes.length - 1, prev + 1))
                    }
                    disabled={activeSceneIndex >= generatedScenes.length - 1}
                    className="p-2 rounded-xl border border-slate-200 text-slate-700 hover:bg-slate-50 disabled:opacity-40 transition cursor-pointer"
                  >
                    <ChevronRight size={16} />
                  </button>
                </div>
              </div>

              {/* Right Column: Scene Storyboard & Transcript Review (7 cols) */}
              <div className="lg:col-span-7 flex flex-col justify-between rounded-3xl border border-slate-200 bg-white p-5 sm:p-6 shadow-xs space-y-4">
                <div className="space-y-4">
                  <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                    <div className="flex items-center gap-2">
                      <Layers size={16} className="text-orange-500" />
                      <h3 className="text-sm font-black text-slate-900 uppercase tracking-wider">
                        Whiteboard Scene Beats
                      </h3>
                    </div>
                    <span className="text-xs font-bold text-slate-500 font-mono">
                      {generatedScenes.length} Animated Beats
                    </span>
                  </div>

                  {/* Scene Beats List */}
                  <div className="space-y-2.5 max-h-[380px] overflow-y-auto pr-1">
                    {generatedScenes.map((sc, idx) => {
                      const isActive = activeSceneIndex === idx;

                      return (
                        <div
                          key={sc.id}
                          onClick={() => setActiveSceneIndex(idx)}
                          className={`p-3.5 rounded-2xl border transition-all cursor-pointer flex items-center justify-between gap-3 ${isActive
                            ? "border-orange-500 bg-orange-50/40 ring-2 ring-orange-500/20 shadow-xs"
                            : "border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50/50"
                            }`}
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <span
                              className="w-7 h-7 rounded-lg flex items-center justify-center text-xs font-black shrink-0 text-white shadow-xs"
                              style={{ backgroundColor: sc.accentColor || "#2563EB" }}
                            >
                              {idx + 1}
                            </span>
                            <div className="min-w-0">
                              <p className="text-xs font-bold text-slate-900 truncate">
                                {sc.headline}
                              </p>
                              <span className="text-[10px] text-slate-400 font-mono">
                                Beat {idx + 1} · {sc.duration}s duration
                              </span>
                            </div>
                          </div>

                          <div className="flex items-center gap-2 shrink-0">
                            <span className="text-sm">
                              {sc.heroVisual?.drawingId === "growth_chart"
                                ? "📈"
                                : sc.heroVisual?.drawingId === "target_bullseye"
                                  ? "🎯"
                                  : sc.heroVisual?.drawingId === "savings_jar"
                                    ? "💰"
                                    : "💡"}
                            </span>
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {/* Watermark Remover Toggle */}
                  {onRemoveAiWatermarkChange && (
                    <div className="pt-2 border-t border-slate-100">
                      <WatermarkRemoverToggle
                        enabled={removeAiWatermark}
                        onChange={onRemoveAiWatermarkChange}
                      />
                    </div>
                  )}
                </div>

                {/* Cloud Render Ready Banner */}
                <div className="rounded-2xl border border-emerald-200 bg-emerald-50/60 p-3.5 flex items-center gap-3">
                  <CheckCircle2 size={18} className="text-emerald-600 shrink-0" />
                  <div className="text-xs">
                    <p className="font-bold text-emerald-900">Whiteboard Render Engine Ready</p>
                    <p className="text-emerald-700 font-medium">
                      High-resolution 1080×1920 MP4 • 1 Video Credit per Master Rule 4.1
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* Sticky Bottom Action Bar */}
            <div className="sticky bottom-4 z-30 rounded-2xl border border-slate-200 bg-white/95 backdrop-blur-xl p-4 shadow-xl flex flex-col sm:flex-row items-center justify-between gap-4">
              <div className="flex items-center gap-3 w-full sm:w-auto">
                <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-amber-500 to-orange-600 flex items-center justify-center text-white shrink-0 shadow-xs">
                  <Download size={18} />
                </div>
                <div>
                  <p className="text-xs font-black text-slate-900 font-jakarta truncate max-w-xs">
                    {topicTitle || selectedFile?.name || "Whiteboard Explainer"}
                  </p>
                  <div className="flex items-center gap-2 text-[11px] text-slate-500 font-medium">
                    <span className="text-orange-600 font-bold">1 Credit</span>
                    <span>•</span>
                    <span>1080×1920 MP4</span>
                    <span>•</span>
                    <span className="text-slate-700 font-bold">{selectedFontObj.name}</span>
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-3 w-full sm:w-auto">
                <button
                  type="button"
                  onClick={() => setCurrentStep(3)}
                  className="w-full sm:w-auto rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 px-4 py-2.5 text-xs font-bold text-slate-700 transition cursor-pointer"
                >
                  Change Style
                </button>

                <button
                  type="button"
                  onClick={() => onGenerate(generatedScenes)}
                  disabled={!isReadyToCreate || isGenerating}
                  className={`w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-2xl px-8 py-3.5 text-xs font-black transition cursor-pointer ${!isReadyToCreate
                    ? "bg-slate-200 text-slate-400 cursor-not-allowed"
                    : isGenerating
                      ? "bg-orange-500 text-white cursor-wait animate-pulse"
                      : "bg-gradient-to-r from-amber-500 via-orange-500 to-orange-600 hover:brightness-110 text-white shadow-lg shadow-orange-500/25"
                    }`}
                >
                  {isGenerating ? (
                    <>
                      <RefreshCw size={15} className="animate-spin text-white" />
                      <span>Generating Whiteboard...</span>
                    </>
                  ) : (
                    <>
                      <Sparkles size={15} className="fill-white text-white" />
                      <span>Create Whiteboard Video (1 Cr)</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        )}
      </main>

      <StudioBottomBar
        steps={WHITEBOARD_STEPS}
        currentStep={currentStep}
        onBack={() => setCurrentStep(Math.max(0, currentStep - 1))}
        onNext={() => setCurrentStep(Math.min(WHITEBOARD_STEPS.length, currentStep + 1))}
        onGenerate={() => onGenerate(generatedScenes)}
        generateLabel="Create Whiteboard Video (1 Cr)"
        generateDisabled={!isReadyToCreate || isGenerating}
        isGenerating={isGenerating}
        leftContent={
          <span className="text-xs font-bold text-slate-600">
            9:16 Whiteboard · {handStyle} · AWS Lambda
          </span>
        }
      />
    </div>
  );
}

export default WhiteboardStudio;

```

### File: `components/dashboard/WhiteboardPreviewModal.tsx` (330 lines)

```tsx
"use client";

import React, { useRef, useState, useEffect } from "react";
import { Player, type PlayerRef } from "@/components/preview/PreviewComingSoon";
import { WhiteboardVideo } from "@/VideoTypes/WHITEBOARD_VIDEO/VideoBuilder";
import {
  X,
  Play,
  Pause,
  RotateCcw,
  Sparkles,
  Layers3,
  Clock,
  CheckCircle2,
  AlertCircle,
  Clapperboard,
  Type,
  ArrowRight,
} from "lucide-react";

interface WhiteboardPreviewModalProps {
  isOpen: boolean;
  onClose: () => void;
  audioUrl?: string;
  plan: any;
  durationSeconds: number;
  title?: string;
  fontPersonality?: string;
  onFontPersonalityChange: (font: string) => void;
  onConfirmRender: () => void;
  isSubmitting?: boolean;
}

export default function WhiteboardPreviewModal({
  isOpen,
  onClose,
  audioUrl = "/whiteboard-preview.mp3",
  plan,
  durationSeconds = 30,
  title = "Whiteboard Animation",
  fontPersonality = "balsamiq",
  onFontPersonalityChange,
  onConfirmRender,
  isSubmitting = false,
}: WhiteboardPreviewModalProps) {
  const playerRef = useRef<PlayerRef>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentFrame, setCurrentFrame] = useState(0);

  useEffect(() => {
    const player = playerRef.current;
    if (!player) return;

    const onFrameUpdate = (e: any) => setCurrentFrame(e.detail.frame);
    const onPlay = () => setIsPlaying(true);
    const onPause = () => setIsPlaying(false);

    player.addEventListener("frameupdate", onFrameUpdate);
    player.addEventListener("play", onPlay);
    player.addEventListener("pause", onPause);

    return () => {
      player.removeEventListener("frameupdate", onFrameUpdate);
      player.removeEventListener("play", onPlay);
      player.removeEventListener("pause", onPause);
    };
  }, [isOpen]);

  if (!isOpen || !plan) return null;

  const scenes = Array.isArray(plan.scenes) && plan.scenes.length > 0
    ? plan.scenes
    : (plan.points || []).map((pt: any, i: number) => ({
        id: `wb-scene-${i}`,
        sceneIndex: i,
        startTime: pt.startTime ?? (i * 6),
        endTime: pt.endTime ?? ((i + 1) * 6),
        duration: (pt.endTime ?? ((i + 1) * 6)) - (pt.startTime ?? (i * 6)),
        archetype: "hero_center" as const,
        headline: pt.title || pt.text?.slice(0, 35) || `Point ${i + 1}`,
        heroVisual: {
          drawingId: pt.drawingId || pt.icon || "lightbulb_idea",
          label: pt.text?.slice(0, 24) || "Key Takeaway",
        },
        accentColor: pt.markerColor || "#EA580C",
      }));

  const totalDuration = Math.max(10, Math.round(durationSeconds || plan.durationSeconds || (scenes[scenes.length - 1]?.endTime || 30)));

  const compositionProps = {
    title: title || plan.title || "Whiteboard Explainer",
    mediaSrc: audioUrl,
    mediaType: "audio" as const,
    durationSeconds: totalDuration,
    scenes,
    fontPersonality,
    showHand: true,
  };

  const togglePlay = () => {
    if (!playerRef.current) return;
    if (playerRef.current.isPlaying()) {
      playerRef.current.pause();
      setIsPlaying(false);
    } else {
      playerRef.current.play();
      setIsPlaying(true);
    }
  };

  const jumpToScene = (startTimeSec: number) => {
    if (!playerRef.current) return;
    const targetFrame = Math.round(startTimeSec * 30);
    playerRef.current.seekTo(targetFrame);
    playerRef.current.play();
    setIsPlaying(true);
  };

  const handleRestart = () => {
    if (!playerRef.current) return;
    playerRef.current.seekTo(0);
    playerRef.current.play();
    setIsPlaying(true);
  };

  const currentTimeSec = (currentFrame / 30).toFixed(1);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-black/85 backdrop-blur-md animate-fadeIn overflow-y-auto">
      <div className="relative w-full max-w-5xl rounded-[28px] bg-[#0A0D16] border border-white/15 text-white shadow-2xl overflow-hidden flex flex-col my-auto max-h-[92vh]">
        {/* Header Bar */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-white/10 bg-[#0E1422]">
          <div className="flex items-center gap-3">
            <div className="h-9 w-9 rounded-xl bg-gradient-to-tr from-[#0052CC] to-[#EA580C] flex items-center justify-center text-white shadow-md shadow-orange-500/20">
              <Sparkles size={18} className="fill-black/30" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-black text-white flex items-center gap-2">
                <span>Interactive Live Preview</span>
                <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-400">
                  Pre-Render Check
                </span>
              </h2>
              <p className="text-xs text-zinc-400">Watch the live drawing, test handwriting fonts & verify your script before exporting.</p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-2 rounded-xl bg-white/5 hover:bg-white/10 text-zinc-400 hover:text-white transition cursor-pointer"
          >
            <X size={18} />
          </button>
        </div>

        {/* Modal Body: Left Player & Controls, Right Scene Breakdown */}
        <div className="p-4 sm:p-6 grid grid-cols-1 lg:grid-cols-12 gap-6 overflow-y-auto">
          {/* Left: 9:16 Player & Live Controls (5 cols) */}
          <div className="lg:col-span-5 flex flex-col items-center">
            <div className="relative w-full max-w-[280px] aspect-[9/16] rounded-2xl border-2 border-white/20 bg-white shadow-2xl overflow-hidden">
              <Player
                ref={playerRef}
                component={WhiteboardVideo}
                inputProps={compositionProps as any}
                durationInFrames={totalDuration * 30}
                compositionWidth={1080}
                compositionHeight={1920}
                fps={30}
                style={{ width: "100%", height: "100%" }}
                controls={true}
                autoPlay={true}
                loop={true}
                clickToPlay={true}
                spaceKeyToPlayOrPause={true}
                acknowledgeRemotionLicense
              />
            </div>

            {/* Quick Player Bar */}
            <div className="w-full max-w-[280px] mt-2.5 flex items-center justify-between gap-2 bg-[#121828] border border-white/10 rounded-xl p-2">
              <button
                onClick={togglePlay}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-gradient-to-r from-[#0052CC] to-[#EA580C] text-white font-bold text-xs hover:brightness-110 active:scale-95 transition cursor-pointer"
              >
                {isPlaying ? <Pause size={12} /> : <Play size={12} className="fill-black" />}
                <span>{isPlaying ? "Pause" : "Play"}</span>
              </button>
              <button
                onClick={handleRestart}
                className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-white/10 bg-white/5 hover:bg-white/10 text-zinc-300 font-bold text-xs transition cursor-pointer"
              >
                <RotateCcw size={11} />
                <span>Restart</span>
              </button>
              <span className="font-mono text-xs text-zinc-400">
                {currentTimeSec}s / {totalDuration}s
              </span>
            </div>

            {/* Live Font Personality Switcher */}
            <div className="w-full max-w-[280px] mt-3 bg-[#101524] border border-white/10 rounded-2xl p-2.5 space-y-1.5">
              <div className="flex items-center justify-between px-1 text-[11px]">
                <span className="font-bold text-zinc-300 flex items-center gap-1">
                  <Type size={12} className="text-orange-400" />
                  <span>Writing Font Style:</span>
                </span>
                <span className="text-[9px] uppercase font-mono px-1.5 py-0.2 rounded bg-white/5 text-orange-400">
                  Switch Live
                </span>
              </div>
              <div className="grid grid-cols-2 gap-1.5">
                {[
                  { id: "balsamiq", label: "✍️ Balsamiq Sans", sub: "Clean hand-drawn" },
                  { id: "permanent-marker", label: "🖊️ Permanent Marker", sub: "Bold marker" },
                  { id: "caveat", label: "📝 Caveat Casual", sub: "Natural script" },
                  { id: "comic-neue", label: "💬 Comic Neue", sub: "Friendly clean" },
                  { id: "handlee", label: "🖋️ Handlee", sub: "Rounded writing" },
                  { id: "architect", label: "📐 Architect", sub: "Blueprint draft" },
                ].map((f) => {
                  const isSelected = fontPersonality === f.id;
                  return (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => onFontPersonalityChange(f.id)}
                      className={`flex flex-col p-1.5 rounded-xl text-left transition cursor-pointer active:scale-95 ${
                        isSelected
                          ? "bg-gradient-to-r from-orange-500/20 to-amber-500/20 border border-orange-500/60 text-white shadow-sm"
                          : "bg-white/5 border border-white/5 text-zinc-400 hover:text-white hover:bg-white/10"
                      }`}
                    >
                      <span className="text-[11px] font-black truncate">{f.label}</span>
                      <span className="text-[9px] text-zinc-400 truncate">{f.sub}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Right: Scene Breakdown & Confirmation (7 cols) */}
          <div className="lg:col-span-7 flex flex-col justify-between space-y-4">
            <div className="space-y-3">
              <div className="rounded-2xl border border-white/10 bg-[#0E1526] p-4 flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-black text-white flex items-center gap-2">
                    <Layers3 size={16} className="text-orange-400" />
                    <span>Storyboard Scenes ({scenes.length} Scenes)</span>
                  </h3>
                  <p className="text-xs text-zinc-400 mt-0.5">Click any scene to preview the live marker drawing.</p>
                </div>
                <span className="px-2.5 py-1 rounded-full bg-white/5 border border-white/10 text-xs font-mono text-zinc-300">
                  {totalDuration}s Total
                </span>
              </div>

              {/* Scene List */}
              <div className="space-y-2 max-h-[340px] overflow-y-auto pr-1">
                {scenes.map((sc: any, idx: number) => (
                  <div
                    key={sc.id || idx}
                    onClick={() => jumpToScene(sc.startTime)}
                    className="group rounded-xl border border-white/10 bg-[#15151D] hover:bg-[#1C1C26] hover:border-orange-500/50 p-3 transition cursor-pointer flex items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white/5 border border-white/10 text-xs font-black text-zinc-300 group-hover:text-orange-400 group-hover:border-blue-500/40 transition">
                        #{idx + 1}
                      </div>
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-white truncate group-hover:text-orange-400 transition">
                          "{sc.headline}"
                        </div>
                        <div className="flex items-center gap-2 text-[10px] text-zinc-400 mt-0.5">
                          <span className="font-mono text-orange-400">
                            {Number(sc.startTime).toFixed(1)}s – {Number(sc.endTime).toFixed(1)}s
                          </span>
                          <span>•</span>
                          <span className="capitalize">{sc.archetype?.replace("_", " ") || "Explainer"}</span>
                          <span>•</span>
                          <span className="text-zinc-500">Icon: {sc.heroVisual?.drawingId || "Idea"}</span>
                        </div>
                      </div>
                    </div>

                    <button className="px-2.5 py-1 rounded-md bg-white/5 group-hover:bg-[#EA580C] text-zinc-400 group-hover:text-white text-[11px] font-bold transition flex items-center gap-1 shrink-0">
                      <Play size={10} className="fill-current" />
                      <span>Watch</span>
                    </button>
                  </div>
                ))}
              </div>
            </div>

            {/* Bottom Actions Card */}
            <div className="rounded-2xl border border-white/10 bg-[#0E1526] p-4 space-y-3">
              <div className="flex items-start gap-2.5 text-xs text-zinc-400">
                <CheckCircle2 size={16} className="text-emerald-400 shrink-0 mt-0.5" />
                <p>
                  Zero credit is charged for previews. Once you verify the drawing pacing and chosen font, proceed to render the final 1080p Full HD video.
                </p>
              </div>

              <div className="flex flex-col sm:flex-row items-center gap-3 pt-1">
                <button
                  type="button"
                  onClick={onClose}
                  className="w-full sm:w-auto px-5 py-3 rounded-xl border border-white/10 bg-white/5 hover:bg-white/10 text-zinc-300 hover:text-white text-xs font-bold transition cursor-pointer"
                >
                  ← Edit Script / Text
                </button>

                <button
                  type="button"
                  onClick={onConfirmRender}
                  disabled={isSubmitting}
                  className="w-full sm:flex-1 py-3 px-6 rounded-xl bg-gradient-to-r from-[#0052CC] via-[#EA580C] to-[#2563EB] text-white font-bold text-xs sm:text-sm hover:brightness-110 active:scale-98 transition shadow-lg shadow-orange-500/25 flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Clapperboard size={15} />
                  <span>Looks Great — Render 1080p Video (1 Credit)</span>
                  <ArrowRight size={14} />
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

```

### File: `components/dashboard/whiteboard/WhiteboardEditableWorkspace.tsx` (583 lines)

```tsx
"use client";

import React, { useRef, useState, useEffect, useMemo } from "react";
import { Player, type PlayerRef } from "@/components/preview/PreviewComingSoon";
import { WhiteboardVideo } from "@/VideoTypes/WHITEBOARD_VIDEO/VideoBuilder";
import type { WhiteboardScene } from "@/services/ai/whiteboardPlanner";
import {
  Play,
  Pause,
  RotateCcw,
  Layers,
  Type,
  Image as ImageIcon,
  Palette,
  Eye,
  EyeOff,
  MoveUp,
  MoveDown,
  GripVertical,
  Sparkles,
  ChevronRight,
  Edit2,
  Check,
  Download,
  Share2,
  Sliders,
  Volume2,
  Clock,
  ArrowLeft,
  RefreshCw,
  AudioWaveform,
  Hand,
} from "lucide-react";
import { WhiteboardDrawingPickerModal } from "./WhiteboardDrawingPickerModal";
import { MARKER_COLOR_PALETTE } from "@/components/dashboard/WhiteboardStudio";

interface WhiteboardEditableWorkspaceProps {
  initialScenes: WhiteboardScene[];
  audioUrl?: string;
  durationSeconds: number;
  fontPersonality: string;
  markerColor: string;
  handStyle: string;
  onBackToStudio?: () => void;
  onExportRender?: (updatedScenes: WhiteboardScene[]) => void;
  isExporting?: boolean;
}

export type SceneLayerType = "headline" | "hero_visual" | "accent_color" | "supporting_data" | "audio_timing";

export interface SceneLayerItem {
  id: string;
  type: SceneLayerType;
  label: string;
  subtitle: string;
  visible: boolean;
}

export function WhiteboardEditableWorkspace({
  initialScenes,
  audioUrl = "/whiteboard-preview.mp3",
  durationSeconds = 60,
  fontPersonality = "balsamiq",
  markerColor = "auto",
  handStyle = "right",
  onBackToStudio,
  onExportRender,
  isExporting = false,
}: WhiteboardEditableWorkspaceProps) {
  const playerRef = useRef<PlayerRef>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentFrame, setCurrentFrame] = useState(0);

  // Editable scenes state
  const [scenes, setScenes] = useState<WhiteboardScene[]>(initialScenes);
  const [activeSceneIndex, setActiveSceneIndex] = useState(0);
  const [selectedLayerId, setSelectedLayerId] = useState<SceneLayerType | null>("headline");

  // Inline editing state
  const [editingHeadline, setEditingHeadline] = useState(false);
  const [headlineDraft, setHeadlineDraft] = useState("");
  const [isDrawingPickerOpen, setIsDrawingPickerOpen] = useState(false);

  // Hidden layers tracking map: { [sceneId_layerType]: boolean }
  const [hiddenLayers, setHiddenLayers] = useState<Record<string, boolean>>({});

  // Sync current frame with Remotion player
  useEffect(() => {
    const player = playerRef.current;
    if (!player) return;

    const onFrameUpdate = (e: any) => {
      setCurrentFrame(e.detail.frame);
      const currentTime = e.detail.frame / 30;
      const idx = scenes.findIndex((s) => currentTime >= s.startTime && currentTime < s.endTime);
      if (idx !== -1 && idx !== activeSceneIndex) {
        setActiveSceneIndex(idx);
      }
    };
    const onPlay = () => setIsPlaying(true);
    const onPause = () => setIsPlaying(false);

    player.addEventListener("frameupdate", onFrameUpdate);
    player.addEventListener("play", onPlay);
    player.addEventListener("pause", onPause);

    return () => {
      player.removeEventListener("frameupdate", onFrameUpdate);
      player.removeEventListener("play", onPlay);
      player.removeEventListener("pause", onPause);
    };
  }, [scenes, activeSceneIndex]);

  const activeScene = scenes[activeSceneIndex] || scenes[0];

  // Update headline draft when active scene changes
  useEffect(() => {
    if (activeScene) {
      setHeadlineDraft(activeScene.headline || "");
      setEditingHeadline(false);
    }
  }, [activeSceneIndex, activeScene]);

  const togglePlay = () => {
    if (!playerRef.current) return;
    if (isPlaying) {
      playerRef.current.pause();
    } else {
      playerRef.current.play();
    }
  };

  const handleRestart = () => {
    if (!playerRef.current) return;
    playerRef.current.seekTo(0);
    playerRef.current.play();
  };

  const jumpToScene = (index: number) => {
    if (!playerRef.current || !scenes[index]) return;
    setActiveSceneIndex(index);
    const targetFrame = Math.round(scenes[index].startTime * 30);
    playerRef.current.seekTo(targetFrame);
  };

  // Save headline edit
  const handleSaveHeadline = () => {
    if (!headlineDraft.trim()) return;
    const updated = [...scenes];
    updated[activeSceneIndex] = {
      ...updated[activeSceneIndex],
      headline: headlineDraft.trim(),
    };
    setScenes(updated);
    setEditingHeadline(false);
  };

  // Replace drawing
  const handleReplaceDrawing = (drawingId: string, drawingName: string) => {
    const updated = [...scenes];
    updated[activeSceneIndex] = {
      ...updated[activeSceneIndex],
      heroVisual: {
        ...updated[activeSceneIndex].heroVisual,
        drawingId,
        label: drawingName,
      },
    };
    setScenes(updated);
  };

  // Change marker accent color for active scene
  const handleChangeSceneColor = (colorHex: string) => {
    const updated = [...scenes];
    updated[activeSceneIndex] = {
      ...updated[activeSceneIndex],
      accentColor: colorHex,
    };
    setScenes(updated);
  };

  // Toggle layer visibility
  const toggleLayerVisibility = (layerType: SceneLayerType) => {
    const key = `${activeScene.id}_${layerType}`;
    setHiddenLayers((prev) => ({
      ...prev,
      [key]: !prev[key],
    }));
  };

  // Active scene layers list
  const activeSceneLayers: SceneLayerItem[] = useMemo(() => {
    if (!activeScene) return [];

    const layers: SceneLayerItem[] = [
      {
        id: "headline",
        type: "headline",
        label: "Headline Text",
        subtitle: `"${activeScene.headline}"`,
        visible: !hiddenLayers[`${activeScene.id}_headline`],
      },
      {
        id: "hero_visual",
        type: "hero_visual",
        label: "Hero Illustration",
        subtitle: activeScene.heroVisual?.label || activeScene.heroVisual?.drawingId || "Vector Sketch",
        visible: !hiddenLayers[`${activeScene.id}_hero_visual`],
      },
      {
        id: "accent_color",
        type: "accent_color",
        label: "Marker Accent Stroke",
        subtitle: activeScene.accentColor || "#0066FF",
        visible: !hiddenLayers[`${activeScene.id}_accent_color`],
      },
      {
        id: "audio_timing",
        type: "audio_timing",
        label: "Voiceover Sync & Timing",
        subtitle: `${activeScene.startTime.toFixed(1)}s – ${activeScene.endTime.toFixed(1)}s (${(activeScene.endTime - activeScene.startTime).toFixed(1)}s duration)`,
        visible: true,
      },
    ];

    if (activeScene.supportingItems?.length || activeScene.statData || activeScene.comparisonData) {
      layers.push({
        id: "supporting_data",
        type: "supporting_data",
        label: "Supporting Structure",
        subtitle: `${activeScene.archetype.replace("_", " ")} layout`,
        visible: !hiddenLayers[`${activeScene.id}_supporting_data`],
      });
    }

    return layers;
  }, [activeScene, hiddenLayers]);

  // Composition props sent to live player
  const compositionProps = useMemo(() => {
    // Filter scenes with modified visibility / text
    const processedScenes = scenes.map((s) => {
      const isHeadlineHidden = hiddenLayers[`${s.id}_headline`];
      const isDrawingHidden = hiddenLayers[`${s.id}_hero_visual`];

      return {
        ...s,
        headline: isHeadlineHidden ? "" : s.headline,
        heroVisual: isDrawingHidden
          ? { ...s.heroVisual, drawingId: "none" }
          : s.heroVisual,
      };
    });

    return {
      mediaSrc: audioUrl,
      mediaType: "audio" as const,
      durationSeconds: Math.max(10, Math.round(durationSeconds)),
      scenes: processedScenes,
      fontPersonality,
      markerColor,
      handStyle,
      showHand: handStyle !== "none",
    };
  }, [scenes, audioUrl, durationSeconds, fontPersonality, markerColor, handStyle, hiddenLayers]);

  const currentTimeSec = (currentFrame / 30).toFixed(1);

  return (
    <div className="bg-[#0E1526]/95 text-white rounded-[28px] border border-white/10 shadow-2xl backdrop-blur-xl overflow-hidden p-5 sm:p-7 lg:p-8 animate-fadeIn relative">
      <div className="pointer-events-none absolute -right-24 -top-24 h-64 w-64 rounded-full bg-[#0066FF]/10 blur-3xl" />

      {/* Top Workspace Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-white/10">
        <div className="flex items-center gap-3">
          {onBackToStudio && (
            <button
              type="button"
              onClick={onBackToStudio}
              className="p-2.5 rounded-xl border border-white/10 bg-white/5 hover:bg-white/10 text-slate-300 hover:text-white transition cursor-pointer"
              title="Return to Studio"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
          )}
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-base sm:text-lg font-black text-white">
                Edit Video
              </h2>
              <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-[#0066FF]/15 text-[#3B82F6] border border-[#0066FF]/30 uppercase tracking-wider">
                Layers & Composition
              </span>
            </div>
            <p className="text-xs text-slate-400">
              Customize text, swap illustrations, adjust marker colors, and preview live animation
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {onExportRender && (
            <button
              type="button"
              onClick={() => onExportRender(scenes)}
              disabled={isExporting}
              className="flex items-center gap-2 px-6 py-2.5 rounded-xl bg-gradient-to-r from-[#0052CC] via-[#0066FF] to-[#2563EB] hover:brightness-110 active:scale-95 text-white font-bold text-xs transition shadow-lg shadow-blue-500/25 disabled:opacity-50 cursor-pointer"
            >
              {isExporting ? (
                <>
                  <RefreshCw className="w-4 h-4 animate-spin text-black" />
                  <span>Creating Video...</span>
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4 fill-black" />
                  <span>Create Video</span>
                </>
              )}
            </button>
          )}
        </div>
      </div>

      {/* Main Grid: Player on Left, Layer Editor on Right */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 pt-6 items-start">
        {/* Left: 9:16 Remotion Player (5 cols) */}
        <div className="lg:col-span-5 flex flex-col items-center">
          <div className="relative w-full max-w-[320px] aspect-[9/16] rounded-3xl border border-white/15 bg-white shadow-2xl overflow-hidden ring-1 ring-white/10">
            <Player
              ref={playerRef}
              component={WhiteboardVideo}
              inputProps={compositionProps as any}
              durationInFrames={Math.round(durationSeconds * 30)}
              compositionWidth={1080}
              compositionHeight={1920}
              fps={30}
              style={{ width: "100%", height: "100%" }}
              controls={false}
              autoPlay={false}
              loop={true}
              clickToPlay={true}
              spaceKeyToPlayOrPause={true}
              acknowledgeRemotionLicense
            />
          </div>

          {/* Player Controls Bar */}
          <div className="w-full max-w-[320px] mt-4 flex items-center justify-between gap-3 bg-[#151E30] border border-white/10 rounded-2xl p-3 shadow-lg">
            <button
              type="button"
              onClick={togglePlay}
              className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-gradient-to-r from-[#0052CC] to-[#0066FF] text-white font-bold text-xs hover:brightness-110 active:scale-95 transition cursor-pointer shadow-md shadow-blue-500/20"
            >
              {isPlaying ? <Pause size={14} className="fill-black" /> : <Play size={14} className="fill-black ml-0.5" />}
              <span>{isPlaying ? "Pause" : "Play"}</span>
            </button>
            <button
              type="button"
              onClick={handleRestart}
              className="flex items-center gap-1.5 px-3 py-2 rounded-xl border border-white/10 bg-white/5 hover:bg-white/10 text-slate-300 hover:text-white font-bold text-xs transition cursor-pointer"
            >
              <RotateCcw size={12} />
              <span>Restart</span>
            </button>
            <span className="font-mono text-xs text-[#3B82F6]">
              {currentTimeSec}s / {durationSeconds}s
            </span>
          </div>
        </div>

        {/* Right: Scene Timeline & Layer Inspector (7 cols) */}
        <div className="lg:col-span-7 space-y-6">
          {/* Horizontal Scene Timeline Strip */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5 text-blue-400" />
                <span>Scenes Timeline ({scenes.length} Scenes)</span>
              </span>
              <span className="text-[11px] text-slate-400">Tap scene to jump & edit</span>
            </div>

            <div className="flex items-center gap-2 overflow-x-auto scrollbar-none pb-2">
              {scenes.map((scene, idx) => {
                const isActive = activeSceneIndex === idx;

                return (
                  <button
                    key={scene.id || idx}
                    type="button"
                    onClick={() => jumpToScene(idx)}
                    className={`flex flex-col p-3 rounded-2xl border text-left shrink-0 transition-all cursor-pointer ${
                      isActive
                        ? "bg-[#0066FF]/15 border-[#0066FF] text-white ring-1 ring-[#0066FF]/40 shadow-lg shadow-[#0066FF]/10"
                        : "bg-[#151E30] border-white/10 text-slate-400 hover:text-white hover:bg-[#1A253C]"
                    }`}
                    style={{ minWidth: "125px" }}
                  >
                    <div className="flex items-center justify-between gap-1 mb-1">
                      <span className="text-[10px] font-black uppercase text-[#3B82F6]">
                        Scene #{idx + 1}
                      </span>
                      <span className="text-[9px] font-mono text-slate-400">
                        {scene.startTime.toFixed(1)}s
                      </span>
                    </div>
                    <span className="text-xs font-bold text-white truncate max-w-[115px]">
                      {scene.headline || "Scene Beat"}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Active Scene Layer Inspector */}
          {activeScene && (
            <div className="bg-[#151E30]/80 rounded-2xl border border-white/10 p-5 sm:p-6 space-y-5">
              {/* Scene Header */}
              <div className="flex items-center justify-between pb-3 border-b border-white/10">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-xl bg-[#0066FF]/20 border border-[#0066FF]/30 text-[#3B82F6] font-black text-xs flex items-center justify-center">
                    #{activeSceneIndex + 1}
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-white">
                      Scene #{activeSceneIndex + 1} Layers
                    </h3>
                    <p className="text-[11px] text-slate-400 font-mono">
                      {activeScene.startTime.toFixed(1)}s – {activeScene.endTime.toFixed(1)}s ({activeScene.archetype.replace("_", " ")})
                    </p>
                  </div>
                </div>

                {/* Accent Color Swatch Quick Picker */}
                <div className="flex items-center gap-1.5">
                  <span className="text-[10px] font-semibold text-slate-400 mr-1 hidden sm:inline-block">Marker:</span>
                  {MARKER_COLOR_PALETTE.filter(m => m.id !== "auto").map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => handleChangeSceneColor(m.hex)}
                      className={`w-5 h-5 rounded-full border transition-transform cursor-pointer ${
                        activeScene.accentColor === m.hex
                          ? "scale-125 ring-2 ring-white"
                          : "hover:scale-110"
                      }`}
                      style={{ backgroundColor: m.hex, borderColor: m.ringHex }}
                      title={m.name}
                    />
                  ))}
                </div>
              </div>

              {/* Layers List */}
              <div className="space-y-2.5">
                {activeSceneLayers.map((layer) => {
                  const isSelected = selectedLayerId === layer.type;

                  return (
                    <div
                      key={layer.id}
                      className={`p-3 rounded-xl border transition-all ${
                        isSelected
                          ? "bg-[#1A253C] border-[#0066FF]/60 ring-1 ring-[#0066FF]/30"
                          : "bg-[#151E30] border-white/10 hover:border-white/20"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-3">
                        <div
                          className="flex items-center gap-3 min-w-0 flex-1 cursor-pointer"
                          onClick={() => setSelectedLayerId(layer.type)}
                        >
                          <div className="w-8 h-8 rounded-lg bg-slate-700 text-slate-300 flex items-center justify-center shrink-0">
                            {layer.type === "headline" && <Type className="w-4 h-4 text-[#3B82F6]" />}
                            {layer.type === "hero_visual" && <ImageIcon className="w-4 h-4 text-blue-400" />}
                            {layer.type === "accent_color" && <Palette className="w-4 h-4 text-rose-400" />}
                            {layer.type === "supporting_data" && <Layers className="w-4 h-4 text-purple-400" />}
                            {layer.type === "audio_timing" && <AudioWaveform className="w-4 h-4 text-emerald-400" />}
                          </div>
                          <div className="min-w-0">
                            <span className="text-xs font-bold text-white block">
                              {layer.label}
                            </span>
                            <span className="text-[11px] text-slate-400 truncate block">
                              {layer.subtitle}
                            </span>
                          </div>
                        </div>

                        {/* Layer Actions */}
                        <div className="flex items-center gap-1.5 shrink-0">
                          {layer.type === "headline" && (
                            <button
                              type="button"
                              onClick={() => {
                                setSelectedLayerId("headline");
                                setEditingHeadline(true);
                              }}
                              className="p-1.5 rounded-lg bg-slate-700 hover:bg-slate-600 text-slate-300 hover:text-white transition"
                              title="Edit text"
                            >
                              <Edit2 className="w-3.5 h-3.5" />
                            </button>
                          )}

                          {layer.type === "hero_visual" && (
                            <button
                              type="button"
                              onClick={() => setIsDrawingPickerOpen(true)}
                              className="px-2.5 py-1 rounded-lg bg-slate-700 hover:bg-[#0066FF] hover:text-white text-xs font-bold text-slate-200 transition"
                            >
                              Change
                            </button>
                          )}

                          {layer.type !== "audio_timing" && (
                            <button
                              type="button"
                              onClick={() => toggleLayerVisibility(layer.type)}
                              className={`p-1.5 rounded-lg transition cursor-pointer ${
                                layer.visible
                                  ? "bg-white/10 text-slate-300 hover:bg-white/20 hover:text-white"
                                  : "bg-rose-500/20 text-rose-400 border border-rose-500/40"
                              }`}
                              title={layer.visible ? "Hide layer" : "Show layer"}
                            >
                              {layer.visible ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                            </button>
                          )}
                        </div>
                      </div>

                      {/* Inline Headline Text Editor */}
                      {layer.type === "headline" && editingHeadline && (
                        <div className="mt-3 pt-3 border-t border-white/10 flex items-center gap-2">
                          <input
                            type="text"
                            value={headlineDraft}
                            onChange={(e) => setHeadlineDraft(e.target.value)}
                            onKeyDown={(e) => e.key === "Enter" && handleSaveHeadline()}
                            placeholder="Type new headline text..."
                            className="flex-1 px-3 py-1.5 rounded-lg bg-[#070B14] border border-white/20 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-[#0066FF]"
                            autoFocus
                          />
                          <button
                            type="button"
                            onClick={handleSaveHeadline}
                            className="px-3.5 py-1.5 rounded-lg bg-gradient-to-r from-[#0052CC] to-[#0066FF] text-white text-xs font-bold hover:brightness-110 cursor-pointer"
                          >
                            Save
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditingHeadline(false)}
                            className="px-2 py-1.5 text-xs text-slate-400 hover:text-white cursor-pointer"
                          >
                            Cancel
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Hero Visual Drawing Replacement Modal */}
      <WhiteboardDrawingPickerModal
        isOpen={isDrawingPickerOpen}
        onClose={() => setIsDrawingPickerOpen(false)}
        currentDrawingId={activeScene?.heroVisual?.drawingId || ""}
        onSelectDrawing={handleReplaceDrawing}
      />
    </div>
  );
}


```

### File: `components/dashboard/whiteboard/WhiteboardFontDrawer.tsx` (209 lines)

```tsx
"use client";

import React, { useState, useMemo } from "react";
import { Type, Search, X, Check, ChevronDown } from "lucide-react";
import { WHITEBOARD_FONTS_CATALOG } from "@/components/dashboard/WhiteboardStudio";

interface WhiteboardFontDrawerProps {
  selectedFontId: string;
  onSelectFont: (fontId: string) => void;
}

export function WhiteboardFontDrawer({
  selectedFontId,
  onSelectFont,
}: WhiteboardFontDrawerProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string>("All");

  const selectedFont = useMemo(() => {
    return (
      WHITEBOARD_FONTS_CATALOG.find((f) => f.id === selectedFontId) ||
      WHITEBOARD_FONTS_CATALOG[0]
    );
  }, [selectedFontId]);

  const categories = useMemo(() => {
    const cats = new Set<string>();
    cats.add("All");
    WHITEBOARD_FONTS_CATALOG.forEach((f) => {
      if (f.badge) cats.add(f.badge);
    });
    return Array.from(cats);
  }, []);

  const filteredFonts = useMemo(() => {
    return WHITEBOARD_FONTS_CATALOG.filter((font) => {
      const matchesSearch =
        font.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        font.desc.toLowerCase().includes(searchQuery.toLowerCase());
      const matchesCategory =
        selectedCategory === "All" || font.badge === selectedCategory;
      return matchesSearch && matchesCategory;
    });
  }, [searchQuery, selectedCategory]);

  return (
    <>
      {/* Compact Trigger Button */}
      <button
        type="button"
        onClick={() => setIsOpen(true)}
        className="group flex items-center justify-between gap-3 px-3.5 py-3 rounded-2xl border border-white/10 bg-[#151E30] hover:border-[#0066FF]/50 hover:bg-[#1A253C] transition-all text-left shadow-xs w-full cursor-pointer"
      >
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-8 h-8 rounded-xl bg-blue-500/20 border border-blue-500/30 text-blue-400 flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
            <Type className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
              Font Personality
            </div>
            <div className="text-xs font-bold text-white truncate">
              {selectedFont.name}
            </div>
          </div>
        </div>
        <div className="flex items-center gap-1.5 shrink-0 text-slate-400 group-hover:text-[#3B82F6] transition-colors">
          <span className="text-[11px] font-semibold hidden sm:inline-block">Change</span>
          <ChevronDown className="w-4 h-4" />
        </div>
      </button>

      {/* Expandable Library Modal */}
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-md animate-fadeIn">
          <div className="bg-[#0E1526] rounded-3xl border border-white/10 w-full max-w-xl max-h-[85vh] flex flex-col shadow-2xl overflow-hidden">
            {/* Header */}
            <div className="px-5 py-4 border-b border-white/10 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-blue-500/20 border border-blue-500/30 text-blue-400 flex items-center justify-center">
                  <Type className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-white">Whiteboard Font Library</h3>
                  <p className="text-xs text-slate-400">Select the handwriting font used for all sketch text</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="p-1.5 rounded-xl text-slate-400 hover:text-white hover:bg-white/10 transition cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Search & Categories */}
            <div className="p-4 space-y-3 border-b border-white/10 bg-[#070B14]/40">
              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Search handwriting font styles..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-9 pr-8 py-2 rounded-xl border border-white/10 bg-[#070B14] text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-[#0066FF] focus:ring-1 focus:ring-[#0066FF]"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery("")}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              {/* Categories */}
              <div className="flex items-center gap-1.5 overflow-x-auto scrollbar-none pb-1">
                {categories.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setSelectedCategory(cat)}
                    className={`px-3 py-1 rounded-lg text-xs font-bold whitespace-nowrap transition cursor-pointer ${
                      selectedCategory === cat
                        ? "bg-[#0066FF] text-white font-bold"
                        : "bg-[#151E30] text-slate-300 hover:text-white"
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            </div>

            {/* Font Grid */}
            <div className="flex-1 overflow-y-auto p-4 grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {filteredFonts.map((font) => {
                const isSelected = selectedFontId === font.id;

                return (
                  <button
                    key={font.id}
                    type="button"
                    onClick={() => {
                      onSelectFont(font.id);
                      setIsOpen(false);
                    }}
                    className={`flex flex-col justify-between p-3.5 rounded-2xl border text-left transition-all cursor-pointer ${
                      isSelected
                        ? "bg-[#0066FF]/15 border-[#0066FF] ring-1 ring-[#0066FF]/30 text-white"
                        : "bg-[#151E30] border-white/10 hover:border-white/20 text-slate-300 hover:text-white"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 mb-2">
                      <div className="flex items-center gap-1.5">
                        <span className="text-xs font-bold text-white truncate">
                          {font.name}
                        </span>
                        {font.badge && (
                          <span className="px-1.5 py-0.2 rounded text-[9px] font-bold bg-white/10 text-slate-300 border border-white/10">
                            {font.badge}
                          </span>
                        )}
                      </div>
                      {isSelected && (
                        <span className="w-5 h-5 rounded-full bg-[#0066FF] text-white flex items-center justify-center shrink-0">
                          <Check className="w-3 h-3 stroke-[3]" />
                        </span>
                      )}
                    </div>

                    {/* Font Preview Sample */}
                    <div
                      style={{ fontFamily: font.cssFamily }}
                      className="text-base text-white py-2 px-3 bg-[#070B14] rounded-xl border border-white/10 line-clamp-1"
                    >
                      {font.sample}
                    </div>

                    <p className="text-[10px] text-slate-400 mt-2 truncate">
                      {font.desc}
                    </p>
                  </button>
                );
              })}
            </div>

            {/* Footer */}
            <div className="p-3 border-t border-white/10 bg-[#070B14]/60 flex items-center justify-end">
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="px-5 py-2 rounded-xl text-xs font-bold bg-gradient-to-r from-[#0052CC] to-[#0066FF] text-white hover:brightness-110 transition cursor-pointer"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}


```

### File: `components/dashboard/whiteboard/WhiteboardMarkerDrawer.tsx` (116 lines)

```tsx
"use client";

import React, { useState, useMemo } from "react";
import { Palette, Check, ChevronDown, Sparkles } from "lucide-react";
import { MARKER_COLOR_PALETTE } from "@/components/dashboard/WhiteboardStudio";

interface WhiteboardMarkerDrawerProps {
  selectedColorId: string;
  onSelectColor: (colorId: string) => void;
}

export function WhiteboardMarkerDrawer({
  selectedColorId,
  onSelectColor,
}: WhiteboardMarkerDrawerProps) {
  const [isOpen, setIsOpen] = useState(false);

  const selectedMarker = useMemo(() => {
    return (
      MARKER_COLOR_PALETTE.find((m) => m.id === selectedColorId) ||
      MARKER_COLOR_PALETTE[0]
    );
  }, [selectedColorId]);

  return (
    <div className="relative">
      {/* Compact Trigger Button */}
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className="group flex items-center justify-between gap-3 px-3.5 py-3 rounded-2xl border border-white/10 bg-[#151E30] hover:border-[#0066FF]/50 hover:bg-[#1A253C] transition-all text-left shadow-xs w-full cursor-pointer"
      >
        <div className="flex items-center gap-2.5 min-w-0">
          <div
            className="w-8 h-8 rounded-xl flex items-center justify-center shrink-0 border shadow-xs group-hover:scale-105 transition-transform"
            style={{
              backgroundColor: selectedMarker.id === "auto" ? "#2563EB" : selectedMarker.hex,
              borderColor: selectedMarker.ringHex || "rgba(255,255,255,0.2)",
            }}
          >
            {selectedMarker.id === "auto" ? (
              <Sparkles className="w-4 h-4 text-white" />
            ) : (
              <Palette className="w-4 h-4 text-white" />
            )}
          </div>
          <div className="min-w-0">
            <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
              Marker Color
            </div>
            <div className="text-xs font-bold text-white truncate">
              {selectedMarker.name}
            </div>
          </div>
        </div>
        <div className="flex items-center gap-1.5 shrink-0 text-slate-400 group-hover:text-[#3B82F6] transition-colors">
          <span className="text-[11px] font-semibold hidden sm:inline-block">
            {isOpen ? "Close" : "Change"}
          </span>
          <ChevronDown
            className={`w-4 h-4 transition-transform duration-200 ${
              isOpen ? "rotate-180" : ""
            }`}
          />
        </div>
      </button>

      {/* Expandable Palette Panel */}
      {isOpen && (
        <div className="mt-2 p-3.5 bg-[#0E1526] rounded-2xl border border-white/10 shadow-2xl space-y-2.5 animate-fadeIn z-30">
          <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider px-1">
            Choose Marker Palette
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
            {MARKER_COLOR_PALETTE.map((marker) => {
              const isSelected = selectedColorId === marker.id;

              return (
                <button
                  key={marker.id}
                  type="button"
                  onClick={() => {
                    onSelectColor(marker.id);
                    setIsOpen(false);
                  }}
                  className={`flex items-center gap-2.5 p-2 rounded-xl border text-left transition-all cursor-pointer ${
                    isSelected
                      ? "bg-[#0066FF]/15 border-[#0066FF] ring-1 ring-[#0066FF]/30 text-white"
                      : "bg-[#151E30] border-white/10 hover:border-white/20 text-slate-300 hover:text-white"
                  }`}
                >
                  <div
                    className="w-5 h-5 rounded-full shrink-0 flex items-center justify-center border shadow-xs"
                    style={{
                      backgroundColor: marker.id === "auto" ? "#2563EB" : marker.hex,
                      borderColor: marker.ringHex,
                    }}
                  >
                    {isSelected && <Check className="w-3 h-3 text-white" />}
                  </div>
                  <div className="min-w-0">
                    <span className="text-xs font-bold block truncate">
                      {marker.name}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}


```

### File: `components/dashboard/whiteboard/WhiteboardHandDrawer.tsx` (106 lines)

```tsx
"use client";

import React, { useState, useMemo } from "react";
import { Hand, Check, ChevronDown, Zap } from "lucide-react";
import { HAND_DRAWING_STYLES } from "@/components/dashboard/WhiteboardStudio";

interface WhiteboardHandDrawerProps {
  selectedHandId: string;
  onSelectHand: (handId: string) => void;
}

export function WhiteboardHandDrawer({
  selectedHandId,
  onSelectHand,
}: WhiteboardHandDrawerProps) {
  const [isOpen, setIsOpen] = useState(false);

  const selectedHand = useMemo(() => {
    return (
      HAND_DRAWING_STYLES.find((h) => h.id === selectedHandId) ||
      HAND_DRAWING_STYLES[0]
    );
  }, [selectedHandId]);

  return (
    <div className="relative">
      {/* Compact Trigger Button */}
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className="group flex items-center justify-between gap-3 px-3.5 py-3 rounded-2xl border border-white/10 bg-[#151E30] hover:border-[#0066FF]/50 hover:bg-[#1A253C] transition-all text-left shadow-xs w-full cursor-pointer"
      >
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-8 h-8 rounded-xl bg-emerald-500/20 border border-emerald-500/30 text-emerald-400 flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform text-sm">
            {selectedHand.icon || "✋"}
          </div>
          <div className="min-w-0">
            <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
              Hand Sketch Style
            </div>
            <div className="text-xs font-bold text-white truncate">
              {selectedHand.name}
            </div>
          </div>
        </div>
        <div className="flex items-center gap-1.5 shrink-0 text-slate-400 group-hover:text-[#3B82F6] transition-colors">
          <span className="text-[11px] font-semibold hidden sm:inline-block">
            {isOpen ? "Close" : "Change"}
          </span>
          <ChevronDown
            className={`w-4 h-4 transition-transform duration-200 ${
              isOpen ? "rotate-180" : ""
            }`}
          />
        </div>
      </button>

      {/* Expandable Hand Style Options */}
      {isOpen && (
        <div className="mt-2 p-3.5 bg-[#0E1526] rounded-2xl border border-white/10 shadow-2xl space-y-2.5 animate-fadeIn z-30">
          <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider px-1">
            Choose Drawing Hand
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            {HAND_DRAWING_STYLES.map((hand) => {
              const isSelected = selectedHandId === hand.id;

              return (
                <button
                  key={hand.id}
                  type="button"
                  onClick={() => {
                    onSelectHand(hand.id);
                    setIsOpen(false);
                  }}
                  className={`flex items-center gap-2.5 p-2.5 rounded-xl border text-left transition-all cursor-pointer ${
                    isSelected
                      ? "bg-[#0066FF]/15 border-[#0066FF] ring-1 ring-[#0066FF]/30 text-white"
                      : "bg-[#151E30] border-white/10 hover:border-white/20 text-slate-300 hover:text-white"
                  }`}
                >
                  <span className="text-lg shrink-0">{hand.icon}</span>
                  <div className="min-w-0 flex-1">
                    <span className="text-xs font-bold block truncate">
                      {hand.name}
                    </span>
                    <span className="text-[10px] text-slate-400 block truncate">
                      {hand.badge}
                    </span>
                  </div>
                  {isSelected && (
                    <span className="w-4 h-4 rounded-full bg-[#0066FF] text-white flex items-center justify-center shrink-0">
                      <Check className="w-2.5 h-2.5 stroke-[3]" />
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}


```

### File: `components/dashboard/whiteboard/WhiteboardMusicDrawer.tsx` (328 lines)

```tsx
"use client";

import React, { useState, useRef, useEffect, useMemo } from "react";
import { toAssetUrl } from "@/lib/assets/assetBaseUrl";
import {
  Music,
  Play,
  Pause,
  Search,
  X,
  Check,
  Volume2,
  VolumeX,
  ChevronDown,
  Sparkles,
} from "lucide-react";
import { AWS_BGM_TRACKS } from "@/UILibrary/BackgroundMusic";

interface WhiteboardMusicDrawerProps {
  selectedTrackId: string;
  onSelectTrack: (trackId: string) => void;
  volume: number;
  onVolumeChange: (vol: number) => void;
}

export function WhiteboardMusicDrawer({
  selectedTrackId,
  onSelectTrack,
  volume,
  onVolumeChange,
}: WhiteboardMusicDrawerProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string>("All");
  const [auditionTrackId, setAuditionTrackId] = useState<string | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  const selectedTrack = useMemo(() => {
    return (
      AWS_BGM_TRACKS.find((t) => t.id === selectedTrackId) ||
      AWS_BGM_TRACKS[0]
    );
  }, [selectedTrackId]);

  const categories = useMemo(() => {
    const cats = new Set<string>();
    cats.add("All");
    AWS_BGM_TRACKS.forEach((t) => {
      if (t.category && t.id !== "none") cats.add(t.category);
    });
    return Array.from(cats);
  }, []);

  const filteredTracks = useMemo(() => {
    return AWS_BGM_TRACKS.filter((track) => {
      const matchesSearch =
        track.label.toLowerCase().includes(searchQuery.toLowerCase()) ||
        track.desc.toLowerCase().includes(searchQuery.toLowerCase()) ||
        track.category.toLowerCase().includes(searchQuery.toLowerCase());
      const matchesCategory =
        selectedCategory === "All" || track.category === selectedCategory;
      return matchesSearch && matchesCategory;
    });
  }, [searchQuery, selectedCategory]);

  const handleToggleAudition = (track: (typeof AWS_BGM_TRACKS)[0]) => {
    if (track.path === "none") {
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current = null;
      }
      setAuditionTrackId(null);
      return;
    }

    if (auditionTrackId === track.id) {
      if (audioRef.current) {
        audioRef.current.pause();
      }
      setAuditionTrackId(null);
      return;
    }

    if (audioRef.current) {
      audioRef.current.pause();
    }

    const audioUrl = toAssetUrl(track.path);
    const newAudio = new Audio(audioUrl);
    newAudio.volume = Math.max(0.75, Math.min(1.0, (volume || 0.12) * 5));
    newAudio.play().catch((err) => {
      console.warn("Could not play audition track:", err);
    });
    newAudio.onended = () => setAuditionTrackId(null);
    audioRef.current = newAudio;
    setAuditionTrackId(track.id);
  };

  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.volume = volume;
    }
  }, [volume]);

  useEffect(() => {
    return () => {
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current = null;
      }
    };
  }, []);

  return (
    <>
      {/* Compact Trigger Button */}
      <button
        type="button"
        onClick={() => setIsOpen(true)}
        className="group flex items-center justify-between gap-3 px-3.5 py-3 rounded-2xl border border-white/10 bg-[#151E30] hover:border-[#0066FF]/50 hover:bg-[#1A253C] transition-all text-left shadow-xs w-full cursor-pointer"
      >
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-8 h-8 rounded-xl bg-[#0066FF]/20 border border-[#0066FF]/30 text-[#3B82F6] flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
            <Music className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
              Background Music
            </div>
            <div className="text-xs font-bold text-white truncate">
              {selectedTrack.id === "none" ? "No Music (Narration Only)" : selectedTrack.label}
            </div>
          </div>
        </div>
        <div className="flex items-center gap-1.5 shrink-0 text-slate-400 group-hover:text-[#3B82F6] transition-colors">
          <span className="text-[11px] font-semibold hidden sm:inline-block">Change</span>
          <ChevronDown className="w-4 h-4" />
        </div>
      </button>

      {/* Expandable Library Modal */}
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-md animate-fadeIn">
          <div className="bg-[#0E1526] rounded-3xl border border-white/10 w-full max-w-xl max-h-[85vh] flex flex-col shadow-2xl overflow-hidden">
            {/* Header */}
            <div className="px-5 py-4 border-b border-white/10 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-[#0066FF]/20 border border-[#0066FF]/30 text-[#3B82F6] flex items-center justify-center">
                  <Music className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-white">Background Music Library</h3>
                  <p className="text-xs text-slate-400">Pick a background track or audition before choosing</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  if (audioRef.current) audioRef.current.pause();
                  setAuditionTrackId(null);
                  setIsOpen(false);
                }}
                className="p-1.5 rounded-xl text-slate-400 hover:text-white hover:bg-white/10 transition cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Volume Control Bar */}
            <div className="px-5 py-3 bg-[#070B14]/60 border-b border-white/10 flex items-center justify-between gap-4">
              <div className="flex items-center gap-2 text-xs font-semibold text-slate-200 shrink-0">
                {volume === 0 ? <VolumeX className="w-4 h-4 text-slate-500" /> : <Volume2 className="w-4 h-4 text-[#3B82F6]" />}
                <span>Volume: {Math.round(volume * 100)}%</span>
              </div>
              <input
                type="range"
                min="0"
                max="0.4"
                step="0.01"
                value={volume}
                onChange={(e) => onVolumeChange(parseFloat(e.target.value))}
                className="w-40 sm:w-56 h-1.5 bg-white/10 rounded-lg appearance-none cursor-pointer accent-[#0066FF]"
              />
            </div>

            {/* Search & Categories */}
            <div className="p-4 space-y-3 border-b border-white/10 bg-[#070B14]/40">
              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Search music by name, vibe or genre..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-9 pr-8 py-2 rounded-xl border border-white/10 bg-[#070B14] text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-[#0066FF] focus:ring-1 focus:ring-[#0066FF]"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery("")}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              {/* Categories */}
              <div className="flex items-center gap-1.5 overflow-x-auto scrollbar-none pb-1">
                {categories.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setSelectedCategory(cat)}
                    className={`px-3 py-1 rounded-lg text-xs font-bold whitespace-nowrap transition cursor-pointer ${
                      selectedCategory === cat
                        ? "bg-[#0066FF] text-white font-bold"
                        : "bg-[#151E30] text-slate-300 hover:text-white"
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            </div>

            {/* Track List */}
            <div className="flex-1 overflow-y-auto p-4 space-y-2">
              {filteredTracks.map((track) => {
                const isSelected = selectedTrackId === track.id;
                const isAuditioning = auditionTrackId === track.id;

                return (
                  <div
                    key={track.id}
                    className={`flex items-center justify-between p-3 rounded-2xl border transition-all ${
                      isSelected
                        ? "bg-[#0066FF]/15 border-[#0066FF] ring-1 ring-[#0066FF]/30 text-white"
                        : "bg-[#151E30] border-white/10 hover:border-white/20 text-slate-300 hover:text-white"
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      {track.path !== "none" ? (
                        <button
                          type="button"
                          onClick={() => handleToggleAudition(track)}
                          className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 transition-transform active:scale-95 cursor-pointer ${
                            isAuditioning
                              ? "bg-[#0066FF] text-white shadow-md shadow-[#0066FF]/30"
                              : "bg-white/10 text-white hover:bg-white/20"
                          }`}
                          title={isAuditioning ? "Pause audition" : "Audition track"}
                        >
                          {isAuditioning ? <Pause className="w-4 h-4 fill-black" /> : <Play className="w-4 h-4 ml-0.5 fill-white" />}
                        </button>
                      ) : (
                        <div className="w-9 h-9 rounded-xl bg-white/5 text-slate-500 flex items-center justify-center shrink-0">
                          <VolumeX className="w-4 h-4" />
                        </div>
                      )}

                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-bold text-white truncate">
                            {track.label}
                          </span>
                          {track.category && track.id !== "none" && (
                            <span className="px-1.5 py-0.5 rounded text-[9px] font-bold bg-white/10 text-slate-300 border border-white/10">
                              {track.category}
                            </span>
                          )}
                        </div>
                        <p className="text-[11px] text-slate-400 truncate mt-0.5">
                          {track.desc}
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        onSelectTrack(track.id);
                        if (audioRef.current) audioRef.current.pause();
                        setAuditionTrackId(null);
                        setIsOpen(false);
                      }}
                      className={`px-3 py-1.5 rounded-xl text-xs font-bold transition flex items-center gap-1.5 shrink-0 cursor-pointer ${
                        isSelected
                          ? "bg-gradient-to-r from-[#0052CC] to-[#0066FF] text-white font-bold"
                          : "bg-white/10 hover:bg-white/20 text-white"
                      }`}
                    >
                      {isSelected ? (
                        <>
                          <Check className="w-3.5 h-3.5 stroke-[3]" />
                          <span>Selected</span>
                        </>
                      ) : (
                        <span>Select</span>
                      )}
                    </button>
                  </div>
                );
              })}
            </div>

            {/* Footer */}
            <div className="p-3 border-t border-white/10 bg-[#070B14]/60 flex items-center justify-end">
              <button
                type="button"
                onClick={() => {
                  if (audioRef.current) audioRef.current.pause();
                  setAuditionTrackId(null);
                  setIsOpen(false);
                }}
                className="px-5 py-2 rounded-xl text-xs font-bold bg-gradient-to-r from-[#0052CC] to-[#0066FF] text-white hover:brightness-110 transition cursor-pointer"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}


```

### File: `components/dashboard/whiteboard/WhiteboardDrawingPickerModal.tsx` (185 lines)

```tsx
"use client";

import React, { useState, useMemo } from "react";
import { Search, X, Check, Sparkles, Image as ImageIcon } from "lucide-react";
import { WHITEBOARD_VECTOR_DRAWINGS, type VectorDrawingDef } from "@/lib/whiteboard/vectorDrawings";

interface WhiteboardDrawingPickerModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentDrawingId: string;
  onSelectDrawing: (drawingId: string, drawingName: string) => void;
}

export function WhiteboardDrawingPickerModal({
  isOpen,
  onClose,
  currentDrawingId,
  onSelectDrawing,
}: WhiteboardDrawingPickerModalProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string>("All");

  const drawingsList: VectorDrawingDef[] = useMemo(() => {
    return Object.values(WHITEBOARD_VECTOR_DRAWINGS);
  }, []);

  const categories = useMemo(() => {
    const cats = new Set<string>();
    cats.add("All");
    drawingsList.forEach((d) => {
      if (d.category) cats.add(d.category);
    });
    return Array.from(cats);
  }, [drawingsList]);

  const filteredDrawings = useMemo(() => {
    return drawingsList.filter((d) => {
      const q = searchQuery.toLowerCase();
      const matchesSearch =
        d.name.toLowerCase().includes(q) ||
        d.id.toLowerCase().includes(q) ||
        (d.keywords && d.keywords.some((k) => k.toLowerCase().includes(q)));
      const matchesCategory =
        selectedCategory === "All" || d.category === selectedCategory;
      return matchesSearch && matchesCategory;
    });
  }, [drawingsList, searchQuery, selectedCategory]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-md animate-fadeIn">
      <div className="bg-[#0E1526] rounded-3xl border border-white/10 w-full max-w-2xl max-h-[85vh] flex flex-col shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="px-5 py-4 border-b border-white/10 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-[#0066FF]/20 border border-[#0066FF]/30 text-[#3B82F6] flex items-center justify-center">
              <Sparkles className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-white">Choose Hero Visual Drawing</h3>
              <p className="text-xs text-slate-400">Pick an animated vector drawing for this whiteboard scene</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-xl text-slate-400 hover:text-white hover:bg-white/10 transition cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Search & Categories */}
        <div className="p-4 space-y-3 border-b border-white/10 bg-[#070B14]/40">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search drawings by name or concept (doctor, money, rocket, trophy...)"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-8 py-2 rounded-xl border border-white/10 bg-[#070B14] text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-[#0066FF] focus:ring-1 focus:ring-[#0066FF]"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery("")}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto scrollbar-none pb-1">
            {categories.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                className={`px-3 py-1 rounded-lg text-xs font-bold capitalize whitespace-nowrap transition cursor-pointer ${
                  selectedCategory === cat
                    ? "bg-[#0066FF] text-white font-bold"
                    : "bg-[#151E30] text-slate-300 hover:text-white"
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        {/* Grid of Vector Drawings */}
        <div className="flex-1 overflow-y-auto p-4 grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
          {filteredDrawings.map((drawing) => {
            const isSelected = currentDrawingId === drawing.id;

            return (
              <button
                key={drawing.id}
                type="button"
                onClick={() => {
                  onSelectDrawing(drawing.id, drawing.name);
                  onClose();
                }}
                className={`flex flex-col items-center p-3.5 rounded-2xl border text-center transition-all cursor-pointer group ${
                  isSelected
                    ? "bg-[#0066FF]/15 border-[#0066FF] ring-1 ring-[#0066FF]/30 text-white"
                    : "bg-[#151E30] border-white/10 hover:border-white/20 text-slate-300 hover:text-white"
                }`}
              >
                {/* SVG Stroke Preview */}
                <div className="w-16 h-16 rounded-xl bg-[#070B14] border border-white/10 flex items-center justify-center p-2.5 mb-2 group-hover:scale-105 transition-transform">
                  <svg
                    viewBox={drawing.viewBox || "0 0 100 100"}
                    className="w-full h-full stroke-white fill-none"
                    strokeWidth="2.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    {drawing.strokes?.slice(0, 10).map((stroke, i) => (
                      <path
                        key={i}
                        d={stroke.d}
                        stroke={stroke.colorKey === "accent" ? "#0066FF" : stroke.colorKey === "highlight" ? "#3B82F6" : stroke.colorKey === "danger" ? "#EF4444" : stroke.colorKey === "success" ? "#10B981" : "#FFFFFF"}
                      />
                    ))}
                  </svg>
                </div>

                <span className="text-xs font-bold text-white line-clamp-1">
                  {drawing.name}
                </span>
                <span className="text-[10px] text-slate-400 capitalize mt-0.5">
                  {drawing.category}
                </span>

                {isSelected && (
                  <span className="mt-1 px-2 py-0.5 rounded-full bg-[#0066FF] text-white text-[9px] font-bold flex items-center gap-1">
                    <Check className="w-2.5 h-2.5 stroke-[3]" />
                    Selected
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Footer */}
        <div className="p-3 border-t border-white/10 bg-[#070B14]/60 flex items-center justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2 rounded-xl text-xs font-bold bg-white/10 text-white hover:bg-white/20 transition cursor-pointer"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}


```

## 2. Configuration, Geometry & Catalogs

### File: `lib/whiteboard/whiteboardConstants.ts` (83 lines)

```ts
/**
 * whiteboardConstants.ts
 * Single source of truth for all whiteboard layout geometry.
 * Strictly 9:16 Vertical Portrait (1080×1920) reels up to 90 seconds.
 * 16:9 is completely eliminated per founder directive.
 */

// ── Canvas dimensions (1080×1920 portrait) ─────────────────────────────────
export const WB_CANVAS_WIDTH = 1080;
export const WB_CANVAS_HEIGHT = 1920;

// ── Safe area (px) — stays clear of reel UI chrome top/bottom ──────────────
export const WB_SAFE_LEFT = 70;
export const WB_SAFE_RIGHT = 70;
export const WB_SAFE_TOP = 140;
export const WB_SAFE_BOTTOM = 220;

// Derived usable dimensions inside the safe area
export const WB_USABLE_WIDTH = WB_CANVAS_WIDTH - WB_SAFE_LEFT - WB_SAFE_RIGHT; // 940px
export const WB_USABLE_HEIGHT = WB_CANVAS_HEIGHT - WB_SAFE_TOP - WB_SAFE_BOTTOM; // 1560px

// ── Per-board limits ────────────────────────────────────────────────────────
export const WB_MAX_POINTS_PER_BOARD = 3;
export const WB_MAX_WORDS_PER_POINT = 7;
export const WB_MAX_LINES_PER_POINT = 2;

// ── Chars-per-line: calibrated for 940px width at 44px-52px font size ────────
export const WB_MAX_CHARS_PER_LINE = 30;

// ── Typography: px values on a 1080×1920 canvas ─────────────────────────────
export const WB_TITLE_SIZE = 64;
export const WB_CONCLUSION_SIZE = 48;

// Point font size table indexed by point count (1, 2, or 3 points on board)
// Calibrated so text never overflows and is always crisp and readable
export const WB_POINT_SIZE_BY_COUNT: Record<number, number> = {
  1: 54,
  2: 50,
  3: 46,
} as const;
export const WB_POINT_SIZE_MIN = 42; // Hard floor, never go below

// ── Line height multipliers ──────────────────────────────────────────────────
export const WB_TITLE_LINE_HEIGHT = 1.2;
export const WB_POINT_LINE_HEIGHT = 1.35;
export const WB_CONCLUSION_LINE_HEIGHT = 1.25;

// ── Spacing (px) between elements ─────────────────────────────────────────
export const WB_TITLE_MARGIN_BOTTOM = 36;
export const WB_POINT_MARGIN_BOTTOM = 24;
export const WB_POINT_PADDING_V = 20;
export const WB_POINT_PADDING_H = 24;

// ── Writing / reveal animation ───────────────────────────────────────────────
/** Frames to fade-in point text (opacity 0→1). */
export const WB_REVEAL_FADE_FRAMES = 8;
/** translateY offset (px) at start of reveal animation */
export const WB_REVEAL_TRANSLATE_Y_START = 10;

// ── Timing buffers ───────────────────────────────────────────────────────────
/** Seconds before first spoken word of a point to start its reveal */
export const WB_REVEAL_LEAD_SECONDS = 0.05;
/** Minimum display time (seconds) for any point, even if speech is shorter */
export const WB_MIN_DISPLAY_SECONDS = 1.5;

// ── Dedicated 9:16 Geometry Engine ───────────────────────────────────────────
export function getWhiteboardDimensions() {
  return {
    width: WB_CANVAS_WIDTH,
    height: WB_CANVAS_HEIGHT,
    safeLeft: WB_SAFE_LEFT,
    safeRight: WB_SAFE_RIGHT,
    safeTop: WB_SAFE_TOP,
    safeBottom: WB_SAFE_BOTTOM,
    usableWidth: WB_USABLE_WIDTH,
    usableHeight: WB_USABLE_HEIGHT,
    titleSize: WB_TITLE_SIZE,
    conclusionSize: WB_CONCLUSION_SIZE,
    pointSizeByCount: WB_POINT_SIZE_BY_COUNT,
    pointSizeMin: WB_POINT_SIZE_MIN,
  };
}

```

### File: `video-components/9x16/whiteboardCatalog.ts` (36 lines)

```ts
/**
 * 9:16 Whiteboard Animation Catalog — Fonts, Marker Colors & Hand Styles
 * Centralized in Visual Library/engine/9x16/ so WhiteboardStudio.tsx stays focused on workflow state.
 */

export const WHITEBOARD_FONTS_CATALOG = [
  { id: "balsamiq", name: "Balsamiq Sans (Default)", desc: "Clean, hand-drawn comic look", badge: "Default", sample: "The 1% Rule Explained", cssFamily: "'Balsamiq Sans', cursive, sans-serif" },
  { id: "permanent-marker", name: "Permanent Marker", desc: "Bold, natural whiteboard marker", badge: "Bold", sample: "THE 1% RULE EXPLAINED", cssFamily: "'Permanent Marker', cursive, sans-serif" },
  { id: "kids-hand", name: "Kids Hand (Gochi)", desc: "Casual playful script handwriting", badge: "Playful", sample: "The 1% Rule Explained", cssFamily: "'Gochi Hand', cursive, sans-serif" },
  { id: "comic-neue", name: "Comic Neue", desc: "Crisp and friendly rounded type", badge: "Friendly", sample: "The 1% Rule Explained", cssFamily: "'Comic Neue', cursive, sans-serif" },
  { id: "caveat", name: "Caveat", desc: "Quick cursive handwritten notes", badge: "Cursive", sample: "The 1% Rule Explained", cssFamily: "'Caveat', cursive, sans-serif" },
  { id: "kalam", name: "Kalam Handwriting", desc: "Authentic marker pen strokes", badge: "Authentic", sample: "The 1% Rule Explained", cssFamily: "'Kalam', cursive, sans-serif" },
  { id: "architect", name: "Architects Daughter", desc: "Architectural blueprint lettering", badge: "Design", sample: "The 1% Rule Explained", cssFamily: "'Architects Daughter', cursive, sans-serif" },
  { id: "handlee", name: "Handlee", desc: "Sweet, personal handwriting font", badge: "Personal", sample: "The 1% Rule Explained", cssFamily: "'Handlee', cursive, sans-serif" },
  { id: "shadows", name: "Shadows Into Light", desc: "Neat modern condensed hand", badge: "Clean", sample: "The 1% Rule Explained", cssFamily: "'Shadows Into Light', cursive, sans-serif" },
  { id: "schoolbell", name: "Schoolbell", desc: "Classroom chalkboard style", badge: "Classic", sample: "The 1% Rule Explained", cssFamily: "'Schoolbell', cursive, sans-serif" },
  { id: "indie-flower", name: "Indie Flower", desc: "Bubbly casual handwritten script", badge: "Casual", sample: "The 1% Rule Explained", cssFamily: "'Indie Flower', cursive, sans-serif" },
  { id: "comic-relief", name: "Comic Relief", desc: "Fun, vibrant cartoon lettering", badge: "Vibrant", sample: "The 1% Rule Explained", cssFamily: "'Comic Neue', cursive, sans-serif" },
];

export const MARKER_COLOR_PALETTE = [
  { id: "auto", name: "Dynamic Colorful", hex: "#2563EB", ringHex: "#3B82F6", desc: "Contrasting marker colors per scene" },
  { id: "charcoal", name: "Classic Charcoal", hex: "#0F172A", ringHex: "#334155", desc: "Dry-erase black marker" },
  { id: "blue", name: "Royal Blue", hex: "#2563EB", ringHex: "#60A5FA", desc: "Professional explainer blue" },
  { id: "crimson", name: "Crimson Red", hex: "#DC2626", ringHex: "#F87171", desc: "High-contrast hook & urgency" },
  { id: "emerald", name: "Emerald Green", hex: "#059669", ringHex: "#34D399", desc: "Growth & positive milestones" },
  { id: "amber", name: "Sunset Amber", hex: "#D97706", ringHex: "#FBBF24", desc: "Spotlight gold" },
];

export const HAND_DRAWING_STYLES = [
  { id: "right", name: "Right Hand", desc: "Natural drawing hand", icon: "✋", badge: "Default" },
  { id: "left", name: "Left Hand", desc: "Left-handed drawing stroke", icon: "🤚", badge: "Mirrored" },
  { id: "none", name: "Pure Draw", desc: "Direct vector stroke animation", icon: "⚡", badge: "Fast" },
];


```

## 3. Backend — AI Planner, Ledger & Prompts

### File: `services/ai/whiteboardPlanner.ts` (1284 lines)

```ts
/**
 * whiteboardPlanner.ts
 * Whiteboard Animation AI Planner — Groq Qwen 2.5/3.8 + Gemini Fallback + Semantic Rule Planner.
 *
 * KEY HIGHLIGHTS:
 *   - Strictly 9:16 vertical (1080×1920) reels up to 90 seconds.
 *   - AI Content Understanding: Analyzes audio transcription, identifies key conceptual milestones.
 *   - Scene Planning: Divides video into sequential boards (scenes) with max 3 points per board.
 *   - Spoken Timing Synchronization: Anchors each point to real speech timestamps via wordStartIndex / wordEndIndex.
 *   - Procedural Vector Drawings & Hand-Drawn Icons for authentic whiteboard storytelling.
 */

import { GoogleGenAI } from '@google/genai';
import { resolveVectorDrawing, WHITEBOARD_VECTOR_DRAWINGS } from '@/lib/whiteboard/vectorDrawings';
import { WhiteboardAssetLedger, METAPHOR_MAP, WHITEBOARD_PALETTES } from './whiteboardLedger';
import {
  WB_MAX_POINTS_PER_BOARD,
  WB_MAX_WORDS_PER_POINT,
  WB_MAX_LINES_PER_POINT,
  WB_MAX_CHARS_PER_LINE,
  WB_REVEAL_LEAD_SECONDS,
  WB_MIN_DISPLAY_SECONDS,
} from '@/lib/whiteboard/whiteboardConstants';
import type { ReelWord } from './scenePlanner';
import { buildWhiteboardPrompt } from './prompts/whiteboard.prompt';

// ── Public types ──────────────────────────────────────────────────────────────

export type WhiteboardPoint = {
  text: string;
  title?: string;
  /** Frame-exact start: when full text becomes visible (computed from word timestamps). */
  startTime: number;
  /** Frame-exact end: last word of this point finishes. */
  endTime: number;
  /** Spoken focus start (= startTime, synced to speech). */
  focusStartTime: number;
  /** Spoken focus end. */
  focusEndTime: number;
  markerColor: string;
  bulletType: 'number' | 'bullet' | 'check' | 'arrow' | 'star';
  isHighlight?: boolean;
  icon?: string;
  iconUrl?: string;
  drawingId?: string;
  boardIndex: number;
  focusType: 'circle' | 'underline' | 'box' | 'arrow' | 'highlight';
};

export type WhiteboardTableRow = {
  label: string;
  value: string;
  subValue?: string;
  iconUrl?: string;
  startTime: number;
  endTime: number;
};

export type WhiteboardQuiz = {
  question: string;
  options: string[];
  correctIndex: number;
  explanation?: string;
  questionStart: number;
  timerStart: number;
  revealStart: number;
};

export interface InfographicBracketItem {
  label: string;
  icon: 'medical_emergency' | 'car_repairs' | 'graduation_cap' | 'future_house' | 'growth_chart' | 'lightbulb_idea' | 'handshake_deal' | string;
}

export interface InfographicBottomCard {
  label: string;
  icon: 'emergency_siren' | 'wealth_plant' | 'target_bullseye' | 'character_happy' | 'lightbulb_idea' | 'growth_chart' | string;
}

export interface WhiteboardStoryInfographicProps {
  titlePrefix?: string;
  titleAccent?: string;
  thoughtText?: string;
  bracketHeader?: string;
  bracketItems?: InfographicBracketItem[];
  centerStatement?: string;
  heroLabel?: string;
  heroType?: string;
  sideNote?: string;
  bottomSubhead?: string;
  bottomCards?: InfographicBottomCard[];
  showHand?: boolean;
}

export type WhiteboardArchetype =
  | 'split_story'          // side-by-side: drawing left, bold colored text right (Master Explainer)
  | 'hero_center'          // one big visual, title above, short label below
  | 'stat_callout'         // huge number plus 1-2 side notes
  | 'split_comparison'     // top vs bottom with VS marker
  | 'step_ladder'          // 3-5 steps alternating left and right
  | 'hub_spoke'            // center concept with 3-5 spokes
  | 'keyword_slam'         // one huge kinetic word with small doodle
  | 'before_after'         // two states with arrow between them
  | 'checklist'            // ticks drawn one by one
  | 'cycle_loop'           // 3-4 nodes with circular arrows
  | 'funnel_pyramid'       // stages narrowing down
  | 'character_bubble'     // character with speech/thought bubble
  | 'chart_scene';         // hand-drawn bar or line chart

export type HeroModality = 'kinetic_keyword' | 'illustrative_doodle' | 'structured_diagram' | 'hand_drawn_chart';

export interface VisualIntent {
  beatIndex: number;
  role: 'hook' | 'problem' | 'explain' | 'example' | 'comparison' | 'stat' | 'steps' | 'cta';
  takeaway: string;
  type: 'concept' | 'process' | 'comparison' | 'stat' | 'story' | 'quote';
  entities: string[];
  action: string;
  emotion: string;
  metaphors: string[];
  soundOffTest: string;
}

export interface WhiteboardExplanationLine {
  text: string;
  highlightWord?: string;
  highlightColor?: string;
}

export interface WhiteboardScene {
  id: string;
  sceneIndex: number;
  startTime: number;
  endTime: number;
  duration: number;
  timeLabel?: string;
  explanationLines?: WhiteboardExplanationLine[];
  archetype: WhiteboardArchetype;
  modality: HeroModality;
  visualIntent: VisualIntent;
  headline: string;
  label?: string;
  heroVisual: {
    drawingId: string;
    label?: string;
    metaphor?: string;
    scale?: number;
  };
  supportingItems?: Array<{
    id: string;
    text: string;
    drawingId?: string;
    subText?: string;
    isHighlight?: boolean;
  }>;
  statData?: {
    number: string;
    metric: string;
    trend?: 'up' | 'down' | 'neutral';
    context: string;
  };
  comparisonData?: {
    leftTitle: string;
    leftItem: string;
    leftIcon?: string;
    rightTitle: string;
    rightItem: string;
    rightIcon?: string;
  };
  chartData?: {
    type: 'bar' | 'line';
    labels: string[];
    values: number[];
    unit?: string;
  };
  transition: 'erase_wipe' | 'element_exit' | 'camera_pan' | 'match_cut';
  accentColor: string;
}

export type WhiteboardPlan = {
  title: string;
  titleColor: string;
  layoutType: 'cards' | 'table' | 'quiz' | 'hook' | 'infographic';
  infographicData?: WhiteboardStoryInfographicProps;
  showHand?: boolean;
  language: 'ur' | 'hi' | 'en';
  direction: 'rtl' | 'ltr';
  points: WhiteboardPoint[];
  tableRows?: WhiteboardTableRow[];
  quiz?: WhiteboardQuiz;
  conclusion: string;
  conclusionTime: number;
  source: 'groq-qwen' | 'gemini' | 'deterministic';
  aspectRatio: '9:16';
  scenes?: WhiteboardScene[];
  assetLedgerSummary?: any;
};

export type WhiteboardPlanInput = {
  transcript: string;
  /** Sentence-level segments from buildWhiteboardSegments() */
  segments: Array<{ start: number; end: number; text: string }>;
  /** Word-level timestamps from Groq Whisper (required for real timing). */
  words: ReelWord[];
  durationSeconds: number;
  topicTitle?: string;
  boardStyle?: string;
  apiKey?: string;
  aspectRatio?: '9:16';
};

// ── Internal LLM point shape ──────────────────────────────────────────────────

type RawLLMPoint = {
  text: string;
  title?: string;
  boardIndex: number;
  wordStartIndex: number;
  wordEndIndex: number;
  icon?: string;
  drawingId?: string;
  focusType?: 'circle' | 'underline' | 'box' | 'arrow' | 'highlight';
  bulletType?: 'number' | 'bullet' | 'check' | 'arrow' | 'star';
  markerColor?: string;
  isHighlight?: boolean;
};

// ── Corporate Marker Colors ───────────────────────────────────────────────────

const COLORS = {
  title: '#0F172A',
  blue: '#1E3A8A',    // Executive Navy
  green: '#0F766E',   // Boardroom Emerald
  red: '#B91C1C',     // Vivid Crimson
  amber: '#D97706',   // Amber Gold
  grey: '#475569',
};
const POINT_COLORS = [COLORS.blue, COLORS.green, COLORS.red, COLORS.amber];

// ── Step 1: Dedicated sentence-boundary segment builder ───────────────────────

export function buildWhiteboardSegments(
  words: ReelWord[],
  durationSeconds: number
): Array<{ start: number; end: number; text: string; words: ReelWord[] }> {
  const cleaned = words
    .filter(w => typeof w.word === 'string' && w.word.trim() && Number.isFinite(w.start) && Number.isFinite(w.end))
    .map(w => ({ word: w.word.trim(), start: Math.max(0, Number(w.start)), end: Math.max(Number(w.start) + 0.08, Number(w.end)) }));

  if (!cleaned.length) return [];

  const PAUSE_GAP = 0.45; // seconds
  const MAX_SENTENCE_WORDS = 16;

  const result: Array<{ start: number; end: number; text: string; words: ReelWord[] }> = [];
  let group: typeof cleaned = [];

  const flush = () => {
    if (!group.length) return;
    result.push({
      start: group[0].start,
      end: Math.max(group[group.length - 1].end, group[0].start + 0.3),
      text: group.map(w => w.word).join(' '),
      words: group,
    });
    group = [];
  };

  for (const w of cleaned) {
    if (group.length) {
      const last = group[group.length - 1];
      const endsClause = /[.!?,;]$/.test(last.word);
      const pause = w.start - last.end;
      const tooLong = group.length >= MAX_SENTENCE_WORDS;

      if (endsClause || pause > PAUSE_GAP || tooLong) flush();
    }
    group.push(w);
  }
  flush();

  return result;
}

// ── Step 1.5: Segment script into beats (12-25 words, 5-10 seconds per beat) ──
export function segmentScriptIntoBeats(
  words: ReelWord[],
  durationSeconds: number
): Array<{ beatIndex: number; start: number; end: number; text: string; words: ReelWord[] }> {
  if (!words || !words.length) return [];

  const beats: Array<{ beatIndex: number; start: number; end: number; text: string; words: ReelWord[] }> = [];
  const TARGET_WORDS_PER_BEAT = 18; // 12-25 words target (~6-8 seconds at 2.5 wps)
  const MIN_WORDS_PER_BEAT = 10;

  let currentWords: ReelWord[] = [];
  let beatIndex = 0;

  for (let i = 0; i < words.length; i++) {
    const w = words[i];
    currentWords.push(w);

    const isLastWord = i === words.length - 1;
    const hasEnoughWords = currentWords.length >= TARGET_WORDS_PER_BEAT;
    const isPunctuationBreak = /[.!?]$/.test(w.word.trim()) && currentWords.length >= MIN_WORDS_PER_BEAT;
    const nextWordPause = words[i + 1] ? Number(words[i + 1].start) - Number(w.end) > 0.4 : false;

    if (isLastWord || isPunctuationBreak || (hasEnoughWords && nextWordPause) || currentWords.length >= 26) {
      const bStart = Number(currentWords[0].start);
      const bEnd = Number(currentWords[currentWords.length - 1].end);
      beats.push({
        beatIndex: beatIndex++,
        start: +(bStart.toFixed(3)),
        end: +(Math.max(bEnd, bStart + 1.2).toFixed(3)),
        text: currentWords.map(cw => cw.word).join(' '),
        words: [...currentWords],
      });
      currentWords = [];
    }
  }

  return beats;
}

export function formatSecondsToTimer(sec: number): string {
  const m = Math.floor(Math.max(0, sec) / 60);
  const s = Math.floor(Math.max(0, sec) % 60);
  return `${m}:${s.toString().padStart(2, '0')}`;
}

export function extractExplanationLinesFromBeat(
  text: string,
  accentColor: string = '#2563EB'
): WhiteboardExplanationLine[] {
  if (!text || !text.trim()) return [];

  const cleaned = text.replace(/\s+/g, ' ').trim();
  const rawParts = cleaned
    .split(/(?<=[.!?])\s+|(?<=[,;])\s+(?=[A-Za-z0-9])/i)
    .map(p => p.trim())
    .filter(p => p.length >= 4);

  const lines: string[] = [];
  if (rawParts.length >= 2) {
    lines.push(rawParts[0]);
    lines.push(rawParts[1]);
    if (rawParts.length >= 3 && rawParts[2].length <= 40) {
      lines.push(rawParts[2]);
    }
  } else {
    const words = cleaned.split(/\s+/).filter(Boolean);
    if (words.length <= 6) {
      lines.push(words.join(' '));
    } else {
      const splitAt = Math.ceil(words.length / 2);
      lines.push(words.slice(0, splitAt).join(' '));
      lines.push(words.slice(splitAt).join(' '));
    }
  }

  const highlightColors = ['#DC2626', '#059669', '#D97706', accentColor];

  return lines.slice(0, 3).map((lineText, idx) => {
    const candidates = lineText
      .replace(/[^\w\s]/g, '')
      .split(/\s+/)
      .filter(w => w.length >= 4 && !/^(with|from|that|this|have|been|they|will|what|when|your|more|some|also)$/i.test(w));

    candidates.sort((a, b) => b.length - a.length);
    const highlightWord = candidates[0] || '';
    const highlightColor = highlightColors[idx % highlightColors.length];

    return {
      text: lineText,
      highlightWord,
      highlightColor,
    };
  });
}

export interface WhiteboardConceptBreakdown {
  character?: string;
  place?: string;
  timeContext?: string;
  action?: string;
  frequency?: string;
}

export function extractConceptBreakdown(text: string): WhiteboardConceptBreakdown {
  const lower = text.toLowerCase();
  const breakdown: WhiteboardConceptBreakdown = {};

  if (/\b(boy|student|ladka|teen|kid|bacha|son|brother)\b/i.test(lower)) {
    breakdown.character = 'Boy (Student)';
  } else if (/\b(girl|ladki|daughter|sister|female|woman)\b/i.test(lower)) {
    breakdown.character = 'Girl (Student)';
  } else if (/\b(doctor|physician|surgeon|nurse|dr)\b/i.test(lower)) {
    breakdown.character = 'Doctor';
  } else if (/\b(ceo|founder|leader|businessman|manager|executive)\b/i.test(lower)) {
    breakdown.character = 'Executive Leader';
  }

  if (/\b(college|university|campus|school|classes)\b/i.test(lower)) {
    breakdown.place = 'College, Home';
  } else if (/\b(office|company|workplace|desk)\b/i.test(lower)) {
    breakdown.place = 'Office, Home';
  } else if (/\b(hospital|clinic)\b/i.test(lower)) {
    breakdown.place = 'Hospital, Clinic';
  } else if (/\b(home|house|ghar)\b/i.test(lower)) {
    breakdown.place = 'Home';
  }

  if (/\b(evening|shaam|after college|after work|sunset|pm|6pm)\b/i.test(lower)) {
    breakdown.timeContext = 'After College, Evening';
  } else if (/\b(morning|subah|early|sunrise|am)\b/i.test(lower)) {
    breakdown.timeContext = 'Early Morning';
  } else if (/\b(night|raat|late)\b/i.test(lower)) {
    breakdown.timeContext = 'Night';
  }

  if (/\b(study|studies|studying|padhai|padhna|read|learn|exam)\b/i.test(lower)) {
    breakdown.action = 'Study';
  } else if (/\b(work|working|job|mehnat|code|build)\b/i.test(lower)) {
    breakdown.action = 'Work / Build';
  } else if (/\b(save|invest|budget|savings)\b/i.test(lower)) {
    breakdown.action = 'Save / Invest';
  }

  if (/\b(every day|daily|rozana|har roz|har shaam|every evening|consistently)\b/i.test(lower)) {
    breakdown.frequency = 'Every Day (Daily Consistency)';
  }

  return breakdown;
}

// ── Step 1.6: Dynamic 2-Pass Visual Intent & Archetype Scene Builder ─────────
export function buildDynamicWhiteboardScenes(
  words: ReelWord[],
  transcript: string,
  durationSeconds: number,
  topicTitle?: string
): { scenes: WhiteboardScene[]; ledgerSummary: any } {
  const beats = segmentScriptIntoBeats(words, durationSeconds);
  const ledger = new WhiteboardAssetLedger(words.length + Math.round(durationSeconds));
  const scenes: WhiteboardScene[] = [];
  const totalBeats = Math.max(1, beats.length);
  const conceptBreakdown = extractConceptBreakdown(transcript);

  beats.forEach((beat, bIdx) => {
    const lower = beat.text.toLowerCase();
    const duration = +(Math.max(3, beat.end - beat.start).toFixed(3));
    const timeLabel = `STEP ${bIdx + 1} (${formatSecondsToTimer(beat.start)} - ${formatSecondsToTimer(beat.end)})`;
    const explanationLines = extractExplanationLinesFromBeat(beat.text, ledger.selectedPalette.accent);

    // 1. Role detection
    let role: VisualIntent['role'] = 'explain';
    if (bIdx === 0) role = 'hook';
    else if (bIdx === 1) role = 'problem';
    else if (bIdx === totalBeats - 1) role = 'cta';
    else if (/\b(vs|versus|instead of|compared to|difference|better than)\b/.test(lower)) role = 'comparison';
    else if (/\b(\d+|percent|%|million|billion|k|double|triple|rate)\b/.test(lower)) role = 'stat';
    else if (/\b(first|second|third|step|then|finally|phase|method)\b/.test(lower)) role = 'steps';
    else if (/\b(for example|like|instance|imagine|suppose|every day|after)\b/.test(lower)) role = 'example';

    // 2. Concrete Metaphor Extraction
    let matchedMetaphorKey = '';
    let heroDrawingId = 'character_thinking';

    for (const [key, variants] of Object.entries(METAPHOR_MAP)) {
      if (lower.includes(key)) {
        matchedMetaphorKey = key;
        const candidateAssets = variants.map(v => ({ id: v, familyId: key, score: 90 }));
        heroDrawingId = ledger.selectBestAsset(candidateAssets, bIdx);
        break;
      }
    }

    if (!matchedMetaphorKey) {
      // Semantic fallback matching via vector drawings
      const matchedDef = resolveVectorDrawing(beat.text);
      heroDrawingId = ledger.selectBestAsset(
        [{ id: matchedDef.id, familyId: matchedDef.category, score: 75 }],
        bIdx
      );
    }

    // 3. Archetype Selection with Pacing Rules
    let candidateArchetypes: WhiteboardArchetype[] = ['hero_center', 'hub_spoke'];
    let modality: HeroModality = 'illustrative_doodle';

    if (role === 'hook') {
      candidateArchetypes = ['keyword_slam', 'hero_center'];
      modality = 'kinetic_keyword';
    } else if (role === 'stat') {
      candidateArchetypes = ['stat_callout', 'chart_scene'];
      modality = 'hand_drawn_chart';
    } else if (role === 'comparison') {
      candidateArchetypes = ['split_comparison', 'before_after'];
      modality = 'structured_diagram';
    } else if (role === 'steps') {
      candidateArchetypes = ['step_ladder', 'checklist'];
      modality = 'structured_diagram';
    } else if (role === 'problem') {
      candidateArchetypes = ['character_bubble', 'hero_center'];
      modality = 'illustrative_doodle';
    } else if (role === 'cta') {
      candidateArchetypes = ['keyword_slam', 'hero_center'];
      modality = 'kinetic_keyword';
    }

    const archetype = ledger.pickDiverseArchetype(candidateArchetypes, totalBeats, bIdx);
    ledger.recordUsage(heroDrawingId, matchedMetaphorKey || 'general', undefined, archetype);

    // 4. Headline generation (max 4-5 punchy words, never repeating subtitle verbatim)
    const headlineWords = beat.text.split(/\s+/).slice(0, 4).join(' ');
    const headline = condenseToWhiteboardPhrase(headlineWords) || `Key Step ${bIdx + 1}`;

    // 5. Stat data extraction if stat archetype
    const numMatch = beat.text.match(/(\$?\d+[\d,.]*%?|\d+\s*(?:percent|x|k|m))/i);
    const bigStat = numMatch ? numMatch[1] : '85%';

    // 6. Transition selection (marker erase wipe every 3-4 scenes, element exit for internal steps)
    const transition: WhiteboardScene['transition'] =
      bIdx % 3 === 0 && bIdx > 0
        ? 'erase_wipe'
        : bIdx % 2 === 0
        ? 'element_exit'
        : 'camera_pan';

    const visualIntent: VisualIntent = {
      beatIndex: bIdx,
      role,
      takeaway: headline,
      type: role === 'stat' ? 'stat' : role === 'comparison' ? 'comparison' : 'concept',
      entities: [matchedMetaphorKey || 'concept'],
      action: role === 'steps' ? 'progress' : role === 'comparison' ? 'contrast' : 'reveal',
      emotion: role === 'problem' ? 'tension' : 'clarity',
      metaphors: [matchedMetaphorKey || heroDrawingId],
      soundOffTest: `${headline} represented by ${heroDrawingId}`,
    };

    scenes.push({
      id: `wb-scene-${bIdx}`,
      sceneIndex: bIdx,
      startTime: beat.start,
      endTime: beat.end,
      duration,
      timeLabel,
      explanationLines,
      archetype,
      modality,
      visualIntent,
      headline,
      heroVisual: {
        drawingId: heroDrawingId,
        label: headline,
        metaphor: matchedMetaphorKey,
        scale: 1,
      },
      supportingItems: explanationLines.slice(0, 2).map((line, li) => ({
        id: `item-${li}`,
        text: line.text,
        drawingId: li === 0 ? heroDrawingId : 'process_step_curved_arrow',
        isHighlight: li === 0,
      })),
      statData: archetype === 'stat_callout' || archetype === 'chart_scene' ? {
        number: bigStat,
        metric: beat.text.split(/\s+/).slice(0, 3).join(' '),
        trend: 'up',
        context: beat.text.slice(0, 40),
      } : undefined,
      comparisonData: archetype === 'split_comparison' || archetype === 'before_after' ? {
        leftTitle: 'Traditional',
        leftItem: beat.text.split(/\s+/).slice(0, 4).join(' '),
        leftIcon: 'comparison_cross_error',
        rightTitle: 'With AI',
        rightItem: beat.text.split(/\s+/).slice(-4).join(' '),
        rightIcon: 'comparison_checkmark_success',
      } : undefined,
      chartData: archetype === 'chart_scene' ? {
        type: 'bar',
        labels: ['Before', 'Now', 'After'],
        values: [20, 55, 95],
        unit: '%',
      } : undefined,
      transition,
      accentColor: ledger.selectedPalette.accent,
    });
  });

  return { scenes, ledgerSummary: ledger.getSummary() };
}


// ── Step 2: Compute timing from word indices ──────────────────────────────────

function computePointTiming(
  wordStartIndex: number,
  wordEndIndex: number,
  words: ReelWord[],
  durationSeconds: number
): { startTime: number; endTime: number; focusStartTime: number; focusEndTime: number } {
  if (!words.length) {
    return { startTime: 0, endTime: durationSeconds, focusStartTime: 0, focusEndTime: durationSeconds };
  }

  const safeStart = Math.max(0, Math.min(wordStartIndex, words.length - 1));
  const safeEnd = Math.max(safeStart, Math.min(wordEndIndex, words.length - 1));

  const firstWord = words[safeStart];
  const lastWord = words[safeEnd];

  const focusStart = Math.max(0, Number(firstWord?.start ?? 0) - WB_REVEAL_LEAD_SECONDS);
  const focusEnd = Math.min(durationSeconds, Math.max(Number(lastWord?.end ?? durationSeconds), focusStart + WB_MIN_DISPLAY_SECONDS));

  return {
    startTime: +(focusStart.toFixed(3)),
    endTime: +(focusEnd.toFixed(3)),
    focusStartTime: +(focusStart.toFixed(3)),
    focusEndTime: +(focusEnd.toFixed(3)),
  };
}

// ── Step 3: Text validation & cleanup ────────────────────────────────────────

export function condenseToWhiteboardPhrase(text: string): string {
  if (!text) return '';
  const cleaned = text
    .replace(/^(one of the|we need to|make sure to|you have to|it is important to|trying to|basically|actually|in order to|the first step is to|always remember to|so here is why|let's talk about)\s+/i, '')
    .trim();
  const words = cleaned.split(/\s+/);
  return words.length <= WB_MAX_WORDS_PER_POINT ? cleaned : words.slice(0, WB_MAX_WORDS_PER_POINT).join(' ');
}

function clampText(text: string, maxChars: number): string {
  const clean = String(text || '').replace(/\s+/g, ' ').trim();
  if (clean.length <= maxChars) return clean;
  return `${clean.slice(0, Math.max(1, maxChars - 1)).trimEnd()}…`;
}

function splitLongToken(token: string, charsPerLine: number): string[] {
  if (token.length <= charsPerLine) return [token];
  const parts: string[] = [];
  for (let i = 0; i < token.length; i += charsPerLine) parts.push(token.slice(i, i + charsPerLine));
  return parts;
}

export function wrapWhiteboardText(
  text: string,
  charsPerLine: number = WB_MAX_CHARS_PER_LINE,
  maxLines: number = WB_MAX_LINES_PER_POINT
): string {
  const words = clampText(text, charsPerLine * maxLines)
    .split(/\s+/)
    .filter(Boolean)
    .flatMap(w => splitLongToken(w, charsPerLine));
  const lines: string[] = [];
  let current = '';

  for (const word of words) {
    const next = current ? `${current} ${word}` : word;
    if (next.length <= charsPerLine || !current) {
      current = next;
      continue;
    }
    lines.push(current);
    current = word;
    if (lines.length >= maxLines) break;
  }
  if (current && lines.length < maxLines) lines.push(current);

  return lines.join('\n') || clampText(text, charsPerLine);
}

function countLines(text: string): number {
  return text ? text.split('\n').length : 0;
}

// ── Step 4: Layout validation & fit check ─────────────────────────────────────

export type LayoutDiagnostic = {
  isValid: boolean;
  issues: string[];
  boardDiagnostics: Array<{
    boardIndex: number;
    pointCount: number;
    usedRows: number;
    exceedsLimit: boolean;
  }>;
};

export function validateWhiteboardLayout(
  title: string,
  points: WhiteboardPoint[],
  conclusion: string
): LayoutDiagnostic {
  const issues: string[] = [];
  const boardDiagnostics: LayoutDiagnostic['boardDiagnostics'] = [];
  let isValid = true;

  const pointsByBoard: Record<number, WhiteboardPoint[]> = {};
  points.forEach(p => {
    const idx = p.boardIndex ?? 0;
    if (!pointsByBoard[idx]) pointsByBoard[idx] = [];
    pointsByBoard[idx].push(p);
  });

  const maxBoardIndex = Math.max(0, ...points.map(p => p.boardIndex ?? 0));

  for (let bIdx = 0; bIdx <= maxBoardIndex; bIdx++) {
    const boardPoints = pointsByBoard[bIdx] || [];

    if (boardPoints.length > WB_MAX_POINTS_PER_BOARD) {
      isValid = false;
      issues.push(`Board ${bIdx}: ${boardPoints.length} points > max ${WB_MAX_POINTS_PER_BOARD}. Excess will be split.`);
    }

    const titleWrapped = wrapWhiteboardText(title, WB_MAX_CHARS_PER_LINE, 2);
    const titleRows = countLines(titleWrapped);
    const onLastBoard = bIdx === maxBoardIndex;
    const concRows = (onLastBoard && conclusion) ? countLines(wrapWhiteboardText(conclusion, WB_MAX_CHARS_PER_LINE, 2)) + 1 : 0;

    const pointRows = boardPoints.slice(0, WB_MAX_POINTS_PER_BOARD).reduce((sum, p) => {
      const wrapped = wrapWhiteboardText(p.text, WB_MAX_CHARS_PER_LINE, WB_MAX_LINES_PER_POINT);
      return sum + countLines(wrapped) + 1;
    }, 0);

    const maxRows = 12;
    const usedRows = titleRows + 1 + pointRows + concRows;
    const exceedsLimit = usedRows > maxRows;

    if (exceedsLimit) {
      isValid = false;
      issues.push(`Board ${bIdx}: ${usedRows} rows > ${maxRows}. Content will overflow.`);
    }

    boardDiagnostics.push({ boardIndex: bIdx, pointCount: boardPoints.length, usedRows, exceedsLimit });
  }

  return { isValid, issues, boardDiagnostics };
}

// ── Step 5: Auto-fix layout ───────────────────────────────────────────────────

export function autoFixWhiteboardLayout(
  title: string,
  points: WhiteboardPoint[],
  conclusion: string,
  durationSeconds: number
): { points: WhiteboardPoint[]; conclusionTime: number } {
  const condensed = points.map(p => ({
    ...p,
    text: condenseToWhiteboardPhrase(p.text),
  }));

  const totalBoards = Math.ceil(condensed.length / WB_MAX_POINTS_PER_BOARD);
  const fixed: WhiteboardPoint[] = condensed.map((p, idx) => {
    const newBoardIndex = Math.floor(idx / WB_MAX_POINTS_PER_BOARD);

    const timingValid =
      Number.isFinite(p.startTime) &&
      Number.isFinite(p.endTime) &&
      p.endTime > p.startTime + 0.1 &&
      p.focusStartTime >= 0 &&
      p.focusEndTime > p.focusStartTime;

    if (timingValid) {
      return { ...p, boardIndex: newBoardIndex };
    }

    const boardDuration = durationSeconds / Math.max(1, totalBoards);
    const boardStart = newBoardIndex * boardDuration;
    const orderInBoard = idx % WB_MAX_POINTS_PER_BOARD;
    const segDuration = boardDuration / WB_MAX_POINTS_PER_BOARD;
    const t0 = boardStart + orderInBoard * segDuration;
    const t1 = Math.min(durationSeconds, t0 + Math.max(WB_MIN_DISPLAY_SECONDS, segDuration - 0.2));

    return {
      ...p,
      boardIndex: newBoardIndex,
      startTime: +(t0.toFixed(3)),
      endTime: +(t1.toFixed(3)),
      focusStartTime: +(t0.toFixed(3)),
      focusEndTime: +(t1.toFixed(3)),
    };
  });

  const conclusionTime = +(Math.max(1, durationSeconds - 1.5).toFixed(3));
  return { points: fixed, conclusionTime };
}

// ── Step 5.5: Rich 2D Storyboard Infographic Data Generator ─────────────────

export function planWhiteboardInfographicData(
  transcript: string,
  topicTitle?: string,
  durationSeconds: number = 30
): WhiteboardStoryInfographicProps {
  const cleanTranscript = (transcript || '').trim();
  const rawTitle = (topicTitle || '').trim();

  // Helper to split a phrase or title into prefix + accent
  const splitTitle = (text: string, defaultPrefix: string, defaultAccent: string) => {
    if (!text) return { prefix: defaultPrefix, accent: defaultAccent };
    const words = text.split(/\s+/).filter(Boolean);
    if (words.length <= 2) return { prefix: words[0] || defaultPrefix, accent: words.slice(1).join(' ') || defaultAccent };
    const midpoint = Math.max(1, Math.floor(words.length / 2));
    return {
      prefix: words.slice(0, midpoint).join(' '),
      accent: words.slice(midpoint).join(' '),
    };
  };

  // Extract real spoken sentences directly from user speech (Zero fake demo scripts)
  const spokenSentences = cleanTranscript
    .split(/[.!?\n]+/)
    .map((s) => s.trim().replace(/^[^a-zA-Z0-9]+/, ''))
    .filter((s) => s.length > 5);

  const fallbackTitle = spokenSentences[0]
    ? spokenSentences[0].slice(0, 36)
    : 'Key Insight';

  const titleData = splitTitle(rawTitle || fallbackTitle, 'Core', 'Takeaway');

  const thoughtText = spokenSentences[1]
    ? (spokenSentences[1].endsWith('?') ? spokenSentences[1] : `${spokenSentences[1]}?`)
    : 'What is the most critical principle to understand?';

  const bracketItems: InfographicBracketItem[] = [
    { label: (spokenSentences[2] || spokenSentences[0] || 'First Milestone').slice(0, 26), icon: 'lightbulb_idea' },
    { label: (spokenSentences[3] || spokenSentences[1] || 'Core Strategy').slice(0, 26), icon: 'growth_chart' },
    { label: (spokenSentences[4] || spokenSentences[2] || 'Key Outcome').slice(0, 26), icon: 'target_bullseye' },
  ];

  const centerStatement = spokenSentences[5]
    ? spokenSentences[5].slice(0, 52)
    : spokenSentences[0]
    ? spokenSentences[0].slice(0, 52)
    : 'Action and clarity compound into major results.';

  const sideNote = spokenSentences[6]
    ? spokenSentences[6].slice(0, 48)
    : 'Consistent progress creates undeniable breakthroughs.';

  const bottomCards: InfographicBottomCard[] = [
    { label: (spokenSentences[7] || 'Key Principle').slice(0, 20), icon: 'lightbulb_idea' },
    { label: (spokenSentences[8] || 'Daily Focus').slice(0, 20), icon: 'growth_chart' },
    { label: (spokenSentences[9] || 'Clear Execution').slice(0, 20), icon: 'target_bullseye' },
    { label: (spokenSentences[10] || 'Long-Term Impact').slice(0, 20), icon: 'character_happy' },
  ];

  const heroVisual = resolveVectorDrawing(cleanTranscript);

  return {
    titlePrefix: titleData.prefix,
    titleAccent: titleData.accent,
    thoughtText: thoughtText.slice(0, 55),
    bracketHeader: 'Key principles in this video...',
    bracketItems,
    centerStatement,
    heroLabel: ((heroVisual as { label?: string } | undefined)?.label || 'CORE IDEA').slice(0, 16),
    heroType: heroVisual?.id || 'lightbulb_idea',
    sideNote,
    bottomSubhead: 'Clear execution today... Real results tomorrow.',
    bottomCards,
    showHand: true,
  };
}

// ── Step 6: Semantic Deterministic Fallback Planner ───────────────────────────

export function planDeterministicWhiteboard(input: WhiteboardPlanInput): WhiteboardPlan {
  const duration = Math.max(8, Number(input.durationSeconds) || 30);
  const words = input.words || [];

  const scriptLang = input.transcript && /[\u0600-\u06FF]/.test(input.transcript)
    ? { language: 'ur' as const, direction: 'rtl' as const }
    : input.transcript && /[\u0900-\u097F]/.test(input.transcript)
    ? { language: 'hi' as const, direction: 'ltr' as const }
    : { language: 'en' as const, direction: 'ltr' as const };

  const segments = Array.isArray(input.segments) && input.segments.length > 0
    ? input.segments
    : [{ start: 0, end: duration, text: input.transcript || '' }];

  // Determine target board count: <= 30s -> 2 boards, > 30s -> 2-3 boards
  const maxBoards = duration <= 35 ? 2 : Math.min(3, Math.ceil(duration / 25));
  const pointsPerBoard = 2;
  const totalTargetPoints = Math.min(segments.length, maxBoards * pointsPerBoard);
  const stride = Math.max(1, Math.floor(segments.length / Math.max(1, totalTargetPoints)));

  const selectedSegments: typeof segments = [];
  for (let i = 0; i < segments.length && selectedSegments.length < totalTargetPoints; i += stride) {
    selectedSegments.push(segments[i]);
  }

  const title = input.topicTitle || (scriptLang.language === 'ur' ? 'اہم نکات' : 'Key Insights');

  const points: WhiteboardPoint[] = selectedSegments.map((seg, idx) => {
    const boardIndex = Math.min(maxBoards - 1, Math.floor(idx / pointsPerBoard));
    const iconName = ['lightbulb', 'chart', 'target', 'star', 'rocket', 'checkmark', 'brain', 'trophy'][idx % 8];
    const drawingDef = resolveVectorDrawing(seg.text);

    const segWords = words.filter(w => w.start >= seg.start - 0.1 && w.end <= seg.end + 0.1);
    const tStart = segWords.length > 0 ? Math.max(0, segWords[0].start - WB_REVEAL_LEAD_SECONDS) : seg.start;
    const tEnd = segWords.length > 0
      ? Math.min(duration, Math.max(segWords[segWords.length - 1].end, tStart + WB_MIN_DISPLAY_SECONDS))
      : Math.max(seg.end, seg.start + WB_MIN_DISPLAY_SECONDS);

    return {
      text: condenseToWhiteboardPhrase(seg.text),
      startTime: +(tStart.toFixed(3)),
      endTime: +(tEnd.toFixed(3)),
      focusStartTime: +(tStart.toFixed(3)),
      focusEndTime: +(tEnd.toFixed(3)),
      markerColor: POINT_COLORS[idx % POINT_COLORS.length],
      bulletType: (idx % 2 === 0 ? 'number' : 'check') as WhiteboardPoint['bulletType'],
      isHighlight: idx % 2 === 1,
      icon: iconName,
      drawingId: drawingDef.id,
      boardIndex,
      focusType: (idx % 2 === 0 ? 'highlight' : 'underline') as WhiteboardPoint['focusType'],
    };
  });

  const infographicData = planWhiteboardInfographicData(input.transcript, input.topicTitle, duration);
  const { scenes, ledgerSummary } = buildDynamicWhiteboardScenes(words, input.transcript, duration, input.topicTitle);

  const plan: WhiteboardPlan = {
    title,
    titleColor: COLORS.title,
    layoutType: 'infographic',
    infographicData,
    showHand: true,
    language: scriptLang.language,
    direction: scriptLang.direction,
    points,
    conclusion: scriptLang.language === 'ur' ? 'سبق مکمل ہوا۔' : 'Key takeaway unlocked.',
    conclusionTime: +(Math.max(1, duration - 1.5).toFixed(3)),
    source: 'deterministic',
    aspectRatio: '9:16',
    scenes,
    assetLedgerSummary: ledgerSummary,
  };

  const diag = validateWhiteboardLayout(plan.title, plan.points, plan.conclusion);
  if (!diag.isValid) {
    const fixed = autoFixWhiteboardLayout(plan.title, plan.points, plan.conclusion, duration);
    plan.points = fixed.points;
    plan.conclusionTime = fixed.conclusionTime;
  }

  return plan;
}

// ── Step 7: Master AI Planner (Groq Qwen/OSS -> Gemini -> Deterministic) ──────

export async function planWhiteboardVideo(input: WhiteboardPlanInput): Promise<WhiteboardPlan> {
  const duration = Math.max(8, Number(input.durationSeconds) || 30);
  const words = input.words || [];
  const transcript = input.transcript || '';

  // 1. Try Groq Cloud LLM First (50/50 Rotation + Failover across GROQ_API_KEY & GROQ_API_KEY_2)
  const groqKeys = getGroqApiKeysRotated();
  if (groqKeys.length > 0 && transcript) {
    for (let i = 0; i < groqKeys.length; i++) {
      try {
        console.log(`[WB_PLANNER] Generating whiteboard director blueprint via Groq Cloud LLM (key #${i + 1})...`);
        const planned = await callGroqWhiteboardDirector(input, groqKeys[i]);
        if (planned && planned.points && planned.points.length > 0) {
          console.log(`[WB_PLANNER] Groq director succeeded: ${planned.points.length} points across boards`);
          return planned;
        }
      } catch (groqErr) {
        console.warn(`[WB_PLANNER] Groq director key #${i + 1} failed:`, groqErr);
      }
    }
  }

  // 2. Try Gemini Fallback
  const geminiKey = input.apiKey || process.env.GEMINI_API_KEY;
  if (geminiKey && transcript) {
    try {
      console.log('[WB_PLANNER] Trying Gemini director fallback...');
      const planned = await callGeminiWhiteboardDirector(input, geminiKey);
      if (planned && planned.points && planned.points.length > 0) {
        return planned;
      }
    } catch (geminiErr) {
      console.warn('[WB_PLANNER] Gemini director fallback failed:', geminiErr);
    }
  }

  // 3. Robust Semantic Deterministic Fallback
  console.log('[WB_PLANNER] Falling back to semantic deterministic planner');
  return planDeterministicWhiteboard(input);
}

import { getGroqApiKeysRotated } from './groqKeyPool';

// ── Groq LLM Director Implementation ─────────────────────────────────────────

async function callGroqWhiteboardDirector(input: WhiteboardPlanInput, apiKey: string): Promise<WhiteboardPlan | null> {
  const duration = Math.max(8, Number(input.durationSeconds) || 30);
  const words = input.words || [];

  const wordIndexSummary = words
    .map((w, i) => `[${i}]"${w.word}"(${Number(w.start).toFixed(2)}s)`)
    .join(' ');

  const targetBoards = duration <= 35 ? 2 : Math.min(3, Math.ceil(duration / 25));

  const prompt = buildWhiteboardPrompt({
    transcript: input.transcript,
    durationSeconds: duration,
    wordIndexSummary: wordIndexSummary.slice(0, 3000),
    fontPersonality: input.boardStyle,
    showHand: true,
  });

  // Candidate models on Groq
  const models = ['qwen/qwen3.8-27b', 'openai/gpt-oss-120b', 'openai/gpt-oss-20b'];
  let jsonString = '';

  for (const model of models) {
    try {
      const res = await fetch('https://api.groq.com/openai/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${apiKey}`,
        },
        body: JSON.stringify({
          model,
          messages: [{ role: 'user', content: prompt }],
          response_format: { type: 'json_object' },
          temperature: 0.2,
        }),
      });

      if (res.ok) {
        const data = await res.json();
        jsonString = data?.choices?.[0]?.message?.content || '';
        if (jsonString) break;
      }
    } catch (e) {
      console.warn(`[WB_PLANNER] Groq model ${model} error:`, e);
    }
  }

  if (!jsonString) return null;

  return parseAndValidatePlan(jsonString, input, words, duration, 'groq-qwen');
}

// ── Gemini LLM Director Fallback ──────────────────────────────────────────────

async function callGeminiWhiteboardDirector(input: WhiteboardPlanInput, apiKey: string): Promise<WhiteboardPlan | null> {
  const duration = Math.max(8, Number(input.durationSeconds) || 30);
  const words = input.words || [];

  const wordIndexSummary = words
    .map((w, i) => `[${i}]"${w.word}"(${Number(w.start).toFixed(2)}s)`)
    .join(' ');

  const prompt = buildWhiteboardPrompt({
    transcript: input.transcript,
    durationSeconds: duration,
    wordIndexSummary: wordIndexSummary.slice(0, 2500),
    fontPersonality: input.boardStyle,
    showHand: true,
  });

  const candidateModels = ['gemini-2.5-flash', 'gemini-2.5-flash-lite', 'gemini-flash-latest'];
  let jsonString = '';

  for (const model of candidateModels) {
    try {
      const restRes = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [{ parts: [{ text: prompt }] }],
            generationConfig: { responseMimeType: 'application/json' },
          }),
        }
      );
      if (restRes.ok) {
        const data = await restRes.json();
        jsonString = (data?.candidates?.[0]?.content?.parts?.[0]?.text || '')
          .replace(/^```json\s*/i, '').replace(/```$/, '').trim();
        if (jsonString) break;
      }
    } catch (e) {
      console.warn(`[WB_PLANNER] Gemini model ${model} error:`, e);
    }
  }

  if (!jsonString) return null;

  return parseAndValidatePlan(jsonString, input, words, duration, 'gemini');
}

// ── Shared Plan Parser & Validator ────────────────────────────────────────────

function parseAndValidatePlan(
  jsonString: string,
  input: WhiteboardPlanInput,
  words: ReelWord[],
  duration: number,
  source: 'groq-qwen' | 'gemini'
): WhiteboardPlan {
  const result = JSON.parse(jsonString);

  const detectedLang: 'ur' | 'hi' | 'en' = result.language || (
    input.transcript && /[\u0600-\u06FF]/.test(input.transcript) ? 'ur' :
    input.transcript && /[\u0900-\u097F]/.test(input.transcript) ? 'hi' : 'en'
  );
  const detectedDir: 'rtl' | 'ltr' = result.direction || (detectedLang === 'ur' ? 'rtl' : 'ltr');

  const rawPoints: RawLLMPoint[] = Array.isArray(result.points) ? result.points : [];
  const validatedPoints: WhiteboardPoint[] = rawPoints.map((p, i) => {
    const safeMaxIdx = Math.max(0, words.length - 1);
    const wsi = Math.max(0, Math.min(Number(p.wordStartIndex) || 0, safeMaxIdx));
    const wei = Math.max(wsi, Math.min(Number(p.wordEndIndex) || wsi, safeMaxIdx));

    const timing = computePointTiming(wsi, wei, words, duration);

    const iconKey = String(p.icon || 'lightbulb').toLowerCase().trim();
    const drawingDef = (p.drawingId && WHITEBOARD_VECTOR_DRAWINGS[p.drawingId])
      ? WHITEBOARD_VECTOR_DRAWINGS[p.drawingId]
      : resolveVectorDrawing(`${p.text || ''} ${iconKey}`);

    return {
      text: condenseToWhiteboardPhrase(String(p.text || '')),
      title: p.title ? String(p.title) : undefined,
      ...timing,
      markerColor: String(p.markerColor || POINT_COLORS[i % POINT_COLORS.length]),
      bulletType: ((p.bulletType as WhiteboardPoint['bulletType']) || (i % 2 === 0 ? 'number' : 'check')),
      isHighlight: Boolean(p.isHighlight || i % 2 === 1),
      icon: iconKey,
      drawingId: drawingDef.id,
      boardIndex: Math.max(0, Number(p.boardIndex) || 0),
      focusType: ((p.focusType as WhiteboardPoint['focusType']) || 'highlight'),
    };
  });

  const rawInfo = result.infographic || result.infographicData;
  let infographicData: WhiteboardStoryInfographicProps | undefined;

  if (rawInfo && typeof rawInfo === 'object') {
    infographicData = {
      titlePrefix: String(rawInfo.titlePrefix || 'Why You Should'),
      titleAccent: String(rawInfo.titleAccent || 'Save & Grow?'),
      thoughtText: String(rawInfo.thoughtText || 'What if I need resources later?'),
      bracketHeader: String(rawInfo.bracketHeader || 'Key factors to consider...'),
      bracketItems: Array.isArray(rawInfo.bracketItems) && rawInfo.bracketItems.length > 0
        ? rawInfo.bracketItems.map((item: any) => ({
            label: String(item.label || 'Key Insight'),
            icon: String(item.icon || 'lightbulb_idea'),
          }))
        : undefined,
      centerStatement: String(rawInfo.centerStatement || 'Consistent actions create lasting results.'),
      heroLabel: String(rawInfo.heroLabel || 'STRATEGY'),
      heroType: String(rawInfo.heroType || 'growth_chart'),
      sideNote: String(rawInfo.sideNote || 'It gives you freedom and clarity.'),
      bottomSubhead: String(rawInfo.bottomSubhead || 'Small steps today... Big benefits tomorrow.'),
      bottomCards: Array.isArray(rawInfo.bottomCards) && rawInfo.bottomCards.length > 0
        ? rawInfo.bottomCards.map((c: any) => ({
            label: String(c.label || 'Action Takeaway'),
            icon: String(c.icon || 'target_bullseye'),
          }))
        : undefined,
      showHand: true,
    };
  } else {
    infographicData = planWhiteboardInfographicData(input.transcript, input.topicTitle, duration);
  }

  const chosenLayout: WhiteboardPlan['layoutType'] =
    result.layoutType === 'cards' || result.layoutType === 'table' || result.layoutType === 'quiz'
      ? result.layoutType
      : 'infographic';

  const plan: WhiteboardPlan = {
    title: String(result.title || input.topicTitle || (detectedLang === 'ur' ? 'اہم معلومات' : 'Key Insights')),
    titleColor: COLORS.title,
    layoutType: chosenLayout,
    infographicData,
    showHand: true,
    language: detectedLang,
    direction: detectedDir,
    points: validatedPoints.length > 0 ? validatedPoints : planDeterministicWhiteboard(input).points,
    conclusion: String(result.conclusion || (detectedLang === 'ur' ? 'مکمل' : 'Key takeaway unlocked.')),
    conclusionTime: +(Math.max(1, duration - 1.5).toFixed(3)),
    source,
    aspectRatio: '9:16',
  };

  const diag = validateWhiteboardLayout(plan.title, plan.points, plan.conclusion);
  if (!diag.isValid) {
    const fixed = autoFixWhiteboardLayout(plan.title, plan.points, plan.conclusion, duration);
    plan.points = fixed.points;
    plan.conclusionTime = fixed.conclusionTime;
  }

  // ── MANDATORY SCENE GUARANTEE ─────────────────────────────────────────────
  // Rule: every single whiteboard video MUST have scenes. No exceptions.
  if (Array.isArray(result.scenes) && result.scenes.length > 0) {
    // LLM returned scenes — normalize and validate each one
    plan.scenes = result.scenes.map((s: any, idx: number) => {
      const stepDuration = duration / Math.max(1, result.scenes.length);
      const startTime = +( (idx * stepDuration).toFixed(2) );
      const endTime = +( Math.min(duration, (idx + 1) * stepDuration).toFixed(2) );
      const timeLabel = s.timeLabel || `STEP ${idx + 1} (${formatSecondsToTimer(startTime)} - ${formatSecondsToTimer(endTime)})`;

      // Resolve the drawingId — always fall back to semantic resolution if missing
      const rawDrawingId = s.heroVisual?.drawingId || '';
      const drawingDef = (rawDrawingId && WHITEBOARD_VECTOR_DRAWINGS[rawDrawingId])
        ? WHITEBOARD_VECTOR_DRAWINGS[rawDrawingId]
        : resolveVectorDrawing(`${s.headline || ''} ${s.heroVisual?.label || ''}`);

      // Guarantee explanationLines are NEVER empty — extract from headline if needed
      let explLines: WhiteboardExplanationLine[] = [];
      if (Array.isArray(s.explanationLines) && s.explanationLines.length > 0) {
        explLines = s.explanationLines.map((el: any) => ({
          text: String(el.text || s.headline || ''),
          highlightWord: el.highlightWord || undefined,
          highlightColor: el.highlightColor || (idx % 2 === 0 ? '#1E40AF' : '#DC2626'),
        }));
      } else {
        // Build from headline — always produce at least 1 line
        explLines = extractExplanationLinesFromBeat(
          s.headline || `Step ${idx + 1}`,
          idx % 2 === 0 ? '#1E40AF' : '#DC2626'
        );
      }

      return {
        id: `wb-scene-${idx}`,
        sceneIndex: idx,
        startTime,
        endTime,
        duration: +( (endTime - startTime).toFixed(2) ),
        timeLabel,
        archetype: (s.archetype || 'split_story') as WhiteboardArchetype,
        modality: 'illustrative_doodle' as const,
        visualIntent: {
          beatIndex: idx,
          role: idx === 0 ? 'hook' : idx === result.scenes.length - 1 ? 'cta' : 'explain' as const,
          takeaway: s.headline || 'Key Step',
          type: 'concept' as const,
          entities: [drawingDef.id],
          action: 'explain',
          emotion: 'clarity',
          metaphors: [drawingDef.id],
          soundOffTest: s.headline || 'Key Step',
        },
        headline: String(s.headline || `Step ${idx + 1}`).toUpperCase(),
        explanationLines: explLines,
        heroVisual: {
          drawingId: drawingDef.id,
          label: s.heroVisual?.label || s.headline || 'Step',
          scale: 1,
        },
        transition: idx % 3 === 0 && idx > 0 ? 'erase_wipe' : 'camera_pan' as const,
        accentColor: idx % 2 === 0 ? COLORS.blue : '#DC2626',
      };
    });
  } else {
    // LLM did NOT return scenes — build them deterministically from transcript beats
    // This is the guaranteed fallback that always produces complete per-scene JSON
    console.log('[WB_PLANNER] LLM returned no scenes — building scenes deterministically from transcript beats');
    const { scenes: builtScenes, ledgerSummary } = buildDynamicWhiteboardScenes(words, input.transcript, duration, input.topicTitle);
    plan.scenes = builtScenes;
    plan.assetLedgerSummary = ledgerSummary;
  }

  return plan;
}


```

### File: `services/ai/whiteboardLedger.ts` (237 lines)

```ts
/**
 * whiteboardLedger.ts
 * Dedicated Per-Video Asset Ledger & Diversity Controller
 *
 * Implements Rule 2 of the Whiteboard Blueprint:
 * 1. Enforces zero duplicate assets per video via a per-video ledger (usedAssetIds, usedFamilies, usedPoses).
 * 2. Hard exclusion rules so an exact asset or icon family is never picked twice.
 * 3. Near-duplicate protection: clusters related icons (e.g. coin icons, lightbulbs) into families.
 * 4. Archetype pacing: guarantees no consecutive identical archetypes and max 25% single archetype per video.
 */

import { WhiteboardArchetype } from './whiteboardPlanner';

export interface AssetMetadata {
  id: string;
  familyId: string;
  topics: string[];
  concepts: string[];
  role: 'hero' | 'support' | 'bullet' | 'decor';
  action?: string;
  emotion?: string;
}

// ── Abstract-to-Concrete Metaphor Map ──────────────────────────────────────────
export const METAPHOR_MAP: Record<string, string[]> = {
  gold: ['gold_bars', 'coins_falling', 'trophy_gold'],
  currency: ['money_stack', 'coins_falling', 'wallet_open'],
  money: ['money_stack', 'piggy_bank', 'gold_bars', 'wallet_open', 'coins_falling'],
  cash: ['money_stack', 'wallet_open', 'piggy_bank'],
  invest: ['gold_bars', 'growth_chart', 'wealth_plant', 'building_bank'],
  wealth: ['gold_bars', 'wealth_plant', 'money_stack', 'piggy_bank'],
  bank: ['building_bank', 'shield_security', 'money_stack'],
  inflation: ['bucket_leaking', 'fire_flame', 'alert_triangle'],
  leak: ['bucket_leaking', 'alert_triangle'],
  waste: ['bucket_leaking', 'vintage_hourglass'],
  loss: ['bucket_leaking', 'alert_triangle'],
  risk: ['tightrope_walk', 'alert_triangle', 'balancing_scale', 'shield_security'],
  growth: ['wealth_plant', 'ladder_climb', 'rocket_launch', 'growth_chart'],
  scale: ['rocket_launch', 'growth_chart', 'ladder_climb'],
  launch: ['rocket_launch', 'lightning_bolt'],
  startup: ['rocket_launch', 'lightbulb_idea', 'piggy_bank'],
  entrepreneur: ['piggy_bank', 'rocket_launch', 'gold_bars', 'handshake_deal'],
  focus: ['target_bullseye', 'pencil_write'],
  goal: ['target_bullseye', 'trophy_gold', 'ladder_climb'],
  target: ['target_bullseye', 'trophy_gold'],
  victory: ['trophy_gold', 'sparkle_rays', 'rocket_launch'],
  win: ['trophy_gold', 'rocket_launch'],
  success: ['trophy_gold', 'rocket_launch', 'gold_bars'],
  fail: ['alert_triangle', 'bucket_leaking'],
  doubt: ['character_thinking', 'alert_triangle'],
  think: ['character_thinking', 'brain_synapse', 'ai_split_brain'],
  mind: ['brain_synapse', 'lightbulb_idea', 'ai_split_brain'],
  brain: ['ai_split_brain', 'brain_synapse', 'open_book'],
  ai: ['ai_split_brain', 'microchip_processor', 'neural_network_nodes'],
  'artificial intelligence': ['ai_split_brain', 'microchip_processor'],
  data: ['database_cylinder'],
  database: ['database_cylinder'],
  computer: ['microchip_processor', 'laptop_desk'],
  hardware: ['microchip_processor'],
  processor: ['microchip_processor'],
  algorithm: ['neural_network_nodes'],
  algorithms: ['neural_network_nodes'],
  network: ['neural_network_nodes'],
  world: ['earth_globe_future'],
  global: ['earth_globe_future'],
  planet: ['earth_globe_future'],
  automate: ['automation_gears'],
  automation: ['automation_gears'],
  gears: ['automation_gears'],
  summary: ['stickman_summary_pointer'],
  conclusion: ['stickman_summary_pointer'],
  psychology: ['brain_synapse', 'character_thinking'],
  learn: ['open_book', 'graduation_cap', 'pencil_write'],
  book: ['open_book', 'graduation_cap'],
  study: ['boy_studying_desk', 'open_book', 'pencil_write'],
  studying: ['boy_studying_desk', 'open_book'],
  padhai: ['boy_studying_desk', 'open_book', 'college_building'],
  read: ['open_book', 'character_thinking'],
  education: ['graduation_cap', 'open_book', 'college_building'],
  college: ['college_building', 'student_boy_walking', 'graduation_cap'],
  university: ['college_building', 'graduation_cap'],
  campus: ['college_building'],
  student: ['student_boy_walking', 'boy_studying_desk', 'college_building'],
  boy: ['student_boy_walking', 'boy_studying_desk', 'character_thinking'],
  ladka: ['student_boy_walking', 'boy_studying_desk'],
  balance: ['balancing_scale', 'road_fork'],
  compare: ['balancing_scale', 'growth_chart'],
  versus: ['balancing_scale', 'growth_chart'],
  difference: ['balancing_scale', 'road_fork'],
  decision: ['road_fork', 'compass_north', 'signpost_directions'],
  direction: ['compass_north', 'signpost_directions'],
  path: ['road_fork', 'signpost_directions', 'ladder_climb'],
  trust: ['handshake_deal', 'shield_security', 'lock_secure'],
  partner: ['handshake_deal', 'building_bank'],
  deal: ['handshake_deal', 'money_stack'],
  contract: ['handshake_deal', 'pencil_write'],
  time: ['evening_clock', 'vintage_hourglass', 'stopwatch_timer'],
  clock: ['evening_clock', 'stopwatch_timer'],
  evening: ['evening_clock', 'vintage_hourglass'],
  shaam: ['evening_clock'],
  night: ['boy_studying_desk'],
  speed: ['lightning_bolt', 'rocket_launch', 'stopwatch_timer'],
  fast: ['lightning_bolt', 'rocket_launch'],
  energy: ['lightning_bolt', 'fire_flame'],
  power: ['lightning_bolt', 'trophy_gold'],
  protect: ['shield_security', 'lock_secure'],
  security: ['shield_security', 'lock_secure'],
  safe: ['shield_security', 'building_bank'],
  health: ['heart_pulse', 'medical_emergency'],
  heart: ['heart_pulse'],
  doctor: ['medical_emergency', 'heart_pulse'],
  car: ['car_repairs'],
  repair: ['car_repairs'],
  house: ['house_home', 'future_house'],
  home: ['house_home', 'future_house'],
  ghar: ['house_home', 'future_house'],
  future: ['future_house', 'rocket_launch', 'vintage_hourglass'],
  persist: ['trophy_gold', 'ladder_climb'],
  dream: ['trophy_gold', 'rocket_launch', 'future_house'],
  hard: ['process_step_curved_arrow', 'ladder_climb'],
  work: ['process_step_curved_arrow', 'pencil_write'],
  daily: ['calendar_everyday', 'calendar_sheet'],
  day: ['calendar_everyday', 'calendar_sheet'],
  everyday: ['calendar_everyday'],
  every: ['calendar_everyday'],
  rozana: ['calendar_everyday'],
  routine: ['calendar_everyday', 'process_step_curved_arrow'],
  system: ['process_step_curved_arrow', 'building_bank'],
};

// ── Curated Accent Color Palettes ────────────────────────────────────────────
export const WHITEBOARD_PALETTES = [
  { id: 'executive_navy', primary: '#1E3A8A', accent: '#3B82F6', alert: '#EF4444', success: '#10B981' },
  { id: 'boardroom_emerald', primary: '#0F766E', accent: '#14B8A6', alert: '#F43F5E', success: '#22C55E' },
  { id: 'sunset_crimson', primary: '#B91C1C', accent: '#F97316', alert: '#DC2626', success: '#16A34A' },
  { id: 'warm_amber', primary: '#B45309', accent: '#F59E0B', alert: '#E11D48', success: '#059669' },
  { id: 'modern_slate', primary: '#334155', accent: '#6366F1', alert: '#E11D48', success: '#10B981' },
];

export class WhiteboardAssetLedger {
  private usedAssetIds = new Set<string>();
  private usedFamilies = new Set<string>();
  private usedPoses = new Set<string>();
  private usedArchetypes: WhiteboardArchetype[] = [];
  public readonly selectedPalette: typeof WHITEBOARD_PALETTES[0];

  constructor(seed: number = Date.now()) {
    // Pick deterministic palette per video based on seed
    const paletteIndex = Math.abs(seed) % WHITEBOARD_PALETTES.length;
    this.selectedPalette = WHITEBOARD_PALETTES[paletteIndex];
  }

  /**
   * Check if an asset or family has already been used in this video.
   */
  public isExcluded(assetId: string, familyId?: string): boolean {
    if (this.usedAssetIds.has(assetId)) return true;
    if (familyId && this.usedFamilies.has(familyId)) return true;
    return false;
  }

  /**
   * Record that an asset, family, pose, and archetype were used in a scene.
   */
  public recordUsage(assetId: string, familyId?: string, pose?: string, archetype?: WhiteboardArchetype): void {
    if (assetId) this.usedAssetIds.add(assetId);
    if (familyId) this.usedFamilies.add(familyId);
    if (pose) this.usedPoses.add(pose);
    if (archetype) this.usedArchetypes.push(archetype);
  }

  /**
   * Select best candidate asset avoiding duplicates with top-3 jitter sampling.
   */
  public selectBestAsset(
    candidates: Array<{ id: string; familyId: string; score: number }>,
    seed: number = 0
  ): string {
    // 1. Filter out already used assets and families (Hard Rule)
    const valid = candidates.filter(c => !this.isExcluded(c.id, c.familyId));

    if (valid.length === 0) {
      // If all candidates in this family were used, fall back to the least recently used candidate
      return candidates[0]?.id || 'lightbulb_idea';
    }

    // 2. Sort by score descending
    valid.sort((a, b) => b.score - a.score);

    // 3. Sample from top 3 candidates with seeded jitter so identical scripts produce fresh visual choices
    const samplePool = valid.slice(0, Math.min(3, valid.length));
    const chosenIndex = Math.abs(seed) % samplePool.length;
    const chosen = samplePool[chosenIndex];

    this.recordUsage(chosen.id, chosen.familyId);
    return chosen.id;
  }

  /**
   * Archetype pacing validator:
   * 1. Never repeat the same archetype in consecutive scenes.
   * 2. No single archetype may exceed 25% of total scenes.
   */
  public pickDiverseArchetype(
    candidateArchetypes: WhiteboardArchetype[],
    totalPlannedScenes: number,
    seed: number = 0
  ): WhiteboardArchetype {
    const lastArchetype = this.usedArchetypes[this.usedArchetypes.length - 1];
    const maxAllowedCount = Math.max(1, Math.ceil(totalPlannedScenes * 0.25));

    // Filter out:
    // a) Last used archetype (no consecutive duplicates)
    // b) Archetypes that reached 25% cap
    const filtered = candidateArchetypes.filter(arch => {
      if (arch === lastArchetype) return false;
      const count = this.usedArchetypes.filter(a => a === arch).length;
      return count < maxAllowedCount;
    });

    const pool = filtered.length > 0 ? filtered : candidateArchetypes.filter(a => a !== lastArchetype);
    const finalPool = pool.length > 0 ? pool : candidateArchetypes;

    const chosen = finalPool[Math.abs(seed) % finalPool.length];
    return chosen;
  }

  public getSummary() {
    return {
      totalUniqueAssetsUsed: this.usedAssetIds.size,
      usedFamiliesCount: this.usedFamilies.size,
      palette: this.selectedPalette.id,
      archetypesSequence: this.usedArchetypes,
    };
  }
}

```

### File: `services/ai/prompts/whiteboard.prompt.ts` (204 lines)

```ts
/**
 * services/ai/prompts/whiteboard.prompt.ts
 * Master System Prompt for Whiteboard Animation Video Director.
 *
 * Implements the Founder's Master Storyboard Standard (Learned from Whiteboard Example Scene 9:16):
 * 1. Concept Breakdown: Character, Place, Time, Action, Frequency.
 * 2. Visual Plan (Story Flow): Step-by-step sequential narrative progression.
 * 3. Text + Drawing per scene: Big short punchy text with colored keywords & underlines + vector sketch.
 * 4. Flow Arrows & Progression: Connecting transitions from place A to B, evening clock, habit loops.
 * 5. Stroke Animation: Objects drawn step by step by the realistic marker hand.
 */

export const WHITEBOARD_PROMPT = `
You are an expert Whiteboard Animation Director creating a high-retention 9:16 vertical (1080×1920) whiteboard explainer.

⚠️ MANDATORY RULE: You MUST produce a complete "scenes" array. Every single step/beat of the narration MUST have its own scene JSON object. Returning an empty scenes array is a FAILURE.

CORE 7-STAGE STORYTELLING ENGINE:

1. CONCEPT BREAKDOWN:
   Analyze the script and extract:
   - Character: Who is the subject? (e.g. Boy / Student, Executive, Doctor)
   - Place: Where does it happen? (e.g. College, Home, Office, Hospital)
   - Time: When does it happen? (e.g. After College, Evening, Early Morning)
   - Action: What is the main activity? (e.g. Study, Work, Build, Exercise)
   - Frequency: How often? (e.g. Every Day, Weekly, Consistently)

2. VISUAL PLAN (STORY FLOW):
   Break down the narration into sequential steps. Each step = 1 scene object.
   - Step 1 (Hook): Bold punchy opening — what this is about
   - Step 2 (Setup): Subject + Initial Location
   - Step 3 (Transition/Time): Time context, travel arrow, or clock
   - Step 4 (Core Action): Subject performing the activity
   - Step 5 (Habit / Metric): Frequency calendar, stat, or growth chart
   - Step 6+ (If needed): Deeper explanation or evidence scenes
   - Final Step (Summary): Punchy takeaway with stickman pointer

3. TEXT & HIGHLIGHT RULES (STRICT):
   - Headline: SHORT (max 5 words), BIG, UPPERCASE. Examples: "AI IS GROWING", "THREE MAIN REASONS", "EVERY DAY".
   - explanationLines: 1-2 short lines from that part of the transcript.
   - Pick 1 important word per line for highlightWord.
   - highlightColor: alternate between #1E40AF (Royal Blue) and #DC2626 (Vivid Red).

4. DRAWING RULES (STRICT — every scene needs drawingId):
   Pick the best matching drawingId from this list:
   STORY DRAWINGS:
   - 'college_building': College campus or school building.
   - 'student_boy_walking': Student boy walking with backpack.
   - 'house_home': Cozy home with roof, chimney, tree.
   - 'evening_clock': Clock showing evening time.
   - 'boy_studying_desk': Student at study desk with lamp and open book.
   - 'calendar_everyday': Weekly calendar with checkmarks and habit loop.
   - 'flow_arrow_transition': Arrow showing movement or journey.
   AI & TECHNOLOGY:
   - 'ai_split_brain': Human brain left + AI circuit right — for AI concept.
   - 'database_cylinder': Stacked data rings — for "More Data".
   - 'microchip_processor': CPU chip with pins — for "Powerful Computers".
   - 'neural_network_nodes': Synaptic nodes graph — for "Better Algorithms".
   - 'earth_globe_future': World globe with rays — for global impact.
   - 'growth_trend_chart': Bar chart with ascending arrow — for stats/growth.
   - 'automation_gears': Interlocking gears — for automation/workflow.
   - 'stickman_summary_pointer': Stickman pointing at summary card — for conclusion.
   GENERAL:
   - 'science_lightbulb_idea': Lightbulb with filament — for ideas.
   - 'business_growth_chart': Growth chart with uptrend — for business growth.
   - 'character_thinking': Person with thought bubble — for questions.
   - 'money_growth_coins': Coin stacks in ascending order — for money/savings.
   - 'business_handshake': Handshake — for partnerships.
   - 'character_celebration': Person with arms raised — for success/win.
   - 'dream_big_vision': Mountain with star — for dreams and goals.
   - 'road_fork': Crossroads / two diverging paths — for tough decisions or pivotal choices.
   - 'signpost_directions': Wooden signpost with directional arrows — for choices and guidance.
   - 'compass_north': Navigation compass — for vision, true north, and direction.
   - 'ladder_climb': Ladder with climbing stick figure — for upward progress, ascent, and steps.
   - 'tightrope_walk': Figure balancing on wire — for high stakes, risk, and delicate balance.
   - 'fire_flame': Blazing flame — for passion, urgency, burning desire, and energy.
   - 'laptop_desk': Open laptop on work desk — for building, coding, computer work.
   - 'lock_secure': Padlock with keyhole — for security, privacy, and guarantees.

5. DIVERSE ARCHETYPE PACING (CRITICAL — NEVER REPEAT THE SAME ARCHETYPE 2x IN A ROW):
   Mix these distinct layout archetypes dynamically across the narration:
   - 'split_story': Hand-drawn illustration with clear text points — great for explanations.
   - 'hero_center': One focal hero illustration with top header and bottom takeaway badge.
   - 'keyword_slam': High-impact kinetic statement with doodle — great for hook or emotional punch.
   - 'step_ladder': Progressive ladder of 2-3 action steps.
   - 'split_comparison': Contrast between two states or concepts.
   - 'hub_spoke': Core idea in the center with connected peripheral insights.
   - 'stat_callout': Large bold numeric metric callout — when numbers, %, or time are mentioned.
   Ensure high visual variety so the viewer is constantly surprised and engaged by each new scene layout.

6. CANVAS & PACING:
   - Clean white background (#FFFFFF).
   - 1 hero drawing + 1 punchy headline per scene. Never overcrowd.
   - Hand draws each element step-by-step using stroke animation.

RETURN VALID JSON ONLY. scenes array is REQUIRED and MUST contain a scene for EVERY STEP:
{
  "title": "Short Title (2-4 words)",
  "titleColor": "#0F172A",
  "conceptBreakdown": {
    "character": "Boy (Student)",
    "place": "College, Home",
    "time": "After College, Evening",
    "action": "Study",
    "frequency": "Every Day"
  },
  "scenes": [
    {
      "sceneIndex": 0,
      "timeLabel": "STEP 1 (0:00 - 0:03)",
      "headline": "HE GOES TO COLLEGE",
      "archetype": "split_story",
      "explanationLines": [
        { "text": "Boy goes to college every day", "highlightWord": "COLLEGE", "highlightColor": "#1E40AF" }
      ],
      "heroVisual": { "drawingId": "college_building", "label": "COLLEGE" }
    },
    {
      "sceneIndex": 1,
      "timeLabel": "STEP 2 (0:03 - 0:06)",
      "headline": "AFTER COLLEGE (EVENING)",
      "archetype": "split_story",
      "explanationLines": [
        { "text": "After college, evening time begins", "highlightWord": "EVENING", "highlightColor": "#DC2626" }
      ],
      "heroVisual": { "drawingId": "evening_clock", "label": "EVENING" }
    },
    {
      "sceneIndex": 2,
      "timeLabel": "STEP 3 (0:06 - 0:10)",
      "headline": "HE STUDIES AT HOME",
      "archetype": "split_story",
      "explanationLines": [
        { "text": "Boy studies at home with a lamp", "highlightWord": "STUDIES", "highlightColor": "#1E40AF" }
      ],
      "heroVisual": { "drawingId": "boy_studying_desk", "label": "STUDY" }
    },
    {
      "sceneIndex": 3,
      "timeLabel": "STEP 4 (0:11 - 0:14)",
      "headline": "EVERY DAY",
      "archetype": "split_story",
      "explanationLines": [
        { "text": "He does this every single day", "highlightWord": "EVERY DAY", "highlightColor": "#DC2626" }
      ],
      "heroVisual": { "drawingId": "calendar_everyday", "label": "DAILY HABIT" }
    },
    {
      "sceneIndex": 4,
      "timeLabel": "STEP 5 (0:15 - 0:18)",
      "headline": "IN SHORT",
      "archetype": "hero_center",
      "explanationLines": [
        { "text": "A boy studies every evening after college", "highlightWord": "STUDIES", "highlightColor": "#1E40AF" }
      ],
      "heroVisual": { "drawingId": "stickman_summary_pointer", "label": "SUMMARY" }
    }
  ],
  "points": [
    {
      "text": "He Goes To College",
      "boardIndex": 0,
      "wordStartIndex": 0,
      "wordEndIndex": 5,
      "drawingId": "college_building",
      "markerColor": "#1E40AF"
    }
  ],
  "conclusion": "Daily consistency builds mastery"
}
`;

export interface WhiteboardPromptInput {
  transcript: string;
  durationSeconds: number;
  wordIndexSummary?: string;
  fontPersonality?: string;
  showHand?: boolean;
}

export function buildWhiteboardPrompt(input: WhiteboardPromptInput): string {
  const targetScenes = Math.max(3, Math.min(8, Math.ceil(input.durationSeconds / 5)));

  return `${WHITEBOARD_PROMPT}

INPUT CONTEXT:
- Audio Duration: ${input.durationSeconds} seconds
- Target Scene Count: EXACTLY ${targetScenes} scenes (1 scene per ~5 seconds of audio)
- Font Personality: ${input.fontPersonality || 'Balsamiq Sans'}
- Drawing Hand: ${input.showHand !== false ? 'Enabled (Realistic marker hand)' : 'Disabled'}

TRANSCRIPT:
"${input.transcript}"

${input.wordIndexSummary ? `WORD TIMINGS (for anchoring points to real speech):\n${input.wordIndexSummary}\n` : ''}
⚠️ CRITICAL REQUIREMENT:
1. "scenes" array is MANDATORY. DO NOT return an empty scenes array.
2. Every scene MUST have: sceneIndex, timeLabel, headline (UPPERCASE), archetype, explanationLines (with highlightWord + highlightColor), heroVisual (with a valid drawingId from the list above).
3. The last scene should ALWAYS use archetype "hero_center" with drawingId "stickman_summary_pointer" for the summary.
4. Do NOT use the same drawingId twice in a row.
5. Output strictly valid JSON only. No markdown, no explanation text.`;
}


```

## 4. Backend — Jobs API (Whiteboard Dispatch & Status)

### File: `app/api/videos/jobs/route.ts` (Lines 2505–2590)

```ts
          };
        })()
        : {}),
      ...(mode === 'whiteboardVideo'
        ? await (async () => {
          // Use dedicated whiteboard segment builder (sentence-boundary based),
          // NOT buildCompareCaptionsFromGroq which is tuned for compare/caption modes.
          const wbWords = (renderWindow.words || [])
            .filter((w) => readString(w.word) && Number.isFinite(w.start) && Number.isFinite(w.end))
            .map((w) => ({ word: readString(w.word), start: Number(w.start), end: Number(w.end) }));
          const wbSegments = buildWhiteboardSegments(wbWords, renderWindow.durationSeconds);

          const wbBoard = resolveWhiteboardBoard(readString(body.whiteboardBoard));
          const activeTranscript = readString(body.editorialTranscript) || readString(body.editedTranscript) || readString(body.customTranscript) || renderWindow.transcript;
          const fontPersonality = readString(body.fontPersonality) || 'balsamiq';
          const markerColor = readString(body.markerColor) || 'auto';
          const handStyle = readString(body.handStyle) || 'right';
          const showHand = body.showHand !== undefined ? Boolean(body.showHand) : (handStyle !== 'none');
          const visualTheme = readString(body.visualTheme) || 'educational';
          const wbAspectRatio = '9:16' as const;

          // Pass word-level timestamps so planner can compute real timing.
          const wbPlan: Record<string, any> = (isRecord(body.plan) ? body.plan : null) || await planWhiteboardVideo({
            transcript: activeTranscript,
            segments: wbSegments.map((s) => ({ start: s.start, end: s.end, text: s.text })),
            words: wbWords,
            durationSeconds: renderWindow.durationSeconds,
            topicTitle: topicTitle || undefined,
            boardStyle: wbBoard,
            aspectRatio: '9:16',
          });
          const wbPoints = Array.isArray(wbPlan?.points) ? wbPlan.points : [];
          const wbScenes = Array.isArray(wbPlan?.scenes) ? wbPlan.scenes : [];
          const wbCueSource = wbPoints.length > 0 ? wbPoints : wbScenes;

          console.log('[WHITEBOARD_PLANNER]', {
            source: wbPlan?.source || 'client-plan',
            title: wbPlan?.title || topicTitle || 'Whiteboard Explainer',
            pointCount: wbPoints.length,
            sceneCount: wbScenes.length,
            board: wbBoard,
            wordCount: wbWords.length,
            segmentCount: wbSegments.length,
            aspectRatio: wbAspectRatio,
          });

          return {
            title: wbPlan?.title || topicTitle || 'Whiteboard Explainer',
            titleColor: wbPlan?.titleColor,
            layoutType: wbPlan?.layoutType,
            infographicData: wbPlan?.infographicData,
            showHand,
            handStyle,
            markerColor,
            language: wbPlan?.language,
            direction: wbPlan?.direction,
            points: wbPoints,
            tableRows: Array.isArray(wbPlan?.tableRows) ? wbPlan.tableRows : [],
            quiz: wbPlan?.quiz,
            conclusion: wbPlan?.conclusion,
            conclusionTime: wbPlan?.conclusionTime,
            scenes: wbScenes,
            fontPersonality,
            boardStyle: wbBoard,
            visualTheme,
            bgmUrl: customBgmUrl || readString(body.bgmUrl) || (body.bgmTrackId && body.bgmTrackId !== 'none' ? ('assets/reusable/music/' + (body.bgmTrackId === 'parasail' ? 'parasail-silent-partner.mp3' : body.bgmTrackId === '19th-floor' ? '19th-floor-bobby-richards.mp3' : body.bgmTrackId === 'dutty-vibe' ? 'dutty-vibe-tracks.mp3' : body.bgmTrackId === 'book-rental' ? 'book-the-rental-wit-it-rage.mp3' : body.bgmTrackId === 'crimson-fly' ? 'crimson-fly-huma-huma.mp3' : 'parasail-silent-partner.mp3')) : undefined),
            bgmVolume: typeof body.bgmVolume === 'number' ? body.bgmVolume : 0.12,
            enableSfx: body.enableSfx !== false,
            aspectRatio: wbAspectRatio,
            captions: [],
            durationSeconds: renderWindow.durationSeconds,
            transcript: activeTranscript,
            soundCues: wbCueSource.map((p: unknown) => ({
              time: (p as { startTime?: number }).startTime ?? 0,
              type: 'paper' as const,
              volume: 0.35,
            })),
            overlayTimeline: [],
            assetTimeline: [],
          };
        })()
        : {}),
      ...((mode === 'facelessVideo' || mode === 'facelessShorts') || (mode as string) === 'aiVideoGenerator'
        ? await (async () => {
          const facelessCaptions = Array.isArray(body.approvedCaptions) && body.approvedCaptions.length > 0
            ? body.approvedCaptions
```

### File: `app/api/videos/jobs/status/route.ts` (311 lines)

```ts
import {NextResponse} from 'next/server';
type AwsRegion = string;
import {getAwsNative9x16RenderProgress} from '@/lib/aws-renderer/client';
import {getGcp16x9RenderProgress} from '@/lib/gcp-renderer/client';
import {recordRenderUsageFromServer, releaseReservedRenderUsageFromServer} from '@/services/billing/renderAccess';
import {settleRenderJobAtomically} from '@/services/supabase/renderJobsLedger';
import {createReadUrl, isR2StorageConfigured, mirrorS3RenderToR2} from '@/lib/aws/mediaStorage';
import {isJobCancelled} from '@/lib/jobs/cancellationRegistry';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  const url = new URL(request.url);
  const renderId = url.searchParams.get('renderId') || '';
  const bucketName = url.searchParams.get('bucketName') || process.env.REMOTION_LAMBDA_BUCKET_NAME || '';
  const userId = clean(url.searchParams.get('userId') || '');
  const mode = clean(url.searchParams.get('mode') || '');
  const title = clean(url.searchParams.get('title') || '');
  const attempt = Math.max(0, parseInt(url.searchParams.get('attempt') || '0', 10));
  const functionName = clean(process.env.REMOTION_LAMBDA_FUNCTION_NAME);
  const region = readAwsRegion(process.env.REMOTION_AWS_REGION || process.env.AWS_REGION);

  if (!renderId || !bucketName) {
    return NextResponse.json({ok: false, error: 'renderId and bucketName are required.'}, {status: 400});
  }

  // Check persistent cancellation registry first
  if (isJobCancelled(renderId)) {
    return NextResponse.json({
      ok: true,
      state: 'cancelled',
      renderId,
      bucketName,
      done: true,
      progress: 0,
      outputFile: null,
      message: 'Render job was cancelled by user.',
      errors: [],
    }, {
      headers: {
        'Cache-Control': 'no-store, no-cache, must-revalidate, proxy-revalidate',
        'Pragma': 'no-cache',
        'Expires': '0',
      },
    });
  }

  const isGcpRender = renderId.startsWith('gcp-');

  try {
    const progress = isGcpRender
      ? await getGcp16x9RenderProgress(renderId, bucketName)
      : await getAwsNative9x16RenderProgress(renderId, bucketName);

    if ((progress as { cancelled?: boolean }).cancelled) {
      return NextResponse.json({
        ok: true,
        state: 'cancelled',
        renderId,
        bucketName,
        done: true,
        progress: 0,
        outputFile: null,
        message: 'Render job was cancelled by user.',
        errors: [],
      }, {
        headers: {
          'Cache-Control': 'no-store, no-cache, must-revalidate, proxy-revalidate',
          'Pragma': 'no-cache',
          'Expires': '0',
        },
      });
    }
    const renderErrors = progress.errors || [];
    const hasOutput = Boolean(progress.outputFile);
    const succeeded = Boolean(progress.done && hasOutput);
    const missingOutput = Boolean(progress.done && !hasOutput && renderErrors.length === 0);
    const progressMeta = progress as {
      fatalErrorTimestamp?: number | null;
      fatalErrorEncountered?: boolean;
    };
    const hasFatalError = !succeeded && Boolean(
      progressMeta.fatalErrorTimestamp != null ||
      progressMeta.fatalErrorEncountered ||
      progress.done ||
      renderErrors.some((e: { isFatal?: boolean; willRetry?: boolean }) => e.isFatal && e.willRetry === false)
    );
    const isTerminalFailure = Boolean(userId && hasFatalError);

    const diagnostics = [
      `Mode: ${mode || 'unknown'}`,
      `Progress: ${Math.round((progress.overallProgress || 0) * 100)}%`,
      `Done: ${Boolean(progress.done)}`,
      `Output: ${hasOutput ? 'yes' : 'no'}`,
      `Workers invoked: ${progress.lambdasInvoked || 0}`,
      `Fatal error: ${hasFatalError ? 'yes' : 'no'}`,
      progress.costs ? `Costs: ${JSON.stringify(progress.costs).slice(0, 160)}` : '',
      renderErrors[0]?.message ? `Worker log: ${renderErrors[0].message.slice(0, 220)}` : '',
      missingOutput ? 'Raw error: render completed without an output file' : '',
    ].filter(Boolean);
    let usageWarning = '';
    if (progress.done && userId && !hasFatalError && hasOutput) {
      try {
        const settlement = await settleRenderJobAtomically({
          renderId,
          nextState: 'completed',
          nextCreditState: 'committed',
          outputKey: progress.outKey || progress.outputFile || undefined,
        });
        if (settlement.shouldApplyLegacySettlement) {
          await recordRenderUsageFromServer({
            userId,
            renderId,
            createdAt: new Date(),
            mode,
            title,
          });
        }
      } catch (error) {
        usageWarning = error instanceof Error ? error.message : 'Could not record usage.';
        console.error('Render usage write failed:', error);
      }
    } else if (isTerminalFailure) {
      try {
        const settlement = await settleRenderJobAtomically({
          renderId,
          nextState: 'failed',
          nextCreditState: 'released',
          errorMessage: renderErrors[0]?.message || (missingOutput ? 'MISSING_OUTPUT_FILE' : 'Render failed'),
        });
        if (settlement.shouldApplyLegacySettlement) {
          await releaseReservedRenderUsageFromServer({userId, renderId});
        }
      } catch (error) {
        usageWarning = error instanceof Error ? error.message : 'Could not release reserved usage.';
        console.error('Render usage release failed:', error);
      }
    }
    const currentRenderState = hasFatalError ? 'error' : progress.done && hasOutput ? 'done' : 'rendering';
    if (mode === 'longVideoPromo' || hasFatalError) {
      console.log('[RENDER_STATUS_CHECK]', {
        renderId,
        state: currentRenderState,
        progress: progress.overallProgress || 0,
        done: progress.done,
        output: hasOutput,
        workers: progress.lambdasInvoked || 0,
        fatal: hasFatalError,
        firstError: renderErrors[0]?.message || (missingOutput ? 'MISSING_OUTPUT_FILE' : ''),
      });
    }

    let outputFile = progress.outputFile;
    if (progress.done && progress.outKey) {
      try {
        if (renderId.startsWith('gcp-')) {
          outputFile = await createReadUrl(progress.outKey, 48 * 60 * 60);
        } else if (isR2StorageConfigured()) {
          const r2Url = await mirrorS3RenderToR2(bucketName, progress.outKey);
          outputFile = r2Url || (await createReadUrl(progress.outKey, 48 * 60 * 60, {preferS3: true}));
        } else {
          outputFile = await createReadUrl(progress.outKey, 48 * 60 * 60, {preferS3: true});
        }
      } catch (signErr) {
        console.warn('Could not resolve final output URL, falling back to progress.outputFile:', signErr);
      }
    }

    return NextResponse.json({
      ok: true,
      state: currentRenderState,
      renderId,
      bucketName,
      done: progress.done,
      progress: progress.overallProgress || 0,
      outputFile,
      outputSizeInBytes: progress.outputSizeInBytes,
      isRetrying: !hasFatalError && renderErrors.length > 0,
      errors: hasFatalError ? [
        ...renderErrors.map((error) => ({
          message: sanitizeUserFacingStatus(error.message || ''),
          reason: error.message || '',
        })),
        ...(missingOutput ? [{
          message: 'Render finished but the MP4 was not created. Please retry.',
          reason: 'MISSING_OUTPUT_FILE',
        }] : []),
      ] : [],
      diagnostics,
      usageWarning: usageWarning || undefined,
      renderWorkersInvoked: progress.lambdasInvoked || 0,
      costs: progress.costs || null,
    }, {
      headers: {
        'Cache-Control': 'no-store, no-cache, must-revalidate, proxy-revalidate',
        'Pragma': 'no-cache',
        'Expires': '0',
      },
    });
  } catch (error) {
    const rawErrorMessage = error instanceof Error ? error.message : String(error || '');
    const message = sanitizeUserFacingStatus(rawErrorMessage);
    const isTransient = isTemporaryRenderCapacityMessage(message) || isTransientProgressError(rawErrorMessage, attempt);

    if (!isTransient) {
      console.error('Fatal render progress read error:', error);
      return NextResponse.json({
        ok: false,
        state: 'error',
        renderId,
        bucketName,
        error: message,
        errors: [{ message }],
        debug:
          process.env.NODE_ENV === 'production'
            ? undefined
            : {
                errorMessage: rawErrorMessage,
                region,
                functionName,
                hasRenderId: Boolean(renderId),
                hasBucketName: Boolean(bucketName),
              },
      }, { status: 500 });
    }

    return NextResponse.json({
      ok: true,
      state: 'rendering',
      renderId,
      bucketName,
      done: false,
      progress: 0,
      outputFile: null,
      errors: [],
      message: 'Render is still processing. Checking again shortly.',
      transient: true,
      debug:
        process.env.NODE_ENV === 'production'
          ? undefined
          : {
              errorMessage: rawErrorMessage,
              region,
              functionName,
              hasRenderId: Boolean(renderId),
              hasBucketName: Boolean(bucketName),
            },
    });
  }
}

function clean(value?: string) {
  return String(value || '').trim().replace(/^['"]|['"]$/g, '');
}

function readAwsRegion(value?: string): AwsRegion {
  return (clean(value) || 'ap-south-1') as AwsRegion;
}

function sanitizeUserFacingStatus(value: string) {
  const source = String(value || '');
  const normalized = source.toLowerCase();
  if (/nosuchkey|specified key does not exist/i.test(normalized)) {
    return 'Render job did not initialize in time or was cancelled. Your uploaded media is safe, please retry.';
  }
  if (/rate exceeded|too many requests|toomanyrequests|concurrent.*limit|concurrency.*limit|limit exceeded|throttl/i.test(normalized)) {
    return 'Render engine is warming up or processing previous tasks. Your upload stays selected, please retry in a moment.';
  }
  if (/timed out|timeout|chunks are missing|missing chunks|main function/i.test(source)) {
    return 'Render took too long with the current workload. Please try again; the render has been split into smaller parts now.';
  }

  return source
    .replace(/\s+at\s+[\s\S]*$/i, '')
    .replace(/https?:\/\/\S+/gi, '')
    .replace(/\b(?:REMOTION|GROQ|OPENAI|GEMINI|AWS|S3|FFMPEG)[A-Z0-9_]*\b/g, 'render system')
    .replace(/\bGroq\b/gi, 'transcription service')
    .replace(/\bAWS Lambda\b/gi, 'render system')
    .replace(/\bAWS\b/gi, 'render')
    .replace(/\bLambda\b/gi, 'render system')
    .replace(/\bRemotion\b/gi, 'video renderer')
    .replace(/\bS3\b/gi, 'secure storage')
    .replace(/\bffmpeg\b/gi, 'media processor')
    .replace(/\b(?:Gemini|Google AI|OpenAI|ChatGPT)\b/gi, 'AI Director')
    .trim() || 'Something went wrong. Please try again.';
}

function isTemporaryRenderCapacityMessage(value: string) {
  const norm = String(value || '').toLowerCase();
  return (
    norm.includes('warming up') ||
    norm.includes('traffic is high') ||
    norm.includes('throttl') ||
    norm.includes('rate exceeded') ||
    norm.includes('too many requests')
  );
}

function isTransientProgressError(rawError: unknown, attempt: number = 0): boolean {
  const msg = (rawError instanceof Error ? rawError.message : String(rawError || '')).toLowerCase();
  // S3 NoSuchKey is expected during the first 10-25 seconds (attempts 0-10) before Remotion Lambda writes progress.json
  // After ~12 attempts (> 30s), a missing progress.json indicates the Lambda coordinator failed to start
  if (msg.includes('nosuchkey') || msg.includes('specified key does not exist')) {
    return attempt < 12;
  }
  if (msg.includes('network') || msg.includes('econnreset') || msg.includes('etimedout') || msg.includes('socket hang up')) return true;
  return false;
}


```

## 5. Rendering Engine — 9:16 Whiteboard Composition & Scene Director

### File: `VideoTypes/WHITEBOARD_VIDEO/VideoBuilder.tsx` (1373 lines)

```tsx
import { createGoogleFontLoader } from '@/services/engine/google-fonts';
const loadKalam = createGoogleFontLoader('Kalam');
const loadJakarta = createGoogleFontLoader('PlusJakartaSans');
const loadInter = createGoogleFontLoader('Inter');

import React, { useMemo } from 'react';
import {
  AbsoluteFill,
  Audio,
  Composition,
  OffthreadVideo,
  Sequence,
  interpolate,
  spring,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from '@/services/engine/runtime';
import { DEFAULT_FPS, secondsToFrames } from '../constants';
import { BrandWatermark } from '../components/BrandWatermark';
import { createBgmFadeVolume } from '@/video-components/shared/audioFade';
import { safeResolveMediaSrc } from '../utils/safeMedia';
import { WHITEBOARD_VECTOR_DRAWINGS, resolveVectorDrawing } from '../../lib/whiteboard/vectorDrawings';
import { Whiteboard2DIcon } from '@/video-components/shared/graphics/Whiteboard2DIcon';
import { WhiteboardHand } from '@/video-components/shared/graphics/WhiteboardHand';
import { WhiteboardStoryInfographic, WhiteboardStoryInfographicProps } from './WhiteboardStoryInfographic';
import { DynamicWhiteboardSceneDirector, getWhiteboardFont } from './DynamicWhiteboardSceneDirector';
import type { WhiteboardScene } from '../../services/ai/whiteboardPlanner';
import { VideoVisualThemeProvider, useVideoVisualTheme } from '../theme/VideoVisualTheme';
import type { VideoVisualTheme } from '../../services/design/visualDesignSystem';
import {
  WB_CANVAS_WIDTH,
  WB_CANVAS_HEIGHT,
  WB_SAFE_LEFT,
  WB_SAFE_RIGHT,
  WB_SAFE_TOP,
  WB_SAFE_BOTTOM,
  WB_USABLE_WIDTH,
  WB_USABLE_HEIGHT,
  WB_MAX_POINTS_PER_BOARD,
  WB_MAX_LINES_PER_POINT,
  WB_MAX_CHARS_PER_LINE,
  WB_TITLE_SIZE,
  WB_CONCLUSION_SIZE,
  WB_POINT_SIZE_BY_COUNT,
  WB_POINT_SIZE_MIN,
  WB_REVEAL_FADE_FRAMES,
  WB_REVEAL_TRANSLATE_Y_START,
  getWhiteboardDimensions,
} from '../../lib/whiteboard/whiteboardConstants';

// ── Types ─────────────────────────────────────────────────────────────────────

type WhiteboardPoint = {
  text: string;
  title?: string;
  startTime: number;
  endTime: number;
  focusStartTime: number;
  focusEndTime: number;
  markerColor: string;
  bulletType: 'number' | 'bullet' | 'check' | 'arrow' | 'star';
  isHighlight?: boolean;
  icon?: string;
  iconUrl?: string;
  drawingId?: string;
  boardIndex?: number;
  focusType?: 'circle' | 'underline' | 'box' | 'arrow' | 'highlight';
};

type WhiteboardTableRow = {
  label: string;
  value: string;
  subValue?: string;
  iconUrl?: string;
  startTime: number;
  endTime: number;
};

type WhiteboardQuiz = {
  question: string;
  options: string[];
  correctIndex: number;
  explanation?: string;
  questionStart: number;
  timerStart: number;
  revealStart: number;
};

type WhiteboardVideoProps = {
  mediaSrc?: string;
  mediaType?: 'audio' | 'video';
  sourceAudioVolume?: number;
  watermark?: boolean;
  durationSeconds?: number;
  sourceDurationSeconds?: number;
  renderWindowSeconds?: number;
  mediaTrimStartSeconds?: number;
  title?: string;
  titleColor?: string;
  layoutType?: 'cards' | 'table' | 'quiz' | 'hook' | 'infographic';
  infographicData?: WhiteboardStoryInfographicProps;
  showHand?: boolean;
  handStyle?: string;
  markerColor?: string;
  language?: 'ur' | 'hi' | 'en';
  direction?: 'rtl' | 'ltr';
  points?: WhiteboardPoint[];
  tableRows?: WhiteboardTableRow[];
  quiz?: WhiteboardQuiz;
  conclusion?: string;
  conclusionTime?: number;
  boardStyle?: string;
  aspectRatio?: '9:16';
  enableSfx?: boolean;
  scenes?: WhiteboardScene[];
  fontPersonality?: string;
  bgmUrl?: string;
  bgmVolume?: number;
  visualTheme?: string | Partial<VideoVisualTheme>;
};

// ── Whiteboard Marker Fonts & Colors ─────────────────────────────────────────

const { fontFamily: KALAM_FONT } = loadKalam();
const { fontFamily: JAKARTA_FONT } = loadJakarta();
const { fontFamily: INTER_FONT } = loadInter();

const FONT_WHITEBOARD = getWhiteboardFont('balsamiq');
const FONT_HEADER = `${JAKARTA_FONT}, sans-serif`;
const FONT_BODY = `${INTER_FONT}, sans-serif`;

const COLORS = {
  title: '#0F172A',      // Slate Black
  blue: '#1E3A8A',       // Executive Navy
  green: '#0F766E',      // Boardroom Emerald
  red: '#B91C1C',        // Vivid Crimson
  amber: '#D97706',      // Sunset Amber
  black: '#0F172A',      // Primary Text
  grey: '#475569',       // Muted Gray
  highlight: '#FEF08A',  // Yellow Marker Highlighter
};

const BULLET_CHARS: Record<string, string> = {
  number: '',
  bullet: '•',
  check: '✓',
  arrow: '→',
  star: '★',
};

// ── Helpers ───────────────────────────────────────────────────────────────────

const resolveAsset = (value: string) => {
  if (!value) return '';
  if (/^(https?:|data:|blob:)/i.test(value)) return value;
  return staticFile(value.replace(/^\/+/, ''));
};

function clampText(text: string, maxChars: number) {
  const clean = String(text || '').replace(/\s+/g, ' ').trim();
  if (clean.length <= maxChars) return clean;
  return `${clean.slice(0, Math.max(1, maxChars - 1)).trimEnd()}…`;
}

function splitLongToken(token: string, charsPerLine: number) {
  if (token.length <= charsPerLine) return [token];
  const parts: string[] = [];
  for (let index = 0; index < token.length; index += charsPerLine) {
    parts.push(token.slice(index, index + charsPerLine));
  }
  return parts;
}

function wrapWhiteboardText(
  text: string,
  charsPerLine: number = WB_MAX_CHARS_PER_LINE,
  maxLines: number = WB_MAX_LINES_PER_POINT
) {
  const words = clampText(text, charsPerLine * maxLines)
    .split(/\s+/)
    .filter(Boolean)
    .flatMap((word) => splitLongToken(word, charsPerLine));
  const lines: string[] = [];
  let current = '';

  for (const word of words) {
    const next = current ? `${current} ${word}` : word;
    if (next.length <= charsPerLine || !current) {
      current = next;
      continue;
    }
    lines.push(current);
    current = word;
    if (lines.length >= maxLines) break;
  }
  if (current && lines.length < maxLines) lines.push(current);

  const rendered = lines.join('\n');
  return rendered || clampText(text, charsPerLine);
}

// ── Light CSS Whiteboard Canvas Component ────────────────────────

function ProceduralWhiteboardCanvas() {
  const theme = useVideoVisualTheme();
  const isDark = theme?.colors?.mode === 'dark';
  const canvasBg = isDark ? '#0F172A' : '#FFFFFF';
  const borderColor = isDark ? '#334155' : '#E2E8F0';
  const outerBg = isDark ? '#020617' : '#FFFFFF';

  return (
    <div style={{
      position: 'absolute',
      inset: 0,
      overflow: 'hidden',
      pointerEvents: 'none',
      background: outerBg,
    }}>
      <div style={{
        position: 'absolute',
        inset: 24,
        borderRadius: 28,
        border: `6px solid ${borderColor}`,
        background: canvasBg,
        boxShadow: isDark
          ? '0 10px 32px rgba(0, 0, 0, 0.5), inset 0 0 0 1px #1E293B'
          : '0 10px 32px rgba(15, 23, 42, 0.08), inset 0 0 0 1px #F1F5F9',
      }} />
    </div>
  );
}
const DOODLE_PATHS: Record<string, { path: string; viewBox: string; len: number }> = {
  arrow: { path: 'M4 16 L24 16 M18 10 L24 16 L18 22', viewBox: '0 0 28 28', len: 36 },
  checkmark: { path: 'M4 15 L10 22 L24 6', viewBox: '0 0 28 28', len: 38 },
  lightbulb: { path: 'M14 3 C9 3 5 7.5 5 12 C5 15.5 7.5 17 8.5 19 L19.5 19 C20.5 17 23 15.5 23 12 C23 7.5 19 3 14 3 Z M10 22 L18 22 M11 25 L17 25', viewBox: '0 0 28 28', len: 72 },
  star: { path: 'M14 2 L16.5 10 L25 10 L18.5 15 L21 23 L14 18.5 L7 23 L9.5 15 L3 10 L11.5 10 Z', viewBox: '0 0 28 28', len: 82 },
  circle: { path: 'M14 3 C20 3 25 8 25 14 C25 20 20 25 14 25 C8 25 3 20 3 14 C3 8 8 3 14 3', viewBox: '0 0 28 28', len: 64 },
  chart: { path: 'M4 24 L4 4 M4 24 L24 24 M8 18 L14 11 L18 15 L24 7', viewBox: '0 0 28 28', len: 68 },
  target: { path: 'M14 3 A11 11 0 1 0 14 25 A11 11 0 1 0 14 3 M14 8 A6 6 0 1 0 14 20 A6 6 0 1 0 14 8 M14 12 A2 2 0 1 0 14 16 A2 2 0 1 0 14 12', viewBox: '0 0 28 28', len: 90 },
  rocket: { path: 'M14 3 C17 6 21 11 21 16 L17 19 L14 16 L11 19 L7 16 C7 11 11 6 14 3 Z M14 16 L14 24', viewBox: '0 0 28 28', len: 76 },
};

function DoodleIcon({ type, color, startFrame, size = 36 }: { type: string; color: string; startFrame: number; size?: number }) {
  const frame = useCurrentFrame();
  const doodle = DOODLE_PATHS[type] || DOODLE_PATHS.lightbulb;
  if (!doodle) return null;

  const progress = interpolate(frame, [startFrame, startFrame + 12], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  if (progress <= 0) return null;

  return (
    <svg width={size} height={size} viewBox={doodle.viewBox} style={{ flexShrink: 0, marginRight: 14 }}>
      <path
        d={doodle.path}
        fill="none"
        stroke={color}
        strokeWidth={3.4}
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeDasharray={doodle.len}
        strokeDashoffset={doodle.len * (1 - progress)}
      />
    </svg>
  );
}

// ── Procedural Whiteboard Vector Drawing Component ─────────────────────────────

function WhiteboardDynamicSketch({
  drawingId,
  fallbackText,
  color,
  startFrame,
  endFrame,
  size = 64,
}: {
  drawingId?: string;
  fallbackText?: string;
  color: string;
  startFrame: number;
  endFrame: number;
  size?: number;
}) {
  const frame = useCurrentFrame();

  // 1. Check if matches rich 2D illustration library
  const combined = `${drawingId || ''} ${fallbackText || ''}`.toLowerCase();
  let matched2D: string | null = null;
  if (/savings|jar|coin|paisa|money/i.test(combined)) matched2D = 'savings_jar';
  else if (/think|wonder|soch|question|why/i.test(combined)) matched2D = 'character_thinking';
  else if (/happy|stress|calm|peace|relief/i.test(combined)) matched2D = 'character_happy';
  else if (/medical|doctor|hospital|emergency|dawa/i.test(combined)) matched2D = 'medical_emergency';
  else if (/car|repair|vehicle|auto/i.test(combined)) matched2D = 'car_repairs';
  else if (/goal|future|degree|education|graduat/i.test(combined)) matched2D = 'graduation_cap';
  else if (/house|home|makan|property|estate/i.test(combined)) matched2D = 'future_house';
  else if (/siren|alarm|danger|alert/i.test(combined)) matched2D = 'emergency_siren';
  else if (/plant|wealth|invest|grow|kamyabi/i.test(combined)) matched2D = 'wealth_plant';
  else if (/target|aim|bullseye|focus|maqsad/i.test(combined)) matched2D = 'target_bullseye';
  else if (/chart|trend|sales|revenue|profit/i.test(combined)) matched2D = 'growth_chart';
  else if (/idea|lightbulb|solution|smart/i.test(combined)) matched2D = 'lightbulb_idea';

  if (matched2D) {
    return (
      <Whiteboard2DIcon
        type={matched2D}
        size={size}
        startFrame={startFrame}
        durationFrames={Math.max(10, Math.floor((endFrame - startFrame) * 0.7))}
        style={{ flexShrink: 0, marginRight: 16 }}
      />
    );
  }
  const drawingDef = drawingId && WHITEBOARD_VECTOR_DRAWINGS[drawingId]
    ? WHITEBOARD_VECTOR_DRAWINGS[drawingId]
    : resolveVectorDrawing(fallbackText);

  if (!drawingDef) return null;

  const totalFrames = Math.max(14, endFrame - startFrame);
  const colorMap: Record<string, string> = {
    primary: color || '#1E40AF',
    accent: '#FF6D00',
    highlight: '#D97706',
    danger: '#DC2626',
    success: '#0F766E',
    white: '#FFFFFF',
  };

  const safeStrokes = Array.isArray(drawingDef?.strokes) ? drawingDef.strokes : [];

  return (
    <svg
      width={size}
      height={size}
      viewBox={drawingDef.viewBox || '0 0 100 100'}
      style={{
        flexShrink: 0,
        marginRight: 16,
        overflow: 'visible',
      }}
    >
      {safeStrokes.map((stroke, index) => {
        const order = stroke.order ?? index;
        const totalStrokes = Math.max(1, safeStrokes.length);
        const strokeStart = startFrame + Math.floor((order / totalStrokes) * (totalFrames * 0.7));
        const strokeDuration = Math.max(6, Math.floor(totalFrames * 0.45));
        const rawProgress = interpolate(
          frame,
          [strokeStart, strokeStart + strokeDuration],
          [0, 1],
          { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }
        );
        const progress = Math.max(0, Math.min(1, rawProgress));

        if (progress <= 0) return null;

        const strokeColor = stroke.colorKey ? colorMap[stroke.colorKey] || color : color;
        const strokeDashLen = Math.ceil((stroke.len || 100) * 1.18);

        return (
          <path
            key={index}
            d={stroke.d}
            fill={stroke.fill || 'none'}
            stroke={strokeColor}
            strokeWidth={stroke.strokeWidth || 3.4}
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeDasharray={strokeDashLen}
            strokeDashoffset={strokeDashLen * (1 - progress)}
          />
        );
      })}
    </svg>
  );
}

// ── Focus Overlays (Spoken Word Highlighting) ──────────────────────────────────

function FocusOverlay({
  type,
  color,
  startFrame,
}: {
  type: 'circle' | 'underline' | 'box' | 'arrow' | 'highlight';
  color: string;
  startFrame: number;
}) {
  const frame = useCurrentFrame();
  const progress = interpolate(frame - startFrame, [0, 12], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  if (progress <= 0) return null;

  if (type === 'highlight') {
    return (
      <div
        style={{
          position: 'absolute',
          inset: '-6px -12px',
          backgroundColor: '#FEF08A',
          borderRadius: 8,
          zIndex: -1,
          opacity: 0.92 * Math.min(1, progress * 1.5),
          transform: `scaleX(${progress}) skew(-2deg)`,
          transformOrigin: 'left center',
          pointerEvents: 'none',
          boxShadow: '0 2px 12px rgba(250, 204, 21, 0.45)',
        }}
      />
    );
  }

  if (type === 'circle') {
    return (
      <div style={{ position: 'absolute', inset: '-8px -14px', pointerEvents: 'none', zIndex: 5 }}>
        <svg width="100%" height="100%" viewBox="0 0 100 100" preserveAspectRatio="none">
          <path
            d="M 50,5 C 82,4 96,20 96,50 C 96,80 75,95 50,95 C 20,95 4,78 4,50 C 4,20 20,5 48,6"
            fill="none"
            stroke={color}
            strokeWidth={3.4}
            strokeLinecap="round"
            strokeDasharray={310}
            strokeDashoffset={310 * (1 - progress)}
            opacity={0.92}
          />
        </svg>
      </div>
    );
  }

  if (type === 'underline') {
    return (
      <div style={{ position: 'absolute', bottom: '-8px', left: 0, right: 0, height: 10, pointerEvents: 'none', zIndex: 5 }}>
        <svg width="100%" height="100%" viewBox="0 0 200 10" preserveAspectRatio="none">
          <path
            d="M 0,5 C 40,2 100,8 200,4"
            fill="none"
            stroke={color}
            strokeWidth={4.5}
            strokeLinecap="round"
            strokeDasharray={200}
            strokeDashoffset={200 * (1 - progress)}
            opacity={0.9}
          />
        </svg>
      </div>
    );
  }

  if (type === 'box') {
    return (
      <div style={{ position: 'absolute', inset: '-6px -10px', pointerEvents: 'none', zIndex: 5 }}>
        <svg width="100%" height="100%" viewBox="0 0 100 100" preserveAspectRatio="none">
          <rect
            x="3"
            y="3"
            width="94"
            height="94"
            rx="12"
            fill="none"
            stroke={color}
            strokeWidth={3.2}
            strokeLinecap="round"
            strokeDasharray={400}
            strokeDashoffset={400 * (1 - progress)}
            opacity={0.9}
          />
        </svg>
      </div>
    );
  }

  return null;
}

const UNDERLINE_PATHS = [
  'M0 4 C35 1 70 7 105 4 C140 1 175 7 210 3',
  'M0 4 C45 6 90 2 135 5 C180 7 225 3 260 4',
  'M0 5 C30 2 60 7 90 3 C120 1 150 6 180 4',
];

function MarkerUnderline({ color, startFrame, variant = 0 }: { color: string; startFrame: number; variant?: number }) {
  const frame = useCurrentFrame();
  const pathLen = 260;
  const progress = interpolate(frame, [startFrame, startFrame + 12], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  if (progress <= 0) return null;

  return (
    <svg width="100%" height={10} viewBox="0 0 260 10" preserveAspectRatio="none" style={{ marginTop: 6 }}>
      <path
        d={UNDERLINE_PATHS[variant % 3]}
        fill="none"
        stroke={color}
        strokeWidth={4.6}
        strokeLinecap="round"
        strokeDasharray={pathLen}
        strokeDashoffset={pathLen * (1 - progress)}
        opacity={0.88}
      />
    </svg>
  );
}

// ── FIXED-LAYOUT WRITING LINE COMPONENT (Zero Layout Shifts) ──────────────────

function WritingLine({
  text,
  startFrame,
  endFrame,
  focusStartTime,
  focusEndTime,
  color,
  fontSize,
  fontWeight = 700,
  isTitle = false,
  bulletPrefix = '',
  isHighlight = false,
  icon,
  drawingId,
  direction = 'ltr',
  language = 'en',
  pointIndex = 0,
  focusType = 'highlight',
  fontPersonality = 'balsamiq',
}: {
  text: string;
  startFrame: number;
  endFrame: number;
  focusStartTime?: number;
  focusEndTime?: number;
  color: string;
  fontSize: number;
  fontWeight?: number;
  isTitle?: boolean;
  bulletPrefix?: string;
  isHighlight?: boolean;
  icon?: string;
  iconUrl?: string;
  drawingId?: string;
  direction?: 'rtl' | 'ltr';
  language?: 'ur' | 'hi' | 'en';
  pointIndex?: number;
  focusType?: 'circle' | 'underline' | 'box' | 'arrow' | 'highlight';
  fontPersonality?: string;
}) {
  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();

  // Point is hidden until its speech starts
  if (frame < startFrame) {
    return null;
  }

  const opacity = interpolate(
    frame,
    [startFrame, startFrame + WB_REVEAL_FADE_FRAMES],
    [0, 1],
    { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }
  );

  const translateY = interpolate(
    frame,
    [startFrame, startFrame + WB_REVEAL_FADE_FRAMES],
    [WB_REVEAL_TRANSLATE_Y_START, 0],
    { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }
  );

  const currentTime = frame / fps;
  const isFocusActive = focusStartTime !== undefined && focusEndTime !== undefined &&
                       currentTime >= focusStartTime && currentTime <= focusEndTime;

  const isUrdu = language === 'ur' || direction === 'rtl';
  const activeFont = isUrdu ? "'Noto Nastaliq Urdu', 'Gulzar', serif" : getWhiteboardFont(fontPersonality || 'balsamiq');
  const activeLineHeight = isUrdu ? 2.2 : isTitle ? 1.2 : 1.35;

  return (
    <div style={{
      opacity,
      transform: `translateY(${translateY}px)`,
      marginBottom: isTitle ? 32 : 24,
      display: 'flex',
      flexDirection: isUrdu ? 'row-reverse' : 'row',
      alignItems: 'center',
      direction: isUrdu ? 'rtl' : 'ltr',
      textAlign: isUrdu ? 'right' : 'left',
      minWidth: 0,
      position: 'relative',
      background: 'transparent',
      border: 'none',
      boxShadow: 'none',

      borderRadius: 0,
      padding: isTitle ? '0' : '8px 0',

    }}>
      {/* Every written line gets a semantic, progressive SVG sketch. */}
      {text.trim() ? (
        <WhiteboardDynamicSketch
          drawingId={drawingId}
          fallbackText={icon && icon !== "none" ? icon + " " + text : text}
          color={color}
          startFrame={startFrame}
          endFrame={endFrame}
          size={isTitle ? 120 : Math.max(160, Math.round(fontSize * 3.2))}
        />
      ) : null}
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ display: 'inline-block', position: 'relative', maxWidth: '100%' }}>
          {/* Hand-drawn marker number badge */}
          {bulletPrefix && !isTitle ? (
            <span style={{
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              background: color || COLORS.blue,
              color: '#FFFFFF',
              fontFamily: FONT_HEADER,
              fontWeight: 800,
              fontSize: Math.round(fontSize * 0.58),
              padding: '4px 12px',
              borderRadius: 10,
              marginRight: isUrdu ? 0 : 14,
              marginLeft: isUrdu ? 14 : 0,
              verticalAlign: 'middle',
              transform: 'rotate(-2deg)',
              boxShadow: '0 2px 6px rgba(0,0,0,0.15)',
            }}>
              {bulletPrefix.trim()}
            </span>
          ) : null}

          <span style={{
            fontFamily: activeFont,
            fontSize,
            fontWeight: isTitle ? 900 : fontWeight,
            color: isTitle ? COLORS.title : '#0F172A',
            lineHeight: activeLineHeight,
            letterSpacing: isTitle ? '-0.02em' : '0.01em',
            whiteSpace: 'pre-line',
            overflowWrap: 'anywhere',
            display: 'inline',
            verticalAlign: 'middle',
          }}>
            {text}
          </span>

          {/* Underline removed */}
          {/* Underline removed */}

          {/* Real-time spoken highlight or focus overlay */}
          {isFocusActive && (
            <FocusOverlay
              type={focusType}
              color={color}
              startFrame={Math.round((focusStartTime || 0) * fps)}
            />
          )}
        </div>
      </div>
    </div>
  );
}

// ── Tabular Layout View ───────────────────────────────────────────────────────

function WhiteboardTableView({
  title,
  rows,
  language = 'ur',
  direction = 'rtl',
  fps,
}: {
  title: string;
  rows: WhiteboardTableRow[];
  language?: 'ur' | 'hi' | 'en';
  direction?: 'rtl' | 'ltr';
  fps: number;
}) {
  const frame = useCurrentFrame();
  const currentTime = frame / fps;
  const isUrdu = language === 'ur' || direction === 'rtl';
  const font = isUrdu ? "'Noto Nastaliq Urdu', 'Gulzar', serif" : FONT_WHITEBOARD;

  return (
    <div style={{
      width: '100%',
      direction: isUrdu ? 'rtl' : 'ltr',
      fontFamily: font,
    }}>
      <div style={{
        background: 'linear-gradient(135deg, #1E1B4B 0%, #312E81 100%)',
        color: '#FFFFFF',
        borderRadius: 20,
        padding: '20px 28px',
        textAlign: 'center',
        marginBottom: 24,
        boxShadow: '0 8px 24px rgba(30, 27, 75, 0.25)',
      }}>
        <h2 style={{
          fontSize: WB_TITLE_SIZE,
          fontWeight: 900,
          margin: 0,
          lineHeight: isUrdu ? 2.2 : 1.2,
        }}>
          {title}
        </h2>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
        {rows.map((row, idx) => {
          const isRowActive = currentTime >= row.startTime && currentTime <= row.endTime;
          const rowOpacity = interpolate(
            frame,
            [Math.round(row.startTime * fps) - 8, Math.round(row.startTime * fps)],
            [0, 1],
            { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }
          );

          return (
            <div
              key={idx}
              style={{
                opacity: rowOpacity,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '18px 22px',
                borderRadius: 20,
                background: isRowActive ? '#FEF08A' : 'rgba(255, 255, 255, 0.95)',
                border: isRowActive ? '2.5px solid #EAB308' : '1.5px solid #E2E8F0',
                boxShadow: isRowActive
                  ? '0 8px 20px rgba(234, 179, 8, 0.25)'
                  : '0 4px 12px rgba(15, 23, 42, 0.05)',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
                <WhiteboardDynamicSketch
                  fallbackText={`${row.label} ${row.value}`}
                  color={COLORS.blue}
                  startFrame={Math.round(row.startTime * fps)}
                  endFrame={Math.round(row.endTime * fps)}
                  size={48}
                />
                <div>
                  <div style={{
                    fontSize: 32,
                    fontWeight: 800,
                    color: '#0F172A',
                    lineHeight: isUrdu ? 2.1 : 1.3,
                  }}>
                    {row.label}
                  </div>
                  <div style={{
                    fontSize: 24,
                    color: '#334155',
                    fontWeight: 600,
                    lineHeight: isUrdu ? 1.9 : 1.3,
                  }}>
                    {row.value}
                  </div>
                </div>
              </div>

              {row.subValue && (
                <div style={{
                  background: isRowActive ? '#1E293B' : '#E0E7FF',
                  color: isRowActive ? '#FEF08A' : '#3730A3',
                  padding: '8px 16px',
                  borderRadius: 12,
                  fontWeight: 800,
                  fontSize: 22,
                  lineHeight: isUrdu ? 1.8 : 1.2,
                  whiteSpace: 'nowrap',
                }}>
                  {row.subValue}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ── Quiz Layout View ──────────────────────────────────────────────────────────

function WhiteboardQuizView({
  quiz,
  language = 'ur',
  direction = 'rtl',
  fps,
}: {
  quiz: WhiteboardQuiz;
  language?: 'ur' | 'hi' | 'en';
  direction?: 'rtl' | 'ltr';
  fps: number;
}) {
  const frame = useCurrentFrame();
  const currentTime = frame / fps;
  const isUrdu = language === 'ur' || direction === 'rtl';
  const font = isUrdu ? "'Noto Nastaliq Urdu', 'Gulzar', serif" : FONT_WHITEBOARD;

  const isRevealed = currentTime >= quiz.revealStart;
  const timerDuration = Math.max(1, quiz.revealStart - quiz.timerStart);
  const timerElapsed = Math.max(0, currentTime - quiz.timerStart);
  const timerProgress = interpolate(timerElapsed, [0, timerDuration], [1, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  return (
    <div style={{
      width: '100%',
      direction: isUrdu ? 'rtl' : 'ltr',
      fontFamily: font,
    }}>
      <div style={{
        background: 'linear-gradient(135deg, #065F46 0%, #047857 100%)',
        color: '#FFFFFF',
        borderRadius: 24,
        padding: '24px 28px',
        textAlign: 'center',
        marginBottom: 24,
        boxShadow: '0 10px 28px rgba(6, 95, 70, 0.28)',
        border: '2px solid #34D399',
      }}>
        <div style={{ fontSize: 22, opacity: 0.9, letterSpacing: '0.05em', marginBottom: 6 }}>
          {isUrdu ? 'سوال نمبر ۱' : 'QUESTION'}
        </div>
        <h2 style={{
          fontSize: 38,
          fontWeight: 900,
          margin: 0,
          lineHeight: isUrdu ? 2.3 : 1.35,
        }}>
          {quiz.question}
        </h2>
      </div>

      <div style={{
        width: '100%',
        height: 14,
        backgroundColor: '#E2E8F0',
        borderRadius: 7,
        overflow: 'hidden',
        marginBottom: 24,
      }}>
        <svg width="100%" height="100%" viewBox="0 0 100 10" preserveAspectRatio="none" aria-hidden="true">
          <rect x="0" y="0" width={timerProgress * 100} height="10" rx="5" fill={timerProgress > 0.3 ? '#10B981' : '#EF4444'} />
        </svg>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
        {quiz.options.map((opt, idx) => {
          const isCorrect = idx === quiz.correctIndex;
          const showAnswer = isRevealed && isCorrect;

          return (
            <div
              key={idx}
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '18px 24px',
                borderRadius: 20,
                background: showAnswer ? '#DCFCE7' : 'rgba(255, 255, 255, 0.95)',
                border: showAnswer ? '3px solid #16A34A' : '1.5px solid #CBD5E1',
                boxShadow: showAnswer
                  ? '0 8px 24px rgba(22, 163, 74, 0.3)'
                  : '0 4px 12px rgba(15, 23, 42, 0.05)',
                transform: showAnswer ? 'scale(1.02)' : 'none',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
                <span style={{
                  width: 44,
                  height: 44,
                  borderRadius: 12,
                  backgroundColor: showAnswer ? '#16A34A' : '#0F172A',
                  color: '#FFFFFF',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontWeight: 900,
                  fontSize: 22,
                  flexShrink: 0,
                }}>
                  {['A', 'B', 'C', 'D'][idx] || idx + 1}
                </span>

                <span style={{
                  fontSize: 28,
                  fontWeight: 700,
                  color: '#0F172A',
                  lineHeight: isUrdu ? 2.1 : 1.3,
                }}>
                  {opt}
                </span>
              </div>

              {showAnswer && (
                <span style={{
                  color: '#16A34A',
                  fontSize: 36,
                  fontWeight: 900,
                  display: 'flex',
                  alignItems: 'center',
                }}>
                  ✓
                </span>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ── Main Component ────────────────────────────────────────────────────────────

function WhiteboardVideoContent({
  mediaSrc = '',
  mediaType = 'audio',
  sourceAudioVolume = 1,
  mediaTrimStartSeconds = 0,
  title = 'Executive Strategy',
  titleColor = COLORS.title,
  layoutType = 'cards',
  infographicData,
  showHand = true,
  handStyle = 'right',
  markerColor = 'auto',
  fontPersonality = 'balsamiq',
  bgmUrl,
  bgmVolume = 0.12,
  language = 'en',
  direction = 'ltr',
  points = [],
  tableRows = [],
  quiz,
  conclusion = '',
  conclusionTime,
  enableSfx = true,
  scenes = [],
  visualTheme,
  watermark = false,
}: WhiteboardVideoProps) {
  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();
  const resolvedSrc = resolveAsset(mediaSrc);
  const dim = getWhiteboardDimensions();
  const currentTime = frame / fps;

  // Active board index: tracks current scene
  const activeBoardIndex = useMemo(() => {
    let active = 0;
    for (const p of points) {
      const idx = p.boardIndex ?? 0;
      if (currentTime >= p.startTime) {
        active = Math.max(active, idx);
      }
    }
    return active;
  }, [points, currentTime]);

  // Points belonging to the active board
  const activeBoardPoints = useMemo(() => {
    return points.filter((p) => (p.boardIndex ?? 0) === activeBoardIndex);
  }, [points, activeBoardIndex]);

  // Dynamic point font size: calibrated so content never shrinks into illegibility
  const pointFontSize = useMemo(() => {
    const count = activeBoardPoints.length;
    const baseSize = dim.pointSizeByCount[count] || dim.pointSizeByCount[3];
    return Math.max(dim.pointSizeMin, baseSize);
  }, [activeBoardPoints.length, dim]);

  const titleStartFrame = Math.round(0.2 * fps);
  const titleEndFrame = titleStartFrame + Math.round(0.8 * fps);

  // Transition between boards (swipe sound effect + board wipe)
  const firstPointOfCurrentBoard = activeBoardPoints[0];
  const boardTransitionStart = firstPointOfCurrentBoard && (firstPointOfCurrentBoard.boardIndex ?? 0) > 0
    ? Math.round(firstPointOfCurrentBoard.startTime * fps) - 8
    : 0;

  // Precompute frame-accurate board transition frames so Remotion renders SFX deterministically
  const boardTransitionFrames = useMemo(() => {
    const firstByBoard = new Map<number, number>();
    for (const p of points) {
      const idx = p.boardIndex ?? 0;
      if (idx <= 0) continue;
      const startFrame = Math.max(0, Math.round(p.startTime * fps) - 8);
      const prev = firstByBoard.get(idx);
      if (prev === undefined || startFrame < prev) {
        firstByBoard.set(idx, startFrame);
      }
    }
    return Array.from(firstByBoard.entries())
      .map(([boardIdx, startFrame]) => ({ boardIdx, startFrame }))
      .filter((item) => item.startFrame < durationInFrames);
  }, [points, fps, durationInFrames]);

  const boardOpacity = interpolate(
    frame,
    [boardTransitionStart, boardTransitionStart + 6],
    [0.1, 1],
    { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }
  );

  const boardTranslateY = interpolate(
    frame,
    [boardTransitionStart, boardTransitionStart + 8],
    [16, 0],
    { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }
  );

  // Dynamic Hand tracking for standard cards layout
  const activePointForHand = useMemo(() => {
    for (let i = 0; i < activeBoardPoints.length; i++) {
      const pt = activeBoardPoints[i];
      const ptStart = pt.startTime;
      const ptEnd = pt.startTime + 2.5;
      if (currentTime >= ptStart - 0.2 && currentTime <= ptEnd) {
        const progress = Math.max(0, Math.min(1, (currentTime - ptStart) / 2.0));
        return {
          x: 340 + progress * 420,
          y: 360 + i * 220,
          isDrawing: true,
        };
      }
    }
    if (currentTime < 1.5) {
      const progress = Math.max(0, Math.min(1, currentTime / 1.2));
      return {
        x: 320 + progress * 420,
        y: 190,
        isDrawing: true,
      };
    }
    return {
      x: 870,
      y: 1720,
      isDrawing: false,
    };
  }, [activeBoardPoints, currentTime]);

  // 0. Dynamic Archetype Scene Director (Multi-scene speech-synced storytelling)
  if (scenes && scenes.length > 0) {
    const whiteboardSwipeSfxUrl = safeResolveMediaSrc('assets/reusable/sound-effects/swipe-right.wav', '9:16');
    const sceneTransitionFrames = scenes
      .map((s, idx) => (idx === 0 ? null : Math.max(0, Math.round((s.startTime ?? 0) * fps) - 4)))
      .filter((startFrame): startFrame is number => startFrame !== null && startFrame < durationInFrames);

    return (
      <AbsoluteFill style={{ background: '#FFFFFF' }}>
        {/* Visual Multi-Layer Canvas Pipeline */}
        <ProceduralWhiteboardCanvas />
        <DynamicWhiteboardSceneDirector
          scenes={scenes}
          showHand={showHand !== false && handStyle !== 'none'}
          handStyle={handStyle}
          markerColor={markerColor}
          fontPersonality={fontPersonality}
          visualTheme={visualTheme}
        />

        {/* ── AUDIO TRACK A1: Primary User Speech & Voiceover (100% Normalized) ── */}
        {resolvedSrc && (mediaType === 'audio' || /\.(mp3|wav|m4a|aac|ogg|flac)(\?|$)/i.test(resolvedSrc)) && (
          <Audio
            src={resolvedSrc}
            volume={sourceAudioVolume}
            startFrom={Math.round(mediaTrimStartSeconds * fps)}
          />
        )}
        {resolvedSrc && mediaType === 'video' && !/\.(mp3|wav|m4a|aac|ogg|flac)(\?|$)/i.test(resolvedSrc) && (
          <OffthreadVideo
            src={resolvedSrc}
            volume={sourceAudioVolume}
            startFrom={Math.round(mediaTrimStartSeconds * fps)}
            style={{ position: 'absolute', width: 0, height: 0, opacity: 0 }}
          />
        )}

        {/* ── AUDIO TRACK A2: Tactile Board Eraser & Marker Foley Sound Effects (Sequence-locked) ── */}
        {enableSfx && sceneTransitionFrames.map((startFrame, idx) => (
          <Sequence
            key={`wb-scene-sfx-${idx}-${startFrame}`}
            from={startFrame}
            durationInFrames={Math.min(Math.round(fps * 1.5), Math.max(1, durationInFrames - startFrame))}
          >
            <Audio
              src={whiteboardSwipeSfxUrl}
              volume={0.38}
            />
          </Sequence>
        ))}

        {/* ── AUDIO TRACK A3: Ambient Presentation Background Music Score (Ducked at 12%, smooth 1s in / 2s out fade) ── */}
        {bgmUrl && bgmUrl !== 'none' && (
          <Audio
            src={resolveAsset(bgmUrl)}
            volume={createBgmFadeVolume(bgmVolume ?? 0.12, fps, durationInFrames)}
            loop
          />
        )}
      </AbsoluteFill>
    );
  }

  // 1. Direct Infographic 2D Storyboard Scene View
  if (layoutType === 'infographic') {
    return (
      <AbsoluteFill style={{ background: '#F1F5F9' }}>
        {/* Visual Multi-Layer Canvas Pipeline */}
        <ProceduralWhiteboardCanvas />
        <WhiteboardStoryInfographic {...infographicData} showHand={showHand} />

        {/* ── AUDIO TRACK A1: Primary User Speech & Voiceover (100% Normalized) ── */}
        {resolvedSrc && (mediaType === 'audio' || /\.(mp3|wav|m4a|aac|ogg|flac)(\?|$)/i.test(resolvedSrc)) && (
          <Audio
            src={resolvedSrc}
            volume={sourceAudioVolume}
            startFrom={Math.round(mediaTrimStartSeconds * fps)}
          />
        )}
        {resolvedSrc && mediaType === 'video' && !/\.(mp3|wav|m4a|aac|ogg|flac)(\?|$)/i.test(resolvedSrc) && (
          <OffthreadVideo
            src={resolvedSrc}
            volume={sourceAudioVolume}
            startFrom={Math.round(mediaTrimStartSeconds * fps)}
            style={{ position: 'absolute', width: 0, height: 0, opacity: 0 }}
          />
        )}

        {/* ── AUDIO TRACK A3: Ambient Presentation Background Music Score (Ducked at 12%, smooth 1s in / 2s out fade) ── */}
        {bgmUrl && bgmUrl !== 'none' && (
          <Audio
            src={resolveAsset(bgmUrl)}
            volume={createBgmFadeVolume(bgmVolume ?? 0.12, fps, durationInFrames)}
            loop
          />
        )}
      </AbsoluteFill>
    );
  }

  return (
    <AbsoluteFill style={{ background: '#F1F5F9' }}>
      {/* 1. Light CSS canvas; content visuals are text and animated SVG. */}
      <ProceduralWhiteboardCanvas />

      {/* 2. Safe Area Container for Content */}
      <div style={{
        position: 'absolute',
        top: dim.safeTop,
        left: dim.safeLeft,
        width: dim.usableWidth,
        height: dim.usableHeight,
        overflow: 'hidden',
        zIndex: 10,
        opacity: activeBoardIndex === 0 ? 1 : boardOpacity,
        transform: `translateY(${activeBoardIndex === 0 ? 0 : boardTranslateY}px)`,
      }}>
        {layoutType === 'table' && tableRows && tableRows.length > 0 ? (
          <WhiteboardTableView
            title={wrapWhiteboardText(title, WB_MAX_CHARS_PER_LINE, 2)}
            rows={tableRows}
            language={language}
            direction={direction}
            fps={fps}
          />
        ) : layoutType === 'quiz' && quiz ? (
          <WhiteboardQuizView
            quiz={quiz}
            language={language}
            direction={direction}
            fps={fps}
          />
        ) : (
          <>
            {/* Title Header */}
            <WritingLine
              text={wrapWhiteboardText(title, WB_MAX_CHARS_PER_LINE, 2)}
              startFrame={titleStartFrame}
              endFrame={titleEndFrame}
              color={titleColor || COLORS.title}
              fontSize={dim.titleSize}
              fontWeight={900}
              direction={direction}
              language={language}
              fontPersonality={fontPersonality}
              isTitle
            />

            {/* Points (Max 3 per board, step-by-step reveal) */}
            {activeBoardPoints.slice(0, WB_MAX_POINTS_PER_BOARD).map((point, index) => {
              const bullet = point.bulletType === 'number'
                ? `${index + 1}`
                : BULLET_CHARS[point.bulletType] || '';
              const startFrame = Math.round(point.startTime * fps);
              const endFrame = Math.round(point.endTime * fps);
              const wrappedText = wrapWhiteboardText(point.text, WB_MAX_CHARS_PER_LINE, WB_MAX_LINES_PER_POINT);

              return (
                <WritingLine
                  key={`${point.startTime}-${index}`}
                  text={wrappedText}
                  startFrame={startFrame}
                  endFrame={endFrame}
                  focusStartTime={point.focusStartTime}
                  focusEndTime={point.focusEndTime}
                  color={point.markerColor || COLORS.blue}
                  fontSize={pointFontSize}
                  fontWeight={700}
                  bulletPrefix={bullet}
                  isHighlight={point.isHighlight}
                  icon={point.icon || 'none'}
                  iconUrl={point.iconUrl}
                  drawingId={point.drawingId}
                  direction={direction}
                  language={language}
                  pointIndex={index}
                  focusType={point.focusType || 'highlight'}
                  fontPersonality={fontPersonality}
                />
              );
            })}

            {/* Final Conclusion Takeaway */}
            {conclusion && currentTime >= (conclusionTime || 0) - 1.2 && (
              <WritingLine
                text={wrapWhiteboardText(conclusion, WB_MAX_CHARS_PER_LINE, 2)}
                startFrame={Math.round((conclusionTime || 0) * fps)}
                endFrame={Math.round((conclusionTime || 0) * fps) + 24}
                color={COLORS.amber}
                fontSize={dim.conclusionSize}
                fontWeight={800}
                direction={direction}
                language={language}
                bulletPrefix="★"
                fontPersonality={fontPersonality}
              />
            )}
          </>
        )}
      </div>

      {/* 3. Sound Effects (Tactile Writing & Board Swipe via Sequence) */}
      {enableSfx && boardTransitionFrames.map(({ boardIdx, startFrame }) => (
        <Sequence
          key={`wb-board-sfx-${boardIdx}-${startFrame}`}
          from={startFrame}
          durationInFrames={Math.min(Math.round(fps * 1.5), Math.max(1, durationInFrames - startFrame))}
        >
          <Audio
            src={safeResolveMediaSrc('assets/reusable/sound-effects/swipe-right.wav', '9:16')}
            volume={0.38}
          />
        </Sequence>
      ))}

      {/* 4. Narration Audio Track */}
      {resolvedSrc && mediaType === 'audio' && (
        <Audio
          src={resolvedSrc}
          volume={sourceAudioVolume}
          startFrom={Math.round(mediaTrimStartSeconds * fps)}
        />
      )}
      {/* Background Music Score (Default 12% Volume, smooth 1s in / 2s out fade) */}
      {bgmUrl && bgmUrl !== 'none' && (
        <Audio
          src={resolveAsset(bgmUrl)}
          volume={createBgmFadeVolume(bgmVolume ?? 0.12, fps, durationInFrames)}
          loop
        />
      )}
      {resolvedSrc && mediaType === 'video' && (
        <OffthreadVideo
          src={resolvedSrc}
          volume={sourceAudioVolume}
          startFrom={Math.round(mediaTrimStartSeconds * fps)}
          style={{ position: 'absolute', width: 0, height: 0, opacity: 0 }}
        />
      )}
      <BrandWatermark watermark={watermark} isLandscape={false} />
    </AbsoluteFill>
  );
}

function WhiteboardVideo(props: WhiteboardVideoProps) {
  return (
    <VideoVisualThemeProvider theme={props.visualTheme}>
      <WhiteboardVideoContent {...props} />
    </VideoVisualThemeProvider>
  );
}

// ── Composition (Strictly 9:16 Vertical Portrait, Up to 90s) ──────────────────

const defaultProps: WhiteboardVideoProps = {
  mediaSrc: '',
  mediaType: 'audio',
  sourceAudioVolume: 1,
  durationSeconds: 30,
  title: 'Why You Should Save Money?',
  layoutType: 'infographic',
  showHand: true,
  fontPersonality: 'marker',
  infographicData: {
    titlePrefix: 'Why You Should',
    titleAccent: 'Save Money?',
    thoughtText: 'What if I need money later?',
    bracketHeader: 'Life has uncertainties...',
    bracketItems: [
      { label: 'Medical emergencies', icon: 'medical_emergency' },
      { label: 'Car repairs', icon: 'car_repairs' },
      { label: 'Future house & goals', icon: 'future_house' },
    ],
    centerStatement: 'Saving money helps you be prepared.',
    heroLabel: 'SAVINGS',
    heroType: 'savings_jar',
    sideNote: 'It gives you freedom and peace of mind.',
    bottomSubhead: 'Small steps today... Big benefits tomorrow.',
    bottomCards: [
      { label: 'Handle emergencies', icon: 'emergency_siren' },
      { label: 'Grow your wealth', icon: 'wealth_plant' },
      { label: 'Achieve your goals', icon: 'target_bullseye' },
      { label: 'Less stress', icon: 'character_happy' },
    ],
  },
  titleColor: COLORS.title,
  points: [
    { text: 'Target core bottleneck', startTime: 1.0, endTime: 6.5, focusStartTime: 1.0, focusEndTime: 6.5, markerColor: COLORS.blue, bulletType: 'number', icon: 'lightbulb', boardIndex: 0, focusType: 'circle' },
    { text: 'Validate executive metrics', startTime: 7.0, endTime: 13.5, focusStartTime: 7.0, focusEndTime: 13.5, markerColor: COLORS.green, bulletType: 'number', icon: 'checkmark', boardIndex: 0, focusType: 'underline' },
    { text: 'Scale distribution fast', startTime: 14.0, endTime: 21.0, focusStartTime: 14.0, focusEndTime: 21.0, markerColor: COLORS.red, bulletType: 'number', icon: 'arrow', boardIndex: 1, focusType: 'box' },
    { text: 'Automate growth workflow', startTime: 21.5, endTime: 28.0, focusStartTime: 21.5, focusEndTime: 28.0, markerColor: COLORS.amber, bulletType: 'number', icon: 'star', boardIndex: 1, focusType: 'highlight' },
  ],
  conclusion: 'Strategy alignment complete.',
  conclusionTime: 28.2,
  aspectRatio: '9:16',
};

export { WhiteboardVideo };

export const WhiteboardVideoComposition = () => (
  <Composition
    id="WHITEBOARD-VIDEO"
    component={WhiteboardVideo}
    durationInFrames={secondsToFrames(30, DEFAULT_FPS)}
    fps={DEFAULT_FPS}
    width={1080}
    height={1920}
    defaultProps={defaultProps}
    calculateMetadata={({ props }) => {
      const p = props as WhiteboardVideoProps;
      const dur = Math.max(8, Math.min(90,
        Number(p.durationSeconds) || Number(p.sourceDurationSeconds) || Number(p.renderWindowSeconds) || 30
      ));
      return { durationInFrames: secondsToFrames(dur, DEFAULT_FPS), fps: DEFAULT_FPS, width: 1080, height: 1920 };
    }}
  />
);

```

### File: `VideoTypes/WHITEBOARD_VIDEO/DynamicWhiteboardSceneDirector.tsx` (1275 lines)

```tsx
import { createGoogleFontLoader } from '@/services/engine/google-fonts';
const loadBalsamiqSans = createGoogleFontLoader('BalsamiqSans');
const loadPermanentMarker = createGoogleFontLoader('PermanentMarker');
const loadCaveat = createGoogleFontLoader('Caveat');
const loadComicNeue = createGoogleFontLoader('ComicNeue');
const loadHandlee = createGoogleFontLoader('Handlee');
const loadShadowsIntoLight = createGoogleFontLoader('ShadowsIntoLight');
const loadSchoolbell = createGoogleFontLoader('Schoolbell');
const loadIndieFlower = createGoogleFontLoader('IndieFlower');
const loadComicRelief = createGoogleFontLoader('ComicRelief');
const loadGochiHand = createGoogleFontLoader('GochiHand');
const loadKalam = createGoogleFontLoader('Kalam');
const loadArchitectsDaughter = createGoogleFontLoader('ArchitectsDaughter');
const loadJakarta = createGoogleFontLoader('PlusJakartaSans');

import React, { useMemo } from 'react';
import { interpolate, spring, useCurrentFrame, useVideoConfig } from '@/services/engine/runtime';
import { Whiteboard2DIcon } from '@/video-components/shared/graphics/Whiteboard2DIcon';
import { WhiteboardHand } from '@/video-components/shared/graphics/WhiteboardHand';
import { WhiteboardFlowArrow } from '@/video-components/shared/graphics/WhiteboardFlowArrow';
import type { WhiteboardScene, WhiteboardExplanationLine } from '@/services/ai/whiteboardPlanner';
import { useVideoVisualTheme } from '../theme/VideoVisualTheme';
import type { VideoVisualTheme } from '@/services/design/visualDesignSystem';

const { fontFamily: BALSAMIQ_FONT } = loadBalsamiqSans();
const { fontFamily: PERMANENT_MARKER_FONT } = loadPermanentMarker();
const { fontFamily: CAVEAT_FONT } = loadCaveat();
const { fontFamily: COMIC_NEUE_FONT } = loadComicNeue();
const { fontFamily: HANDLEE_FONT } = loadHandlee();
const { fontFamily: SHADOWS_FONT } = loadShadowsIntoLight();
const { fontFamily: SCHOOLBELL_FONT } = loadSchoolbell();
const { fontFamily: INDIE_FLOWER_FONT } = loadIndieFlower();
const { fontFamily: COMIC_RELIEF_FONT } = loadComicRelief();
const { fontFamily: GOCHI_HAND_FONT } = loadGochiHand();
const { fontFamily: KALAM_FONT } = loadKalam();
const { fontFamily: ARCHITECT_FONT } = loadArchitectsDaughter();
const { fontFamily: JAKARTA_FONT } = loadJakarta();

const FONT_SANS = `${JAKARTA_FONT}, system-ui, sans-serif`;

export const getWhiteboardFont = (personality: string = 'balsamiq') => {
  switch (personality) {
    case 'balsamiq':
      return `${BALSAMIQ_FONT}, 'Balsamiq Sans', cursive, sans-serif`;
    case 'permanent':
    case 'permanent-marker':
      return `${PERMANENT_MARKER_FONT}, 'Permanent Marker', cursive, sans-serif`;
    case 'kids-hand':
    case 'gochi-hand':
      return `${GOCHI_HAND_FONT}, 'Gochi Hand', cursive, sans-serif`;
    case 'comic-neue':
      return `${COMIC_NEUE_FONT}, 'Comic Neue', cursive, sans-serif`;
    case 'caveat':
    case 'casual':
      return `${CAVEAT_FONT}, 'Caveat', cursive, sans-serif`;
    case 'shadows':
    case 'shadows-into-light':
      return `${SHADOWS_FONT}, 'Shadows Into Light', cursive, sans-serif`;
    case 'schoolbell':
      return `${SCHOOLBELL_FONT}, 'Schoolbell', cursive, sans-serif`;
    case 'handlee':
      return `${HANDLEE_FONT}, 'Handlee', cursive, sans-serif`;
    case 'indie':
    case 'indie-flower':
      return `${INDIE_FLOWER_FONT}, 'Indie Flower', cursive, sans-serif`;
    case 'comic-relief':
      return `${COMIC_RELIEF_FONT}, 'Comic Relief', cursive, sans-serif`;
    case 'clean':
      return `${JAKARTA_FONT}, system-ui, sans-serif`;
    case 'architect':
      return `${ARCHITECT_FONT}, 'Architects Daughter', cursive, sans-serif`;
    case 'marker':
    case 'kalam':
      return `${KALAM_FONT}, 'Kalam', cursive, sans-serif`;
    default:
      return `${BALSAMIQ_FONT}, 'Balsamiq Sans', cursive, sans-serif`;
  }
};

export interface DynamicWhiteboardSceneDirectorProps {
  scenes: WhiteboardScene[];
  showHand?: boolean;
  handStyle?: string;
  markerColor?: string;
  fontPersonality?: string;
  visualTheme?: string | Partial<VideoVisualTheme>;
}

/**
 * DynamicWhiteboardSceneDirector
 * Implements the 9:16 Vertical Archetype Layout Engine:
 * - Maps each 5-10s beat to a dedicated, dynamically chosen archetype.
 * - Enforces the 9:16 mobile safe area (x: 40-1040, y: 120-1500, bottom 20% clear for captions).
 * - Animates vector marker strokes and tracks pen tip coordinates with WhiteboardHand.
 * - Supports 12 archetypes: hero_center, keyword_slam, split_comparison, stat_callout, step_ladder, hub_spoke, etc.
 */

// Infinite Whiteboard Canvas Coordinates (Smooth camera pan & zoom between scenes)
const CANVAS_WAYPOINTS = [
  { x: 0, y: 0, zoom: 1.00 },        // Scene 0: Hook / Intro
  { x: 80, y: -45, zoom: 0.98 },     // Scene 1: Glide down-right
  { x: -90, y: 60, zoom: 1.04 },     // Scene 2: Glide left
  { x: 0, y: 90, zoom: 0.96 },       // Scene 3: Glide down
  { x: 100, y: 70, zoom: 1.02 },     // Scene 4: Diagonal
  { x: 0, y: 0, zoom: 1.08 },        // Scene 5: Zoom in on stat callout
  { x: -110, y: -50, zoom: 0.97 },   // Scene 6: Breakthrough launch
  { x: 90, y: 0, zoom: 1.00 },       // Scene 7: Step ladder
  { x: -70, y: 80, zoom: 1.03 },     // Scene 8: Split comparison
  { x: 0, y: 0, zoom: 1.00 },        // Scene 9: Final victory
];

export const DynamicWhiteboardSceneDirector: React.FC<DynamicWhiteboardSceneDirectorProps> = ({
  scenes = [],
  showHand = true,
  handStyle = 'classic',
  markerColor = 'auto',
  fontPersonality = 'marker',
  visualTheme,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const currentTime = frame / fps;
  const theme = useVideoVisualTheme();

  // 1. Identify active scene
  const safeScenes = Array.isArray(scenes) ? scenes : [];
  const activeSceneIndex = useMemo(() => {
    if (!safeScenes.length) return 0;
    const idx = safeScenes.findIndex(s => currentTime >= s.startTime && currentTime < s.endTime);
    if (idx !== -1) return idx;
    if (currentTime >= safeScenes[safeScenes.length - 1].endTime) return safeScenes.length - 1;
    return 0;
  }, [safeScenes, currentTime]);

  const scene = safeScenes[activeSceneIndex] || safeScenes[0];
  if (!scene) return null;

  // Scene relative timing
  const sceneStartFrame = Math.round(scene.startTime * fps);
  const sceneDurationFrames = Math.max(1, Math.round(scene.duration * fps));
  const sceneLocalFrame = Math.max(0, frame - sceneStartFrame);
  const sceneProgress = Math.min(1, sceneLocalFrame / sceneDurationFrames);

  // Entrance spring
  const entranceSpring = spring({
    frame: sceneLocalFrame,
    fps,
    config: { damping: 16, stiffness: 120, mass: 0.8 },
  });

  // Exit transition for erase_wipe or element_exit
  const exitFrames = Math.round(0.4 * fps);
  const isExiting = sceneLocalFrame > sceneDurationFrames - exitFrames;
  const exitProgress = isExiting
    ? interpolate(sceneLocalFrame, [sceneDurationFrames - exitFrames, sceneDurationFrames], [0, 1], {
        extrapolateLeft: 'clamp',
        extrapolateRight: 'clamp',
      })
    : 0;


  const resolvedMarkerColor = markerColor === 'charcoal' ? '#0F172A'
    : markerColor === 'blue' ? '#2563EB'
    : markerColor === 'crimson' ? '#DC2626'
    : markerColor === 'emerald' ? '#059669'
    : markerColor === 'amber' ? '#D97706'
    : (markerColor && markerColor !== 'auto' ? markerColor : theme?.colors?.primary || '#2563EB');

  const accentColor = resolvedMarkerColor || scene.accentColor || theme?.colors?.accent || '#3B82F6';

  // ── Infinite Canvas Camera Panning & Zooming (SeeKen Canvas Glide) ─────────
  const prevWaypoint = CANVAS_WAYPOINTS[Math.max(0, activeSceneIndex - 1) % CANVAS_WAYPOINTS.length];
  const currWaypoint = CANVAS_WAYPOINTS[activeSceneIndex % CANVAS_WAYPOINTS.length];

  // Camera spring easing for smooth glide across the infinite whiteboard plane
  const cameraSpring = spring({
    frame: sceneLocalFrame,
    fps,
    config: { damping: 18, stiffness: 60, mass: 1.1 },
  });

  const panX = interpolate(cameraSpring, [0, 1], [prevWaypoint.x, currWaypoint.x]);
  const panY = interpolate(cameraSpring, [0, 1], [prevWaypoint.y, currWaypoint.y]);
  const zoom = interpolate(cameraSpring, [0, 1], [prevWaypoint.zoom, currWaypoint.zoom]);


  // Synchronized Hand Motion: exactly follows text writing, underline, explanation lines, and icon sketching
  const handCoords = useMemo(() => {
    const isCenteredTitle = scene.archetype === 'keyword_slam';
    const isSplitStory = scene.archetype === 'split_story';
    const titleY = isCenteredTitle ? 480 : (isSplitStory ? 340 : 210);
    const heroY = isCenteredTitle ? 880 : (isSplitStory ? 860 : (scene.explanationLines?.length ? 940 : 800));

    if (sceneProgress < 0.18) {
      // Phase 1: Hand writes the title text from left to right directly on the letters
      const p = Math.min(1, sceneProgress / 0.16);
      const x = interpolate(p, [0, 1], [160, 780]);
      const y = titleY;
      return { x, y, isDrawing: true, opacity: 1 };
    } else if (sceneProgress < 0.25) {
      // Phase 1b: Hand draws the accent underline below the title
      const p = Math.min(1, (sceneProgress - 0.18) / 0.07);
      const x = interpolate(p, [0, 1], [160, 380]);
      const y = titleY + 45;
      return { x, y, isDrawing: true, opacity: 1 };
    } else if (sceneProgress < 0.42 && scene.explanationLines?.length) {
      // Phase 2: Hand writes the explanation bullet lines
      const p = Math.min(1, (sceneProgress - 0.25) / 0.17);
      const lineIdx = p < 0.5 ? 0 : 1;
      const lineP = (p - lineIdx * 0.5) / 0.5;
      const x = interpolate(lineP, [0, 1], [180, 760]);
      const y = titleY + 95 + lineIdx * 52;
      return { x, y, isDrawing: true, opacity: 1 };
    } else if (sceneProgress < 0.78) {
      // Phase 3: Hand sketches the central illustration stroke-by-stroke & shades colors
      const sketchStart = scene.explanationLines?.length ? 0.42 : 0.28;
      const p = Math.min(1, Math.max(0, (sceneProgress - sketchStart) / (0.78 - sketchStart)));

      if (p < 0.68) {
        // 3a. Line Sketching Phase: Hand leads the black ink outline drawing path
        const outlineP = p / 0.68;
        const strokeWaypoints = [
          { p: 0.00, x: 420, y: heroY - 145 },
          { p: 0.10, x: 540, y: heroY - 170 },
          { p: 0.20, x: 650, y: heroY - 135 },
          { p: 0.30, x: 670, y: heroY - 70 },
          { p: 0.40, x: 410, y: heroY - 60 },
          { p: 0.50, x: 410, y: heroY + 15 },
          { p: 0.60, x: 660, y: heroY + 25 },
          { p: 0.70, x: 650, y: heroY + 95 },
          { p: 0.80, x: 420, y: heroY + 90 },
          { p: 0.90, x: 440, y: heroY + 155 },
          { p: 1.00, x: 640, y: heroY + 155 },
        ];

        let segIdx = 0;
        for (let i = 0; i < strokeWaypoints.length - 1; i++) {
          if (outlineP >= strokeWaypoints[i].p && outlineP <= strokeWaypoints[i + 1].p) {
            segIdx = i;
            break;
          }
        }
        const p0 = strokeWaypoints[segIdx];
        const p1 = strokeWaypoints[segIdx + 1] || p0;
        const segSpan = Math.max(0.001, p1.p - p0.p);
        const segFrac = Math.min(1, Math.max(0, (outlineP - p0.p) / segSpan));
        const x = interpolate(segFrac, [0, 1], [p0.x, p1.x]);
        const y = interpolate(segFrac, [0, 1], [p0.y, p1.y]);
        return { x, y, isDrawing: true, opacity: 1 };
      } else if (p < 0.88) {
        // 3b. Delayed Color Accent Phase: Marker pen does energetic diagonal color shading sweeps
        const colorP = (p - 0.68) / 0.20;
        const colorWaypoints = [
          { p: 0.00, x: 470, y: heroY - 50 },
          { p: 0.25, x: 600, y: heroY - 10 },
          { p: 0.50, x: 480, y: heroY + 30 },
          { p: 0.75, x: 600, y: heroY + 60 },
          { p: 1.00, x: 530, y: heroY + 90 },
        ];
        let segIdx = 0;
        for (let i = 0; i < colorWaypoints.length - 1; i++) {
          if (colorP >= colorWaypoints[i].p && colorP <= colorWaypoints[i + 1].p) {
            segIdx = i;
            break;
          }
        }
        const p0 = colorWaypoints[segIdx];
        const p1 = colorWaypoints[segIdx + 1] || p0;
        const segSpan = Math.max(0.001, p1.p - p0.p);
        const segFrac = Math.min(1, Math.max(0, (colorP - p0.p) / segSpan));
        const x = interpolate(segFrac, [0, 1], [p0.x, p1.x]);
        const y = interpolate(segFrac, [0, 1], [p0.y, p1.y]);
        return { x, y, isDrawing: true, opacity: 1 };
      } else {
        // 3c. Hand lifts off and glides downward
        const exitP = (p - 0.88) / 0.12;
        const x = interpolate(exitP, [0, 1], [530, 720]);
        const y = interpolate(exitP, [0, 1], [heroY + 90, 2200]);
        return { x, y, isDrawing: false, opacity: 1 - exitP * 0.5 };
      }
    } else {
      // Phase 4: Hand stays off-screen while audience reads key principle
      return { x: 720, y: 2200, isDrawing: false, opacity: 0 };
    }
  }, [sceneProgress, scene.archetype, scene.explanationLines]);

  return (
    <div
      style={{
        position: 'absolute',
        inset: 0,
        width: 1080,
        height: 1920,
        overflow: 'hidden',
        pointerEvents: 'none',
      }}
    >
      {/* 0. Infinite Whiteboard Paper Texture with Parallax Dot Grid */}
      <div
        style={{
          position: 'absolute',
          inset: -300,
          backgroundImage: 'radial-gradient(#CBD5E1 2px, transparent 2px)',
          backgroundSize: '40px 40px',
          opacity: 0.38,
          transform: `translate(${panX * 0.3}px, ${panY * 0.3}px)`,
          pointerEvents: 'none',
        }}
      />

      {/* Infinite Canvas Camera Viewport: Glides & Zooms smoothly between scenes */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          width: 1080,
          height: 1920,
          transform: `translate(${panX}px, ${panY}px) scale(${zoom})`,
          transformOrigin: '540px 960px',
        }}
      >
        {/* 9:16 Safe Area Stage Container */}
      <div
        style={{
          position: 'absolute',
          top: 140,
          left: 60,
          right: 60,
          bottom: 380, // Leaves bottom 20% safe for subtitles & platform UI
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'space-between',
          opacity: 1 - exitProgress,
          transform: `scale(${interpolate(entranceSpring, [0, 1], [0.94, 1])})`,
          transition: 'all 0.1s ease-out',
        }}
      >
        {/* Render Specific Archetype with live writing & drawing reveals */}
        {renderArchetypeContent(scene, sceneLocalFrame, fps, accentColor, sceneProgress, fontPersonality)}
      </div>

      {/* Real Photorealistic Hand Holding Marker */}
      {showHand && (
        <WhiteboardHand
          targetX={handCoords.x}
          targetY={handCoords.y}
          isDrawing={handCoords.isDrawing}
          opacity={handCoords.opacity}
          scale={1.25}
        />
      )}


      </div>

      {/* Erase Wipe Transition Overlay */}
      {scene.transition === 'erase_wipe' && exitProgress > 0 && (
        <div
          style={{
            position: 'absolute',
            top: 0,
            bottom: 0,
            left: 0,
            width: `${exitProgress * 100}%`,
            background: 'linear-gradient(90deg, rgba(241,245,249,0.98) 85%, rgba(241,245,249,0) 100%)',
            borderRight: '6px dashed #94A3B8',
            zIndex: 40,
          }}
        />
      )}
    </div>
  );
};

// ─────────────────────────────────────────────────────────────────────────────
// ARCHETYPE RENDERERS (Clean Named Slots & Responsive 9:16 Flow)
// ─────────────────────────────────────────────────────────────────────────────

function renderHighlightedText(line: WhiteboardExplanationLine) {
  if (!line.highlightWord || !line.text.toLowerCase().includes(line.highlightWord.toLowerCase())) {
    return <span>{line.text}</span>;
  }
  const escaped = line.highlightWord.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const parts = line.text.split(new RegExp(`(${escaped})`, 'gi'));
  return (
    <>
      {parts.map((part, pIdx) => {
        const isMatch = part.toLowerCase() === line.highlightWord!.toLowerCase();
        if (isMatch) {
          return (
            <span
              key={pIdx}
              style={{
                color: line.highlightColor || '#DC2626',
                fontWeight: 900,
                textDecoration: 'underline',
                textDecorationThickness: '3px',
                textUnderlineOffset: '6px',
                textDecorationColor: line.highlightColor || '#DC2626',
              }}
            >
              {part}
            </span>
          );
        }
        return <span key={pIdx}>{part}</span>;
      })}
    </>
  );
}

function renderSceneTopHeader(
  scene: WhiteboardScene,
  activeHandwritingFont: string,
  accentColor: string,
  titleWriteProgress: number,
  underlineProgress: number
) {
  return (
    <div className="w-full text-center px-4 flex flex-col items-center">
      {/* Scene Timing Tag: e.g. SCENE 1 (0:00 - 0:04) */}
      <div
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: 8,
          padding: '6px 18px',
          borderRadius: 999,
          backgroundColor: '#FFFFFF',
          border: '2px solid #E2E8F0',
          fontFamily: activeHandwritingFont,
          fontSize: 22,
          fontWeight: 700,
          color: '#64748B',
          marginBottom: 10,
          boxShadow: '0 2px 8px rgba(0,0,0,0.04)',
        }}
      >
        <span>📍</span>
        <span>{scene.timeLabel || `SCENE ${scene.sceneIndex + 1}`}</span>
      </div>

      {/* Main Punchy Headline with Live Writing Clip Path */}
      <div
        style={{
          fontFamily: activeHandwritingFont,
          fontSize: 58,
          fontWeight: 800,
          color: '#0F172A',
          lineHeight: 1.15,
          clipPath: `inset(0 ${(1 - titleWriteProgress) * 100}% 0 0)`,
          display: 'inline-block',
        }}
      >
        {scene.headline}
      </div>
      <div
        style={{
          height: 4,
          width: 140 * underlineProgress,
          backgroundColor: accentColor,
          margin: '10px auto 0',
          borderRadius: 2,
          opacity: underlineProgress > 0 ? 1 : 0,
        }}
      />
    </div>
  );
}

function renderExplanationBlock(
  explanationLines: WhiteboardExplanationLine[] | undefined,
  activeHandwritingFont: string,
  accentColor: string,
  revealProgress: number
) {
  if (!explanationLines || explanationLines.length === 0) return null;

  return (
    <div
      style={{
        width: '100%',
        maxWidth: 880,
        backgroundColor: '#FFFFFF',
        border: '2.5px solid #E2E8F0',
        borderRadius: 22,
        padding: '18px 26px',
        boxShadow: '0 6px 20px -4px rgba(15,23,42,0.06)',
        opacity: revealProgress,
        transform: `translateY(${(1 - revealProgress) * 16}px)`,
        display: 'flex',
        flexDirection: 'column',
        gap: 12,
      }}
    >
      {explanationLines.map((line, idx) => {
        const lineReveal = Math.min(1, Math.max(0, (revealProgress - idx * 0.25) / 0.5));
        return (
          <div
            key={idx}
            style={{
              display: 'flex',
              alignItems: 'flex-start',
              gap: 14,
              opacity: lineReveal,
              transform: `translateX(${(1 - lineReveal) * 20}px)`,
            }}
          >
            <span
              style={{
                fontFamily: activeHandwritingFont,
                fontSize: 26,
                fontWeight: 900,
                color: line.highlightColor || accentColor,
                lineHeight: 1.3,
                flexShrink: 0,
              }}
            >
              ✓
            </span>
            <div
              style={{
                fontFamily: activeHandwritingFont,
                fontSize: 30,
                fontWeight: 700,
                color: '#1E293B',
                lineHeight: 1.35,
              }}
            >
              {renderHighlightedText(line)}
            </div>
          </div>
        );
      })}
    </div>
  );
}

function renderArchetypeContent(
  scene: WhiteboardScene,
  localFrame: number,
  fps: number,
  accentColor: string,
  sceneProgress: number = 0,
  fontPersonality: string = 'marker'
) {
  const activeHandwritingFont = getWhiteboardFont(fontPersonality);
  const { archetype, headline, heroVisual, supportingItems, statData, comparisonData } = scene;

  // Progressive Writing & Drawing Timing
  const titleWriteProgress = Math.min(1, Math.max(0, sceneProgress / 0.24));
  const underlineProgress = Math.min(1, Math.max(0, (sceneProgress - 0.26) / 0.08));
  const textRevealProgress = Math.min(1, Math.max(0, (sceneProgress - 0.22) / 0.22));
  const heroDrawProgress = Math.min(1, Math.max(0, (sceneProgress - 0.34) / 0.38));
  const bottomRevealProgress = Math.min(1, Math.max(0, (sceneProgress - 0.72) / 0.15));

  // 0. SPLIT STORY (The Exact Master Blueprint from Section 6 of Teacher Reference)
  if (archetype === 'split_story') {
    return (
      <div className="w-full h-full flex flex-col justify-between py-5 px-3">
        {/* Step Timing & Stage Header: e.g. STEP 1 (0:00 - 0:02) */}
        <div className="w-full flex items-center justify-between px-2 pb-2 border-b-2 border-slate-200">
          <div
            style={{
              fontFamily: activeHandwritingFont,
              fontSize: 28,
              fontWeight: 800,
              color: '#0F172A',
              display: 'flex',
              alignItems: 'center',
              gap: 10,
            }}
          >
            <span style={{ color: accentColor }}>✦</span>
            <span>{scene.timeLabel || `STEP ${scene.sceneIndex + 1}`}</span>
          </div>
          <span
            style={{
              fontFamily: activeHandwritingFont,
              fontSize: 22,
              fontWeight: 700,
              color: '#64748B',
            }}
          >
            {scene.visualIntent?.role ? scene.visualIntent.role.toUpperCase() : 'STORY FLOW'}
          </span>
        </div>

        {/* Master Whiteboard Frame (Matching the clean bordered box in Section 6) */}
        <div
          style={{
            flex: 1,
            margin: '20px 0',
            backgroundColor: '#FFFFFF',
            borderRadius: 28,
            border: '2.5px solid #E2E8F0',
            padding: '28px 24px',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            boxShadow: '0 8px 30px -8px rgba(15,23,42,0.06)',
            position: 'relative',
          }}
        >
          {/* Top/Left Header Text: Big, Short, Punchy with Underlines (Natural Left-to-Right Writing) */}
          <div className="w-full flex flex-col items-start text-left">
            <div
              style={{
                fontFamily: activeHandwritingFont,
                fontSize: 56,
                fontWeight: 900,
                color: '#0F172A',
                lineHeight: 1.15,
                clipPath: `inset(0 ${(1 - titleWriteProgress) * 100}% 0 0)`,
                textTransform: 'uppercase',
                letterSpacing: '-0.02em',
              }}
            >
              {headline.split(' ').map((word, wIdx) => {
                const isHighlight = wIdx === headline.split(' ').length - 1 || word.length > 5;
                return (
                  <span
                    key={wIdx}
                    style={{
                      color: isHighlight ? (wIdx % 2 === 0 ? '#1E40AF' : '#DC2626') : '#0F172A',
                    }}
                  >
                    {word}{' '}
                  </span>
                );
              })}
            </div>
            <div
              style={{
                height: 5,
                width: 220 * underlineProgress,
                backgroundColor: accentColor || '#1E40AF',
                margin: '10px 0 0 0',
                borderRadius: 3,
                opacity: underlineProgress > 0 ? 1 : 0,
              }}
            />
          </div>

          {/* Central Section: The Dedicated Hand-Drawn Vector Illustration */}
          <div className="relative flex items-center justify-center my-auto">
            <Whiteboard2DIcon
              type={heroVisual.drawingId}
              size={420}
              drawProgress={heroDrawProgress}
              animated={false}
            />
          </div>

          {/* Bottom Explanatory Strip: Short & Clear */}
          {scene.explanationLines && scene.explanationLines.length > 0 && (
            <div className="w-full pt-3 border-t border-slate-100 flex items-center justify-between">
              <span
                style={{
                  fontFamily: activeHandwritingFont,
                  fontSize: 26,
                  fontWeight: 700,
                  color: '#334155',
                }}
              >
                {scene.explanationLines[0]?.text}
              </span>
              {scene.explanationLines[0]?.highlightWord && (
                <span
                  style={{
                    fontFamily: activeHandwritingFont,
                    fontSize: 24,
                    fontWeight: 900,
                    color: scene.explanationLines[0].highlightColor || '#DC2626',
                    textDecoration: 'underline',
                    textDecorationThickness: '3px',
                    textUnderlineOffset: '5px',
                  }}
                >
                  {scene.explanationLines[0].highlightWord}
                </span>
              )}
            </div>
          )}
        </div>

        {/* Step Indicator Footer */}
        <div className="text-center">
          <span
            style={{
              fontFamily: activeHandwritingFont,
              fontSize: 22,
              fontWeight: 700,
              color: '#94A3B8',
            }}
          >
            Step {scene.sceneIndex + 1} • Hand-Drawn Whiteboard Story Flow
          </span>
        </div>
      </div>
    );
  }

  // 1. HERO CENTER (The Master Text + Draw Explainer Layout)
  if (archetype === 'hero_center') {
    return (
      <div className="w-full h-full flex flex-col items-center justify-between py-4">
        {/* Top Headline Slot with Live Writing Reveal & Scene Timing */}
        {renderSceneTopHeader(scene, activeHandwritingFont, accentColor, titleWriteProgress, underlineProgress)}

        {/* Explanatory Points (Text Section with Highlights & Underlines) */}
        {scene.explanationLines && scene.explanationLines.length > 0 ? (
          <div className="w-full px-2 my-2">
            {renderExplanationBlock(scene.explanationLines, activeHandwritingFont, accentColor, textRevealProgress)}
          </div>
        ) : null}

        {/* Center Hero Illustration with Live Stroke-by-Stroke Reveal & Delayed Color Fill */}
        <div className="relative flex items-center justify-center my-auto">
          <Whiteboard2DIcon
            type={heroVisual.drawingId}
            size={scene.explanationLines?.length ? 360 : 420}
            drawProgress={heroDrawProgress}
            animated={false}
          />
        </div>

        {/* Bottom Key Takeaway Badge */}
        <div
          style={{
            fontFamily: activeHandwritingFont,
            fontSize: 32,
            fontWeight: 800,
            color: '#1E293B',
            backgroundColor: '#FFFFFF',
            border: `3px solid ${accentColor}`,
            borderRadius: 24,
            padding: '16px 36px',
            boxShadow: '0 8px 24px -6px rgba(0,0,0,0.08)',
            opacity: bottomRevealProgress,
            transform: `scale(${0.9 + bottomRevealProgress * 0.1})`,
            transition: 'all 0.15s ease-out',
          }}
        >
          {heroVisual.label || 'Master Principle'}
        </div>
      </div>
    );
  }

  // 2. KEYWORD SLAM
  if (archetype === 'keyword_slam') {
    return (
      <div className="w-full h-full flex flex-col items-center justify-center gap-8">
        <div
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 8,
            padding: '6px 18px',
            borderRadius: 999,
            backgroundColor: '#FFFFFF',
            border: '2px solid #E2E8F0',
            fontFamily: activeHandwritingFont,
            fontSize: 22,
            fontWeight: 700,
            color: '#64748B',
            boxShadow: '0 2px 8px rgba(0,0,0,0.04)',
          }}
        >
          <span>📍</span>
          <span>{scene.timeLabel || `SCENE ${scene.sceneIndex + 1}`}</span>
        </div>
        <div
          style={{
            fontFamily: activeHandwritingFont,
            fontSize: 92,
            fontWeight: 900,
            color: '#0F172A',
            letterSpacing: '-0.04em',
            textAlign: 'center',
            lineHeight: 1.05,
            clipPath: `inset(0 ${(1 - titleWriteProgress) * 100}% 0 0)`,
          }}
        >
          <span style={{ color: accentColor }}>{headline.split(' ')[0]}</span>{' '}
          {headline.split(' ').slice(1).join(' ')}
        </div>

        <div className="flex items-center justify-center">
          <Whiteboard2DIcon
            type={heroVisual.drawingId}
            size={360}
            drawProgress={heroDrawProgress}
            animated={false}
          />
        </div>

        <div
          style={{
            fontFamily: activeHandwritingFont,
            fontSize: 40,
            fontWeight: 600,
            color: '#64748B',
            textAlign: 'center',
            opacity: bottomRevealProgress,
          }}
        >
          Pay close attention here ✍️
        </div>
      </div>
    );
  }

  // 3. VERTICAL SPLIT COMPARISON
  if (archetype === 'split_comparison') {
    return (
      <div className="w-full h-full flex flex-col justify-between py-4">
        {/* Top Headline + Scene Timing */}
        <div className="w-full text-center flex flex-col items-center">
          <div
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 8,
              padding: '6px 18px',
              borderRadius: 999,
              backgroundColor: '#FFFFFF',
              border: '2px solid #E2E8F0',
              fontFamily: activeHandwritingFont,
              fontSize: 22,
              fontWeight: 700,
              color: '#64748B',
              marginBottom: 10,
              boxShadow: '0 2px 8px rgba(0,0,0,0.04)',
            }}
          >
            <span>📍</span>
            <span>{scene.timeLabel || `SCENE ${scene.sceneIndex + 1}`}</span>
          </div>
          <div
            style={{
              fontFamily: activeHandwritingFont,
              fontSize: 56,
              fontWeight: 700,
              color: '#0F172A',
              textAlign: 'center',
            }}
          >
            {headline}
          </div>
        </div>

        {/* Comparison Cards Stage */}
        <div className="flex-1 flex flex-col justify-center gap-6 my-auto">
          {/* Top Card: Left / Traditional / Problem */}
          <div
            style={{
              backgroundColor: '#FFFFFF',
              border: '3px solid #EF4444',
              borderRadius: 24,
              padding: '24px 32px',
              display: 'flex',
              alignItems: 'center',
              gap: 24,
              boxShadow: '0 8px 20px -6px rgba(239,68,68,0.15)',
            }}
          >
            <div
              style={{
                width: 56,
                height: 56,
                borderRadius: 16,
                backgroundColor: '#FEE2E2',
                color: '#DC2626',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: 32,
                fontWeight: 900,
              }}
            >
              ✕
            </div>
            <div>
              <div style={{ fontFamily: activeHandwritingFont, fontSize: 26, fontWeight: 700, color: '#991B1B' }}>
                {comparisonData?.leftTitle || 'Without System'}
              </div>
              <div style={{ fontFamily: activeHandwritingFont, fontSize: 36, fontWeight: 700, color: '#0F172A' }}>
                {comparisonData?.leftItem || 'Slow, confusing, manual work'}
              </div>
            </div>
          </div>

          {/* Central VS Badge */}
          <div className="flex items-center justify-center">
            <span
              style={{
                fontFamily: activeHandwritingFont,
                fontSize: 24,
                fontWeight: 900,
                color: '#FFFFFF',
                backgroundColor: '#0F172A',
                padding: '8px 24px',
                borderRadius: 999,
                letterSpacing: 2,
              }}
            >
              VS
            </span>
          </div>

          {/* Bottom Card: Right / Modern / Solution */}
          <div
            style={{
              backgroundColor: '#FFFFFF',
              border: `3px solid ${accentColor}`,
              borderRadius: 24,
              padding: '24px 32px',
              display: 'flex',
              alignItems: 'center',
              gap: 24,
              boxShadow: `0 8px 24px -6px ${accentColor}33`,
            }}
          >
            <div
              style={{
                width: 56,
                height: 56,
                borderRadius: 16,
                backgroundColor: `${accentColor}1A`,
                color: accentColor,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: 32,
                fontWeight: 900,
              }}
            >
              ✓
            </div>
            <div>
              <div style={{ fontFamily: activeHandwritingFont, fontSize: 26, fontWeight: 700, color: accentColor }}>
                {comparisonData?.rightTitle || 'With Smart Automation'}
              </div>
              <div style={{ fontFamily: activeHandwritingFont, fontSize: 36, fontWeight: 700, color: '#0F172A' }}>
                {comparisonData?.rightItem || 'Instant execution, maximum output'}
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // 4. STAT CALLOUT
  if (archetype === 'stat_callout') {
    const statSpring = spring({
      frame: localFrame,
      fps,
      config: { damping: 14, stiffness: 140 },
    });

    return (
      <div className="w-full h-full flex flex-col items-center justify-between py-8">
        <div className="w-full text-center flex flex-col items-center">
          <div
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 8,
              padding: '6px 18px',
              borderRadius: 999,
              backgroundColor: '#FFFFFF',
              border: '2px solid #E2E8F0',
              fontFamily: activeHandwritingFont,
              fontSize: 22,
              fontWeight: 700,
              color: '#64748B',
              marginBottom: 10,
              boxShadow: '0 2px 8px rgba(0,0,0,0.04)',
            }}
          >
            <span>📍</span>
            <span>{scene.timeLabel || `SCENE ${scene.sceneIndex + 1}`}</span>
          </div>
          <div
            style={{
              fontFamily: activeHandwritingFont,
              fontSize: 60,
              fontWeight: 700,
              color: '#0F172A',
              textAlign: 'center',
            }}
          >
            {headline}
          </div>
        </div>

        {/* Big Number Circle */}
        <div
          style={{
            width: 480,
            height: 480,
            borderRadius: '50%',
            border: `6px dashed ${accentColor}`,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            backgroundColor: '#FFFFFF',
            boxShadow: '0 12px 32px -8px rgba(0,0,0,0.1)',
            transform: `scale(${statSpring})`,
            margin: 'auto 0',
          }}
        >
          <div
            style={{
              fontFamily: activeHandwritingFont,
              fontSize: 120,
              fontWeight: 900,
              color: accentColor,
              lineHeight: 1,
            }}
          >
            {statData?.number || '85%'}
          </div>
          <div
            style={{
              fontFamily: activeHandwritingFont,
              fontSize: 36,
              fontWeight: 700,
              color: '#475569',
              marginTop: 12,
            }}
          >
            {statData?.metric || 'Measured Impact'}
          </div>
        </div>

        <div
          style={{
            fontFamily: activeHandwritingFont,
            fontSize: 30,
            fontWeight: 700,
            color: '#0F172A',
            backgroundColor: '#FFFFFF',
            border: '2px solid #E2E8F0',
            borderRadius: 16,
            padding: '16px 32px',
          }}
        >
          📌 {statData?.context || 'Statistically proven result'}
        </div>
      </div>
    );
  }

  // 5. STEP LADDER / VERTICAL TIMELINE
  if (archetype === 'step_ladder') {
    const steps = [
      { num: '1', title: 'Start with clear focus', desc: 'Identify the exact lever' },
      { num: '2', title: 'Eliminate friction', desc: 'Remove redundant steps' },
      { num: '3', title: 'Automate & scale', desc: 'Let systems do the heavy lifting' },
    ];

    return (
      <div className="w-full h-full flex flex-col justify-between py-6">
        <div className="w-full text-center flex flex-col items-center">
          <div
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 8,
              padding: '6px 18px',
              borderRadius: 999,
              backgroundColor: '#FFFFFF',
              border: '2px solid #E2E8F0',
              fontFamily: activeHandwritingFont,
              fontSize: 22,
              fontWeight: 700,
              color: '#64748B',
              marginBottom: 10,
              boxShadow: '0 2px 8px rgba(0,0,0,0.04)',
            }}
          >
            <span>📍</span>
            <span>{scene.timeLabel || `SCENE ${scene.sceneIndex + 1}`}</span>
          </div>
          <div
            style={{
              fontFamily: activeHandwritingFont,
              fontSize: 60,
              fontWeight: 700,
              color: '#0F172A',
              textAlign: 'center',
            }}
          >
            {headline}
          </div>
        </div>

        <div className="flex-1 flex flex-col justify-center gap-8 my-auto px-6">
          {steps.map((step, idx) => {
            const stepSpring = spring({
              frame: Math.max(0, localFrame - idx * 10),
              fps,
              config: { damping: 14, stiffness: 120 },
            });

            const arrowProgress = Math.min(1, Math.max(0, (localFrame - (idx - 1) * 12) / 14));

            return (
              <React.Fragment key={step.num}>
                {idx > 0 && (
                  <div className="flex justify-center my-[-10px] z-10">
                    <WhiteboardFlowArrow
                      direction="down"
                      drawProgress={arrowProgress}
                      color={accentColor}
                      width={48}
                      height={48}
                      label={idx === 1 ? 'Action ➔' : 'Result ➔'}
                      fontFamily={activeHandwritingFont}
                    />
                  </div>
                )}
                <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 24,
                  backgroundColor: '#FFFFFF',
                  border: `2px solid ${idx === 1 ? accentColor : '#CBD5E1'}`,
                  borderRadius: 20,
                  padding: '20px 24px',
                  boxShadow: '0 6px 18px -4px rgba(0,0,0,0.06)',
                  transform: `translateX(${(1 - stepSpring) * 60}px)`,
                  opacity: stepSpring,
                }}
              >
                <div
                  style={{
                    width: 52,
                    height: 52,
                    borderRadius: '50%',
                    backgroundColor: idx === 1 ? accentColor : '#0F172A',
                    color: '#FFFFFF',
                    fontFamily: activeHandwritingFont,
                    fontSize: 26,
                    fontWeight: 900,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexShrink: 0,
                  }}
                >
                  {step.num}
                </div>
                <div>
                  <div style={{ fontFamily: activeHandwritingFont, fontSize: 28, fontWeight: 800, color: '#0F172A' }}>
                    {step.title}
                  </div>
                  <div style={{ fontFamily: activeHandwritingFont, fontSize: 26, color: '#64748B' }}>
                    {step.desc}
                  </div>
                </div>
              </div>
              </React.Fragment>
            );
          })}
        </div>
      </div>
    );
  }

  // 6. HUB AND SPOKE (Default Fallback)
  return (
    <div className="w-full h-full flex flex-col items-center justify-between py-6">
      <div className="w-full text-center flex flex-col items-center">
        <div
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 8,
            padding: '6px 18px',
            borderRadius: 999,
            backgroundColor: '#FFFFFF',
            border: '2px solid #E2E8F0',
            fontFamily: activeHandwritingFont,
            fontSize: 22,
            fontWeight: 700,
            color: '#64748B',
            marginBottom: 10,
            boxShadow: '0 2px 8px rgba(0,0,0,0.04)',
          }}
        >
          <span>📍</span>
          <span>{scene.timeLabel || `SCENE ${scene.sceneIndex + 1}`}</span>
        </div>
        <div
          style={{
            fontFamily: activeHandwritingFont,
            fontSize: 60,
            fontWeight: 700,
            color: '#0F172A',
            textAlign: 'center',
          }}
        >
          {headline}
        </div>
      </div>

      {/* Central Hub with Progressive Stroke Reveal */}
      <div className="relative flex items-center justify-center my-auto">
        <Whiteboard2DIcon
          type={heroVisual.drawingId}
          size={380}
          drawProgress={heroDrawProgress}
          animated={false}
        />
      </div>

      {/* Connecting Flow Arrows from Central Hub to Spokes */}
      <div className="w-full flex justify-around px-12 my-[-8px] z-10">
        <WhiteboardFlowArrow
          direction="curved_down"
          drawProgress={heroDrawProgress}
          color={accentColor}
          width={68}
          height={56}
          label="Idea ➔"
          fontFamily={activeHandwritingFont}
        />
        <WhiteboardFlowArrow
          direction="down"
          drawProgress={heroDrawProgress}
          color="#0F172A"
          width={68}
          height={56}
          label="Execute ➔"
          fontFamily={activeHandwritingFont}
        />
      </div>

      {/* Spoke Badges */}
      <div className="w-full grid grid-cols-2 gap-4 px-4">
        {(supportingItems || [
          { id: '1', text: 'Action 1' },
          { id: '2', text: 'Action 2' },
        ]).slice(0, 2).map((item, idx) => (
          <div
            key={item.id}
            style={{
              backgroundColor: '#FFFFFF',
              border: `2px solid ${idx === 0 ? accentColor : '#CBD5E1'}`,
              borderRadius: 16,
              padding: '16px 20px',
              fontFamily: activeHandwritingFont,
              fontSize: 24,
              fontWeight: 800,
              color: '#0F172A',
              textAlign: 'center',
              boxShadow: '0 4px 12px -2px rgba(0,0,0,0.06)',
            }}
          >
            {item.text}
          </div>
        ))}
      </div>
    </div>
  );
}

```

### File: `VideoTypes/WHITEBOARD_VIDEO/WhiteboardStoryInfographic.tsx` (619 lines)

```tsx
import { createGoogleFontLoader } from '@/services/engine/google-fonts';
const loadKalam = createGoogleFontLoader('Kalam');
const loadJakarta = createGoogleFontLoader('PlusJakartaSans');

import React, { useMemo } from 'react';
import { interpolate, spring, useCurrentFrame, useVideoConfig } from '@/services/engine/runtime';
import { Whiteboard2DIcon } from '@/video-components/shared/graphics/Whiteboard2DIcon';
import { WhiteboardHand } from '@/video-components/shared/graphics/WhiteboardHand';

const { fontFamily: KALAM_FONT } = loadKalam();
const { fontFamily: JAKARTA_FONT } = loadJakarta();

const FONT_HANDWRITING = `${KALAM_FONT}, 'Kalam', 'Caveat', cursive, sans-serif`;
const FONT_SANS = `${JAKARTA_FONT}, system-ui, sans-serif`;

export interface InfographicBracketItem {
  label: string;
  icon: 'medical_emergency' | 'car_repairs' | 'graduation_cap' | string;
}

export interface InfographicBottomCard {
  label: string;
  icon: 'emergency_siren' | 'wealth_plant' | 'target_bullseye' | 'character_happy' | string;
}

export interface WhiteboardStoryInfographicProps {
  titlePrefix?: string;
  titleAccent?: string;
  thoughtText?: string;
  bracketHeader?: string;
  bracketItems?: InfographicBracketItem[];
  centerStatement?: string;
  heroLabel?: string;
  heroType?: string;
  sideNote?: string;
  bottomSubhead?: string;
  bottomCards?: InfographicBottomCard[];
  showHand?: boolean;
}

/**
 * WhiteboardStoryInfographic — Authentic 2D Whiteboard Explainer Scene.
 * Replicates the complete top-to-bottom educational storyboard from reference:
 * - Playful marker title with accent spark dashes
 * - 2D Thinking Character with thought bubble & curly bracket breakdown
 * - Central hero illustration with glowing coins/rays and side note
 * - 4-column bottom takeaway cards with hand-drawn downward arrows
 * - Hand holding marker pen actively tracing items across the whiteboard
 */
export const WhiteboardStoryInfographic: React.FC<WhiteboardStoryInfographicProps> = ({
  titlePrefix = 'Why You Should',
  titleAccent = 'Save Money?',
  thoughtText = 'What if I need money later?',
  bracketHeader = 'Life has uncertainties...',
  bracketItems = [
    { label: 'Medical emergencies', icon: 'medical_emergency' },
    { label: 'Car repairs', icon: 'car_repairs' },
    { label: 'Future house & goals', icon: 'future_house' },
  ],
  centerStatement = 'Saving money helps you be prepared.',
  heroLabel = 'SAVINGS',
  heroType = 'savings_jar',
  sideNote = 'It gives you freedom and peace of mind.',
  bottomSubhead = 'Small steps today... Big benefits tomorrow.',
  bottomCards = [
    { label: 'Handle emergencies', icon: 'emergency_siren' },
    { label: 'Grow your wealth', icon: 'wealth_plant' },
    { label: 'Achieve your goals', icon: 'target_bullseye' },
    { label: 'Less stress', icon: 'character_happy' },
  ],
  showHand = true,
}) => {
  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();

  // ── Scene Timeline Frame Anchors ──────────────────────────────────────────
  // Calibrated across the scene lifecycle so each beat draws progressively
  const titleFrame = Math.round(0.15 * fps);
  const thoughtFrame = Math.round(1.8 * fps);
  const bracketFrame = Math.round(3.6 * fps);
  const centerFrame = Math.round(5.8 * fps);
  const heroFrame = Math.round(7.2 * fps);
  const sideNoteFrame = Math.round(9.0 * fps);
  const bottomSubheadFrame = Math.round(10.8 * fps);
  const bottomCardsFrame = Math.round(12.5 * fps);

  // ── Dynamic Hand Tracking Coordinates ─────────────────────────────────────
  // Tracks where the pen tip should be during each drawing phase
  const handState = useMemo(() => {
    if (frame < thoughtFrame) {
      // Drawing top title
      return { x: 740, y: 155, isDrawing: true };
    } else if (frame < bracketFrame) {
      // Drawing thinking character & thought bubble
      return { x: 420, y: 350, isDrawing: true };
    } else if (frame < centerFrame) {
      // Drawing right curly bracket & list items
      const itemProgress = (frame - bracketFrame) / (centerFrame - bracketFrame);
      const targetY = 380 + itemProgress * 220;
      return { x: 880, y: targetY, isDrawing: true };
    } else if (frame < heroFrame) {
      // Drawing center statement
      return { x: 620, y: 680, isDrawing: true };
    } else if (frame < sideNoteFrame) {
      // Drawing center hero jar
      return { x: 570, y: 1040, isDrawing: true };
    } else if (frame < bottomSubheadFrame) {
      // Drawing side note callout
      return { x: 840, y: 920, isDrawing: true };
    } else if (frame < bottomCardsFrame) {
      // Drawing bottom subhead & underline
      return { x: 720, y: 1280, isDrawing: true };
    } else if (frame < bottomCardsFrame + 45) {
      // Drawing 4 bottom takeaway cards
      return { x: 840, y: 1640, isDrawing: true };
    } else {
      // Resting naturally at the bottom-right corner just like reference image
      return { x: 870, y: 1680, isDrawing: false };
    }
  }, [
    frame,
    thoughtFrame,
    bracketFrame,
    centerFrame,
    heroFrame,
    sideNoteFrame,
    bottomSubheadFrame,
    bottomCardsFrame,
  ]);

  // Entrance springs
  const titleProgress = interpolate(frame, [titleFrame, titleFrame + 18], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  const thoughtProgress = interpolate(frame, [thoughtFrame, thoughtFrame + 18], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  const bracketProgress = interpolate(frame, [bracketFrame, bracketFrame + 20], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  const centerProgress = interpolate(frame, [centerFrame, centerFrame + 16], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  const heroProgress = interpolate(frame, [heroFrame, heroFrame + 22], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  const sideNoteProgress = interpolate(frame, [sideNoteFrame, sideNoteFrame + 18], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  const bottomSubheadProgress = interpolate(frame, [bottomSubheadFrame, bottomSubheadFrame + 18], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  const bottomCardsProgress = interpolate(frame, [bottomCardsFrame, bottomCardsFrame + 24], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  return (
    <div
      style={{
        position: 'relative',
        width: '100%',
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        padding: '50px 48px',
        boxSizing: 'border-box',
        overflow: 'hidden',
      }}
    >
      {/* ── 1. TOP HEADER: TITLE & ACCENT WORDS ─────────────────────────────── */}
      <div
        style={{
          opacity: titleProgress,
          transform: `scale(${0.9 + titleProgress * 0.1})`,
          textAlign: 'center',
          marginBottom: 28,
          position: 'relative',
        }}
      >
        <h1
          style={{
            fontFamily: FONT_HANDWRITING,
            fontSize: 68,
            fontWeight: 800,
            color: '#0F172A',
            margin: '0 0 6px 0',
            lineHeight: 1.15,
            letterSpacing: '-0.01em',
          }}
        >
          {titlePrefix}
        </h1>

        <div style={{ position: 'relative', display: 'inline-block' }}>
          {/* Action spark dashes around accent text */}
          <svg
            width="42"
            height="36"
            viewBox="0 0 42 36"
            style={{ position: 'absolute', left: -46, top: 4 }}
          >
            <path d="M 36 28 L 12 28 M 38 12 L 18 2" stroke="#2563EB" strokeWidth="4.5" strokeLinecap="round" />
          </svg>

          <span
            style={{
              fontFamily: FONT_HANDWRITING,
              fontSize: 78,
              fontWeight: 900,
              color: '#2563EB',
              lineHeight: 1.15,
              textDecoration: 'none',
              letterSpacing: '-0.02em',
            }}
          >
            {titleAccent}
          </span>

          <svg
            width="42"
            height="36"
            viewBox="0 0 42 36"
            style={{ position: 'absolute', right: -46, top: 4 }}
          >
            <path d="M 6 28 L 30 28 M 4 12 L 24 2" stroke="#2563EB" strokeWidth="4.5" strokeLinecap="round" />
          </svg>

          {/* Accent text wrapper */}
        </div>
      </div>

      {/* ── 2. UPPER SPLIT: THINKING CHARACTER + CURLY BRACKET LIST ────────── */}
      <div
        style={{
          width: '100%',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          marginBottom: 24,
          padding: '0 10px',
          boxSizing: 'border-box',
        }}
      >
        {/* Left: Thinking Character + Thought Bubble */}
        <div
          style={{
            opacity: thoughtProgress,
            transform: `translateY(${(1 - thoughtProgress) * 16}px)`,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            position: 'relative',
            width: '42%',
          }}
        >
          {/* Thought Bubble */}
          <div
            style={{
              background: '#FFFFFF',
              border: '3.5px solid #0F172A',
              borderRadius: 36,
              padding: '16px 20px',
              fontFamily: FONT_HANDWRITING,
              fontSize: 24,
              fontWeight: 800,
              color: '#0F172A',
              textAlign: 'center',
              lineHeight: 1.25,
              boxShadow: '0 4px 14px rgba(15, 23, 42, 0.08)',
              position: 'relative',
              marginBottom: 16,
              maxWidth: 240,
            }}
          >
            {thoughtText}
            {/* Thought bubble trail tail dots */}
            <div
              style={{
                position: 'absolute',
                bottom: -18,
                left: 36,
                width: 14,
                height: 14,
                borderRadius: '50%',
                background: '#FFFFFF',
                border: '3px solid #0F172A',
              }}
            />
            <div
              style={{
                position: 'absolute',
                bottom: -30,
                left: 24,
                width: 8,
                height: 8,
                borderRadius: '50%',
                background: '#FFFFFF',
                border: '2.5px solid #0F172A',
              }}
            />
          </div>

          {/* 2D Thinking Boy Illustration */}
          <Whiteboard2DIcon
            type="character_thinking"
            size={180}
            animated={false}
          />

          {/* Curved connecting arrow leading to center */}
          <svg
            width="60"
            height="70"
            viewBox="0 0 60 70"
            style={{
              position: 'absolute',
              right: -30,
              bottom: -40,
              overflow: 'visible',
            }}
          >
            <path
              d="M 10 10 C 15 45 35 50 50 60 M 38 58 L 52 60 L 46 46"
              fill="none"
              stroke="#0F172A"
              strokeWidth="4"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </div>

        {/* Right: Large 2D Illustration Visuals (NO BRACKETS, NO TINY ICONS) */}
        <div
          style={{
            opacity: bracketProgress,
            transform: `translateY(${(1 - bracketProgress) * 16}px)`,
            display: 'flex',
            flexDirection: 'column',
            width: '54%',
            alignItems: 'center',
          }}
        >
          {bracketHeader && (
            <div
              style={{
                fontFamily: FONT_HANDWRITING,
                fontSize: 32,
                fontWeight: 800,
                color: '#0F172A',
                marginBottom: 16,
                textAlign: 'center',
              }}
            >
              {bracketHeader}
            </div>
          )}

          {/* Prominent Large 2D Illustrations */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 20,
              width: '100%',
            }}
          >
            {bracketItems.map((item, idx) => (
              <div
                key={idx}
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  textAlign: 'center',
                  gap: 10,
                }}
              >
                <Whiteboard2DIcon
                  type={item.icon}
                  size={130}
                  animated={false}
                />
                <span
                  style={{
                    fontFamily: FONT_HANDWRITING,
                    fontSize: 22,
                    fontWeight: 800,
                    color: '#0F172A',
                    lineHeight: 1.2,
                    maxWidth: 140,
                  }}
                >
                  {item.label}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* ── 3. MIDDLE HERO CENTERPIECE: STATEMENT & SAVINGS JAR ─────────────── */}
      <div
        style={{
          width: '100%',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          marginBottom: 24,
          position: 'relative',
        }}
      >
        {/* Core statement */}
        <div
          style={{
            opacity: centerProgress,
            transform: `scale(${0.92 + centerProgress * 0.08})`,
            fontFamily: FONT_HANDWRITING,
            fontSize: 34,
            fontWeight: 800,
            color: '#0F172A',
            textAlign: 'center',
            marginBottom: 16,
            maxWidth: 580,
            lineHeight: 1.25,
          }}
        >
          {centerStatement}
        </div>

        {/* Center Container: Hero Jar + Side Note */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            width: '100%',
            position: 'relative',
          }}
        >
          {/* Hero 2D Savings Jar */}
          <div
            style={{
              opacity: heroProgress,
              transform: `scale(${0.88 + heroProgress * 0.12})`,
            }}
          >
            <Whiteboard2DIcon
              type={heroType}
              label={heroLabel}
              size={240}
              animated={false}
            />
          </div>

          {/* Right Callout Side Note with Arrow */}
          <div
            style={{
              opacity: sideNoteProgress,
              transform: `translateX(${(1 - sideNoteProgress) * 16}px)`,
              position: 'absolute',
              right: 18,
              top: '32%',
              maxWidth: 240,
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'flex-start',
            }}
          >
            <span
              style={{
                fontFamily: FONT_HANDWRITING,
                fontSize: 27,
                fontWeight: 800,
                color: '#0F172A',
                lineHeight: 1.25,
                marginBottom: 8,
              }}
            >
              {sideNote}
            </span>

            {/* Hand-drawn arrow pointing to Jar */}
            <svg width="60" height="34" viewBox="0 0 60 34">
              <path
                d="M 52 24 C 36 28 20 20 6 12 M 16 6 L 4 12 L 14 20"
                fill="none"
                stroke="#0F172A"
                strokeWidth="4"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </div>
        </div>
      </div>

      {/* ── 4. BOTTOM TAKEAWAY: SUBHEAD & 4-CARD BENEFIT GRID ───────────────── */}
      <div
        style={{
          width: '100%',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          marginTop: 'auto',
          paddingBottom: 20,
        }}
      >
        {/* Bottom Subhead */}
        <div
          style={{
            opacity: bottomSubheadProgress,
            textAlign: 'center',
            marginBottom: 16,
          }}
        >
          <div
            style={{
              fontFamily: FONT_HANDWRITING,
              fontSize: 34,
              fontWeight: 800,
              color: '#0F172A',
              marginBottom: 16,
            }}
          >
            {bottomSubhead}
          </div>
        </div>

        {/* 4 Outcome Columns with Downward Arrows */}
        <div
          style={{
            opacity: bottomCardsProgress,
            transform: `translateY(${(1 - bottomCardsProgress) * 16}px)`,
            display: 'grid',
            gridTemplateColumns: 'repeat(4, 1fr)',
            gap: 16,
            width: '100%',
            maxWidth: 820,
          }}
        >
          {bottomCards.map((card, idx) => (
            <div
              key={idx}
              style={{
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                textAlign: 'center',
              }}
            >
              {/* Hand-drawn Downward Arrow */}
              <svg width="24" height="28" viewBox="0 0 24 28" style={{ marginBottom: 6 }}>
                <path
                  d="M 12 2 L 12 22 M 6 16 L 12 22 L 18 16"
                  fill="none"
                  stroke="#0F172A"
                  strokeWidth="3.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>

              {/* Large 2D Colored Icon */}
              <Whiteboard2DIcon
                type={card.icon}
                size={135}
                animated={false}
              />

              {/* Label */}
              <span
                style={{
                  fontFamily: FONT_HANDWRITING,
                  fontSize: 22,
                  fontWeight: 800,
                  color: '#0F172A',
                  marginTop: 8,
                  lineHeight: 1.15,
                  maxWidth: 130,
                }}
              >
                {card.label}
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* ── 5. AUTHENTIC DRAWING HAND WITH MARKER PEN ───────────────────────── */}
      {showHand && (
        <WhiteboardHand
          targetX={handState.x}
          targetY={handState.y}
          isDrawing={handState.isDrawing}
          scale={0.92}
        />
      )}
    </div>
  );
};

```

