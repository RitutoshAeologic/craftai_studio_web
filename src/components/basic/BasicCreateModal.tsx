'use client';

import React, { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  X,
  Upload,
  Camera,
  Sparkles,
  Film,
  Image as ImageIcon,
  Download,
  Loader2,
  Trash2,
  RefreshCw,
} from 'lucide-react';
import { type PublicTemplateItem } from '@/lib/supabase/db';
import { createClient } from '@/lib/supabase/client';
import { uploadReferenceDataUri } from '@/lib/api/backend-client';
import { toolsApi } from '@/lib/api/toolsApi';
import { saveGeneration } from '@/lib/supabase/db';
import { useUser } from '@/context/UserContext';
import { useTheme } from '@/context/ThemeContext';
import { useDrawer } from '@/context/DrawerContext';
import { ThemeLoader } from '@/components/ui/ThemeLoader';
import { toFriendlyErrorMessage } from '@/lib/utils/friendlyError';
import { GuestAuthGateModal, useGuestAuthGate } from '@/components/auth/GuestAuthGate';

interface BasicCreateModalProps {
  template: PublicTemplateItem;
  initialTab?: 'image' | 'video';
  onClose: () => void;
}

export function BasicCreateModal({
  template,
  initialTab = 'image',
  onClose,
}: BasicCreateModalProps) {
  const router = useRouter();
  const { colors: S } = useTheme();
  const { user, profile } = useUser();
  const { gateOpen, actionLabel, requireAuth, closeGate } = useGuestAuthGate();
  const hasVideoTemplate = Boolean(template.preview_video_url);
  const [activeTab, setActiveTab] = useState<'image' | 'video'>(
    initialTab === 'video' && hasVideoTemplate ? 'video' : 'image'
  );

  const [photoDataUrl, setPhotoDataUrl] = useState<string | null>(null);
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [overlayText, setOverlayText] = useState<string>(template.default_overlay_text || '');
  const [isProcessing, setIsProcessing] = useState(false);
  const { setGlobalProcessing } = useDrawer();

  useEffect(() => {
    setGlobalProcessing(isProcessing);
    return () => setGlobalProcessing(false);
  }, [isProcessing, setGlobalProcessing]);
  const [statusNote, setStatusNote] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [outputImageUrl, setOutputImageUrl] = useState<string | null>(null);
  const [outputVideoUrl, setOutputVideoUrl] = useState<string | null>(null);
  const [previewVideoFailed, setPreviewVideoFailed] = useState(false);
  const [isWebcamActive, setIsWebcamActive] = useState(false);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const stopWebcam = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    setIsWebcamActive(false);
  };

  useEffect(() => {
    if (!isWebcamActive || !streamRef.current || !videoRef.current) return;
    const videoEl = videoRef.current;
    videoEl.srcObject = streamRef.current;
    videoEl.play().catch(() => {});
  }, [isWebcamActive]);

  useEffect(() => {
    return () => {
      stopWebcam();
    };
  }, []);

  const startWebcam = async () => {
    if (!requireAuth('take a photo for templates')) return;
    setError(null);
    try {
      if (typeof window !== 'undefined' && !window.isSecureContext) {
        setError('Camera requires HTTPS or localhost. Please upload a photo instead.');
        return;
      }
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        setError('Camera is not supported in this browser. Please upload a photo instead.');
        return;
      }
      let stream: MediaStream;
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: { ideal: 'user' }, width: { ideal: 1280 }, height: { ideal: 720 } },
          audio: false,
        });
      } catch (constraintErr: any) {
        if (
          constraintErr?.name === 'OverconstrainedError' ||
          constraintErr?.name === 'ConstraintNotSatisfiedError'
        ) {
          stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
        } else {
          throw constraintErr;
        }
      }
      streamRef.current = stream;
      setIsWebcamActive(true);
    } catch (err: any) {
      const name = String(err?.name || '');
      if (name === 'NotAllowedError' || name === 'PermissionDeniedError') {
        setError('Camera permission denied. Please allow camera access in browser & OS settings, or upload a photo.');
      } else if (name === 'NotFoundError' || name === 'DevicesNotFoundError') {
        setError('No camera found on this device. Please upload a photo instead.');
      } else if (name === 'NotReadableError' || name === 'TrackStartError') {
        setError('Camera is busy in another app. Close it and try again, or upload a photo.');
      } else {
        setError('Unable to start camera. Please upload a photo instead.');
      }
      stopWebcam();
    }
  };

  const captureWebcamPhoto = () => {
    const video = videoRef.current;
    if (!video || video.readyState < 2 || video.videoWidth === 0) {
      setError('Camera is still warming up. Please wait a moment and try again.');
      return;
    }
    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.translate(canvas.width, 0);
    ctx.scale(-1, 1);
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    const dataUrl = canvas.toDataURL('image/jpeg', 0.92);
    setError(null);
    resetOutputs();
    setPhotoDataUrl(dataUrl);
    canvas.toBlob((blob) => {
      if (blob) {
        setPhotoFile(new File([blob], 'selfie.jpg', { type: 'image/jpeg' }));
      }
    }, 'image/jpeg', 0.92);
    stopWebcam();
  };

  useEffect(() => {
    return () => {
      if (outputVideoUrl) URL.revokeObjectURL(outputVideoUrl);
    };
  }, [outputVideoUrl]);

  useEffect(() => {
    return () => {
      if (outputImageUrl && outputImageUrl.startsWith('blob:')) {
        URL.revokeObjectURL(outputImageUrl);
      }
    };
  }, [outputImageUrl]);

  const handleFileSelect = (file: File | null) => {
    if (!file) return;
    if (!requireAuth('upload a photo for templates')) return;
    if (!file.type.startsWith('image/')) {
      setError('Please choose a valid photo (JPG, PNG, or WEBP).');
      return;
    }
    if (file.size > 15 * 1024 * 1024) {
      setError('This photo is larger than 15 MB. Please choose a smaller image.');
      return;
    }
    setError(null);
    resetOutputs();
    setPhotoFile(file);
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setPhotoDataUrl(reader.result);
      }
    };
    reader.onerror = () => {
      setError('Could not read this photo. Please try another image.');
    };
    reader.readAsDataURL(file);
  };

  const buildOverlayPng = async (width: number, height: number, includeBackdrop: boolean): Promise<Blob> => {
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas 2D context unavailable');

    ctx.clearRect(0, 0, width, height);

    if (includeBackdrop) {
      const bgImg = new Image();
      bgImg.crossOrigin = 'anonymous';
      await new Promise<void>((resolve, reject) => {
        bgImg.onload = () => resolve();
        bgImg.onerror = () => reject(new Error('Failed to load template background'));
        bgImg.src = template.preview_image_url;
      });
      const scale = Math.max(width / bgImg.width, height / bgImg.height);
      const dw = bgImg.width * scale;
      const dh = bgImg.height * scale;
      ctx.drawImage(bgImg, (width - dw) / 2, (height - dh) / 2, dw, dh);
    }

    if (photoFile) {
      const bitmap = await createImageBitmap(photoFile);
      const avatarSize = Math.round(width * 0.34);
      const cx = Math.round(width * 0.25);
      const cy = Math.round(height * 0.68);
      const radius = avatarSize / 2;

      ctx.save();
      ctx.beginPath();
      ctx.arc(cx, cy, radius + 6, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.92)';
      ctx.fill();

      ctx.beginPath();
      ctx.arc(cx, cy, radius, 0, Math.PI * 2);
      ctx.clip();

      const cropScale = Math.max(avatarSize / bitmap.width, avatarSize / bitmap.height);
      const bw = bitmap.width * cropScale;
      const bh = bitmap.height * cropScale;
      ctx.drawImage(bitmap, cx - bw / 2, cy - bh / 2, bw, bh);
      ctx.restore();
      bitmap.close();
    }

    if (overlayText.trim()) {
      ctx.save();
      ctx.font = `italic bold ${Math.round(width * 0.075)}px Inter, sans-serif`;
      ctx.fillStyle = '#FFFFFF';
      ctx.textAlign = 'center';
      ctx.shadowColor = 'rgba(0, 0, 0, 0.85)';
      ctx.shadowBlur = 18;
      ctx.fillText(overlayText.trim(), width / 2, Math.round(height * 0.48), width * 0.86);
      ctx.restore();
    }

    return new Promise<Blob>((resolve, reject) => {
      canvas.toBlob((blob) => {
        if (blob) resolve(blob);
        else reject(new Error('Could not render image'));
      }, 'image/png');
    });
  };

  const verifyActiveUser = async (): Promise<boolean> => {
    try {
      const supabase = createClient();
      if (!supabase) return true;
      const { data, error } = await supabase.auth.getUser();
      if (error) {
        const status = (error as { status?: number })?.status;
        const msg = (error.message || '').toLowerCase();
        const isInvalid =
          status === 401 ||
          status === 403 ||
          msg.includes('does not exist') ||
          msg.includes('user_not_found') ||
          msg.includes('invalid') ||
          msg.includes('jwt');
        if (isInvalid) {
          window.dispatchEvent(new CustomEvent('craftai_session_expired'));
          onClose();
          return false;
        }
        return true;
      }
      if (!data?.user) {
        window.dispatchEvent(new CustomEvent('craftai_session_expired'));
        onClose();
        return false;
      }
      return true;
    } catch {
      return true;
    }
  };

  const handleCreateImage = async () => {
    if (!requireAuth('create with templates')) return;
    if (!(await verifyActiveUser())) return;
    setError(null);
    setIsProcessing(true);
    try {
      if (template.render_mode === 'local_compose') {
        setStatusNote('Composing image...');
        const blob = await buildOverlayPng(1080, 1350, true);
        const url = URL.createObjectURL(blob);
        if (outputImageUrl && outputImageUrl.startsWith('blob:')) {
          URL.revokeObjectURL(outputImageUrl);
        }
        setOutputImageUrl(url);
        if (user?.id) {
          saveGeneration(
            {
              prompt: overlayText.trim() || template.title,
              image_url: url,
              model: 'Basic Template',
              aspect_ratio: '4:5',
              user_id: user.id,
              user_email: profile.email,
              type: 'BASIC_IMAGE',
              credits_deducted: 0,
              is_download_unlocked: true,
            },
            user.id
          ).catch((e) => console.warn('[BasicCreate] Library save notice:', e));
        }
      } else {
        if (!photoDataUrl) {
          setError('Please upload your photo first for this AI template.');
          setIsProcessing(false);
          return;
        }
        setStatusNote('Uploading photo & preparing AI studio...');
        let refUrl = '';
        try {
          refUrl = (await uploadReferenceDataUri(photoDataUrl)) || '';
        } catch {
          refUrl = '';
        }
        if (!refUrl) {
          setError('Could not upload your photo right now. Please try again.');
          setIsProcessing(false);
          setStatusNote(null);
          return;
        }
        const params = new URLSearchParams({
          prompt: template.tagline || template.title,
          templateId: template.id,
          source: 'basic',
        });
        if (refUrl) params.set('refUrl', refUrl);
        onClose();
        router.push(`/studio?${params.toString()}`);
      }
    } catch (err) {
      setError(toFriendlyErrorMessage(err, 'Could not create your image right now. Please try again.'));
    } finally {
      setIsProcessing(false);
      setStatusNote(null);
    }
  };

  const handleCreateVideo = async () => {
    if (!requireAuth('create videos with templates')) return;
    if (!(await verifyActiveUser())) return;
    if (!template.preview_video_url) {
      setError('No video template available for this style.');
      return;
    }
    setError(null);
    setIsProcessing(true);
    try {
      setStatusNote('Preparing video template...');
      const videoRes = await fetch(template.preview_video_url);
      if (!videoRes.ok) throw new Error('Could not load template video');
      const videoBlob = await videoRes.blob();

      setStatusNote('Rendering photo & text overlay...');
      const overlayPng = await buildOverlayPng(1080, 1920, false);

      setStatusNote('Composing video on server (FFmpeg)...');
      const { url } = await toolsApi.composeVideo({
        video: videoBlob,
        overlay: overlayPng,
        filename: `${template.slug || 'basic-template'}.mp4`,
      });
      if (outputVideoUrl) URL.revokeObjectURL(outputVideoUrl);
      setOutputVideoUrl(url);
    } catch (err) {
      setError(toFriendlyErrorMessage(err, 'Could not create your video right now. Please try again.'));
    } finally {
      setIsProcessing(false);
      setStatusNote(null);
    }
  };

  const handleDownloadOutput = (url: string, ext: 'png' | 'mp4') => {
    const a = document.createElement('a');
    a.href = url;
    a.download = `${template.slug || 'craftai-basic'}.${ext}`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  const resetOutputs = () => {
    setOutputImageUrl(null);
    if (outputVideoUrl) URL.revokeObjectURL(outputVideoUrl);
    setOutputVideoUrl(null);
    setError(null);
  };

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 90,
        background: 'rgba(0, 0, 0, 0.78)',
        backdropFilter: 'blur(10px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '16px',
      }}
      onClick={() => {
        if (!isProcessing) onClose();
      }}
    >
      <div
        style={{
          width: '100%',
          maxWidth: '820px',
          maxHeight: '92vh',
          overflowY: 'auto',
          borderRadius: '24px',
          background: S.surface,
          border: `1px solid ${S.border}`,
          padding: '20px',
          display: 'flex',
          flexDirection: 'column',
          gap: '16px',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* ── Header & Segmented Switcher ──────────────────────── */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '12px', flexWrap: 'wrap' }}>
          <div>
            <h2 style={{ margin: 0, fontSize: '18px', fontWeight: 700, color: S.textPrimary }}>
              {template.title}
            </h2>
            <p style={{ margin: '2px 0 0', fontSize: '12px', color: S.textSecondary }}>
              {activeTab === 'video'
                ? 'Looping video template with your photo & caption (0 Cr)'
                : `${template.render_mode === 'local_compose' ? 'Instant Compose' : 'AI Creation'} · ${template.credit_cost} Cr`}
            </p>
          </div>

          <div
            style={{
              display: 'inline-flex',
              padding: '4px',
              borderRadius: '9999px',
              background: S.surfaceLight,
              border: `1px solid ${S.border}`,
              gap: '4px',
            }}
          >
            <button
              type="button"
              disabled={isProcessing}
              onClick={() => {
                if (isProcessing) return;
                setActiveTab('image');
                resetOutputs();
              }}
              style={{
                padding: '7px 14px',
                borderRadius: '9999px',
                border: 'none',
                cursor: isProcessing ? 'not-allowed' : 'pointer',
                opacity: isProcessing ? 0.5 : 1,
                fontSize: '12.5px',
                fontWeight: 600,
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                background:
                  activeTab === 'image'
                    ? 'linear-gradient(90deg, #946DF0 0%, #E87DB3 53.6%, #F3B178 100%)'
                    : 'transparent',
                color: activeTab === 'image' ? '#000000' : S.textSecondary,
              }}
            >
              <ImageIcon size={14} />
              <span>Create Image</span>
            </button>

            <button
              type="button"
              disabled={!hasVideoTemplate || isProcessing}
              title={hasVideoTemplate ? 'Create Video with this template' : 'Video not available for this template'}
              onClick={() => {
                if (!hasVideoTemplate || isProcessing) return;
                setActiveTab('video');
                resetOutputs();
              }}
              style={{
                padding: '7px 14px',
                borderRadius: '9999px',
                border: 'none',
                cursor: !hasVideoTemplate || isProcessing ? 'not-allowed' : 'pointer',
                opacity: !hasVideoTemplate ? 0.45 : isProcessing ? 0.5 : 1,
                fontSize: '12.5px',
                fontWeight: 600,
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                background:
                  activeTab === 'video'
                    ? 'linear-gradient(90deg, #946DF0 0%, #E87DB3 53.6%, #F3B178 100%)'
                    : 'transparent',
                color: activeTab === 'video' ? '#000000' : S.textSecondary,
              }}
            >
              <Film size={14} />
              <span>Create Video</span>
            </button>
          </div>

          <button
            type="button"
            disabled={isProcessing}
            onClick={() => {
              if (!isProcessing) onClose();
            }}
            aria-label="Close"
            style={{
              width: '34px',
              height: '34px',
              borderRadius: '50%',
              background: S.surfaceLight,
              border: `1px solid ${S.border}`,
              color: S.textPrimary,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: isProcessing ? 'not-allowed' : 'pointer',
              opacity: isProcessing ? 0.4 : 1,
            }}
          >
            <X size={16} />
          </button>
        </div>

        {/* ── Body: Live Preview + Controls ────────────────────── */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(min(260px, 100%), 1fr))',
            gap: '20px',
            alignItems: 'start',
          }}
        >
          {/* Left: Live Preview / Output */}
          <div
            style={{
              position: 'relative',
              aspectRatio: '4 / 5',
              borderRadius: '18px',
              overflow: 'hidden',
              background: '#050507',
              border: `1px solid ${S.border}`,
            }}
          >
            {isProcessing && (
              <ThemeLoader
                overlay
                size="lg"
                label={statusNote || (activeTab === 'video' ? 'Creating your video...' : 'Creating your image...')}
                sublabel="Please keep this window open while we finish."
              />
            )}
            {activeTab === 'video' && outputVideoUrl ? (
              <video
                src={outputVideoUrl}
                controls
                autoPlay
                loop
                playsInline
                style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
              />
            ) : activeTab === 'image' && outputImageUrl ? (
              <img
                src={outputImageUrl}
                alt="Created Output"
                style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
              />
            ) : activeTab === 'video' && template.preview_video_url && !previewVideoFailed ? (
              <>
                <video
                  src={template.preview_video_url}
                  poster={template.preview_image_url}
                  autoPlay
                  loop
                  muted
                  playsInline
                  onError={() => setPreviewVideoFailed(true)}
                  style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
                />
                {overlayText.trim() && (
                  <div
                    style={{
                      position: 'absolute',
                      top: '46%',
                      left: '8%',
                      right: '8%',
                      textAlign: 'center',
                      color: '#FFFFFF',
                      fontSize: '24px',
                      fontWeight: 800,
                      fontStyle: 'italic',
                      textShadow: '0 2px 12px rgba(0,0,0,0.85)',
                      pointerEvents: 'none',
                    }}
                  >
                    {overlayText}
                  </div>
                )}
                {photoDataUrl && (
                  <img
                    src={photoDataUrl}
                    alt="Your Photo"
                    style={{
                      position: 'absolute',
                      bottom: '16%',
                      left: '10%',
                      width: '32%',
                      aspectRatio: '1 / 1',
                      borderRadius: '50%',
                      objectFit: 'cover',
                      border: '3px solid rgba(255,255,255,0.92)',
                      boxShadow: '0 8px 20px rgba(0,0,0,0.5)',
                    }}
                  />
                )}
              </>
            ) : (
              <>
                <img
                  src={template.preview_image_url}
                  alt={template.title}
                  style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
                />
                {overlayText.trim() && (
                  <div
                    style={{
                      position: 'absolute',
                      top: '46%',
                      left: '8%',
                      right: '8%',
                      textAlign: 'center',
                      color: '#FFFFFF',
                      fontSize: '24px',
                      fontWeight: 800,
                      fontStyle: 'italic',
                      textShadow: '0 2px 12px rgba(0,0,0,0.85)',
                      pointerEvents: 'none',
                    }}
                  >
                    {overlayText}
                  </div>
                )}
                {photoDataUrl && (
                  <img
                    src={photoDataUrl}
                    alt="Your Photo"
                    style={{
                      position: 'absolute',
                      bottom: '16%',
                      left: '10%',
                      width: '32%',
                      aspectRatio: '1 / 1',
                      borderRadius: '50%',
                      objectFit: 'cover',
                      border: '3px solid rgba(255,255,255,0.92)',
                      boxShadow: '0 8px 20px rgba(0,0,0,0.5)',
                    }}
                  />
                )}
              </>
            )}
          </div>

          {/* Right: Photo & Caption Controls */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              style={{ display: 'none' }}
              onChange={(e) => {
                const file = e.target.files?.[0] ?? null;
                e.target.value = '';
                handleFileSelect(file);
              }}
            />

            <div>
              <div style={{ fontSize: '13px', fontWeight: 600, color: S.textPrimary, marginBottom: '8px' }}>
                Your Photo
              </div>
              {isWebcamActive && (
                <div
                  style={{
                    marginBottom: '10px',
                    borderRadius: '14px',
                    overflow: 'hidden',
                    background: '#000',
                    border: `1px solid ${S.primary}`,
                    position: 'relative',
                    aspectRatio: '4 / 3',
                  }}
                >
                  <video
                    ref={videoRef}
                    autoPlay
                    playsInline
                    muted
                    style={{ width: '100%', height: '100%', objectFit: 'cover', transform: 'scaleX(-1)' }}
                  />
                  <div style={{ position: 'absolute', bottom: '10px', left: '10px', right: '10px', display: 'flex', gap: '8px' }}>
                    <button
                      type="button"
                      onClick={captureWebcamPhoto}
                      style={{
                        flex: 1,
                        height: '36px',
                        borderRadius: '9999px',
                        border: 'none',
                        background: 'linear-gradient(90deg, #946DF0 0%, #E87DB3 53.6%, #F3B178 100%)',
                        color: '#000000',
                        fontSize: '12.5px',
                        fontWeight: 700,
                        cursor: 'pointer',
                      }}
                    >
                      Capture Photo
                    </button>
                    <button
                      type="button"
                      onClick={stopWebcam}
                      style={{
                        height: '36px',
                        padding: '0 14px',
                        borderRadius: '9999px',
                        border: '1px solid rgba(255,255,255,0.2)',
                        background: 'rgba(0,0,0,0.65)',
                        color: '#ffffff',
                        fontSize: '12px',
                        fontWeight: 600,
                        cursor: 'pointer',
                      }}
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              )}
              <div style={{ display: 'flex', gap: '8px' }}>
                <button
                  type="button"
                  disabled={isProcessing}
                  onClick={() => fileInputRef.current?.click()}
                  style={{
                    flex: 1,
                    height: '44px',
                    borderRadius: '12px',
                    background: S.surfaceLight,
                    border: `1px dashed ${S.border}`,
                    color: S.textPrimary,
                    fontSize: '13px',
                    fontWeight: 600,
                    cursor: isProcessing ? 'not-allowed' : 'pointer',
                    opacity: isProcessing ? 0.5 : 1,
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '8px',
                  }}
                >
                  <Upload size={15} />
                  <span>{photoFile ? photoFile.name : 'Upload Photo'}</span>
                </button>
                <button
                  type="button"
                  disabled={isProcessing}
                  onClick={isWebcamActive ? stopWebcam : startWebcam}
                  title="Use Camera"
                  style={{
                    height: '44px',
                    padding: '0 14px',
                    borderRadius: '12px',
                    background: S.surfaceLight,
                    border: `1px solid ${S.border}`,
                    color: S.textPrimary,
                    fontSize: '13px',
                    fontWeight: 600,
                    cursor: isProcessing ? 'not-allowed' : 'pointer',
                    opacity: isProcessing ? 0.5 : 1,
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '6px',
                  }}
                >
                  <Camera size={15} />
                  <span>Camera</span>
                </button>
                {photoDataUrl && (
                  <button
                    type="button"
                    disabled={isProcessing}
                    onClick={() => {
                      if (isProcessing) return;
                      resetOutputs();
                      setPhotoDataUrl(null);
                      setPhotoFile(null);
                    }}
                    title="Remove Photo"
                    style={{
                      width: '44px',
                      height: '44px',
                      borderRadius: '12px',
                      background: 'rgba(239, 68, 68, 0.12)',
                      border: '1px solid rgba(239, 68, 68, 0.35)',
                      color: '#ef4444',
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      cursor: isProcessing ? 'not-allowed' : 'pointer',
                      opacity: isProcessing ? 0.4 : 1,
                    }}
                  >
                    <Trash2 size={16} />
                  </button>
                )}
              </div>
            </div>

            <div>
              <label
                htmlFor="basic-overlay-text-input"
                style={{ display: 'block', fontSize: '13px', fontWeight: 600, color: S.textPrimary, marginBottom: '8px' }}
              >
                Overlay Text
              </label>
              <input
                id="basic-overlay-text-input"
                type="text"
                disabled={isProcessing}
                value={overlayText}
                onChange={(e) => {
                  setOverlayText(e.target.value);
                  if (outputImageUrl || outputVideoUrl) resetOutputs();
                }}
                placeholder="Add caption or blessing..."
                style={{
                  width: '100%',
                  height: '42px',
                  padding: '0 14px',
                  borderRadius: '12px',
                  background: S.surfaceLight,
                  border: `1px solid ${S.border}`,
                  color: S.textPrimary,
                  fontSize: '13.5px',
                  outline: 'none',
                  boxSizing: 'border-box',
                  opacity: isProcessing ? 0.6 : 1,
                }}
              />
            </div>

            {error && (
              <div
                style={{
                  padding: '10px 12px',
                  borderRadius: '12px',
                  background: 'rgba(239, 68, 68, 0.12)',
                  border: '1px solid rgba(239, 68, 68, 0.3)',
                  color: '#FCA5A5',
                  fontSize: '12.5px',
                }}
              >
                {error}
              </div>
            )}

            {(activeTab === 'image' && outputImageUrl) || (activeTab === 'video' && outputVideoUrl) ? (
              <div style={{ display: 'flex', gap: '10px' }}>
                <button
                  type="button"
                  onClick={() =>
                    handleDownloadOutput(
                      activeTab === 'video' ? outputVideoUrl! : outputImageUrl!,
                      activeTab === 'video' ? 'mp4' : 'png'
                    )
                  }
                  style={{
                    flex: 1,
                    height: '44px',
                    borderRadius: '9999px',
                    border: 'none',
                    background: 'linear-gradient(90deg, #946DF0 0%, #E87DB3 53.6%, #F3B178 100%)',
                    color: '#000000',
                    fontSize: '13.5px',
                    fontWeight: 700,
                    cursor: 'pointer',
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '8px',
                  }}
                >
                  <Download size={16} />
                  <span>Download {activeTab === 'video' ? 'Video' : 'Image'}</span>
                </button>
                <button
                  type="button"
                  onClick={resetOutputs}
                  style={{
                    height: '44px',
                    padding: '0 16px',
                    borderRadius: '9999px',
                    background: S.surfaceLight,
                    border: `1px solid ${S.border}`,
                    color: S.textPrimary,
                    fontSize: '13px',
                    fontWeight: 600,
                    cursor: 'pointer',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '6px',
                  }}
                >
                  <RefreshCw size={14} />
                  <span>Edit</span>
                </button>
              </div>
            ) : (
              <button
                type="button"
                disabled={isProcessing}
                onClick={activeTab === 'video' ? handleCreateVideo : handleCreateImage}
                style={{
                  width: '100%',
                  height: '46px',
                  borderRadius: '9999px',
                  border: 'none',
                  background: 'linear-gradient(90deg, #946DF0 0%, #E87DB3 53.6%, #F3B178 100%)',
                  color: '#000000',
                  fontSize: '14px',
                  fontWeight: 700,
                  cursor: isProcessing ? 'wait' : 'pointer',
                  opacity: isProcessing ? 0.75 : 1,
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '8px',
                }}
              >
                {isProcessing ? (
                  <span>{activeTab === 'video' ? 'Creating Video...' : 'Creating Image...'}</span>
                ) : activeTab === 'video' ? (
                  <>
                    <Film size={16} />
                    <span>Create Video · 0 Cr</span>
                  </>
                ) : (
                  <>
                    <Sparkles size={16} />
                    <span>Create Image · {template.render_mode === 'local_compose' ? '0' : template.credit_cost} Cr</span>
                  </>
                )}
              </button>
            )}
          </div>
        </div>
      </div>

      <GuestAuthGateModal
        open={gateOpen}
        actionLabel={actionLabel}
        onClose={closeGate}
      />
    </div>
  );
}
