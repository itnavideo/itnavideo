import { SubscriptionPricingCards } from "@/components/billing/SubscriptionPricingCards";
import { getRegionalPlanDisplayPrices } from "@/lib/billing/region";

export default async function PricingSection() {
  const { countryCode, displayPrices } = await getRegionalPlanDisplayPrices();
  const initialCurrency = countryCode.toUpperCase() === "IN" ? "INR" : "USD";
  return <SubscriptionPricingCards displayPrices={displayPrices} initialCurrency={initialCurrency} />;
}
