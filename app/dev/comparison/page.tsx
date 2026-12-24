import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ComparisonDevClient } from "./ComparisonDevClient";

export const metadata: Metadata = {
  title: "Comparison Component Demo | Itnavideo Dev",
  description: "Original Comparison GSAP component demo.",
  robots: {
    index: false,
    follow: false,
  },
};

export default function ComparisonDevPage() {
  if (process.env.NODE_ENV === "production") {
    notFound();
  }

  return <ComparisonDevClient />;
}

