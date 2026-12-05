# Itnavideo Analytics & Video-Type Performance Tracker (`ANALYTICS_TRACKER.md`)

> **Last Synced from PostHog:** 2026-12-02 (Project ID `770215`, `https://us.posthog.com`)
> **Refresh Command:** `node scripts/sync-analytics-tracker.mjs`
> **Data Integrity:** PostHog metrics below are queried live via `POSTHOG_PERSONAL_API_KEY`. Google Analytics (GA4) metrics are marked `Needs GA4 Export` unless explicitly entered.

---

## 1. Video Type Performance — Current 30d vs. Previous 30d (PostHog)

| Video Type | Prev 30d Views (Users) | Current 30d Views (Users) | Renders Started (30d) | Completed | Failed | GA4 Sessions |
| :--- | ---: | ---: | ---: | ---: | ---: | :--- |
| **Faceless Video (16:9)** | 0 (0) | 80 (11) | 11 | 2 | 7 | Needs GA4 Export |
| **Auto Caption Reel (9:16)** | 0 (0) | 2 (2) | 0 | 0 | 0 | Needs GA4 Export |
| **Faceless Shorts (9:16)** | 0 (0) | 0 (0) | 0 | 0 | 0 | Needs GA4 Export |
| **AI Video Generator (16:9)** | 0 (0) | 6 (6) | 0 | 0 | 0 | Needs GA4 Export |
| **Whiteboard Animation (9:16)** | 0 (0) | 3 (1) | 3 | 0 | 3 | Needs GA4 Export |
| **Image to Video AI (16:9)** | 0 (0) | 0 (0) | 0 | 0 | 0 | Needs GA4 Export |
| **Book Summary Video (16:9)** | 0 (0) | 0 (0) | 0 | 0 | 0 | Needs GA4 Export |
| **YouTube Subtitles (16:9)** | 0 (0) | 0 (0) | 0 | 0 | 0 | Needs GA4 Export |
| **Compare Explainer (9:16)** | 0 (0) | 0 (0) | 0 | 0 | 0 | Needs GA4 Export |
| **Long Video to Clips (9:16)** | 0 (0) | 2 (2) | 0 | 0 | 0 | Needs GA4 Export |
| **Long Video Promo (9:16)** | 0 (0) | 1 (1) | 0 | 0 | 0 | Needs GA4 Export |
| **Split Screen Explainer (9:16)** | 0 (0) | 0 (0) | 0 | 0 | 0 | Needs GA4 Export |
| **Talking Head Video (16:9)** | 0 (0) | 0 (0) | 0 | 0 | 0 | Needs GA4 Export |
| **Talking Head Shorts (9:16)** | 0 (0) | 0 (0) | 0 | 0 | 0 | Needs GA4 Export |
| **AI Audio Cleaner** | 0 (0) | 0 (0) | 0 | 0 | 0 | Needs GA4 Export |
| **Screen Recording Studio** | 0 (0) | 0 (0) | 0 | 0 | 0 | Needs GA4 Export |

---

## 2. Top 20 Pages (Last 30 Days — PostHog)

| Path | Views | Unique Users |
| :--- | ---: | ---: |
| `/dashboard/faceless-video` | 78 | 10 |
| `/` | 27 | 26 |
| `/dashboard` | 20 | 14 |
| `/login` | 7 | 7 |
| `/dashboard/whiteboard-video` | 3 | 1 |
| `/ai-video-generator` | 3 | 3 |
| `/blog/where-to-put-subtitles-on-instagram-reels-safe-zone-guide` | 3 | 3 |
| `/blog/dubai-real-estate-video-marketing-ai-blueprint` | 3 | 3 |
| `/blog/caption-placement-guide-instagram-reels` | 2 | 2 |
| `/blog/how-australian-marketing-agencies-scale-50-client-reels` | 2 | 2 |
| `/blog/image-to-video-ai-for-e-commerce-product-showcases` | 2 | 2 |
| `/faceless-video` | 2 | 1 |
| `/free-ai-video-generator` | 2 | 2 |
| `/long-video-clips` | 1 | 1 |
| `/blog/why-versus-comparison-videos-go-viral-on-tiktok-and-shorts` | 1 | 1 |
| `/blog/why-clean-audio-is-50-percent-of-video-retention-on-reels-and-shorts` | 1 | 1 |
| `/auto-caption-generator` | 1 | 1 |
| `/blog/ai-video-duration-limits-and-credit-usage-explained` | 1 | 1 |
| `/dashboard/auto-caption` | 1 | 1 |
| `/dashboard/ai-video-generator` | 1 | 1 |

---

## 3. Actionable Product & UX Insights for AI Agents

Update this section after each weekly/monthly review so AI agents know which video types need attention:
- **High-Traffic Studios:** Prioritize UX polish, conversion clarity, and render reliability on the top studios shown in Section 1.
- **Render Failure Watch:** Investigate any video type with `Failed > 0` in Section 1 via PostHog HogQL (`video_render_failed`) before adding new features.
- **Low-Traffic Video Types:** Improve internal linking from blog posts (`docs/BLOG_POSTS.md`) and homepage cards for studios with `0` or low views.
