import { cookies } from "next/headers";
import type { NextRequest } from "next/server";

/**
 * Verifies admin access via authenticated session cookie or Bearer ADMIN_API_KEY.
 */
export async function isAdminRequestAuthorized(request: NextRequest | Request): Promise<boolean> {
  const cookieStore = await cookies();
  if (cookieStore.get("admin_session")?.value === "authenticated") return true;

  const token = request.headers.get("authorization")?.replace(/^Bearer\s+/i, "").trim();
  const adminSecret = process.env.ADMIN_API_KEY;
  return Boolean(token && adminSecret && token === adminSecret);
}
