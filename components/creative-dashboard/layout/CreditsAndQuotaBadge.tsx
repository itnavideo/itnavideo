"use client";

import React from "react";
import { Coins, Sparkles } from "lucide-react";

export interface CreditsAndQuotaBadgeProps {
  remainingCredits?: number;
  creditCost?: number;
  isFreeFeature?: boolean;
  freeRemainingToday?: number;
  freeDailyLimit?: number;
  className?: string;
}

/**
 * Displays credit cost, remaining user credits, or free-tier daily quota consistently across all studios.
 */
export function CreditsAndQuotaBadge({
  remainingCredits,
  creditCost = 1,
  isFreeFeature = false,
  freeRemainingToday,
  freeDailyLimit = 5,
  className = "",
}: CreditsAndQuotaBadgeProps) {
  if (isFreeFeature) {
    return (
      <div
        className={`inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-700 ${className}`}
      >
        <Sparkles size={13} className="text-emerald-600" />
        <span>
          {freeRemainingToday !== undefined
            ? `Free • ${freeRemainingToday}/${freeDailyLimit} left today`
            : `Free • ${freeDailyLimit} videos/day`}
        </span>
      </div>
    );
  }

  return (
    <div
      className={`inline-flex items-center gap-2 rounded-full border border-amber-200 bg-amber-50 px-3 py-1 text-xs font-bold text-amber-800 ${className}`}
    >
      <Coins size={13} className="text-amber-600" />
      <span>Cost: {creditCost} {creditCost === 1 ? "Credit" : "Credits"}</span>
      {remainingCredits !== undefined && (
        <span className="text-amber-600/90 font-semibold">• {remainingCredits} left</span>
      )}
    </div>
  );
}

export default CreditsAndQuotaBadge;

