# Whiteboard Animation Maker — Studio Specification

## Overview

The **Whiteboard Animation Maker** (`whiteboardVideo`) transforms spoken voiceover or lesson recordings into engaging 9:16 vertical hand-drawn whiteboard animations (`1080×1920` @ 30 FPS MP4) up to **5 minutes (300 seconds)** long. As the voice speaks, realistic drawing hands and digital styluses draw text, underlines, 2D illustrations, and summary cards onto the screen in real time, synchronized to Whisper word-level timestamps (`appearAtSec`).

- **Primary Purpose**: Transform educational lessons and explainers into engaging hand-drawn whiteboard videos.
- **Target Audience**: Teachers, educators, online coaches, personal finance creators, and explainer channels.
- **Expected Output**: 1080p Full HD (`1080×1920`) 30 FPS vertical MP4 video.

---

## Table of Contents

1. [Overview](#overview)
2. [Features and Capabilities](#features-and-capabilities)
3. [User Workflow](#user-workflow)
4. [UI/UX Design and Components](#uiux-design-and-components)
5. [Colors, Typography and Design Tokens](#colors-typography-and-design-tokens)
6. [Technical Implementation](#technical-implementation)
7. [Business Logic, Duration and Credit Rules](#business-logic-duration-and-credit-rules)
8. [Error Handling and Edge Cases](#error-handling-and-edge-cases)
9. [Testing and Quality Assurance](#testing-and-quality-assurance)
10. [Developer Notes and Guardrails](#developer-notes-and-guardrails)

---

## 1. Features and Capabilities

- **Realistic Hand-Drawing Motion**: Features natural human hands (`right`, `left`, `none`) and digital styluses that draw text, underlines, checkmarks, and 2D illustrations synchronized to speech.
- **255+ Transparent 2D Illustrations**: Curated hand-drawn PNG library hosted on Cloudflare R2 (`assets/whiteboard-2d/`) and indexed in `lib/whiteboard/whiteboard2dManifest.json` with automatic semantic matching and zero-repeat tracking.
- **Word-Level Sync & Dynamic Scene Planning**: `resolveSpokenAppearTime` aligns illustrations, supporting items, cards, and side notes to exact Whisper `words[]` timestamps (`appearAtSec`) in both LLM (`parseAndValidatePlan`) and deterministic (`buildDynamicWhiteboardScenes`) paths.
- **Multiple Board Themes & Fonts**: Supports 6 unified visual design themes (`MASTER_THEMES`), 12 handwriting fonts, and dynamic marker ink palettes.
- **Zero-Crash Deterministic Fallback**: Shared `transcriptIntelligence` + `buildDynamicWhiteboardScenes` ensures whiteboard generation succeeds even if an LLM provider is unavailable.
- **Mobile Safe Zones**: Content is strictly positioned within vertical 9:16 safe areas to clear social media UI overlays.

---

## 2. User Workflow

The studio follows a guided **5-step workflow (Steps 0–4)** in `components/dashboard/WhiteboardStudio.tsx`:

0. **Step 0: Overview**:
   - Clean hero with 1-line description, handwritten pricing/limit note (*"You need your own voiceover. Videos up to 5 minutes. 1 video = 1 credit."*), 9:16 sample preview card, 3 non-clickable steps, and a single **Start Creating** button (bottom bar hidden).
1. **Step 1: Add Your Voiceover (Upload or Record)**:
   - Creator uploads narration audio (`.mp3`, `.wav`, `.m4a`, `.aac`, `.ogg`, `.webm` up to 5 minutes) or records directly in Chrome with 5-minute auto-stop and WebM `Infinity` duration handling.
   - Simple audio player (Play/Pause, progress bar, `mm:ss / mm:ss`), Cancel button while transcribing, Retry on error, and confirmation before replacing/removing an existing transcript.
2. **Step 2: Music & Sound Effects**:
   - Optional custom background music upload (`BackgroundMusic`), **Audio Ducking** (*"Lower music while I speak"* — Little / Medium / A lot, shown once music is added, with live voice + music preview), and drawing **Sound Effects**.
3. **Step 3: Drawing Style & Fonts (with Sticky 9:16 Live Preview)**:
   - Chooses board theme (`MASTER_THEMES`), handwriting font, drawing hand (`left`, `right`, `none`), and marker color while inspecting a sticky 9:16 live preview displaying the user's first transcript line.
4. **Step 4: Edit & Export**:
   - Full-width 3-column workspace: **AI Team** status panel (click any item to jump to its step), **Editable Scene Beats** (inline headline and marker accent editing), and **9:16 Live Whiteboard Preview** with Prev/Next controls and top-right **Export Video (1 Cr)** CTA.

---

## 3. UI/UX Design and Components

- **Studio Route**: `/dashboard/whiteboard-video`
- **Frontend Studio Component**: `components/dashboard/WhiteboardStudio.tsx`
- **Public SEO Landing Page**: `/whiteboard-video` (`app/whiteboard-video/page.tsx`)
- **Design Structure**: Pure White canvas (`#FFFFFF`) with fine borders (`#E2E8F0`) and responsive 3-row layout (`Stepper Header`, `Preview Work Area`, `Sticky Action Bar`).

---

## 4. Colors, Typography and Design Tokens

- **Canvas Background**: Pure White (`#FFFFFF`) for studio chrome and executive whiteboard canvas (`#FAFAFA`).
- **Primary Brand Accent**: Sunset Orange (`#FF5722` / `#F97316`) for active controls and primary CTA buttons.
- **Marker Inks**: Charcoal Black (`#1E293B`), Studio Orange (`#EA580C`), and Blueprint Cyan (`#0284C7`).
- **Typography**: Hand-drawn & Sans-serif typography (`font-sans`).

---

## 5. Technical Implementation

- **Video Type ID**: `whiteboardVideo` / `WHITEBOARD_VIDEO`
- **Remotion Composition ID**: `WHITEBOARD-VIDEO` (`1080×1920` @ 30 FPS)
- **Remotion Template Directory**: `remotion/templates/WHITEBOARD_VIDEO/`
- **2D Asset Catalog**: `lib/whiteboard/whiteboard2dManifest.json` (255+ illustrations synced via `scripts/assets/sync-whiteboard-2d.mjs` and hosted on Cloudflare R2 `assets/whiteboard-2d/`).
- **AI Planning Engine**: `services/ai/whiteboardPlanner.ts` (Groq / Google Gemini 2.0 Flash + `buildDynamicWhiteboardScenes` deterministic fallback + `resolveSpokenAppearTime` Whisper sync).
- **Speech Transcription**: Groq Whisper Cloud API (`transcribeViaMainPipeline`).
- **Render & Download Security**: Cloud rendering via AWS Lambda (`us-east-1`) / Cloud Run; exports downloaded through signed expiring `/api/downloads/link` + `/api/download` with server-side ownership and daily quota verification.

---

## 6. Business Logic, Duration and Credit Rules

- **Aspect Ratio**: Strictly 9:16 Vertical Only (`1080×1920`).
- **Maximum Output Duration**: Up to **5 Minutes (300s / 9,000 frames @ 30 FPS)**.
- **Credit Billing**: **Strictly 1 Credit** per video (Master Rule 4.1 for 9:16 Short-Form).
- **Draft Preview**: 100% Free interactive browser preview before rendering.

---

## 7. Error Handling and Edge Cases

- **No Speech Detected**: Flags `NO_SPEECH_DETECTED`; prompts user to upload audio with clear speech without deducting credits.
- **AI Director Fallback**: Deterministic `planDeterministicWhiteboard` creates structured takeaway cards if AI director API fails.
- **Render Interruption**: Credits are automatically refunded if cloud rendering encounters an AWS Lambda timeout.

---

## 8. Testing and Quality Assurance

- **Typecheck Verification**: `npx tsc --noEmit` verifies all whiteboard props and drawing interfaces.
- **Drawing Stroke Sync**: Confirm that hand-drawn stroke animation finishes at the exact word end timestamp.
- **Usable Canvas Clamping**: Confirm that all drawn points fit strictly within `WB_USABLE_WIDTH` (940px) and `WB_USABLE_HEIGHT` (1560px).

---

## 9. Developer Notes and Guardrails

- **Cloud Routing (`services/render-routing/renderRouter.ts`)**: 9:16 videos `<= 90s` route to **AWS Shorts Renderer** (`itnavideo-shorts-export` in `us-east-1`); `> 90s` route to **GCP Cloud Run** (`itnavideo-long-export` in `us-central1`).
- **Progressive Reveal & Borderless 2D PNGs**: `DynamicWhiteboardSceneDirector.tsx` reveals points and illustrations progressively on spoken word timestamps (`resolveSpokenAppearTime`), rendering Cloudflare R2 transparent 2D PNGs (`assets/whiteboard-2d/`) borderless.
- **Monotonic Export Progress**: `InteractiveRenderEngine.tsx` + `renderJobsLedger.ts` enforce continuous `1% → 99%` progress (`100%` only after output verification).
- **Shared Geometry Constants**: Geometry limits are centralized in `lib/whiteboard/whiteboardConstants.ts`. Do not hardcode custom pixel bounds.
- **Architecture PDF**: [`docs/pdfs/whiteboard-video-9x16-workflow-and-hierarchy.pdf`](file:///c:/Itnavideo%20Company/docs/pdfs/whiteboard-video-9x16-workflow-and-hierarchy.pdf).
