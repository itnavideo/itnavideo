'use client';

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Clock,
  Loader2,
  ShieldCheck,
  Sparkles,
  Video,
} from "lucide-react";
import BrandLogo from "@/components/brand/BrandLogo";
import { supabase } from "@/lib/supabase/client";

type InvitePreview = {
  valid: boolean;
  status: "unused" | "claimed" | "revoked" | "invalid";
  creatorHandle?: string;
  maxVideos?: number;
  validDays?: number;
  claimedByMe?: boolean;
  expired?: boolean;
  expiresAt?: string;
};

function getDeviceFingerprint(): string {
  if (typeof window === "undefined") return "";
  try {
    const storageKey = "itna_device_fp_v1";
    let persistentId = window.localStorage.getItem(storageKey);
    if (!persistentId) {
      persistentId = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
      window.localStorage.setItem(storageKey, persistentId);
    }
    const raw = [
      persistentId,
      navigator.userAgent,
      navigator.language,
      `${window.screen?.width || 0}x${window.screen?.height || 0}`,
      Intl.DateTimeFormat().resolvedOptions().timeZone || "",
      String(navigator.hardwareConcurrency || ""),
    ].join("|");
    return btoa(unescape(encodeURIComponent(raw))).slice(0, 64);
  } catch {
    return "";
  }
}

