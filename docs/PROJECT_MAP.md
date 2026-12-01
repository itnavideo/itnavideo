# ITNAVIDEO — Project File Map
**Version:** 2026-12 | **Print:** A4 Portrait | **Purpose:** Developer Reference

---

## QUICK REFERENCE — Architecture at a Glance

```
USER BROWSER
    │
    ▼
app/  (Next.js Pages + API Routes)
    │
    ├── Dashboard Pages  ──►  components/dashboard/  (Studio UIs)
    │
    └── API Routes
            │
            ├── /api/reels/jobs          ◄── MAIN render dispatcher
            ├── /api/reels/plan-*        ◄── AI planning per video type
            └── /api/billing/            ◄── Credits & access control
                    │
                    ▼
            services/  (AI, Billing, Media, Transcription)
                    │
                    ▼
            remotion/  (Video Rendering Engine)
                    │
                    ├── creative-assets/  ◄── CENTRAL visual engine
                    └── templates/        ◄── Compositions per video type
                            │
                            ▼
                    AWS Lambda (Cloud Render → S3)
```

---

## SECTION 1 — Root Files

| File | Purpose |
|---|---|
| `AGENTS.md` | Master rules for all AI agents — read this first |
| `package.json` | Dependencies + build scripts |
| `tsconfig.json` | TypeScript strict config |
| `next.config.ts` | Next.js configuration |
| `.env.example` | All env variable names (blank values only) |
| `.env.local` | Real API keys — git ignored, never commit |

---

## SECTION 2 — app/ Pages

### 2A. Public Marketing Pages

| File | URL | Purpose |
|---|---|---|
| `app/page.tsx` | `/` | Homepage |
| `app/layout.tsx` | — | Root HTML layout + providers |
| `app/globals.css` | — | Tailwind v4 design tokens |
| `app/faceless-video/page.tsx` | `/faceless-video` | Landing page |
| `app/faceless-shorts/page.tsx` | `/faceless-shorts` | Landing page |
| `app/auto-caption-generator/page.tsx` | `/auto-caption-generator` | Landing page |
| `app/book-summary/page.tsx` | `/book-summary` | Landing page |
| `app/compare-explainer/page.tsx` | `/compare-explainer` | Landing page |
| `app/whiteboard-video/page.tsx` | `/whiteboard-video` | Landing page |
| `app/image-to-video-ai/page.tsx` | `/image-to-video-ai` | Landing page |
| `app/ai-video-generator/page.tsx` | `/ai-video-generator` | Landing page |
| `app/talking-head-video/page.tsx` | `/talking-head-video` | Landing page |
| `app/talking-head-shorts/page.tsx` | `/talking-head-shorts` | Landing page |
| `app/ai-audio-cleaner/page.tsx` | `/ai-audio-cleaner` | Landing page |
| `app/long-video-clips/page.tsx` | `/long-video-clips` | Landing page |
| `app/long-video-promo/page.tsx` | `/long-video-promo` | Landing page |
| `app/split-screen-explainer/page.tsx` | `/split-screen-explainer` | Landing page |
| `app/youtube-subtitles-generator/page.tsx` | `/youtube-subtitles-generator` | Landing page |
| `app/pricing/page.tsx` | `/pricing` | Pricing page |
| `app/blog/page.tsx` | `/blog` | Blog listing |
| `app/blog/[slug]/page.tsx` | `/blog/:slug` | Blog post |
| `app/about/page.tsx` | `/about` | About page |
| `app/contact/page.tsx` | `/contact` | Contact form |
| `app/login/page.tsx` | `/login` | Login |
| `app/signup/page.tsx` | `/signup` | Sign up |
| `app/sitemap.ts` | `/sitemap.xml` | Auto-generated sitemap |
| `app/robots.ts` | `/robots.txt` | robots.txt |

### 2B. Dashboard Studio Pages

