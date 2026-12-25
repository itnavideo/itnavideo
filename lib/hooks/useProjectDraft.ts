'use client';

import { useCallback, useEffect, useRef, useState } from "react";
import { supabase } from "@/lib/supabase/client";

export type DraftPayload<T extends Record<string, unknown>> = {
  studioKey: string;
  step: number;
  title?: string;
  state: T;
  updatedAt: string;
};

export type DraftSaveStatus = "idle" | "saving" | "saved";

/**
 * Persists studio work automatically in localStorage (instant offline/refresh safety)
 * and syncs to Supabase `/api/projects/draft` when signed in.
 */
export function useProjectDraft<T extends Record<string, unknown>>(params: {
  studioKey: string;
  step: number;
  title?: string;
  state: T;
  enabled?: boolean;
}) {
  const { studioKey, step, title, state, enabled = true } = params;
  const storageKey = `itna_project_draft_v1:${studioKey}`;

  const [pendingDraft, setPendingDraft] = useState<DraftPayload<T> | null>(null);
  const [saveStatus, setSaveStatus] = useState<DraftSaveStatus>("idle");
  const [lastSavedAt, setLastSavedAt] = useState<string | null>(null);
  const loadedRef = useRef(false);
  const initialStateJsonRef = useRef<string | null>(null);
  const hasUserEditedRef = useRef(false);
  const stateJson = JSON.stringify(state);
  if (initialStateJsonRef.current === null) {
    initialStateJsonRef.current = stateJson;
  }
  if (stateJson !== initialStateJsonRef.current) {
    hasUserEditedRef.current = true;
  }

  // Load any saved draft (localStorage + Supabase) on mount
  useEffect(() => {
    if (!enabled || loadedRef.current || typeof window === "undefined") return;
    loadedRef.current = true;

    let localDraft: DraftPayload<T> | null = null;
    try {
      const raw = window.localStorage.getItem(storageKey);
      if (raw) {
        const parsed = JSON.parse(raw) as DraftPayload<T>;
        if (parsed && parsed.state && parsed.updatedAt) {
          localDraft = parsed;
        }
      }
    } catch {
      // Ignore malformed localStorage
    }

    if (localDraft) {
      setPendingDraft(localDraft);
    }

    (async () => {
      try {
        const { data } = await supabase.auth.getSession();
        const token = data?.session?.access_token;
        if (!token) return;

        const res = await fetch(`/api/projects/draft?studio=${encodeURIComponent(studioKey)}`, {
          headers: { Authorization: `Bearer ${token}` },
          cache: "no-store",
        });
        if (!res.ok) return;
        const json = await res.json();
        const cloudDraft = json?.draft as DraftPayload<T> | null;
        if (cloudDraft && cloudDraft.state && cloudDraft.updatedAt) {
          const localTime = localDraft ? Date.parse(localDraft.updatedAt) : 0;
          const cloudTime = Date.parse(cloudDraft.updatedAt);
          if (cloudTime > localTime) {
            setPendingDraft(cloudDraft);
          }
        }
      } catch {
        // Offline or network error: localStorage draft remains available
      }
    })();
  }, [enabled, storageKey, studioKey]);

  // Auto-save to localStorage (400ms) + cloud (2000ms) — never overwrite an unresumed pendingDraft or untouched initial state
  useEffect(() => {
    if (!enabled || typeof window === "undefined") return;
    if (pendingDraft !== null) return;
    if (!hasUserEditedRef.current) return;

    const payload: DraftPayload<T> = {
      studioKey,
      step,
      title,
      state,
      updatedAt: new Date().toISOString(),
    };

    const localTimer = window.setTimeout(() => {
      try {
        window.localStorage.setItem(storageKey, JSON.stringify(payload));
        setLastSavedAt(payload.updatedAt);
        setSaveStatus("saved");
      } catch {
        // Storage quota exceeded
      }
    }, 400);

    const cloudTimer = window.setTimeout(async () => {
      try {
        const { data } = await supabase.auth.getSession();
        const token = data?.session?.access_token;
        if (!token) return;
        setSaveStatus("saving");
        await fetch("/api/projects/draft", {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify(payload),
        });
        setLastSavedAt(payload.updatedAt);
        setSaveStatus("saved");
      } catch {
        setSaveStatus("saved");
      }
    }, 2000);

    return () => {
      window.clearTimeout(localTimer);
      window.clearTimeout(cloudTimer);
    };
  }, [enabled, pendingDraft, state, stateJson, step, storageKey, studioKey, title]);

  const dismissDraftPrompt = useCallback(() => {
    setPendingDraft(null);
    hasUserEditedRef.current = true;
  }, []);

  const clearDraft = useCallback(async () => {
    setPendingDraft(null);
    hasUserEditedRef.current = false;
    initialStateJsonRef.current = stateJson;
    if (typeof window !== "undefined") {
      try {
        window.localStorage.removeItem(storageKey);
      } catch {
        // Ignore
      }
    }
    try {
      const { data } = await supabase.auth.getSession();
      const token = data?.session?.access_token;
      if (!token) return;
      await fetch(`/api/projects/draft?studio=${encodeURIComponent(studioKey)}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` },
      });
    } catch {
      // Ignore
    }
  }, [stateJson, storageKey, studioKey]);

  return {
    pendingDraft,
    saveStatus,
    lastSavedAt,
    dismissDraftPrompt,
    clearDraft,
  };
}
