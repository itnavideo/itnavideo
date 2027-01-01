"use client";

import React, { useEffect, useRef } from "react";
import { Check, ChevronRight, LayoutDashboard } from "lucide-react";

/**
 * StudioStepper — Flexible multi-step progress indicator for all Itnavideo studios.
 *
 * Accepts ANY number of steps — 2, 3, 4, 5, 6, 7, 8 or more.
 * No upper limit. The stepper scrolls horizontally on mobile when steps exceed ~5.
 * Replaces the per-studio hardcoded `useState<1 | 2 | 3 | 4>` pattern with a fully
 * generic `useState<number>` system. Add or remove steps by editing the studio's
 * STEPS array — the component adapts automatically.
 */

export interface StepDefinition {
  step: number;
  title: string;
  desc?: string;
  /** Optional icon to show instead of the step number when upcoming */
  icon?: React.ReactNode;
}

export interface StudioStepperProps {
  steps: readonly StepDefinition[];
  currentStep: number;
  onStepClick?: (step: number) => void;
  /** Allow clicking future (incomplete) steps. Default: false */
  allowJumpAhead?: boolean;
  className?: string;
}

export function StudioStepper({
  steps,
  currentStep,
  onStepClick,
  allowJumpAhead = false,
  className = "",
}: StudioStepperProps) {
  const totalSteps = steps.length;
  const scrollContainerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const container = scrollContainerRef.current;
    if (!container) return;
    const activeEl = container.querySelector('[aria-selected="true"]') as HTMLElement | null;
    if (activeEl) {
      activeEl.scrollIntoView({ behavior: "smooth", inline: "center", block: "nearest" });
    }
  }, [currentStep]);

  const handleClick = (step: number) => {
    if (!onStepClick) return;
    const isCompleted = step < currentStep;
    const isActive = step === currentStep;
    const isFuture = step > currentStep;
    if (isCompleted || isActive || (isFuture && allowJumpAhead)) {
      onStepClick(step);
    }
  };

  const workflowSteps = steps.filter((s) => s.step > 0);
  const totalWorkflowSteps = workflowSteps.length || totalSteps;
  const activeStepDef = steps.find((s) => s.step === currentStep) || steps[0];
  const progressPct =
    currentStep <= 0
      ? 0
      : Math.min(100, Math.round((currentStep / Math.max(1, totalWorkflowSteps)) * 100));

  return (
    <div className={`w-full ${className}`}>
      {/* Mobile Compact Step Indicator + Thin Progress Bar */}
      <div className="sm:hidden flex flex-col gap-1.5 px-1 py-0.5">
        <div className="flex items-center justify-between text-xs">
          <span className="font-bold text-slate-900">
            {currentStep === 0
              ? "Overview"
              : `Step ${currentStep} of ${totalWorkflowSteps}: ${activeStepDef?.title || ""}`}
          </span>
          {currentStep > 0 && (
            <span className="text-[11px] font-semibold text-slate-600">{progressPct}%</span>
          )}
        </div>
        <div className="h-1.5 w-full rounded-full bg-slate-200 overflow-hidden">
          <div
            className="h-full rounded-full bg-orange-600 transition-all duration-300"
            style={{ width: `${currentStep === 0 ? 8 : progressPct}%` }}
          />
        </div>
      </div>

      {/* Desktop Stepper */}
      <div
        ref={scrollContainerRef}
        className="hidden sm:flex items-center gap-1 sm:gap-1.5 overflow-x-auto scrollbar-none"
        role="tablist"
        aria-label="Studio steps"
      >
      {steps.map((s, idx) => {
        const isActive = currentStep === s.step;
        const isOverview = s.step === 0;
        const isCompleted = !isOverview && currentStep > s.step;
        const isFuture = currentStep < s.step;
        const isClickable = isCompleted || isActive || allowJumpAhead || isOverview;
        const isLast = idx === totalSteps - 1;

        return (
          <React.Fragment key={s.step}>
            {/* Step button */}
            <button
              type="button"
              role="tab"
              aria-selected={isActive}
              tabIndex={isActive ? 0 : -1}
              aria-label={isOverview ? `Overview: ${s.title}` : `Step ${s.step}: ${s.title}${s.desc ? ` — ${s.desc}` : ""}`}
              disabled={!isClickable}
              onClick={() => handleClick(s.step)}
              onKeyDown={(e) => {
                if (!onStepClick) return;
                const clickableSteps = steps.filter(
                  (st) => st.step === 0 || st.step <= currentStep || allowJumpAhead
                );
                const curIdx = clickableSteps.findIndex((st) => st.step === s.step);
                if (curIdx === -1) return;
                if (e.key === "ArrowRight") {
                  e.preventDefault();
                  const next = clickableSteps[(curIdx + 1) % clickableSteps.length];
                  if (next) onStepClick(next.step);
                } else if (e.key === "ArrowLeft") {
                  e.preventDefault();
                  const prev = clickableSteps[(curIdx - 1 + clickableSteps.length) % clickableSteps.length];
                  if (prev) onStepClick(prev.step);
                } else if (e.key === "Home") {
                  e.preventDefault();
                  if (clickableSteps[0]) onStepClick(clickableSteps[0].step);
                } else if (e.key === "End") {
                  e.preventDefault();
                  const last = clickableSteps[clickableSteps.length - 1];
                  if (last) onStepClick(last.step);
                }
              }}
              className={[
                "flex items-center gap-1.5 sm:gap-2 min-h-[44px] min-w-[44px] sm:min-h-[36px] px-3 sm:px-3.5 py-2 sm:py-1.5 rounded-xl text-xs transition-all shrink-0",
                "outline-none focus-visible:ring-2 focus-visible:ring-slate-900 focus-visible:ring-offset-1",
                isClickable ? "cursor-pointer active:scale-[0.96]" : "cursor-default",
                isOverview
                  ? isActive
                    ? "bg-slate-950 text-white font-extrabold shadow-sm border border-slate-900"
                    : "bg-slate-100 text-slate-700 font-bold border border-slate-200 hover:bg-slate-200/70"
                  : isActive
                  ? "bg-white text-orange-600 font-extrabold shadow-sm border border-orange-300 ring-2 ring-orange-500/20"
                  : isCompleted
                  ? "bg-emerald-50/80 text-emerald-800 font-bold border border-emerald-200/80 hover:bg-emerald-100/70"
                  : "text-slate-700 font-semibold hover:text-slate-900 hover:bg-slate-100/80",
              ].join(" ")}
            >
              {/* Circle indicator or Overview icon */}
              {isOverview ? (
                <LayoutDashboard size={13} className="shrink-0" aria-hidden="true" />
              ) : (
                <span
                  className={[
                    "flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[10px] font-black transition-all",
                    isActive
                      ? "bg-orange-600 text-white shadow-xs shadow-orange-500/40"
                      : isCompleted
                      ? "bg-emerald-600 text-white"
                      : "bg-slate-100 border border-slate-400 text-slate-700",
                  ].join(" ")}
                  aria-hidden="true"
                >
                  {isCompleted ? (
                    <Check size={10} strokeWidth={3.5} />
                  ) : (
                    s.step
                  )}
                </span>
              )}

              {/* Title — hidden on mobile, visible on sm+ */}
              <span className="hidden sm:block leading-none whitespace-nowrap">
                {s.title}
              </span>

              {/* On mobile: show title for active step or Overview */}
              {(isActive || isOverview) && (
                <span className={`sm:hidden leading-none whitespace-nowrap font-black ${isOverview ? (isActive ? "text-white" : "text-slate-700") : "text-orange-600"}`}>
                  {s.title}
                </span>
              )}
            </button>

            {/* Visual divider after Overview, chevron between workflow steps */}
            {!isLast && (
              isOverview ? (
                <div className="h-5 w-px bg-slate-300 mx-1 shrink-0" aria-hidden="true" />
              ) : (
                <ChevronRight
                  size={13}
                  className={`shrink-0 ${isCompleted ? "text-emerald-500" : "text-slate-300"}`}
                  aria-hidden="true"
                />
              )
            )}
          </React.Fragment>
        );
      })}
      </div>
    </div>
  );
}

