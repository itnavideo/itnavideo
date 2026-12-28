import { CREDIT_UNITS_PER_CREDIT, type BillableRenderMode, normalizeCreditUnits } from "@/lib/billing/creditPricing";
import { PLATFORM_MODE_CONFIG } from "@/lib/config/platformMode";
import { getBillingEntitlementFromServer, getEntitlementCreditWindow, isEntitlementActive } from "@/services/supabase/billingStore";
import { createSupabaseServerClient, isSupabaseServerConfigured } from "@/lib/supabase/server";
import { countRenderHistoryInWindowFromServer, getAppSettingFromServer, setAppSettingFromServer } from "@/services/supabase/siteStore";
import { ensureFreeSignupCreditForUser, getFreeSignupCreditWindow, isFreeSignupCreditActive } from "@/services/supabase/freeTrialCredits";
import { getCreatorInviteGrantForUser, isCreatorInviteGrantActive } from "@/services/supabase/creatorInvites";

const USAGE_PREFIX = "render_usage";
const USAGE_LEDGER_LIMIT = 600;
const RESERVATION_TTL_MS = 24 * 60 * 60 * 1000;
const FOUNDER_TEST_LIMIT = 999;
const FOUNDER_MIN_REMAINING_CREDITS = 500;
const FOUNDER_TEST_START_AT = "2000-01-01T00:00:00.000Z";
const FOUNDER_TEST_EXPIRES_AT = "2099-12-31T23:59:59.000Z";

type UsageStatus = "reserved" | "settled" | "released";
type UsageEntry = { renderId: string; createdAt: string; mode?: string; title?: string; creditUnits?: number; status?: UsageStatus };
type UsageLedger = { userId: string; renders: UsageEntry[] };

export type RenderAccess = {
  allowed: boolean;
  planId: string;
  planName: string;
  activePaidPlan: boolean;
  used: number;
  limit: number;
  remaining: number;
  expiresAt?: string;
  watermark?: boolean;
  reason?: string;
};

export const FOUNDER_USER_IDS = [
  "349a5053-941d-4238-9924-4575d5755a24",
  "a50a8342-f362-4f49-adfe-fc7a9a4e14db",
  "itnavideo@gmail.com",
  "rohi@itnavideo.com",
];

type RenderAccessRequest = {
  mode?: BillableRenderMode;
  creditUnits?: number;
  userEmail?: string;
};

