'use client'

import React, { createContext, useContext, useState, useEffect } from "react";
import { createClient } from "@/lib/supabase/client";
import { getFreshAccessToken } from "@/lib/supabase/auth-token";
import { fetchWallet } from "@/lib/supabase/db";
import { setAuthToken } from "@/lib/api/toolsApi";
import type { User, Session, AuthChangeEvent } from "@supabase/supabase-js";
import { useRouter } from "next/navigation";

export interface UserProfile {
  name: string;
  handle: string;
  email: string;
  initials: string;
  avatarUrl: string | null;
  credits: number;
}

interface UserContextType {
  user: User | null;
  profile: UserProfile;
  loading: boolean;
  updateProfile: (data: Partial<UserProfile>) => void;
  signOut: () => Promise<void>;
}

const DEFAULT_PROFILE: UserProfile = {
  name: "",
  handle: "",
  email: "",
  initials: "",
  avatarUrl: null,
  credits: 0,
};

const USER_STORAGE_KEY = "craftai_user_profile_v1";

function clearUserScopedStorage() {
  if (typeof window === "undefined") return;
  try {
    const keysToRemove: string[] = [];
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (!k) continue;
      if (
        k === USER_STORAGE_KEY ||
        k === "craftai_profile_prefs" ||
        k.startsWith("craftai_db_artworks_") ||
        k === "craftai_db_bookmarks_v1" ||
        k === "craftai_db_generations_v1" ||
        k.startsWith("craftai_generations_") ||
        k.startsWith("craftai_wallet_") ||
        k.startsWith("craftai_collections_") ||
        k.startsWith("craftai_liked_")
      ) {
        keysToRemove.push(k);
      }
    }
    keysToRemove.forEach((k) => localStorage.removeItem(k));
    try {
      sessionStorage.removeItem("craftai_pending_remix_photo");
      sessionStorage.removeItem("craftai_pending_template_title");
      sessionStorage.removeItem("craftai_pending_facelock");
    } catch {}
    try {
      setAuthToken(undefined);
    } catch {}
    window.dispatchEvent(new Event("craftai_artworks_updated"));
    window.dispatchEvent(new Event("craftai_generations_updated"));
    window.dispatchEvent(new Event("craftai_wallet_updated"));
    window.dispatchEvent(new Event("craftai_bookmarks_updated"));
  } catch {
    // Ignore localStorage error
  }
}

function computeInitials(name: string): string {
  if (!name || !name.trim()) return "";
  const clean = name.trim();
  const parts = clean.split(/\s+/);
  if (parts.length >= 2) {
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  }
  return clean.slice(0, 2).toUpperCase();
}

function parseUserToProfile(user: User): UserProfile {
  const meta = user.user_metadata || {};
  const rawName =
    meta.full_name ||
    meta.name ||
    meta.user_name ||
    user.email?.split("@")[0] ||
    "Creator";

  const formattedName = rawName.charAt(0).toUpperCase() + rawName.slice(1);
  const email = user.email || "creator@craftai.studio";
  const handle = `@${(meta.user_name || rawName.toLowerCase().replace(/[^a-z0-9_]/g, "") || "creator")}`;
  const avatarUrl = meta.avatar_url || meta.picture || null;
  const credits = typeof meta.credits === "number" ? meta.credits : 0;

  return {
    name: formattedName,
    handle,
    email,
    initials: computeInitials(formattedName),
    avatarUrl,
    credits,
  };
}

const UserContext = createContext<UserContextType>({
  user: null,
  profile: DEFAULT_PROFILE,
  loading: true,
  updateProfile: () => {},
  signOut: async () => {},
});

