export type BillingCurrency = "INR" | "USD" | "EUR" | "AED" | "THB" | "GBP";

export type PricingQuote = {
  currency: BillingCurrency;
  amount: number;
  displayPrice: string;
  priceVersion: string;
};

export type CreditKind = "free" | "subscription" | "topup";

export type PricingPlan = {
  id: string;
  name: string;
  credits: number;
  monthlyVideoLimit: number;
  validDays: number;
  billingCycle: "monthly" | "annual";
  creditKind: CreditKind;
  comingSoon?: boolean;
  description: string;
  features: string[];
  button: string;
  href: string;
  popular: boolean;
  billingPeriodLabel: string;
  razorpayPlanEnv: string;
  quotes: Partial<Record<BillingCurrency, PricingQuote>> & { INR: PricingQuote };
};

export interface PaygTopUpPack {
  id: string;
  label: string;
  credits: number;
  usdCents: number;
  inrPaise: number;
  usdDisplay: string;
  inrDisplay: string;
}

export const PAYG_TOPUP_PACKS: PaygTopUpPack[] = [
  {
    id: "payg-35",
    label: "Starter Top-Up",
    credits: 35,
    usdCents: 1000,
    inrPaise: 99900,
    usdDisplay: "$10",
    inrDisplay: "₹999",
  },
  {
    id: "payg-90",
    label: "Creator Top-Up",
    credits: 90,
    usdCents: 2500,
    inrPaise: 249900,
    usdDisplay: "$25",
    inrDisplay: "₹2,499",
  },
  {
    id: "payg-190",
    label: "Studio Top-Up",
    credits: 190,
    usdCents: 5000,
    inrPaise: 499900,
    usdDisplay: "$50",
    inrDisplay: "₹4,999",
  },
];

export const PRICE_VERSION = "2026-12-17-v8";

export const pricingPlans: PricingPlan[] = [
  {
    id: "free",
    name: "Free Plan",
    credits: 5,
    monthlyVideoLimit: 5,
    validDays: 3650,
    billingCycle: "monthly",
    creditKind: "free",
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
    creditKind: "subscription",
    description: "25 Credits per month. Ideal entry pack for 25 Shorts or five 5-minute 16:9 videos.",
    features: [
      "25 Credits / month (1 Cr = 1 Short / 1 Min Long)",
      "25 × 9:16 Shorts OR 5 × 5-Min Long Videos",
      "All 15 active studios unlocked — zero watermark",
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
    name: "Starter",
    credits: 100,
    monthlyVideoLimit: 100,
    validDays: 30,
    billingCycle: "monthly",
    creditKind: "subscription",
    description: "100 Credits per month — best value for consistent creators publishing 16:9 YouTube & 9:16 Reels.",
    features: [
      "100 Credits / month (1 Cr = 1 Short / 1 Min Long)",
      "100 × 9:16 Shorts OR 20 × 5-Min Long Videos",
      "All 15 active studios — zero watermark",
      "Lowest per-credit rate across all plans",
      "Priority cloud rendering & 1080p Full HD",
      "30-day validity, pair with Pay As You Go anytime",
    ],
    button: "Buy Starter",
    href: "/pricing",
    popular: true,
    billingPeriodLabel: "30-day pack",
    razorpayPlanEnv: "RAZORPAY_PLAN_STARTER",
    quotes: {
      USD: { currency: "USD", amount: 2000, displayPrice: "$20", priceVersion: PRICE_VERSION },
      INR: { currency: "INR", amount: 200000, displayPrice: "₹2,000", priceVersion: PRICE_VERSION },
    },
  },
  {
    id: "payg",
    name: "Pay As You Go",
    credits: 35,
    monthlyVideoLimit: 35,
    validDays: 180,
    billingCycle: "monthly",
    creditKind: "topup",
    comingSoon: true,
    description: "On-demand credit packs starting at $10 / ₹999 (no subscription). Powered by upcoming Stripe billing.",
    features: [
      "Minimum $10 / ₹999 credit pack (35 Credits)",
      "Credit-pack wallet — no per-video card fees",
      "No monthly commitment or recurring lock-in",
      "180-day wallet validity (use alongside Starter)",
      "All 15 active studios unlocked — zero watermark",
      "Stripe global checkout integration coming soon",
    ],
    button: "Stripe Coming Soon",
    href: "/pricing",
    popular: false,
    billingPeriodLabel: "Min. $10 / ₹999 pack",
    razorpayPlanEnv: "",
    quotes: {
      USD: { currency: "USD", amount: 1000, displayPrice: "$10", priceVersion: PRICE_VERSION },
      INR: { currency: "INR", amount: 99900, displayPrice: "₹999", priceVersion: PRICE_VERSION },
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
  if (clean === "payg" || clean === "pay-as-you-go" || clean === "topup" || clean === "top-up") {
    return pricingPlans.find((p) => p.id === "payg") || pricingPlans[3];
  }
  if (clean === "growth" || clean === "growth_pack" || clean === "growth-999" || clean === "creator" || clean === "pro" || clean === "agency" || clean === "channel" || clean === "studio" || clean === "pro-1999") {
    return pricingPlans.find((p) => p.id === "starter") || pricingPlans[2];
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
