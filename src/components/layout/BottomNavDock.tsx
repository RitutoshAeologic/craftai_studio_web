'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  CraftSparkleIcon,
  NavHomeIcon,
  NavExploreIcon,
  NavHeartIcon,
  NavToolsIcon,
  NavHistoryIcon,
  NavTrendingIcon,
} from '@/components/ui/DesignerIcons';
import { useTheme } from '@/context/ThemeContext';
import { useDrawer } from '@/context/DrawerContext';
import { useLocale } from '@/context/LocaleContext';

interface NavDockItem {
  id: string;
  label: string;
  href: string;
  icon: React.ComponentType<{ size?: number; className?: string; style?: React.CSSProperties }>;
}

/**
 * Main navigation items inside the primary container.
 * History is placed at the final position as requested.
 */
const MAIN_NAV_ITEMS: NavDockItem[] = [
  { id: 'home', label: 'Home', href: '/', icon: NavHomeIcon },
  { id: 'explore', label: 'Explore Community', href: '/explore', icon: NavExploreIcon },
  { id: 'tools', label: 'Creative Tools', href: '/tools', icon: NavToolsIcon },
  { id: 'history', label: 'Library & Saved', href: '/library', icon: NavHistoryIcon },
];

export default function BottomNavDock() {
  const pathname = usePathname();
  const { colors, appMode } = useTheme();
  const { openTrending, isGlobalProcessing } = useDrawer();
  const { t } = useLocale();
  const localizedNavItems: NavDockItem[] = [
    { id: 'home', label: t('home'), href: '/', icon: NavHomeIcon },
    { id: 'explore', label: t('exploreCommunity'), href: '/explore', icon: NavExploreIcon },
    { id: 'tools', label: t('creativeTools'), href: '/tools', icon: NavToolsIcon },
    { id: 'history', label: t('libraryAndSaved'), href: '/library', icon: NavHistoryIcon },
  ];
  const visibleNavItems =
    appMode === 'basic'
      ? localizedNavItems.filter((item) => item.id === 'explore' || item.id === 'history')
      : localizedNavItems;
  const [hoveredItem, setHoveredItem] = useState<string | null>(null);
  const [generateHovered, setGenerateHovered] = useState(false);
  const [trendingHovered, setTrendingHovered] = useState(false);

  // Hide on auth pages and on studio workspace (studio has its own dedicated bottom action toolbar)
  if (pathname.startsWith('/auth') || pathname.startsWith('/studio')) {
    return null;
  }

  const isItemActive = (href: string) => {
    if (href === '/') return pathname === '/';
    return pathname.startsWith(href);
  };

  const isStudioActive = pathname.startsWith('/studio');

  return (
    <div
      aria-label="Bottom Quick Navigation Container"
      className="bottom-dock-container"
      style={{
        position: 'fixed',
        bottom: '22px',
        left: '50%',
        transform: 'translateX(-50%)',
        zIndex: 50,
        display: 'flex',
        alignItems: 'center',
        gap: '12px',
        userSelect: 'none',
        pointerEvents: isGlobalProcessing ? 'none' : 'auto',
        opacity: isGlobalProcessing ? 0.45 : 1,
        transition: 'opacity 0.15s ease',
      }}
    >
      {/* ── 1. Main Navigation Container (Home, Explore, Favorites, Tools, History) ── */}
      <nav
        aria-label="Main Navigation Dock"
        className="bottom-dock-nav"
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: '6px',
          padding: '6px',
          background: colors.glassSurface || (colors.isDark ? 'rgba(80, 80, 80, 0.55)' : 'rgba(255, 255, 255, 0.82)'),
          backdropFilter: 'blur(25px)',
          WebkitBackdropFilter: 'blur(25px)',
          border: `1px solid ${colors.glassBorder || (colors.isDark ? 'rgba(255, 255, 255, 0.14)' : 'rgba(148, 109, 240, 0.20)')}`,
          borderRadius: '38px',
          boxShadow: colors.isDark
            ? '0 12px 40px rgba(0, 0, 0, 0.65), 0 0 1px rgba(255, 255, 255, 0.15)'
            : '0 12px 32px rgba(15, 23, 42, 0.10), 0 0 1px rgba(148, 109, 240, 0.20)',
        }}
      >
        {visibleNavItems.map((item) => {
          const active = isItemActive(item.href);
          const isHovered = hoveredItem === item.id;
          const Icon = item.icon;

          return (
            <div
              key={item.id}
              style={{ position: 'relative' }}
              onMouseEnter={() => setHoveredItem(item.id)}
              onMouseLeave={() => setHoveredItem(null)}
            >
              {/* Animated Tooltip */}
              {isHovered && (
                <div
                  style={{
                    position: 'absolute',
                    bottom: 'calc(100% + 10px)',
                    left: '50%',
                    transform: 'translateX(-50%)',
                    background: colors.isDark ? '#090d16' : '#0f172a',
                    color: '#ffffff',
                    padding: '5px 10px',
                    borderRadius: '8px',
                    fontSize: '11px',
                    fontWeight: 600,
                    whiteSpace: 'nowrap',
                    boxShadow: '0 6px 20px rgba(0, 0, 0, 0.4)',
                    border: '1px solid rgba(255, 255, 255, 0.15)',
                    pointerEvents: 'none',
                    zIndex: 60,
                  }}
                >
                  {item.label}
                  <div
                    style={{
                      position: 'absolute',
                      top: '100%',
                      left: '50%',
                      transform: 'translateX(-50%)',
                      width: 0,
                      height: 0,
                      borderLeft: '5px solid transparent',
                      borderRight: '5px solid transparent',
                      borderTop: `5px solid ${colors.isDark ? '#090d16' : '#0f172a'}`,
                    }}
                  />
                </div>
              )}

              <Link
                href={item.href}
                id={`bottom-dock-btn-${item.id}`}
                className="bottom-dock-btn"
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  width: '40px',
                  height: '40px',
                  borderRadius: '9999px',
                  background: active
                    ? (colors.isDark ? 'rgba(232, 125, 179, 0.22)' : 'rgba(148, 109, 240, 0.14)')
                    : isHovered
                    ? (colors.isDark ? 'rgba(255, 255, 255, 0.08)' : 'rgba(0, 0, 0, 0.05)')
                    : 'transparent',
                  border: active
                    ? `1px solid ${colors.primary}77`
                    : '1px solid transparent',
                  color: active
                    ? colors.primary
                    : isHovered
                    ? colors.textPrimary
                    : colors.textMuted,
                  textDecoration: 'none',
                  transform: isHovered ? 'scale(1.08)' : 'scale(1)',
                  transition: 'all 0.15s ease',
                  cursor: 'pointer',
                }}
              >
                <Icon
                  size={18}
                  style={{
                    fill: active && item.id === 'favorites' ? colors.primary : 'none',
                  }}
                />
              </Link>
            </div>
          );
        })}
      </nav>

      {/* ── Trending & Templates Quick Button (Pro Mode Only) ── */}
      {appMode === 'pro' && (
      <div
        style={{
          position: 'relative',
          display: 'flex',
          alignItems: 'center',
        }}
        onMouseEnter={() => setTrendingHovered(true)}
        onMouseLeave={() => setTrendingHovered(false)}
      >
        {trendingHovered && (
          <div
            style={{
              position: 'absolute',
              bottom: 'calc(100% + 10px)',
              left: '50%',
              transform: 'translateX(-50%)',
              background: colors.isDark ? '#090d16' : '#0f172a',
              color: '#ffffff',
              padding: '5px 12px',
              borderRadius: '8px',
              fontSize: '11.5px',
              fontWeight: 700,
              whiteSpace: 'nowrap',
              boxShadow: '0 6px 20px rgba(0, 0, 0, 0.35)',
              border: `1px solid ${colors.border}`,
              pointerEvents: 'none',
              zIndex: 60,
            }}
          >
            🔥 Trending Templates
            <div
              style={{
                position: 'absolute',
                top: '100%',
                left: '50%',
                transform: 'translateX(-50%)',
                width: 0,
                height: 0,
                borderLeft: '5px solid transparent',
                borderRight: '5px solid transparent',
                borderTop: `5px solid ${colors.isDark ? '#090d16' : '#0f172a'}`,
              }}
            />
          </div>
        )}

        <button
          id="bottom-dock-btn-trending"
          onClick={openTrending}
          title="Trending Styles & Templates"
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            width: '42px',
            height: '42px',
            borderRadius: '50%',
            background: colors.glassSurface || (colors.isDark ? 'rgba(80, 80, 80, 0.55)' : 'rgba(255, 255, 255, 0.82)'),
            backdropFilter: 'blur(25px)',
            WebkitBackdropFilter: 'blur(25px)',
            border: `1px solid ${colors.glassBorder || 'rgba(255, 255, 255, 0.14)'}`,
            color: colors.textMuted,
            cursor: 'pointer',
            transition: 'all 0.15s ease',
          }}
          onMouseEnter={(e) => {
            (e.currentTarget as HTMLButtonElement).style.transform = 'scale(1.08)';
            (e.currentTarget as HTMLButtonElement).style.color = colors.primary;
          }}
          onMouseLeave={(e) => {
            (e.currentTarget as HTMLButtonElement).style.transform = 'scale(1)';
            (e.currentTarget as HTMLButtonElement).style.color = colors.textMuted;
          }}
        >
          <NavTrendingIcon size={19} />
        </button>
      </div>
      )}

      {/* ── 2. Separated Generate Image Action Container (Pro Mode Only) ── */}
      {appMode === 'pro' && (
      <div
        style={{
          position: 'relative',
          display: 'flex',
          alignItems: 'center',
        }}
        onMouseEnter={() => setGenerateHovered(true)}
        onMouseLeave={() => setGenerateHovered(false)}
      >
        {/* Tooltip */}
        {generateHovered && (
          <div
            style={{
              position: 'absolute',
              bottom: 'calc(100% + 10px)',
              left: '50%',
              transform: 'translateX(-50%)',
              background: colors.isDark ? '#090d16' : '#0f172a',
              color: '#ffffff',
              padding: '5px 12px',
              borderRadius: '8px',
              fontSize: '11.5px',
              fontWeight: 600,
              whiteSpace: 'nowrap',
              boxShadow: '0 6px 20px rgba(0, 0, 0, 0.4)',
              border: '1px solid rgba(255, 255, 255, 0.15)',
              pointerEvents: 'none',
              zIndex: 60,
            }}
          >
            Generate Image
            <div
              style={{
                position: 'absolute',
                top: '100%',
                left: '50%',
                transform: 'translateX(-50%)',
                width: 0,
                height: 0,
                borderLeft: '5px solid transparent',
                borderRight: '5px solid transparent',
                borderTop: `5px solid ${colors.isDark ? '#090d16' : '#0f172a'}`,
              }}
            />
          </div>
        )}

        <Link
          href="/studio"
          id="bottom-dock-btn-generate"
          className="bottom-dock-generate"
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            height: '42px',
            padding: '0 18px',
            borderRadius: '38px',
            background: 'var(--grad-ai-cosmic, linear-gradient(90deg, #946DF0 0%, #E87DB3 53.6%, #F3B178 100%))',
            color: '#000000',
            textDecoration: 'none',
            fontSize: '13px',
            fontWeight: 600,
            boxShadow: isStudioActive
              ? '0 0 28px rgba(232, 125, 179, 0.55)'
              : '0 6px 22px rgba(148, 109, 240, 0.35)',
            border: 'none',
            transform: generateHovered ? 'scale(1.05)' : 'scale(1)',
            transition: 'transform 0.15s ease, box-shadow 0.15s ease',
            cursor: 'pointer',
          }}
        >
          <CraftSparkleIcon size={18} />
          <span className="bottom-dock-generate-label">{t('generate')}</span>
        </Link>
      </div>
      )}
    </div>
  );
}
