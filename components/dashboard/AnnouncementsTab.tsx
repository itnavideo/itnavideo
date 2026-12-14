"use client";

import {
  Sparkles,
  Zap,
  ShieldCheck,
  Film,
  Mic,
  CheckCircle2,
} from "lucide-react";

export default function AnnouncementsTab() {
  const updates = [
    {
      version: "v2.9.0 · Creators Mode & 1080p Micro-Templates",
      date: "December 2026",
      title: "YouTube Video (Facecam · 16:9) & Creators Fast-Track",
      badge: "New Workflow",
      isAccent: true,
      description:
        "Choose between Creators Mode (1-click creator presets straight to Edit & Download) and full Manual Control across both Faceless Video (16:9) and YouTube Video (Facecam · 16:9), powered by face-safe transparent-alpha Micro-Templates.",
      highlights: [
        "Creators vs. Manual mode in 16:9 studios",
        "Face-safe Lower-Third, Side-Split & Corner overlays",
        "1080p reference-scaled kinetic typography & charts",
      ],
      icon: Sparkles,
    },
    {
      version: "v2.8.0 · Cloud Engine Upgrade",
      date: "November 2026",
      title: "1080p Full HD Cloud Rendering",
      badge: "Performance",
      isAccent: false,
      description:
        "All 17 creation studios render directly on our serverless cloud render fleet. Export 1080p Full HD 30 FPS MP4 videos without putting CPU or RAM load on your device.",
      highlights: [
        "Zero local rendering lag or memory freezing",
        "Crisp 1080×1920 (Shorts) and 1920×1080 (Cinema) outputs",
        "48-hour secure cloud asset lifecycle",
      ],
      icon: Zap,
    },
    {
      version: "v2.7.4 · Safe Zone Physics",
      date: "October 2026",
      title: "Automated Reels & Shorts Safe-Zone Calibration",
      badge: "Retention",
      isAccent: false,
      description:
        "Auto Caption and Kinetic Typography templates automatically position subtitles within social safe zones, preventing overlap with Instagram handles, caption boxes, or TikTok side icons.",
      highlights: [
        "Zero clipping by like and comment buttons",
        "Optimized for eye-level focal tracking",
        "Compatible with TikTok, Reels & YouTube Shorts",
      ],
      icon: ShieldCheck,
    },
    {
      version: "v2.6.0 · Split-Screen & Compare",
      date: "October 2026",
      title: "Compare Explainer & Split Screen Studios",
      badge: "Studios",
      isAccent: false,
      description:
        "Create side-by-side comparison reels and split-screen creator explainers with dynamic scorebars, chapter tracker pills, and synced kinetic captions.",
      highlights: [
        "Side-by-side asset comparison metrics",
        "Chapter tracker & creator facecam zones",
        "1080p widescreen 16:9 & vertical 9:16 support",
      ],
      icon: Film,
    },
    {
      version: "v2.5.2 · Audio AI",
      date: "September 2026",
      title: "AI Audio Cleaner with Retake Detection",
      badge: "Audio",
      isAccent: false,
      description:
        "Clean podcast and voiceover tracks in seconds. Automatically removes background noise, hum, and room echo to export clean studio masters.",
      highlights: [
        "High-accuracy speech clarity review",
        "Background noise & room echo removal",
        "Clean broadcast-ready audio export",
      ],
      icon: Mic,
    },
  ];

  return (
    <div className="space-y-8 max-w-4xl">
      {/* Clean Editorial Header */}
      <div className="border-b border-neutral-200/80 pb-6">
        <div className="inline-flex items-center gap-1.5 rounded-full bg-orange-50 border border-orange-200/80 px-3 py-1 text-xs font-semibold text-orange-700 mb-3">
          <Sparkles size={13} />
          <span>Product Changelog</span>
        </div>
        <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">
          What&apos;s New in Itnavideo
        </h1>
        <p className="mt-1.5 text-sm text-slate-500 max-w-2xl">
          Recent engine upgrades, studio workflows, and rendering improvements across all 17 creation tools.
        </p>
      </div>

      {/* Clean Light Changelog Timeline */}
      <div className="space-y-4">
        {updates.map((update) => {
          const Icon = update.icon;
          return (
            <article
              key={update.version}
              className="rounded-2xl bg-white border border-neutral-200/80 p-5 sm:p-6 shadow-[0_1px_3px_rgba(15,23,42,0.03)] hover:border-neutral-300 transition-colors"
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-3.5">
                <div className="flex items-center gap-3.5">
                  <div
                    className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 border ${
                      update.isAccent
                        ? "bg-orange-50 border-orange-200 text-orange-600"
                        : "bg-neutral-50 border-neutral-200 text-slate-700"
                    }`}
                  >
                    <Icon size={18} />
                  </div>
                  <div>
                    <h2 className="text-base sm:text-lg font-bold text-slate-900 tracking-tight">
                      {update.title}
                    </h2>
                    <div className="text-xs text-slate-500 font-medium">{update.version}</div>
                  </div>
                </div>

                <div className="flex items-center gap-2.5 self-start sm:self-center shrink-0">
                  <span
                    className={`text-[11px] font-semibold px-2.5 py-0.5 rounded-full border ${
                      update.isAccent
                        ? "bg-orange-50 text-orange-700 border-orange-200"
                        : "bg-neutral-100 text-slate-700 border-neutral-200"
                    }`}
                  >
                    {update.badge}
                  </span>
                  <span className="text-xs text-slate-400 font-medium">{update.date}</span>
                </div>
              </div>

              <p className="text-sm text-slate-600 leading-relaxed mb-4">{update.description}</p>

              <div className="grid sm:grid-cols-3 gap-2.5 pt-4 border-t border-neutral-100">
                {update.highlights.map((h) => (
                  <div
                    key={h}
                    className="flex items-center gap-2 text-xs text-slate-700 font-medium bg-[#FAFAFA] px-3 py-2 rounded-[10px] border border-neutral-200/70"
                  >
                    <CheckCircle2 size={14} className="text-emerald-600 shrink-0" />
                    <span className="leading-snug">{h}</span>
                  </div>
                ))}
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}
