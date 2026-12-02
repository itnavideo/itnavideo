import { cookies } from "next/headers";
import { NextRequest, NextResponse } from "next/server";
import {
  createCreatorInvite,
  isCreatorInviteGrantActive,
  listCreatorInvites,
  revokeCreatorInvite,
  getCreatorInviteGrantForUser,
} from "@/services/supabase/creatorInvites";
import { getBillingUsageForUser } from "@/services/billing/renderAccess";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

async function isAuthorized(request: NextRequest) {
  const cookieStore = await cookies();
  if (cookieStore.get("admin_session")?.value === "authenticated") return true;

  const token = request.headers.get("authorization")?.replace(/^Bearer\s+/i, "").trim();
  const adminSecret = process.env.ADMIN_API_KEY;
  return Boolean(token && adminSecret && token === adminSecret);
}

export async function GET(request: NextRequest) {
  if (!(await isAuthorized(request))) {
    return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });
  }

  try {
    const invites = await listCreatorInvites();
    const enriched = await Promise.all(
      invites.map(async (invite) => {
        if (invite.status !== "claimed" || !invite.claimedByUserId || !invite.claimedAt || !invite.expiresAt) {
          return {
            ...invite,
            used: 0,
            remaining: invite.status === "revoked" ? 0 : invite.maxVideos,
            isExpired: false,
          };
        }

        const grant = await getCreatorInviteGrantForUser(invite.claimedByUserId);
        const usage = await getBillingUsageForUser(
          invite.claimedByUserId,
          invite.claimedAt,
          invite.expiresAt,
          invite.maxVideos,
        );
        const active = isCreatorInviteGrantActive(grant);

        return {
          ...invite,
          used: usage.used,
          remaining: usage.remaining,
          isExpired: !active,
        };
      }),
    );

    return NextResponse.json({ ok: true, invites: enriched });
  } catch (error) {
    console.error("[admin/creator-invites] GET failed:", error);
    return NextResponse.json({ ok: false, error: "Failed to load creator invites." }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  if (!(await isAuthorized(request))) {
    return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await request.json().catch(() => ({}));
    const creatorHandle = typeof body?.creatorHandle === "string" ? body.creatorHandle.trim() : "";
    if (!creatorHandle) {
      return NextResponse.json({ ok: false, error: "Creator Instagram handle is required." }, { status: 400 });
    }

    const invite = await createCreatorInvite({
      creatorHandle,
      notes: typeof body?.notes === "string" ? body.notes : undefined,
      maxVideos: typeof body?.maxVideos === "number" ? body.maxVideos : undefined,
      validDays: typeof body?.validDays === "number" ? body.validDays : undefined,
      createdBy: request.headers.get("x-admin-user") || "admin",
    });

    const origin = request.nextUrl.origin;
    return NextResponse.json({
      ok: true,
      invite,
      inviteUrl: `${origin}/invite/${invite.token}`,
    });
  } catch (error) {
    console.error("[admin/creator-invites] POST failed:", error);
    return NextResponse.json({ ok: false, error: "Failed to create creator invite." }, { status: 500 });
  }
}

export async function PATCH(request: NextRequest) {
  if (!(await isAuthorized(request))) {
    return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await request.json().catch(() => ({}));
    const token = typeof body?.token === "string" ? body.token.trim() : "";
    if (!token) {
      return NextResponse.json({ ok: false, error: "Invite token is required." }, { status: 400 });
    }

    const updated = await revokeCreatorInvite(token, request.headers.get("x-admin-user") || "admin");
    if (!updated) {
      return NextResponse.json({ ok: false, error: "Invite not found." }, { status: 404 });
    }

    return NextResponse.json({ ok: true, invite: updated });
  } catch (error) {
    console.error("[admin/creator-invites] PATCH failed:", error);
    return NextResponse.json({ ok: false, error: "Failed to revoke invite." }, { status: 500 });
  }
}
