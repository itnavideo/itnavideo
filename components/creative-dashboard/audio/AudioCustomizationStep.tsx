"use client";

import React from "react";
import {
  BackgroundMusic,
  AudioDucking,
  SoundEffects,
  type BackgroundMusicProps,
  type AudioDuckingProps,
  type SoundEffectsProps,
} from "@/components/creative-assets";
import { STUDIO_SECONDARY_BUTTON } from "@/components/dashboard/shared/studioDesignSystem";

export interface AudioCustomizationStepProps {
  music?: BackgroundMusicProps;
  ducking?: AudioDuckingProps;
  sfx?: SoundEffectsProps;
  onSkip?: () => void;
  skipLabel?: string;
  className?: string;
}

/**
 * Unified Audio Customization Step composing Creative Assets audio pickers
 * (BackgroundMusic, AudioDucking, SoundEffects) with an optional Skip action.
 */
export function AudioCustomizationStep({
  music,
  ducking,
  sfx,
  onSkip,
  skipLabel = "Skip Audio Settings",
  className = "",
}: AudioCustomizationStepProps) {
  return (
    <div className={`space-y-5 ${className}`}>
      {onSkip && (
        <div className="flex justify-end">
          <button type="button" onClick={onSkip} className={STUDIO_SECONDARY_BUTTON}>
            {skipLabel}
          </button>
        </div>
      )}

      {music && <BackgroundMusic {...music} />}
      {ducking && <AudioDucking {...ducking} />}
      {sfx && <SoundEffects {...sfx} />}
    </div>
  );
}

export default AudioCustomizationStep;

