import { createSupabaseServerClient, isSupabaseServerConfigured } from '@/lib/supabase/server';

export interface AuthenticatedUser {
  id: string;
  email?: string;
}

/**
 * Extracts and verifies the authenticated Supabase user from either
 * `Authorization: Bearer <token>` or the `sb-*-auth-token` cookie.
 */
export async function getAuthenticatedUser(request: Request): Promise<AuthenticatedUser | null> {
  if (!isSupabaseServerConfigured()) return null;

  const authHeader = request.headers.get('authorization') || '';
  let token = authHeader.replace(/^Bearer\s+/i, '').trim();

  if (!token) {
    const cookieHeader = request.headers.get('cookie') || '';
    const match = cookieHeader.match(/sb-[^=]+-auth-token=([^;]+)/);
    if (match?.[1]) {
      try {
        const decoded = decodeURIComponent(match[1]);
        const parsed = JSON.parse(decoded);
        token = typeof parsed === 'string' ? parsed : parsed?.access_token || parsed?.[0] || '';
      } catch {
        token = decodeURIComponent(match[1]);
      }
    }
  }

  if (!token) return null;

  try {
    const supabase = createSupabaseServerClient();
    const { data, error } = await supabase.auth.getUser(token);
    if (error || !data?.user?.id) return null;
    return {
      id: data.user.id,
      email: data.user.email || undefined,
    };
  } catch {
    return null;
  }
}

