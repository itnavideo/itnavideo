<!-- BEGIN:nextjs-agent-rules -->
# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` before writing any code. Heed deprecation notices.
<!-- END:nextjs-agent-rules -->

# Itnavideo — Master Architecture & Agent Rules (AGENTS.md)

Welcome to **Itnavideo**, a next-generation AI video creation and editing SaaS platform designed for content creators, digital marketers, educators, and businesses. Itnavideo enables users to generate studio-quality long-form videos (16:9 widescreen) and viral short-form reels (9:16 vertical) in minutes through automated transcription, smart visual matching, kinetic typography, and cloud-based rendering.

This document serves as the **single source of truth** and primary entry point for all software engineers, architects, and autonomous coding agents (Antigravity, Codex, Kiro, Cursor). All instructions, policies, architectural patterns, and execution workflows are consolidated here.

---

## Table of Contents

1. [Project Overview & Mission](#1-project-overview--mission)
2. [Product Vision & Target Audience](#2-product-vision--target-audience)
3. [Technology Stack & Core Dependencies](#3-technology-stack--core-dependencies)
4. [High-Level System Architecture](#4-high-level-system-architecture)
5. [Repository Structure & Key Directories](#5-repository-structure--key-directories)
6. [Zero Local Heavy Compute Policy (4GB RAM Safeguards)](#6-zero-local-heavy-compute-policy-4gb-ram-safeguards)
7. [Coding Standards, Type Safety & Zero-Error Policy](#7-coding-standards-type-safety--zero-error-policy)
8. [Database Security, Supabase Data API & Mandatory RLS](#8-database-security-supabase-data-api--mandatory-rls)
9. [Global UI/UX Brand Guidelines & Design Tokens](#9-global-uiux-brand-guidelines--design-tokens)
10. [Shared UI Components & Studio Workflows](#10-shared-ui-components--studio-workflows)
11. [End-to-End Video Generation Pipeline](#11-end-to-end-video-generation-pipeline)
12. [AI Providers, Transcription & Fallback Policy](#12-ai-providers-transcription--fallback-policy)
13. [Remotion Cloud Rendering Engine (AWS Lambda)](#13-remotion-cloud-rendering-engine-aws-lambda)
14. [API Architecture & Backend Route Handlers](#14-api-architecture--backend-route-handlers)
15. [Cloud Infrastructure, Hosting & Deployments](#15-cloud-infrastructure-hosting--deployments)
16. [Master Video Duration, Aspect Ratio & Credit Pricing System](#16-master-video-duration-aspect-ratio--credit-pricing-system)
17. [Video Type Documentation Index (15 Active Studios)](#17-video-type-documentation-index-15-active-studios)
18. [Homepage Documentation Reference](#18-homepage-documentation-reference)
19. [Verification, Quality Assurance & Task Hygiene](#19-verification-quality-assurance--task-hygiene)
20. [Documentation Maintenance Guidelines](#20-documentation-maintenance-guidelines)
21. [Autonomous Motion Graphic Library & Semantic Pipeline](#21-autonomous-motion-graphic-library--semantic-pipeline)

---

## 1. Project Overview & Mission

Itnavideo automates complex video creation workflows that traditionally require hours of manual work in desktop non-linear editing software (Adobe Premiere Pro, Final Cut Pro, DaVinci Resolve, After Effects).

By combining state-of-the-art speech transcription, intelligent asset matching, automated kinetic captioning, and programmatic video rendering via Remotion, Itnavideo democratizes high-retention video production. Creators simply upload audio, enter a script, or paste a video link, and the platform delivers a fully composed, color-graded, subtitle-synced 1080p video ready for YouTube, Instagram Reels, TikTok, and LinkedIn.

---

## 2. Product Vision & Target Audience

### 2.1 Target Audiences
- **Solo Creators & YouTubers**: Seeking rapid multi-platform video repurposing, viral shorts extraction, and automated subtitles.
- **Digital Marketers & Agencies**: Generating high-converting video advertisements, promotional explainers, and client campaign reels at scale.
- **Educators & Course Creators**: Converting spoken lectures and audio lessons into visual whiteboard explainers and structured book summaries.
- **Podcasters & Audio Storytellers**: Turning raw voice recordings into kinetic typography and faceless visual stories without being on camera.

### 2.2 Core Product Pillars
1. **Zero Learning Curve**: No complex timelines, keyframing, or video codec configuration required.
2. **Speed & Scalability**: Serverless cloud rendering ensures videos are produced in parallel in under 2 minutes.
3. **Retention-Optimized Visuals**: Built-in word-level kinetic animations, dynamic b-roll cuts every 3–5 seconds, sound effects, and clean typography.
4. **Transparent Economics**: Clear credit pricing (1 minute = 1 credit for 16:9; 1 credit flat for 9:16 shorts; generous free daily quotas).

---

## 3. Technology Stack & Core Dependencies

| Layer | Technologies & Packages | Version / Configuration | Purpose |
| :--- | :--- | :--- | :--- |
| **Frontend Framework** | Next.js (App Router), React, TypeScript | Next.js 16+, React 19, TypeScript 5.x | High-performance hybrid SSR/client web application |
| **Styling & Animation** | Tailwind CSS, Framer Motion, Lucide React | Modern dark aesthetic (`zinc-900`/`zinc-950`) | Responsive UI, fluid layout transitions, vector icons |
| **Video Engine** | Remotion, `@remotion/lambda`, `@remotion/player` | 30 FPS programmatic rendering | Composition timeline, kinetic subtitle sync, cloud renders |
| **Authentication & DB** | Supabase (PostgreSQL, Supabase Auth) | `@supabase/ssr`, RLS policies enabled | User identity, persistent render jobs, credit quotas |
| **Transcription API** | Groq Whisper Cloud API | `whisper-large-v3-turbo` | Millisecond-accurate word-level speech-to-text |
| **AI Fallback & Logic** | Google Gemini API (Vertex AI) | Gemini 2.0 Flash (`asia-south1`) | Transcription fallback, scene direction, prompt planning |
| **Cloud Hosting** | Google Cloud Run | Region: `us-central1`, containerized | Web server and API route handlers (`itnavideo-web`) |
| **Cloud Rendering** | AWS Lambda | Region: `us-east-1` (`remotionlambda-useast1-2zq6twaok1`) | Distributed 30fps Chromium headless video rendering |
| **Media Storage** | AWS S3 & Cloudinary | AWS S3 for render storage; Cloudinary for UI images | Presigned uploads, render downloads, marketing graphics |
| **Payments** | Razorpay / Stripe | Secure server-side webhook validation | Subscription billing and credit package top-ups |

---

## 4. High-Level System Architecture

```mermaid
flowchart TD
    User["User Client Browser / Mobile Client"] -->|HTTPS / Next.js SSR| CloudRun["Google Cloud Run (itnavideo-web)<br/>us-central1"]
    
    subgraph CloudRunBackend ["Google Cloud Run Backend APIs"]
        UploadAPI["/api/media/upload (Presigned S3 URL)"]
        JobsAPI["/api/reels/jobs (Render Dispatcher)"]
        StatusAPI["/api/reels/jobs/status (Status Poller)"]
        Webhooks["/api/webhooks/render (Lambda Callback)"]
    end
    
    User -->|Direct Binary Upload| S3Temp["AWS S3 Bucket (Uploads / Temp Media)"]
    CloudRunBackend -->|Extract Mono Audio| GroqAPI["Groq Whisper API (Speech-to-Text)"]
    GroqAPI -.->|Fallback on error| GeminiAPI["Google Gemini 2.0 Flash (asia-south1)"]
    
    CloudRunBackend -->|Trigger Cloud Render| AWSLambda["AWS Lambda Remotion Engine (us-east-1)"]
    AWSLambda -->|Fetch Assets & Props| S3Temp
    AWSLambda -->|Write Rendered MP4| S3Output["AWS S3 Output Bucket (48h Lifecycle)"]
    
    CloudRunBackend <-->|Auth & Metadata (RLS)| SupabaseDB[("Supabase PostgreSQL")]
    User -->|Stream UI Graphics| CloudinaryCDN["Cloudinary CDN (itnavideo12345)"]
```

---

## 5. Repository Structure & Key Directories

```
itnavideo-project/
├── app/                                # Next.js App Router (Pages, Layouts, API Routes)
│   ├── (auth)/                         # Authentication flows (login, register, forgot-password)
│   ├── (marketing)/                    # 15 Public SEO Landing Pages, Blog, Pricing, Features
│   ├── api/                            # Serverless API Route Handlers
│   │   ├── reels/jobs/                 # Render dispatching, status polling, and background tasks
│   │   ├── media/                      # Secure presigned upload URL generators
│   │   └── webhooks/                   # External payment and rendering callback receivers
│   ├── dashboard/                      # Authenticated Creator Studio Shell
│   ├── layout.tsx                      # Root HTML layout with providers and global styles
│   └── globals.css                     # Tailwind CSS v4 design tokens and theme rules
├── components/                         # Modular React Components
│   ├── creative-assets/                # Shared UI pickers for Creative Assets (BGM, SFX, Ducking, Captions, Fonts, Colors)
│   ├── dashboard/                      # 16 Studio components, centralized Studio UI & Workflow System, paywalls, and shared wrappers
│   │   └── design/                     # StudioTheme tokens & layout blueprints (HeroIntroCard, SplitWorkspaceLayout, etc.)
│   ├── landing/                        # Landing page hero, interactive studios, pricing cards
│   ├── layout/                         # Global Navbar, Mobile Navigation Drawer, Footer
│   ├── studio/                         # Shared studio UI pickers (BGM, SFX, fonts, captions, background colors, live preview renderers)
│   └── ui/                             # Buttons, inputs, modals, toasts, progress bars
├── docs/                               # Master Project Documentation
│   ├── AWS_S3.md                       # Live AWS S3 asset inventory, alpha stats & storage usage (sync via scripts/sync-aws-s3-doc.mjs)
│   ├── BLOG_POSTS.md                   # Complete 156-post inventory, word counts & SEO audit
│   ├── ANALYTICS_TRACKER.md            # Live PostHog 30d vs prev 30d video-type traffic & render funnel
│   ├── homepage.md                     # Dedicated Homepage Master Specification
│   └── pdfs/                           # 15 Dedicated Internal Video Type PDFs (01-*.pdf to 15-*.pdf, restricted internal only)
├── lib/                                # Core Utilities & Service Integrations
│   ├── remotion/                       # Lambda dispatching client and composition helpers
│   ├── seo/                            # Canonical URL collector and JSON-LD structured schemas
│   ├── supabase/                       # Supabase SSR client, server actions, and RLS helpers
│   └── utils/                          # Audio extraction, duration calculators, text formatters
├── public/                             # Static Assets
│   ├── assets/                         # Render library (b-roll videos, sound effects, stickmen)
│   ├── brand/                          # Official logos, favicons, and brand marks
│   └── visuals/                        # High-resolution UI illustrations and graphic assets
├── remotion/                           # Remotion Compositions & Video Templates
│   ├── creative-assets/                # Single source of truth for all Remotion video assets, captions, fonts, colors & effects
│   ├── index.ts                        # Root Remotion registry (`registerRoot`)
│   └── templates/                      # Compositions matching active video tools
├── services/                           # Business Logic & Backend Services
│   ├── ai/                             # Reel planner, scene direction, prompt engineering
│   ├── transcriber/                    # Groq Whisper integration and Gemini fallback logic
│   └── workforce/                      # Autonomous AI Workforce teams (Faceless 16:9 Creative/Visual/Motion Directors & MP4 Inspector)
├── svg-hub/                            # Single unified SVG hub (elements/, scenes/, charts/, employee.ts) — 100% independent of studio UI
├── AGENTS.md                           # Master Architecture & Agent Rules (This Document)
├── package.json                        # Dependencies, scripts, and engine specifications
└── tsconfig.json                       # Strict TypeScript compiler configuration
```

---

## 6. Local Desktop Environment & Cloud Execution Policy

> [!NOTE]
> **Developer Desktop Environment**: Development has moved off the old 4GB RAM laptop to a **high-capacity desktop computer with ample RAM, storage, and performance**. The old 4GB RAM safeguards and memory-cap restrictions no longer apply.

### 6.1 Cloud Rendering Infrastructure Routing
- ☁️ **9:16 Short / Lightweight Videos (Reels / Shorts)**: Route to **AWS Lambda** (`remotionlambda-useast1-2zq6twaok1` in `us-east-1`).
- ☁️ **16:9, Longer (~5 min), Multi-Scene, or AI-Heavy Videos**: Route to **Google Cloud Run** (`itnavideo-web` / `itnavideo-16x9-renderer` in `us-central1`).
- ☁️ **Transcription**: Groq Whisper Cloud API (with Google Gemini 2.0 Flash fallback).
- ☁️ **Media Asset Delivery**: Cloudinary CDN (`itnavideo12345`) and AWS S3 (`itnavideo-media-assets`).

### 6.2 Local Operations
- ✅ Full code editing, static analysis, ESLint, and TypeScript checking (`npx tsc --noEmit`) may be run directly without artificial 4GB RAM memory caps.
- ✅ Keep heavy production video/audio renders routed to AWS/GCP cloud infrastructure per Section 6.1.
- ✅ Direct deployment to Google Cloud Run via `gcloud run deploy` when explicitly requested by the user.

---

## 7. Coding Standards, Type Safety & Zero-Error Policy

- **Strict TypeScript**: Never use `any` when a typed interface can be defined. Ensure strict null checking.
- **Zero-Error Mandate**: Write strictly typed, error-free TypeScript code on every modification. Do **NOT** run `npx tsc --noEmit` automatically after every task — only run it when the user explicitly asks or when strictly necessary (4GB RAM safeguard).
- **Safe Prop Defaults**: All Remotion composition props must have robust defaults in `services/ai/reelPlanner.ts` and `app/api/reels/jobs/route.ts` to ensure backward compatibility with in-flight render jobs.
- **Preserve Existing Comments**: Maintain existing code comments, docstrings, and architectural annotations.
- **GitHub Data-Safety Push Permitted**: Agents may run `git add`, `git commit`, and `git push origin main` after completing verified work so code remains safely backed up on GitHub, as the local 4GB RAM laptop freezes/stucks frequently.

### 7.1 API Key & Secret Security Policy

> [!CAUTION]
> **Never hardcode any API key, secret, or credential in source code.**

- ❌ **Forbidden**: Do not hardcode API keys, API secrets, access tokens, or service credentials anywhere in source code — including as `const DEFAULT_KEY = '...'` fallbacks, inline `config({ api_key: '...' })` calls, or in any script file that is committed to git.
- ✅ **Required**: All secrets must be stored exclusively in `.env.local` on the developer machine and in the Cloud Run service environment variables. Load them only via `process.env.VARIABLE_NAME`.
- ✅ **On Missing Key**: If a required environment variable is not set, the service must throw a descriptive error (e.g., `throw new Error('Missing CLOUDINARY_API_KEY. Set it in .env.local.')`) or fail silently with a warning and return an empty result — never fall back to a hardcoded value.
- ✅ **Template**: `.env.example` must list all required env vars with empty values (`CLOUDINARY_API_KEY=`) or placeholder text (`CLOUDINARY_API_KEY=YOUR_KEY_HERE`). Never put real values in `.env.example`.
- ✅ **Scripts**: Deployment and admin scripts in `scripts/` must read keys from `process.env` (loaded via `dotenv`) and exit with an error if the key is missing. Do not paste real keys into scripts.

### 7.2 Free-Tier Video Policy & Watermark Mandate

> [!IMPORTANT]
> **Only two video types are free for all users. All other video types require a paid plan.**

- **Free Video Types (5 free renders per day, no credits required)**:
  - `autoCaption` — Auto Caption Reel Generator (`/dashboard/auto-caption`)
  - `youtubeSubtitleGenerator` — YouTube Subtitles Generator (`/dashboard/youtube-subtitles`)

- **All other 13 video types are paid-only** (`facelessShorts`, `facelessVideo`, `imageToVideoAi`, `bookSummary`, `whiteboardVideo`, `compare`, `longVideoClips`, `longVideoPromo`, `splitScreenExplainer`, `aiVideoPolisher`, `aiShortsPolisher`, `aiVideoGenerator`, `audioClean`). Free users who attempt to render these must be blocked server-side (402) and shown an upgrade screen client-side via `FeaturePaywall` (`components/dashboard/FeaturePaywall.tsx`).

- **Watermark Mandate**: Every video rendered by a **free-tier or trial user** (`free-daily`, `free-signup-credit`, or any plan where `activePaidPlan: false`) **must carry the Itnavideo brand watermark**. The watermark is set server-side by the jobs route: `watermark: !isFounder && (!access?.activePaidPlan || Boolean(access?.watermark))`. Every Remotion template must accept a `watermark?: boolean` prop and render `<BrandWatermark watermark={watermark} />` before its closing `</AbsoluteFill>`. Templates missing this prop silently produce watermark-free exports for free users, which is a revenue leak. See `remotion/components/BrandWatermark.tsx` for the component implementation.

### 7.3 Studio Step System — Flexible Multi-Step Architecture

> [!IMPORTANT]
> **Studio steps are flexible — any count is valid (2, 3, 4, 5, 6, 7, 8+). Never hardcode a step count.**

- **Shared component**: All studios use `components/dashboard/shared/StudioStepper.tsx` which exports `StudioStepper`, `StudioStepperRow`, and `StudioBottomBar`.
- **State type**: Always `useState<number>(1)` — never `useState<1 | 2 | 3 | 4>`.
- **Step array**: Each studio exports a `STEPS` constant (e.g. `COMPARE_STEPS`, `CLIPS_STEPS`). The number of entries determines the total steps automatically.
- **Final step check**: Always use `currentStep === STEPS.length` — never hardcode `currentStep === 4`.
- **Next button**: Always reference `STEPS.find(s => s.step === currentStep + 1)?.title` — never index by `STEPS[currentStep]`.
- **Adding steps**: To add or remove a step, simply add/remove an entry from the studio's STEPS array. No other code changes needed.
- **Example**:
  ```ts
  export const COMPARE_STEPS = [
    { step: 1, title: "Upload",    desc: "Voiceover Narration" },
    { step: 2, title: "Subjects",  desc: "2 Comparison Images" },
    { step: 3, title: "Music",     desc: "Soundtrack & Volume" },
    { step: 4, title: "Character", desc: "Presenter & Theme"   },
    { step: 5, title: "Preview",   desc: "9:16 Shorts Simulator" },
  ] as const;
  // State:
  const [currentStep, setCurrentStep] = useState<number>(1);
  // Final step check:
  {currentStep === COMPARE_STEPS.length && <PreviewStep />}
  ```

### 7.4 Studio UI Color System

The dashboard studios use a **6-color semantic palette**. Using 7 or 8 colors is acceptable if a specific studio's UX genuinely requires it — but keep the total under control to maintain visual consistency.

| Color | Hex | Tailwind | Use |
| :--- | :--- | :--- | :--- |
| **Orange** | `#EA580C` | `orange-600` | Primary CTAs, active states, upload zones, step indicators |
| **Amber** | `#D97706` | `amber-600` | Secondary accents, pricing badges, 16:9 widescreen labels |
| **Emerald** | `#059669` | `emerald-600` | Completed steps, success states, "Ready" badges, free-tier |
| **Sky** | `#0284C7` | `sky-600` | Info links, secondary actions, preview play buttons |
| **Slate** | `#334155` | `slate-700` | Body text, neutral borders, inactive steps, card surfaces |
| **Violet** | `#7C3AED` | `violet-700` | AI-powered feature badges, smart features, watermark toggle |

- **Violet is reserved for AI-specific features** only: `WatermarkRemoverToggle`, smart punch-in, AI scene director badges, etc.
- **Sky is for informational/secondary actions**: transcript editing, preview controls, back buttons.
- **Never use blue (`#3B82F6`) or purple (`#8B5CF6`) directly** — use Sky and Violet from the table above instead, to keep the palette coordinated.

### 7.5 Temporary Debugging & Reference Media Policy (Zero Permanent Storage)

> [!CAUTION]
> **Strictly Temporary**: Any screenshots, images, photos, PDFs, or documents shared by the founder/user for debugging, troubleshooting, explaining issues, or providing temporary reference information must **NOT** be stored permanently in the project repository, asset library, or AWS S3.

- ❌ **Never Commit or Store Permanently**: Do not add debugging/reference screenshots, photos, PDFs, or documents to `public/assets/`, `lib/generated/cloud-assets-manifest.json`, Creative Assets, or AWS S3.
- ❌ **Never Index or Reuse as Production Assets**: Never index, reuse, or treat temporary debugging/reference files as video-generation assets or user content.
- ✅ **Use Only to Resolve the Current Issue**: Inspect them solely to understand and fix the reported issue.
- ✅ **Mandatory Cleanup After Resolution**: Once the issue is resolved, immediately delete any temporary copies from the workspace and any temporary storage locations where they were copied or uploaded.

### 7.6 Full-Control Editable Studio & Timeline Policy

> [!IMPORTANT]
> **Full Transparency & User Control**: Every AI-generated element (scenes, headings, takeaways, voiceover segments, visuals/media, captions, background music, SFX, and canvas styling) must be **visible, inspectable, and editable** by the user in the final Edit & Download step before cloud rendering.

- ✅ **Interactive Multi-Track Timeline Editor (`VideoEditor`)**: Maintain and enhance the timeline editor (`components/editor/VideoEditor`) so users and the founder have complete visibility and control over:
  - **Multi-track timeline**: Voiceover, Scenes/Visuals, Text/Overlays, Captions, SFX, and Music tracks with frame-accurate seeking and live preview.
  - **Per-element editing**: Inline editing of scene headlines, supporting text, layouts, custom visual replacement, stickers/arrows, transitions, captions, and audio controls.
  - **Synchronized Export**: All edits made in the timeline editor must sync cleanly back to the render payload (`syncCompiledProject` → `/api/videos/jobs`) while still preserving **cloud render quality and reliable MP4 output**.
- ✅ **Lightweight Step Previews**: Keep dedicated previews in earlier steps too (`VideoCaptionStylePicker`, `VideoBackgroundColorPicker`, `VideoFontPicker`, `BackgroundMusic`, `AudioDucking`).

### 7.7 Single Centralized Creative Assets Policy (Mandatory)

> [!CAUTION]
> **Single Source of Truth**: **`Creative Assets`** (`remotion/creative-assets/` and `components/creative-assets/`) **MUST** be the single centralized source for **everything** used in video generation across the entire platform.

- ✅ **Everything Lives in Creative Assets**: All reusable video-generation resources must be registered in and consumed from `Creative Assets`, including:
  - Visual components, infographics, charts, diagrams, and scene elements
  - Text elements (headings, subheadings, captions, bullet points, numbered lists, highlighted text, quote cards)
  - Fonts, color palettes, themes, animations, and visual effects
  - Images, video clips, backgrounds, music, and sound effects (SFX)
- ✅ **All Video Types Must Use Creative Assets**: Every video type and studio (both 16:9 long-form and 9:16 vertical shorts) must pull its components, styling, text elements, and media assets from `Creative Assets`.
- ❌ **No Separate Libraries or Duplicate Resources**: Never create separate asset libraries, studio-local component silos, or duplicate font/color/media/component registries elsewhere in the codebase. Always build, register, and extend resources directly inside `Creative Assets` in all future development.
- 📋 **Inventory Auto-Sync**: `remotion/creative-assets/CREATIVE_ASSETS.md` is the master inventory of all Creative Assets. Run `npm run creative-assets:sync` whenever assets are added, modified, or removed (also runs automatically on `prebuild` and git `pre-commit`).

### 7.8 Mandatory Living Trackers Check: `ISSUES.md` & `IMPLEMENT_SOON.md`

> [!IMPORTANT]
> **Pre-Work & Pre-Audit Mandate**: All developers and AI agents **MUST** consult [ISSUES.md](file:///c:/Itnavideo%20Company/ISSUES.md) and [IMPLEMENT_SOON.md](file:///c:/Itnavideo%20Company/IMPLEMENT_SOON.md) before starting any new feature, bug fix, or codebase audit.

- ✅ **Required Checks Before Starting Work or Audits**:
  1. **Pending Issues (`ISSUES.md`)**: Check whether there are any open errors, missing assets, or unresolved issues that still need to be fixed or require immediate attention.
  2. **Planned Implementations (`IMPLEMENT_SOON.md`)**: Check whether any planned implementations or P0/P1 roadmap items are still remaining for the area you are touching.
  3. **Verify Previously Reported Issues**: Confirm whether any previously reported issues in `ISSUES.md` have already been fixed during your work, and remove/update resolved entries immediately.
  4. **Continuous Maintenance**: Whenever you discover a new bug, missing asset, or deferred enhancement — or resolve an existing one — update `ISSUES.md` and `IMPLEMENT_SOON.md` in the same task so neither file ever goes stale.

### 7.12 Founder Account Credits Safeguard (Mandatory)

> [!CAUTION]
> **Never zero, wipe, or remove credits from founder accounts.**

- **Protected Founder Accounts**: `itnavideo@gmail.com` and `rohi@itnavideo.com` (along with existing founder IDs/emails in `services/billing/renderAccess.ts` and `lib/billing/freeTierAccess.ts`).
- **Minimum Credit Floor**: Both `itnavideo@gmail.com` and `rohi@itnavideo.com` must always maintain at least **500 credits** (`500–1,000` credits for testing and daily use).
- **Forbidden Actions**: No application code, billing/usage calculation, database seed/reset script, or AI edit may ever zero out, wipe, expire, or remove these founder accounts or their minimum credit balance.

---

## 8. Database Security, Supabase Data API & Mandatory RLS

> [!CAUTION]
> **Supabase Data API Protection**: Supabase automatically exposes all tables in the `public` schema over REST (`/rest/v1/`). Leaving any table without Row Level Security allows unauthorized public read, write, or deletion using the client `anon` key.

### 8.1 Mandatory Row Level Security (RLS)
Every table created in the `public` schema must immediately have RLS enabled:
```sql
ALTER TABLE public.<table_name> ENABLE ROW LEVEL SECURITY;
```

### 8.2 Strict Policy Rules
- **User-Owned Data**: Tables storing user data (profiles, user credits, render jobs) must enforce user ownership:
  ```sql
  CREATE POLICY "Users can only access own data" ON public.<table_name>
    FOR ALL USING (auth.uid() = user_id);
  ```
- **Internal / Backend Tables**: Tables storing internal audit logs, render metrics, or billing secrets must revoke all access from public and authenticated roles:
  ```sql
  REVOKE ALL ON TABLE public.<internal_table> FROM anon, authenticated;
  ```
- **Service Role Isolation**: The `SUPABASE_SERVICE_ROLE_KEY` bypasses RLS and must strictly remain on the server in Next.js Route Handlers. It must NEVER be prefixed with `NEXT_PUBLIC_` or bundled in client code.

---

## 9. Global UI/UX Brand Guidelines & Design Tokens

### 9.1 Theme & Color Palette
- **Background**: Deep Zinc Dark (`#09090b` / `zinc-950`), secondary surface (`#18181b` / `zinc-900`).
- **Borders & Dividers**: Subtle frosted borders (`border-white/10` or `border-zinc-800`).
- **Primary Accent**: Emerald / Mint (`#10b981` / `#34d399`) for actions, primary CTAs, and active status indicators.
- **Secondary Accent**: Electric Indigo / Violet (`#6366f1` / `#8b5cf6`) for AI features, badges, and gradient highlights.
- **Text Hierarchy**: Primary headings (`text-white`, font weight 700/800), body text (`text-zinc-300`), secondary labels (`text-zinc-500`).

### 9.2 Zero Eyebrow Pill Badge Policy (Enterprise Standard)
- **Forbidden**: Never place small rounded-pill eyebrow tags, kicker chips, or spark badges (e.g. `✨ THE NO-CODE VIDEO TRANSFORMATION`) above H1, H2, or section headlines.
- **Brand Standard**: Follow the bold, clean, uncluttered visual aesthetic of modern enterprise platforms (Apple, Google, Stripe). Keep section titles confident and direct so the reader's focus is immediately on the core message.

### 9.3 Clean Navigation Architecture
- **No Non-Functional Header Switchers**: Never put a non-functional language toggle (EN/HI) in the navigation header.
- **Dedicated Public Landing Links**: Links inside the 'Products' dropdown and mobile drawer must point directly to public marketing pages (e.g., `/faceless-video`, `/auto-caption-generator`), while 'Get Started' and 'Dashboard' buttons navigate directly to the authenticated studio.

---

## 10. Shared UI Components & Studio Workflows

All 15 video studio workspaces inside `/dashboard` follow a unified 3-step creation flow:

1. **Step 1: Input & Media Upload**
   - Drag-and-drop zone with instant file validation.
   - Real-time file duration preview and waveform calculation.
   - Helpful notice: *"Videos and audio longer than 90 seconds are supported. Only the first 90 seconds will be used."* (for 9:16 short-form tools).
2. **Step 2: Creative Customization**
   - Subtitle animation style selector (Bionic, Bounce, Glow, Karaoke, Minimal).
   - Visual background source toggle (AI Stock Library vs. Custom User Media).
   - Audio soundtrack volume balance and optional sound effects toggle.
3. **Step 3: Cloud Render & Real-Time Monitor**
   - One-click render trigger displaying exact credit cost before confirmation.
   - Resilient status polling with animated progress bar and step-by-step indicator.
   - Durable job persistence via `localStorage` allowing users to switch tabs or minimize their browser without losing active renders.

---

## 11. End-to-End Video Generation Pipeline

The rendering lifecycle coordinates frontend upload, server-side planning, cloud transcription, and serverless rendering:

```mermaid
sequenceDiagram
    autonumber
    actor Creator as User / Creator
    participant Web as Next.js Web App (/dashboard)
    participant API as /api/reels/jobs
    participant S3 as AWS S3 Storage
    participant Groq as Groq Whisper Cloud API
    participant Lambda as AWS Lambda Remotion Cloud
    
    Creator->>Web: Select Video Type & Upload Media (Audio/Video)
    Web->>API: Request Presigned Upload URL
    API-->>Web: Return Secure Presigned S3 URL
    Web->>S3: Direct Binary Upload
    Web->>API: Dispatch Render Job (Upload URL, Studio Settings)
    API->>API: Deduct User Credits & Create Supabase Job Record
    API->>S3: Extract 16kHz Mono Audio Stream
    API->>Groq: Send Audio Stream for Word-Level Transcription
    Groq-->>API: Return Millisecond Timestamped Words
    API->>API: Execute Template Reel Planner (Beats, Subtitles, B-Roll Cues)
    API->>Lambda: Invoke Remotion Cloud Render (Props, Template ID)
    Lambda-->>API: Acknowledge Render Job Started
    loop Every 2 Seconds
        Web->>API: Poll Job Status (/api/reels/jobs/status)
        API->>Lambda: Check AWS Lambda Progress
        Lambda-->>API: Progress Percentage & Frame Count
        API-->>Web: Return Live Progress (e.g., 65%)
    end
    Lambda->>S3: Output Completed 1080p MP4
    Lambda->>API: Webhook Callback (Render Complete)
    API-->>Web: Return Secure S3 Download URL (48-Hour Expiry)
    Creator->>Web: Preview Video & Download MP4
```

---

## 12. AI Providers, Transcription & Fallback Policy

### 12.1 Primary Speech-to-Text: Groq Whisper Cloud API
- **Model**: `whisper-large-v3-turbo`.
- **Performance**: Millisecond-accurate word timestamps with lightning-fast cloud response (~1–3 seconds for 90s audio).
- **Audio Optimization**: Audio files are always converted to lightweight 16kHz mono streams before sending to the Groq API. Never pass raw multi-gigabyte video containers to transcription endpoints.

### 12.2 Mandatory Fallback: Google Gemini 2.0 Flash
- **Deployment**: Google Cloud asia-south1.
- **Failover Trigger**: If Groq encounters rate limits (HTTP 429), temporary cloud downtime, or socket timeouts, the pipeline automatically routes transcription to Gemini 2.0 Flash without failing the user's render job.
- **AI Scene Direction**: Gemini 2.0 Flash is also utilized for semantic B-roll keyword extraction and whiteboard visual script generation.

### 12.3 OpenAI Deprecation
- OpenAI has been completely removed from the project. No OpenAI libraries, endpoints, or keys are used anywhere in the codebase.

### 12.4 Subtitle & Caption Language Policy
- **Supported Transcription Languages**: Groq Whisper handles transcription in **English** and **Roman Hinglish** only.
- **No Paid Multi-Language Translation**: Multi-language translation is paused; never introduce paid external translation APIs.
- **Roman Script Mandate**: Hindi/Hinglish speech must output clean **Roman Hinglish** captions (never Devanagari script).
- **Fresh Per-Render Captions**: Every render generates fresh captions strictly from the current uploaded/imported media.

---

## 13. Remotion Cloud Rendering Engine (AWS Lambda)

### 13.1 Cloud Configuration
- **AWS Region**: `us-east-1`.
- **Lambda Function**: Pre-deployed Chromium rendering cluster configured via `@remotion/lambda`.
- **S3 Bucket**: `remotionlambda-useast1-2zq6twaok1`.
- **Frame Rate**: Strictly 30 FPS across all compositions for optimal smoothness and fast render throughput.
- **Resolution**:
  - 16:9 Long-Form: 1920 × 1080 (Full HD Widescreen).
  - 9:16 Short-Form: 1080 × 1920 (Full HD Vertical).

### 13.2 Asset Lifecycle & Security
Rendered MP4 video outputs are stored in S3 with a standard 48-hour lifecycle policy. After 48 hours, temporary render binaries are automatically pruned to prevent cloud storage bloat.

---

## 14. API Architecture & Backend Route Handlers

All video operations are handled by secure serverless route handlers:

- `POST /api/media/upload`: Generates secure presigned AWS S3 URLs for direct client uploads, eliminating payload size limits on Cloud Run.
- `POST /api/reels/jobs`: Validates credit balances, extracts audio, invokes speech transcription, builds deterministic composition props, and triggers AWS Lambda.
- `GET /api/reels/jobs/status?jobId=...`: Returns real-time render percentage, current stage, and output download URL when completed.
- `POST /api/webhooks/render`: Internal webhook handler invoked by AWS Lambda upon render completion or failure.
- `GET /api/user/credits`: Retrieves current user credit balance and daily free quota usage.

---

## 15. Cloud Infrastructure, Hosting & Deployments

- **Production Domain**: `https://www.itnavideo.com`
- **Web App Hosting**: **Google Cloud Run** (`itnavideo-web` in project `geometric-hull-501707-m2`, region `us-central1`). Deployed from the local machine via `npm run deploy:cloud`.
- **Rendering Infrastructure**: **AWS Lambda** (`us-east-1`).
- **Database & Auth**: **Supabase** (Managed PostgreSQL with SSR cookie handling).
- **Static Assets & Demo Media**: **Cloudinary** (Folder: `itnavideo12345`, Cloud Name: `dhouh9idx`).

---

## 16. Master Video Duration, Aspect Ratio & Credit Pricing System

> [!IMPORTANT]
> **Strict Aspect Ratio & Duration Boundary**:
> - **16:9 Widescreen Videos**: Up to 5 minutes (300 seconds). Credit rate: **1 minute = 1 credit** (1m=1, 2m=2, 3m=3, 4m=4, 5m=5 credits).
> - **9:16 Vertical Shorts**: Up to 90 seconds (90s / 2700 frames @ 30fps). Credit rate: **1 credit flat** per video.
> - **Automatic First-90s Trimming**: Users can upload longer files (e.g. 2 minutes or 5 minutes) to 9:16 tools without upload errors. The system automatically trims and uses the first 90 seconds.
> - **Viral Clips (`longVideoClips`)**: Up to 2 hours of input media; outputs 30s–60s viral shorts at **1 credit per clip**.
> - **Free Daily Quota**: YouTube Subtitles Generator and Auto Caption Reel include **5 Free Videos daily** (0 credits consumed).

### Complete Master Studio Matrix (15 Active Tools)

| Category | Studio Name | Slug | Ratio | Max Duration | Credit Cost | Output Format |
| :--- | :--- | :--- | :---: | :---: | :---: | :--- |
| **16:9 Long-Form** | **Faceless Video Generator** | `faceless-video` | 16:9 | 5 Minutes | 1 Min = 1 Credit | 1080p MP4 |
| **16:9 Long-Form** | **Book Summary Video** | `book-summary` | 16:9 | 5 Minutes | 1 Min = 1 Credit | 1080p MP4 |
| **16:9 Long-Form** | **Image to Video AI** | `image-to-video-ai` | 16:9 | 5 Minutes | 1 Min = 1 Credit | 1080p MP4 |
| **16:9 Long-Form** | **YouTube Subtitles Generator** | `youtube-subtitles-generator` | 16:9 | 5 Minutes | **FREE • 5 Daily** | 1080p MP4 / SRT / VTT |
| **16:9 Long-Form** | **AI Video Generator** | `ai-video-generator` | 16:9 | 5 Minutes | 1 Min = 1 Credit | 1080p MP4 |
| **16:9 Long-Form** | **Talking Head Video (16:9)** | `talking-head-video` | 16:9 | 5 Minutes | 1 Min = 1 Credit | 1080p MP4 |
| **9:16 Short-Form** | **Auto Caption Reel Generator** | `auto-caption-generator` | 9:16 | 90 Seconds | **FREE • 5 Daily** | 1080p Vertical MP4 |
| **9:16 Short-Form** | **Faceless Shorts Generator** | `faceless-shorts` | 9:16 | 90 Seconds | 1 Credit Flat | 1080p Vertical MP4 |
| **9:16 Short-Form** | **Compare Explainer Video** | `compare-explainer` | 9:16 | 90 Seconds | 1 Credit Flat | 1080p Vertical MP4 |
| **9:16 Short-Form** | **Whiteboard Animation Generator** | `whiteboard-video` | 9:16 | 90 Seconds | 1 Credit Flat | 1080p Vertical MP4 |
| **9:16 Short-Form** | **Long Video to Shorts Clips** | `long-video-clips` | 9:16 | Up to 2h input | 1 Credit / Clip | 1080p Vertical MP4 |
| **9:16 Short-Form** | **Long Video Promo Generator** | `long-video-promo` | 9:16 | 90 Seconds | 1 Credit Flat | 1080p Vertical MP4 |
| **9:16 Short-Form** | **Split Screen Explainer** | `split-screen-explainer` | 9:16 | 90 Seconds | 1 Credit Flat | 1080p Vertical MP4 |
| **9:16 Short-Form** | **Talking Head Video (9:16)** | `talking-head-shorts` | 9:16 | 90 Seconds | 1 Credit Flat | 1080p Vertical MP4 |
| **Audio Utility** | **AI Audio Cleaner & Enhancer** | `ai-audio-cleaner` | Audio | 15 Minutes | 1 Credit Flat | Enhanced WAV / MP3 |

---

## 17. Video Type Documentation Index (15 Active Studios — Internal PDFs)

> [!IMPORTANT]
> **PDF-First Documentation Policy**: All video-type Markdown files in `docs/video-types/` have been retired. The **primary, verified internal documentation** for every video type is its dedicated PDF in `docs/pdfs/`. Never expose these PDFs in `public/` or via public URLs.

- **16:9 Long-Form Specifications (`docs/pdfs/`)**:
  1. [`docs/pdfs/01-ai-video-generator.pdf`](file:///c:/Itnavideo%20Company/docs/pdfs/01-ai-video-generator.pdf)
  2. [`docs/pdfs/02-faceless-video.pdf`](file:///c:/Itnavideo%20Company/docs/pdfs/02-faceless-video.pdf)
  3. [`docs/pdfs/03-talking-head-video.pdf`](file:///c:/Itnavideo%20Company/docs/pdfs/03-talking-head-video.pdf)
  4. [`docs/pdfs/04-youtube-subtitles-generator.pdf`](file:///c:/Itnavideo%20Company/docs/pdfs/04-youtube-subtitles-generator.pdf)
  8. [`docs/pdfs/08-book-summary.pdf`](file:///c:/Itnavideo%20Company/docs/pdfs/08-book-summary.pdf)
  9. [`docs/pdfs/09-image-to-video-ai.pdf`](file:///c:/Itnavideo%20Company/docs/pdfs/09-image-to-video-ai.pdf)
- **9:16 Short-Form Specifications (`docs/pdfs/`)**:
  5. [`docs/pdfs/05-auto-caption-generator.pdf`](file:///c:/Itnavideo%20Company/docs/pdfs/05-auto-caption-generator.pdf)
  6. [`docs/pdfs/06-faceless-shorts.pdf`](file:///c:/Itnavideo%20Company/docs/pdfs/06-faceless-shorts.pdf)
  7. [`docs/pdfs/07-talking-head-shorts.pdf`](file:///c:/Itnavideo%20Company/docs/pdfs/07-talking-head-shorts.pdf)
  10. [`docs/pdfs/10-compare-explainer.pdf`](file:///c:/Itnavideo%20Company/docs/pdfs/10-compare-explainer.pdf)
  11. [`docs/pdfs/11-whiteboard-video.pdf`](file:///c:/Itnavideo%20Company/docs/pdfs/11-whiteboard-video.pdf)
  12. [`docs/pdfs/12-long-video-clips.pdf`](file:///c:/Itnavideo%20Company/docs/pdfs/12-long-video-clips.pdf)
  13. [`docs/pdfs/13-long-video-promo.pdf`](file:///c:/Itnavideo%20Company/docs/pdfs/13-long-video-promo.pdf)
  14. [`docs/pdfs/14-split-screen-explainer.pdf`](file:///c:/Itnavideo%20Company/docs/pdfs/14-split-screen-explainer.pdf)
- **Audio Utility Specification (`docs/pdfs/`)**:
  15. [`docs/pdfs/15-ai-audio-cleaner.pdf`](file:///c:/Itnavideo%20Company/docs/pdfs/15-ai-audio-cleaner.pdf)

---

## 18. Homepage Documentation Reference

The marketing homepage architecture, conversion funnel mechanics, interactive studio tabs, responsive grid layouts, and copy guidelines are documented in:
- **Dedicated Homepage Specification**: [`docs/homepage.md`](file:///c:/Users/user/Downloads/itnavideo-project/docs/homepage.md)

---

## 19. Verification, Quality Assurance & Task Hygiene

### 19.1 Verification Commands
Before concluding any task or submitting changes:
```powershell
# 1. Static Type Checking (Must report 0 errors)
npx tsc --noEmit

# 2. Verify all 15 SEO Landing Pages (>1,000 words each, 15/15 PASS)
node scripts/verify-all-15-landing-pages.mjs
```

### 19.2 Zero Hanging Tasks Rule
Always inspect background processes using `manage_task` (action: `list`). Never leave lingering background commands, hanging child processes, or active dev watchers running on the development laptop.

### 19.3 Production Error & Session Auditing (PostHog API)
- **Platform:** Itnavideo uses **PostHog** (`https://us.posthog.com`, Project ID `770215`) for real-user session replays, `$exception` / `$rageclick` tracking, and render/extraction failure events (`video_render_failed`, `youtube_extract_failed`, etc.).
- **Direct API Access:** `POSTHOG_PERSONAL_API_KEY` is already configured in `.env.local` / `.env` (alongside `NEXT_PUBLIC_POSTHOG_KEY` and `NEXT_PUBLIC_POSTHOG_HOST`). Agents can query `https://us.posthog.com/api/projects/770215/query/` (HogQL) and `/api/projects/770215/session_recordings/` directly to investigate live production bugs, errors, and user sessions **without asking the user for PostHog access or Chrome remote debugging**.
- **Note on Scopes & Security:** Query Project `770215` directly (the key does not require `/api/projects/` listing), and never print, log, or commit `POSTHOG_PERSONAL_API_KEY` (§7.1).

---

## 20. Documentation Maintenance Guidelines

Follow the **"Check First, Update Dedicated PDF After"** policy:
1. **Check First**: Before modifying any video type, studio component, API route, or composition, inspect its dedicated internal PDF in `docs/pdfs/` (`01-ai-video-generator.pdf` – `15-ai-audio-cleaner.pdf`).
2. **Implement**: Perform the visual, algorithmic, AI workforce, or pipeline update.
3. **Update Dedicated PDF After (Mandatory)**: Whenever any work is done on a video type, **you MUST update that video type's dedicated PDF in `docs/pdfs/`** with the updated workflows, files, AI agents, props, render targets, and quality gates so documentation never lags behind production code. Keep all PDFs strictly internal inside `docs/pdfs/` — never copy them to `public/` or expose public URLs.
4. **Maintain Simplicity**: All documentation must be written in simple, clear, professional English without colloquialisms or historical changelog noise.
5. **Blog Inventory & SEO Tracking (`docs/BLOG_POSTS.md`)**: Whenever working on blog posts (`lib/blogPosts.ts`, `lib/conversionBlogPosts.ts`, `lib/newExpandedBlogPosts.ts`, `app/blog/`) or conducting SEO audits, always check and update `docs/BLOG_POSTS.md` (total count, publication dates, indexing status, word count, internal links, featured image, and pending SEO improvements). Target **1,500–2,500 words** for comprehensive new or expanded blog posts.
6. **Video-Type Analytics & Performance (`docs/ANALYTICS_TRACKER.md`)**: Before prioritizing improvements across video types, check `docs/ANALYTICS_TRACKER.md` (and refresh it via `node scripts/sync-analytics-tracker.mjs`) to see Previous 30d vs. Current 30d visitor traffic and render success/failure rates per video type.
7. **AWS S3 Asset Inventory (`docs/AWS_S3.md`)**: Whenever assets are added to, removed from, indexed, or wired in AWS S3 (`remotionlambda-useast1-2zq6twaok1`), run `node scripts/sync-aws-s3-doc.mjs` to update `docs/AWS_S3.md` with live bucket counts, alpha-transparency stats, indexing status, and MB/GB storage usage.
8. **Video Types Error & Quality Tracker (`docs/VIDEO_TYPES_ERRORS.md`)**: Whenever working on, debugging, testing, or modifying any video type, Remotion template, or render pipeline, **always check `docs/VIDEO_TYPES_ERRORS.md` first** to review known errors, expected behaviors, and quality requirements — and update it with any newly discovered root causes, fixes, verification results, and remaining issues.

---

## 21. Autonomous Motion Graphic Library & Semantic Pipeline

Itnavideo integrates a verified catalog of **1,282 modular broadcast motion graphic components** across **68 categorical subdirectories** (`remotion/library/`), registered in `remotion/library/registry.ts`.

### 21.1 Core Policies
- **Zero Manual UI Button Mandate**: Itnavideo is an autonomous AI-first platform. Never present a manual "Add Graphic Overlay" button to users. The AI Scene Planner and Production Crew autonomously scan spoken audio and narration to dynamically select and attach components.
- **Semantic Matching Engine**: `services/ai/componentMatcher.ts` evaluates words against a weighted inverted index (Name/ID: 2.0, Category: 1.5, Description: 0.8; threshold >= 1.8). Matched components are assigned to `SceneBlueprintItem.overlayComponent`.
- **Dynamic 3D Remotion Host**: `remotion/components/DynamicLibraryHost.tsx` renders matched components inside `FACELESS_SHORTS` (9:16) and `FACELESS_LONG_VIDEO` (16:9) with Vox-style 3D perspective tilt (`perspective(1000px) rotateX(4deg) rotateY(-3deg)`), subtle breathing float, and spring damping.
- **Dedicated Specification**: [`docs/REMOTION_COMPONENT_LIBRARY.md`](file:///c:/Users/user/Downloads/itnavideo-project/docs/REMOTION_COMPONENT_LIBRARY.md)

### 21.2 CREATIVE ASSETS Architecture (`remotion/creative-assets/`)
- **Single Unified Name**: **`CREATIVE ASSETS`** (`remotion/creative-assets/`) is the central programmable visual engine shared across all 15 video studios.
- **Strict Aspect-Ratio Isolation**:
  - `remotion/creative-assets/16x9/register16x9.ts` — Auto-tags `aspectRatio: '16:9'` (`1920×1080`).
  - `remotion/creative-assets/9x16/register9x16.ts` — Auto-tags `aspectRatio: '9:16'` (`1080×1920`).
  - Assets are indexed by `(aspectRatio + id)` in `engine/registry.ts` so `16:9` and `9:16` packs never collide or mix.
- **4-Stage Scene Composer (`engine/composer.ts`)**:
  1. **Filter**: Aspect ratio, script word length, available media, and scene density constraints.
  2. **Rank**: Semantic intent, length fit, recent-scene variety (with `supportsEditorialSeries` / `allowEditorialRepeat` for numbered steps).
  3. **Combine & Validate**: Enforces `zIndex` layer ordering (`CATEGORY_Z_INDEX`), **max 1 Hero per scene**, **max 2 simultaneous entrance animations** (auto-staggering 3rd+ motions via `enterDurationMs`), **>= 30% remaining canvas whitespace**, and dynamic caption space reclamation when `captionsEnabled: false`.
  4. **Adapt**: Each manifest supplies its own `adaptProps(req)` adapter (scales cleanly to 500+ assets).
- **16:9 Heading & Subheading Stock (`FACELESS_LONG_VIDEO/components/`)**:
  - **12 Main Headings** (`headings/headingRegistry.ts` + `headings/registerHeadings.ts`): `editorial-marker`, `mask-line-reveal`, `left-accent-bar`, `split-weight`, `outline-to-fill`, `numbered-chapter`, `bracket-frame`, `underline-draw`, `terminal-cursor`, `inverted-box`, `kinetic-skew`, `minimal-quote`.
  - **6 Supporting Subheadings** (`subheadings/subheadingRegistry.ts` + `subheadings/registerSubheadings.ts`): `clean-muted`, `eyebrow-pill`, `hairline-rule`, `lead-dash`, `monospace-tag`, `accent-dot`.
- **9:16 Shorts Pack (`FACELESS_SHORTS/components/registerShortsHeadingsToCreativeAssets.tsx`)**: Vertical-first `shorts-punch`, `shorts-box-hook`, and `shorts-centered`.

---

## 22. Layer Ownership Architecture & Precise Code Coordination

> [!IMPORTANT]
> **Core Doctrine**: Layers are not managed by one director. Each layer has exactly one owner, and most owners are **code, not AI**. One AI managing everything is guaranteed to fail.
>
> - **AI = Judgment**: What, which, and in what order.
> - **Code = Precision**: Where, when, how big, and how loud.

### 22.1 Layer Ownership Matrix

| Layer | Owner | Decides |
| :--- | :--- | :--- |
| **Narration + Timing** | Groq Whisper (Data) | Exact word-level timestamps (ms-accurate) |
| **Scene Structure, Component Choice, Text** | AI Director (Gemini 2.0 Flash) | What each scene says and shows (blueprint only) |
| **Component Visuals (Cards, Hook, Stat)** | Component Code (Remotion TSX) | Size, color, position, spring animation |
| **Captions** | Caption Module (Code) | Word chunking, kinetic highlight, bottom zone position |
| **Background Music + Ducking** | Audio Mixer (Code) | Envelope volume dynamically derived from word timings |
| **Sound Effects** | SFX Planner (Code) | Exactly one pop per card/icon entrance, from plan |
| **Icons / Images** | Asset Picker (AI suggests, Code enforces rules) | Which asset, slot budget, cooldown/no-repeat |
| **Transitions** | Theme Config (Code) | Fixed 8-frame crossfade / wipe |

*The AI Director only writes the small scene plan. It never touches music volumes, caption placements, coordinates, or pixel sizes.*

### 22.2 Five Execution Reliability Safeguards

1. **A Shared Contract**: Every layer follows strict contractual constraints: allowed safe zone, time range (word anchors), and z-index priority. Captions own the bottom safe zone (`y: 860→1000px` in 16:9; `bottom: 230px` in 9:16), and no other visual layer may enter it.
2. **A Coordinator Made of Code**: After all owners produce their output, the Remotion compilation pipeline merges everything into a unified timeline. If two layers collide, priority determines the outcome: `Heading > Main Visual > Icon > Decoration`. The lower priority layer is shrunk, delayed, or dropped.
3. **Validators per Layer**: Each owner is verified in isolation:
   - Captions must cover 100% of spoken words without gaps.
   - Music volume must never exceed safe ducking thresholds.
   - Icons must stay within element density budgets.
   - Visuals must never cross boundary safe zones. A validation failure points to exactly one layer.
4. **Fix Only the Broken Piece**: If Scene 3 fails validation, the error is isolated and returned to the AI for that scene only with one retry, followed by a deterministic fallback component. Unaffected scenes are preserved untouched.
5. **Visual Check After Render**: Automated validation extracts 2–3 frames per scene to inspect for text overlap or clipping (code-based pixel analysis first, with vision AI invoked only for flagged edge cases).

### 22.3 The Factory Floor QA Supervisor & Inspection Gatekeeper (Audit Before Dispatch)

> [!IMPORTANT]
> **The Factory Gatekeeper Rule**: In a manufacturing plant, line workers may claim their task is finished, but goods **never ship to customers** without the Floor Quality Supervisor stamping the inspection sheet. Similarly, layer owners (caption module, SFX planner, component code) submit their output, but the **Pre-Render QA Gatekeeper (Code)** runs a 7-point audit before Remotion Lambda renders a single frame.

#### The 7-Point Pre-Render Inspection Checklist

```mermaid
flowchart TD
    Workers["🛠️ Layer Owners Finish Work<br/>(Captions, Assets, Charts, Audio)"] --> Gatekeeper["🔍 Factory QA Gatekeeper (Code Supervisor)"]
    
    subgraph Inspection ["7-Point Quality Audit Checklist"]
        Gatekeeper --> C1["1. Word Coverage (100% words synced, no gaps)"]
        Gatekeeper --> C2["2. Safe-Zone Clearance (No bleed into 76px top / 128px bottom)"]
        Gatekeeper --> C3["3. Cooldown Audit (Zero reused assets or stickmen)"]
        Gatekeeper --> C4["4. Audio Balance (BGM ducked to 0.06, zero clipping)"]
        Gatekeeper --> C5["5. SFX Precision (Exact frame sync, no ghost cues)"]
        Gatekeeper --> C6["6. Typography Wrap (Zero orphan words or line overflow)"]
        Gatekeeper --> C7["7. Contrast Ratio (>= 4.5:1 text-to-canvas legibility)"]
    end

    Inspection --> Decision{"All 7 Checkpoints<br/>Passed?"}
    Decision -->|✅ APPROVED| Ship["🚀 Dispatched to AWS Lambda (Fast 1080p Render)"]
    Decision -->|❌ DEFECT FOUND| Rework["⚠️ Rework Station (Fix only the broken layer)"]
    Rework -->|Auto-clamp or 1 targeted retry| Inspection
```

| Checkpoint | What Manager Checks | Failure Consequence & Auto-Fix |
| :--- | :--- | :--- |
| **1. Word Coverage Audit** | Every single word from Groq Whisper has a valid subtitle chunk and timestamp. | Subtitle gaps filled; orphan words auto-merged. |
| **2. Safe-Zone Boundary Audit** | No visual, card, or heading enters top 76px or bottom 128px subtitle zone. | Element container automatically clamped to `maxContentWidth` (1620px) / `availableHeight` (876px). |
| **3. Asset Cooldown Audit** | No icon, sticker, photo, or vector graphic is reused across consecutive scenes. | Duplicate asset ejected; deterministic fallback vector or procedural shape substituted. |
| **4. Audio Decibel Audit** | BGM volume drops smoothly to ducking level (0.06) during narration; master audio stays below $-1.5\text{ dBFS}$. | Audio envelope curves re-clamped in code; zero audio distortion or voice drowning. |
| **5. SFX Timing Audit** | Every SFX cue matches a real visual event frame; zero ghost SFX cues. | Unmatched SFX cues pruned from composition props. |
| **6. Typography Wrap Audit** | Headings fit within 2 lines max; no single orphan word dropped onto line 3. | Font scale factor auto-reduced by 8% or text re-wrapped cleanly. |
| **7. Contrast & Border Audit** | Text contrast ratio is $\ge 4.5:1$; zero PPT-style card borders on white canvas. | Border tokens stripped to `none`; high-contrast text color enforced. |

#### Quarantine & Rework Protocol
- **Zero Lambda Waste**: If a defect is discovered, rendering is paused before triggering expensive AWS Lambda Chromium workers.
- **Micro-Repair**: Only the specific defective layer is repaired. If the SFX is misaligned, the scene text and narration are untouched.
- **Fail-Safe Fallback**: If a complex custom component fails structural checks, the compiler swaps in a certified fallback component (`StudioCard` or `SceneHeader`) so the user receives a flawless, ready-to-publish video in under 2 minutes.

### 21.3 Dynamic Reusable Component Customization Policy
- **Never Copy-Paste As-Is**: Reusable components in `remotion/library/` and `remotion/creative-assets/` must NEVER be rendered with static/hardcoded default text, step counts, labels, or placeholder chart values.
- **Content-Driven Props (`adaptProps`)**: Every curated component registered in `remotion/creative-assets/16x9/registerCuratedLibrary.ts` uses `adaptCuratedComponentProps` (`remotion/creative-assets/16x9/curatedPropsAdapters.ts`) to dynamically bind `title`, `subtitle`, `steps` (exact item count: 3 if 3, 4 if 4, etc.), `chartData`, `comparison`/`pros`/`cons`, `numberStat`, and `theme`/`accentColor` from the actual video/scene content.

### 21.4 Selective Handwriting & Hand-Drawn Annotation Policy
- **Annotations Only**: Handwriting fonts and hand-drawn SVG arrows (`callout:handwritten-note` in `remotion/creative-assets/16x9/callouts/textCallouts.tsx`) must ONLY be used selectively for short notes (`<= 42` chars), key emphasis, or creator-style annotations — **never** for regular headings, subheadings, or subtitles/captions.

### 21.5 Unified Video Design System Rules
1. **Single Token Bridge**: Always bridge `VideoVisualTheme` (`services/design/visualDesignSystem.ts`) into CREATIVE ASSETS via `videoThemeToCreativeTokens()` (`remotion/creative-assets/engine/themeBridge.ts`) so every scene, heading, chart, and annotation shares one palette and font pair.
2. **Broadcast Typography & Spacing Floors**: Enforce `VIDEO_DESIGN_FLOORS` (`44px+` headings, `28px+` card titles, `18px+` labels/body, `8px 12px` compact video card padding — zero PPT double-padding).
3. **Role-Locked Fonts**: Display/Headings (`Plus Jakarta Sans` / `Montserrat` or `Lora` editorial), Body/Data (`Inter` / `DM Sans`), Handwriting (`Caveat` / `Kalam` annotations only).
4. **Surface & Contrast Discipline**: Strictly Dark Cinema or Light Editorial (`>= 4.5:1` contrast); avoid heavy PPT card borders on transparent/editorial canvases.
5. **Safe-Zone & Motion Budget**: Respect caption safe-zones (`128px` 16:9 / `360px` 9:16), max 1 hero per scene, `>= 30%` breathing room, and max 2 simultaneous animations.

---

## 22. Unified SVG Hub, Studio UI & Faceless 16:9 AI Workforce

### 22.1 Independent SVG Hub (`svg-hub/`)
- **Single Source for All Video SVGs**: `svg-hub/` consolidates all video-renderable SVGs under one roof and is **100% independent** of `components/studio/` (legacy `UILibrary/` has been completely removed):
  - `svg-hub/elements/`: 101+ individually filed, `pathLength={100}` curated SVG elements (`registry.ts`, `draft.tsx`, `assets/`).
  - `svg-hub/scenes/`: Animated SVG micro-template scenes (`microTemplatesIndex.ts`, `MicroTemplateRenderer.tsx`).
  - `svg-hub/charts/`: Charts, diagrams, comparisons, UI mockups, and editorial SVG components (`registry.ts`).
  - `svg-hub/employee.ts` (`SvgEmployee`): Unified AI employee API (`getSvgSummary`, `searchSvgs`, `pickSvgForScene`, `getElementSvgById`) covering elements, scenes, charts/diagrams, and shared graphics.
- **Individual SVG File Rule**: Every curated SVG element must live in its own separate file under `svg-hub/elements/assets/<category>/<id>.tsx`.

### 22.2 Studio UI (`components/studio/`)
- All user-facing studio UI pickers (`BackgroundMusic`, `SoundEffects`, `AudioDucking`, `VideoFontPicker`, `VideoBackgroundColorPicker`, `VideoCaptionStylePicker`, `KineticCaptionLiveRenderer`, `SvgAssetPicker`) live in `components/studio/`. Never recreate a separate `UILibrary/` root directory.

### 22.3 Faceless 16:9 AI Workforce & Deduplicated Shared Components
- **Autonomous Workforce Enabled by Default**: `FacelessVideoPageClient.tsx` enables `useAutonomousWorkforce = true` by default (including single-scene & transcript re-plans), routing through `planFaceless16x9Autonomous()` (`services/workforce/teams/faceless16x9/faceless16x9Team.ts`):
  - `creativeDirector.ts`: Authors bespoke `CreativeBrief` (tone, recommended background/visual theme, typography pairing — auto-applied in `FacelessVideoPageClient.tsx`).
  - `sceneAndVisualDirector.ts`: LLM-directed per-scene `layoutType`, `visualApproach` (`cinematic_broll`, `editorial_split`, `data_focal`, `svg_explainer`), concrete `brollSearchQuery`, zero duplicate S3 B-roll, and non-repeating `svgAssetId`s via `SvgEmployee`.
  - `motionDirector.ts`: LLM-directed narrative transitions, `cameraMotion`, `shotType`, and `cinematography` (preserved through `jobs/route.ts` when `userProvidedScenes` is supplied).
  - Pre-Render Critic Gate: Audits consecutive layout repeats, heading lengths, and duplicate `svgAssetId`s before Cloud Run dispatch.
- **Editor & Renderer Guarantees**: `CustomComponentRenderer.tsx` inherits user `palette` (`BackgroundColorPalette`) for all 7 custom components; `VideoMonitor.tsx` preloads SFX, mirrors `AudioRenderer.tsx` ducking/silence drops, and auto-refreshes expired S3 voiceover URLs via `/api/media/presign`; `InteractiveRenderEngine.tsx` uses a `3%` initial rendering fallback (preventing `35%` progress locks).
- **Shared Video Components**: `VideoTypes/FACELESS_LONG_VIDEO/` re-exports identical shared graphics/overlays directly from `video-components/shared/` so fixes (e.g., `HandwritingHighlight`, `CurvedRoadmapInfographic`, `WatercolorMap`) apply across 16:9, Shorts, and Whiteboard simultaneously.

---

## 23. Automated CI/CD, 15 Dedicated Audit Agents & 48h R2 Export Auditor

- **GitHub Actions Auto-Deploy (`.github/workflows/deploy.yml`)**: Every push to `main` runs `npx tsc --noEmit` and automatically deploys `itnavideo-web` to Google Cloud Run (`us-central1`, project `geometric-hull-501707-m2`) via `GCP_SA_KEY` secret — zero manual local `gcloud` login required.
- **15 Dedicated Per-Video-Type Audit Agents (`services/workforce/auditAgents.ts`)**: Every active studio (`facelessVideo`, `aiVideoGenerator`, `talkingHeadVideo`, `youtubeSubtitleGenerator`, `autoCaption`, `facelessShorts`, `talkingHeadShorts`, `bookSummary`, `imageToVideoAi`, `compare`, `whiteboardVideo`, `longVideoClips`, `longVideoPromo`, `splitScreenExplainer`, `audioClean`) has its own specialized `VideoTypeAuditSpec` with tailored aspect ratio, max duration, stall threshold (`50s–120s`), target render speed, and quality checks.
- **Global Progress Watchdog (`services/supabase/renderJobsLedger.ts`)**: `detectStalledRenderJobs()` checks active `render_jobs` across all 15 studios against each studio's dedicated `stallThresholdSec` to catch frozen or fake progress.
- **48-Hour Cloudflare R2 Export Auditor (`app/api/cron/audit-r2-exports/route.ts`)**: Protected by `CRON_SECRET` and scheduled every 2 hours (`0 */2 * * *`) via Google Cloud Scheduler (`itnavideo-audit-r2-exports`). Audits exported MP4s within the 48h R2 retention window via `runDedicatedVideoTypeAudit()` + `inspectRenderedMp4()`, logging audio/frame/duration/speed findings into `workforceStore`.





