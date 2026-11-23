'use client'

import React, { createContext, useContext, useState, useEffect } from "react";
import { createClient } from "@/lib/supabase/client";
import { fetchWallet } from "@/lib/supabase/db";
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
  name: "Alex Rivera",
  handle: "@alexrivera_ai",
  email: "alex@craftai.studio",
  initials: "AR",
  avatarUrl: null,
  credits: 500,
};

const USER_STORAGE_KEY = "craftai_user_profile_v1";

function computeInitials(name: string): string {
  if (!name || !name.trim()) return "AR";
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
  const credits = typeof meta.credits === "number" ? meta.credits : 500;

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
      }
      setLoading(false);
    });

    // 3. Listen to live auth state changes (sign in, sign out, token refresh)
    const { data: { subscription } } = supabase.auth.onAuthStateChange(async (_event: AuthChangeEvent, session: Session | null) => {
      if (session?.user) {
        setUser(session.user);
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
        setUser(null);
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

    return () => {
      subscription?.unsubscribe();
      window.removeEventListener("craftai_wallet_updated", handleWalletUpdated);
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
    try {
      const supabase = createClient();
      let token: string | undefined;
      if (supabase) {
        const { data } = await supabase.auth.getSession();
        token = data.session?.access_token;
      }
      if (token) {
        const backendUrl =
          process.env.NEXT_PUBLIC_API_URL ||
          process.env.NEXT_PUBLIC_BACKEND_URL ||
          "http://200.141.14.171:8085";
        const endpoint = backendUrl.includes("/api/v1")
          ? `${backendUrl}/auth/signout`
          : `${backendUrl}/api/v1/auth/signout`;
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
    try {
      localStorage.removeItem(USER_STORAGE_KEY);
      window.dispatchEvent(new Event("craftai_wallet_updated"));
    } catch {
      // Ignore
    }
    router.push("/auth/login");
  };

  return (
    <UserContext.Provider value={{ user, profile, loading, updateProfile, signOut }}>
      {children}
    </UserContext.Provider>
  );
}

export function useUser() {
  return useContext(UserContext);
}
