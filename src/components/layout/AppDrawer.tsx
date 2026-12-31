'use client'

import { useState, useEffect } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useDrawer } from "@/context/DrawerContext";
import { useUser } from "@/context/UserContext";
import {
  Coins,
  Film,
  FolderHeart,
  LogIn,
  LogOut,
} from "lucide-react";
import {
  CraftSparkleIcon,
  NavPlusIcon,
  NavTrendingIcon,
  NavExploreIcon,
  NavLibraryIcon,
  NavSavedIcon,
  NavToolsIcon,
  NavWalletIcon,
  NavRemixIcon,
} from "@/components/ui/DesignerIcons";
import { fetchWallet } from "@/lib/supabase/db";
import { useTheme } from "@/context/ThemeContext";
import { useLocale } from "@/context/LocaleContext";
import { SignOutConfirmModal } from "@/components/auth/SignOutConfirmModal";

export default function AppDrawer() {
  const { t } = useLocale();
  const { isGlobalProcessing } = useDrawer();
  const { profile, user, loading, signOut } = useUser();
  const { colors, appMode } = useTheme();
  const { openTrending, isTrendingOpen } = useDrawer();
  const pathname = usePathname();
  const router = useRouter();
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [signOutOpen, setSignOutOpen] = useState(false);
  const [walletCredits, setWalletCredits] = useState<number | null>(null);

  const userKey = user?.id || profile.email || "default";

  useEffect(() => {
    fetchWallet(userKey).then((w) => setWalletCredits(w.credits));

    const handleUpdate = () => {
      fetchWallet(userKey).then((w) => setWalletCredits(w.credits));
    };

    window.addEventListener("craftai_wallet_updated", handleUpdate);
    return () => {
      window.removeEventListener("craftai_wallet_updated", handleUpdate);
    };
  }, [userKey]);

  const allNavItems = [
    { href: "/explore", label: t("exploreCommunity"), icon: NavExploreIcon },
    { href: "/library", label: t("libraryAndSaved"), icon: NavLibraryIcon },
    { href: "/tools", label: t("creativeTools"), icon: NavToolsIcon },
    { href: "/wallet", label: `${t("wallet")} (${walletCredits !== null ? `${walletCredits} Cr` : "—"})`, icon: NavWalletIcon },
    { href: "/remix", label: t("remixLab"), icon: NavRemixIcon },
  ];

  const navItems =
    appMode === "basic"
      ? allNavItems.filter((item) => item.href === "/explore" || item.href === "/library")
      : allNavItems;

  const isActive = (item: typeof navItems[0]) => {
    return pathname.startsWith(item.href);
  };

  return (
    <aside
      aria-label="Sidebar Navigation"
      className="app-drawer-rail"
      style={{
        width: "68px",
        minWidth: "68px",
        height: "100dvh",
        background: colors.background,
        borderRight: `1px solid ${colors.borderLight}`,
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        zIndex: 40,
        position: "sticky",
        top: 0,
        left: 0,
        overflow: "hidden",
        userSelect: "none",
        boxSizing: "border-box",
        pointerEvents: isGlobalProcessing ? "none" : "auto",
        opacity: isGlobalProcessing ? 0.45 : 1,
        transition: "opacity 0.15s ease",
      }}
    >
      {/* ── Top Header / Logo ──────────────────────────────── */}
      <div
        style={{
          width: "100%",
          height: "56px",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          borderBottom: `1px solid ${colors.borderLight}`,
          boxSizing: "border-box",
        }}
      >
        <Link
          href={appMode === "basic" ? "/explore" : "/"}
          title={appMode === "basic" ? "Explore Templates" : "CraftAI Studio Home"}
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            textDecoration: "none",
          }}
        >
          <div
            style={{
              width: "36px",
              height: "36px",
              borderRadius: "12px",
              background: "var(--grad-ai-cosmic, linear-gradient(90deg, #946DF0 0%, #E87DB3 53.6%, #F3B178 100%))",
              color: "#000000",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              boxShadow: "0 0 14px rgba(232, 125, 179, 0.35)",
              transition: "transform 0.15s ease",
            }}
            onMouseEnter={(e) => ((e.currentTarget as HTMLDivElement).style.transform = "scale(1.06)")}
            onMouseLeave={(e) => ((e.currentTarget as HTMLDivElement).style.transform = "scale(1)")}
          >
            <CraftSparkleIcon size={18} />
          </div>
        </Link>
      </div>

      {/* ── New Generation Action Button (Pro Mode Only) ────── */}
      {appMode === "pro" && (
      <div style={{ padding: "14px 0 10px", width: "100%", display: "flex", justifyContent: "center" }}>
        <button
          id="drawer-new-gen-btn"
          onClick={() => router.push("/studio")}
          title="New Prompt Session (Studio)"
          style={{
            width: "42px",
            height: "42px",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            borderRadius: "14px",
            background: "transparent",
            border: "1px solid transparent",
            color: colors.textMuted,
            cursor: "pointer",
            transition: "all 0.15s",
          }}
          onMouseEnter={(e) => {
            (e.currentTarget as HTMLButtonElement).style.background = colors.isDark ? "rgba(255,255,255,0.06)" : "rgba(0,0,0,0.04)";
            (e.currentTarget as HTMLButtonElement).style.color = colors.textPrimary;
            (e.currentTarget as HTMLButtonElement).style.transform = "scale(1.05)";
          }}
          onMouseLeave={(e) => {
            (e.currentTarget as HTMLButtonElement).style.background = "transparent";
            (e.currentTarget as HTMLButtonElement).style.color = colors.textMuted;
            (e.currentTarget as HTMLButtonElement).style.transform = "scale(1)";
          }}
        >
          <NavPlusIcon size={20} />
        </button>
      </div>
      )}

      {/* ── Main Navigation Icons ──────────────────────────── */}
      <nav
        style={{
          width: "100%",
          padding: "6px 0",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          gap: "8px",
          flex: 1,
        }}
      >
        {/* ── Trending Templates Drawer Trigger (Pro Mode Only) ── */}
        {appMode === "pro" && (
        <button
          id="drawer-trending-templates-btn"
          onClick={openTrending}
          title="🔥 Trending Styles & Templates (Remix Photo)"
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            width: "42px",
            height: "42px",
            borderRadius: "14px",
            border: isTrendingOpen ? `1px solid ${colors.primary}` : "1px solid transparent",
            background: isTrendingOpen
              ? "var(--grad-ai-cosmic, linear-gradient(90deg, #946DF0 0%, #E87DB3 53.6%, #F3B178 100%))"
              : "transparent",
            color: isTrendingOpen ? "#000000" : colors.textMuted,
            cursor: "pointer",
            transition: "all 0.15s ease",
            marginBottom: "4px",
          }}
          onMouseEnter={(e) => {
            if (!isTrendingOpen) {
              (e.currentTarget as HTMLButtonElement).style.background = colors.isDark ? "rgba(255,255,255,0.06)" : "rgba(0,0,0,0.04)";
              (e.currentTarget as HTMLButtonElement).style.color = colors.textPrimary;
            }
            (e.currentTarget as HTMLButtonElement).style.transform = "scale(1.06)";
          }}
          onMouseLeave={(e) => {
            if (!isTrendingOpen) {
              (e.currentTarget as HTMLButtonElement).style.background = "transparent";
              (e.currentTarget as HTMLButtonElement).style.color = colors.textMuted;
            }
            (e.currentTarget as HTMLButtonElement).style.transform = "scale(1)";
          }}
        >
          <NavTrendingIcon size={20} />
        </button>
        )}

        {appMode === "basic" && (
          <Link
            href="/basic-video"
            id="drawer-nav-basic-video"
            title="Create Video (Basic Mode)"
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              width: "42px",
              height: "42px",
              borderRadius: "14px",
              border: pathname.startsWith("/basic-video")
                ? `1px solid ${colors.primary}`
                : "1px solid transparent",
              background: pathname.startsWith("/basic-video")
                ? "var(--grad-ai-cosmic, linear-gradient(90deg, #946DF0 0%, #E87DB3 53.6%, #F3B178 100%))"
                : "transparent",
              color: pathname.startsWith("/basic-video") ? "#000000" : colors.textMuted,
              marginBottom: "4px",
            }}
          >
            <Film size={20} />
          </Link>
        )}

        {navItems.map((item) => {
          const active = isActive(item);
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              id={`drawer-nav-${item.label.toLowerCase().replace(/[^a-z0-9]/g, "-")}`}
              title={item.label}
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                width: "42px",
                height: "42px",
                borderRadius: "14px",
                textDecoration: "none",
                background: active
                  ? "var(--grad-ai-cosmic, linear-gradient(90deg, #946DF0 0%, #E87DB3 53.6%, #F3B178 100%))"
                  : "transparent",
                border: "1px solid transparent",
                color: active ? "#000000" : colors.textMuted,
                transition: "all 0.15s ease",
              }}
              onMouseEnter={(e) => {
                if (!active) {
                  (e.currentTarget as HTMLAnchorElement).style.background = colors.isDark ? "rgba(255,255,255,0.06)" : "rgba(0,0,0,0.04)";
                  (e.currentTarget as HTMLAnchorElement).style.color = colors.textPrimary;
                }
              }}
              onMouseLeave={(e) => {
                if (!active) {
                  (e.currentTarget as HTMLAnchorElement).style.background = "transparent";
                  (e.currentTarget as HTMLAnchorElement).style.color = colors.textMuted;
                }
              }}
            >
              <Icon
                size={20}
                style={{
                  color: active ? "#000000" : undefined,
                }}
              />
            </Link>
          );
        })}
      </nav>

      {/* ── Bottom User Profile Avatar & Menu ───────────────── */}
      <div
        style={{
          width: "100%",
          padding: "12px 0 16px",
          borderTop: `1px solid ${colors.borderLight}`,
          display: "flex",
          justifyContent: "center",
          position: "relative",
          boxSizing: "border-box",
        }}
      >
        <button
          onClick={() => setUserMenuOpen(!userMenuOpen)}
          title={`${profile.name || (loading ? "Loading account..." : "Guest Creator")} · ${walletCredits !== null ? `${walletCredits} Credits` : "— Credits"}`}
          style={{
            width: "32px",
            height: "32px",
            borderRadius: "50%",
            background: "var(--grad-ai-cosmic, linear-gradient(90deg, #946DF0 0%, #E87DB3 53.6%, #F3B178 100%))",
            border: userMenuOpen ? `2px solid ${colors.primary}` : "1px solid rgba(255,255,255,0.15)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            fontSize: "12px",
            fontWeight: 700,
            color: "#000000",
            cursor: "pointer",
            transition: "all 0.15s",
          }}
          onMouseEnter={(e) => ((e.currentTarget as HTMLButtonElement).style.transform = "scale(1.06)")}
          onMouseLeave={(e) => ((e.currentTarget as HTMLButtonElement).style.transform = "scale(1)")}
        >
          {profile.initials || (loading ? "—" : "C")}
        </button>

        {/* User Popover Menu */}
        {userMenuOpen && (
          <div
            style={{
              position: "fixed",
              bottom: "20px",
              left: "76px",
              width: "200px",
              background: colors.surfaceElevated || colors.surface,
              border: `1px solid ${colors.border}`,
              borderRadius: "14px",
              padding: "8px",
              boxShadow: "0 14px 40px rgba(0,0,0,0.45)",
              zIndex: 99,
            }}
          >
            <div style={{ padding: "6px 10px 8px", borderBottom: `1px solid ${colors.borderLight}`, marginBottom: "4px" }}>
              <div style={{ fontSize: "13px", fontWeight: 700, color: colors.textPrimary }}>
                {profile.name || (loading ? "Loading..." : "Guest Creator")}
              </div>
              <div style={{ fontSize: "11px", color: colors.primary, fontWeight: 600 }}>{walletCredits !== null ? `${walletCredits} Credits` : "— Credits"}</div>
            </div>

            <Link
              href="/wallet"
              onClick={() => setUserMenuOpen(false)}
              style={{
                display: "flex",
                alignItems: "center",
                gap: "8px",
                padding: "8px 10px",
                borderRadius: "8px",
                color: colors.textSecondary,
                fontSize: "12px",
                fontWeight: 500,
                textDecoration: "none",
              }}
              onMouseEnter={(e) => ((e.currentTarget as HTMLAnchorElement).style.background = colors.isDark ? "rgba(232,125,179,0.12)" : "rgba(148,109,240,0.08)")}
              onMouseLeave={(e) => ((e.currentTarget as HTMLAnchorElement).style.background = "transparent")}
            >
              <Coins size={14} style={{ color: colors.primary }} />
              <span>Wallet &amp; Top-up</span>
            </Link>

            <Link
              href="/library"
              onClick={() => setUserMenuOpen(false)}
              style={{
                display: "flex",
                alignItems: "center",
                gap: "8px",
                padding: "8px 10px",
                borderRadius: "8px",
                color: colors.textSecondary,
                fontSize: "12px",
                fontWeight: 500,
                textDecoration: "none",
              }}
              onMouseEnter={(e) => ((e.currentTarget as HTMLAnchorElement).style.background = colors.isDark ? "rgba(255,255,255,0.06)" : "rgba(0,0,0,0.04)")}
              onMouseLeave={(e) => ((e.currentTarget as HTMLAnchorElement).style.background = "transparent")}
            >
              <FolderHeart size={14} style={{ color: colors.purpleAccent || "#946DF0" }} />
              <span>Generation History</span>
            </Link>

            {user ? (
              <button
                onClick={() => {
                  setUserMenuOpen(false);
                  setSignOutOpen(true);
                }}
                style={{
                  width: "100%",
                  display: "flex",
                  alignItems: "center",
                  gap: "8px",
                  padding: "8px 10px",
                  borderRadius: "8px",
                  background: "transparent",
                  border: "none",
                  color: "#f87171",
                  fontSize: "12px",
                  fontWeight: 500,
                  cursor: "pointer",
                  textAlign: "left",
                  marginTop: "4px",
                  borderTop: "1px solid rgba(255,255,255,0.08)",
                }}
                onMouseEnter={(e) => ((e.currentTarget as HTMLButtonElement).style.background = "rgba(239,68,68,0.12)")}
                onMouseLeave={(e) => ((e.currentTarget as HTMLButtonElement).style.background = "transparent")}
              >
                <LogOut size={14} />
                <span>Sign Out</span>
              </button>
            ) : (
              <button
                onClick={() => {
                  setUserMenuOpen(false);
                  router.push("/auth/login");
                }}
                style={{
                  width: "100%",
                  display: "flex",
                  alignItems: "center",
                  gap: "8px",
                  padding: "8px 10px",
                  borderRadius: "8px",
                  background: "transparent",
                  border: "none",
                  color: colors.primary,
                  fontSize: "12px",
                  fontWeight: 600,
                  cursor: "pointer",
                  textAlign: "left",
                  marginTop: "4px",
                  borderTop: "1px solid rgba(255,255,255,0.08)",
                }}
              >
                <LogIn size={14} />
                <span>Sign In</span>
              </button>
            )}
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
    </aside>
  );
}
