import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { NarratedWheelDevClient } from "./NarratedWheelDevClient";

export const metadata: Metadata = {
  title: "NarratedWheel Component Demo | Itnavideo Dev",
  description: "Original NarratedWheel component demo.",
  robots: {
    index: false,
    follow: false,
  },
};

export default function NarratedWheelDevPage() {
  if (process.env.NODE_ENV === "production") {
    notFound();
  }

  return <NarratedWheelDevClient />;
}