export async function getRenderAccessForUser(userId: string, request: RenderAccessRequest = {}): Promise<RenderAccess> {
  const cleanUserId = sanitizeString(userId);
  const userEmail = sanitizeString(request.userEmail).toLowerCase();
  const requiredCreditUnits = normalizeCreditUnits(request.creditUnits, CREDIT_UNITS_PER_CREDIT);
  if (!cleanUserId || cleanUserId === "anonymous") return deniedAccess("none", "Account required", "Please log in before creating a video.");

  const founderAccess = await getFounderTestAccessForUser(cleanUserId, requiredCreditUnits, userEmail);
  if (founderAccess) return founderAccess;

  // Local development / testing fallback: if Supabase server credentials are not configured, allow local testing
  if (process.env.NODE_ENV !== "production" && !isSupabaseServerConfigured()) {
    return accessForWindow(cleanUserId, "dev-test", "Local Dev Test", true, FOUNDER_TEST_START_AT, FOUNDER_TEST_EXPIRES_AT, FOUNDER_TEST_LIMIT, requiredCreditUnits);
  }

  // ── TEMPORARY FREE ACCESS STRATEGY ──
  // When active, allow all authenticated registered users to generate and preview any video type.
  // The daily allowance of 2 videos is enforced on actual download via /api/downloads/claim.
  if (PLATFORM_MODE_CONFIG.TEMPORARY_FREE_ACCESS) {
    return {
      allowed: true,
      planId: "free-access",
      planName: "Free Access Creator",
      activePaidPlan: false,
      used: 0,
      limit: PLATFORM_MODE_CONFIG.DAILY_FREE_DOWNLOAD_LIMIT,
      remaining: PLATFORM_MODE_CONFIG.DAILY_FREE_DOWNLOAD_LIMIT,
      watermark: false,
    };
  }

  let entitlement = null;
  try {
    entitlement = await getBillingEntitlementFromServer(cleanUserId);
  } catch (error) {
    console.warn("[renderAccess] Entitlement read bypassed:", error);
  }

  // ── FREE TRIAL ALLOWANCE: 2 total videos one-time for new users across ANY studio (9:16 or 16:9) ──
  if (isEntitlementActive(entitlement) && entitlement) {
    const creditWindow = getEntitlementCreditWindow(entitlement);
    return accessForWindow(cleanUserId, entitlement.planId, entitlement.planName, true, creditWindow.startAt, creditWindow.endAt, entitlement.monthlyVideoLimit, requiredCreditUnits);
  }

  // ── VIP CREATOR INVITE TRIAL: 10 successful videos, 7-day validity, watermark-free ──
  try {
    const creatorGrant = await getCreatorInviteGrantForUser(cleanUserId);
    if (creatorGrant) {
      if (isCreatorInviteGrantActive(creatorGrant)) {
        const trialAccess = await accessForWindow(
          cleanUserId,
          "creator-invite",
          `Creator Trial (${creatorGrant.creatorHandle})`,
          true,
          creatorGrant.claimedAt,
          creatorGrant.expiresAt,
          creatorGrant.maxVideos,
          requiredCreditUnits,
        );
        return { ...trialAccess, watermark: false };
      }
      return deniedAccess(
        "creator-trial-expired",
        "Creator Trial Expired",
        "Your 7-day Creator Trial has expired. Upgrade to a paid plan to continue creating!"
      );
    }
  } catch (error) {
    console.warn("[renderAccess] Creator invite check bypassed:", error);
  }

  let freeGrant = null;
  try {
    freeGrant = await ensureFreeSignupCreditForUser(cleanUserId);
  } catch (error) {
    console.warn("[renderAccess] Free signup credit bypassed:", error);
  }

  if (freeGrant && !isFreeSignupCreditActive(freeGrant)) {
    return deniedAccess(
      "free-trial-expired",
      "Free Trial Expired",
      "Your 7-day Free Trial has expired. Upgrade to Starter ($29.99 / ₹2,499) or Creator Pro ($69.99 / ₹5,999) to continue creating!"
    );
  }

  const FREE_TOTAL_VIDEO_LIMIT = 2;
  const ledger = await readUsageLedger(cleanUserId);
  const totalFreeVideosUsed = ledger.renders.filter((r) => r.status !== "released").length;

  if (totalFreeVideosUsed < FREE_TOTAL_VIDEO_LIMIT) {
    return {
      allowed: true,
      planId: "free-signup-credit",
      planName: "Free Trial (2 Videos · 7 Days)",
      activePaidPlan: false,
      used: totalFreeVideosUsed,
      limit: FREE_TOTAL_VIDEO_LIMIT,
      remaining: Math.max(0, FREE_TOTAL_VIDEO_LIMIT - totalFreeVideosUsed),
      expiresAt: freeGrant?.expiresAt,
      watermark: true,
    };
  }

  return deniedAccess(
    "credits-required",
    "Free limit reached",
    "You have used all 2 free trial videos. Upgrade to Starter ($29.99 / ₹2,499) or Creator Pro ($69.99 / ₹5,999) to continue creating!"
  );
}

export async function getFounderTestAccessForUser(
  userId: string,
  requiredCreditUnits = CREDIT_UNITS_PER_CREDIT,
  email?: string
): Promise<RenderAccess | null> {
  const cleanUserId = sanitizeString(userId);
  if (!cleanUserId || cleanUserId === "anonymous") return null;

  if (
    cleanUserId === "dev-user-001" ||
    cleanUserId === "dev@localhost" ||
    cleanUserId.startsWith("dev-")
  ) {
    return accessForWindow(
      cleanUserId,
      "dev-tester",
      "Dev Studio Credits",
      true,
      FOUNDER_TEST_START_AT,
      FOUNDER_TEST_EXPIRES_AT,
      FOUNDER_TEST_LIMIT,
      requiredCreditUnits
    );
  }

  const cleanEmail = sanitizeString(email).toLowerCase();
  const isDirectFounderId = FOUNDER_USER_IDS.includes(cleanUserId) || cleanUserId === "349a5053-941d-4238-9924-4575d5755a24" || cleanUserId.toLowerCase() === "itnavideo@gmail.com";
  const isDirectFounderEmail = isFounderTestEmail(cleanEmail) || cleanEmail === "itnavideo@gmail.com" || cleanEmail.includes("itnavideo") || (cleanUserId.includes("@") && isFounderTestEmail(cleanUserId));

  let founderEmail = cleanEmail || (cleanUserId.includes("@") ? cleanUserId.toLowerCase() : "");
  if (!founderEmail && !isDirectFounderId) {
    founderEmail = await getUserEmailFromServer(cleanUserId);
  }

  if (!isDirectFounderId && !isDirectFounderEmail && !isFounderTestEmail(founderEmail)) {
    return null;
  }

  const founderAccess = await accessForWindow(
    cleanUserId,
    "founder-test",
    "Founder Test Studio",
    true,
    FOUNDER_TEST_START_AT,
    FOUNDER_TEST_EXPIRES_AT,
    FOUNDER_TEST_LIMIT,
    requiredCreditUnits
  );
  if (founderAccess.remaining < FOUNDER_MIN_REMAINING_CREDITS) {
    return {
      ...founderAccess,
      allowed: true,
      remaining: FOUNDER_MIN_REMAINING_CREDITS,
      limit: Math.max(founderAccess.limit, founderAccess.used + FOUNDER_MIN_REMAINING_CREDITS),
      reason: undefined,
    };
  }
  return founderAccess;
}

