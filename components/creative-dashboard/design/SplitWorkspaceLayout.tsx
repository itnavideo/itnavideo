"use client";

import React from "react";
import { STUDIO_STICKY_PANEL } from "./StudioTheme";

export interface SplitWorkspaceLayoutProps {
  left: React.ReactNode;
  right: React.ReactNode;
  ratio?: "6/6" | "7/5" | "5/7";
  stickyRight?: boolean;
  className?: string;
}

/**
 * Standardized 2-column studio workspace (Controls on left, Sticky Preview/Summary on right).
 * Preserves calibrated proportions and clean mobile stacking across all studios.
 */
export function SplitWorkspaceLayout({
  left,
  right,
  ratio = "7/5",
  stickyRight = true,
  className = "",
}: SplitWorkspaceLayoutProps) {
  const leftSpan =
    ratio === "6/6" ? "lg:col-span-6" : ratio === "5/7" ? "lg:col-span-5" : "lg:col-span-7";
  const rightSpan =
    ratio === "6/6" ? "lg:col-span-6" : ratio === "5/7" ? "lg:col-span-7" : "lg:col-span-5";

  return (
    <div className={`grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start ${className}`}>
      <div className={`${leftSpan} space-y-5 min-w-0`}>{left}</div>
      <div className={`${rightSpan} min-w-0 ${stickyRight ? STUDIO_STICKY_PANEL : "space-y-4"}`}>
        {right}
      </div>
    </div>
  );
}

export default SplitWorkspaceLayout;

