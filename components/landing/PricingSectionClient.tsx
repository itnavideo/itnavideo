'use client';

import { useCallback, useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { 
  Check, 
  Sparkles, 
  Coins, 
  X, 
  ArrowRight,
  ChevronDown,
  ChevronUp,
  Loader2,
} from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/components/auth/AuthContext';
import { supabase } from '@/lib/supabase/client';
import { trackViewPricing, trackBeginCheckout, trackPurchase } from '@/lib/analytics/gtag';
import { trackEvent } from '@/components/analytics/PostHogProvider';

type PricingRazorpayPayment = {
  razorpay_payment_id: string;
  razorpay_order_id: string;
  razorpay_signature: string;
};

type PricingRazorpayFailure = {
  error?: { description?: string; reason?: string };
};

type PricingRazorpayInstance = {
  open: () => void;
  on: (event: 'payment.failed', callback: (response: PricingRazorpayFailure) => void) => void;
};

type PricingRazorpayConstructor = new (options: {
  key: string;
  amount: number;
  currency: string;
  name: string;
  description: string;
  order_id: string;
  theme: { color: string };
  notes: Record<string, string>;
  modal: { ondismiss: () => void };
  handler: (payment: PricingRazorpayPayment) => void;
}) => PricingRazorpayInstance;

type PricingRazorpayWindow = Window & { Razorpay?: PricingRazorpayConstructor };

type PricingSectionClientProps = {
  proPrice?: string;
  businessPrice?: string;
  enterprisePrice?: string;
};

async function getSessionHeaders() {
  const { data, error } = await supabase.auth.getSession();
  const accessToken = data.session?.access_token;
  if (error || !accessToken) throw new Error("Please log in again before checkout.");
  return { Authorization: `Bearer ${accessToken}` };
}

function loadRazorpayScript() {
  if (typeof window !== 'undefined' && (window as PricingRazorpayWindow).Razorpay) return Promise.resolve(true);

  return new Promise<boolean>((resolve) => {
    const existingScript = document.querySelector<HTMLScriptElement>(
      'script[src="https://checkout.razorpay.com/v1/checkout.js"]',
    );

    if (existingScript) {
      existingScript.addEventListener("load", () => resolve(true), { once: true });
      existingScript.addEventListener("error", () => resolve(false), { once: true });
      return;
    }

    const script = document.createElement("script");
    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    script.async = true;
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
}

async function readJson<T>(response: Response) {
  const payload = (await response.json().catch(() => ({}))) as T;
  if (!response.ok) {
    const error =
      payload && typeof payload === "object" && "error" in payload
        ? String((payload as { error?: unknown }).error)
        : "Request failed.";
    throw new Error(error);
  }
  return payload;
}

const PLAN_CARDS = [
  {
    id: 'free',
    name: 'Free Plan',
    priceINRMonthly: 0,
    priceINRAnnual: 0,
    priceUSDMonthly: 0,
    priceUSDAnnual: 0,
    description: 'Try ItnaVideo free. 5 free videos total — no credit card required.',
    credits: '5 Free Videos',
    videoCapacity: '9:16 Shorts or 16:9 Long',
    videoTypes: 'All 15 Active Video Studios',
    shortLimit: 'Use all 5 in 1 day or across days',
    longLimit: '1080p Full HD (with watermark)',
    quality: '1080p Full HD',
    watermark: 'Itnavideo Watermark',
    renderSpeed: 'Standard Queue',
    ctaINR: 'Get Started Free',
    ctaUSD: 'Get Started Free',
    popular: false,
    comingSoon: false,
  },
  {
    id: 'mini',
    name: 'Creator Mini',
    priceINRMonthly: 499,
    priceINRAnnual: 416,
    priceUSDMonthly: 5,
    priceUSDAnnual: 4,
    description: 'Accessible entry pack to test full watermark-free quality.',
    credits: '25 Credits',
    videoCapacity: '25 Shorts or 5 × 5-Min Long',
    videoTypes: 'All 15 Active Video Studios',
    shortLimit: '25 × 9:16 Shorts (1 credit each)',
    longLimit: '5 × 5-Min 16:9 Videos (1 cr/min)',
    quality: '1080p Full HD',
    watermark: 'No Watermark',
    renderSpeed: 'Fast Render Queue',
    ctaINR: 'Get Mini — ₹499',
    ctaUSD: 'Get Mini — $5',
    popular: false,
    comingSoon: false,
  },
  {
    id: 'starter',
    name: 'Starter',
    priceINRMonthly: 2000,
    priceINRAnnual: 1667,
    priceUSDMonthly: 20,
    priceUSDAnnual: 17,
    description: 'Best value monthly pack for creators publishing weekly.',
    credits: '100 Credits',
    videoCapacity: '100 Shorts or 20 × 5-Min Long',
    videoTypes: 'All 15 Active Video Studios',
    shortLimit: '100 × 9:16 Shorts (1 credit each)',
    longLimit: '20 × 5-Min 16:9 Videos (1 cr/min)',
    quality: '1080p Full HD',
    watermark: 'No Watermark',
    renderSpeed: 'Priority Render Queue',
    ctaINR: 'Get Starter — ₹2,000',
    ctaUSD: 'Get Starter — $20',
    popular: true,
    comingSoon: false,
  },
  {
    id: 'payg',
    name: 'Pay As You Go',
    priceINRMonthly: 999,
    priceINRAnnual: 999,
    priceUSDMonthly: 10,
    priceUSDAnnual: 10,
    description: 'On-demand credit top-ups via Stripe (no monthly subscription).',
    credits: 'From 35 Credits',
    videoCapacity: 'Min. $10 / ₹999 Credit Pack',
    videoTypes: 'All 15 Active Video Studios',
    shortLimit: 'Top up 35 / 90 / 190 credits anytime',
    longLimit: '180-day wallet validity (no lock-in)',
    quality: '1080p Full HD',
    watermark: 'No Watermark',
    renderSpeed: 'Fast Render Queue',
    ctaINR: 'Stripe Coming Soon',
    ctaUSD: 'Stripe Coming Soon',
    popular: false,
    comingSoon: true,
  },
];

const COMPARISON_ROWS = [
  {
    category: 'Video Workflows',
    items: [
      { name: 'Auto Caption Generator (9:16)', free: 'Free · 5/Day', mini: true, starter: true, payg: true },
      { name: 'YouTube Subtitle Generator (16:9)', free: 'Free · 5/Day', mini: true, starter: true, payg: true },
      { name: 'Faceless Video & Talking Head (16:9)', free: '5-Video Trial', mini: true, starter: true, payg: true },
      { name: 'Faceless Shorts & Talking Head Shorts (9:16)', free: '5-Video Trial', mini: true, starter: true, payg: true },
      { name: 'Long Video Clips & Promo (9:16)', free: '5-Video Trial', mini: true, starter: true, payg: true },
      { name: 'Whiteboard, Compare & Split Screen (9:16)', free: '5-Video Trial', mini: true, starter: true, payg: true },
      { name: 'Image to Video & Book Summary (16:9)', free: '5-Video Trial', mini: true, starter: true, payg: true },
      { name: 'AI Audio Cleaner', free: '5-Video Trial', mini: true, starter: true, payg: true },
    ],
  },
  {
    category: 'Usage & Credit Economics',
    items: [
      { name: 'Credits Included', free: '5 Free Total', mini: '25 Credits', starter: '100 Credits', payg: '35+ Credits / Pack' },
      { name: '9:16 Shorts & Reels (1 credit each)', free: 'Up to 5', mini: '25 videos', starter: '100 videos', payg: '35+ videos' },
      { name: '16:9 Widescreen (1 credit / min)', free: 'Up to 5 min', mini: '25 mins', starter: '100 mins', payg: '35+ mins' },
      { name: 'Billing Type', free: 'Free', mini: 'Monthly / Annual', starter: 'Monthly / Annual', payg: 'One-Time Credit Pack' },
    ],
  },
  {
    category: 'Output & Quality',
    items: [
      { name: 'Export Resolution', free: '1080p Full HD', mini: '1080p Full HD', starter: '1080p Full HD', payg: '1080p Full HD' },
      { name: 'Itnavideo Watermark', free: 'Included', mini: 'No Watermark', starter: 'No Watermark', payg: 'No Watermark' },
      { name: 'Aspect Ratios Supported', free: '9:16 & 16:9', mini: '9:16 & 16:9', starter: '9:16 & 16:9', payg: '9:16 & 16:9' },
      { name: 'Render Queue Priority', free: 'Standard Queue', mini: 'Fast Queue', starter: 'Priority Queue', payg: 'Fast Queue' },
    ],
  },
  {
    category: 'Billing & Support',
    items: [
      { name: 'Support Level', free: 'Email Support', mini: 'Email Support', starter: 'Priority Email', payg: 'Email Support' },
      { name: 'Payment Gateway', free: 'No Card Needed', mini: 'Razorpay / Stripe Soon', starter: 'Razorpay / Stripe Soon', payg: 'Stripe Coming Soon' },
    ],
  },
];

export function PricingSectionClient({ proPrice, businessPrice, enterprisePrice }: PricingSectionClientProps) {
  const router = useRouter();
  const { user, loading: authLoading } = useAuth();
  const [showTable, setShowTable] = useState<boolean>(true);
  const [billingCycle, setBillingCycle] = useState<'monthly' | 'annual'>('annual');
  const [currency, setCurrency] = useState<'USD' | 'INR'>('USD');
  const [loadingPlan, setLoadingPlan] = useState<string | null>(null);
  const [message, setMessage] = useState<{ type: "success" | "error" | "info"; text: string } | null>(null);

  useEffect(() => {
    trackViewPricing('pricing_page');
    try {
      const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || '';
      if (tz.includes('Calcutta') || tz.includes('Kolkata') || tz.includes('Asia/Colombo')) {
        const timer = window.setTimeout(() => setCurrency('INR'), 0);
        return () => window.clearTimeout(timer);
      }
    } catch {
      // Ignore timezone detection failures
    }
  }, []);

  const startCheckout = useCallback(
    async (planId: string) => {
      if (planId === "free") {
        router.push(user ? "/dashboard" : "/signup");
        return;
      }
      if (planId === "payg") {
        setMessage({
          type: "info",
          text: "Stripe Pay As You Go credit packs (min. $10 / ₹999) are launching soon. Start today with Creator Mini or Starter!",
        });
        return;
      }

      if (!user) {
        setMessage({ type: "info", text: "Please log in first so we can activate access on your account." });
        router.push("/login");
        return;
      }

      setLoadingPlan(planId);
      setMessage({ type: "info", text: "Opening secure Razorpay checkout..." });

      try {
        const scriptReady = await loadRazorpayScript();
        const Razorpay = (window as PricingRazorpayWindow).Razorpay;
        if (!scriptReady || !Razorpay) {
          throw new Error("Could not load Razorpay checkout. Please refresh and try again.");
        }

        const authHeaders = await getSessionHeaders();
        const order = await readJson<{
          ok: boolean;
          key_id?: string;
          order_id?: string;
          amount: number;
          currency: string;
          planName?: string;
          error?: string;
        }>(
          await fetch("/api/create-order", {
            method: "POST",
            headers: { "Content-Type": "application/json", ...authHeaders },
            body: JSON.stringify({ planId, billingCycle }),
          }),
        );

        if (!order.ok || !order.key_id || !order.order_id || !order.amount || !order.currency) {
          throw new Error(order.error || "Could not prepare checkout order.");
        }

        const planCredits =
          planId === 'starter' ? 100 : planId === 'mini' ? 25 : planId === 'payg' ? 35 : 5;

        // GA4 Funnel Step: Begin Checkout
        trackBeginCheckout({
          packId: planId,
          packName: order.planName || planId,
          price: (order.amount || 0) / 100,
          currency: order.currency || "USD",
          credits: planCredits,
        });

        const razorpay = new Razorpay({
          key: order.key_id,
          amount: order.amount,
          currency: order.currency,
          name: "Itnavideo",
          description: `${order.planName || planId} plan (${billingCycle})`,
          order_id: order.order_id,
          theme: { color: "#A855F7" },
          notes: { source: "itnavideo-web-checkout", billingCycle },
          modal: {
            ondismiss: () => {
              trackEvent("checkout_cancelled", { planId, billingCycle });
              setLoadingPlan(null);
              setMessage({ type: "info", text: "Payment cancelled. You can try again anytime." });
            },
          },
          handler: async (payment) => {
            try {
              const verification = await readJson<{
                ok: boolean;
                paid?: boolean;
                accessActivated?: boolean;
                error?: string;
              }>(
                await fetch("/api/verify-payment", {
                  method: "POST",
                  headers: { "Content-Type": "application/json", ...authHeaders },
                  body: JSON.stringify(payment),
                }),
              );

              if (!verification.ok || !verification.paid || !verification.accessActivated) {
                throw new Error(verification.error || "Payment verification failed.");
              }

              // GA4 Primary Revenue Conversion: Purchase
              trackPurchase({
                transactionId: payment.razorpay_payment_id || payment.razorpay_order_id || `tx_${Date.now()}`,
                packId: planId,
                packName: order.planName || planId,
                price: (order.amount || 0) / 100,
                currency: order.currency || "USD",
                credits: planCredits,
              });

              setMessage({
                type: "success",
                text: "Payment verified! Your credits are now active.",
              });
              router.push(`/dashboard?payment=success&plan=${encodeURIComponent(planId)}`);
            } catch (error) {
              const errMsg = error instanceof Error ? error.message : "Payment verification failed.";
              trackEvent("payment_failed", { planId, billingCycle, stage: "verify", reason: errMsg });
              setMessage({
                type: "error",
                text: errMsg,
              });
            } finally {
              setLoadingPlan(null);
            }
          },
        });

        razorpay.on("payment.failed", (response) => {
          const reason = response.error?.description || response.error?.reason || "Payment failed. Please try again.";
          trackEvent("payment_failed", { planId, billingCycle, stage: "razorpay", reason });
          setLoadingPlan(null);
          setMessage({
            type: "error",
            text: reason,
          });
        });

        razorpay.open();
      } catch (error) {
        const errMsg = error instanceof Error ? error.message : "Could not start Razorpay checkout.";
        trackEvent("payment_failed", { planId, billingCycle, stage: "init", reason: errMsg });
        setLoadingPlan(null);
        setMessage({
          type: "error",
          text: errMsg,
        });
      }
    },
    [router, user, billingCycle],
  );

  return (
    <section id="pricing" className="relative border-b border-white/10 bg-[#050505] px-4 py-16 sm:px-6 sm:py-24 text-zinc-100 overflow-hidden">
      {/* Ambient Brand Flame Orange & Amber Background Glow */}
      <div className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 -z-10 h-[600px] w-[800px] rounded-full bg-orange-600/10 blur-[160px]" />

      <div className="mx-auto max-w-7xl relative z-10">
        
        {/* Header */}
        <div className="mb-10 text-center max-w-3xl mx-auto space-y-3">
          <h2 className="text-3xl font-black text-white sm:text-5xl font-sans tracking-tight">
            Plans built for <span className="bg-gradient-to-r from-[#FF5722] via-[#FF7043] to-[#FFA000] bg-clip-text text-transparent">video production.</span>
          </h2>
          <p className="text-sm sm:text-base text-slate-400 font-normal max-w-2xl mx-auto leading-relaxed">
            Pay for the amount and quality of video production you need. All paid plans include all 11 AI video studios with 1080p Full HD export and no watermark.
          </p>

          {/* Monthly / Annual Billing Toggle Switch + Currency Switcher */}
          <div className="pt-4 flex flex-wrap items-center justify-center gap-3">
            <div className="inline-flex items-center rounded-full border border-white/[0.08] bg-[#0F1117] p-1.5 shadow-xl">
              <button
                type="button"
                onClick={() => setBillingCycle('monthly')}
                className={`rounded-full px-5 py-2 text-xs font-black transition-all cursor-pointer ${
                  billingCycle === 'monthly'
                    ? 'bg-gradient-to-r from-[#FF5722] via-[#FF7043] to-[#FFA000] text-white shadow-md shadow-orange-500/25 scale-[1.02]'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                Monthly Billing
              </button>
              <button
                type="button"
                onClick={() => setBillingCycle('annual')}
                className={`inline-flex items-center gap-2 rounded-full px-5 py-2 text-xs font-black transition-all cursor-pointer ${
                  billingCycle === 'annual'
                    ? 'bg-gradient-to-r from-[#FF5722] via-[#FF7043] to-[#FFA000] text-white shadow-md shadow-orange-500/25 scale-[1.02]'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <span>Annual Billing</span>
                <span className={`rounded-full px-2 py-0.5 text-[10px] font-black tracking-tight ${
                  billingCycle === 'annual' ? 'bg-black/25 text-white' : 'bg-orange-500/20 text-orange-300 border border-orange-500/40'
                }`}>
                  Save 20%
                </span>
              </button>
            </div>

            {/* Currency Selector (USD $ vs INR ₹) */}
            <div className="inline-flex items-center rounded-full border border-white/[0.08] bg-[#0F1117] p-1 shadow-xl">
              <button
                type="button"
                onClick={() => setCurrency('USD')}
                className={`flex items-center gap-1 rounded-full px-3.5 py-1.5 text-xs font-black transition-all cursor-pointer ${
                  currency === 'USD'
                    ? 'bg-white/15 text-white shadow-xs'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <span>$ USD</span>
              </button>
              <button
                type="button"
                onClick={() => setCurrency('INR')}
                className={`flex items-center gap-1 rounded-full px-3.5 py-1.5 text-xs font-black transition-all cursor-pointer ${
                  currency === 'INR'
                    ? 'bg-white/15 text-white shadow-xs'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <span>₹ INR</span>
              </button>
            </div>
          </div>
        </div>

        {message && (
          <div
            className={`mx-auto mb-10 max-w-4xl rounded-2xl border px-5 py-4 text-sm font-bold shadow-md ${
              message.type === "success"
                ? "border-emerald-500/30 bg-emerald-950/40 text-emerald-300"
                : message.type === "error"
                  ? "border-red-500/30 bg-red-950/40 text-red-300"
                  : "border-orange-500/30 bg-orange-950/40 text-orange-300"
            }`}
          >
            {message.text}
          </div>
        )}

        {/* 4 Pricing Cards */}
        <div className="grid gap-6 grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 mb-14 items-stretch">
          {PLAN_CARDS.map((plan, i) => {
            const isUSD = currency === 'USD';
            const displayPrice = isUSD
              ? (billingCycle === 'annual' ? plan.priceUSDAnnual : plan.priceUSDMonthly)
              : (billingCycle === 'annual' ? plan.priceINRAnnual : plan.priceINRMonthly);
            const currencySymbol = isUSD ? '$' : '₹';
            const subtext = plan.id === 'free' 
              ? 'forever' 
              : billingCycle === 'annual' 
                ? '/mo (billed annually)' 
                : '/month';
            const ctaText = plan.id === 'free' 
              ? 'Get Started Free' 
              : (isUSD ? plan.ctaUSD : plan.ctaINR);

            return (
              <motion.div
                key={plan.id}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.05 }}
                className={`relative flex flex-col rounded-[28px] border p-6 transition-all duration-300 ${
                  plan.popular
                    ? 'border-[#FF5722] shadow-2xl shadow-orange-500/25 ring-2 ring-[#FF5722] lg:scale-105 z-10 bg-gradient-to-b from-[#181112] via-[#0F1117] to-[#0F1117]'
                    : 'border-white/[0.08] shadow-xl bg-[#0F1117] hover:border-orange-500/40 hover:bg-[#151821]'
                }`}
              >
                {plan.popular && (
                  <div className="absolute -top-3.5 left-1/2 flex -translate-x-1/2 items-center gap-1.5 whitespace-nowrap rounded-full bg-gradient-to-r from-[#FF5722] via-[#FF7043] to-[#FFA000] px-4 py-1 text-[11px] font-black uppercase tracking-wider text-white shadow-lg shadow-orange-500/30">
                    <Sparkles size={12} className="fill-white stroke-white" />
                    <span>🔥 MOST POPULAR</span>
                  </div>
                )}

                {/* Plan Title & Subtitle */}
                <div>
                  <div className="flex items-center justify-between">
                    <h3 className="text-xl font-black text-white font-sans">{plan.name}</h3>
                    {billingCycle === 'annual' && plan.id !== 'free' && (
                      <span className="rounded-full bg-orange-500/15 border border-orange-500/30 px-2 py-0.5 text-[10px] font-extrabold text-orange-300">
                        Save 20%
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-slate-400 font-normal mt-1 min-h-[32px]">{plan.description}</p>
                </div>

                {/* Price */}
                <div className="mt-4 pb-4 border-b border-white/[0.08] flex items-baseline gap-1.5">
                  <span className="text-4xl sm:text-5xl font-black text-white font-sans tracking-tight">
                    {currencySymbol}{displayPrice}
                  </span>
                  <span className="text-xs font-semibold text-slate-400">
                    {subtext}
                  </span>
                </div>

                {/* Video Capacity Highlight Badge */}
                <div className="my-4 p-2.5 rounded-xl bg-[#151821] border border-white/[0.08] text-center">
                  <span className="text-[11px] font-extrabold text-orange-300 block truncate">
                    ⚡ {plan.credits} ({plan.videoCapacity})
                  </span>
                </div>

                {/* Plan Features */}
                <ul className="space-y-2.5 text-xs text-slate-300 flex-1 my-2">
                  <li className="flex items-center gap-2">
                    <Check size={14} className="text-emerald-400 shrink-0" />
                    <span>{plan.videoTypes}</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <Check size={14} className="text-emerald-400 shrink-0" />
                    <span>{plan.shortLimit}</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <Check size={14} className="text-emerald-400 shrink-0" />
                    <span>{plan.longLimit}</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <Check size={14} className="text-emerald-400 shrink-0" />
                    <span>{plan.quality} ({plan.watermark})</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <Check size={14} className="text-emerald-400 shrink-0" />
                    <span>{plan.renderSpeed}</span>
                  </li>
                </ul>

                {/* CTA Button */}
                <button
                  type="button"
                  onClick={() => startCheckout(plan.id)}
                  disabled={loadingPlan === plan.id}
                  className={`mt-6 w-full rounded-2xl py-3 px-4 text-xs font-black transition-all duration-200 flex items-center justify-center gap-2 cursor-pointer ${
                    plan.popular
                      ? 'bg-gradient-to-r from-[#FF5722] via-[#FF7043] to-[#FFA000] text-white shadow-lg shadow-orange-500/25 hover:shadow-orange-500/40 hover:brightness-110 active:scale-95'
                      : 'bg-[#151821] border border-white/15 text-white hover:border-orange-500/50 hover:text-orange-300 active:scale-95'
                  }`}
                >
                  {loadingPlan === plan.id ? (
                    <Loader2 size={16} className="animate-spin" />
                  ) : (
                    <>
                      <span>{ctaText}</span>
                      <ArrowRight size={14} />
                    </>
                  )}
                </button>
              </motion.div>
            );
          })}
        </div>

        {/* HOW VIDEO CREDITS WORK (EXPLAINER BOX) - NORMALIZED DARK THEME */}
        <div className="mb-14 rounded-3xl border border-white/[0.08] bg-[#0F1117] p-6 sm:p-8 shadow-2xl max-w-4xl mx-auto">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-4 border-b border-white/[0.08] mb-6">
            <div className="flex items-center gap-2.5">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-r from-purple-600 to-pink-500 text-white shadow-md shadow-purple-500/20">
                <Coins size={18} />
              </span>
              <div>
                <h3 className="text-base font-extrabold text-white font-sans">How Video Credits Work</h3>
                <p className="text-xs text-slate-400 font-normal">Transparent — 1 Credit = 90s Short (9:16). 1 Credit = 1 Long-Form minute (16:9, max 5 min).</p>
              </div>
            </div>

            <span className="text-[11px] font-bold bg-[#151821] border border-white/[0.08] px-3 py-1 rounded-full text-purple-300">
              1 Credit = 90s Short (9:16)
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
            {/* Rule 1 */}
            <div className="rounded-2xl bg-[#151821] p-4 border border-white/[0.08] shadow-sm">
              <div className="flex items-center gap-2 font-bold text-white mb-1">
                <span className="h-2 w-2 rounded-full bg-purple-500"></span>
                <span>1 Credit</span>
              </div>
              <p className="text-slate-400 text-[11px] leading-relaxed">
                <strong className="text-white">9:16 Shorts &amp; Reels (Up to 90s)</strong><br />
                Auto Caption, Typography, Whiteboard, Compare, Long Video Promo, Audio Cleaner.
              </p>
            </div>

            {/* Rule 2 */}
            <div className="rounded-2xl bg-[#151821] p-4 border border-white/[0.08] shadow-sm">
              <div className="flex items-center gap-2 font-bold text-white mb-1">
                <span className="h-2 w-2 rounded-full bg-fuchsia-400"></span>
                <span>1 Credit / Min</span>
              </div>
              <p className="text-slate-400 text-[11px] leading-relaxed">
                <strong className="text-white">16:9 Widescreen (Up to 5 Min)</strong><br />
                Image to Video AI, Faceless Video, YouTube Subtitles, Book Summary.
              </p>
            </div>

            {/* Rule 3 */}
            <div className="rounded-2xl bg-[#151821] p-4 border border-white/[0.08] shadow-sm">
              <div className="flex items-center gap-2 font-bold text-white mb-1">
                <span className="h-2 w-2 rounded-full bg-pink-400"></span>
                <span>1 Credit / Clip</span>
              </div>
              <p className="text-slate-400 text-[11px] leading-relaxed">
                <strong className="text-white">Long Video Clips</strong><br />
                Each AI-generated viral short clip uses 1 credit.
              </p>
            </div>
          </div>

          {/* Quick Examples */}
          <div className="mt-6 pt-4 border-t border-white/[0.08] flex flex-wrap items-center justify-between gap-3 text-slate-400 text-[11px]">
            <span className="font-bold text-white">Example Capacity:</span>
            <span className="bg-[#151821] px-2.5 py-1 rounded-lg border border-white/[0.08]"><strong>Creator Mini (25 Credits)</strong> = 25 Shorts OR 25 Min 16:9</span>
            <span className="bg-[#151821] px-2.5 py-1 rounded-lg border border-white/[0.08]"><strong>Starter (100 Credits)</strong> = 100 Shorts OR 100 Min 16:9</span>
            <span className="bg-[#151821] px-2.5 py-1 rounded-lg border border-white/[0.08]"><strong>Pay As You Go (From $10 / ₹999)</strong> = 35+ Credit Packs</span>
          </div>
        </div>

        {/* COMPARISON TABLE SECTION - NORMALIZED DARK THEME */}
        <div className="mt-12 max-w-5xl mx-auto">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h3 className="text-2xl font-black text-white font-sans tracking-tight">
                Detailed Plan Comparison
              </h3>
              <p className="text-xs text-slate-400 font-normal">
                Compare studios, video counts, resolution, and rendering priority across all plans.
              </p>
            </div>

            <button
              onClick={() => setShowTable(!showTable)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-white/[0.08] bg-[#0F1117] px-3.5 py-2 text-xs font-bold text-slate-300 hover:text-white hover:border-purple-500/40 transition shadow-sm cursor-pointer"
            >
              <span>{showTable ? 'Hide Table' : 'Show Full Comparison'}</span>
              {showTable ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
            </button>
          </div>

          {showTable && (
            <div className="overflow-x-auto rounded-3xl border border-white/[0.08] bg-[#0F1117] shadow-2xl">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-white/[0.08] bg-[#151821]">
                    <th className="p-4 font-black text-white font-sans">Features &amp; Workflows</th>
                    <th className="p-4 font-black text-slate-300 text-center font-sans">Free Plan</th>
                    <th className="p-4 font-black text-slate-300 text-center font-sans">Creator Mini</th>
                    <th className="p-4 font-black text-purple-300 text-center font-sans bg-purple-500/10">Starter (Best Value)</th>
                    <th className="p-4 font-black text-white text-center font-sans">Pay As You Go</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.05]">
                  {COMPARISON_ROWS.map((sec, idx) => (
                    <tr key={idx} className="contents">
                      <tr className="bg-[#151821]/60 border-y border-white/[0.08]">
                        <td colSpan={5} className="px-4 py-2.5 font-black text-[11px] uppercase tracking-wider text-purple-300 font-sans">
                          {sec.category}
                        </td>
                      </tr>
                      {sec.items.map((row, rIdx) => (
                        <tr key={rIdx} className="hover:bg-white/[0.02] transition duration-150">
                          <td className="p-3.5 font-semibold text-slate-200 font-sans pl-6">
                            {row.name}
                          </td>

                          {/* Free */}
                          <td className="p-3.5 text-center text-slate-400">
                            {typeof row.free === 'boolean' ? (
                              row.free ? <Check size={16} className="text-emerald-400 mx-auto" strokeWidth={3} /> : <X size={16} className="text-zinc-600 mx-auto" />
                            ) : (
                              <span className="font-bold text-slate-300">{row.free}</span>
                            )}
                          </td>

                          {/* Creator Mini */}
                          <td className="p-3.5 text-center text-slate-300 font-medium">
                            {typeof row.mini === 'boolean' ? (
                              row.mini ? <Check size={16} className="text-purple-300 mx-auto" strokeWidth={3} /> : <X size={16} className="text-zinc-600 mx-auto" />
                            ) : (
                              <span className="font-bold text-white">{row.mini}</span>
                            )}
                          </td>

                          {/* Starter */}
                          <td className="p-3.5 text-center bg-purple-500/5 font-bold text-purple-300">
                            {typeof row.starter === 'boolean' ? (
                              row.starter ? <Check size={16} className="text-purple-300 mx-auto" strokeWidth={3} /> : <X size={16} className="text-zinc-600 mx-auto" />
                            ) : (
                              <span className="font-extrabold text-purple-300">{row.starter}</span>
                            )}
                          </td>

                          {/* Pay As You Go */}
                          <td className="p-3.5 text-center text-white font-extrabold">
                            {typeof row.payg === 'boolean' ? (
                              row.payg ? <Check size={16} className="text-emerald-400 mx-auto" strokeWidth={3} /> : <X size={16} className="text-zinc-600 mx-auto" />
                            ) : (
                              <span className="font-extrabold text-white">{row.payg}</span>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

      </div>
    </section>
  );
}
