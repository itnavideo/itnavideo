import { NextRequest, NextResponse } from "next/server";
import { createSupabaseServerClient, isSupabaseServerConfigured } from "@/lib/supabase/server";
import { claimCreatorInvite } from "@/services/supabase/creatorInvites";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function extractClientIp(request: NextRequest): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) return first;
  }
  return request.headers.get("x-real-ip")?.trim() || "unknown";
}

export async function POST(request: NextRequest) {
  try {
    if (!isSupabaseServerConfigured()) {
      return NextResponse.json({ ok: false, error: "Server configuration unavailable." }, { status: 500 });
    }

    const authHeader = request.headers.get("authorization");
    const accessToken = authHeader?.replace(/^Bearer\s+/i, "").trim();
    if (!accessToken) {
      return NextResponse.json(
        { ok: false, code: "AUTH_REQUIRED", error: "Please sign up or log in first." },
        { status: 401 },
      );
    }

    const supabase = createSupabaseServerClient();
    const { data, error: authError } = await supabase.auth.getUser(accessToken);
    if (authError || !data?.user?.id) {
      return NextResponse.json(
        { ok: false, code: "AUTH_REQUIRED", error: "Session expired. Please log in again." },
        { status: 401 },
      );
    }

    const body = await request.json().catch(() => ({}));
    const token = typeof body?.token === "string" ? body.token.trim() : "";
    const deviceFingerprint = typeof body?.deviceFingerprint === "string" ? body.deviceFingerprint.trim() : "";

    const result = await claimCreatorInvite({
      token,
      userId: data.user.id,
      email: data.user.email || null,
      ip: extractClientIp(request),
      deviceFingerprint: deviceFingerprint || request.headers.get("x-device-fp"),
    });

    if (!result.ok) {
      const status = result.code === "AUTH_REQUIRED" ? 401 : result.code === "INVALID_TOKEN" ? 404 : 403;
      return NextResponse.json(result, { status });
    }

    return NextResponse.json(result);
  } catch (error) {
    console.error("[creator-invites/claim] POST failed:", error);
    return NextResponse.json({ ok: false, error: "Could not activate creator invite." }, { status: 500 });
  }
}
