import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { StatCounterDevClient } from "./StatCounterDevClient";

export const metadata: Metadata = {
  title: "StatCounter Component Demo | Itnavideo Dev",
  description: "Original StatCounter GSAP component demo.",
  robots: {
    index: false,
    follow: false,
  },
};

export default function StatCounterDevPage() {
  if (process.env.NODE_ENV === "production") {
    notFound();
  }

  return <StatCounterDevClient />;
}

