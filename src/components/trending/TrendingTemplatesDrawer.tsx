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
  const { colors: S } = useTheme();

  const [templates, setTemplates] = useState<Artwork[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedTemplateForRemix, setSelectedTemplateForRemix] = useState<Artwork | null>(null);

  // Load trending artworks
  useEffect(() => {
    if (!isTrendingOpen) return;
    setLoading(true);
    fetchArtworks()
      .then((items) => {
        // Prefer is_trending, or items from explore
        const trending = items.filter((item) => item.is_trending || item.id.startsWith('10000000-'));
        setTemplates(trending.length > 0 ? trending : items.slice(0, 12));
      })
      .catch((err) => {
        console.warn('Failed to load trending templates:', err);
      })
      .finally(() => {
        setLoading(false);
      });
  }, [isTrendingOpen]);

  // Filter templates by category and search
  const filteredTemplates = useMemo(() => {
    return templates.filter((item) => {
      const matchCat =
        selectedCategory === 'All' ||
        item.category?.toLowerCase() === selectedCategory.toLowerCase();
      const matchSearch =
        !searchQuery ||
        item.title?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        item.prompt?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        item.tags?.some((t) => t.toLowerCase().includes(searchQuery.toLowerCase()));
      return matchCat && matchSearch;
    });
  }, [templates, selectedCategory, searchQuery]);

  if (!isTrendingOpen) return null;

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
          {/* Search Input */}
          <div
            style={{
              position: 'relative',
              width: '100%',
            }}
          >
            <Search
              size={15}
              style={{
                position: 'absolute',
                left: '12px',
                top: '50%',
                transform: 'translateY(-50%)',
                color: S.textMuted,
              }}
            />
            <input
              type="text"
              placeholder="Search trending styles (e.g. Cyberpunk, Editorial, Fox, Shinkai)..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              style={{
                width: '100%',
                padding: '9px 12px 9px 36px',
                borderRadius: '10px',
                background: S.surfaceLight,
                border: `1px solid ${S.borderLight}`,
                color: S.textPrimary,
                fontSize: '13px',
                outline: 'none',
              }}
            />
          </div>

          {/* Category Chips Bar */}
          <div
            style={{
              display: 'flex',
              gap: '6px',
              overflowX: 'auto',
              paddingBottom: '4px',
            }}
          >
            {CATEGORIES.map((cat) => {
              const active = selectedCategory.toLowerCase() === cat.toLowerCase();
              return (
                <button
                  key={cat}
                  onClick={() => setSelectedCategory(cat)}
                  style={{
                    padding: '5px 12px',
                    borderRadius: '9999px',
                    background: active
                      ? 'linear-gradient(135deg, #00d4ff 0%, #6366f1 100%)'
                      : S.surfaceLight,
                    border: active ? '1px solid transparent' : `1px solid ${S.borderLight}`,
                    color: active ? '#ffffff' : S.textSecondary,
                    fontSize: '12px',
                    fontWeight: active ? 700 : 500,
                    cursor: 'pointer',
                    whiteSpace: 'nowrap',
                    transition: 'all 0.15s ease',
                  }}
                >
                  {cat}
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
                  border: '3px solid rgba(0, 212, 255, 0.2)',
                  borderTopColor: '#00d4ff',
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
              <p style={{ margin: 0, fontSize: '14px' }}>No templates matched your filter.</p>
              <button
                onClick={() => {
                  setSelectedCategory('All');
                  setSearchQuery('');
                }}
                style={{
                  padding: '6px 14px',
                  borderRadius: '8px',
                  background: S.surfaceLight,
                  border: `1px solid ${S.borderLight}`,
                  color: S.primary,
                  fontSize: '12px',
                  cursor: 'pointer',
                }}
              >
                Clear Filters
              </button>
            </div>
          ) : (
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))',
                gap: '16px',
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
                    (e.currentTarget as HTMLDivElement).style.borderColor = '#00d4ff';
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
                      background: 'rgba(0, 212, 255, 0.15)',
                      backdropFilter: 'blur(4px)',
                      color: '#00d4ff',
                      fontSize: '10px',
                      fontWeight: 700,
                      border: '1px solid rgba(0, 212, 255, 0.3)',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '3px',
                    }}
                  >
                    <Zap size={10} />
                    <span>{item.remix_count ?? 120}</span>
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
                          color: '#00d4ff',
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

