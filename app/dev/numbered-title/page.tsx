import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { NumberedTitleDevClient } from "./NumberedTitleDevClient";

export const metadata: Metadata = {
  title: "NumberedTitle Component Demo | Itnavideo Dev",
  description: "Original NumberedTitle GSAP component demo.",
  robots: {
    index: false,
    follow: false,
  },
};

export default function NumberedTitleDevPage() {
  if (process.env.NODE_ENV === "production") {
    notFound();
  }

  return <NumberedTitleDevClient />;
}

