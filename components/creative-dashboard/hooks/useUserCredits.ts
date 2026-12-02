"use client";

import { useEffect, useState } from "react";
import { isFeatureLockedForUser, type FreeTierEntitlement } from "@/lib/billing/freeTierAccess";

export interface UseUserCreditsOptions {
  mode: string;
}

/**
 * Centralized hook for fetching user plan, remaining credits, and feature paywall lock state.
 */
export function useUserCredits(options: UseUserCreditsOptions) {
  const [remainingCredits, setRemainingCredits] = useState<number | undefined>(undefined);
  const [isLocked, setIsLocked] = useState<boolean>(false);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const res = await fetch("/api/user/credits");
        if (!res.ok) return;
        const data = await res.json();
        if (!active) return;

        if (typeof data.remainingCredits === "number") {
          setRemainingCredits(data.remainingCredits);
        }
        const planInput: FreeTierEntitlement = {
          active: Boolean(data.activePaidPlan || data.isFounder),
          planId: data.plan,
          status: data.activePaidPlan ? "active" : undefined,
          email: data.email || null,
          userId: data.userId || null,
        };
        setIsLocked(isFeatureLockedForUser(options.mode, planInput));
      } catch {
        // Non-fatal fallback
      } finally {
        if (active) setIsLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, [options.mode]);

  return { remainingCredits, isLocked, isLoading };
}

