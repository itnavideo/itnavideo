"use client";

import React from "react";
import StudioHeader from "@/components/dashboard/shared/StudioHeader";
import { STUDIO_PAGE_CONTAINER } from "@/components/dashboard/shared/studioDesignSystem";
import { StudioStepperRow, StudioBottomBar, type StepDefinition } from "./StudioStepsBar";
import { UpgradePlanScreen } from "./UpgradePlanScreen";

export interface StudioPageLayoutProps {
  studioName: string;
  badgeLabel?: string;
  aspectRatioLabel?: string;
  alternateFormat?: { label: string; href: string };
  userRemainingCredits?: number;
  isWorking?: boolean;
  elapsedSeconds?: number;
  onBackClick?: () => void;
  headerRight?: React.ReactNode;

  /** Paywall gate */
  isLocked?: boolean;
  lockedDescription?: string;

  /** Optional flexible multi-step bar */
  steps?: StepDefinition[];
  currentStep?: number;
  onStepClick?: (step: number) => void;
  allowJumpAhead?: boolean;

  /** Optional bottom navigation bar */
  showBottomBar?: boolean;
  onStepBack?: () => void;
  onStepNext?: () => void;
  onGenerate?: () => void;
  generateLabel?: string;
  generateDisabled?: boolean;
  isGenerating?: boolean;
  bottomLeftContent?: React.ReactNode;

  children: React.ReactNode;
}

/**
 * Unified page layout shell for all Itnavideo video studios.
 * Centralizes header, paywall lock screen, flexible step progress bar, scrollable workspace, and bottom bar.
 */
export function StudioPageLayout({
  studioName,
  badgeLabel,
  aspectRatioLabel,
  alternateFormat,
  userRemainingCredits,
  isWorking = false,
  elapsedSeconds = 0,
  onBackClick,
  headerRight,
  isLocked = false,
  lockedDescription,
  steps,
  currentStep,
  onStepClick,
  allowJumpAhead = false,
  showBottomBar = false,
  onStepBack,
  onStepNext,
  onGenerate,
  generateLabel,
  generateDisabled,
  isGenerating,
  bottomLeftContent,
  children,
}: StudioPageLayoutProps) {
  return (
    <div className={STUDIO_PAGE_CONTAINER}>
      <StudioHeader
        studioName={studioName}
        badgeLabel={badgeLabel}
        aspectRatioLabel={aspectRatioLabel}
        alternateFormat={alternateFormat}
        userRemainingCredits={userRemainingCredits}
        isWorking={isWorking}
        elapsedSeconds={elapsedSeconds}
        onBackClick={onBackClick}
      >
        {headerRight}
      </StudioHeader>

      {isLocked ? (
        <main className="flex-1 overflow-y-auto bg-slate-50/40">
          <UpgradePlanScreen featureName={studioName} description={lockedDescription} />
        </main>
      ) : (
        <>
          {steps && steps.length > 0 && currentStep !== undefined && (
            <StudioStepperRow
              steps={steps}
              currentStep={currentStep}
              onStepClick={onStepClick}
              allowJumpAhead={allowJumpAhead}
            />
          )}

          <main className="flex-1 overflow-y-auto bg-slate-50/40">
            <div className="max-w-5xl mx-auto px-4 sm:px-6 py-5 sm:py-6">
              {children}
            </div>
          </main>

          {showBottomBar && steps && steps.length > 0 && currentStep !== undefined && (
            <StudioBottomBar
              steps={steps}
              currentStep={currentStep}
              onBack={onStepBack || (() => {})}
              onNext={onStepNext || (() => {})}
              onGenerate={onGenerate || (() => {})}
              generateLabel={generateLabel}
              generateDisabled={generateDisabled}
              isGenerating={isGenerating}
              leftContent={bottomLeftContent}
            />
          )}
        </>
      )}
    </div>
  );
}

export default StudioPageLayout;

