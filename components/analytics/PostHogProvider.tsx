"use client";

import React, { useEffect, Suspense } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import posthog from "posthog-js";
import { useAuth } from "@/components/auth/AuthContext";

let isPostHogInitialized = false;

function isLocalDevHost(): boolean {
  if (typeof window === "undefined") return false;
  if (process.env.NEXT_PUBLIC_POSTHOG_ENABLE_LOCAL === "true") return false;
  const host = window.location.hostname;
  return host === "localhost" || host === "127.0.0.1" || host.startsWith("192.168.") || host.endsWith(".local");
}

function stripSensitiveUrlTokens(rawUrl: unknown): unknown {
  if (typeof rawUrl !== "string") return rawUrl;
  const hashIdx = rawUrl.indexOf("#");
  if (hashIdx === -1) return rawUrl;
  const hash = rawUrl.slice(hashIdx);
  if (/(access_token|refresh_token|provider_token|id_token)=/i.test(hash)) {
    return rawUrl.slice(0, hashIdx);
  }
  return rawUrl;
}

export function getPostHogClient() {
  if (typeof window === "undefined") return null;
  if (isLocalDevHost()) return null;
  const key = process.env.NEXT_PUBLIC_POSTHOG_KEY;
  if (!key) return null;

  if (!isPostHogInitialized) {
    posthog.init(key, {
      api_host: process.env.NEXT_PUBLIC_POSTHOG_HOST || "https://us.i.posthog.com",
      person_profiles: "identified_only",
      capture_pageview: false, // Handled explicitly on App Router route changes
      capture_pageleave: true,
      autocapture: true,
      session_recording: {
        maskAllInputs: true,
      },
      sanitize_properties: (properties) => {
        if (!properties || typeof properties !== "object") return properties;
        const clean = { ...properties };
        for (const keyName of ["$current_url", "$initial_current_url", "$referrer", "$referring_domain"]) {
          if (clean[keyName]) clean[keyName] = stripSensitiveUrlTokens(clean[keyName]);
        }
        return clean;
      },
    });
    isPostHogInitialized = true;

    // Capture unhandled browser errors & promise rejections into PostHog Error Tracking
    window.addEventListener("error", (event) => {
      try {
        const errObj = event.error instanceof Error ? event.error : new Error(event.message || "Unhandled error");
        posthog.captureException(errObj, {
          message: errObj.message,
          error_type: errObj.name || "Error",
          filename: event.filename,
          lineno: event.lineno,
          colno: event.colno,
        });
      } catch {
        // Non-blocking
      }
    });

    window.addEventListener("unhandledrejection", (event) => {
      try {
        const errObj =
          event.reason instanceof Error
            ? event.reason
            : new Error(String(event.reason || "Unhandled promise rejection"));
        posthog.captureException(errObj, {
          type: "unhandledrejection",
          message: errObj.message,
          error_type: errObj.name || "UnhandledRejection",
        });
      } catch {
        // Non-blocking
      }
    });
  }
  return posthog;
}

export function trackEvent(eventName: string, properties?: Record<string, any>) {
  const client = getPostHogClient();
  if (!client) return;
  try {
    client.capture(eventName, properties);
  } catch {
    // Non-blocking analytics
  }
}

function PostHogPageViewTracker() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const { user } = useAuth();

  // Initialize & track route changes
  useEffect(() => {
    const client = getPostHogClient();
    if (!client || !pathname) return;

    const search = searchParams?.toString();
    const url = search ? `${window.location.origin}${pathname}?${search}` : `${window.location.origin}${pathname}`;
    client.capture("$pageview", { $current_url: url });
  }, [pathname, searchParams]);

  // Identify logged-in user (and reset on logout)
  useEffect(() => {
    const client = getPostHogClient();
    if (!client) return;

    if (user && user.id && user.id !== "dev-user-001") {
      client.identify(user.id, {
        email: user.email || undefined,
        name: user.displayName || undefined,
        role: user.role || undefined,
      });
    } else if (!user) {
      client.reset();
    }
  }, [user]);

  return null;
}

export default function PostHogProvider({ children }: { children: React.ReactNode }) {
  useEffect(() => {
    getPostHogClient();
  }, []);

  return (
    <>
      <Suspense fallback={null}>
        <PostHogPageViewTracker />
      </Suspense>
      {children}
    </>
  );
}