| File | Studio | Type | Free? |
|---|---|---|---|
| `app/dashboard/page.tsx` | Dashboard Home | — | — |
| `app/dashboard/layout.tsx` | Shell Layout | — | — |
| `app/dashboard/faceless-video/page.tsx` | Faceless Video | 16:9 | No |
| `app/dashboard/faceless-shorts/page.tsx` | Faceless Shorts | 9:16 | No |
| `app/dashboard/auto-caption/page.tsx` | Auto Caption | 9:16 | **YES** |
| `app/dashboard/youtube-subtitles/page.tsx` | YouTube Subtitles | 16:9 | **YES** |
| `app/dashboard/compare-explainer/page.tsx` | Compare Explainer | 9:16 | No |
| `app/dashboard/whiteboard-video/page.tsx` | Whiteboard Video | 9:16 | No |
| `app/dashboard/book-summary/page.tsx` | Book Summary | 16:9 | No |
| `app/dashboard/image-to-video/page.tsx` | Image to Video | 16:9 | No |
| `app/dashboard/ai-video-generator/page.tsx` | AI Video Generator | 16:9 | No |
| `app/dashboard/talking-head-video/page.tsx` | Talking Head Video (16:9) | 16:9 | No |
| `app/dashboard/talking-head-shorts/page.tsx` | Talking Head Video (9:16) | 9:16 | No |
| `app/dashboard/audio-cleaner/page.tsx` | Audio Cleaner | Audio | No |
| `app/dashboard/long-video-clips/page.tsx` | Long Video Clips | 9:16 | No |
| `app/dashboard/long-video-promo/page.tsx` | Long Video Promo | 9:16 | No |
| `app/dashboard/split-screen-explainer/page.tsx` | Split Screen | 9:16 | No |

---

## SECTION 3 — app/api/ Routes

### 3A. Render Pipeline (Core)

| Endpoint | Method | Purpose |
|---|---|---|
| `/api/reels/jobs` | POST | **MAIN** — transcribe, plan, credit check, Lambda trigger |
| `/api/reels/jobs/status` | GET | Poll Lambda render progress |
| `/api/reels/jobs/cancel` | POST | Cancel active render job |
| `/api/reels/jobs/presign` | POST | S3 presigned URL for job assets |

### 3B. AI Planning (Per Video Type)

| Endpoint | Purpose |
|---|---|
| `/api/reels/plan-faceless-video` | 16:9 Faceless Video — full AI scene blueprint |
| `/api/reels/plan-faceless-shorts` | 9:16 Shorts — scene blueprint |
| `/api/reels/plan-book-summary` | Book Summary planner |
| `/api/reels/plan-whiteboard` | Whiteboard video planner |
| `/api/reels/plan-ai-video` | AI Video Generator planner |
| `/api/reels/transcribe` | Standalone audio transcription |
| `/api/reels/subtitles/export` | SRT / VTT subtitle export |
| `/api/reels/history` | User render history |

### 3C. Media

| Endpoint | Purpose |
|---|---|
| `/api/media/presign` | Generate S3 presigned upload URL |
| `/api/media/youtube-audio` | Extract audio from YouTube link |
| `/api/media/cloudinary-upload` | Upload to Cloudinary CDN |

### 3D. Billing & Auth

| Endpoint | Purpose |
|---|---|
| `/api/billing/entitlement` | User plan + credit balance check |
| `/api/billing/history` | Transaction history |
| `/api/create-order` | Create Razorpay payment order |
| `/api/verify-payment` | Verify payment after checkout |
| `/api/razorpay/webhook` | Razorpay webhook handler |

### 3E. Admin & System

| Endpoint | Purpose |
|---|---|
| `/api/admin/stats` | Platform stats for admin panel |
| `/api/admin/cms/posts` | Blog post CRUD |
| `/api/admin/cms/pages` | CMS page CRUD |
| `/api/health` | Server health check |
| `/api/seo/indexing` | Google Search Console indexing |
| `/api/cron/blog` | Auto blog post generation (cron) |
| `/api/audio-clean` | Audio cleaning pipeline |
| `/api/ai/tts` | Text-to-speech |
| `/api/ai/analyze-image` | AI image analysis |

---

## SECTION 4 — components/

### 4A. Dashboard Studio Components

