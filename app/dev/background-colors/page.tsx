import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { BackgroundColorsDevClient } from "./BackgroundColorsDevClient";

export const metadata: Metadata = {
  title: "Internal Background Colors Preview | Itnavideo Dev",
  description: "Internal developer inspection for curated video background colors.",
  robots: {
    index: false,
    follow: false,
  },
};

export default function BackgroundColorsDevPage() {
  if (process.env.NODE_ENV === "production") {
    notFound();
  }

  return <BackgroundColorsDevClient />;
}

