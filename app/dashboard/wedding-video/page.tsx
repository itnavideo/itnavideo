"use client";

import React, { useEffect, useState } from "react";
import { Loader2 } from "lucide-react";
import { useAuth } from "@/components/auth/AuthContext";
import { FeaturePaywall } from "@/components/dashboard/FeaturePaywall";
import { WeddingVideoStudio } from "@/components/dashboard/WeddingVideoStudio";
import { isFeatureLockedForUser, type FreeTierEntitlement } from "@/lib/billing/freeTierAccess";

export default function WeddingVideoPage() {
  const { user, loading } = useAuth();
  const [entitlement, setEntitlement] = useState<FreeTierEntitlement | null>(null);
  const [checkingPlan, setCheckingPlan] = useState(true);

  useEffect(() => {
    let cancelled = false;
    async function loadEntitlement() {
      if (!user) {
        if (!cancelled) setCheckingPlan(false);
        return;
      }
      try {
        const res = await fetch("/api/billing/entitlement");
        if (res.ok) {
          const data = await res.json();
          if (!cancelled) {
            setEntitlement({
              active: Boolean(data?.active),
              planId: data?.planId,
              status: data?.status,
              email: user.email,
              userId: user.id,
            });
          }
        }
      } catch {
        // Ignore transient entitlement fetch failures
      } finally {
        if (!cancelled) setCheckingPlan(false);
      }
    }
    loadEntitlement();
    return () => {
      cancelled = true;
    };
  }, [user]);

  if (loading || checkingPlan) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <Loader2 className="h-7 w-7 animate-spin text-orange-600" />
      </div>
    );
  }

  const isLocked = isFeatureLockedForUser(
    "weddingVideo",
    entitlement || { email: user?.email, userId: user?.id },
    user?.email ?? undefined,
    user?.id ?? undefined
  );

  if (isLocked) {
    return (
      <FeaturePaywall
        featureName="Wedding Video Studio"
        description="Create beat-synced wedding highlight films using Librosa audio analysis and fast Direct FFmpeg rendering."
      />
    );
  }

  return <WeddingVideoStudio />;
}

