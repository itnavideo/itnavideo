"use client";

import React from "react";

export interface CenteredStepContainerProps {
  eyebrow?: string;
  title?: string;
  subtitle?: string;
  rightAction?: React.ReactNode;
  maxWidth?: "4xl" | "5xl" | "6xl";
  children: React.ReactNode;
  className?: string;
}

/**
 * Standardized centered step container enforcing consistent max-width, section header hierarchy,
 * and vertical spacing across all studios.
 */
export function CenteredStepContainer({
  eyebrow,
  title,
  subtitle,
  rightAction,
  maxWidth = "6xl",
  children,
  className = "",
}: CenteredStepContainerProps) {
  const widthClass =
    maxWidth === "4xl" ? "max-w-4xl" : maxWidth === "5xl" ? "max-w-5xl" : "max-w-6xl";

  return (
    <div className={`${widthClass} mx-auto space-y-6 ${className}`}>
      {(eyebrow || title || subtitle || rightAction) && (
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="space-y-1">
            {eyebrow && (
              <span className="inline-block text-[11px] font-black uppercase tracking-wider text-orange-600">
                {eyebrow}
              </span>
            )}
            {title && (
              <h2 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
                {title}
              </h2>
            )}
            {subtitle && (
              <p className="text-xs sm:text-sm text-slate-500 max-w-2xl">{subtitle}</p>
            )}
          </div>
          {rightAction && <div className="shrink-0">{rightAction}</div>}
        </div>
      )}

      {children}
    </div>
  );
}

export default CenteredStepContainer;

