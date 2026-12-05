export type BillingCurrency = "INR" | "USD" | "EUR" | "AED" | "THB" | "GBP";

export type PricingQuote = {
  currency: BillingCurrency;
  amount: number;
  displayPrice: string;
  priceVersion: string;
};

export type PricingPlan = {
  id: string;
  name: string;
  credits: number;
  monthlyVideoLimit: number;
  validDays: number;
  billingCycle: "monthly" | "annual";
  description: string;
  features: string[];
  button: string;
  href: string;
  popular: boolean;
  billingPeriodLabel: string;
  razorpayPlanEnv: string;
  quotes: Partial<Record<BillingCurrency, PricingQuote>> & { INR: PricingQuote };
};

export const PRICE_VERSION = "2026-12-01-v7";

export const pricingPlans: PricingPlan[] = [
  {
    id: "free",
    name: "Free Plan",
    credits: 5,
    monthlyVideoLimit: 5,
    validDays: 3650,
    billingCycle: "monthly",
    description: "5 free videos total across any studio (9:16 or 16:9). Use in 1 day or across multiple days.",
    features: [
      "5 total free videos (lifetime free quota)",
      "Use across ANY studio — 9:16 Shorts or 16:9 Long",
      "Use all 5 in one day or spread across days",
      "1080p Full HD export (with Itnavideo watermark)",
      "No credit card required",
    ],
    button: "Get Started Free",
    href: "/signup",
    popular: false,
    billingPeriodLabel: "5 free videos total",
    razorpayPlanEnv: "",
    quotes: {
      USD: { currency: "USD", amount: 0, displayPrice: "$0", priceVersion: PRICE_VERSION },
      INR: { currency: "INR", amount: 0, displayPrice: "₹0", priceVersion: PRICE_VERSION },
    },
  },
  {
    id: "mini",
    name: "Creator Mini",
    credits: 25,
    monthlyVideoLimit: 25,
    validDays: 30,
    billingCycle: "monthly",
    description: "25 Credits per month. Ideal entry pack for 25 Shorts or five 5-minute 16:9 videos.",
    features: [
      "25 Credits / month (1 Cr = 1 Short / 1 Min Long)",
      "25 × 9:16 Shorts OR 5 × 5-Min Long Videos",
      "All 15 studios unlocked — zero watermark",
      "1080p Full HD cloud export",
      "30-day validity, top up anytime",
    ],
    button: "Buy Mini",
    href: "/pricing",
    popular: false,
    billingPeriodLabel: "30-day pack",
    razorpayPlanEnv: "RAZORPAY_PLAN_MINI",
    quotes: {
      USD: { currency: "USD", amount: 500, displayPrice: "$5", priceVersion: PRICE_VERSION },
      INR: { currency: "INR", amount: 49900, displayPrice: "₹499", priceVersion: PRICE_VERSION },
    },
  },
  {
    id: "starter",
    name: "Starter (Shorts & Long)",
    credits: 100,
    monthlyVideoLimit: 100,
    validDays: 30,
    billingCycle: "monthly",
    description: "100 Credits per month. Create 100 Shorts or up to twenty 5-minute Long Videos.",
    features: [
      "100 Credits / month (1 Cr = 1 Short / 1 Min Long)",
      "100 × 9:16 Shorts OR 20 × 5-Min Long Videos",
      "Auto Captions, Kinetic Typography & Whiteboard",
      "Faceless Video Generator & Book Summary",
      "1080p Full HD, zero watermark",
      "30-day validity, top up anytime",
    ],
    button: "Buy Starter",
    href: "/pricing",
    popular: false,
    billingPeriodLabel: "30-day pack",
    razorpayPlanEnv: "RAZORPAY_PLAN_STARTER",
    quotes: {
      USD: { currency: "USD", amount: 2000, displayPrice: "$20", priceVersion: PRICE_VERSION },
      INR: { currency: "INR", amount: 200000, displayPrice: "₹2,000", priceVersion: PRICE_VERSION },
    },
  },
  {
    id: "growth",
    name: "Growth (Shorts + Long)",
    credits: 250,
    monthlyVideoLimit: 250,
    validDays: 30,
    billingCycle: "monthly",
    description: "Best for active YouTubers & creators publishing weekly long-form & daily reels.",
    features: [
      "250 Credits / month (1 Cr = 1 Short / 1 Min Long)",
      "Up to 250 Shorts OR 50 × 5-Min Long Videos",
      "Faceless Video Generator (16:9 Cinema)",
      "Book Summary & Image to Video AI",
      "Long Video to Viral Clips & AI Audio Cleaner",
      "1080p Full HD, Priority Cloud Queue",
    ],
    button: "Buy Growth",
    href: "/pricing",
    popular: true,
    billingPeriodLabel: "30-day pack",
    razorpayPlanEnv: "RAZORPAY_PLAN_GROWTH",
    quotes: {
      USD: { currency: "USD", amount: 4900, displayPrice: "$49", priceVersion: PRICE_VERSION },
      INR: { currency: "INR", amount: 450000, displayPrice: "₹4,500", priceVersion: PRICE_VERSION },
    },
  },
  {
    id: "pro",
    name: "Pro Agency",
    credits: 600,
    monthlyVideoLimit: 600,
    validDays: 30,
    billingCycle: "monthly",
    description: "High-volume power pack for agencies, media studios & multi-channel creators.",
    features: [
      "600 Credits / month (1 Cr = 1 Short / 1 Min Long)",
      "Up to 600 Shorts OR 120 × 5-Min Long Videos",
      "All 15 dedicated studio engines unlocked",
      "Max 5-Minute Video Length (9,000 frames @ 30 FPS)",
      "Turbo Fast-Lane Cloud Queue & Retake Detection",
      "Full Commercial & Client Rights + VIP Support",
    ],
    button: "Buy Pro",
    href: "/pricing",
    popular: false,
    billingPeriodLabel: "30-day pack",
    razorpayPlanEnv: "RAZORPAY_PLAN_PRO",
    quotes: {
      USD: { currency: "USD", amount: 9900, displayPrice: "$99", priceVersion: PRICE_VERSION },
      INR: { currency: "INR", amount: 900000, displayPrice: "₹9,000", priceVersion: PRICE_VERSION },
    },
  },
];