export function UserProvider({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile>(DEFAULT_PROFILE);
  const [loading, setLoading] = useState(true);
  const [sessionExpiredNotice, setSessionExpiredNotice] = useState(false);

  // Initialize and listen to Supabase Auth state changes
  useEffect(() => {
    // 1. Check if user modified local profile preferences
    try {
      const stored = localStorage.getItem(USER_STORAGE_KEY);
      if (stored) {
        const parsed = JSON.parse(stored);
        if (parsed && parsed.name) {
          queueMicrotask(() => {
            setProfile({
              ...parsed,
              initials: computeInitials(parsed.name),
            });
          });
        }
      }
    } catch {
      // Ignore localStorage error
    }

    const supabase = createClient();
    if (!supabase) {
      queueMicrotask(() => setLoading(false));
      return;
    }

    // 2. Fetch authenticated Supabase user
    supabase.auth.getUser().then(async (res: { data: { user: User | null } }) => {
      const user = res.data.user;
      if (user) {
        setUser(user);
        const derived = parseUserToProfile(user);
        try {
          const liveWallet = await fetchWallet(user.id);
          derived.credits = liveWallet.credits;
        } catch {}
        setProfile(derived);
        try {
          localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(derived));
        } catch {
          // Ignore
        }
      } else {
        // Clear any stale cached profile if no authenticated session exists
        setUser(null);
        setProfile(DEFAULT_PROFILE);
        try {
          localStorage.removeItem(USER_STORAGE_KEY);
        } catch {}
      }
      setLoading(false);
    });

    // 3. Listen to live auth state changes (sign in, sign out, token refresh)
    const { data: { subscription } } = supabase.auth.onAuthStateChange(async (event: AuthChangeEvent, session: Session | null) => {
      if (session?.user) {
        setSessionExpiredNotice(false);
        setUser((prev) => {
          if (prev && prev.id !== session.user.id) {
            clearUserScopedStorage();
          }
          return session.user;
        });
        setupRealtimeForUser(session.user.id);
        const derived = parseUserToProfile(session.user);
        try {
          const liveWallet = await fetchWallet(session.user.id);
          derived.credits = liveWallet.credits;
        } catch {}
        setProfile(derived);
        try {
          localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(derived));
        } catch {
          // Ignore
        }
      } else {
        if (realtimeChannel) {
          try {
            supabase.removeChannel(realtimeChannel);
          } catch {}
          realtimeChannel = null;
        }
        setUser(null);
        setProfile(DEFAULT_PROFILE);
        if (event === "SIGNED_OUT") {
          clearUserScopedStorage();
        }
      }
      setLoading(false);
    });

    // 4. Listen to wallet updates across components
    const handleWalletUpdated = () => {
      supabase.auth.getUser().then(async (res: { data: { user: User | null } }) => {
        const u = res.data.user;
        if (u) {
          try {
            const w = await fetchWallet(u.id);
            setProfile((prev) => ({ ...prev, credits: w.credits }));
          } catch {}
        }
      });
    };
    window.addEventListener("craftai_wallet_updated", handleWalletUpdated);

    // 5. Cross-device Realtime (wallets) + Focus/Visibility Auth & Wallet Sync (15s cooldown)
    let realtimeChannel: any = null;
    let lastFocusSync = 0;

    const setupRealtimeForUser = (uid: string) => {
      if (realtimeChannel) {
        try {
          supabase.removeChannel(realtimeChannel);
        } catch {}
        realtimeChannel = null;
      }
      realtimeChannel = supabase
        .channel(`user_sync_${uid}_${Date.now()}`)
        .on(
          "postgres_changes",
          { event: "UPDATE", schema: "public", table: "wallets", filter: `user_id=eq.${uid}` },
          (payload: any) => {
            const row = payload?.new;
            if (row) {
              const purchased = Number(row.purchased_balance ?? 0);
              const royalties = Number(row.earned_royalty_balance ?? 0);
              const freeDaily = Number(row.welcome_credits_balance ?? row.free_daily_balance ?? 0);
              const total = purchased + royalties + freeDaily;
              setProfile((prev) => ({ ...prev, credits: total }));
              try {
                const cleanKey = uid.toLowerCase().replace(/[^a-z0-9_]/g, "_");
                localStorage.setItem(
                  `craftai_wallet_craftai_generations_${cleanKey}`,
                  JSON.stringify({
                    user_id: uid,
                    credits: total,
                    purchased_balance: purchased,
                    earned_royalty_balance: royalties,
                  })
                );
              } catch {}
              window.dispatchEvent(new Event("craftai_wallet_updated"));
            }
          }
        )
        .on(
          "postgres_changes",
          { event: "*", schema: "public", table: "jobs", filter: `user_id=eq.${uid}` },
          (payload: any) => {
            const nextStatus = String(payload?.new?.status || "").toLowerCase();
            if (payload?.eventType === "DELETE" || nextStatus === "completed") {
              window.dispatchEvent(new Event("craftai_generations_updated"));
            }
          }
        )
        .on(
          "postgres_changes",
          { event: "DELETE", schema: "public", table: "wallets", filter: `user_id=eq.${uid}` },
          async () => {
            await supabase.auth.signOut().catch(() => {});
            clearUserScopedStorage();
            setUser(null);
            setProfile(DEFAULT_PROFILE);
            setSessionExpiredNotice(true);
          }
        )
        .subscribe();
    };

    supabase.auth.getUser().then(({ data }: { data: { user: User | null } }) => {
      if (data?.user?.id) setupRealtimeForUser(data.user.id);
    });

    const isInvalidAuthError = (err: unknown): boolean => {
      if (!err || typeof err !== "object") return false;
      const e = err as { status?: number; message?: string; name?: string };
      if (e.status === 401 || e.status === 403) return true;
      const msg = String(e.message || "").toLowerCase();
      return (
        msg.includes("does not exist") ||
        msg.includes("user_not_found") ||
        msg.includes("invalid") ||
        msg.includes("jwt") ||
        msg.includes("expired") ||
        msg.includes("unauthorized")
      );
    };

    const handleVisibilityOrFocus = async () => {
      if (document.visibilityState === "hidden") return;
      const now = Date.now();
      if (now - lastFocusSync < 15000) return;
      lastFocusSync = now;
      try {
        // Proactively refresh stale JWT before calling getUser()
        await getFreshAccessToken(false);
        const { data, error } = await supabase.auth.getUser();
        if ((!error && !data?.user) || isInvalidAuthError(error)) {
          const { data: sessData } = await supabase.auth.getSession();
          if (sessData?.session) {
            await supabase.auth.signOut().catch(() => {});
            clearUserScopedStorage();
            setUser(null);
            setProfile(DEFAULT_PROFILE);
            setSessionExpiredNotice(true);
          }
          return;
        }
        if (error || !data?.user) return;
        setSessionExpiredNotice(false);
        const w = await fetchWallet(data.user.id);
        setProfile((prev) => ({ ...prev, credits: w.credits }));
      } catch {}
    };

    const handleSessionExpired = async () => {
      await supabase.auth.signOut().catch(() => {});
      clearUserScopedStorage();
      setUser(null);
      setProfile(DEFAULT_PROFILE);
      setSessionExpiredNotice(true);
    };

    let authChannel: BroadcastChannel | null = null;
    try {
      if (typeof BroadcastChannel !== "undefined") {
        authChannel = new BroadcastChannel("craftai_auth_sync");
        authChannel.onmessage = async (ev) => {
          if (ev?.data?.type === "SESSION_EXPIRED") {
            await handleSessionExpired();
          } else if (ev?.data?.type === "SIGNED_OUT") {
            await supabase.auth.signOut().catch(() => {});
            clearUserScopedStorage();
            setUser(null);
            setProfile(DEFAULT_PROFILE);
            router.push("/auth/login");
          }
        };
      }
    } catch {}

    window.addEventListener("focus", handleVisibilityOrFocus);
    window.addEventListener("craftai_session_expired", handleSessionExpired);
    document.addEventListener("visibilitychange", handleVisibilityOrFocus);

    return () => {
      subscription?.unsubscribe();
      authChannel?.close();
      window.removeEventListener("craftai_wallet_updated", handleWalletUpdated);
      window.removeEventListener("focus", handleVisibilityOrFocus);
      window.removeEventListener("craftai_session_expired", handleSessionExpired);
      document.removeEventListener("visibilitychange", handleVisibilityOrFocus);
      if (realtimeChannel) {
        try {
          supabase.removeChannel(realtimeChannel);
        } catch {}
      }
    };
  }, []);

  const updateProfile = (data: Partial<UserProfile>) => {
    setProfile((prev) => {
      const updated = {
        ...prev,
        ...data,
        initials: data.name ? computeInitials(data.name) : prev.initials,
      };
      try {
        localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(updated));
        window.dispatchEvent(new Event("craftai_profile_updated"));
      } catch {
        // Ignore
      }
      return updated;
    });
  };

  const signOut = async () => {
    clearUserScopedStorage();
    try {
      if (typeof BroadcastChannel !== "undefined") {
        const ch = new BroadcastChannel("craftai_auth_sync");
        ch.postMessage({ type: "SIGNED_OUT" });
        ch.close();
      }
    } catch {}
    router.replace("/auth/login");
    try {
      const supabase = createClient();
      let token: string | undefined;
      if (supabase) {
        const { data } = await supabase.auth.getSession();
        token = data.session?.access_token;
      }
      if (token) {
        const backendUrl =
          process.env.NEXT_PUBLIC_API_BASE_URL ||
          process.env.NEXT_PUBLIC_API_URL ||
          process.env.NEXT_PUBLIC_BACKEND_URL ||
          "https://137.23.35.118.sslip.io/api/v1";
        const endpoint = backendUrl.includes("/api/v1")
          ? `${backendUrl.replace(/\/+$/, "")}/auth/signout`
          : `${backendUrl.replace(/\/+$/, "")}/api/v1/auth/signout`;
        await fetch(endpoint, {
          method: "POST",
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
            "ngrok-skip-browser-warning": "true",
          },
        }).catch(() => {});
      }
      if (supabase) {
        await supabase.auth.signOut();
      }
    } catch (err) {
      console.warn("[UserContext.signOut] Notice:", err);
    }
    setUser(null);
    setProfile(DEFAULT_PROFILE);
  };

  return (
    <UserContext.Provider value={{ user, profile, loading, updateProfile, signOut }}>
      {sessionExpiredNotice && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="session-expired-title"
          style={{
            position: "fixed",
            inset: 0,
            zIndex: 9999,
            background: "rgba(0, 0, 0, 0.72)",
            backdropFilter: "blur(8px)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: "16px",
          }}
        >
          <div
            style={{
              width: "100%",
              maxWidth: "400px",
              borderRadius: "20px",
              background: "#12131a",
              border: "1px solid rgba(248, 113, 113, 0.35)",
              boxShadow: "0 24px 60px rgba(0, 0, 0, 0.65)",
              padding: "24px",
              display: "flex",
              flexDirection: "column",
              gap: "12px",
              textAlign: "center",
            }}
          >
            <div
              style={{
                width: "44px",
                height: "44px",
                borderRadius: "12px",
                margin: "0 auto",
                background: "rgba(239, 68, 68, 0.14)",
                border: "1px solid rgba(239, 68, 68, 0.35)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                color: "#f87171",
                fontSize: "20px",
                fontWeight: 700,
              }}
            >
              !
            </div>
            <h3
              id="session-expired-title"
              style={{
                margin: 0,
                fontSize: "17px",
                fontWeight: 700,
                color: "#f8fafc",
              }}
            >
              Session Expired
            </h3>
            <p
              style={{
                margin: 0,
                fontSize: "13px",
                lineHeight: 1.5,
                color: "#94a3b8",
              }}
            >
              Your login session has expired for security. Please sign in again to continue using AI Tools and Studio.
            </p>
            <div
              style={{
                display: "flex",
                gap: "10px",
                marginTop: "6px",
              }}
            >
              <button
                type="button"
                onClick={() => setSessionExpiredNotice(false)}
                style={{
                  flex: 1,
                  padding: "10px 14px",
                  borderRadius: "12px",
                  background: "rgba(255, 255, 255, 0.06)",
                  border: "1px solid rgba(255, 255, 255, 0.12)",
                  color: "#cbd5e1",
                  fontSize: "13px",
                  fontWeight: 600,
                  cursor: "pointer",
                }}
              >
                Continue as Guest
              </button>
              <button
                type="button"
                onClick={() => {
                  setSessionExpiredNotice(false);
                  router.push("/auth/login");
                }}
                style={{
                  flex: 1,
                  padding: "10px 14px",
                  borderRadius: "12px",
                  background: "linear-gradient(90deg, #946DF0 0%, #E87DB3 100%)",
                  border: "none",
                  color: "#000000",
                  fontSize: "13px",
                  fontWeight: 700,
                  cursor: "pointer",
                }}
              >
                Sign In
              </button>
            </div>
          </div>
        </div>
      )}
      {children}
    </UserContext.Provider>
  );
}

export function useUser() {
  return useContext(UserContext);
}
