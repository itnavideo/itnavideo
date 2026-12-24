import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { StepListDevClient } from "./StepListDevClient";

export const metadata: Metadata = {
  title: "StepList Component Demo | Itnavideo Dev",
  description: "Original StepList GSAP component demo.",
  robots: {
    index: false,
    follow: false,
  },
};

export default function StepListDevPage() {
  if (process.env.NODE_ENV === "production") {
    notFound();
  }

  return <StepListDevClient />;
}

