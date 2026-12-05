"use client";

import React from "react";
import {
  VideoBackgroundColorPicker,
  VideoFontPicker,
  VideoAnimationPicker,
  type VideoBackgroundColorPickerProps,
  type VideoFontPickerProps,
  type VideoAnimationPickerProps,
} from "@/components/creative-assets";
import { STUDIO_SECONDARY_BUTTON } from "@/components/dashboard/shared/studioDesignSystem";

export interface VisualStyleStepProps {
  background?: VideoBackgroundColorPickerProps;
  fonts?: VideoFontPickerProps;
  animations?: VideoAnimationPickerProps;
  onSkip?: () => void;
  skipLabel?: string;
  className?: string;
}

/**
 * Unified Visual Style Step composing Creative Assets pickers
 * (VideoBackgroundColorPicker, VideoFontPicker, VideoAnimationPicker).
 */
export function VisualStyleStep({
  background,
  fonts,
  animations,
  onSkip,
  skipLabel = "Skip Visual Customization",
  className = "",
}: VisualStyleStepProps) {
  return (
    <div className={`space-y-5 ${className}`}>
      {onSkip && (
        <div className="flex justify-end">
          <button type="button" onClick={onSkip} className={STUDIO_SECONDARY_BUTTON}>
            {skipLabel}
          </button>
        </div>
      )}

      {background && <VideoBackgroundColorPicker {...background} />}
      {fonts && <VideoFontPicker {...fonts} />}
      {animations && <VideoAnimationPicker {...animations} />}
    </div>
  );
}

export default VisualStyleStep;