| File | Purpose |
|---|---|
| `FacelessVideoStudio.tsx` | 16:9 Faceless Video — full multi-step studio UI |
| `FacelessShortsStudio.tsx` | 9:16 Shorts studio UI |
| `FacelessStoryboardTimeline.tsx` | Storyboard scene editor with asset swap |
| `AudioCleanStudio.tsx` | Audio cleaner studio UI |
| `ImageToVideoStudio.tsx` | Image to Video studio — BGM track list also here |
| `FeaturePaywall.tsx` | Paywall screen for free users |
| `WatermarkRemoverToggle.tsx` | Paid watermark removal toggle (violet — AI feature) |
| `shared/StudioStepper.tsx` | Step indicator shared across all 15 studios |
| `shared/StudioHeader.tsx` | Studio top navigation bar |
| `subpages/FacelessVideoPageClient.tsx` | Faceless Video page — upload, plan, render logic |
| `subpages/FacelessShortsPageClient.tsx` | Faceless Shorts page client logic |
| `subpages/AudioCleanerPageClient.tsx` | Audio Cleaner page client logic |

### 4B. Landing Page Sections

| File | Purpose |
|---|---|
| `FacelessVideoFlagshipShowcase.tsx` | Homepage 16:9 video demo section |
| `DedicatedStudiosHubM3.tsx` | Homepage — all 15 studios grid |
| `DemoVideosShowcase.tsx` | Demo video player section |
| `DualFormatEngineShowcase.tsx` | 16:9 vs 9:16 comparison section |

### 4C. Layout & System

| File | Purpose |
|---|---|
| `layout/Navbar.tsx` | Global navigation bar |
| `layout/Footer.tsx` | Global footer |
| `layout/MobileNav.tsx` | Mobile drawer navigation |
| `render/InteractiveRenderEngine.tsx` | Render progress UI — polling + status display |
| `auth/AuthContext.tsx` | Supabase auth context provider |
| `analytics/PostHogProvider.tsx` | PostHog analytics event tracking |

---

## SECTION 5 — remotion/creative-assets/ ★ CENTRAL ENGINE

> **Rule:** Every visual component lives here. No template imports visuals directly.

### 5A. Engine Core

| File | Purpose |
|---|---|
| `index.ts` | Single entry point — all registrations happen here |
| `engine/registry.ts` | Map-based registry `"16:9::chart:bar" → manifest` |
| `engine/composer.ts` | Allocates slots per scene — filter → rank → validate |
| `engine/CreativeSceneRenderer.tsx` | Renders all slots as Remotion components |
| `engine/types.ts` | All TypeScript types (SceneCompositionRequest, etc.) |
| `engine/themeBridge.ts` | VideoVisualTheme → Creative Assets palette tokens |

### 5B. 16:9 Asset Packs

| File | What it registers |
|---|---|
| `16x9/registerCuratedLibrary.ts` | **80+ components** from library + graphics + infographics |
| `16x9/curatedPropsAdapters.ts` | Binds real scene data to each component's props |
| `16x9/images/imageStyles.tsx` | 15 cinematic photo effects (zoom, pan, parallax, etc.) |
| `16x9/images/s3Images.ts` | S3 image catalog + semantic keyword picker |
| `16x9/text/textBlocks.tsx` | Bullet list + body paragraph text blocks |
| `16x9/callouts/textCallouts.tsx` | Definition box, pointer arrow, handwritten note |
| `16x9/layers/backgroundLayers.tsx` | 3 animated backgrounds (grid, glow, shapes) |
| `16x9/animations/cameraMotions.tsx` | 6 camera motions (zoom-in, pan, Ken Burns, parallax) |
| `16x9/animations/objectMotions.tsx` | 9 object animations (pop, bounce, slide, reveal) |
| `16x9/transitions/textTransitions.tsx` | 2 text transitions (slide-fade, mask-wipe) |

### 5C. 9:16 Asset Packs

| File | What it registers |
|---|---|
| `9x16/register9x16.ts` | 9:16 aspect ratio asset helper |
| `9x16/images/imageStyles.tsx` | Portrait photo effects for Shorts |

### 5D. Shared & Audio

