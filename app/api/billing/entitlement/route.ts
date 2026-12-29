import { NextRequest, NextResponse } from "next/server";
import { getAuthenticatedUser } from "@/lib/auth/serverAuth";
import { getBillingEntitlementFromServer, getEntitlementCreditWindow, isEntitlementActive } from "@/services/supabase/billingStore";
import { getBillingUsageForUser, getFounderTestAccessForUser } from "@/services/billing/renderAccess";
import {
  ensureFreeSignupCreditForUser,
  getFreeSignupCreditWindow,
  isFreeSignupCreditActive,
} from "@/services/supabase/freeTrialCredits";
import { getCreatorInviteGrantForUser, isCreatorInviteGrantActive } from "@/services/supabase/creatorInvites";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  try {
    const authenticatedUser = await getAuthenticatedUser(request);
    if (!authenticatedUser) {
      return NextResponse.json({ ok: false, active: false, error: "Authentication required" }, { status: 401 });
    }
    const userId = authenticatedUser.id;
    const email = (authenticatedUser.email || "").toLowerCase();
    const effectiveUserId = userId;

    const [founderAccess, entitlement, creatorGrant] = await Promise.all([
      getFounderTestAccessForUser(effectiveUserId, 1, email),
      getBillingEntitlementFromServer(userId),
      getCreatorInviteGrantForUser(userId),
    ]);

    const cacheHeaders = { "Cache-Control": "private, max-age=15, stale-while-revalidate=30" };

    if (founderAccess) {
      return NextResponse.json(
        {
          ok: true,
          active: true,
          entitlement: {
            active: true,
            status: "active",
            userId: effectiveUserId,
            email: email || "itnavideo@gmail.com",
            planId: founderAccess.planId,
            planName: founderAccess.planName,
            monthlyVideoLimit: founderAccess.limit,
            amount: 0,
            currency: "INR",
            paymentId: "internal-founder",
            orderId: "internal-founder",
            activatedAt: "2000-01-01T00:00:00.000Z",
            expiresAt: founderAccess.expiresAt,
          },
          usage: {
            used: founderAccess.used,
            limit: founderAccess.limit,
            remaining: founderAccess.remaining,
          },
        },
        { headers: cacheHeaders }
      );
    }

    const active = isEntitlementActive(entitlement);
    if (active && entitlement) {
      const creditWindow = getEntitlementCreditWindow(entitlement);
      const usage = await getBillingUsageForUser(userId, creditWindow.startAt, creditWindow.endAt, entitlement.monthlyVideoLimit);
      return NextResponse.json(
        {
          ok: true,
          active,
          entitlement: { ...entitlement, active: true, creditRenewalAt: creditWindow.endAt },
          usage,
          creditWindow,
        },
        { headers: cacheHeaders }
      );
    }

    if (creatorGrant && isCreatorInviteGrantActive(creatorGrant)) {
      const usage = await getBillingUsageForUser(userId, creatorGrant.claimedAt, creatorGrant.expiresAt, creatorGrant.maxVideos);
      return NextResponse.json(
        {
          ok: true,
          active: true,
          entitlement: {
            userId,
            email: creatorGrant.email,
            planId: "creator-invite",
            planName: `Creator Trial (${creatorGrant.creatorHandle})`,
            creatorHandle: creatorGrant.creatorHandle,
            monthlyVideoLimit: creatorGrant.maxVideos,
            amount: 0,
            currency: "INR",
            paymentId: `creator-invite:${creatorGrant.token}`,
            orderId: creatorGrant.token,
            status: "active",
            activatedAt: creatorGrant.claimedAt,
            expiresAt: creatorGrant.expiresAt,
          },
          usage,
          creditWindow: { startAt: creatorGrant.claimedAt, endAt: creatorGrant.expiresAt },
        },
        { headers: cacheHeaders }
      );
    }

    const freeSignupCredit = await ensureFreeSignupCreditForUser(userId);
    if (isFreeSignupCreditActive(freeSignupCredit) && freeSignupCredit) {
      const window = getFreeSignupCreditWindow(freeSignupCredit);
      const usage = await getBillingUsageForUser(userId, window.startAt, window.endAt, window.limit);
      return NextResponse.json({
        ok: true,
        active: true,
        entitlement: {
          userId,
          email: freeSignupCredit.email,
          planId: "free-signup-credit",
          planName: "Free Signup Credit",
          monthlyVideoLimit: window.limit,
          amount: 0,
          currency: "INR",
          paymentId: "free-signup-credit",
          orderId: "free-signup-credit",
          status: "active",
          activatedAt: window.startAt,
          expiresAt: window.endAt,
          freeTrialGranted: true,
          transaction: freeSignupCredit.transaction,
        },
        usage,
      });
    }

    return NextResponse.json({
      ok: true,
      active: false,
      entitlement,
      usage: { used: 0, limit: entitlement?.monthlyVideoLimit || 0, remaining: 0 },
    });
  } catch (error) {
    console.error("Billing entitlement read failed:", error);
    return NextResponse.json(
      { ok: false, active: false, error: "Could not load billing status." },
      { status: 500 },
    );
  }
}

function sanitizeString(value: unknown) {
  return typeof value === "string" ? value.trim() : "";
}