/**
 * StudioStepperRow — The full header row wrapper that wraps StudioStepper
 * with the standard Studio border-b container.
 * Drop-in replacement for the per-studio stepper div.
 */
export function StudioStepperRow({
  steps,
  currentStep,
  onStepClick,
  allowJumpAhead,
}: StudioStepperProps) {
  return (
    <div className="shrink-0 border-b border-slate-200/90 bg-white px-4 sm:px-8 lg:px-12 py-2.5 flex items-center justify-center">
      <div className="flex items-center gap-0.5 bg-slate-50/80 border border-slate-200/90 rounded-2xl px-2 py-1.5 shadow-2xs overflow-x-auto scrollbar-none max-w-full">
        <StudioStepper
          steps={steps}
          currentStep={currentStep}
          onStepClick={onStepClick}
          allowJumpAhead={allowJumpAhead}
        />
      </div>
    </div>
  );
}

/**
 * StudioBottomBar — Shared sticky bottom navigation bar.
 * Handles Back/Next/Generate button rendering based on currentStep + totalSteps.
 *
 * Usage: replace the per-studio ── ROW 3: Sticky Bottom Action Bar ── div.
 */
export interface StudioBottomBarProps {
  steps: readonly StepDefinition[];
  currentStep: number;
  onBack: () => void;
  onNext: () => void;
  /** Replace the Next button on the final step with a render/generate button */
  onGenerate: () => void;
  generateLabel?: string;
  generateDisabled?: boolean;
  isGenerating?: boolean;
  /** Info displayed on the left side of the bar (e.g. credit cost badge) */
  leftContent?: React.ReactNode;
  className?: string;
}

