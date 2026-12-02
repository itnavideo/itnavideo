"use client";

import dynamic from "next/dynamic";

const FacelessVideoPreviewClient = dynamic(
  () => import("./FacelessVideoPreviewClient"),
  {
    ssr: false,
    loading: () => (
      <div className="min-h-screen bg-slate-950 text-white flex items-center justify-center text-sm">
        Loading 16:9 Studio Preview...
      </div>
    ),
  },
);

export default function PreviewLoader() {
  return <FacelessVideoPreviewClient />;
}
