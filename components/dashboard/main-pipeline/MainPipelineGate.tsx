"use client";

import React from "react";
import { Loader2 } from "lucide-react";
import { FeaturePaywall } from "@/components/dashboard/FeaturePaywall";

export interface MainPipelineGateProps {
  loading?: boolean;
  isLocked?: boolean;
  featureName: string;
  description?: string;
  children: React.ReactNode;
}

/**
 * Shared auth/entitlement loading and paywall gate for studios connected to Main Pipeline.
 */
export function MainPipelineGate({
  loading = false,
  isLocked = false,
  featureName,
  description,
  children,
}: MainPipelineGateProps) {
  if (loading) {
    return (
      <div className="min-h-screen bg-zinc-950 flex items-center justify-center">
        <Loader2 className="w-7 h-7 animate-spin text-orange-500" />
      </div>
    );
  }

  if (isLocked) {
    return <FeaturePaywall featureName={featureName} description={description} />;
  }

  return <>{children}</>;
}

