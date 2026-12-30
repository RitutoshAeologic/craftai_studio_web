'use client'

import { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Sparkles,
  Wand2,
  Heart,
  Settings,
  Share2,
  Edit3,
  Coins,
  Shield,
  Layers,
  Clock,
  Download,
  CheckCircle2,
  Trash2,
  Cpu,
  LogOut,
} from "lucide-react";
import { fetchGenerations, fetchArtworks, deleteGeneration, fetchWallet, isArtworkBookmarked, type Generation, type Artwork } from "@/lib/supabase/db";
import { useUser } from "@/context/UserContext";
import { useTheme } from "@/context/ThemeContext";
import { SignOutConfirmModal } from "@/components/auth/SignOutConfirmModal";

export default function ProfilePage() {
  const { colors: S } = useTheme();
  const router = useRouter();
  const { profile, user, loading, updateProfile, signOut } = useUser();
  const userKey = user?.id || profile.email || "default";
  const [activeTab, setActiveTab] = useState<"creations" | "favorites" | "settings">("creations");
  const [generations, setGenerations] = useState<Generation[]>([]);
  const [favorites, setFavorites] = useState<Artwork[]>([]);
  const [walletCredits, setWalletCredits] = useState<number | null>(null);
  const [preferredEngine, setPreferredEngine] = useState("Flux Schnell");
  const [defaultRatio, setDefaultRatio] = useState("1:1");
  const [safeMode, setSafeMode] = useState(true);
  const [savedNotice, setSavedNotice] = useState(false);
  const [signOutOpen, setSignOutOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [isDeletingAccount, setIsDeletingAccount] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const handleDeleteAccount = async () => {
    if (isDeletingAccount) return;
    setIsDeletingAccount(true);
    setDeleteError(null);
    try {
      const { createClient } = await import("@/lib/supabase/client");
      const supabase = createClient();
      const sessionRes = supabase ? await supabase.auth.getSession() : null;
      const token = sessionRes?.data?.session?.access_token;
      const rawBackend =
        process.env.NEXT_PUBLIC_API_BASE_URL ||
        process.env.NEXT_PUBLIC_BACKEND_URL ||
        process.env.NEXT_PUBLIC_API_URL ||
        "https://137.23.35.118.sslip.io/api/v1";
      const cleanBase = rawBackend.replace(/\/+$/, "");
      const backendUrl = cleanBase.endsWith("/api/v1") ? cleanBase : `${cleanBase}/api/v1`;
      const res = await fetch(`${backendUrl}/auth/account`, {
        method: "DELETE",
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err?.detail || "Could not delete account right now.");
      }
      setDeleteOpen(false);
      await signOut();
    } catch (e: any) {
      setDeleteError(e?.message || "Could not delete account right now.");
    } finally {
      setIsDeletingAccount(false);
    }
  };
  const [displayNameInput, setDisplayNameInput] = useState(profile.name);

  useEffect(() => {
    setDisplayNameInput(profile.name);
  }, [profile.name]);

  useEffect(() => {
    try {
      const savedPrefs = localStorage.getItem("craftai_profile_prefs");
      if (savedPrefs) {
        const parsed = JSON.parse(savedPrefs);
        if (parsed.preferredEngine) setPreferredEngine(parsed.preferredEngine);
        if (parsed.defaultRatio) setDefaultRatio(parsed.defaultRatio);
        if (typeof parsed.safeMode === "boolean") setSafeMode(parsed.safeMode);
      }
    } catch {}
  }, []);

  useEffect(() => {
    fetchGenerations(userKey).then(setGenerations);
    fetchArtworks().then((arts) =>
      setFavorites(arts.filter((a) => isArtworkBookmarked(a.id, a.image_url)).slice(0, 6))
    );
    fetchWallet(userKey).then((w) => setWalletCredits(w.credits));

    const handleUpdate = () => {
      fetchGenerations(userKey).then(setGenerations);
      fetchArtworks().then((arts) =>
        setFavorites(arts.filter((a) => isArtworkBookmarked(a.id, a.image_url)).slice(0, 6))
      );
    };
    const handleWalletUpdate = () => {
      fetchWallet(userKey).then((w) => setWalletCredits(w.credits));
    };

    window.addEventListener("craftai_generations_updated", handleUpdate);
    window.addEventListener("craftai_wallet_updated", handleWalletUpdate);
    return () => {
      window.removeEventListener("craftai_generations_updated", handleUpdate);
      window.removeEventListener("craftai_wallet_updated", handleWalletUpdate);
    };
  }, [userKey]);

  const handleDeleteGen = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setGenerations((prev) => prev.filter((g) => g.id !== id));
    await deleteGeneration(id, userKey);
  };

  const handleSaveSettings = () => {
    try {
      localStorage.setItem(
        "craftai_profile_prefs",
        JSON.stringify({ preferredEngine, defaultRatio, safeMode })
      );
    } catch {}
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 2500);
  };

  useEffect(() => {
    const onSessionExpired = () => {
      setSignOutOpen(false);
      setDeleteOpen(false);
    };
    window.addEventListener("craftai_session_expired", onSessionExpired);
    return () => window.removeEventListener("craftai_session_expired", onSessionExpired);
  }, []);

  if (!loading && !user) {
    return (
      <div style={{ minHeight: "100%", background: S.background, display: "flex", alignItems: "center", justifyContent: "center", padding: "24px" }}>
        <div style={{ maxWidth: "420px", width: "100%", borderRadius: "20px", background: S.surface, border: `1px solid ${S.border}`, padding: "28px", textAlign: "center", display: "flex", flexDirection: "column", gap: "14px" }}>
          <h2 style={{ margin: 0, fontSize: "20px", fontWeight: 700, color: S.textPrimary }}>Sign in to view your Profile</h2>
          <p style={{ margin: 0, fontSize: "13px", color: S.textSecondary, lineHeight: 1.5 }}>
            Your profile, creations, and account settings require an active CraftAI Studio account.
          </p>
          <div style={{ display: "flex", gap: "10px", marginTop: "6px" }}>
            <button type="button" onClick={() => router.push("/")} style={{ flex: 1, padding: "11px 16px", borderRadius: "12px", background: "transparent", border: `1px solid ${S.border}`, color: S.textPrimary, fontSize: "13px", fontWeight: 600, cursor: "pointer" }}>
              Explore
            </button>
            <button type="button" onClick={() => router.push("/auth/login")} style={{ flex: 1, padding: "11px 16px", borderRadius: "12px", background: "linear-gradient(90deg, #946DF0 0%, #E87DB3 100%)", border: "none", color: "#000000", fontSize: "13px", fontWeight: 700, cursor: "pointer" }}>
              Sign In
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div style={{ minHeight: "100%", background: S.background, paddingBottom: "60px" }}>
      {/* ── Top Cover Banner ────────────────────────────────── */}
      <div
        style={{
          height: "200px",
          width: "100%",
          background: S.isDark ? "linear-gradient(135deg, #0b1329 0%, #1e1b4b 50%, #082f49 100%)" : "linear-gradient(135deg, #e0e7ff 0%, #ede9fe 50%, #e0f2fe 100%)",
          position: "relative",
          overflow: "hidden",
        }}
      >
        <div
          style={{
            position: "absolute",
            inset: 0,
            backgroundImage: S.isDark ? "radial-gradient(circle at 30% 50%, rgba(232, 125, 179, 0.15), transparent 60%)" : "radial-gradient(circle at 30% 50%, rgba(148, 109, 240, 0.15), transparent 60%)",
          }}
        />
      </div>

      {/* ── Profile Header Bar ──────────────────────────────── */}
      <div style={{ maxWidth: "1100px", margin: "0 auto", padding: "0 clamp(16px, 4vw, 24px)", position: "relative" }}>
        <div
          style={{
            display: "flex",
            alignItems: "flex-end",
            justifyContent: "space-between",
            marginTop: "clamp(-45px, -6vw, -60px)",
            marginBottom: "24px",
            flexWrap: "wrap",
            gap: "16px",
          }}
        >
          {/* Avatar & Identifiers */}
          <div style={{ display: "flex", alignItems: "flex-end", gap: "clamp(12px, 3vw, 20px)", flexWrap: "wrap" }}>
            <div
              style={{
                width: "clamp(75px, 14vw, 110px)",
                height: "clamp(75px, 14vw, 110px)",
                borderRadius: "50%",
                background: "linear-gradient(90deg, #946DF0 0%, #E87DB3 53.6%, #F3B178 100%)",
                color: "#000000",
                border: `4px solid ${S.background}`,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontSize: "clamp(24px, 5vw, 36px)",
                fontWeight: 800,
                boxShadow: "0 8px 32px rgba(232, 125, 179, 0.25)",
                flexShrink: 0,
              }}
            >
              {profile.initials}
            </div>

            <div style={{ paddingBottom: "6px" }}>
              <div style={{ display: "flex", alignItems: "center", gap: "10px", marginBottom: "4px", flexWrap: "wrap" }}>
                <h1 style={{ fontSize: "clamp(20px, 4vw, 24px)", fontWeight: 800, color: S.textPrimary, margin: 0, letterSpacing: "-0.02em" }}>
                  {profile.name}
                </h1>
                <span
                  style={{
                    padding: "3px 10px",
                    borderRadius: "9999px",
                    background: "rgba(232, 125, 179, 0.12)",
                    border: "1px solid rgba(232, 125, 179, 0.35)",
                    fontSize: "11px",
                    fontWeight: 700,
                    color: "#E87DB3",
                  }}
                >
                  PRO CREATOR
                </span>
              </div>
              <p style={{ fontSize: "13px", color: S.textSecondary, margin: "0 0 6px" }}>
                {profile.handle} · AI Prompt Crafting &amp; Concept Design
              </p>
              <div style={{ display: "flex", alignItems: "center", gap: "14px", fontSize: "12px", color: S.textMuted }}>
                <span style={{ display: "flex", alignItems: "center", gap: "4px" }}>
                  <Clock size={13} /> {user?.created_at ? `Joined ${new Date(user.created_at).toLocaleDateString(undefined, { month: "short", year: "numeric" })}` : "Active Creator"}
                </span>
                <span>•</span>
                <span style={{ display: "flex", alignItems: "center", gap: "4px", color: "#34d399" }}>
                  <CheckCircle2 size={13} /> Verified Free Tier
                </span>
              </div>
            </div>
          </div>

          {/* Quick Actions */}
          <div style={{ display: "flex", alignItems: "center", gap: "10px", paddingBottom: "6px" }}>
            <button
              onClick={() => setActiveTab("settings")}
              style={{
                display: "flex",
                alignItems: "center",
                gap: "6px",
                padding: "9px 16px",
                borderRadius: "10px",
                background: S.surface,
                border: `1px solid ${S.borderLight}`,
                color: S.textPrimary,
                fontSize: "13px",
                fontWeight: 600,
                cursor: "pointer",
                transition: "all 0.15s",
              }}
            >
              <Settings size={14} />
              <span>Settings</span>
            </button>
            <button
              onClick={() => setSignOutOpen(true)}
              style={{
                display: "flex",
                alignItems: "center",
                gap: "6px",
                padding: "9px 16px",
                borderRadius: "10px",
                background: "rgba(239, 68, 68, 0.1)",
                border: "1px solid rgba(239, 68, 68, 0.3)",
                color: "#f87171",
                fontSize: "13px",
                fontWeight: 600,
                cursor: "pointer",
                transition: "all 0.15s",
              }}
            >
              <LogOut size={14} />
              <span>Sign Out</span>
            </button>
            <button
              onClick={() => router.push("/")}
              style={{
                display: "flex",
                alignItems: "center",
                gap: "6px",
                padding: "9px 18px",
                borderRadius: "38px",
                background: "var(--grad-ai-cosmic, linear-gradient(90deg, #946DF0 0%, #E87DB3 53.6%, #F3B178 100%))",
                border: "none",
                color: "#000000",
                fontSize: "13px",
                fontWeight: 700,
                cursor: "pointer",
                boxShadow: "0 0 16px rgba(232, 125, 179, 0.35)",
              }}
            >
              <Sparkles size={14} />
              <span>Create Artwork</span>
            </button>
          </div>
        </div>

        {/* ── Key Metrics Cards ──────────────────────────────── */}
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(min(140px, 100%), 1fr))",
            gap: "12px",
            marginBottom: "32px",
          }}
        >
          <div style={{ background: S.surface, border: `1px solid ${S.borderLight}`, borderRadius: "12px", padding: "16px" }}>
            <p style={{ margin: "0 0 6px", fontSize: "12px", color: S.textSecondary, fontWeight: 500 }}>
              Generations Run
            </p>
            <p style={{ margin: 0, fontSize: "22px", fontWeight: 800, color: S.textPrimary }}>
              {generations.length}
            </p>
          </div>

          <div style={{ background: S.surface, border: `1px solid ${S.borderLight}`, borderRadius: "12px", padding: "16px" }}>
            <p style={{ margin: "0 0 6px", fontSize: "12px", color: S.textSecondary, fontWeight: 500 }}>
              Total Remixes
            </p>
            <p style={{ margin: 0, fontSize: "22px", fontWeight: 800, color: "#946DF0" }}>
              {generations.filter((g) => (g.prompt || "").toLowerCase().includes("remix") || (g.model || "").toLowerCase().includes("remix")).length}
            </p>
          </div>

          <div style={{ background: S.surface, border: `1px solid ${S.borderLight}`, borderRadius: "12px", padding: "16px" }}>
            <p style={{ margin: "0 0 6px", fontSize: "12px", color: S.textSecondary, fontWeight: 500 }}>
              Community Likes
            </p>
            <p style={{ margin: 0, fontSize: "22px", fontWeight: 800, color: "#f43f5e" }}>
              {favorites.reduce((acc, a) => acc + (a.likes_count || 0), 0)}
            </p>
          </div>

          <div style={{ background: S.surface, border: "1px solid rgba(232, 125, 179, 0.25)", borderRadius: "12px", padding: "16px" }}>
            <p style={{ margin: "0 0 6px", fontSize: "12px", color: "#E87DB3", fontWeight: 600 }}>
              Available Credits
            </p>
            <p style={{ margin: 0, fontSize: "22px", fontWeight: 800, color: "#E87DB3" }}>
              {walletCredits !== null ? walletCredits : "—"} <span style={{ fontSize: "12px", fontWeight: 500, color: S.textMuted }}>Credits</span>
            </p>
          </div>
        </div>

        {/* ── Tab Switcher ───────────────────────────────────── */}
        <div
          style={{
            display: "flex",
            gap: "8px",
            borderBottom: `1px solid ${S.borderLight}`,
            marginBottom: "24px",
            overflowX: "auto",
            scrollbarWidth: "none",
          }}
        >
          <button
            onClick={() => setActiveTab("creations")}
            style={{
              padding: "10px 18px",
              background: "transparent",
              border: "none",
              borderBottom: activeTab === "creations" ? "2px solid #E87DB3" : "2px solid transparent",
              color: activeTab === "creations" ? "#E87DB3" : S.textSecondary,
              fontSize: "14px",
              fontWeight: activeTab === "creations" ? 700 : 500,
              cursor: "pointer",
              transition: "all 0.15s",
            }}
          >
            My Creations ({generations.length})
          </button>

          <button
            onClick={() => setActiveTab("favorites")}
            style={{
              padding: "10px 18px",
              background: "transparent",
              border: "none",
              borderBottom: activeTab === "favorites" ? "2px solid #E87DB3" : "2px solid transparent",
              color: activeTab === "favorites" ? "#E87DB3" : S.textSecondary,
              fontSize: "14px",
              fontWeight: activeTab === "favorites" ? 700 : 500,
              cursor: "pointer",
              transition: "all 0.15s",
            }}
          >
            Saved &amp; Bookmarks ({favorites.length})
          </button>

          <button
            onClick={() => setActiveTab("settings")}
            style={{
              padding: "10px 18px",
              background: "transparent",
              border: "none",
              borderBottom: activeTab === "settings" ? "2px solid #E87DB3" : "2px solid transparent",
              color: activeTab === "settings" ? "#E87DB3" : S.textSecondary,
              fontSize: "14px",
              fontWeight: activeTab === "settings" ? 700 : 500,
              cursor: "pointer",
              transition: "all 0.15s",
            }}
          >
            Preferences &amp; Engine
          </button>
        </div>

        {/* ── Tab 1: Creations Grid ──────────────────────────── */}
        {activeTab === "creations" && (
          <div>
            {generations.length === 0 ? (
              <div style={{ textAlign: "center", padding: "60px 20px", color: "#64748b" }}>
                <Layers size={36} style={{ margin: "0 auto 12px", opacity: 0.5 }} />
                <p style={{ fontSize: "15px", color: "#94a3b8" }}>No artworks generated yet.</p>
                <button
                  onClick={() => router.push("/")}
                  style={{
                    marginTop: "12px",
                    padding: "8px 16px",
                    borderRadius: "38px",
                    background: "var(--grad-ai-cosmic, linear-gradient(90deg, #946DF0 0%, #E87DB3 53.6%, #F3B178 100%))",
                    border: "none",
                    color: "#000",
                    fontSize: "13px",
                    fontWeight: 700,
                    cursor: "pointer",
                  }}
                >
                  Create Your First Artwork
                </button>
              </div>
            ) : (
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(auto-fill, minmax(min(260px, 100%), 1fr))",
                  gap: "16px",
                }}
              >
                {generations.map((gen) => (
                  <div
                    key={gen.id}
                    style={{
                      background: S.surface,
                      border: `1px solid ${S.borderLight}`,
                      borderRadius: "14px",
                      overflow: "hidden",
                      transition: "all 0.15s",
                    }}
                  >
                    <div style={{ height: "200px", width: "100%", background: S.isDark ? "#000000" : S.surfaceLight, position: "relative" }}>
                      <img
                        src={gen.image_url || "https://images.unsplash.com/photo-1518709268805-4e9042af9f23?q=80&w=600&auto=format&fit=crop"}
                        alt="Creation preview"
                        onError={(e) => {
                          (e.currentTarget as HTMLImageElement).src =
                            "https://images.unsplash.com/photo-1518709268805-4e9042af9f23?q=80&w=600&auto=format&fit=crop";
                        }}
                        style={{ width: "100%", height: "100%", objectFit: "cover" }}
                      />
                      <button
                        title="Delete from history"
                        onClick={(e) => handleDeleteGen(gen.id, e)}
                        style={{
                          position: "absolute",
                          top: "8px",
                          right: "8px",
                          width: "28px",
                          height: "28px",
                          borderRadius: "6px",
                          background: "rgba(0,0,0,0.65)",
                          border: "none",
                          color: "#94a3b8",
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                          cursor: "pointer",
                          transition: "color 0.15s",
                        }}
                        onMouseEnter={(e) => (e.currentTarget as HTMLButtonElement).style.color = "#ef4444"}
                        onMouseLeave={(e) => (e.currentTarget as HTMLButtonElement).style.color = "#94a3b8"}
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>

                    <div style={{ padding: "14px" }}>
                      <p
                        style={{
                          fontSize: "12px",
                          color: S.textPrimary,
                          margin: "0 0 12px",
                          lineHeight: "1.4",
                          overflow: "hidden",
                          textOverflow: "ellipsis",
                          display: "-webkit-box",
                          WebkitLineClamp: 2,
                          WebkitBoxOrient: "vertical",
                        }}
                      >
                        {gen.prompt}
                      </p>

                      <div style={{ display: "flex", gap: "8px" }}>
                        <button
                          onClick={() => router.push(`/studio?prompt=${encodeURIComponent(gen.prompt)}`)}
                          style={{
                            flex: 1,
                            padding: "6px 10px",
                            borderRadius: "6px",
                            background: "rgba(232, 125, 179,0.08)",
                            border: "1px solid rgba(232, 125, 179,0.25)",
                            color: "#E87DB3",
                            fontSize: "11px",
                            fontWeight: 600,
                            cursor: "pointer",
                          }}
                        >
                          Studio
                        </button>
                        <button
                          onClick={() => router.push(`/remix?ref=${encodeURIComponent(gen.image_url)}&prompt=${encodeURIComponent(gen.prompt)}`)}
                          style={{
                            flex: 1,
                            padding: "6px 10px",
                            borderRadius: "6px",
                            background: "rgba(148, 109, 240,0.12)",
                            border: "1px solid rgba(148, 109, 240,0.3)",
                            color: "#946DF0",
                            fontSize: "11px",
                            fontWeight: 600,
                            cursor: "pointer",
                          }}
                        >
                          Remix
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* ── Tab 2: Saved / Bookmarks ───────────────────────── */}
        {activeTab === "favorites" && (
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fill, minmax(min(260px, 100%), 1fr))",
              gap: "16px",
            }}
          >
            {favorites.map((item) => (
              <div
                key={item.id}
                style={{
                  background: S.surface,
                  border: `1px solid ${S.borderLight}`,
                  borderRadius: "14px",
                  overflow: "hidden",
                }}
              >
                <div style={{ height: "200px", width: "100%", background: S.isDark ? "#000000" : S.surfaceLight }}>
                  <img
                    src={item.image_url || item.fallback_url}
                    alt={item.title}
                    style={{ width: "100%", height: "100%", objectFit: "cover" }}
                  />
                </div>
                <div style={{ padding: "14px" }}>
                  <h4 style={{ margin: "0 0 4px", fontSize: "14px", color: S.textPrimary, fontWeight: 700 }}>
                    {item.title}
                  </h4>
                  <p style={{ margin: "0 0 12px", fontSize: "11px", color: S.textMuted }}>
                    by {item.author_name} · {item.category}
                  </p>
                  <button
                    onClick={() => router.push(`/remix/${item.id}`)}
                    style={{
                      width: "100%",
                      padding: "8px",
                      borderRadius: "8px",
                      background: "rgba(148, 109, 240, 0.15)",
                      border: "1px solid rgba(148, 109, 240, 0.35)",
                      color: "#946DF0",
                      fontSize: "12px",
                      fontWeight: 600,
                      cursor: "pointer",
                    }}
                  >
                    Remix in Lab
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* ── Tab 3: Preferences & Settings ──────────────────── */}
        {activeTab === "settings" && (
          <div
            style={{
              maxWidth: "600px",
              background: S.surface,
              border: `1px solid ${S.borderLight}`,
              borderRadius: "16px",
              padding: "24px",
            }}
          >
            <h3 style={{ margin: "0 0 18px", fontSize: "16px", fontWeight: 700, color: S.textPrimary }}>
              Creator Profile &amp; Preferences
            </h3>

            {/* Display Name Input */}
            <div style={{ marginBottom: "20px" }}>
              <label style={{ display: "block", fontSize: "13px", fontWeight: 600, color: S.textSecondary, marginBottom: "8px" }}>
                Creator Display Name
              </label>
              <input
                type="text"
                value={displayNameInput}
                onChange={(e) => setDisplayNameInput(e.target.value)}
                placeholder="Your display name"
                style={{
                  width: "100%",
                  padding: "10px 12px",
                  borderRadius: "8px",
                  background: S.surfaceLight,
                  border: `1px solid ${S.borderLight}`,
                  color: S.textPrimary,
                  fontSize: "13px",
                  outline: "none",
                  boxSizing: "border-box",
                }}
              />
            </div>

            {/* Preferred Model */}
            <div style={{ marginBottom: "20px" }}>
              <label style={{ display: "block", fontSize: "13px", fontWeight: 600, color: S.textSecondary, marginBottom: "8px" }}>
                Default AI Model Engine
              </label>
              <select
                value={preferredEngine}
                onChange={(e) => setPreferredEngine(e.target.value)}
                style={{
                  width: "100%",
                  padding: "10px 12px",
                  borderRadius: "8px",
                  background: S.surfaceLight,
                  border: `1px solid ${S.borderLight}`,
                  color: S.textPrimary,
                  fontSize: "13px",
                  outline: "none",
                }}
              >
                <option value="Flux Schnell">FLUX.1 Schnell (Recommended · Fast)</option>
                <option value="SDXL Turbo">SDXL Turbo (Fast 1-step Diffusion)</option>
                <option value="Stable XL">Stable Diffusion XL (v1.0)</option>
              </select>
            </div>

            {/* Default Aspect Ratio */}
            <div style={{ marginBottom: "20px" }}>
              <label style={{ display: "block", fontSize: "13px", fontWeight: 600, color: S.textSecondary, marginBottom: "8px" }}>
                Default Aspect Ratio
              </label>
              <div style={{ display: "flex", gap: "10px" }}>
                {["1:1", "16:9", "9:16"].map((r) => (
                  <button
                    key={r}
                    type="button"
                    onClick={() => setDefaultRatio(r)}
                    style={{
                      flex: 1,
                      padding: "8px",
                      borderRadius: "8px",
                      border: defaultRatio === r ? "1px solid #E87DB3" : `1px solid ${S.borderLight}`,
                      background: defaultRatio === r ? "rgba(232, 125, 179, 0.1)" : S.surfaceLight,
                      color: defaultRatio === r ? "#E87DB3" : S.textSecondary,
                      fontSize: "13px",
                      fontWeight: 600,
                      cursor: "pointer",
                    }}
                  >
                    {r}
                  </button>
                ))}
              </div>
            </div>

            {/* Safe Mode Filter */}
            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                padding: "14px 0",
                borderTop: `1px solid ${S.borderLight}`,
                borderBottom: `1px solid ${S.borderLight}`,
                marginBottom: "24px",
              }}
            >
              <div>
                <p style={{ margin: "0 0 2px", fontSize: "13px", fontWeight: 600, color: S.textPrimary }}>
                  Safe Mode Active
                </p>
                <p style={{ margin: 0, fontSize: "12px", color: S.textMuted }}>
                  Automatically filters sensitive content from outputs
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSafeMode(!safeMode)}
                style={{
                  width: "44px",
                  height: "24px",
                  borderRadius: "12px",
                  background: safeMode ? "#E87DB3" : (S.isDark ? "#161616" : "#cbd5e1"),
                  border: "none",
                  cursor: "pointer",
                  position: "relative",
                  transition: "background 0.2s",
                }}
              >
                <div
                  style={{
                    position: "absolute",
                    top: "3px",
                    left: safeMode ? "23px" : "3px",
                    width: "18px",
                    height: "18px",
                    borderRadius: "50%",
                    background: "#ffffff",
                    transition: "left 0.2s",
                  }}
                />
              </button>
            </div>

            {/* Save Button */}
            <button
              onClick={() => {
                if (displayNameInput.trim()) {
                  updateProfile({ name: displayNameInput.trim() });
                }
                handleSaveSettings();
              }}
              style={{
                width: "100%",
                padding: "12px",
                borderRadius: "38px",
                background: "var(--grad-ai-cosmic, linear-gradient(90deg, #946DF0 0%, #E87DB3 53.6%, #F3B178 100%))",
                border: "none",
                color: "#000000",
                fontSize: "13px",
                fontWeight: 700,
                cursor: "pointer",
              }}
            >
              {savedNotice ? "✓ Profile & Preferences Saved!" : "Save Profile & Preferences"}
            </button>

            {/* Account & Session Sign Out */}
            <div
              style={{
                marginTop: "24px",
                paddingTop: "20px",
                borderTop: `1px solid ${S.borderLight}`,
              }}
            >
              <h4 style={{ margin: "0 0 6px", fontSize: "14px", fontWeight: 700, color: "#f87171" }}>
                Account &amp; Session
              </h4>
              <p style={{ margin: "0 0 14px", fontSize: "12px", color: S.textMuted }}>
                Signed in as <span style={{ color: S.textPrimary }}>{user?.email || profile.email}</span>
              </p>
              <button
                type="button"
                onClick={() => setSignOutOpen(true)}
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: "8px",
                  width: "100%",
                  padding: "12px",
                  borderRadius: "10px",
                  background: "rgba(239, 68, 68, 0.12)",
                  border: "1px solid rgba(239, 68, 68, 0.35)",
                  color: "#f87171",
                  fontSize: "13px",
                  fontWeight: 700,
                  cursor: "pointer",
                  transition: "all 0.15s ease",
                }}
              >
                <LogOut size={16} />
                <span>Sign Out of Account</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setDeleteError(null);
                  setDeleteOpen(true);
                }}
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: "8px",
                  width: "100%",
                  marginTop: "10px",
                  padding: "10px",
                  borderRadius: "10px",
                  background: "transparent",
                  border: "1px solid rgba(239, 68, 68, 0.25)",
                  color: "#fca5a5",
                  fontSize: "12px",
                  fontWeight: 600,
                  cursor: "pointer",
                }}
              >
                <span>Delete Account Permanently</span>
              </button>
            </div>
          </div>
        )}
      </div>

      <SignOutConfirmModal
        open={signOutOpen}
        onCancel={() => setSignOutOpen(false)}
        onConfirm={() => {
          setSignOutOpen(false);
          signOut();
        }}
      />

      {deleteOpen && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            zIndex: 9999,
            background: "rgba(0,0,0,0.7)",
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
              background: S.surface,
              border: `1px solid ${S.borderLight}`,
              borderRadius: "16px",
              padding: "24px",
            }}
          >
            <h3 style={{ margin: "0 0 8px", fontSize: "18px", fontWeight: 700, color: "#f87171" }}>
              Delete Account Permanently?
            </h3>
            <p style={{ margin: "0 0 14px", fontSize: "13px", color: S.textSecondary, lineHeight: 1.5 }}>
              This will permanently remove your account, wallet credits, collections, and Cloud Library creations (welcome credits will not be re-granted if you sign up again with this email). This action cannot be undone.
            </p>
            {deleteError && (
              <p style={{ margin: "0 0 12px", fontSize: "12px", color: "#f87171" }}>
                {deleteError}
              </p>
            )}
            <div style={{ display: "flex", gap: "10px", justifyContent: "flex-end" }}>
              <button
                type="button"
                disabled={isDeletingAccount}
                onClick={() => setDeleteOpen(false)}
                style={{
                  padding: "10px 16px",
                  borderRadius: "10px",
                  background: S.surfaceLight,
                  border: `1px solid ${S.borderLight}`,
                  color: S.textPrimary,
                  fontSize: "13px",
                  fontWeight: 600,
                  cursor: "pointer",
                }}
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={isDeletingAccount}
                onClick={handleDeleteAccount}
                style={{
                  padding: "10px 16px",
                  borderRadius: "10px",
                  background: "#ef4444",
                  border: "none",
                  color: "#ffffff",
                  fontSize: "13px",
                  fontWeight: 700,
                  cursor: isDeletingAccount ? "not-allowed" : "pointer",
                }}
              >
                {isDeletingAccount ? "Deleting..." : "Delete Forever"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
