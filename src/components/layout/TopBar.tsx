'use client'

import { useState, useRef, useEffect } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { LogIn, LogOut, ChevronDown, Check } from "lucide-react";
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
  const { colors, appMode, setAppMode } = useTheme();
  const { closeTrending, isGlobalProcessing } = useDrawer();
  const { locale, setLocale, t } = useLocale();
  const [langOpen, setLangOpen] = useState(false);
  const langRef = useRef<HTMLDivElement>(null);
  const [signOutOpen, setSignOutOpen] = useState(false);

  useEffect(() => {
    if (!langOpen) return;
    const handleOutside = (e: MouseEvent) => {
      if (langRef.current && !langRef.current.contains(e.target as Node)) {
        setLangOpen(false);
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === "Escape") setLangOpen(false);
    };
    document.addEventListener("mousedown", handleOutside);
    document.addEventListener("keydown", handleEsc);
    return () => {
      document.removeEventListener("mousedown", handleOutside);
      document.removeEventListener("keydown", handleEsc);
    };
  }, [langOpen]);

  const getPageTitle = () => {
    if (pathname === "/") return t("home");
    if (pathname.startsWith("/studio")) return t("studio");
    if (pathname.startsWith("/explore")) return t("exploreCommunity");
    if (pathname.startsWith("/remix")) return t("remixLab");
    if (pathname.startsWith("/library")) return t("libraryAndSaved");
    if (pathname.startsWith("/saved")) return t("saved");
    if (pathname.startsWith("/tools")) return t("creativeTools");
    if (pathname.startsWith("/wallet")) return t("wallet");
    if (pathname.startsWith("/profile")) return t("profile");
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
        paddingTop: "env(safe-area-inset-top, 0px)",
        zIndex: 30,
        width: "100%",
      }}
    >
      <div
        className="topbar-header-inner"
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

        {/* Right Section — Mode + Language + Avatar */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: "8px",
            flexWrap: "wrap",
            pointerEvents: isGlobalProcessing ? "none" : "auto",
            opacity: isGlobalProcessing ? 0.45 : 1,
            transition: "opacity 0.15s ease",
          }}
        >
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
            {appMode === "pro" ? t("proMode") : t("basicMode")}
          </button>

          <div ref={langRef} style={{ position: "relative" }}>
            <button
              type="button"
              aria-label="Language"
              aria-expanded={langOpen}
              onClick={() => setLangOpen((prev) => !prev)}
              style={{
                height: "32px",
                padding: "0 10px 0 12px",
                borderRadius: "9999px",
                background: colors.surfaceLight,
                border: `1px solid ${langOpen ? colors.primary : colors.border}`,
                color: colors.textPrimary,
                fontSize: "12px",
                fontWeight: 600,
                cursor: "pointer",
                display: "flex",
                alignItems: "center",
                gap: "6px",
              }}
            >
              <span>{LOCALE_LABELS[locale]}</span>
              <ChevronDown
                size={13}
                style={{
                  color: colors.textMuted,
                  transform: langOpen ? "rotate(180deg)" : "none",
                  transition: "transform 0.15s ease",
                }}
              />
            </button>

            {langOpen && (
              <div
                role="listbox"
                aria-label="Select Language"
                style={{
                  position: "absolute",
                  right: 0,
                  top: "38px",
                  minWidth: "130px",
                  padding: "4px",
                  borderRadius: "12px",
                  background: colors.surface,
                  border: `1px solid ${colors.border}`,
                  boxShadow: "0 12px 32px rgba(0,0,0,0.35)",
                  zIndex: 70,
                  display: "flex",
                  flexDirection: "column",
                  gap: "2px",
                }}
              >
                {(Object.keys(LOCALE_LABELS) as AppLocale[]).map((code) => {
                  const active = code === locale;
                  return (
                    <button
                      key={code}
                      type="button"
                      role="option"
                      aria-selected={active}
                      onClick={() => {
                        setLocale(code);
                        setLangOpen(false);
                      }}
                      style={{
                        width: "100%",
                        padding: "7px 10px",
                        borderRadius: "8px",
                        border: "none",
                        background: active ? `${colors.primary}22` : "transparent",
                        color: active ? colors.primary : colors.textPrimary,
                        fontSize: "12px",
                        fontWeight: active ? 600 : 500,
                        cursor: "pointer",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "space-between",
                        textAlign: "left",
                      }}
                    >
                      <span>{LOCALE_LABELS[code]}</span>
                      {active && <Check size={13} />}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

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
                <span className="topbar-signout-label">{t("signOut")}</span>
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
              <span>{t("signIn")}</span>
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
