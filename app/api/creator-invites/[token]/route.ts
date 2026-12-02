import { NextRequest, NextResponse } from "next/server";
import { createSupabaseServerClient, isSupabaseServerConfigured } from "@/lib/supabase/server";
import { getCreatorInvitePublicPreview } from "@/services/supabase/creatorInvites";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ token: string }> },
) {
  try {
    const { token } = await context.params;
    let viewerUserId: string | undefined;

    const authHeader = request.headers.get("authorization");
    const accessToken = authHeader?.replace(/^Bearer\s+/i, "").trim();
    if (accessToken && isSupabaseServerConfigured()) {
      try {
        const supabase = createSupabaseServerClient();
        const { data } = await supabase.auth.getUser(accessToken);
        if (data?.user?.id) viewerUserId = data.user.id;
      } catch {
        // Treat as anonymous viewer
      }
    }

    const preview = await getCreatorInvitePublicPreview(token, viewerUserId);
    return NextResponse.json({ ok: true, ...preview });
  } catch (error) {
    console.error("[creator-invites/preview] GET failed:", error);
    return NextResponse.json({ ok: false, valid: false, status: "invalid" }, { status: 500 });
  }
}