| File | Purpose |
|---|---|
| `shared/cinematicPhotoMotion.tsx` | Ken Burns + crossfade engine for photos |
| `shared/transparentCutoutMotion.tsx` | Alpha cutout float, rim-light, pop-in |
| `audio/s3AudioCatalog.ts` | Static SFX + BGM catalog — Lambda-safe, no file reads |
| `fonts/fontCatalog.ts` | Display, editorial, body, mono, handwriting stacks |

---

## SECTION 6 — remotion/library/ — 80+ Broadcast Components

> All imported via `registerCuratedLibrary.ts`. Access through Creative Assets only.

| Category | Components |
|---|---|
| **Charts** | BarChart, LineChart, AreaChart, DonutChart, PieChart, RadarChart |
| **Business** | FunnelChart, GaugeChart, PyramidChart, WaterfallChart |
| **Comparisons** | BeforeAfter, ComparisonTable, ProsCons, RankingList, Splitscreen |
| **Diagrams** | Flowchart, CycleDiagram, MindMap, NetworkDiagram, OrgChart, TreeDiagram |
| **Editorial** | ArticleCards, BreakingNewsBanner, Newspaper, QuoteLayout |
| **Graphics** | IcebergDiagram, MountainClimb, StaircaseGrowth, SpotlightReveal, ProblemSolutionVisual |
| **Network** | HierarchyGraph, NetworkMap, NodeGraph |
| **Radial** | CircularProgress, DonutProgress, RadialChart, RadialDiagram |
| **Statistics** | Counter, KPIWidget, Percentage, ProgressBar, StatCard |
| **Timelines** | Timeline, HistoryTimeline, Milestone, ProcessSteps, Roadmap |
| **UI Mockups** | BrowserWindow, ChatBubble, CodeEditor, Dashboard, MobileMockup, Terminal, Notification |

---

## SECTION 7 — remotion/templates/

### 7A. FACELESS\_LONG\_VIDEO (16:9 Main Template)

| File | Purpose |
|---|---|
| `template.tsx` | **Main composition** — primary path: CreativeSceneRenderer, fallback: renderModularScene |
| `facelessTokens.ts` | Design tokens (colors, spacing) |
| `designSystem.ts` | Typography + spacing system |
| `scenes/*.tsx` | 35+ individual scene layouts (HookScene, StatScene, ChartScene…) |
| `components/headings/` | 12 heading styles — registered into Creative Assets |
| `components/subheadings/` | 6 subheading styles — registered into Creative Assets |
| `components/Background.tsx` | Canvas background renderer |

### 7B. FACELESS\_SHORTS (9:16 Shorts Template)

| File | Purpose |
|---|---|
| `facelessTokens.ts` | 9:16 design tokens |
| `components/registerShortsHeadingsToCreativeAssets.tsx` | 3 Shorts heading styles registered |

---

## SECTION 8 — remotion/components/

### 8A. Shared Render Components

| File | Purpose |
|---|---|
| `BrandWatermark.tsx` | Watermark overlay for free-tier users |
| `DynamicLibraryHost.tsx` | 3D perspective renderer for library overlays |
| `UniversalCaptionLayer.tsx` | Word-level kinetic caption layer |
| `UniversalLowerThird.tsx` | Chapter card lower third overlay |
| `backgrounds/BackgroundCatalog.ts` | 20+ background theme presets |

### 8B. Graphics (Fallback path only — primary is Creative Assets)

| File | Components inside |
|---|---|
| `graphics/AdaptiveCard.tsx` | Universal card container (utility wrapper) |
| `graphics/DataCharts.tsx` | AnimatedBarChart, DonutBreakdown |
| `graphics/EditorialCards.tsx` | StickyNoteCard, NumberedStepsCard |
| `graphics/ViralMotionCards.tsx` | VsBattleCard, MetricGrowthPill, NewspaperHeadlineCard, StampBadge, VerticalRoadmapDiagram, SupportingNoteCard |
| `graphics/StorytellingFrames.tsx` | SocialPostMockup, ChatConversation |
| `graphics/MockupFrames.tsx` | TypingSearchBar, PromptWindowFrame |

