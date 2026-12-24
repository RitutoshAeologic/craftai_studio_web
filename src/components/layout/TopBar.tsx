'use client'

import { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { LogIn, LogOut, Palette, CheckCircle2 } from "lucide-react";
import { NavBellIcon } from "@/components/ui/DesignerIcons";
import { useUser } from "@/context/UserContext";
import { useTheme } from "@/context/ThemeContext";
import { useDrawer } from "@/context/DrawerContext";
import { useLocale } from "@/context/LocaleContext";
import { LOCALE_LABELS, type AppLocale } from "@/lib/i18n/translations";
import { SignOutConfirmModal } from "@/components/auth/SignOutConfirmModal";

export default function TopBar() {
  const pathname = usePathname();
  const router = useRouter();
  const { user, profile, loading, signOut } = useUser();
  const { colors, preset, setPreset, appMode, setAppMode } = useTheme();
  const { closeTrending } = useDrawer();
  const { locale, setLocale } = useLocale();
  const [notifOpen, setNotifOpen] = useState(false);
  const [signOutOpen, setSignOutOpen] = useState(false);

  const getPageTitle = () => {
    if (pathname === "/") return "AI Chat Workspace";
    if (pathname.startsWith("/studio")) return "Creation Studio";
    if (pathname.startsWith("/explore")) return "Explore Gallery";
    if (pathname.startsWith("/remix")) return "Remix Lab";
    if (pathname.startsWith("/library")) return "Cloud Library";
    if (pathname.startsWith("/saved")) return "Saved Artworks";
    if (pathname.startsWith("/tools")) return "AI Tools";
    if (pathname.startsWith("/wallet")) return "Credits & Wallet";
    if (pathname.startsWith("/profile")) return "Creator Profile";
    if (pathname.startsWith("/landing")) return "CraftAI Studio";
    return "CraftAI Studio";
  };

  return (
    <header
      style={{
        background: colors.background,
        borderBottom: `1px solid ${colors.borderLight}`,
        position: "sticky",
        top: 0,
        zIndex: 30,
        width: "100%",
      }}
    >
      <div
        style={{
          width: "100%",
          padding: "8px 16px",
          minHeight: "56px",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          flexWrap: "wrap",
          gap: "10px",
        }}
      >
        {/* Left section: Page Title / Breadcrumb */}
        <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
            <span
              style={{
                color: colors.textPrimary,
                fontSize: "14px",
                fontWeight: 600,
                letterSpacing: "-0.01em",
              }}
            >
              {getPageTitle()}
            </span>
          </div>
        </div>

        {/* Right Section — Theme + Bell + Avatar */}
        <div style={{ display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap" }}>
          {/* Theme Guard Preset Selector */}
          <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
            <Palette size={14} style={{ color: colors.primary }} />
            <select
              value={preset}
              onChange={(e) => setPreset(e.target.value as any)}
              title="Change color theme"
              style={{
                background: colors.surfaceLight,
                border: `1px solid ${colors.border}`,
                color: colors.textSecondary,
                fontSize: "12px",
                fontWeight: 600,
                height: "32px",
                padding: "0 14px",
                borderRadius: "38px",
                cursor: "pointer",
                outline: "none",
                maxWidth: "170px",
              }}
            >
              <option value="obsidian">Deep Obsidian (Dark)</option>
              <option value="aurora">Luminous Aurora (Light)</option>
              <option value="defaultDark">Cosmic Indigo (Dark)</option>
              <option value="cyberpunk">Cyberpunk Neon</option>
            </select>
          </div>

          <div style={{ position: "relative" }}>
            <button
              type="button"
              onClick={() => setNotifOpen((prev) => !prev)}
              title="Notifications"
              aria-expanded={notifOpen}
              style={{
                width: "36px",
                height: "36px",
                borderRadius: "14px",
                background: notifOpen ? colors.surfaceLight : "transparent",
                border: `1px solid ${notifOpen ? colors.primary : "transparent"}`,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                cursor: "pointer",
                color: notifOpen ? colors.primary : colors.textMuted,
                transition: "all 0.15s",
              }}
              onMouseEnter={(e) => {
                (e.currentTarget as HTMLButtonElement).style.color = colors.textPrimary;
                (e.currentTarget as HTMLButtonElement).style.borderColor = colors.border;
              }}
              onMouseLeave={(e) => {
                (e.currentTarget as HTMLButtonElement).style.color = notifOpen ? colors.primary : colors.textMuted;
                (e.currentTarget as HTMLButtonElement).style.borderColor = notifOpen ? colors.primary : "transparent";
              }}
            >
              <NavBellIcon size={18} />
            </button>
            {notifOpen && (
              <div
                style={{
                  position: "absolute",
                  right: 0,
                  top: "42px",
                  width: "250px",
                  padding: "12px 14px",
                  borderRadius: "12px",
                  background: colors.surface,
                  border: `1px solid ${colors.border}`,
                  boxShadow: "0 12px 32px rgba(0,0,0,0.25)",
                  zIndex: 60,
                }}
              >
                <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "4px" }}>
                  <CheckCircle2 size={14} style={{ color: colors.success }} />
                  <span style={{ fontSize: "12px", fontWeight: 700, color: colors.textPrimary }}>
                    Notifications
                  </span>
                </div>
                <p style={{ margin: 0, fontSize: "11.5px", color: colors.textSecondary, lineHeight: 1.4 }}>
                  All caught up! Generation updates appear automatically when tasks finish.
                </p>
              </div>
            )}
          </div>

          <button
            type="button"
            id="topbar-mode-toggle-btn"
            onClick={() => {
              const nextMode = appMode === "pro" ? "basic" : "pro";
              closeTrending();
              setAppMode(nextMode);
              router.push("/explore");
            }}
            title={`Switch to ${appMode === "pro" ? "Basic" : "Pro"} Mode`}
            style={{
              height: "32px",
              padding: "0 12px",
              borderRadius: "9999px",
              background: colors.surfaceLight,
              border: `1px solid ${colors.border}`,
              color: colors.textPrimary,
              fontSize: "12px",
              fontWeight: 600,
              cursor: "pointer",
            }}
          >
            {appMode === "pro" ? "Pro Mode" : "Basic Mode"}
          </button>

          <select
            aria-label="Language"
            value={locale}
            onChange={(e) => setLocale(e.target.value as AppLocale)}
            style={{
              height: "32px",
              padding: "0 10px",
              borderRadius: "9999px",
              background: colors.surfaceLight,
              border: `1px solid ${colors.border}`,
              color: colors.textPrimary,
              fontSize: "12px",
              fontWeight: 500,
              cursor: "pointer",
            }}
          >
            {(Object.keys(LOCALE_LABELS) as AppLocale[]).map((code) => (
              <option key={code} value={code} style={{ background: "#141418", color: "#fff" }}>
                {LOCALE_LABELS[code]}
              </option>
            ))}
          </select>

          {user ? (
            <>
              <Link
                href="/profile"
                id="topbar-user-profile-btn"
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "8px",
                  textDecoration: "none",
                }}
              >
                <div
                  style={{
                    width: "32px",
                    height: "32px",
                    borderRadius: "50%",
                    background: "var(--grad-ai-cosmic, linear-gradient(90deg, #946DF0 0%, #E87DB3 53.6%, #F3B178 100%))",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    fontSize: "12px",
                    fontWeight: 700,
                    color: "#000000",
                    flexShrink: 0,
                  }}
                >
                  {profile.initials || "U"}
                </div>
                <span
                  className="topbar-user-name"
                  style={{
                    color: colors.textPrimary,
                    fontSize: "13px",
                    fontWeight: 500,
                    maxWidth: "140px",
                    overflow: "hidden",
                    textOverflow: "ellipsis",
                    whiteSpace: "nowrap",
                  }}
                >
                  {profile.name || "Creator"}
                </span>
              </Link>

              <button
                id="topbar-signout-btn"
                onClick={() => setSignOutOpen(true)}
                title="Sign Out of CraftAI Studio"
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "6px",
                  height: "32px",
                  padding: "0 14px",
                  borderRadius: "38px",
                  background: colors.surfaceLight,
                  border: `1px solid ${colors.border}`,
                  color: colors.isDark ? "#f87171" : "#dc2626",
                  fontSize: "12px",
                  fontWeight: 600,
                  cursor: "pointer",
                  transition: "all 0.15s ease",
                }}
                onMouseEnter={(e) => {
                  (e.currentTarget as HTMLButtonElement).style.background = "rgba(248, 113, 113, 0.18)";
                  (e.currentTarget as HTMLButtonElement).style.borderColor = "#f87171";
                  (e.currentTarget as HTMLButtonElement).style.color = colors.isDark ? "#ffffff" : "#991b1b";
                }}
                onMouseLeave={(e) => {
                  (e.currentTarget as HTMLButtonElement).style.background = colors.surfaceLight;
                  (e.currentTarget as HTMLButtonElement).style.borderColor = colors.border;
                  (e.currentTarget as HTMLButtonElement).style.color = colors.isDark ? "#f87171" : "#dc2626";
                }}
              >
                <LogOut size={14} />
                <span>Sign Out</span>
              </button>
            </>
          ) : !loading ? (
            <Link
              href="/auth/login"
              id="topbar-signin-btn"
              title="Sign In to CraftAI Studio"
              style={{
                display: "flex",
                alignItems: "center",
                gap: "6px",
                height: "32px",
                padding: "0 16px",
                borderRadius: "38px",
                background: "var(--grad-ai-cosmic, linear-gradient(90deg, #946DF0 0%, #E87DB3 53.6%, #F3B178 100%))",
                color: "#000000",
                fontSize: "12px",
                fontWeight: 700,
                textDecoration: "none",
                cursor: "pointer",
              }}
            >
              <LogIn size={14} />
              <span>Sign In</span>
            </Link>
          ) : null}
        </div>
      </div>

      <SignOutConfirmModal
        open={signOutOpen}
        onCancel={() => setSignOutOpen(false)}
        onConfirm={() => {
          setSignOutOpen(false);
          signOut();
        }}
      />
    </header>
  );
}
