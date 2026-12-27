"use client";

import React from "react";
import { EngineContext } from "@/services/engine/runtime";
import type { CustomComponentId } from "@/services/ai/narrationComponentSync";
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
}: CustomComponentRendererProps) {
  const timeSec = Math.max(0, sceneFrame / Math.max(1, fps));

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
            theme={(componentProps.theme as "light" | "dark" | undefined) || "light"}
            showReplay={false}
            timeSec={timeSec}
            className="w-full h-full flex flex-col items-center justify-center"
          />
        </div>
      );
    default:
      return null;
  }
}

