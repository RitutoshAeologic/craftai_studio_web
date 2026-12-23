'use client';

import React, { useEffect, useState } from 'react';
import { Film, Sparkles } from 'lucide-react';
import { BackButton } from '@/components/ui/BackButton';
import { fetchPublicTemplates, type PublicTemplateItem } from '@/lib/supabase/db';
import { BasicCreateModal } from '@/components/basic/BasicCreateModal';
import { ThemeLoader } from '@/components/ui/ThemeLoader';
import { useTheme } from '@/context/ThemeContext';

/**
 * Basic Mode Create Video Gallery:
 * Loads Basic Mode video-enabled templates (e.g. Jai Hanuman) from `v_public_templates`
 * and opens BasicCreateModal directly on the `Create Video` tab (Mobile BasicCreateScreen parity).
 */
export default function BasicVideoComposePage() {
  const { colors: S } = useTheme();
  const [templates, setTemplates] = useState<PublicTemplateItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedTemplate, setSelectedTemplate] = useState<PublicTemplateItem | null>(null);
  const [failedVideos, setFailedVideos] = useState<Record<string, boolean>>({});

  useEffect(() => {
    let active = true;
    fetchPublicTemplates('basic')
      .then((items) => {
        if (!active) return;
        const videoTemplates = items.filter((t) => Boolean(t.preview_video_url));
        setTemplates(videoTemplates.length > 0 ? videoTemplates : items);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  return (
    <div style={{ minHeight: '100%', background: S.background, color: S.textPrimary, padding: '24px clamp(14px, 3vw, 28px)' }}>
      <div style={{ maxWidth: '1040px', margin: '0 auto' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '14px', marginBottom: '24px' }}>
          <BackButton />
          <div>
            <h1 style={{ margin: 0, fontSize: '20px', fontWeight: 700, color: S.textPrimary }}>
              Create Video (Basic Mode)
            </h1>
            <p style={{ margin: '2px 0 0', fontSize: '13px', color: S.textSecondary }}>
              Pick a video template, add your photo &amp; blessing text, and compose in seconds (0 Cr)
            </p>
          </div>
        </div>

        {loading ? (
          <ThemeLoader size="lg" label="Loading video templates..." sublabel="Preparing Basic Mode video styles" />
        ) : templates.length === 0 ? (
          <div style={{ color: S.textSecondary, fontSize: '13px', padding: '40px 0', textAlign: 'center' }}>
            No Basic Mode video templates available right now.
          </div>
        ) : (
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))',
              gap: '18px',
            }}
          >
            {templates.map((tpl) => (
              <div
                key={tpl.id}
                style={{
                  borderRadius: '18px',
                  overflow: 'hidden',
                  background: S.surface,
                  border: `1px solid ${S.border}`,
                  display: 'flex',
                  flexDirection: 'column',
                }}
              >
                <div style={{ position: 'relative', aspectRatio: '4 / 5', background: '#050507' }}>
                  {tpl.preview_video_url && !failedVideos[tpl.id] ? (
                    <video
                      src={tpl.preview_video_url}
                      poster={tpl.preview_image_url}
                      autoPlay
                      loop
                      muted
                      playsInline
                      onError={() => setFailedVideos((p) => ({ ...p, [tpl.id]: true }))}
                      style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
                    />
                  ) : (
                    <img
                      src={tpl.preview_image_url}
                      alt={tpl.title}
                      style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
                    />
                  )}
                  <span
                    style={{
                      position: 'absolute',
                      top: '10px',
                      left: '10px',
                      padding: '4px 10px',
                      borderRadius: '9999px',
                      background: 'rgba(15, 23, 42, 0.75)',
                      border: '1px solid rgba(255, 255, 255, 0.18)',
                      color: '#ffffff',
                      fontSize: '11px',
                      fontWeight: 700,
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '5px',
                    }}
                  >
                    <Film size={11} />
                    Video
                  </span>

                  <div
                    style={{
                      position: 'absolute',
                      inset: 'auto 0 0 0',
                      padding: '32px 12px 12px',
                      background: 'linear-gradient(180deg, transparent 0%, rgba(0, 0, 0, 0.85) 100%)',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '8px',
                    }}
                  >
                    <div style={{ fontSize: '14px', fontWeight: 700, color: '#ffffff' }}>{tpl.title}</div>
                    <button
                      type="button"
                      onClick={() => setSelectedTemplate(tpl)}
                      style={{
                        width: '100%',
                        height: '36px',
                        borderRadius: '9999px',
                        border: 'none',
                        background: 'linear-gradient(90deg, #946DF0 0%, #E87DB3 53.6%, #F3B178 100%)',
                        color: '#000000',
                        fontSize: '12.5px',
                        fontWeight: 700,
                        cursor: 'pointer',
                        display: 'inline-flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: '6px',
                      }}
                    >
                      <Sparkles size={13} />
                      <span>Create Video · 0 Cr</span>
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {selectedTemplate && (
        <BasicCreateModal
          template={selectedTemplate}
          initialTab="video"
          onClose={() => setSelectedTemplate(null)}
        />
      )}
    </div>
  );
}