export async function getBillingUsageForUser(userId: string, startAt: string, endAt: string, limit: number) {
  const usedUnits = await getWindowUsageUnits(userId, startAt, endAt);
  const limitUnits = Math.max(0, Math.round(Number(limit) || 0)) * CREDIT_UNITS_PER_CREDIT;
  return usageSummary(usedUnits, limitUnits);
}

export async function reserveRenderUsageFromServer(input: { userId: string; renderId: string; creditUnits: number; createdAt?: string | number | Date; mode?: string; title?: string }) {
  const userId = requireUserId(input.userId);
  const renderId = requireRenderId(input.renderId);
  const ledger = await readUsageLedger(userId);
  if (ledger.renders.some((entry) => entry.renderId === renderId)) return ledger;
  const createdAt = parseDate(input.createdAt) || new Date();
  const nextLedger: UsageLedger = {
    userId,
    renders: [{ renderId, createdAt: createdAt.toISOString(), mode: sanitizeString(input.mode) || undefined, title: sanitizeString(input.title).slice(0, 120) || undefined, creditUnits: normalizeCreditUnits(input.creditUnits), status: "reserved" as UsageStatus }, ...ledger.renders].slice(0, USAGE_LEDGER_LIMIT),
  };
  await setAppSettingFromServer(usageKey(userId), nextLedger, "render-usage");
  return nextLedger;
}

export async function recordRenderUsageFromServer(input: { userId: string; renderId: string; createdAt?: string | number | Date; mode?: string; title?: string; creditUnits?: number }) {
  const userId = requireUserId(input.userId);
  const renderId = requireRenderId(input.renderId);
  const ledger = await readUsageLedger(userId);
  const createdAt = parseDate(input.createdAt) || new Date();
  const existing = ledger.renders.find((entry) => entry.renderId === renderId);
  if (existing?.status === "settled") return ledger;
  const settled: UsageEntry = {
    renderId,
    createdAt: existing?.createdAt || createdAt.toISOString(),
    mode: existing?.mode || sanitizeString(input.mode) || undefined,
    title: existing?.title || sanitizeString(input.title).slice(0, 120) || undefined,
    creditUnits: normalizeCreditUnits(existing?.creditUnits ?? input.creditUnits),
    status: "settled",
  };
  const nextLedger: UsageLedger = {
    userId,
    renders: existing ? ledger.renders.map((entry) => entry.renderId === renderId ? settled : entry) : [settled, ...ledger.renders].slice(0, USAGE_LEDGER_LIMIT),
  };
  await setAppSettingFromServer(usageKey(userId), nextLedger, "render-usage");
  return nextLedger;
}

export async function releaseReservedRenderUsageFromServer(input: { userId: string; renderId: string }) {
  const userId = requireUserId(input.userId);
  const renderId = requireRenderId(input.renderId);
  const ledger = await readUsageLedger(userId);
  const existing = ledger.renders.find((entry) => entry.renderId === renderId);
  if (!existing || existing.status !== "reserved") return ledger;
  const nextLedger: UsageLedger = { userId, renders: ledger.renders.map((entry) => entry.renderId === renderId ? {...entry, status: "released" as const} : entry) };
  await setAppSettingFromServer(usageKey(userId), nextLedger, "render-usage");
  return nextLedger;
}

async function accessForWindow(userId: string, planId: string, planName: string, activePaidPlan: boolean, startAt: string, endAt: string, limitCredits: number, requiredCreditUnits: number): Promise<RenderAccess> {
  const limitUnits = Math.max(0, Math.round(Number(limitCredits) || 0)) * CREDIT_UNITS_PER_CREDIT;
  const usedUnits = await getWindowUsageUnits(userId, startAt, endAt);
  const summary = usageSummary(usedUnits, limitUnits);
  const required = normalizeCreditUnits(requiredCreditUnits);
  return { allowed: summary.remaining * CREDIT_UNITS_PER_CREDIT >= required, planId, planName, activePaidPlan, ...summary, expiresAt: endAt, reason: summary.remaining * CREDIT_UNITS_PER_CREDIT >= required ? undefined : `Your ${planName} plan does not have enough credits for this video.` };
}

function deniedAccess(planId: string, planName: string, reason: string): RenderAccess {
  return { allowed: false, planId, planName, activePaidPlan: false, used: 0, limit: 0, remaining: 0, reason };
}

