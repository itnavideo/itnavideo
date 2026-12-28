import { createSupabaseServerClient, isSupabaseServerConfigured } from "@/lib/supabase/server";
import { getAppSettingFromServer, setAppSettingFromServer } from "@/services/supabase/siteStore";

const FREE_SIGNUP_CREDIT_PREFIX = "free_signup_credit";
const FREE_SIGNUP_CREDIT_AMOUNT = 2;        // New users get 2 free videos one-time (any studio, 9:16 or 16:9)
const FREE_SIGNUP_TRIAL_DAYS = 7;           // One-time trial expires 7 days after signup
const LEGACY_NEVER_EXPIRES_AT = "2099-12-31T23:59:59.000Z";

function computeSevenDayExpiryIso(fromDate = new Date()): string {
  return new Date(fromDate.getTime() + FREE_SIGNUP_TRIAL_DAYS * 24 * 60 * 60 * 1000).toISOString();
}

export type FreeSignupCreditGrant = {
  userId: string;
  email: string | null;
  freeTrialGranted: true;
  amount: number;
  reason: string;
  grantedAt: string;
  expiresAt: string;
  transaction: {
    type: "free_signup_credit";
    amount: number;
    reason: string;
    createdAt: string;
  };
};

export async function ensureFreeSignupCreditForUser(userId: string) {
  const cleanUserId = sanitizeString(userId);
  if (!cleanUserId || cleanUserId === "anonymous") return null;

  try {
    if (!isSupabaseServerConfigured()) return null;

    const existing = await getFreeSignupCreditForUser(cleanUserId);
    if (existing) return existing;

    let userEmail: string | null = null;
    try {
      const authUser = await getAuthUser(cleanUserId);
      if (authUser?.email) userEmail = authUser.email;
    } catch {
      // Continue even if authUser lookup has issues
    }

    const nowDate = new Date();
    const now = nowDate.toISOString();
    const expiresAt = computeSevenDayExpiryIso(nowDate);
    const grant: FreeSignupCreditGrant = {
      userId: cleanUserId,
      email: userEmail,
      freeTrialGranted: true,
      amount: FREE_SIGNUP_CREDIT_AMOUNT,
      reason: "Free signup credit",
      grantedAt: now,
      expiresAt,
      transaction: {
        type: "free_signup_credit",
        amount: FREE_SIGNUP_CREDIT_AMOUNT,
        reason: "New user one-time trial — 2 free videos (valid for 7 days)",
        createdAt: now,
      },
    };

    try {
      await setAppSettingFromServer(freeSignupCreditKey(cleanUserId), grant, "free-signup-credit");
    } catch (saveErr) {
      console.warn(`[freeTrialCredits] Could not persist grant to app_settings:`, saveErr);
    }
    return grant;
  } catch (error) {
    console.warn(`[freeTrialCredits] Failed to ensure free credit: ${error instanceof Error ? error.message : String(error)}`);
    const nowDate = new Date();
    const now = nowDate.toISOString();
    const fallbackGrant: FreeSignupCreditGrant = {
      userId: cleanUserId,
      email: null,
      freeTrialGranted: true,
      amount: FREE_SIGNUP_CREDIT_AMOUNT,
      reason: "Free signup credit fallback",
      grantedAt: now,
      expiresAt: computeSevenDayExpiryIso(nowDate),
      transaction: {
        type: "free_signup_credit",
        amount: FREE_SIGNUP_CREDIT_AMOUNT,
        reason: "New user one-time trial — 2 free videos (valid for 7 days)",
        createdAt: now,
      },
    };
    return fallbackGrant;
  }
}

export async function getFreeSignupCreditForUser(userId: string) {
  const cleanUserId = sanitizeString(userId);
  if (!cleanUserId) return null;
  try {
    if (!isSupabaseServerConfigured()) return null;
    return normalizeFreeSignupCredit(
      await getAppSettingFromServer<unknown>(freeSignupCreditKey(cleanUserId), null),
      cleanUserId,
    );
  } catch {
    return null;
  }
}

export function isFreeSignupCreditActive(grant: FreeSignupCreditGrant | null) {
  return Boolean(grant?.freeTrialGranted && Date.parse(grant.expiresAt) > Date.now());
}

export function getFreeSignupCreditWindow(grant: FreeSignupCreditGrant) {
  return {
    startAt: grant.grantedAt,
    endAt: grant.expiresAt,
    limit: grant.amount,
  };
}

function freeSignupCreditKey(userId: string) {
  return `${FREE_SIGNUP_CREDIT_PREFIX}:${userId}`;
}

async function getAuthUser(userId: string) {
  try {
    const supabase = createSupabaseServerClient();
    const { data, error } = await supabase.auth.admin.getUserById(userId);
    if (error || !data.user) return null;
    return {
      email: sanitizeString(data.user.email),
      createdAt: sanitizeString(data.user.created_at),
    };
  } catch {
    return null;
  }
}

function isEligibleNewUser(_createdAt?: string) {
  return true;
}

function normalizeFreeSignupCredit(value: unknown, expectedUserId: string): FreeSignupCreditGrant | null {
  if (!value || typeof value !== "object") return null;
  const item = value as Record<string, unknown>;
  const transaction = item.transaction && typeof item.transaction === "object"
    ? item.transaction as Record<string, unknown>
    : {};
  if (item.freeTrialGranted !== true) return null;

  const grantedAt = sanitizeString(item.grantedAt);
  const rawExpiresAt = sanitizeString(item.expiresAt);
  const grantedMs = Date.parse(grantedAt);
  const resolvedExpiresAt =
    rawExpiresAt && rawExpiresAt !== LEGACY_NEVER_EXPIRES_AT
      ? rawExpiresAt
      : computeSevenDayExpiryIso(Number.isFinite(grantedMs) ? new Date(grantedMs) : new Date());

  const grant: FreeSignupCreditGrant = {
    userId: sanitizeString(item.userId),
    email: sanitizeString(item.email) || null,
    freeTrialGranted: true,
    amount: Math.max(0, Math.round(Number(item.amount) || FREE_SIGNUP_CREDIT_AMOUNT)),
    reason: sanitizeString(item.reason) || "Free signup credit",
    grantedAt,
    expiresAt: resolvedExpiresAt,
    transaction: {
      type: "free_signup_credit",
      amount: FREE_SIGNUP_CREDIT_AMOUNT,
      reason: "New user one-time trial — 2 free videos (valid for 7 days)",
      createdAt: sanitizeString(transaction.createdAt) || grantedAt,
    },
  };

  if (grant.userId !== expectedUserId || !grant.freeTrialGranted || !grant.grantedAt) return null;
  return grant;
}

function sanitizeString(value: unknown) {
  return typeof value === "string" ? value.trim() : "";
}