### 8C. Infographics (Fallback path only — primary is Creative Assets)

| File | Purpose |
|---|---|
| `infographics/CurvedRoadmapInfographic.tsx` | Curved path milestone roadmap |
| `infographics/CircularOrgChartInfographic.tsx` | Hub-satellite org chart |
| `infographics/HorizontalShelvesInfographic.tsx` | Tiered horizontal shelves |
| `infographics/ScorecardDashboardInfographic.tsx` | Multi-KPI scorecard |
| `infographics/TableOfContentsInfographic.tsx` | Animated agenda / TOC |
| `infographics/MissionVisionInfographic.tsx` | Mission + Vision dual panel |
| `infographics/MedicalInfographic.tsx` | Clinical vitals + protocol steps |

### 8D. Other

| File | Purpose |
|---|---|
| `index.tsx` | Remotion registerRoot |
| `constants.ts` | DEFAULT\_FPS = 30, secondsToFrames() |
| `captions/` | Caption renderer, 32 styles, word element |
| `layers/CanvasGraphicsLayer.tsx` | Full-canvas graphics overlay layer |
| `theme/VideoVisualTheme.ts` | Theme type definitions |
| `utils/safeMedia.ts` | Media URL resolver (Lambda-safe) |

---

## SECTION 9 — services/

### 9A. services/ai/ — AI Pipeline

| File | Purpose |
|---|---|
| `aiScenePlanner.ts` | **Core** — Groq + Gemini → scene blueprint array |
| `sceneBlueprintTypes.ts` | `SceneBlueprintItem` type definition |
| `creativeAssetsBridge.ts` | Blueprint → `CreativeAssetsVideoPlan` converter |
| `facelessGraphicPlanner.ts` | Scene → graphic type decision |
| `facelessMultiLayerEngine.ts` | Multi-layer timeline composer |
| `preRenderQualityAudit.ts` | 7-point pre-render quality gate |
| `groqTranscription.ts` | Groq Whisper API — primary transcription |
| `geminiTranscription.ts` | Gemini 2.0 Flash — fallback transcription |
| `googleCloudService.ts` | Vertex AI Gemini API calls |
| `groqKeyPool.ts` | Multiple Groq API keys rotation |
| `sentenceTimelineBuilder.ts` | Transcript → timed sentence segments |
| `transcriptAlignment.ts` | Word timestamps align + repair gaps |
| `compositionDeriver.ts` | Layout type → canvas geometry plan |
| `componentMatcher.ts` | Semantic keyword → library component match |
| `sfxEngine.ts` | Scene blueprint → SFX event list |
| `assetCatalogMatcher.ts` | S3 asset semantic keyword search |
| `smartMediaMatcher.ts` | User uploaded images → scene slots |
| `reelPlanner.ts` | Generic reel plan builder |
| `whiteboardPlanner.ts` | Whiteboard video scene planner |
| `bookSummaryPlanner.ts` | Book summary planner |
| `compareStickerPlanner.ts` | Compare explainer sticker planner |
| `facelessShortsProductionCrew.ts` | Full Shorts production pipeline |
| `imageUnderstanding.ts` | AI image content analysis |
| `pexelsImages.ts` | Pexels fallback image search |
| `chapterDetector.ts` | Transcript → chapter timestamps |
| `clipSelector.ts` | Long video → viral clip selection |
| `audioCleanService.ts` | Audio noise cleaning pipeline |

### 9B. Other Services

| File | Purpose |
|---|---|
| `billing/renderAccess.ts` | Credit check, plan validation, watermark flag |
| `design/visualDesignSystem.ts` | MASTER\_THEMES — all visual theme definitions |
| `supabase/billingStore.ts` | Credit deduction + plan check |
| `supabase/freeTrialCredits.ts` | Free daily quota management |
| `supabase/downloadStore.ts` | Download tracking |
| `supabase/feedbackStore.ts` | User feedback storage |
| `typography/responsiveLayoutEngine.ts` | Text analysis — stat, list, quote detection |
| `media/mediaClipper.ts` | FFmpeg audio/video trimming (server only) |
| `rateLimit/inMemoryRateLimiter.ts` | IP-based rate limiting |