function usageSummary(usedUnits: number, limitUnits: number) {
  return { used: usedUnits / CREDIT_UNITS_PER_CREDIT, limit: limitUnits / CREDIT_UNITS_PER_CREDIT, remaining: Math.max(0, limitUnits - usedUnits) / CREDIT_UNITS_PER_CREDIT };
}

async function getWindowUsageUnits(userId: string, startAt: string, endAt: string) {
  const ledgerUnits = countLedgerUnitsInWindow(await readUsageLedger(userId), startAt, endAt);
  let historyUnits = 0;
  try {
    historyUnits = (await countRenderHistoryInWindowFromServer(userId, startAt, endAt)) * CREDIT_UNITS_PER_CREDIT;
  } catch (err) {
    console.warn("[renderAccess] countRenderHistoryInWindowFromServer failed:", err);
  }
  return Math.max(ledgerUnits, historyUnits);
}

export async function readUsageLedger(userId: string): Promise<UsageLedger> {
  const value = await getAppSettingFromServer<unknown>(usageKey(userId), null);
  if (!value || typeof value !== "object") return { userId, renders: [] };
  const item = value as Record<string, unknown>;
  const renders = Array.isArray(item.renders) ? item.renders.map(normalizeUsageEntry).filter((entry): entry is UsageEntry => Boolean(entry)) : [];
  return { userId, renders };
}

function normalizeUsageEntry(value: unknown): UsageEntry | null {
  if (!value || typeof value !== "object") return null;
  const item = value as Record<string, unknown>;
  const renderId = sanitizeString(item.renderId);
  const createdAt = sanitizeString(item.createdAt);
  if (!renderId || !createdAt) return null;
  const status = item.status === "reserved" || item.status === "released" || item.status === "settled" ? item.status : "settled";
  return { renderId, createdAt, mode: sanitizeString(item.mode) || undefined, title: sanitizeString(item.title) || undefined, creditUnits: normalizeCreditUnits(item.creditUnits), status };
}

function countLedgerUnitsInWindow(ledger: UsageLedger, startAt: string, endAt: string) {
  const start = parseDate(startAt);
  const end = parseDate(endAt);
  if (!start || !end) return 0;
  const now = Date.now();
  return ledger.renders.reduce((total, entry) => {
    const createdAt = parseDate(entry.createdAt);
    const isLiveReservation = entry.status === "reserved" && createdAt && now - createdAt.getTime() <= RESERVATION_TTL_MS;
    const chargeable = entry.status === "settled" || isLiveReservation;
    return chargeable && createdAt && createdAt >= start && createdAt <= end ? total + normalizeCreditUnits(entry.creditUnits) : total;
  }, 0);
}

async function getUserEmailFromServer(userId: string) {
  try {
    const supabase = createSupabaseServerClient();
    const { data, error } = await supabase.auth.admin.getUserById(userId);
    return error ? "" : sanitizeString(data.user?.email).toLowerCase();
  } catch { return ""; }
}

function isFounderTestEmail(email: string) {
  const normalizedEmail = sanitizeString(email).toLowerCase();
  if (
    normalizedEmail === "itnavideo@gmail.com" ||
    normalizedEmail === "rohi@itnavideo.com" ||
    normalizedEmail.includes("itnavideo")
  ) return true;
  return Boolean(normalizedEmail && getFounderTestEmails().includes(normalizedEmail));
}

function getFounderTestEmails() {
  const envEmails = (process.env.FOUNDER_TEST_EMAILS || process.env.INTERNAL_TEST_EMAILS || "").split(/[\s,;]+/).map((item) => item.trim().toLowerCase()).filter(Boolean);
  return Array.from(new Set([...envEmails, "itnavideo@gmail.com", "rohi@itnavideo.com"]));
}

function requireUserId(value: string) {
  const userId = sanitizeString(value);
  if (!userId || userId === "anonymous") throw new Error("User id is required.");
  return userId;
}

function requireRenderId(value: string) {
  const renderId = sanitizeString(value);
  if (!renderId || renderId === "current-render") throw new Error("Render id is required.");
  return renderId;
}

function usageKey(userId: string) { return `${USAGE_PREFIX}:${userId}`; }
function parseDate(value: unknown) {
  if (value instanceof Date && !Number.isNaN(value.getTime())) return value;
  if (typeof value === "number" && Number.isFinite(value)) { const date = new Date(value); return Number.isNaN(date.getTime()) ? null : date; }
  if (typeof value === "string" && value.trim()) { const date = new Date(value); return Number.isNaN(date.getTime()) ? null : date; }
  return null;
}
function sanitizeString(value: unknown) { return typeof value === "string" ? value.trim() : ""; }
