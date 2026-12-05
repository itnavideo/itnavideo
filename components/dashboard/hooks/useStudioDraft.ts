"use client";

import { useEffect, useState } from "react";

/**
 * Reusable localStorage draft autosave hook so users never lose studio progress on refresh.
 */
export function useStudioDraft<T>(storageKey: string, initialValue: T) {
  const [value, setValue] = useState<T>(initialValue);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(storageKey);
      if (raw) {
        setValue(JSON.parse(raw) as T);
      }
    } catch {
      // Ignore storage read errors
    } finally {
      setHydrated(true);
    }
  }, [storageKey]);

  useEffect(() => {
    if (!hydrated) return;
    try {
      window.localStorage.setItem(storageKey, JSON.stringify(value));
    } catch {
      // Ignore storage quota errors
    }
  }, [hydrated, storageKey, value]);

  const clearDraft = () => {
    try {
      window.localStorage.removeItem(storageKey);
    } catch {
      // Ignore
    }
    setValue(initialValue);
  };

  return { value, setValue, hydrated, clearDraft };
}

