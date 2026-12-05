"use client";

import React from "react";
import {
  VideoCaptionStylePicker,
  type VideoCaptionStylePickerProps,
} from "@/components/creative-assets";
import { STUDIO_SECONDARY_BUTTON } from "@/components/dashboard/shared/studioDesignSystem";

export interface CaptionSettingsStepProps extends VideoCaptionStylePickerProps {
  onSkip?: () => void;
  skipLabel?: string;
  className?: string;
}

/**
 * Unified Caption Customization Step composing Creative Assets VideoCaptionStylePicker.
 */
export function CaptionSettingsStep({
  onSkip,
  skipLabel = "Skip Captions",
  className = "",
  ...pickerProps
}: CaptionSettingsStepProps) {
  return (
    <div className={`space-y-4 ${className}`}>
      {onSkip && (
        <div className="flex justify-end">
          <button type="button" onClick={onSkip} className={STUDIO_SECONDARY_BUTTON}>
            {skipLabel}
          </button>
        </div>
      )}

      <VideoCaptionStylePicker {...pickerProps} />
    </div>
  );
}

export default CaptionSettingsStep;

