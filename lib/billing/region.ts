import { headers } from "next/headers";
import { pricingPlans, resolvePlanQuoteForCountry } from "@/lib/billing/plans";

/**
 * Resolves the visitor's billing region and returns exact local price per plan.
 */
export async function getRegionalPlanDisplayPrices() {
  const headersList = await headers();
  const countryCode = headersList.get("x-country-code") || headersList.get("cf-ipcountry") || headersList.get("x-vercel-ip-country") || "";

  const displayPrices = Object.fromEntries(pricingPlans.map((plan) => [plan.id, resolvePlanQuoteForCountry(plan, countryCode).displayPrice]));

  return {
    countryCode,
    displayPrices,
    freePrice: displayPrices.free || "$0",
    starterPrice: displayPrices.starter || "$20",
    growthPrice: displayPrices.growth || "$49",
    proPrice: displayPrices.pro || "$99",
    agencyPrice: displayPrices.pro || "$99",
    businessPrice: displayPrices.pro || "$99",
    enterprisePrice: displayPrices.pro || "$99",
  };
}
