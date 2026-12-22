'use client';

import React, { useRef, useState } from 'react';
import { Film, Upload, Download, Loader2 } from 'lucide-react';
import { BackButton } from '@/components/ui/BackButton';
import { toolsApi } from '@/lib/api/toolsApi';

/**
 * Basic Mode Create Video (§3.2 & §4.4.1):
 * Renders photo + text layers onto a transparent HTML5 <canvas> PNG and
 * composites with the template .mp4 server-side via POST /api/v1/tools/compose-video.
 */
export default function BasicVideoComposePage() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [videoFile, setVideoFile] = useState<File | null>(null);
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [overlayText, setOverlayText] = useState('');
  const [isComposing, setIsComposing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [outputVideoUrl, setOutputVideoUrl] = useState<string | null>(null);

  const buildOverlayPng = async (): Promise<Blob> => {
    const canvas = canvasRef.current || document.createElement('canvas');
    canvas.width = 1080;
    canvas.height = 1920;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas 2D context unavailable');

    ctx.clearRect(0, 0, canvas.width, canvas.height);

    if (photoFile) {
      const imgBitmap = await createImageBitmap(photoFile);
      const targetW = 720;
      const targetH = Math.round((imgBitmap.height / imgBitmap.width) * targetW);
      const x = Math.round((canvas.width - targetW) / 2);
      const y = 320;
      ctx.save();
      ctx.beginPath();
      ctx.roundRect(x, y, targetW, targetH, 32);
      ctx.clip();
      ctx.drawImage(imgBitmap, x, y, targetW, targetH);
      ctx.restore();
      imgBitmap.close();
    }

    if (overlayText.trim()) {
      ctx.font = 'bold 64px Inter, sans-serif';
      ctx.fillStyle = '#FFFFFF';
      ctx.textAlign = 'center';
      ctx.shadowColor = 'rgba(0, 0, 0, 0.75)';
      ctx.shadowBlur = 16;
      ctx.fillText(overlayText.trim(), canvas.width / 2, 1520, 960);
    }

    return new Promise<Blob>((resolve, reject) => {
      canvas.toBlob((blob) => {
        if (blob) resolve(blob);
        else reject(new Error('Could not export overlay PNG'));
      }, 'image/png');
    });
  };

  const handleCompose = async () => {
    if (!videoFile) {
      setError('Please select a template MP4 video.');
      return;
    }
    setError(null);
    setIsComposing(true);
    try {
      const overlayPng = await buildOverlayPng();
      const { url } = await toolsApi.composeVideo({
        video: videoFile,
        overlay: overlayPng,
        filename: videoFile.name,
      });
      if (outputVideoUrl) URL.revokeObjectURL(outputVideoUrl);
      setOutputVideoUrl(url);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Video composition failed');
    } finally {
      setIsComposing(false);
    }
  };

  return (
    <div style={{ minHeight: '100vh', background: '#0A0A0C', color: '#FFFFFF', padding: '24px 20px' }}>
      <div style={{ maxWidth: '720px', margin: '0 auto' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '14px', marginBottom: '24px' }}>
          <BackButton />
          <div>
            <h1 style={{ margin: 0, fontSize: '22px', fontWeight: 700 }}>Create Video (Basic Mode)</h1>
            <p style={{ margin: '2px 0 0', fontSize: '13px', color: '#9CA3AF' }}>
              Server-side FFmpeg composition via Oracle Gateway
            </p>
          </div>
        </div>

        <div
          style={{
            background: 'rgba(255, 255, 255, 0.04)',
            border: '1px solid rgba(255, 255, 255, 0.1)',
            borderRadius: '24px',
            padding: '24px',
            display: 'flex',
            flexDirection: 'column',
            gap: '16px',
          }}
        >
          <label style={{ display: 'flex', flexDirection: 'column', gap: '6px', fontSize: '13px', color: '#D1D5DB' }}>
            <span>Template Video (.mp4)</span>
            <input
              type="file"
              accept="video/mp4"
              onChange={(e) => setVideoFile(e.target.files?.[0] ?? null)}
              style={{ color: '#FFFFFF' }}
            />
          </label>

          <label style={{ display: 'flex', flexDirection: 'column', gap: '6px', fontSize: '13px', color: '#D1D5DB' }}>
            <span>Overlay Photo (optional)</span>
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={(e) => setPhotoFile(e.target.files?.[0] ?? null)}
              style={{ color: '#FFFFFF' }}
            />
          </label>

          <label style={{ display: 'flex', flexDirection: 'column', gap: '6px', fontSize: '13px', color: '#D1D5DB' }}>
            <span>Overlay Text</span>
            <input
              type="text"
              value={overlayText}
              onChange={(e) => setOverlayText(e.target.value)}
              placeholder="Add caption or title..."
              style={{
                padding: '12px 14px',
                borderRadius: '14px',
                border: '1px solid rgba(255, 255, 255, 0.14)',
                background: 'rgba(255, 255, 255, 0.05)',
                color: '#FFFFFF',
                fontSize: '14px',
              }}
            />
          </label>

          <canvas ref={canvasRef} style={{ display: 'none' }} />

          {error && (
            <div
              style={{
                padding: '12px 14px',
                borderRadius: '12px',
                background: 'rgba(239, 68, 68, 0.12)',
                border: '1px solid rgba(239, 68, 68, 0.3)',
                color: '#FCA5A5',
                fontSize: '13px',
              }}
            >
              {error}
            </div>
          )}

          <button
            type="button"
            disabled={isComposing}
            onClick={handleCompose}
            style={{
              height: '48px',
              borderRadius: '9999px',
              border: 'none',
              background: 'linear-gradient(90deg, #946DF0 0%, #E87DB3 54%, #F3B178 100%)',
              color: '#000000',
              fontSize: '15px',
              fontWeight: 700,
              cursor: isComposing ? 'not-allowed' : 'pointer',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '8px',
              opacity: isComposing ? 0.7 : 1,
            }}
          >
            {isComposing ? <Loader2 size={18} className="animate-spin" /> : <Film size={18} />}
            <span>{isComposing ? 'Composing Video...' : 'Compose Video'}</span>
          </button>

          {outputVideoUrl && (
            <div style={{ marginTop: '8px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <video
                src={outputVideoUrl}
                controls
                style={{ width: '100%', maxHeight: '420px', borderRadius: '16px', background: '#000' }}
              />
              <a
                href={outputVideoUrl}
                download="craftai-video.mp4"
                style={{
                  height: '44px',
                  borderRadius: '9999px',
                  border: '1px solid rgba(255,255,255,0.16)',
                  background: 'rgba(255,255,255,0.08)',
                  color: '#FFFFFF',
                  fontSize: '14px',
                  fontWeight: 600,
                  textDecoration: 'none',
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '8px',
                }}
              >
                <Download size={16} />
                <span>Download MP4</span>
              </a>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
