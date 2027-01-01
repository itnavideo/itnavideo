"use client";

import React from "react";
import { EngineContext } from "@/services/engine/runtime";
import type { CustomComponentId } from "@/services/ai/narrationComponentSync";
import type { BackgroundColorPalette } from "../backgrounds/BackgroundCatalog";
import { NumberedTitleCanvas } from "./NumberedTitle";
import { StatCounterCanvas } from "./StatCounter";
import { StepListCanvas } from "./StepList";
import { ComparisonCanvas } from "./Comparison";
import { QuoteCardCanvas } from "./QuoteCard";
import { NarratedWheel, type Step as WheelStep } from "./NarratedWheel";
import { NarratedPieChart, type PieSliceDatum } from "./NarratedPieChart";

export interface CustomComponentRendererProps {
  componentId: CustomComponentId;
  componentProps?: Record<string, unknown>;
  sceneFrame: number;
  fps?: number;
  width?: number;
  height?: number;
  durationInFrames?: number;
  palette?: BackgroundColorPalette;
}

/**
 * Deterministic, frame-exact renderer for all 7 custom video components.
 * Shared across 16:9 (FACELESS_LONG_VIDEO) and 9:16 (FACELESS_SHORTS) builders.
 */
export function CustomComponentRenderer({
  componentId,
  componentProps = {},
  sceneFrame,
  fps = 30,
  width = 1920,
  height = 1080,
  durationInFrames = 180,
  palette,
}: CustomComponentRendererProps) {
  const timeSec = Math.max(0, sceneFrame / Math.max(1, fps));
  const isLight = palette ? !palette.isDark : false;
  const textInk = palette?.textPrimary || (isLight ? "#0F172A" : "#FFFFFF");
  const mutedInk = palette?.textSecondary || (isLight ? "#475569" : "#CBD5E1");
  const accentInk = palette?.accent || "#EA580C";
  const cardInk = palette?.cardBg || (isLight ? "rgba(15, 23, 42, 0.06)" : "rgba(255, 255, 255, 0.1)");

  const renderInner = () => {
    switch (componentId) {
      case "numbered_title":
        return (
          <NumberedTitleCanvas
            {...(componentProps as Record<string, unknown>)}
            timeSec={timeSec}
          />
        );
      case "stat_counter":
        return (
          <StatCounterCanvas
            {...(componentProps as Record<string, unknown>)}
            timeSec={timeSec}
          />
        );
      case "step_list":
        return (
          <StepListCanvas
            {...(componentProps as Record<string, unknown>)}
            timeSec={timeSec}
          />
        );
      case "comparison":
        return (
          <ComparisonCanvas
            {...(componentProps as Record<string, unknown>)}
            timeSec={timeSec}
          />
        );
      case "quote_card":
        return (
          <QuoteCardCanvas
            {...(componentProps as Record<string, unknown>)}
            timeSec={timeSec}
          />
        );
      case "narrated_wheel":
        return (
          <div className="relative w-full h-full overflow-hidden [&_svg]:w-full [&_svg]:h-full">
            <EngineContext.Provider
              value={{
                frame: sceneFrame,
                fps,
                width,
                height,
                durationInFrames,
                offsetFrame: 0,
              }}
            >
              <NarratedWheel
                steps={componentProps.steps as WheelStep[] | undefined}
                audioSrc={componentProps.audioSrc as string | undefined}
                background={palette ? "transparent" : undefined}
                textColor={palette ? textInk : undefined}
              />
            </EngineContext.Provider>
          </div>
        );
      case "narrated_pie_chart":
        return (
          <div className="w-full h-full flex items-center justify-center overflow-hidden">
            <NarratedPieChart
              title={componentProps.title as string | undefined}
              data={componentProps.data as PieSliceDatum[] | undefined}
              theme={palette ? (palette.isDark ? "dark" : "light") : ((componentProps.theme as "light" | "dark" | undefined) || "light")}
              showReplay={false}
              timeSec={timeSec}
              className="w-full h-full flex flex-col items-center justify-center"
            />
          </div>
        );
      default:
        return null;
    }
  };

  if (!palette) {
    return renderInner();
  }

  return (
    <div className="itna-custom-comp-themed relative w-full h-full">
      <style>{`
        .itna-custom-comp-themed .nt,
        .itna-custom-comp-themed .sc,
        .itna-custom-comp-themed .sl,
        .itna-custom-comp-themed .cp,
        .itna-custom-comp-themed .qc,
        .itna-custom-comp-themed .npc-root {
          background: transparent !important;
          --bg0: transparent !important;
          --bg1: transparent !important;
          --a: ${accentInk} !important;
          --b: ${accentInk} !important;
          --card: ${cardInk} !important;
          --txt: ${textInk} !important;
          --sub: ${mutedInk} !important;
          --ink: ${textInk} !important;
          color: ${textInk} !important;
        }
        .itna-custom-comp-themed .nt .txt,
        .itna-custom-comp-themed .sc,
        .itna-custom-comp-themed .sl,
        .itna-custom-comp-themed .cp,
        .itna-custom-comp-themed .qc {
          color: ${textInk} !important;
          ${isLight ? "text-shadow: none !important;" : ""}
        }
        ${isLight ? `
        .itna-custom-comp-themed .cp .ic,
        .itna-custom-comp-themed .sc .dl {
          background: rgba(15, 23, 42, 0.08) !important;
        }
        .itna-custom-comp-themed .sc .trk {
          stroke: rgba(15, 23, 42, 0.14) !important;
        }
        ` : ""}
      `}</style>
      {renderInner()}
    </div>
  );
}

