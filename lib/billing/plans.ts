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

export const PRICE_VERSION = "2026-12-25-v10";

export const pricingPlans: PricingPlan[] = [
  {
    id: "free",
    name: "Free Trial",
    credits: 2,
    monthlyVideoLimit: 2,
    validDays: 3650,
    billingCycle: "monthly",
    creditKind: "free",
    description: "2 free videos one-time for new users across any studio (9:16 or 16:9).",
    features: [
      "2 free videos total (one-time new-user trial)",
      "Use across ANY studio — 9:16 Shorts or 16:9 Long",
      "1080p Full HD export (with Itnavideo watermark)",
      "No credit card required",
    ],
    button: "Get Started Free",
    href: "/signup",
    popular: false,
    billingPeriodLabel: "2 free videos (one-time)",
    razorpayPlanEnv: "",
    quotes: {
      USD: { currency: "USD", amount: 0, displayPrice: "$0", priceVersion: PRICE_VERSION },
      INR: { currency: "INR", amount: 0, displayPrice: "₹0", priceVersion: PRICE_VERSION },
    },
  },
  {
    id: "starter",
    name: "Starter",
    credits: 120,
    monthlyVideoLimit: 120,
    validDays: 30,
    billingCycle: "monthly",
    creditKind: "subscription",
    description: "120 Credits per month — Most Popular pack for creators publishing 16:9 YouTube & 9:16 Reels.",
    features: [
      "120 Credits / month (1 Cr = 1 Short / 1 Min Long)",
      "120 × 9:16 Shorts OR 24 × 5-Min Long Videos",
      "All 15 active studios — zero watermark",
      "Priority cloud rendering & 1080p Full HD",
      "30-day validity, top up anytime",
    ],
    button: "Buy Starter",
    href: "/pricing",
    popular: true,
    billingPeriodLabel: "30-day pack",
    razorpayPlanEnv: "RAZORPAY_PLAN_STARTER",
    quotes: {
      USD: { currency: "USD", amount: 2999, displayPrice: "$29.99", priceVersion: PRICE_VERSION },
      INR: { currency: "INR", amount: 249900, displayPrice: "₹2,499", priceVersion: PRICE_VERSION },
    },
  },
  {
    id: "pro",
    name: "Creator Pro",
    credits: 300,
    monthlyVideoLimit: 300,
    validDays: 30,
    billingCycle: "monthly",
    creditKind: "subscription",
    description: "300 Credits per month for daily channels, agencies, and high-volume 16:9 + 9:16 production.",
    features: [
      "300 Credits / month (1 Cr = 1 Short / 1 Min Long)",
      "300 × 9:16 Shorts OR 60 × 5-Min Long Videos",
      "All 15 active studios unlocked — zero watermark",
      "Lowest per-credit rate across all plans",
      "Priority cloud rendering & 1080p Full HD",
      "30-day validity",
    ],
    button: "Buy Pro",
    href: "/pricing",
    popular: false,
    billingPeriodLabel: "30-day pack",
    razorpayPlanEnv: "RAZORPAY_PLAN_PRO",
    quotes: {
      USD: { currency: "USD", amount: 6999, displayPrice: "$69.99", priceVersion: PRICE_VERSION },
      INR: { currency: "INR", amount: 599900, displayPrice: "₹5,999", priceVersion: PRICE_VERSION },
    },
  },
];

export function getPricingPlan(planId: string) {
  const clean = (planId || "").trim().toLowerCase();
  if (clean === "free" || clean === "trial") {
    return pricingPlans.find((p) => p.id === "free") || pricingPlans[0];
  }
  if (clean === "mini" || clean === "basic-499" || clean === "499") {
    return pricingPlans.find((p) => p.id === "starter") || pricingPlans[1];
  }
  if (clean === "starter" || clean === "basic" || clean === "starter_pack" || clean === "starter-pack") {
    return pricingPlans.find((p) => p.id === "starter") || pricingPlans[1];
  }
  if (clean === "payg" || clean === "pay-as-you-go" || clean === "topup" || clean === "top-up") {
    return pricingPlans.find((p) => p.id === "pro") || pricingPlans[2];
  }
  if (clean === "growth" || clean === "growth_pack" || clean === "growth-999" || clean === "creator" || clean === "pro" || clean === "agency" || clean === "channel" || clean === "studio" || clean === "pro-1999") {
    return pricingPlans.find((p) => p.id === "pro") || pricingPlans[2];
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
