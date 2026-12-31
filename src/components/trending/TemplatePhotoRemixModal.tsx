'use client';

import React, { useState, useRef, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import {
  X,
  Camera,
  Upload,
  ShieldCheck,
  Sparkles,
  RefreshCw,
  Zap,
  ArrowRight,
  CheckCircle2,
  AlertCircle,
  Video,
  VideoOff,
} from 'lucide-react';
import { type Artwork } from '@/lib/supabase/db';
import { uploadReferenceDataUri } from '@/lib/api/backend-client';
import { useTheme } from '@/context/ThemeContext';
import { useDrawer } from '@/context/DrawerContext';

interface TemplatePhotoRemixModalProps {
  template: Artwork;
  onClose: () => void;
}

export function TemplatePhotoRemixModal({ template, onClose }: TemplatePhotoRemixModalProps) {
  const router = useRouter();
  const { colors: S } = useTheme();
  const { closeTrending, setGlobalProcessing } = useDrawer();

  const [userPhoto, setUserPhoto] = useState<string | null>(null);
  const [photoName, setPhotoName] = useState<string>('');
  const [isWebcamActive, setIsWebcamActive] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    setGlobalProcessing(isSubmitting);
    return () => setGlobalProcessing(false);
  }, [isSubmitting, setGlobalProcessing]);
  const [dragActive, setDragActive] = useState(false);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Stop camera stream cleanly on unmount or mode exit
  const stopWebcam = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    setIsWebcamActive(false);
  }, []);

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
  }, [stopWebcam]);

  // Start Webcam stream (Mac, Windows, Chrome, Safari, Edge, Firefox compatible)
  const startWebcam = async () => {
    setCameraError(null);
    try {
      if (typeof window !== 'undefined' && !window.isSecureContext) {
        setCameraError('Camera requires HTTPS or localhost. Please upload a photo instead.');
        return;
      }
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        setCameraError('Camera is not supported in this browser. Please upload a photo instead.');
        return;
      }

      let stream: MediaStream;
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: {
            facingMode: { ideal: 'user' },
            width: { ideal: 1280 },
            height: { ideal: 720 },
          },
          audio: false,
        });
      } catch (constraintErr: any) {
        // Fallback for Windows/Mac external webcams that reject ideal/facingMode constraints
        if (
          constraintErr?.name === 'OverconstrainedError' ||
          constraintErr?.name === 'ConstraintNotSatisfiedError'
        ) {
          stream = await navigator.mediaDevices.getUserMedia({
            video: true,
            audio: false,
          });
        } else {
          throw constraintErr;
        }
      }

      streamRef.current = stream;
      setIsWebcamActive(true);
    } catch (err: any) {
      console.warn('Webcam start failed:', err);
      const name = String(err?.name || '');
      const msg = String(err?.message || '').toLowerCase();
      if (name === 'NotAllowedError' || name === 'PermissionDeniedError' || msg.includes('permission')) {
        setCameraError('Camera permission denied. Please allow camera access in your browser & OS settings, or upload a photo.');
      } else if (name === 'NotFoundError' || name === 'DevicesNotFoundError') {
        setCameraError('No camera found on this device. Please upload a photo instead.');
      } else if (name === 'NotReadableError' || name === 'TrackStartError') {
        setCameraError('Camera is busy in another app (e.g. Zoom/Meet). Close it and try again, or upload a photo.');
      } else {
        setCameraError('Unable to start camera. Please upload a photo instead.');
      }
      stopWebcam();
    }
  };

  // Capture frame from webcam
  const capturePhoto = () => {
    if (!videoRef.current || videoRef.current.readyState < 2 || videoRef.current.videoWidth === 0) {
      setCameraError('Camera is still warming up. Please wait a moment and try again.');
      return;
    }
    const video = videoRef.current;
    const canvas = canvasRef.current || document.createElement('canvas');
    canvasRef.current = canvas;

    const width = video.videoWidth || 640;
    const height = video.videoHeight || 480;
    canvas.width = width;
    canvas.height = height;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Flip horizontally for natural selfie mirror
    ctx.translate(width, 0);
    ctx.scale(-1, 1);
    ctx.drawImage(video, 0, 0, width, height);

    const dataUrl = canvas.toDataURL('image/jpeg', 0.92);
    setUserPhoto(dataUrl);
    setPhotoName('Live Selfie Photo');
    stopWebcam();
  };

  // Handle file upload
  const handleFile = (file: File) => {
    if (!file || !file.type.startsWith('image/')) {
      alert('Please select a valid image file (JPG, PNG, WEBP).');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      setUserPhoto(reader.result as string);
      setPhotoName(file.name);
    };
    reader.readAsDataURL(file);
  };

  // Clean prompt logic
  const effectivePrompt =
    template.prompt && !template.prompt.includes('[Secret Recipe Encrypted]')
      ? template.prompt
      : (template.masked_summary || template.title || '').replace(' • [Secret Recipe Encrypted]', '');

  // Proceed to Studio with Subject-Lock
  const handleStartRemix = async () => {
    if (!userPhoto || isSubmitting) return;
    setIsSubmitting(true);

    try {
      let photoUrlToStore = userPhoto;

      // If user photo is a base64 / webcam data: URI, upload via Oracle's upload-reference gateway
      if (userPhoto.startsWith('data:')) {
        const uploadedUrl = await uploadReferenceDataUri(userPhoto, 'face_reference.jpg');
        if (!uploadedUrl) {
          throw new Error('Could not upload your photo. Please try again.');
        }
        photoUrlToStore = uploadedUrl;
      }

      // 1. Persist photo in sessionStorage for Studio consumption
      sessionStorage.setItem('craftai_pending_remix_photo', photoUrlToStore);
      sessionStorage.setItem('craftai_pending_facelock', 'true');
      sessionStorage.setItem('craftai_pending_template_title', template.title);
      sessionStorage.setItem('craftai_pending_remix_prompt_id', template.id);

      // 2. Build prompt with Subject-Lock Face-Lock constraint
      const faceLockPrompt = `DO NOT CHANGE THE HUMAN SUBJECT. HUMAN SUBJECT — ABSOLUTE LOCK. ${effectivePrompt}`;

      // 3. Close modal & trending drawer, then navigate to Studio
      onClose();
      closeTrending();
      router.push(
        `/studio?prompt=${encodeURIComponent(faceLockPrompt)}&autoGen=true&faceLock=true&remixPromptId=${encodeURIComponent(template.id)}&aspectRatio=${encodeURIComponent(template.aspect_ratio || '1:1')}&engine=flux`
      );
    } catch (e: any) {
      console.error('Failed to initiate remix:', e);
      setCameraError(e?.message || 'Could not upload your photo. Please try again.');
      setIsSubmitting(false);
    }
  };

  return (
    <div
      onClick={() => {
        if (!isSubmitting) onClose();
      }}
      className="responsive-modal-backdrop"
      style={{
        position: 'fixed',
        inset: 0,
        background: 'rgba(0, 0, 0, 0.85)',
        backdropFilter: 'blur(10px)',
        WebkitBackdropFilter: 'blur(10px)',
        zIndex: 1100,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 'clamp(12px, 3vw, 24px)',
      }}
    >
      <div
        className="responsive-modal-sheet"
        onClick={(e) => e.stopPropagation()}
        style={{
          background: S.surfaceElevated || S.surface,
          border: `1px solid ${S.borderLight}`,
          borderRadius: '20px',
          width: '100%',
          maxWidth: '920px',
          maxHeight: '90dvh',
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden',
          boxShadow: '0 25px 60px rgba(0, 0, 0, 0.65)',
        }}
      >
        {/* ── Top Header ────────────────────────────────────── */}
        <div
          style={{
            padding: '16px 20px',
            borderBottom: `1px solid ${S.borderLight}`,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            background: S.surfaceLight,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <div
              style={{
                width: '32px',
                height: '32px',
                borderRadius: '8px',
                background: 'rgba(239, 68, 68, 0.15)',
                color: '#ef4444',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Zap size={18} />
            </div>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                <h3 style={{ margin: 0, fontSize: '16px', fontWeight: 700, color: S.textPrimary }}>
                  Remix with Your Photo
                </h3>
                <span
                  style={{
                    fontSize: '11px',
                    padding: '2px 8px',
                    borderRadius: '9999px',
                    background: 'rgba(16, 185, 129, 0.15)',
                    color: '#10b981',
                    border: '1px solid rgba(16, 185, 129, 0.3)',
                    fontWeight: 600,
                    display: 'flex',
                    alignItems: 'center',
                    gap: '4px',
                  }}
                >
                  <ShieldCheck size={12} />
                  Subject-Lock Active
                </span>
              </div>
              <p style={{ margin: 0, fontSize: '12px', color: S.textSecondary }}>
                Style: <strong>{template.title}</strong>
              </p>
            </div>
          </div>

          <button
            type="button"
            disabled={isSubmitting}
            onClick={() => {
              if (!isSubmitting) onClose();
            }}
            style={{
              width: '32px',
              height: '32px',
              borderRadius: '50%',
              background: 'rgba(255, 255, 255, 0.08)',
              border: 'none',
              color: S.textSecondary,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: isSubmitting ? 'not-allowed' : 'pointer',
              opacity: isSubmitting ? 0.4 : 1,
              transition: 'all 0.15s',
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

        {/* ── Main Content Area ─────────────────────────────── */}
        <div
          style={{
            flex: 1,
            overflowY: 'auto',
            padding: '20px',
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(min(280px, 100%), 1fr))',
            gap: '24px',
          }}
        >
          {/* Left Column: Reference Template Card */}
          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              gap: '12px',
            }}
          >
            <div
              style={{
                position: 'relative',
                borderRadius: '14px',
                overflow: 'hidden',
                aspectRatio: template.aspect_ratio === '9:16' ? '9 / 14' : template.aspect_ratio === '16:9' ? '16 / 10' : '1 / 1',
                maxHeight: '360px',
                border: `1px solid ${S.borderLight}`,
                background: '#000',
              }}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={template.image_url || template.fallback_url}
                alt={template.title}
                style={{
                  width: '100%',
                  height: '100%',
                  objectFit: 'cover',
                  display: 'block',
                }}
              />
              <div
                style={{
                  position: 'absolute',
                  inset: 0,
                  background: 'linear-gradient(to top, rgba(0,0,0,0.85) 0%, transparent 60%)',
                }}
              />
              <div
                style={{
                  position: 'absolute',
                  top: '10px',
                  left: '10px',
                  padding: '3px 8px',
                  borderRadius: '9999px',
                  background: 'rgba(0,0,0,0.7)',
                  color: '#fff',
                  fontSize: '11px',
                  fontWeight: 700,
                  border: '1px solid rgba(255,255,255,0.2)',
                }}
              >
                {template.category}
              </div>
              <div
                style={{
                  position: 'absolute',
                  bottom: '12px',
                  left: '12px',
                  right: '12px',
                }}
              >
                <div style={{ fontSize: '14px', fontWeight: 700, color: '#fff', lineHeight: 1.3 }}>
                  {template.title}
                </div>
                <div style={{ fontSize: '11px', color: 'rgba(255,255,255,0.7)', marginTop: '2px' }}>
                  Model: {template.model} • Ratio: {template.aspect_ratio || '1:1'}
                </div>
              </div>
            </div>

            <div
              style={{
                padding: '12px',
                borderRadius: '10px',
                background: S.surfaceLight,
                border: `1px solid ${S.borderLight}`,
                fontSize: '12px',
                color: S.textSecondary,
                lineHeight: 1.5,
              }}
            >
              <span style={{ fontWeight: 600, color: S.textPrimary }}>Style Prompt: </span>
              {effectivePrompt.length > 140 ? `${effectivePrompt.slice(0, 140)}...` : effectivePrompt}
            </div>
          </div>

          {/* Right Column: User Photo Input & Controls */}
          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
              gap: '16px',
            }}
          >
            {/* Step Explanation Banner */}
            <div
              style={{
                padding: '12px 14px',
                borderRadius: '12px',
                background: 'rgba(148, 109, 240, 0.08)',
                border: '1px solid rgba(148, 109, 240, 0.25)',
                display: 'flex',
                alignItems: 'flex-start',
                gap: '10px',
              }}
            >
              <Sparkles size={18} style={{ color: S.primary, flexShrink: 0, marginTop: '2px' }} />
              <div style={{ fontSize: '12px', color: S.textPrimary, lineHeight: 1.4 }}>
                <strong>How it works:</strong> Provide your photo via camera or upload. Our AI locks your
                human facial features and transforms the background, wardrobe, and aesthetic to match{' '}
                <strong>{template.title}</strong>.
              </div>
            </div>

            {/* Error Notice */}
            {cameraError && (
              <div
                style={{
                  padding: '10px 14px',
                  borderRadius: '10px',
                  background: 'rgba(239, 68, 68, 0.1)',
                  border: '1px solid rgba(239, 68, 68, 0.3)',
                  color: '#f87171',
                  fontSize: '12px',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                }}
              >
                <AlertCircle size={16} />
                <span>{cameraError}</span>
              </div>
            )}

            {/* Main Interactive Stage */}
            <div style={{ flex: 1, minHeight: '220px', display: 'flex', flexDirection: 'column' }}>
              {/* State A: Live Webcam Stream */}
              {isWebcamActive ? (
                <div
                  style={{
                    position: 'relative',
                    borderRadius: '14px',
                    overflow: 'hidden',
                    background: '#000',
                    border: '2px solid #E87DB3',
                    height: '240px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <video
                    ref={videoRef}
                    autoPlay
                    playsInline
                    muted
                    style={{
                      width: '100%',
                      height: '100%',
                      objectFit: 'cover',
                      transform: 'scaleX(-1)', // Mirror selfie
                    }}
                  />
                  {/* Face Guide Oval */}
                  <div
                    style={{
                      position: 'absolute',
                      width: '140px',
                      height: '180px',
                      borderRadius: '50%',
                      border: '2px dashed rgba(232, 125, 179, 0.6)',
                      pointerEvents: 'none',
                    }}
                  />
                  {/* Webcam Controls */}
                  <div
                    style={{
                      position: 'absolute',
                      bottom: '12px',
                      display: 'flex',
                      gap: '12px',
                      alignItems: 'center',
                    }}
                  >
                    <button
                      type="button"
                      onClick={stopWebcam}
                      style={{
                        padding: '8px 14px',
                        borderRadius: '8px',
                        background: 'rgba(0,0,0,0.6)',
                        border: '1px solid rgba(255,255,255,0.2)',
                        color: '#fff',
                        fontSize: '12px',
                        cursor: 'pointer',
                      }}
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      onClick={capturePhoto}
                      style={{
                        padding: '10px 20px',
                        borderRadius: '9999px',
                        background: 'linear-gradient(135deg, #E87DB3, #946DF0)',
                        border: 'none',
                        color: '#fff',
                        fontSize: '13px',
                        fontWeight: 700,
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '6px',
                        boxShadow: '0 0 16px rgba(232, 125, 179, 0.5)',
                      }}
                    >
                      <Camera size={16} />
                      Take Photo
                    </button>
                  </div>
                </div>
              ) : userPhoto ? (
                /* State B: Photo Selected / Captured */
                <div
                  style={{
                    display: 'flex',
                    gap: '16px',
                    alignItems: 'center',
                    padding: '16px',
                    borderRadius: '14px',
                    background: S.surfaceLight,
                    border: '1px solid rgba(16, 185, 129, 0.4)',
                  }}
                >
                  <div
                    style={{
                      width: '100px',
                      height: '100px',
                      borderRadius: '12px',
                      overflow: 'hidden',
                      position: 'relative',
                      border: '2px solid #10b981',
                      flexShrink: 0,
                    }}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={userPhoto}
                      alt="User photo"
                      style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                    />
                    <div
                      style={{
                        position: 'absolute',
                        bottom: '2px',
                        right: '2px',
                        background: '#10b981',
                        borderRadius: '50%',
                        width: '20px',
                        height: '20px',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        color: '#fff',
                      }}
                    >
                      <CheckCircle2 size={14} />
                    </div>
                  </div>

                  <div style={{ flex: 1 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                      <span style={{ fontSize: '14px', fontWeight: 700, color: S.textPrimary }}>
                        Photo Loaded Successfully
                      </span>
                    </div>
                    <p style={{ margin: '4px 0 10px', fontSize: '12px', color: S.textSecondary }}>
                      {photoName || 'Captured reference image'} • Identity preserved
                    </p>

                    <div style={{ display: 'flex', gap: '8px' }}>
                      <button
                        type="button"
                        disabled={isSubmitting}
                        onClick={() => {
                          if (isSubmitting) return;
                          setUserPhoto(null);
                          startWebcam();
                        }}
                        style={{
                          padding: '6px 12px',
                          borderRadius: '8px',
                          background: 'rgba(255,255,255,0.06)',
                          border: `1px solid ${S.borderLight}`,
                          color: S.textPrimary,
                          fontSize: '11px',
                          fontWeight: 600,
                          cursor: isSubmitting ? 'not-allowed' : 'pointer',
                          opacity: isSubmitting ? 0.5 : 1,
                          display: 'flex',
                          alignItems: 'center',
                          gap: '4px',
                        }}
                      >
                        <Camera size={13} />
                        Retake Selfie
                      </button>
                      <button
                        type="button"
                        disabled={isSubmitting}
                        onClick={() => fileInputRef.current?.click()}
                        style={{
                          padding: '6px 12px',
                          borderRadius: '8px',
                          background: 'rgba(255,255,255,0.06)',
                          border: `1px solid ${S.borderLight}`,
                          color: S.textPrimary,
                          fontSize: '11px',
                          fontWeight: 600,
                          cursor: isSubmitting ? 'not-allowed' : 'pointer',
                          opacity: isSubmitting ? 0.5 : 1,
                          display: 'flex',
                          alignItems: 'center',
                          gap: '4px',
                        }}
                      >
                        <Upload size={13} />
                        Choose Another File
                      </button>
                    </div>
                  </div>
                </div>
              ) : (
                /* State C: Initial Dual Options (Camera & File Upload) */
                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fit, minmax(min(140px, 100%), 1fr))',
                    gap: '14px',
                    height: '100%',
                  }}
                >
                  {/* Option 1: Take Photo Live */}
                  <button
                    type="button"
                    onClick={startWebcam}
                    style={{
                      borderRadius: '14px',
                      background: S.surfaceLight,
                      border: `1.5px dashed ${S.borderLight}`,
                      padding: '24px 16px',
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: '10px',
                      cursor: 'pointer',
                      transition: 'all 0.15s ease',
                    }}
                    onMouseEnter={(e) => {
                      (e.currentTarget as HTMLButtonElement).style.borderColor = '#E87DB3';
                      (e.currentTarget as HTMLButtonElement).style.background = 'rgba(232, 125, 179, 0.05)';
                    }}
                    onMouseLeave={(e) => {
                      (e.currentTarget as HTMLButtonElement).style.borderColor = S.borderLight;
                      (e.currentTarget as HTMLButtonElement).style.background = S.surfaceLight;
                    }}
                  >
                    <div
                      style={{
                        width: '48px',
                        height: '48px',
                        borderRadius: '50%',
                        background: 'rgba(232, 125, 179, 0.12)',
                        color: '#E87DB3',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                    >
                      <Camera size={24} />
                    </div>
                    <div style={{ textAlign: 'center' }}>
                      <div style={{ fontSize: '13px', fontWeight: 700, color: S.textPrimary }}>
                        Take Photo
                      </div>
                      <div style={{ fontSize: '11px', color: S.textSecondary, marginTop: '2px' }}>
                        Snap a quick webcam selfie
                      </div>
                    </div>
                  </button>

                  {/* Option 2: Upload Photo File */}
                  <div
                    onDragOver={(e) => {
                      e.preventDefault();
                      setDragActive(true);
                    }}
                    onDragLeave={() => setDragActive(false)}
                    onDrop={(e) => {
                      e.preventDefault();
                      setDragActive(false);
                      if (e.dataTransfer.files?.[0]) {
                        handleFile(e.dataTransfer.files[0]);
                      }
                    }}
                    onClick={() => fileInputRef.current?.click()}
                    style={{
                      borderRadius: '14px',
                      background: dragActive ? 'rgba(148, 109, 240, 0.12)' : S.surfaceLight,
                      border: `1.5px dashed ${dragActive ? S.primary : S.borderLight}`,
                      padding: '24px 16px',
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: '10px',
                      cursor: 'pointer',
                      transition: 'all 0.15s ease',
                    }}
                    onMouseEnter={(e) => {
                      (e.currentTarget as HTMLDivElement).style.borderColor = S.primary;
                      (e.currentTarget as HTMLDivElement).style.background = 'rgba(148, 109, 240, 0.05)';
                    }}
                    onMouseLeave={(e) => {
                      (e.currentTarget as HTMLDivElement).style.borderColor = S.borderLight;
                      (e.currentTarget as HTMLDivElement).style.background = S.surfaceLight;
                    }}
                  >
                    <div
                      style={{
                        width: '48px',
                        height: '48px',
                        borderRadius: '50%',
                        background: 'rgba(148, 109, 240, 0.12)',
                        color: S.primary,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                    >
                      <Upload size={24} />
                    </div>
                    <div style={{ textAlign: 'center' }}>
                      <div style={{ fontSize: '13px', fontWeight: 700, color: S.textPrimary }}>
                        Upload Photo
                      </div>
                      <div style={{ fontSize: '11px', color: S.textSecondary, marginTop: '2px' }}>
                        Drop image or browse device
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* Hidden file input */}
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                style={{ display: 'none' }}
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  e.target.value = '';
                  if (file) {
                    handleFile(file);
                  }
                }}
              />
            </div>

            {/* Bottom Primary Action CTA */}
            <div
              style={{
                display: 'flex',
                gap: '12px',
                alignItems: 'center',
                paddingTop: '12px',
                borderTop: `1px solid ${S.borderLight}`,
              }}
            >
              <button
                type="button"
                disabled={isSubmitting}
                onClick={() => {
                  if (!isSubmitting) onClose();
                }}
                style={{
                  padding: '12px 18px',
                  borderRadius: '10px',
                  background: 'transparent',
                  border: `1px solid ${S.borderLight}`,
                  color: S.textSecondary,
                  cursor: isSubmitting ? 'not-allowed' : 'pointer',
                  opacity: isSubmitting ? 0.4 : 1,
                  fontSize: '13px',
                  fontWeight: 600,
                }}
              >
                Cancel
              </button>

              <button
                type="button"
                disabled={!userPhoto || isSubmitting}
                onClick={handleStartRemix}
                style={{
                  flex: 1,
                  padding: '12px 20px',
                  borderRadius: '10px',
                  background: userPhoto
                    ? 'linear-gradient(135deg, #E87DB3 0%, #946DF0 100%)'
                    : 'rgba(255, 255, 255, 0.08)',
                  border: 'none',
                  color: userPhoto ? '#ffffff' : S.textMuted,
                  fontSize: '14px',
                  fontWeight: 700,
                  cursor: userPhoto ? 'pointer' : 'not-allowed',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '8px',
                  boxShadow: userPhoto ? '0 0 20px rgba(232, 125, 179, 0.4)' : 'none',
                  transition: 'all 0.15s ease',
                }}
              >
                {isSubmitting ? (
                  <>
                    <RefreshCw size={16} className="animate-spin" />
                    <span>Preparing Subject-Lock Studio...</span>
                  </>
                ) : userPhoto ? (
                  <>
                    <Zap size={16} />
                    <span>Start Remix Generation</span>
                    <ArrowRight size={16} />
                  </>
                ) : (
                  <span>Provide a photo to start remix</span>
                )}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