export default function CreatorInvitePage() {
  const params = useParams<{ token: string }>();
  const router = useRouter();
  const token = typeof params?.token === "string" ? params.token : "";

  const [loading, setLoading] = useState(true);
  const [claiming, setClaiming] = useState(false);
  const [preview, setPreview] = useState<InvitePreview | null>(null);
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [claimSuccess, setClaimSuccess] = useState<{
    expiresAt: string;
    maxVideos: number;
    creatorHandle: string;
  } | null>(null);
  const [claimError, setClaimError] = useState("");

  const loadAndMaybeClaim = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    setClaimError("");

    try {
      const { data: sessionData } = await supabase.auth.getSession();
      const accessToken = sessionData?.session?.access_token || "";
      setIsLoggedIn(Boolean(accessToken));

      const previewRes = await fetch(`/api/creator-invites/${encodeURIComponent(token)}`, {
        headers: accessToken ? { Authorization: `Bearer ${accessToken}` } : undefined,
        cache: "no-store",
      });
      const previewJson = (await previewRes.json()) as InvitePreview;
      setPreview(previewJson);

      if (accessToken && previewJson.valid && !previewJson.expired) {
        setClaiming(true);
        const claimRes = await fetch("/api/creator-invites/claim", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${accessToken}`,
          },
          body: JSON.stringify({
            token,
            deviceFingerprint: getDeviceFingerprint(),
          }),
        });
        const claimJson = await claimRes.json();
        if (claimRes.ok && claimJson.ok && claimJson.grant) {
          setClaimSuccess({
            expiresAt: claimJson.grant.expiresAt,
            maxVideos: claimJson.grant.maxVideos,
            creatorHandle: claimJson.grant.creatorHandle,
          });
        } else {
          setClaimError(claimJson.error || "Could not activate this creator invitation.");
        }
        setClaiming(false);
      }
    } catch {
      setClaimError("Unable to verify this invitation right now. Please try again.");
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    loadAndMaybeClaim();
  }, [loadAndMaybeClaim]);

  const signupUrl = `/login?mode=signup&next=${encodeURIComponent(`/invite/${token}`)}`;
  const loginUrl = `/login?next=${encodeURIComponent(`/invite/${token}`)}`;

  return (
    <div className="min-h-screen bg-[#070B14] text-white flex flex-col items-center justify-center px-4 py-12">
      <div className="mb-8">
        <BrandLogo size="md" variant="dark" />
      </div>

      <div className="w-full max-w-lg rounded-3xl border border-slate-800 bg-slate-900/80 backdrop-blur-xl p-7 sm:p-9 shadow-2xl">
        {loading || claiming ? (
          <div className="py-12 text-center space-y-4">
            <Loader2 className="w-9 h-9 animate-spin text-orange-500 mx-auto" />
            <p className="text-sm text-slate-300 font-medium">
              {claiming ? "Activating your VIP Creator Pass..." : "Verifying your creator invitation..."}
            </p>
          </div>
        ) : claimSuccess ? (
          <div className="space-y-6 text-center">
            <div className="w-14 h-14 rounded-2xl bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center mx-auto">
              <CheckCircle2 className="w-8 h-8 text-emerald-400" />
            </div>
            <div className="space-y-2">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-orange-500/15 border border-orange-500/30 text-orange-300 text-xs font-semibold">
                <Sparkles className="w-3.5 h-3.5" />
                VIP Creator Pass Active
              </span>
              <h1 className="text-2xl font-bold text-white">
                Welcome, {claimSuccess.creatorHandle}!
              </h1>
              <p className="text-sm text-slate-300">
                Your <strong>{claimSuccess.maxVideos} free watermark-free videos</strong> are unlocked across all 15 AI studios until{" "}
                <strong>{new Date(claimSuccess.expiresAt).toLocaleDateString()}</strong>.
              </p>
            </div>

            <div className="rounded-2xl border border-slate-800 bg-slate-950/70 p-4 text-left space-y-2">
              <p className="text-xs font-semibold text-orange-300">A quick note from the Itnavideo team:</p>
              <p className="text-xs text-slate-300 leading-relaxed">
                Because you&apos;re a creator, we wanted to give you full access to create <strong>{claimSuccess.maxVideos} real feed/reel videos</strong>. We&apos;d truly appreciate your honest feedback — good or bad! If you face any issue at all, just reply to our Instagram DM or drop feedback on the{" "}
                <Link href="/" className="text-orange-400 underline hover:text-orange-300">
                  Itnavideo homepage
                </Link>{" "}
                and our team will work to fix it right away.
              </p>
            </div>

            <button
              onClick={() => router.push("/dashboard")}
              className="w-full inline-flex items-center justify-center gap-2 rounded-2xl bg-orange-600 hover:bg-orange-500 px-6 py-3.5 text-sm font-bold text-white transition shadow-lg shadow-orange-600/25"
            >
              <span>Open Creator Studio</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        ) : claimError || !preview?.valid || preview?.expired ? (
          <div className="space-y-6 text-center">
            <div className="w-14 h-14 rounded-2xl bg-amber-500/15 border border-amber-500/30 flex items-center justify-center mx-auto">
              <AlertTriangle className="w-7 h-7 text-amber-400" />
            </div>
            <div className="space-y-2">
              <h1 className="text-xl font-bold text-white">
                {preview?.expired
                  ? "Creator Trial Expired"
                  : preview?.status === "claimed"
                  ? "Invitation Already Claimed"
                  : "Invitation Unavailable"}
              </h1>
              <p className="text-sm text-slate-300 leading-relaxed">
                {claimError ||
                  (preview?.expired
                    ? "Your 7-day creator trial window has ended. Upgrade to a plan to keep generating videos."
                    : preview?.status === "claimed"
                    ? "This private creator link is single-use and has already been claimed. It cannot be shared or reused."
                    : "This invitation link is invalid or has been revoked.")}
              </p>
            </div>
            <div className="flex flex-col sm:flex-row gap-3">
              <Link
                href="/pricing"
                className="flex-1 inline-flex items-center justify-center rounded-2xl bg-orange-600 hover:bg-orange-500 px-5 py-3 text-sm font-bold text-white transition"
              >
                View Plans
              </Link>
              <Link
                href="/dashboard"
                className="flex-1 inline-flex items-center justify-center rounded-2xl border border-slate-700 bg-slate-800/70 hover:bg-slate-800 px-5 py-3 text-sm font-semibold text-slate-200 transition"
              >
                Go to Dashboard
              </Link>
            </div>
          </div>
        ) : (
          <div className="space-y-6">
            <div className="space-y-2 text-center">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-orange-500/15 border border-orange-500/30 text-orange-300 text-xs font-semibold">
                <Sparkles className="w-3.5 h-3.5" />
                Private Creator Invitation
              </span>
              <h1 className="text-2xl sm:text-3xl font-bold text-white">
                {preview.creatorHandle}, you&apos;re invited!
              </h1>
              <p className="text-sm text-slate-300 leading-relaxed">
                Because you&apos;re a creator, we&apos;re giving you the opportunity to generate{" "}
                <strong className="text-white">{preview.maxVideos || 10} free videos</strong> over the next{" "}
                <strong className="text-white">{preview.validDays || 7} days</strong>.
              </p>
            </div>

            <div className="rounded-2xl border border-slate-800 bg-slate-950/70 p-4 space-y-1.5 text-left">
              <p className="text-xs font-semibold text-orange-300">We&apos;d love your honest feedback</p>
              <p className="text-xs text-slate-300 leading-relaxed">
                Try creating a real feed/reel video and tell us everything — what felt great and what didn&apos;t. Facing any bug or issue? Just DM us back on Instagram or leave feedback on the{" "}
                <Link href="/" className="text-orange-400 underline hover:text-orange-300">
                  Itnavideo homepage
                </Link>{" "}
                and our team will try to fix it instantly.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="rounded-2xl border border-slate-800 bg-slate-950/60 p-3.5 text-center">
                <Video className="w-5 h-5 text-orange-400 mx-auto mb-1.5" />
                <div className="text-lg font-bold text-white">{preview.maxVideos || 10} Videos</div>
                <div className="text-[11px] text-slate-400">Successful renders</div>
              </div>
              <div className="rounded-2xl border border-slate-800 bg-slate-950/60 p-3.5 text-center">
                <Clock className="w-5 h-5 text-sky-400 mx-auto mb-1.5" />
                <div className="text-lg font-bold text-white">{preview.validDays || 7} Days</div>
                <div className="text-[11px] text-slate-400">From activation</div>
              </div>
              <div className="rounded-2xl border border-slate-800 bg-slate-950/60 p-3.5 text-center">
                <ShieldCheck className="w-5 h-5 text-emerald-400 mx-auto mb-1.5" />
                <div className="text-lg font-bold text-white">No Watermark</div>
                <div className="text-[11px] text-slate-400">All 15 AI studios</div>
              </div>
            </div>

            {!isLoggedIn && (
              <div className="space-y-3 pt-1">
                <Link
                  href={signupUrl}
                  className="w-full inline-flex items-center justify-center gap-2 rounded-2xl bg-orange-600 hover:bg-orange-500 px-6 py-3.5 text-sm font-bold text-white transition shadow-lg shadow-orange-600/25"
                >
                  <span>Sign Up &amp; Activate {preview.maxVideos || 10} Free Videos</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
                <p className="text-center text-xs text-slate-400">
                  Already have an account?{" "}
                  <Link href={loginUrl} className="text-orange-400 hover:text-orange-300 font-semibold underline">
                    Log in to claim
                  </Link>
                </p>
              </div>
            )}

            <p className="text-[11px] text-center text-slate-500">
              Single-use personal pass locked to your account upon activation.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
