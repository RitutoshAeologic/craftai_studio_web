'use client'

import { useState, useEffect, useRef } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import {
  ArrowLeft,
  Heart,
  Download,
  Copy,
  MoreVertical,
  Edit3,
  Scissors,
  Repeat,
  Film,
  Sparkles,
  Check,
  ShieldCheck,
  X,
  Globe,
  Maximize2,
  Trash2,
  ZoomIn,
} from "lucide-react";
import {
  fetchGenerationById,
  deleteGeneration,
  unlockGenerationDownload,
  publishArtwork,
  fetchWallet,
  fetchCategories,
  type CategoryItem,
  CANONICAL_CATEGORIES,
  type Generation,
  type Wallet,
} from "@/lib/supabase/db";
import { useUser } from "@/context/UserContext";
import { theme } from "@/lib/theme/themeGuard";
import { ImageLightboxModal } from "@/components/ui/ImageLightboxModal";
import { DeleteConfirmationModal } from "@/components/ui/DeleteConfirmationModal";
import { BackButton } from "@/components/ui/BackButton";
import { useTheme } from "@/context/ThemeContext";
import { GuestAuthGateModal, useGuestAuthGate } from "@/components/auth/GuestAuthGate";
import { copyToClipboard, downloadMediaFile } from "@/lib/utils/browserUtils";

