"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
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
        const supabase = createClient();
        const { data: userData } = await supabase.auth.getUser();
        const userId = userData?.user?.id || "";
        const email = userData?.user?.email || "";
        if (!userId && !email) return;

        const params = new URLSearchParams();
        if (userId) params.set("userId", userId);
        if (email) params.set("email", email);

        const res = await fetch(`/api/billing/entitlement?${params.toString()}`);
        if (!res.ok) return;
        const data = await res.json();
        if (!active) return;

        if (typeof data?.usage?.remaining === "number") {
          setRemainingCredits(data.usage.remaining);
        } else if (typeof data?.remainingCredits === "number") {
          setRemainingCredits(data.remainingCredits);
        }

        const ent = data?.entitlement || {};
        const planInput: FreeTierEntitlement = {
          active: Boolean(data?.active || ent.active),
          planId: ent.planId || data?.plan,
          status: ent.status || (data?.active ? "active" : undefined),
          email: ent.email || email || null,
          userId: ent.userId || userId || null,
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