---

## SECTION 10 — lib/

### 10A. Cloud & Storage

| File | Purpose |
|---|---|
| `aws/mediaStorage.ts` | S3 presigned URLs, upload, read, delete |
| `supabase/client.ts` | Browser Supabase client |
| `supabase/server.ts` | Server-side Supabase SSR client |
| `cloudinary/client.ts` | Cloudinary upload client |
| `gcs/mediaStorage.ts` | Google Cloud Storage media |

### 10B. Billing

| File | Purpose |
|---|---|
| `billing/creditPricing.ts` | Credit calculation per type/duration |
| `billing/freeTierAccess.ts` | Free tier feature gating logic |
| `billing/plans.ts` | Plan definitions (free, starter, pro) |
| `billing/requestAuth.ts` | API request authentication |
| `payments/razorpay.ts` | Razorpay SDK setup |

### 10C. Captions

| File | Purpose |
|---|---|
| `captions/kineticStyles.ts` | 32 caption style definitions |
| `captions/layoutEngine.ts` | Caption position + layout calculation |
| `captions/motionEngine.ts` | Caption animation engine |
| `captions/phraseSegmenter.ts` | Text → timed caption chunks |
| `captions/subtitleExporter.ts` | SRT / VTT file export |
| `captions/transcriptAlignment.ts` | Caption-to-word alignment |

### 10D. Media

| File | Purpose |
|---|---|
| `media/facelessAudioTrim.ts` | Faceless video audio trim helper |
| `media/presignedUpload.ts` | Client-side direct S3 upload |
| `media/youtubeResolver.ts` | YouTube audio extraction |
| `media/optimizeUpload.ts` | Lambda framesPerLambda optimizer |
| `audio/energyTimeline.ts` | Audio energy for beat sync |

### 10E. SEO & Content

| File | Purpose |
|---|---|
| `seo/public-url-collector.ts` | Collect all public URLs for sitemap |
| `blogPosts.ts` | Blog content data |
| `seoLandingPages.ts` | SEO landing page data |

### 10F. Utilities

| File | Purpose |
|---|---|
| `fonts/facelessFontCatalog.ts` | Font name → staticFile() path |
| `inspector/bhideCompositionInspector.ts` | Pre-render composition audit |
| `security/ssrfValidator.ts` | SSRF URL validation |
| `jobs/cancellationRegistry.ts` | Active job cancellation registry |
| `utils.ts` | General utility functions |

---

## SECTION 11 — constants/

| File | Purpose |
|---|---|
| `constants/itnavideoStockAssets.ts` | **MASTER** S3 asset catalog — all images, videos, icons with metadata |

---

## SECTION 12 — Key Data Flows

### 12A. Video Render Pipeline

```
1. User uploads audio / pastes YouTube link
         │
2. FacelessVideoPageClient.tsx
         │
3. POST /api/reels/plan-faceless-video
         │  Groq Whisper → transcript + word timestamps
         │  aiScenePlanner.ts → SceneBlueprintItem[]
         │
4. FacelessVideoStudio.tsx — storyboard preview shown
         │
5. User confirms → POST /api/reels/jobs
         │  renderAccess.ts → credit check + deduct
         │  creativeAssetsBridge.ts → CreativeAssetsVideoPlan
         │  renderMediaOnLambda() → AWS Lambda triggered
         │
6. FACELESS_LONG_VIDEO/template.tsx
         │  CreativeSceneRenderer ← creative-assets registry
         │  UniversalCaptionLayer ← word timestamps
         │  Audio + SFX + BGM layers
         │
7. AWS Lambda → renders 1080p MP4 → S3 (48h lifecycle)
         │
8. User gets download link
```

### 12B. Creative Assets Composition Flow