export default function JobDetailPage() {
  const router = useRouter();
  const { colors: S, appMode } = useTheme();
  const { gateOpen, actionLabel, requireAuth, closeGate } = useGuestAuthGate();
  const params = useParams();
  const jobId = params?.jobId as string;
  const { profile, user } = useUser();
  const userKey = user?.id || profile.email || "default";

  const [job, setJob] = useState<Generation | null>(null);
  const [wallet, setWallet] = useState<Wallet | null>(null);
  const [loading, setLoading] = useState(true);
  const [editSheetOpen, setEditSheetOpen] = useState(false);
  const [paywallOpen, setPaywallOpen] = useState(false);
  const [unlocking, setUnlocking] = useState(false);
  const unlockLockRef = useRef(false);
  const [liked, setLiked] = useState(false);
  const [copied, setCopied] = useState(false);
  const [publishSuccess, setPublishSuccess] = useState(false);
  const [showFullPrompt, setShowFullPrompt] = useState(false);
  const [publishModalOpen, setPublishModalOpen] = useState(false);
  const [publishTitle, setPublishTitle] = useState("");
  const [publishCategory, setPublishCategory] = useState("Photorealism");
  const [categoriesList, setCategoriesList] = useState<CategoryItem[]>(CANONICAL_CATEGORIES);
  const [isPublishing, setIsPublishing] = useState(false);
  const [publishError, setPublishError] = useState<string | null>(null);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  useEffect(() => {
    fetchCategories().then((cats) => {
      if (Array.isArray(cats) && cats.length > 0) {
        setCategoriesList(cats);
      }
    });

    if (!jobId) {
      setLoading(false);
      return;
    }
    Promise.all([
      fetchGenerationById(jobId, userKey),
      fetchWallet(userKey),
    ])
      .then(([foundJob, w]) => {
        setJob(foundJob);
        if (foundJob) {
          setPublishTitle(foundJob.prompt ? (foundJob.prompt.length > 40 ? `${foundJob.prompt.slice(0, 40)}...` : foundJob.prompt) : "Studio Creation");
          // Auto-prefill category from job classification (§3.7)
          if ((foundJob as any).category) {
            setPublishCategory((foundJob as any).category);
          }
        }
        setWallet(w);
      })
      .catch(() => {})
      .finally(() => {
        setLoading(false);
      });
  }, [jobId, userKey]);

  const handleDownloadClick = async () => {
    if (!job) return;
    if (job.is_download_unlocked) {
      triggerLosslessDownload(job.image_url, `craftai-${job.id}-4k.png`);
    } else {
      setPaywallOpen(true);
    }
  };

  const handleConfirmPaywall = async () => {
    if (!job || unlocking || unlockLockRef.current) return;
    unlockLockRef.current = true;
    setUnlocking(true);
    try {
      const res = await unlockGenerationDownload(job.id, userKey);
      if (res.success) {
        setJob((prev) => (prev ? { ...prev, is_download_unlocked: true } : null));
        triggerLosslessDownload(job.image_url, `craftai-${job.id}-4k.png`);
        setPaywallOpen(false);
      } else if (res.insufficientCredits) {
        alert("Insufficient credits! Please top up your wallet.");
        router.push("/wallet");
      } else {
        alert(res.error || "Could not unlock 4K download right now. Please try again.");
      }
    } finally {
      unlockLockRef.current = false;
      setUnlocking(false);
    }
  };

  const handleDeleteConfirm = async () => {
    if (!job) return;
    setIsDeleting(true);
    try {
      await deleteGeneration(job.id, userKey);
      router.push("/library");
    } finally {
      setIsDeleting(false);
    }
  };

  const triggerLosslessDownload = (url: string, filename: string) => {
    void downloadMediaFile(url, filename);
  };

  const handleOpenPublishModal = () => {
    if (!requireAuth("publish to Explore")) return;
    if (!job) return;
    setPublishError(null);
    setPublishTitle(job.prompt ? (job.prompt.length > 40 ? `${job.prompt.slice(0, 40)}...` : job.prompt) : "Studio Creation");
    if ((job as any).category) {
      setPublishCategory((job as any).category);
    }
    setPublishModalOpen(true);
  };

  const handleConfirmPublish = async () => {
    if (!job) return;
    setIsPublishing(true);
    setPublishError(null);
    try {
      await publishArtwork({
        title: publishTitle,
        category: publishCategory,
        prompt: job.prompt,
        image_url: job.image_url,
        model: job.model,
        aspect_ratio: job.aspect_ratio,
        user_id: user?.id,
        author_id: user?.id,
        author_name: profile.name,
        author_handle: profile.handle,
        author_avatar: profile.avatarUrl || "",
      });
      setPublishModalOpen(false);
      setPublishSuccess(true);
      setTimeout(() => setPublishSuccess(false), 3500);
    } catch (err) {
      setPublishError(err instanceof Error ? err.message : "Could not publish creation.");
    } finally {
      setIsPublishing(false);
    }
  };

  const handleCopy = () => {
    if (!job) return;
    void copyToClipboard(job.prompt);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  if (loading) {
    return (
      <div style={{ padding: "40px", color: S.textSecondary, textAlign: "center" }}>
        Loading creation detail...
      </div>
    );
  }

  if (!job) {
    return (
      <div style={{ padding: "40px", textAlign: "center" }}>
        <h2 style={{ color: S.textPrimary }}>Creation not found</h2>
        <Link href="/library" style={{ color: S.cyan }}>
          Back to Library
        </Link>
      </div>
    );
  }

  return (
    <div style={{ minHeight: "100%", background: S.background, display: "flex", flexDirection: "column", position: "relative" }}>
      {/* ── Top Navigation Bar ───────────────────────────────── */}
      <div
        style={{
          padding: "12px 20px",
          borderBottom: `1px solid ${S.borderLight}`,
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          background: S.isDark ? "rgba(11, 13, 20, 0.9)" : "rgba(255, 255, 255, 0.92)",
          backdropFilter: "blur(14px)",
          position: "sticky",
          top: 0,
          zIndex: 40,
        }}
      >
        <BackButton onClick={() => router.push("/library")} ariaLabel="Back to Library" />

        {/* Right Actions: Publish & Delete */}
        <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
          <button
            onClick={handleOpenPublishModal}
            style={{
              display: "flex",
              alignItems: "center",
              gap: "6px",
              padding: "7px 16px",
              borderRadius: "9999px",
              background: publishSuccess ? "rgba(16, 185, 129, 0.2)" : "var(--grad-ai-cosmic, linear-gradient(90deg, #946DF0 0%, #E87DB3 53.6%, #F3B178 100%))",
              border: publishSuccess ? "1px solid rgba(16, 185, 129, 0.4)" : "none",
              color: publishSuccess ? S.success : "#000000",
              fontSize: "12px",
              fontWeight: 700,
              cursor: "pointer",
              boxShadow: "0 0 16px rgba(232, 125, 179, 0.3)",
            }}
          >
            {publishSuccess ? <Check size={14} /> : <Globe size={14} />}
            <span>{publishSuccess ? "Published to Explore!" : "+ Publish (Earn Royalties)"}</span>
          </button>

          <button
            onClick={() => setDeleteModalOpen(true)}
            title="Delete creation"
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              padding: "7px 12px",
              borderRadius: "9999px",
              background: "rgba(239, 68, 68, 0.1)",
              border: "1px solid rgba(239, 68, 68, 0.3)",
              color: "#ef4444",
              fontSize: "12px",
              fontWeight: 600,
              cursor: "pointer",
              gap: "6px",
              transition: "all 0.15s",
            }}
            onMouseEnter={(e) => ((e.currentTarget as HTMLButtonElement).style.background = "rgba(239, 68, 68, 0.2)")}
            onMouseLeave={(e) => ((e.currentTarget as HTMLButtonElement).style.background = "rgba(239, 68, 68, 0.1)")}
          >
            <Trash2 size={14} />
            <span>Delete</span>
          </button>
        </div>
      </div>

      {/* ── Main Detail Viewport ─────────────────────────────── */}
      <div
        style={{
          flex: 1,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          padding: "20px clamp(12px, 3vw, 32px) 100px", // space for bottom pill
          maxWidth: "880px",
          margin: "0 auto",
          width: "100%",
          boxSizing: "border-box",
        }}
      >
        {/* Hero Image Container */}
        <div
          onClick={() => setLightboxOpen(true)}
          style={{
            position: "relative",
            width: "100%",
            borderRadius: "18px",
            overflow: "hidden",
            background: S.isDark ? "#08080c" : S.surfaceLight,
            border: `1px solid ${S.borderLight}`,
            boxShadow: S.isDark ? "0 20px 60px rgba(0,0,0,0.8)" : "0 20px 60px rgba(15,23,42,0.12)",
            marginBottom: "16px",
            cursor: "zoom-in",
          }}
        >
          <img
            src={job.image_url}
            alt={job.prompt}
            style={{
              width: "100%",
              height: "auto",
              maxHeight: "68vh",
              objectFit: "contain",
              display: "block",
            }}
          />

          {/* Status Badge */}
          <div
            style={{
              position: "absolute",
              top: "14px",
              left: "14px",
              padding: "4px 10px",
              borderRadius: "6px",
              background: "rgba(0,0,0,0.75)",
              backdropFilter: "blur(8px)",
              fontSize: "11px",
              fontWeight: 700,
              color: job.is_download_unlocked ? S.success : S.cyan,
              border: `1px solid ${job.is_download_unlocked ? "rgba(16,185,129,0.3)" : "rgba(232, 125, 179,0.3)"}`,
            }}
          >
            {job.is_download_unlocked ? "Unlocked 4K Master" : "Cloud Saved (Free)"}
          </div>

          {/* Pinch & Zoom Affordance Badge */}
          <div
            style={{
              position: "absolute",
              bottom: "14px",
              right: "14px",
              padding: "6px 12px",
              borderRadius: "9999px",
              background: "rgba(0, 0, 0, 0.75)",
              backdropFilter: "blur(8px)",
              border: "1px solid rgba(255, 255, 255, 0.15)",
              color: "#ffffff",
              fontSize: "11px",
              fontWeight: 600,
              display: "flex",
              alignItems: "center",
              gap: "6px",
              pointerEvents: "none",
            }}
          >
            <ZoomIn size={12} style={{ color: S.cyan }} />
            <span>Pinch &amp; Zoom</span>
          </div>
        </div>

        {/* Action Row */}
        <div
          style={{
            width: "100%",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            padding: "8px 0 16px",
            borderBottom: `1px solid ${S.borderLight}`,
            marginBottom: "16px",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
            <button
              onClick={() => setLiked(!liked)}
              style={{
                display: "flex",
                alignItems: "center",
                gap: "6px",
                padding: "8px 14px",
                borderRadius: "9999px",
                background: liked ? "rgba(239,68,68,0.15)" : "rgba(255,255,255,0.04)",
                border: `1px solid ${liked ? "rgba(239,68,68,0.4)" : S.borderLight}`,
                color: liked ? "#ef4444" : S.textSecondary,
                fontSize: "12px",
                fontWeight: 600,
                cursor: "pointer",
              }}
            >
              <Heart size={14} style={{ fill: liked ? "#ef4444" : "none" }} />
              <span>{12 + (liked ? 1 : 0)}</span>
            </button>

            <button
              onClick={handleDownloadClick}
              style={{
                display: "flex",
                alignItems: "center",
                gap: "6px",
                padding: "8px 14px",
                borderRadius: "9999px",
                background: job.is_download_unlocked ? "rgba(16, 185, 129, 0.15)" : "var(--grad-ai-cosmic, linear-gradient(90deg, #946DF0 0%, #E87DB3 53.6%, #F3B178 100%))",
                border: job.is_download_unlocked ? "1px solid rgba(16, 185, 129, 0.4)" : "none",
                color: job.is_download_unlocked ? S.success : "#000000",
                fontSize: "12px",
                fontWeight: 700,
                cursor: "pointer",
              }}
            >
              <Download size={14} />
              <span>{job.is_download_unlocked ? "Re-Download (Free)" : "Download 4K (2 Cr)"}</span>
            </button>

            {appMode !== "basic" && (
              <button
                onClick={handleCopy}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "6px",
                  padding: "8px 14px",
                  borderRadius: "9999px",
                  background: "rgba(255,255,255,0.04)",
                  border: `1px solid ${S.borderLight}`,
                  color: S.textSecondary,
                  fontSize: "12px",
                  cursor: "pointer",
                }}
              >
                {copied ? <Check size={14} style={{ color: S.success }} /> : <Copy size={14} />}
                <span>{copied ? "Prompt copied" : "Copy"}</span>
              </button>
            )}
          </div>

          <div style={{ fontSize: "11px", color: S.textMuted }}>
            {job.model || "FLUX.1 Schnell"} · {job.aspect_ratio || "1:1"}
          </div>
        </div>

        {/* Creator Attribution */}
        <div style={{ width: "100%", display: "flex", alignItems: "center", gap: "10px", marginBottom: "14px" }}>
          <div
            style={{
              width: "36px",
              height: "36px",
              borderRadius: "50%",
              background: "linear-gradient(90deg, #946DF0 0%, #E87DB3 53.6%, #F3B178 100%)",
              color: "#000000",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontSize: "12px",
              fontWeight: 700,
            }}
          >
            {profile.initials}
          </div>
          <div>
            <div style={{ fontSize: "13px", fontWeight: 600, color: S.textPrimary }}>
              {profile.name}
            </div>
            <div style={{ fontSize: "11px", color: S.textSecondary }}>
              @{profile.handle} · {new Date(job.created_at).toLocaleString()}
            </div>
          </div>
        </div>

        {/* Prompt Description (Pro Mode only) */}
        {appMode !== "basic" && (
          <div
            style={{
              width: "100%",
              background: S.surface,
              border: `1px solid ${S.borderLight}`,
              borderRadius: "12px",
              padding: "16px",
              boxSizing: "border-box",
            }}
          >
            <div style={{ fontSize: "11px", fontWeight: 700, color: S.textSecondary, textTransform: "uppercase", marginBottom: "6px" }}>
              Clean User Prompt
            </div>
            <p
              style={{
                margin: 0,
                fontSize: "13px",
                color: S.textPrimary,
                lineHeight: 1.6,
                display: showFullPrompt ? "block" : "-webkit-box",
                WebkitLineClamp: showFullPrompt ? "unset" : 3,
                WebkitBoxOrient: "vertical",
                overflow: "hidden",
              }}
            >
              {job.prompt}
            </p>
            {job.prompt.length > 140 && (
              <button
                onClick={() => setShowFullPrompt(!showFullPrompt)}
                style={{
                  marginTop: "8px",
                  background: "transparent",
                  border: "none",
                  color: S.cyan,
                  fontSize: "11px",
                  fontWeight: 600,
                  cursor: "pointer",
                  padding: 0,
                }}
              >
                {showFullPrompt ? "Show Less" : "Show More"}
              </button>
            )}
          </div>
        )}
      </div>

      {/* ══ FLOATING BOTTOM ACTION PILL: ✏️ Edit image (Pro Mode only) ═════════ */}
      {appMode !== "basic" && (
        <div
          style={{
            position: "fixed",
            bottom: "92px",
            left: "50%",
            transform: "translateX(-50%)",
            zIndex: 55,
          }}
        >
          <button
            id="btn-edit-image-pill"
            onClick={() => setEditSheetOpen(true)}
            style={{
              display: "flex",
              alignItems: "center",
              gap: "8px",
              padding: "12px 24px",
              borderRadius: "9999px",
              background: "linear-gradient(90deg, #946DF0 0%, #E87DB3 53.6%, #F3B178 100%)",
              color: "#000000",
              border: "none",
              fontSize: "14px",
              fontWeight: 700,
              cursor: "pointer",
              boxShadow: "0 8px 30px rgba(232, 125, 179, 0.4)",
              transition: "transform 0.15s, box-shadow 0.15s",
            }}
            onMouseEnter={(e) => {
              (e.currentTarget as HTMLButtonElement).style.transform = "scale(1.04)";
            }}
            onMouseLeave={(e) => {
              (e.currentTarget as HTMLButtonElement).style.transform = "scale(1)";
            }}
          >
            <Edit3 size={16} />
            <span>✏️ Edit image</span>
          </button>
        </div>
      )}

      {/* ══ EDIT ACTIONS SHEET (MeiGen 5-Action Modal) ═════════ */}
      {editSheetOpen && (
        <div
          onClick={() => setEditSheetOpen(false)}
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(0, 0, 0, 0.8)",
            backdropFilter: "blur(6px)",
            zIndex: 1000,
            display: "flex",
            alignItems: "flex-end",
            justifyContent: "center",
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              background: S.card,
              border: `1px solid ${S.borderLight}`,
              borderTopLeftRadius: "20px",
              borderTopRightRadius: "20px",
              width: "min(500px, 100vw)",
              padding: "20px",
              boxShadow: "0 -10px 40px rgba(0,0,0,0.8)",
              display: "flex",
              flexDirection: "column",
              gap: "10px",
            }}
          >
            <div style={{ textAlign: "center", fontSize: "13px", fontWeight: 700, color: S.textSecondary, marginBottom: "8px" }}>
              Creative Edit Options
            </div>

            {/* 1. ✨ Describe edits */}
            <button
              onClick={() => {
                setEditSheetOpen(false);
                router.push(
                  `/studio?imageUrl=${encodeURIComponent(job.image_url)}&prompt=${encodeURIComponent("Edit image1 as follows: ")}&aiEdit=true`
                );
              }}
              style={{
                display: "flex",
                alignItems: "center",
                gap: "12px",
                padding: "14px 16px",
                borderRadius: "12px",
                background: "rgba(148, 109, 240, 0.12)",
                border: "1px solid rgba(148, 109, 240, 0.25)",
                color: "#ffffff",
                fontSize: "13px",
                fontWeight: 600,
                cursor: "pointer",
                textAlign: "left",
              }}
            >
              <Sparkles size={18} style={{ color: S.cyan }} />
              <div>
                <div style={{ fontWeight: 700 }}>✨ Describe edits</div>
                <div style={{ fontSize: "11px", color: S.textSecondary }}>
                  Loads image into slot image1 with &quot;Edit image1 as follows:&quot;
                </div>
              </div>
            </button>

            {/* 2. ✂️ Remove Background */}
            <button
              onClick={() => {
                setEditSheetOpen(false);
                router.push(`/tools?image=${encodeURIComponent(job.image_url)}&action=cutout`);
              }}
              style={{
                display: "flex",
                alignItems: "center",
                gap: "12px",
                padding: "14px 16px",
                borderRadius: "12px",
                background: "rgba(255, 255, 255, 0.04)",
                border: `1px solid ${S.borderLight}`,
                color: S.textPrimary,
                fontSize: "13px",
                fontWeight: 600,
                cursor: "pointer",
                textAlign: "left",
              }}
            >
              <Scissors size={18} style={{ color: S.purple }} />
              <div>
                <div style={{ fontWeight: 700 }}>✂️ Remove Background</div>
                <div style={{ fontSize: "11px", color: S.textSecondary }}>
                  Instant zero-token transparent PNG cutout
                </div>
              </div>
            </button>

            {/* 3. 🔄 Use prompt */}
            <button
              onClick={() => {
                setEditSheetOpen(false);
                router.push(`/studio?prompt=${encodeURIComponent(job.prompt)}`);
              }}
              style={{
                display: "flex",
                alignItems: "center",
                gap: "12px",
                padding: "14px 16px",
                borderRadius: "12px",
                background: "rgba(255, 255, 255, 0.04)",
                border: `1px solid ${S.borderLight}`,
                color: S.textPrimary,
                fontSize: "13px",
                fontWeight: 600,
                cursor: "pointer",
                textAlign: "left",
              }}
            >
              <Repeat size={18} style={{ color: S.cyan }} />
              <div>
                <div style={{ fontWeight: 700 }}>🔄 Use prompt</div>
                <div style={{ fontSize: "11px", color: S.textSecondary }}>
                  Load raw text prompt into studio textarea
                </div>
              </div>
            </button>

            {/* 4. 🎨 Style Relight */}
            <button
              onClick={() => {
                setEditSheetOpen(false);
                router.push(`/tools?image=${encodeURIComponent(job.image_url)}&action=relight`);
              }}
              style={{
                display: "flex",
                alignItems: "center",
                gap: "12px",
                padding: "14px 16px",
                borderRadius: "12px",
                background: "rgba(255, 255, 255, 0.04)",
                border: `1px solid ${S.borderLight}`,
                color: S.textPrimary,
                fontSize: "13px",
                fontWeight: 600,
                cursor: "pointer",
                textAlign: "left",
              }}
            >
              <Sparkles size={18} style={{ color: S.cyan }} />
              <div>
                <div style={{ fontWeight: 700 }}>🎨 Cinematic Style Relight</div>
                <div style={{ fontSize: "11px", color: S.textSecondary }}>
                  Apply dramatic lighting and color grading presets
                </div>
              </div>
            </button>

            {/* 5. 4K+ Upscale 4K */}
            <button
              onClick={() => {
                setEditSheetOpen(false);
                setPaywallOpen(true);
              }}
              style={{
                display: "flex",
                alignItems: "center",
                gap: "12px",
                padding: "14px 16px",
                borderRadius: "12px",
                background: "rgba(16, 185, 129, 0.1)",
                border: "1px solid rgba(16, 185, 129, 0.3)",
                color: S.success,
                fontSize: "13px",
                fontWeight: 600,
                cursor: "pointer",
                textAlign: "left",
              }}
            >
              <Maximize2 size={18} />
              <div>
                <div style={{ fontWeight: 700 }}>4K+ Upscale 4K</div>
                <div style={{ fontSize: "11px", color: S.textSecondary }}>
                  Super-resolution master lossless export
                </div>
              </div>
            </button>

            {/* Cancel */}
            <button
              onClick={() => setEditSheetOpen(false)}
              style={{
                marginTop: "6px",
                padding: "12px",
                borderRadius: "10px",
                background: "transparent",
                border: `1px solid ${S.borderLight}`,
                color: S.textSecondary,
                fontSize: "13px",
                fontWeight: 600,
                cursor: "pointer",
              }}
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {/* ══ 4K PAYWALL MODAL ═══════════════════════════════════ */}
      {paywallOpen && (
        <div
          onClick={() => setPaywallOpen(false)}
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(0, 0, 0, 0.85)",
            backdropFilter: "blur(8px)",
            zIndex: 1000,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: "20px",
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              background: S.card,
              border: `1px solid ${S.borderLight}`,
              borderRadius: "16px",
              width: "min(440px, 94vw)",
              padding: "24px",
              display: "flex",
              flexDirection: "column",
              gap: "16px",
            }}
          >
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
              <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                <ShieldCheck size={20} style={{ color: S.cyan }} />
                <h3 style={{ margin: 0, fontSize: "16px", fontWeight: 700, color: S.textPrimary }}>
                  Download 4K Master Export
                </h3>
              </div>
              <button
                onClick={() => setPaywallOpen(false)}
                style={{ background: "transparent", border: "none", color: S.textSecondary, cursor: "pointer" }}
              >
                <X size={18} />
              </button>
            </div>

            <div
              style={{
                background: "rgba(148, 109, 240, 0.08)",
                border: "1px solid rgba(148, 109, 240, 0.25)",
                borderRadius: "10px",
                padding: "12px",
                fontSize: "12px",
                color: "#c7d2fe",
                lineHeight: 1.5,
              }}
            >
              <p style={{ margin: "0 0 6px", fontWeight: 700, color: S.textPrimary }}>
                ✨ 2 Credits ($0.20) Master Export Fee
              </p>
              Unlock lossless 4K resolution master render. Once unlocked, all future re-downloads of this masterpiece are <strong>100% Free &amp; Idempotent</strong> forever.
            </div>

            <div style={{ display: "flex", justifyContent: "space-between", fontSize: "12px", color: S.textSecondary }}>
              <span>Your Current Balance:</span>
              <span style={{ color: S.cyan, fontWeight: 700 }}>{wallet?.credits ?? 0} Credits</span>
            </div>

            <div style={{ display: "flex", gap: "10px", marginTop: "4px" }}>
              <button
                onClick={() => setPaywallOpen(false)}
                style={{
                  flex: 1,
                  padding: "10px",
                  borderRadius: "8px",
                  background: "transparent",
                  border: `1px solid ${S.borderLight}`,
                  color: S.textSecondary,
                  fontSize: "12px",
                  fontWeight: 600,
                  cursor: "pointer",
                }}
              >
                Cancel
              </button>

              <button
                onClick={handleConfirmPaywall}
                disabled={unlocking}
                style={{
                  flex: 2,
                  padding: "10px 16px",
                  borderRadius: "9999px",
                  background: "var(--grad-ai-cosmic, linear-gradient(90deg, #946DF0 0%, #E87DB3 53.6%, #F3B178 100%))",
                  border: "none",
                  color: "#000000",
                  fontSize: "12px",
                  fontWeight: 700,
                  cursor: unlocking ? "not-allowed" : "pointer",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: "6px",
                  boxShadow: "0 0 16px rgba(148, 109, 240, 0.4)",
                }}
              >
                <Download size={14} />
                <span>{unlocking ? "Unlocking 4K..." : "Confirm & Unlock (2 Credits)"}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ══ PUBLISH TO EXPLORE MODAL (§3.7 & §5.4.1) ══════════════ */}
      {publishModalOpen && (
        <div
          onClick={() => setPublishModalOpen(false)}
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(0, 0, 0, 0.85)",
            backdropFilter: "blur(8px)",
            zIndex: 1000,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: "20px",
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              background: S.card,
              border: `1px solid ${S.borderLight}`,
              borderRadius: "18px",
              width: "min(480px, 94vw)",
              padding: "24px",
              display: "flex",
              flexDirection: "column",
              gap: "18px",
              boxShadow: "0 24px 60px rgba(0,0,0,0.8)",
            }}
          >
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
              <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                <Globe size={20} style={{ color: S.primary }} />
                <h3 style={{ margin: 0, fontSize: "16px", fontWeight: 700, color: S.textPrimary }}>
                  Publish to Explore Community
                </h3>
              </div>
              <button
                onClick={() => setPublishModalOpen(false)}
                style={{ background: "transparent", border: "none", color: S.textSecondary, cursor: "pointer" }}
              >
                <X size={18} />
              </button>
            </div>

            {/* Artwork Preview Card */}
            <div
              style={{
                display: "flex",
                gap: "12px",
                alignItems: "center",
                background: "rgba(255, 255, 255, 0.03)",
                border: `1px solid ${S.borderLight}`,
                borderRadius: "12px",
                padding: "10px",
              }}
            >
              <img
                src={job.image_url}
                alt="Artwork preview"
                style={{
                  width: "60px",
                  height: "60px",
                  borderRadius: "8px",
                  objectFit: "cover",
                }}
              />
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontSize: "11px", color: S.textMuted }}>Model: {job.model || "FLUX.1 Schnell"}</div>
                <div style={{ fontSize: "12px", color: S.textPrimary, fontWeight: 600, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                  {job.prompt}
                </div>
              </div>
            </div>

            {/* Title Input */}
            <div>
              <label style={{ display: "block", fontSize: "12px", fontWeight: 700, color: S.textSecondary, marginBottom: "6px" }}>
                Artwork Title
              </label>
              <input
                type="text"
                value={publishTitle}
                onChange={(e) => setPublishTitle(e.target.value)}
                placeholder="Give your creation an engaging title..."
                style={{
                  width: "100%",
                  padding: "10px 12px",
                  borderRadius: "10px",
                  background: S.surfaceLight,
                  border: `1px solid ${S.borderLight}`,
                  color: S.textPrimary,
                  fontSize: "13px",
                  outline: "none",
                  boxSizing: "border-box",
                }}
              />
            </div>

            {/* Category Selector (Auto-Prefilled from job.category) */}
            <div>
              <label style={{ display: "block", fontSize: "12px", fontWeight: 700, color: S.textSecondary, marginBottom: "6px" }}>
                Category (Auto-classified from visual content)
              </label>
              <select
                value={publishCategory}
                onChange={(e) => setPublishCategory(e.target.value)}
                style={{
                  width: "100%",
                  padding: "10px 12px",
                  borderRadius: "10px",
                  background: S.surfaceLight,
                  border: `1px solid ${S.borderLight}`,
                  color: S.textPrimary,
                  fontSize: "13px",
                  outline: "none",
                  cursor: "pointer",
                  boxSizing: "border-box",
                }}
              >
                {categoriesList
                  .filter((c) => c.slug !== "all")
                  .map((c) => (
                    <option key={c.id} value={c.name} style={{ background: S.surface, color: S.textPrimary }}>
                      {c.name} — {c.description || "Style category"}
                    </option>
                  ))}
              </select>
            </div>

            {/* Creator Royalty Split Badge */}
            <div
              style={{
                background: "rgba(16, 185, 129, 0.08)",
                border: "1px solid rgba(16, 185, 129, 0.25)",
                borderRadius: "10px",
                padding: "12px",
                fontSize: "12px",
                color: "#a7f3d0",
                lineHeight: 1.5,
              }}
            >
              <p style={{ margin: "0 0 4px", fontWeight: 700, color: S.textPrimary }}>
                💰 40% Creator Royalty Split Active
              </p>
              When other community creators remix your artwork formula in the Studio, you earn <strong>1.60 Credits ($0.16)</strong> royalty payout directly to your wallet.
            </div>

            {publishError && (
              <div
                style={{
                  background: "rgba(239, 68, 68, 0.12)",
                  border: "1px solid rgba(239, 68, 68, 0.35)",
                  borderRadius: "10px",
                  padding: "10px 12px",
                  fontSize: "12px",
                  color: "#FCA5A5",
                }}
              >
                {publishError}
              </div>
            )}

            {/* Action Buttons */}
            <div style={{ display: "flex", gap: "10px", marginTop: "4px" }}>
              <button
                onClick={() => setPublishModalOpen(false)}
                style={{
                  flex: 1,
                  padding: "10px",
                  borderRadius: "8px",
                  background: "transparent",
                  border: `1px solid ${S.borderLight}`,
                  color: S.textSecondary,
                  fontSize: "12px",
                  fontWeight: 600,
                  cursor: "pointer",
                }}
              >
                Cancel
              </button>

              <button
                onClick={handleConfirmPublish}
                disabled={isPublishing}
                style={{
                  flex: 2,
                  padding: "10px 16px",
                  borderRadius: "9999px",
                  background: "var(--grad-ai-cosmic, linear-gradient(90deg, #946DF0 0%, #E87DB3 53.6%, #F3B178 100%))",
                  border: "none",
                  color: "#000000",
                  fontSize: "12px",
                  fontWeight: 700,
                  cursor: isPublishing ? "not-allowed" : "pointer",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: "6px",
                  boxShadow: "0 0 16px rgba(148, 109, 240, 0.4)",
                }}
              >
                <Globe size={14} />
                <span>{isPublishing ? "Publishing to Explore..." : "Confirm & Publish to Explore"}</span>
              </button>
            </div>
          </div>
        </div>
      )}
      {/* ── IMAGE LIGHTBOX MODAL ─────────────────────────────── */}
      <ImageLightboxModal
        isOpen={lightboxOpen}
        imageUrl={job.image_url}
        title={job.prompt || "Creation Master"}
        subtitle={(job as any).category || job.model || "Studio Creation"}
        aspectRatio={job.aspect_ratio}
        isUnlocked={job.is_download_unlocked}
        onClose={() => setLightboxOpen(false)}
        onDownload={handleDownloadClick}
      />

      {/* ── DELETE CONFIRMATION MODAL ───────────────────────── */}
      <DeleteConfirmationModal
        isOpen={deleteModalOpen}
        title="Delete Creation"
        description="Are you sure you want to permanently delete this creation? This action cannot be undone."
        isDeleting={isDeleting}
        onConfirm={handleDeleteConfirm}
        onClose={() => setDeleteModalOpen(false)}
      />

      <GuestAuthGateModal
        open={gateOpen}
        actionLabel={actionLabel}
        onClose={closeGate}
      />
    </div>
  );
}
