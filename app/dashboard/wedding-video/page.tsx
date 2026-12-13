"use client";

import React from "react";
import { WeddingVideoStudio } from "@/components/dashboard/WeddingVideoStudio";
import { MainPipelineGate, useMainPipeline } from "@/components/dashboard/main-pipeline";

export default function WeddingVideoPage() {
  const { authLoading, entitlementLoading, isLocked, videoType } = useMainPipeline({
    mode: "weddingVideo",
    requireAuth: false,
  });

  return (
    <MainPipelineGate
      loading={authLoading || entitlementLoading}
      isLocked={isLocked}
      featureName={videoType.featureName}
      description={videoType.paywallDescription}
    >
      <WeddingVideoStudio />
    </MainPipelineGate>
  );
}

