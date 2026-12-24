import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { QuoteCardDevClient } from "./QuoteCardDevClient";

export const metadata: Metadata = {
  title: "QuoteCard Component Demo | Itnavideo Dev",
  description: "Original QuoteCard GSAP component demo.",
  robots: {
    index: false,
    follow: false,
  },
};

export default function QuoteCardDevPage() {
  if (process.env.NODE_ENV === "production") {
    notFound();
  }

  return <QuoteCardDevClient />;
}