```
registerCuratedLibrary.ts
   imports: remotion/library/ + components/graphics/ + components/infographics/
        │
        ▼ register16x9Assets()
        │
engine/registry.ts
   Map: "16:9::chart:bar" → { component, adaptProps, intents... }
        │
        ▼ composeSceneAssets(req)
        │
engine/composer.ts
   filterSuitableAssets() → rankAssets() → slot allocation → validateAndRepair()
        │
        ▼
engine/CreativeSceneRenderer.tsx
   getCreativeAssetById() → <Component {...adaptedProps} sceneFrame={f} />
```

---

## SECTION 13 — Module Connection Map

| From | Calls | To |
|---|---|---|
| `FacelessVideoPageClient` | plan + render | `/api/reels/plan-faceless-video` → `/api/reels/jobs` |
| `/api/reels/jobs` | AI planning | `creativeAssetsBridge.ts` → `planCreativeAssetsForScenes()` |
| `/api/reels/jobs` | transcription | `groqTranscription.ts` → `geminiTranscription.ts` (fallback) |
| `/api/reels/jobs` | render trigger | `renderMediaOnLambda()` → AWS Lambda |
| `creativeAssetsBridge.ts` | compose | `creative-assets/engine/composer.ts` |
| `composer.ts` | lookup | `creative-assets/engine/registry.ts` |
| `registry.ts` | populated by | `registerCuratedLibrary.ts` (80+ components) |
| `template.tsx` | primary render | `CreativeSceneRenderer` ← Creative Assets |
| `template.tsx` | fallback render | `renderModularScene()` ← scenes/*.tsx |
| `aiScenePlanner.ts` | AI calls | Groq API + Vertex AI Gemini API |
| `renderAccess.ts` | access control | Supabase → plan + credit + watermark flag |

---

## SECTION 14 — Studio Color System (Quick Ref)

| Color | Hex | Tailwind | Use |
|---|---|---|---|
| Orange | `#EA580C` | `orange-600` | Primary CTAs, upload zones, active steps |
| Amber | `#D97706` | `amber-600` | 16:9 labels, pricing badges |
| Emerald | `#059669` | `emerald-600` | Completed steps, success, free-tier |
| Sky | `#0284C7` | `sky-600` | Secondary actions, preview controls |
| Slate | `#334155` | `slate-700` | Body text, borders, inactive |
| Violet | `#7C3AED` | `violet-700` | AI features only — watermark toggle, smart punch-in |

> **Rule:** Never use `#3B82F6` (blue) or `#8B5CF6` (purple) directly. Use Sky and Violet above.

---

## SECTION 15 — 15 Active Studios Reference

| # | Studio | Slug | Ratio | Credit | Free? |
|---|---|---|---|---|---|
| 1 | Faceless Video Generator | `faceless-video` | 16:9 | 1/min | No |
| 2 | Book Summary Video | `book-summary` | 16:9 | 1/min | No |
| 3 | Image to Video AI | `image-to-video-ai` | 16:9 | 1/min | No |
| 4 | YouTube Subtitles Generator | `youtube-subtitles-generator` | 16:9 | 0 | **5/day** |
| 5 | AI Video Generator | `ai-video-generator` | 16:9 | 1/min | No |
| 6 | Talking Head Video (16:9) | `talking-head-video` | 16:9 | 1/min | No |
| 7 | Auto Caption Reel | `auto-caption-generator` | 9:16 | 0 | **5/day** |
| 8 | Faceless Shorts | `faceless-shorts` | 9:16 | 1 flat | No |
| 9 | Compare Explainer | `compare-explainer` | 9:16 | 1 flat | No |
| 10 | Whiteboard Animation | `whiteboard-video` | 9:16 | 1 flat | No |
| 11 | Long Video to Clips | `long-video-clips` | 9:16 | 1/clip | No |
| 12 | Long Video Promo | `long-video-promo` | 9:16 | 1 flat | No |
| 13 | Split Screen Explainer | `split-screen-explainer` | 9:16 | 1 flat | No |
| 14 | Talking Head Video (9:16) | `talking-head-shorts` | 9:16 | 1 flat | No |
| 15 | AI Audio Cleaner | `ai-audio-cleaner` | Audio | 1 flat | No |

---

*Document: `docs/PROJECT_MAP.md` — Last updated: 2026-12*
