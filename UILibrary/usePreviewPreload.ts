"use client";

import { useEffect, useState } from "react";
import { prefetch } from "@/services/engine/runtime";
import type { SceneBlueprintItem } from "@/services/ai/sceneBlueprintTypes";

export interface UsePreviewPreloadOptions {
  sceneBlueprint: SceneBlueprintItem[];
  brollUrls?: Record<number, string>;
  sfxEvents?: Array<{ sfxUrl?: string } | Record<string, unknown>>;
  extraAudioUrls?: Array<string | undefined | null>;
  fontFamilies?: string[];
  timeoutMs?: number;
}

export interface UsePreviewPreloadResult {
  isPreviewReady: boolean;
  preloadTimedOut: boolean;
}

/**
 * Preloads scene images, B-roll, audio/SFX assets (via Remotion `prefetch`),
 * and browser fonts before allowing preview playback.
 */
export function usePreviewPreload({
  sceneBlueprint,
  brollUrls,
  sfxEvents,
  extraAudioUrls,
  fontFamilies,
  timeoutMs = 15000,
}: UsePreviewPreloadOptions): UsePreviewPreloadResult {
  const [settledKey, setSettledKey] = useState<string | null>(null);
  const [timedOutKey, setTimedOutKey] = useState<string | null>(null);

  const extraAudioKey = (extraAudioUrls || []).filter(Boolean).join("|");
  const fontFamiliesKey = (fontFamilies || []).filter(Boolean).join("|");
  const sceneCount = sceneBlueprint.length;
  const brollCount = Object.keys(brollUrls || {}).length;
  const sfxCount = (sfxEvents || []).length;
  const preloadKey = `${sceneCount}:${brollCount}:${sfxCount}:${extraAudioKey}:${fontFamiliesKey}:${timeoutMs}`;

  useEffect(() => {
    if (sceneBlueprint.length === 0) return;

    let cancelled = false;
    let settled = false;

    const handles: Array<{ free: () => void }> = [];
    const urls = new Set<string>();

    Object.values(brollUrls || {}).forEach((u) => {
      if (u && /^https?:\/\//i.test(u)) urls.add(u);
    });
    sceneBlueprint.forEach((sc) => {
      if (sc?.assetUrl && /^https?:\/\//i.test(sc.assetUrl)) urls.add(sc.assetUrl);
      if (sc?.brollUrl && /^https?:\/\//i.test(sc.brollUrl)) urls.add(sc.brollUrl);
    });
    (extraAudioUrls || []).forEach((u) => {
      if (typeof u === "string" && /^https?:\/\//i.test(u)) urls.add(u);
    });
    (sfxEvents || []).forEach((ev) => {
      const sfxUrl = (ev as { sfxUrl?: string })?.sfxUrl;
      if (sfxUrl && /^https?:\/\//i.test(sfxUrl)) urls.add(sfxUrl);
    });

    const waitTasks: Promise<unknown>[] = [];
    if (typeof document !== "undefined" && document.fonts?.ready) {
      waitTasks.push(document.fonts.ready.catch(() => {}));
      if (fontFamiliesKey) {
        fontFamiliesKey.split("|").forEach((family) => {
          try {
            waitTasks.push(document.fonts.load(`16px "${family}"`).catch(() => {}));
          } catch {
            // ignore font load error
          }
        });
      }
    }

    Array.from(urls)
      .slice(0, 24)
      .forEach((url) => {
        try {
          const pf = prefetch(url, { method: "blob-url" });
          handles.push(pf);
          waitTasks.push(pf.waitUntilDone().catch(() => {}));
        } catch {
          // ignore invalid URL
        }
      });

    const timeoutTimer = setTimeout(() => {
      if (!cancelled && !settled) {
        setTimedOutKey(preloadKey);
      }
    }, timeoutMs);

    Promise.all(waitTasks).finally(() => {
      settled = true;
      clearTimeout(timeoutTimer);
      if (!cancelled) {
        setSettledKey(preloadKey);
      }
    });

    return () => {
      cancelled = true;
      clearTimeout(timeoutTimer);
      handles.forEach((h) => {
        try {
          h.free();
        } catch {
          // ignore
        }
      });
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [preloadKey]);

  const isPreviewReady = sceneCount > 0 && settledKey === preloadKey;
  const preloadTimedOut = sceneCount > 0 && timedOutKey === preloadKey && settledKey !== preloadKey;

  return { isPreviewReady, preloadTimedOut };
}

