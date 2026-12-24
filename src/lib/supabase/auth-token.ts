import { createClient } from "./client";

let inflightRefresh: Promise<string | null> | null = null;

/**
 * Returns a fresh Supabase access token, proactively refreshing if the cached
 * token is expired or within 60s of expiry (or when `forceRefresh` is true after a 401).
 * Dispatches `craftai_session_expired` if the refresh token itself is invalid/expired.
 */
export async function getFreshAccessToken(forceRefresh = false): Promise<string | null> {
  const supabase = createClient();
  if (!supabase) return null;

  try {
    const {
      data: { session },
    } = await supabase.auth.getSession();

    const expiresAtMs = session?.expires_at ? session.expires_at * 1000 : 0;
    const isNearExpiry = !session?.access_token || (expiresAtMs > 0 && expiresAtMs - Date.now() < 60_000);

    if (!forceRefresh && !isNearExpiry && session?.access_token) {
      return session.access_token;
    }

    // Deduplicate concurrent refreshSession() calls across parallel requests
    if (!inflightRefresh) {
      inflightRefresh = (async () => {
        try {
          const { data: refreshed, error } = await supabase.auth.refreshSession();
          if (!error && refreshed?.session?.access_token) {
            return refreshed.session.access_token;
          }
          // Only broadcast session expiry if there actually was a session that went stale
          if (session && typeof window !== "undefined") {
            window.dispatchEvent(new CustomEvent("craftai_session_expired"));
          }
          return null;
        } catch {
          return null;
        } finally {
          inflightRefresh = null;
        }
      })();
    }

    return await inflightRefresh;
  } catch {
    return null;
  }
}
