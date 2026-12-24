import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { NarratedPieChartDevClient } from "./NarratedPieChartDevClient";

export const metadata: Metadata = {
  title: "Narrated Pie Chart Preview | Itnavideo Dev",
  description: "Original Narrated Pie Chart demo.",
  robots: {
    index: false,
    follow: false,
  },
};

export default function NarratedPieChartDevPage() {
  if (process.env.NODE_ENV === "production") {
    notFound();
  }

  return <NarratedPieChartDevClient />;
}

