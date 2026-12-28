'use client'

import { useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";
import { DrawerProvider } from "@/context/DrawerContext";
import { UserProvider } from "@/context/UserContext";
import { LLMConfigProvider } from "@/context/LLMConfigContext";
import { ThemeProvider } from "@/context/ThemeContext";
import { LocaleProvider } from "@/context/LocaleContext";
import { GenerationProvider } from "@/context/GenerationContext";
import AppDrawer from "./AppDrawer";
import TopBar from "./TopBar";
import GlobalGenerationToast from "./GlobalGenerationToast";
import BottomNavDock from "./BottomNavDock";
import { TrendingTemplatesDrawer } from "@/components/trending/TrendingTemplatesDrawer";

import { useTheme } from "@/context/ThemeContext";

function AppShellContent({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { colors, appMode } = useTheme();

  useEffect(() => {
    if (appMode === "basic") {
      const isProRoute =
        pathname === "/" ||
        pathname.startsWith("/studio") ||
        pathname.startsWith("/tools") ||
        pathname.startsWith("/remix") ||
        pathname.startsWith("/saved") ||
        pathname.startsWith("/wallet") ||
        pathname.startsWith("/explore/");
      if (isProRoute) {
        router.replace("/explore");
      }
    } else if (appMode === "pro" && pathname.startsWith("/basic-video")) {
      router.replace("/explore");
    }
  }, [appMode, pathname, router]);

  return (
    <div
      style={{
        display: "flex",
        height: "100dvh",
        width: "100%",
        overflowX: "clip",
        overflowY: "hidden",
        background: colors.background,
        color: colors.textPrimary,
        transition: "background-color 0.2s ease, color 0.2s ease",
      }}
    >
      {/* Leftmost Slim Icon Rail Sidebar */}
      <AppDrawer />

      {/* Right Main Content Area */}
      <div style={{ flex: 1, display: "flex", flexDirection: "column", minWidth: 0, height: "100dvh", overflow: "hidden", position: "relative" }}>
        {/* Mobile-parity top-left ambient glow (non-interactive, dark mode only) */}
        {colors.isDark && (
          <img
            src="/bg_glow.svg"
            alt=""
            aria-hidden="true"
            style={{
              position: "absolute",
              left: "-260px",
              top: "-230px",
              width: "665px",
              height: "665px",
              transform: "rotate(-45deg)",
              filter: "blur(36px)",
              opacity: 0.85,
              mixBlendMode: "screen",
              pointerEvents: "none",
              userSelect: "none",
              zIndex: 35,
            }}
          />
        )}
        <TopBar />
        <div className={!pathname.startsWith("/studio") ? "app-main-scroll" : undefined} style={{ flex: 1, overflowY: "auto", overflowX: "clip", position: "relative", display: "flex", flexDirection: "column", background: colors.background }}>
          {children}
        </div>
      </div>

      {/* Floating Bottom Navigation Dock (MeiGen Style) - Hidden on /studio and /auth */}
      {!pathname.startsWith("/studio") && <BottomNavDock />}

      {/* Global Safeguard Generation Toast */}
      <GlobalGenerationToast />

      {/* ChatGPT-Style Trending Templates & Photo Remix Drawer */}
      <TrendingTemplatesDrawer />
    </div>
  );
}

export default function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const isAuthPage = pathname.startsWith("/auth");

  if (isAuthPage) {
    return (
      <LocaleProvider>
        <ThemeProvider>{children}</ThemeProvider>
      </LocaleProvider>
    );
  }

  return (
    <LocaleProvider>
      <ThemeProvider>
      <UserProvider>
        {/* LLMConfigProvider fetches GET /api/v1/prompt-engineering/config on mount
            and polls every 60s so the UI always reflects Supabase app_settings changes
            without requiring a redeploy. Must be inside UserProvider so it can inject
            the bearer JWT when calling the config endpoint. */}
        <LLMConfigProvider>
          <DrawerProvider>
            <GenerationProvider>
              <AppShellContent>{children}</AppShellContent>
            </GenerationProvider>
          </DrawerProvider>
        </LLMConfigProvider>
      </UserProvider>
    </ThemeProvider>
    </LocaleProvider>
  );
}