export function getPricingPlan(planId: string) {
  const clean = (planId || "").trim().toLowerCase();
  if (clean === "free" || clean === "trial") {
    return pricingPlans.find((p) => p.id === "free") || pricingPlans[0];
  }
  if (clean === "mini" || clean === "basic-499" || clean === "499") {
    return pricingPlans.find((p) => p.id === "mini") || pricingPlans[1];
  }
  if (clean === "starter" || clean === "basic" || clean === "starter_pack" || clean === "starter-pack") {
    return pricingPlans.find((p) => p.id === "starter") || pricingPlans[2];
  }
  if (clean === "growth" || clean === "growth_pack" || clean === "growth-999" || clean === "creator") {
    return pricingPlans.find((p) => p.id === "growth") || pricingPlans[3];
  }
  if (clean === "pro" || clean === "agency" || clean === "channel" || clean === "studio" || clean === "pro-1999") {
    return pricingPlans.find((p) => p.id === "pro") || pricingPlans[4];
  }
  return pricingPlans.find((plan) => plan.id === clean) || null;
}

export function getPlanQuoteForCurrency(plan: PricingPlan, currency: string) {
  return plan.quotes[currency.toUpperCase() as BillingCurrency] || plan.quotes.INR || plan.quotes.USD;
}

export function resolvePlanQuoteForCountry(plan: PricingPlan, countryCode?: string | null) {
  const currency = countryCurrency(countryCode);
  const quote = plan.quotes[currency] || plan.quotes.INR || plan.quotes.USD;
  return {
    ...quote,
    displayPrice: quote.displayPrice || "₹0",
  };
}

export function getRazorpayPlanId(plan: PricingPlan, currency: BillingCurrency = "INR") {
  if (!plan.razorpayPlanEnv) return "";
  const env = currency === "INR" ? plan.razorpayPlanEnv : `${plan.razorpayPlanEnv}_${currency}`;
  return process.env[env]?.trim() || "";
}

function countryCurrency(countryCode?: string | null): BillingCurrency {
  const country = (countryCode || "").toUpperCase();
  if (country === "IN") return "INR";
  return "USD";
}
