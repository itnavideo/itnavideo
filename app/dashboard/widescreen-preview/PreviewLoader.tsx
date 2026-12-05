"use client";

import dynamic from "next/dynamic";

const WidescreenQualityPreviewClient = dynamic(
  () => import("@/components/dashboard/WidescreenQualityPreviewClient"),
  {
    ssr: false,
    loading: () => (
      <div className="min-h-screen bg-slate-950 text-white flex items-center justify-center text-sm">
        Loading 16:9 Widescreen Preview...
      </div>
    ),
  },
);

export default function PreviewLoader() {
  return <WidescreenQualityPreviewClient />;
}
