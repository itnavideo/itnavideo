import { supabase } from '@/lib/supabase/client';

/**
 * Returns Authorization Bearer headers for authenticated API requests
 * using the current Supabase browser session.
 */
export async function getAuthHeaders(): Promise<Record<string, string>> {
  try {
    const { data } = await supabase.auth.getSession();
    const token = data?.session?.access_token;
    return token ? { Authorization: `Bearer ${token}` } : {};
  } catch {
    return {};
  }
}