export function StudioBottomBar({
  steps,
  currentStep,
  onBack,
  onNext,
  onGenerate,
  generateLabel = "Generate",
  generateDisabled = false,
  isGenerating = false,
  leftContent,
  className = "",
}: StudioBottomBarProps) {
  const totalSteps = steps.length;
  const scrollContainerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const container = scrollContainerRef.current;
    if (!container) return;
    const activeEl = container.querySelector('[aria-selected="true"]') as HTMLElement | null;
    if (activeEl) {
      activeEl.scrollIntoView({ behavior: "smooth", inline: "center", block: "nearest" });
    }
  }, [currentStep]);
  const firstStepNum = steps[0]?.step ?? 0;
  const lastStepNum = steps[steps.length - 1]?.step ?? Math.max(0, totalSteps - 1);
  const isFirstStep = currentStep <= firstStepNum;
  const isLastStep = currentStep >= lastStepNum;
  const nextStep = steps.find((s) => s.step === currentStep + 1);

  return (
    <div
      className={`shrink-0 border-t border-slate-200/90 bg-white/95 backdrop-blur-xl px-4 sm:px-8 lg:px-12 py-3 pb-[max(12px,env(safe-area-inset-bottom))] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5 shadow-[0_-4px_12px_-4px_rgba(0,0,0,0.06)] ${className}`}
    >
      {/* Left: context info (credit cost, file name, etc.) */}
      <div className="flex items-center gap-2 min-w-0 overflow-hidden">
        {leftContent}
      </div>

      {/* Right: Back + Next/Generate (44px mobile touch targets) */}
      <div className="flex items-center gap-2 w-full sm:w-auto sm:self-auto shrink-0">
        {!isFirstStep && (
          <button
            type="button"
            onClick={onBack}
            className="min-h-[44px] min-w-[44px] sm:min-h-[38px] px-4 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-bold text-slate-700 transition-all cursor-pointer active:scale-95 shadow-xs"
          >
            Back
          </button>
        )}

        {!isLastStep ? (
          <button
            type="button"
            onClick={onNext}
            className="flex-1 sm:flex-initial min-h-[44px] min-w-[44px] sm:min-h-[38px] inline-flex items-center justify-center gap-1.5 px-5 py-2.5 rounded-xl bg-orange-500 hover:bg-orange-600 text-white text-xs font-black transition-all cursor-pointer shadow-sm shadow-orange-500/20 active:scale-95"
          >
            <span>
              {nextStep ? `Next: ${nextStep.title}` : "Next"}
            </span>
            <svg
              width="13"
              height="13"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="m9 18 6-6-6-6" />
            </svg>
          </button>
        ) : (
          <button
            type="button"
            onClick={onGenerate}
            disabled={generateDisabled || isGenerating}
            className="flex-1 sm:flex-initial min-h-[44px] min-w-[44px] sm:min-h-[38px] inline-flex items-center justify-center gap-2 px-6 py-2.5 rounded-xl bg-gradient-to-r from-orange-600 via-amber-600 to-orange-500 hover:from-orange-500 hover:to-amber-500 text-white text-xs font-black transition-all cursor-pointer shadow-md shadow-orange-500/25 active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed disabled:pointer-events-none"
          >
            {isGenerating ? (
              <>
                <svg
                  className="animate-spin"
                  width="14"
                  height="14"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.5"
                  aria-hidden="true"
                >
                  <path d="M21 12a9 9 0 11-6.219-8.56" />
                </svg>
                <span>Generating…</span>
              </>
            ) : (
              <>
                <svg
                  width="14"
                  height="14"
                  viewBox="0 0 24 24"
                  fill="currentColor"
                  aria-hidden="true"
                >
                  <path d="M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5" />
                </svg>
                <span>{generateLabel}</span>
              </>
            )}
          </button>
        )}
      </div>
    </div>
  );
}

export default StudioStepper;
