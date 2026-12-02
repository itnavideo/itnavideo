"use client";

import dynamic from "next/dynamic";

const WhiteboardPreviewClient = dynamic(
  () => import("./WhiteboardPreviewClient"),
  {
    ssr: false,
    loading: () => (
      <div className="min-h-screen bg-slate-950 text-white flex items-center justify-center text-sm">
        Loading Whiteboard Preview...
      </div>
    ),
  },
);

export default function PreviewLoader() {
  return <WhiteboardPreviewClient />;
}
