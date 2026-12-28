'use client';

import React, { useState, useEffect, useMemo } from 'react';
import {
  X,
  Flame,
  Sparkles,
  Zap,
  Search,
  Filter,
  Wand2,
  ArrowRight,
  TrendingUp,
} from 'lucide-react';
import { useDrawer } from '@/context/DrawerContext';
import { useTheme } from '@/context/ThemeContext';
import { fetchArtworks, type Artwork } from '@/lib/supabase/db';
import { TemplatePhotoRemixModal } from './TemplatePhotoRemixModal';

const CATEGORIES = [
  'All',
  'Cyberpunk',
  'Photorealism',
  'Product',
  '3D Render',
  'Anime',
  'Architecture',
  'Fantasy',
];

export function TrendingTemplatesDrawer() {
  const { isTrendingOpen, closeTrending } = useDrawer();
  const { colors: S, appMode } = useTheme();

  const [templates, setTemplates] = useState<Artwork[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [activeTab, setActiveTab] = useState<'trending' | 'templates'>('trending');
  const [selectedTemplateForRemix, setSelectedTemplateForRemix] = useState<Artwork | null>(null);

  // Load artworks for both Trending and Templates tabs
  useEffect(() => {
    if (!isTrendingOpen) return;
    setLoading(true);
    fetchArtworks()
      .then((items) => {
        setTemplates(items);
      })
      .catch((err) => {
        console.warn('Failed to load trending templates:', err);
      })
      .finally(() => {
        setLoading(false);
      });
  }, [isTrendingOpen]);

  // Separate Trending vs Templates so both tabs show distinct items
  const filteredTemplates = useMemo(() => {
    if (activeTab === 'trending') {
      const trending = templates
        .filter((item) => item.is_trending || item.id.startsWith('10000000-'))
        .sort((a, b) => (b.remix_count || 0) - (a.remix_count || 0));
      return trending.length > 0 ? trending : templates;
    }
    const nonTrending = templates.filter(
      (item) => !item.is_trending && !item.id.startsWith('10000000-')
    );
    return nonTrending.length > 0 ? nonTrending : templates;
  }, [templates, activeTab]);

  if (!isTrendingOpen || appMode === "basic") return null;

  return (
    <>
      {/* Backdrop */}
      <div
        onClick={closeTrending}
        style={{
          position: 'fixed',
          inset: 0,
          background: 'rgba(0, 0, 0, 0.7)',
          backdropFilter: 'blur(4px)',
          WebkitBackdropFilter: 'blur(4px)',
          zIndex: 1050,
          transition: 'opacity 0.2s ease',
        }}
      />

      {/* Slide-over Drawer */}
      <aside
        aria-label="Trending Templates Drawer"
        style={{
          position: 'fixed',
          top: 0,
          right: 0,
          bottom: 0,
          width: 'min(720px, 92vw)',
          background: S.surfaceElevated || S.surface,
          borderLeft: `1px solid ${S.borderLight}`,
          boxShadow: '-10px 0 40px rgba(0, 0, 0, 0.5)',
          zIndex: 1060,
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden',
          animation: 'slideInRight 0.25s cubic-bezier(0.16, 1, 0.3, 1)',
        }}
      >
        <style jsx global>{`
          @keyframes slideInRight {
            from {
              transform: translateX(100%);
            }
            to {
              transform: translateX(0);
            }
          }
          @keyframes spin {
            to {
              transform: rotate(360deg);
            }
          }
        `}</style>

        {/* ── Drawer Header ─────────────────────────────────── */}
        <div
          style={{
            padding: '18px 22px',
            borderBottom: `1px solid ${S.borderLight}`,
            background: S.surfaceLight,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <div
              style={{
                width: '38px',
                height: '38px',
                borderRadius: '10px',
                background: 'linear-gradient(135deg, #ef4444 0%, #f59e0b 100%)',
                color: '#ffffff',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                boxShadow: '0 0 14px rgba(239, 68, 68, 0.4)',
              }}
            >
              <Flame size={20} />
            </div>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <h2 style={{ margin: 0, fontSize: '17px', fontWeight: 700, color: S.textPrimary }}>
                  Trending Styles &amp; Templates
                </h2>
                <span
                  style={{
                    fontSize: '11px',
                    fontWeight: 700,
                    padding: '2px 8px',
                    borderRadius: '9999px',
                    background: 'rgba(239, 68, 68, 0.15)',
                    color: '#ef4444',
                    border: '1px solid rgba(239, 68, 68, 0.3)',
                  }}
                >
                  🔥 Popular
                </span>
              </div>
              <p style={{ margin: '2px 0 0', fontSize: '12px', color: S.textSecondary }}>
                Click any template to remix with your photo or use prompt in Studio
              </p>
            </div>
          </div>

          <button
            onClick={closeTrending}
            title="Close Drawer"
            style={{
              width: '34px',
              height: '34px',
              borderRadius: '50%',
              background: 'rgba(255, 255, 255, 0.08)',
              border: `1px solid ${S.borderLight}`,
              color: S.textSecondary,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: 'pointer',
              transition: 'all 0.15s ease',
            }}
            onMouseEnter={(e) => {
              (e.currentTarget as HTMLButtonElement).style.background = 'rgba(255, 255, 255, 0.18)';
              (e.currentTarget as HTMLButtonElement).style.color = '#fff';
            }}
            onMouseLeave={(e) => {
              (e.currentTarget as HTMLButtonElement).style.background = 'rgba(255, 255, 255, 0.08)';
              (e.currentTarget as HTMLButtonElement).style.color = S.textSecondary;
            }}
          >
            <X size={16} />
          </button>
        </div>

        {/* ── Search & Filter Controls ──────────────────────── */}
        <div
          style={{
            padding: '14px 22px 10px',
            borderBottom: `1px solid ${S.borderLight}`,
            display: 'flex',
            flexDirection: 'column',
            gap: '12px',
          }}
        >
          {/* Minimal ChatGPT-style Pill Tabs: Trending | Templates */}
          <div
            role="tablist"
            aria-label="Discovery Mode"
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
            }}
          >
            {(['trending', 'templates'] as const).map((tabKey) => {
              const selected = activeTab === tabKey;
              return (
                <button
                  key={tabKey}
                  role="tab"
                  aria-selected={selected}
                  onClick={() => setActiveTab(tabKey)}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '6px',
                    padding: '6px 14px',
                    borderRadius: '9999px',
                    border: selected ? `1px solid ${S.borderLight}` : '1px solid transparent',
                    cursor: 'pointer',
                    fontSize: '13px',
                    fontWeight: selected ? 700 : 500,
                    background: selected ? S.surfaceLight : 'transparent',
                    color: selected ? S.textPrimary : S.textSecondary,
                    transition: 'all 0.15s ease',
                  }}
                >
                  <span>{tabKey === 'trending' ? 'Trending' : 'Templates'}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* ── Grid of Trending Cards ────────────────────────── */}
        <div
          style={{
            flex: 1,
            overflowY: 'auto',
            padding: '18px 22px',
          }}
        >
          {loading ? (
            <div
              style={{
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                height: '300px',
                gap: '12px',
                color: S.textSecondary,
              }}
            >
              <div
                style={{
                  width: '32px',
                  height: '32px',
                  border: '3px solid rgba(232, 125, 179, 0.2)',
                  borderTopColor: '#E87DB3',
                  borderRadius: '50%',
                  animation: 'spin 0.8s linear infinite',
                }}
              />
              <span style={{ fontSize: '13px' }}>Loading trending AI templates...</span>
            </div>
          ) : filteredTemplates.length === 0 ? (
            <div
              style={{
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                height: '300px',
                gap: '8px',
                color: S.textSecondary,
              }}
            >
              <p style={{ margin: 0, fontSize: '14px' }}>No items available right now.</p>
            </div>
          ) : (
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fill, minmax(min(150px, 100%), 1fr))',
                gap: '14px',
              }}
            >
              {filteredTemplates.map((item) => (
                <div
                  key={item.id}
                  onClick={() => setSelectedTemplateForRemix(item)}
                  style={{
                    position: 'relative',
                    borderRadius: '14px',
                    overflow: 'hidden',
                    background: S.surfaceLight,
                    border: `1px solid ${S.borderLight}`,
                    cursor: 'pointer',
                    aspectRatio: '0.78',
                    transition: 'transform 0.2s ease, box-shadow 0.2s ease, border-color 0.2s ease',
                  }}
                  onMouseEnter={(e) => {
                    (e.currentTarget as HTMLDivElement).style.transform = 'translateY(-4px)';
                    (e.currentTarget as HTMLDivElement).style.boxShadow = '0 12px 28px rgba(0, 0, 0, 0.45)';
                    (e.currentTarget as HTMLDivElement).style.borderColor = '#E87DB3';
                  }}
                  onMouseLeave={(e) => {
                    (e.currentTarget as HTMLDivElement).style.transform = 'translateY(0)';
                    (e.currentTarget as HTMLDivElement).style.boxShadow = 'none';
                    (e.currentTarget as HTMLDivElement).style.borderColor = S.borderLight;
                  }}
                >
                  {/* Template Image */}
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={item.image_url || item.fallback_url}
                    alt={item.title}
                    style={{
                      width: '100%',
                      height: '100%',
                      objectFit: 'cover',
                      display: 'block',
                    }}
                  />

                  {/* Gradient Scrim */}
                  <div
                    style={{
                      position: 'absolute',
                      inset: 0,
                      background:
                        'linear-gradient(to top, rgba(0, 0, 0, 0.9) 0%, rgba(0, 0, 0, 0.3) 50%, transparent 100%)',
                    }}
                  />

                  {/* Category Pill (Top Left) */}
                  <div
                    style={{
                      position: 'absolute',
                      top: '8px',
                      left: '8px',
                      padding: '3px 8px',
                      borderRadius: '9999px',
                      background: 'rgba(0, 0, 0, 0.65)',
                      backdropFilter: 'blur(4px)',
                      color: '#ffffff',
                      fontSize: '10px',
                      fontWeight: 700,
                      border: '1px solid rgba(255, 255, 255, 0.2)',
                    }}
                  >
                    {item.category}
                  </div>

                  {/* Model & Remix Pill (Top Right) */}
                  <div
                    style={{
                      position: 'absolute',
                      top: '8px',
                      right: '8px',
                      padding: '3px 7px',
                      borderRadius: '9999px',
                      background: 'rgba(232, 125, 179, 0.15)',
                      backdropFilter: 'blur(4px)',
                      color: '#E87DB3',
                      fontSize: '10px',
                      fontWeight: 700,
                      border: '1px solid rgba(232, 125, 179, 0.3)',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '3px',
                    }}
                  >
                    <Zap size={10} />
                    <span>{item.remix_count ?? 0}</span>
                  </div>

                  {/* Bottom Image Title & Info */}
                  <div
                    style={{
                      position: 'absolute',
                      bottom: '10px',
                      left: '10px',
                      right: '10px',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '4px',
                    }}
                  >
                    {/* Clear Title Clearly Mentioned on the Card */}
                    <div
                      style={{
                        fontSize: '13px',
                        fontWeight: 700,
                        color: '#ffffff',
                        lineHeight: 1.25,
                        textShadow: '0 1px 3px rgba(0, 0, 0, 0.8)',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        display: '-webkit-box',
                        WebkitLineClamp: 2,
                        WebkitBoxOrient: 'vertical',
                      }}
                    >
                      {item.title}
                    </div>

                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        fontSize: '10px',
                        color: 'rgba(255, 255, 255, 0.75)',
                      }}
                    >
                      <span>{item.model}</span>
                      <span
                        style={{
                          color: '#E87DB3',
                          fontWeight: 700,
                          display: 'flex',
                          alignItems: 'center',
                          gap: '2px',
                        }}
                      >
                        Remix <ArrowRight size={10} />
                      </span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </aside>

      {/* Photo Remix Modal when a template is tapped */}
      {selectedTemplateForRemix && (
        <TemplatePhotoRemixModal
          template={selectedTemplateForRemix}
          onClose={() => setSelectedTemplateForRemix(null)}
        />
      )}
    </>
  );
}

