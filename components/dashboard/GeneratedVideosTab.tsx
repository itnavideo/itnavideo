"use client";
import { toast } from "sonner";

import { useState, useEffect } from "react";
import PhoneQrDownloadModal from "@/components/dashboard/PhoneQRScanVideo";
import Link from "next/link";
import { useAuth } from "@/components/auth/AuthContext";
import { getAuthHeaders } from "@/lib/auth/getAuthHeaders";
import { PLATFORM_MODE_CONFIG } from "@/lib/config/platformMode";
import {
  Video,
  Download,
  Play,
  Film,
  ArrowRight,
  Clock,
  Share2,
  Smartphone,
  AlertCircle,
  Loader2,
  RotateCcw,
  Check,
  X,
} from "lucide-react";

interface RenderRecord {
  id: string;
  title?: string;
  templateId?: string;
  templateName?: string;
  videoUrl?: string;
  downloadUrl?: string;
  thumbnailUrl?: string;
  duration?: number | string;
  createdAt?: string;
  aspectRatio?: string;
  status?: string;
}

interface GeneratedVideosTabProps {
  renders: RenderRecord[];
  onOpenStudio?: () => void;
  loading?: boolean;
  error?: string | null;
  onRetry?: () => void;
}

function getExpiryBadge(createdAt?: string): { label: string; toneClass: string } | null {
  if (!createdAt) return null;
  const createdMs = new Date(createdAt).getTime();
  if (Number.isNaN(createdMs)) return null;
  const hoursLeft = (createdMs + 48 * 60 * 60 * 1000 - Date.now()) / (60 * 60 * 1000);
  if (hoursLeft <= 0) {
    return { label: "Expired (>48h)", toneClass: "bg-rose-50 text-rose-700 border-rose-200" };
  }
  if (hoursLeft < 1) {
    return { label: "Expires in <1h", toneClass: "bg-amber-50 text-amber-800 border-amber-200" };
  }
  if (hoursLeft <= 6) {
    return {
      label: `Expires in ${Math.ceil(hoursLeft)}h`,
      toneClass: "bg-amber-50 text-amber-800 border-amber-200",
    };
  }
  return {
    label: `Expires in ${Math.floor(hoursLeft)}h`,
    toneClass: "bg-sky-50 text-sky-700 border-sky-200",
  };
}

