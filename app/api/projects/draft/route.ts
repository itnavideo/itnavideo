import { NextRequest, NextResponse } from "next/server";
import { createSupabaseServerClient, isSupabaseServerConfigured } from "@/lib/supabase/server";
import { getAppSettingFromServer, setAppSettingFromServer } from "@/services/supabase/siteStore";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export type ProjectDraftRecord = {
  studioKey: string;
  step: number;
  title?: string;
  state: Record<string, unknown>;
  updatedAt: string;
};

function sanitizeStudioKey(value: string | null): string {
  return String(value || "")
    .trim()
    .replace(/[^a-zA-Z0-9_-]/g, "")
    .slice(0, 64);
}

function draftKey(userId: string, studioKey: string) {
  return `project_draft:${userId}:${studioKey}`;
}

async function getAuthenticatedUserId(request: NextRequest): Promise<string | null> {
  if (!isSupabaseServerConfigured()) return null;
  const token = request.headers.get("authorization")?.replace(/^Bearer\s+/i, "").trim();
  if (!token) return null;
  try {
    const supabase = createSupabaseServerClient();
    const { data, error } = await supabase.auth.getUser(token);
    if (error || !data?.user?.id) return null;
    return data.user.id;
  } catch {
    return null;
  }
}

export async function GET(request: NextRequest) {
  const userId = await getAuthenticatedUserId(request);
  if (!userId) {
    return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });
  }

  const studioKey = sanitizeStudioKey(request.nextUrl.searchParams.get("studio"));
  if (!studioKey) {
    return NextResponse.json({ ok: false, error: "studio parameter is required" }, { status: 400 });
  }

  const draft = await getAppSettingFromServer<ProjectDraftRecord | null>(draftKey(userId, studioKey), null);
  return NextResponse.json({ ok: true, draft });
}

export async function PUT(request: NextRequest) {
  const userId = await getAuthenticatedUserId(request);
  if (!userId) {
    return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });
  }

  const body = await request.json().catch(() => ({}));
  const studioKey = sanitizeStudioKey(typeof body?.studioKey === "string" ? body.studioKey : "");
  if (!studioKey) {
    return NextResponse.json({ ok: false, error: "studioKey is required" }, { status: 400 });
  }

  const record: ProjectDraftRecord = {
    studioKey,
    step: Math.max(1, Number(body?.step || 1)),
    title: typeof body?.title === "string" ? body.title.slice(0, 140) : undefined,
    state: body?.state && typeof body.state === "object" ? (body.state as Record<string, unknown>) : {},
    updatedAt: new Date().toISOString(),
  };

  await setAppSettingFromServer(draftKey(userId, studioKey), record, userId);
  return NextResponse.json({ ok: true, draft: record });
}

export async function DELETE(request: NextRequest) {
  const userId = await getAuthenticatedUserId(request);
  if (!userId) {
    return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });
  }

  const studioKey = sanitizeStudioKey(request.nextUrl.searchParams.get("studio"));
  if (!studioKey) {
    return NextResponse.json({ ok: false, error: "studio parameter is required" }, { status: 400 });
  }

  await setAppSettingFromServer(draftKey(userId, studioKey), null, userId);
  return NextResponse.json({ ok: true });
}
