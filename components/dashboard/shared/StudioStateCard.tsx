"use client";

import React from "react";
import { AlertCircle, Film, Loader2, Sparkles } from "lucide-react";

export type StudioStateVariant = "empty" | "loading" | "warning" | "error";

export interface StudioStateCardProps {
  variant?: StudioStateVariant;
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
  secondaryLabel?: string;
  onSecondaryAction?: () => void;
  icon?: React.ReactNode;
  className?: string;
}

const VARIANT_STYLES: Record<StudioStateVariant, { wrap: string; iconWrap: string; btn: string }> = {
  empty: {
    wrap: "border-slate-200 bg-white",
    iconWrap: "bg-sky-50 border-sky-200 text-sky-600",
    btn: "bg-orange-600 hover:bg-orange-700 text-white",
  },
  loading: {
    wrap: "border-slate-200 bg-slate-50/70",
    iconWrap: "bg-orange-50 border-orange-200 text-orange-600",
    btn: "bg-slate-900 hover:bg-slate-800 text-white",
  },
  warning: {
    wrap: "border-amber-200 bg-amber-50/60",
    iconWrap: "bg-amber-100 border-amber-300 text-amber-700",
    btn: "bg-amber-600 hover:bg-amber-700 text-white",
  },
  error: {
    wrap: "border-rose-200 bg-rose-50/60",
    iconWrap: "bg-rose-100 border-rose-300 text-rose-700",
    btn: "bg-slate-900 hover:bg-slate-800 text-white",
  },
};

export function StudioStateCard({
  variant = "empty",
  title,
  description,
  actionLabel,
  onAction,
  secondaryLabel,
  onSecondaryAction,
  icon,
  className = "",
}: StudioStateCardProps) {
  const styles = VARIANT_STYLES[variant];
  const defaultIcon =
    variant === "loading" ? (
      <Loader2 size={18} className="animate-spin" />
    ) : variant === "warning" || variant === "error" ? (
      <AlertCircle size={18} />
    ) : (
      <Film size={18} />
    );

  return (
    <div className={`rounded-3xl border p-6 text-center space-y-3 shadow-xs ${styles.wrap} ${className}`}>
      <div className={`mx-auto h-10 w-10 rounded-xl border flex items-center justify-center ${styles.iconWrap}`}>
        {icon ?? defaultIcon}
      </div>
      <div className="space-y-1">
        <h3 className="text-sm font-black text-slate-900">{title}</h3>
        <p className="text-xs text-slate-600 max-w-md mx-auto leading-relaxed">{description}</p>
      </div>
      {(actionLabel && onAction) || (secondaryLabel && onSecondaryAction) ? (
        <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
          {actionLabel && onAction && (
            <button
              type="button"
              onClick={onAction}
              className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold transition cursor-pointer ${styles.btn}`}
            >
              <Sparkles size={13} />
              <span>{actionLabel}</span>
            </button>
          )}
          {secondaryLabel && onSecondaryAction && (
            <button
              type="button"
              onClick={onSecondaryAction}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-bold transition cursor-pointer"
            >
              {secondaryLabel}
            </button>
          )}
        </div>
      ) : null}
    </div>
  );
}
export default StudioStateCard;