export default function GeneratedVideosTab({
  renders,
  onOpenStudio,
  loading = false,
  error = null,
  onRetry,
}: GeneratedVideosTabProps) {
  const [selectedVideo, setSelectedVideo] = useState<string | null>(null);
  const { user } = useAuth();
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [qrModalData, setQrModalData] = useState<{ url: string; title: string } | null>(null);
  const [downloadingId, setDownloadingId] = useState<string | null>(null);
  const [limitExceededInfo, setLimitExceededInfo] = useState<{ resetsIn: string } | null>(null);

  const hasActiveExports = renders.some((r) =>
    ["queued", "processing", "rendering", "pending", "in_progress"].includes((r.status || "").toLowerCase())
  );

  useEffect(() => {
    if (!hasActiveExports || !onRetry) return;
    const id = window.setInterval(() => {
      onRetry();
    }, 8000);
    return () => window.clearInterval(id);
  }, [hasActiveExports, onRetry]);

  useEffect(() => {
    if (!selectedVideo && !limitExceededInfo) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setSelectedVideo(null);
        setLimitExceededInfo(null);
      }
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [selectedVideo, limitExceededInfo]);

  const triggerSignedDownload = (downloadPath: string, filename: string) => {
    const a = document.createElement("a");
    a.href = downloadPath;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  const getExportFileName = (render: RenderRecord) =>
    `${(render.templateName || render.title || "itnavideo-render")
      .toLowerCase()
      .replace(/[^a-z0-9]/g, "-")}-1080p.mp4`;

  const requestSignedDownloadLink = async (
    render: RenderRecord,
    filename: string,
  ): Promise<{ downloadPath: string; downloadUrl: string } | null> => {
    if (!user) {
      toast.error("Please log in to download your video.");
      return null;
    }

    const authHeaders = await getAuthHeaders();
    const res = await fetch("/api/downloads/link", {
      method: "POST",
      headers: { "Content-Type": "application/json", ...authHeaders },
      body: JSON.stringify({
        videoId: render.id,
        videoType: render.templateId || "generic",
        fileName: filename,
      }),
    });

    const data = await res.json().catch(() => ({}));
    if (res.status === 429 || data?.error === "DAILY_LIMIT_EXCEEDED") {
      setLimitExceededInfo({ resetsIn: data?.resetsInFormatted || "12:00 AM IST" });
      return null;
    }

    if (!res.ok || !data?.downloadPath || !data?.downloadUrl) {
      throw new Error(data?.message || data?.error || "Could not verify download permission. Please try again.");
    }

    return {
      downloadPath: data.downloadPath,
      downloadUrl: data.downloadUrl,
    };
  };

  const handleClaimDownload = async (render: RenderRecord) => {
    const url = render.downloadUrl || render.videoUrl;
    if (!url) return;
    const filename = getExportFileName(render);

    try {
      setDownloadingId(render.id);
      const link = await requestSignedDownloadLink(render, filename);
      if (!link) return;

      triggerSignedDownload(link.downloadPath, filename);
      window.setTimeout(() => {
        if (typeof window !== "undefined") {
          window.dispatchEvent(new CustomEvent("download-claimed", { detail: { videoId: render.id } }));
        }
      }, 800);
    } catch (e: unknown) {
      console.error("Download link error:", e);
      toast.error(e instanceof Error ? e.message : "Could not verify download quota. Please try again.");
    } finally {
      setDownloadingId(null);
    }
  };

  const handleCopyLink = async (render: RenderRecord) => {
    const filename = getExportFileName(render);
    try {
      const link = await requestSignedDownloadLink(render, filename);
      if (!link) return;
      await navigator.clipboard.writeText(link.downloadUrl);
      setCopiedId(render.id);
      toast.success("Signed download link copied (expires in 15 min).");
      setTimeout(() => setCopiedId(null), 2500);
    } catch (e: unknown) {
      toast.error(e instanceof Error ? e.message : "Could not create download link. Please try again.");
    }
  };

  const handleOpenQrModal = async (render: RenderRecord) => {
    const filename = getExportFileName(render);
    try {
      const link = await requestSignedDownloadLink(render, filename);
      if (!link) return;
      setQrModalData({ url: link.downloadUrl, title: render.title || "Cloud Video" });
    } catch (e: unknown) {
      toast.error(e instanceof Error ? e.message : "Could not create QR download link. Please try again.");
    }
  };

  return (
    <div className="space-y-8">
      {qrModalData && (
        <PhoneQrDownloadModal
          isOpen={Boolean(qrModalData)}
          videoUrl={qrModalData.url}
          title={qrModalData.title}
          onClose={() => setQrModalData(null)}
        />
      )}

      {/* Clean Light Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-neutral-200/80 pb-6">
        <div>
          <div className="inline-flex items-center gap-1.5 rounded-full bg-neutral-100 border border-neutral-200/80 px-3 py-1 text-xs font-semibold text-slate-700 mb-3">
            <Video size={13} className="text-orange-600" />
            <span>Cloud Export Library</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">
            Your Videos & Downloads
          </h1>
          <p className="mt-1.5 text-sm text-slate-500 max-w-xl">
            Download or share your 1080p Full HD MP4 exports. Files remain available in cloud storage for 48 hours.
          </p>
        </div>

        <div className="flex items-center gap-3 self-start sm:self-end">
          <div className="rounded-xl border border-neutral-200/80 bg-[#FAFAFA] px-4 py-2.5 text-right">
            <div className="text-lg font-bold text-slate-900 tabular-nums leading-none">
              {loading ? "—" : renders.length}
            </div>
            <div className="text-[11px] font-medium text-slate-500 mt-1">
              Total Exports
            </div>
          </div>
          {onOpenStudio && (
            <button
              type="button"
              onClick={onOpenStudio}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-[10px] bg-orange-600 hover:bg-orange-700 text-white text-xs font-semibold transition cursor-pointer shadow-xs"
            >
              <span>New Video</span>
              <ArrowRight size={13} />
            </button>
          )}
        </div>
      </div>

      {/* Loading Skeletons */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1, 2, 3].map((idx) => (
            <div
              key={idx}
              className="rounded-2xl bg-white border border-neutral-200/80 p-4 space-y-4 animate-pulse"
            >
              <div className="aspect-video w-full rounded-xl bg-neutral-100" />
              <div className="space-y-2">
                <div className="h-4 w-2/3 rounded bg-neutral-100" />
                <div className="h-3 w-1/3 rounded bg-neutral-100" />
              </div>
              <div className="h-9 w-full rounded-[10px] bg-neutral-100" />
            </div>
          ))}
        </div>
      ) : error ? (
        /* Error State */
        <div className="rounded-2xl border border-neutral-200/80 bg-[#FAFAFA] p-10 text-center max-w-xl mx-auto">
          <div className="w-11 h-11 rounded-xl bg-rose-50 border border-rose-200 text-rose-600 flex items-center justify-center mx-auto mb-3">
            <AlertCircle size={20} />
          </div>
          <h3 className="text-base font-bold text-slate-900">Could not load generated videos</h3>
          <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">{error}</p>
          {onRetry && (
            <button
              type="button"
              onClick={onRetry}
              className="mt-4 inline-flex items-center gap-1.5 px-4 py-2 rounded-[10px] border border-neutral-200 bg-white hover:bg-neutral-50 text-xs font-semibold text-slate-800 transition cursor-pointer"
            >
              <RotateCcw size={13} />
              <span>Retry</span>
            </button>
          )}
        </div>
      ) : renders.length > 0 ? (
        /* Clean Light Video Cards Grid */
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {renders.map((render, index) => {
            const downloadLink = render.downloadUrl || render.videoUrl || "#";
            const isCopied = copiedId === render.id;
            const normalizedStatus = (render.status || "").toLowerCase();
            const isRendering = ["queued", "processing", "rendering", "pending", "in_progress"].includes(
              normalizedStatus
            );
            const isFailed = normalizedStatus === "failed" || normalizedStatus === "error";
            const hasPlayableFile = Boolean(render.downloadUrl || render.videoUrl);
            const expiry = isRendering ? null : getExpiryBadge(render.createdAt);
            return (
              <div
                key={render.id || index}
                className="group flex flex-col justify-between rounded-2xl bg-white border border-neutral-200/80 hover:border-orange-300/80 p-4 shadow-[0_1px_3px_rgba(15,23,42,0.03)] hover:shadow-[0_10px_28px_-12px_rgba(15,23,42,0.12)] transition-all duration-200"
              >
                {/* Video Preview Stage */}
                <div>
                  <div className="relative aspect-video w-full rounded-xl bg-neutral-100 border border-neutral-200/70 overflow-hidden mb-4 flex items-center justify-center group/stage">
                    {render.videoUrl ? (
                      <video
                        src={render.videoUrl}
                        controls={false}
                        className="w-full h-full object-cover"
                        preload="metadata"
                      />
                    ) : render.thumbnailUrl ? (
                      <img
                        src={render.thumbnailUrl}
                        alt={render.templateName || render.title || "Video preview"}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="flex flex-col items-center gap-1.5 text-slate-400">
                        <Film size={24} />
                        <span className="text-xs font-medium">1080p MP4</span>
                      </div>
                    )}

                    {render.videoUrl && (
                      <button
                        type="button"
                        onClick={() => setSelectedVideo(render.videoUrl || null)}
                        aria-label={`Preview ${render.templateName || render.title || "video"}`}
                        className="absolute inset-0 flex items-center justify-center bg-slate-950/25 opacity-0 group-hover/stage:opacity-100 transition-opacity cursor-pointer"
                      >
                        <div className="w-11 h-11 rounded-full bg-white text-slate-900 flex items-center justify-center shadow-lg hover:scale-105 transition-transform">
                          <Play size={18} className="fill-slate-900 ml-0.5" />
                        </div>
                      </button>
                    )}

                    <div className="absolute top-2.5 left-2.5 flex items-center gap-1.5">
                      {render.aspectRatio && (
                        <span className="text-[11px] font-mono font-semibold px-2 py-0.5 rounded-md bg-white/95 text-slate-800 border border-neutral-200/80 shadow-2xs">
                          {render.aspectRatio}
                        </span>
                      )}
                    </div>

                    <span
                      className={`absolute top-2.5 right-2.5 inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded-full bg-white/95 border shadow-2xs ${
                        isRendering
                          ? "text-orange-700 border-orange-200"
                          : isFailed
                            ? "text-rose-700 border-rose-200"
                            : "text-emerald-700 border-emerald-200"
                      }`}
                    >
                      {isRendering ? (
                        <Loader2 size={11} className="animate-spin text-orange-600" />
                      ) : isFailed ? (
                        <AlertCircle size={11} className="text-rose-600" />
                      ) : (
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                      )}
                      <span>{isRendering ? "Exporting..." : isFailed ? "Failed" : "Ready"}</span>
                    </span>
                  </div>

                  {/* Metadata */}
                  <div className="space-y-1.5 mb-4">
                    <h3 className="text-sm font-bold text-slate-900 line-clamp-1">
                      {render.templateName || render.title || "Itnavideo Export"}
                    </h3>
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
                      <div className="flex items-center gap-1.5">
                        <Clock size={12} className="text-slate-400 shrink-0" />
                        <span>
                          {render.createdAt
                            ? new Date(render.createdAt).toLocaleDateString()
                            : "Recently rendered"}
                        </span>
                        <span>·</span>
                        <span>1080p MP4</span>
                      </div>
                      {expiry && (
                        <span
                          className={`inline-flex items-center rounded-md border px-1.5 py-0.5 text-[10px] font-semibold tabular-nums ${expiry.toneClass}`}
                        >
                          {expiry.label}
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                {/* Actions */}
                <div className="flex items-center gap-2 pt-3 border-t border-neutral-100">
                  <button
                    type="button"
                    onClick={() => handleClaimDownload(render)}
                    disabled={downloadingId === render.id || isRendering || isFailed || !hasPlayableFile}
                    className="flex-1 py-2 px-3 rounded-[10px] bg-slate-900 hover:bg-slate-800 text-white font-semibold text-xs inline-flex items-center justify-center gap-1.5 transition cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {downloadingId === render.id || isRendering ? (
                      <Loader2 size={13} className="animate-spin" />
                    ) : (
                      <Download size={13} />
                    )}
                    <span>
                      {isRendering
                        ? "Exporting in cloud..."
                        : isFailed
                          ? "Export Failed"
                          : downloadingId === render.id
                            ? "Saving..."
                            : "Download"}
                    </span>
                  </button>

                  {hasPlayableFile && !isRendering && !isFailed && (
                  <button
                    type="button"
                    onClick={() => handleOpenQrModal(render)}
                    className="p-2 rounded-[10px] border border-neutral-200 bg-white hover:bg-orange-50 hover:border-orange-200 text-slate-700 hover:text-orange-700 transition cursor-pointer"
                    title="Scan QR to download on phone"
                    aria-label="Phone QR Download"
                  >
                    <Smartphone size={14} />
                  </button>
                  )}

                  {render.videoUrl && (
                    <button
                      type="button"
                      onClick={() => handleCopyLink(render)}
                      className="p-2 rounded-[10px] border border-neutral-200 bg-white hover:bg-neutral-50 text-slate-700 transition cursor-pointer"
                      title={isCopied ? "Link copied!" : "Copy share link"}
                      aria-label="Copy video link"
                    >
                      {isCopied ? (
                        <Check size={14} className="text-emerald-600" />
                      ) : (
                        <Share2 size={14} />
                      )}
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        /* Light Empty State */
        <div className="rounded-2xl border border-neutral-200/80 bg-[#FAFAFA] p-8 sm:p-12 text-center max-w-2xl mx-auto">
          <div className="w-12 h-12 rounded-xl bg-orange-50 border border-orange-200/80 flex items-center justify-center text-orange-600 mx-auto mb-4">
            <Film size={22} />
          </div>

          <h3 className="text-lg font-bold text-slate-900">No generated videos yet</h3>
          <p className="mt-1.5 text-sm text-slate-500 max-w-md mx-auto">
            Pick a studio to generate your first 1080p video. All completed renders will appear here for 48 hours.
          </p>

          <div className="mt-6 text-left">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-2.5 text-center">
              Quick-Start Workflows
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <Link
                href="/dashboard/faceless-video"
                className="p-3.5 rounded-xl bg-white hover:border-orange-300 border border-neutral-200/80 transition group flex items-center justify-between gap-2"
              >
                <div>
                  <div className="flex items-center gap-1.5">
                    <span className="text-xs font-bold text-slate-900 group-hover:text-orange-600 transition-colors">
                      16:9 Faceless Explainer
                    </span>
                  </div>
                  <div className="text-[11px] text-slate-500 mt-0.5">Voiceover to YouTube video · 1 Credit/min</div>
                </div>
                <ArrowRight size={14} className="shrink-0 text-slate-400 group-hover:text-orange-600" />
              </Link>

              <Link
                href="/dashboard/auto-caption"
                className="p-3.5 rounded-xl bg-white hover:border-emerald-300 border border-neutral-200/80 transition group flex items-center justify-between gap-2"
              >
                <div>
                  <div className="flex items-center gap-1.5">
                    <span className="text-xs font-bold text-slate-900 group-hover:text-emerald-700 transition-colors">
                      9:16 Auto Captions
                    </span>
                    <span className="rounded bg-emerald-50 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-700">
                      2 Free Trial
                    </span>
                  </div>
                  <div className="text-[11px] text-slate-500 mt-0.5">Karaoke subtitles for Reels & Shorts</div>
                </div>
                <ArrowRight size={14} className="shrink-0 text-slate-400 group-hover:text-emerald-700" />
              </Link>

              <Link
                href="/dashboard/talking-head-video"
                className="p-3.5 rounded-xl bg-white hover:border-orange-300 border border-neutral-200/80 transition group flex items-center justify-between gap-2"
              >
                <div>
                  <div className="flex items-center gap-1.5">
                    <span className="text-xs font-bold text-slate-900 group-hover:text-orange-600 transition-colors">
                      16:9 YouTube Video
                    </span>
                  </div>
                  <div className="text-[11px] text-slate-500 mt-0.5">Facecam jump-cuts & overlays · 1 Credit/min</div>
                </div>
                <ArrowRight size={14} className="shrink-0 text-slate-400 group-hover:text-orange-600" />
              </Link>
            </div>
          </div>
        </div>
      )}

      {/* Video Playback Modal */}
      {selectedVideo && (
        <div
          onClick={() => setSelectedVideo(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 backdrop-blur-xs p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-3xl rounded-2xl bg-white border border-neutral-200 p-4 shadow-2xl overflow-hidden animate-dashboard-modal"
          >
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-bold text-slate-800">Video Preview</span>
              <button
                type="button"
                onClick={() => setSelectedVideo(null)}
                className="p-1.5 rounded-lg hover:bg-neutral-100 text-slate-500 hover:text-slate-900 transition cursor-pointer"
                aria-label="Close Preview"
              >
                <X size={16} />
              </button>
            </div>
            <video
              src={selectedVideo}
              controls
              autoPlay
              className="w-full max-h-[72vh] rounded-xl bg-slate-950"
            />
          </div>
        </div>
      )}

      {/* Daily Free Download Limit Modal */}
      {limitExceededInfo && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs">
          <div className="relative w-full max-w-md rounded-2xl bg-white border border-neutral-200 p-6 text-slate-900 shadow-2xl space-y-4 animate-dashboard-modal">
            <div className="flex items-center gap-3">
              <div className="p-2.5 rounded-xl bg-orange-50 border border-orange-200 text-orange-600">
                <AlertCircle size={20} />
              </div>
              <div>
                <h3 className="text-base font-bold text-slate-900">Daily Free Limit Reached (0/2)</h3>
                <p className="text-xs text-slate-500">All 2 free video downloads used for today</p>
              </div>
            </div>

            <div className="p-3.5 rounded-xl bg-[#FAFAFA] border border-neutral-200/80 space-y-2 text-xs text-slate-600">
              <p>
                Each free account receives <span className="text-orange-600 font-semibold">2 free downloads per day</span>.
              </p>
              <div className="flex items-center justify-between pt-2 border-t border-neutral-200/70 font-mono text-[11px]">
                <span className="text-slate-500">Next Reset:</span>
                <span className="text-emerald-700 font-bold">{limitExceededInfo.resetsIn} (12:00 AM IST)</span>
              </div>
            </div>

            <p className="text-xs text-slate-500">
              You can continue generating, editing, and previewing videos in any studio without consuming your daily download allowance.
            </p>

            <button
              type="button"
              onClick={() => setLimitExceededInfo(null)}
              className="w-full py-2.5 px-4 rounded-[10px] bg-orange-600 hover:bg-orange-700 text-white font-semibold text-xs transition cursor-pointer"
            >
              Got It
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
