'use client'

import { useState, useMemo, useEffect, useRef } from "react";
import { Search, Heart, ChevronDown, Wand2, X, ShieldCheck, Sparkles, Image as ImageIcon, Camera, Lock, Bookmark, Cpu, ZoomIn, Check, Copy, Flame, Zap } from "lucide-react";
import { useRouter } from "next/navigation";
import {
  fetchArtworks,
  savePrivateArtwork,
  removePrivateArtwork,
  isArtworkBookmarked,
  fetchCategories,
  type CategoryItem,
  CANONICAL_CATEGORIES,
  type Artwork,
  toggleArtworkLike,
  trackArtworkDownload,
  fetchPublicTemplates,
  type PublicTemplateItem,
} from "@/lib/supabase/db";
import { theme } from "@/lib/theme/themeGuard";
import { ExploreFilterBar } from "@/components/explore/ExploreFilterBar";
import { ImageLightboxModal } from "@/components/ui/ImageLightboxModal";
import { useTheme } from "@/context/ThemeContext";
import { useDrawer } from "@/context/DrawerContext";
import { TemplatePhotoRemixModal } from "@/components/trending/TemplatePhotoRemixModal";
import { BasicCreateModal } from "@/components/basic/BasicCreateModal";
import { ThemeLoader } from "@/components/ui/ThemeLoader";
import { SaveToCollectionModal } from "@/components/collections/SaveToCollectionModal";
import { copyToClipboard } from "@/lib/utils/browserUtils";
import { GuestAuthGateModal, useGuestAuthGate } from "@/components/auth/GuestAuthGate";

/* ── Design tokens linked directly to Central Theme Guard ────── */
const S = theme.colors;

/* ── Categories matching specification ──────────────────────── */
const CATEGORIES = [
  "All",
  "Cyberpunk",
  "Photorealism",
  "Anime",
  "Product",
  "Character",
  "Architecture",
  "3D Render",
];

const MODELS_FILTER = ["All Models", "FLUX.1 Schnell", "SDXL 1.0", "RealVisXL v4.0", "Gemini Imagen 3"];
const RATIOS_FILTER = ["All", "1:1", "16:9", "9:16", "4:5"];

const SORT_OPTIONS = ["Trending Now", "Newest First", "Most Liked", "Most Remixed"];

function encP(p: string) {
  return encodeURIComponent(p + ", ultra detailed, cinematic 8k quality");
}

/* ═══════════════════════════════════════════════════════════════
   CARD DETAIL MODAL / DRAWER (MeiGen Parity with DRM Protection)
═══════════════════════════════════════════════════════════════ */
function CardDetailModal({
  item,
  onClose,
  onLikeToggle,
  isLiked,
  onBookmarkToggle,
  isBookmarked,
  onZoom,
  onRemixPhoto,
}: {
  item: Artwork;
  onClose: () => void;
  onLikeToggle: (id: string) => void;
  isLiked: boolean;
  onBookmarkToggle: (item: Artwork) => void;
  isBookmarked: boolean;
  onZoom?: (item: Artwork) => void;
  onRemixPhoto?: (item: Artwork) => void;
}) {
  const router = useRouter();
  const { colors: S } = useTheme();
  const [isCopied, setIsCopied] = useState(false);
  const [showNegative, setShowNegative] = useState(false);

  const royaltyPercent = item.remix_fee && item.creator_royalty_cut
    ? Math.round((item.creator_royalty_cut / item.remix_fee) * 100)
    : 40;

  const effectivePrompt = item.prompt || item.masked_summary || item.title || "";

  const handleCopyPrompt = () => {
    if (!effectivePrompt) return;
    void copyToClipboard(effectivePrompt);
    setIsCopied(true);
    setTimeout(() => setIsCopied(false), 2000);
  };

  return (
    <div
      onClick={onClose}
      style={{
        position: "fixed",
        inset: 0,
        background: "rgba(0, 0, 0, 0.85)",
        backdropFilter: "blur(8px)",
        WebkitBackdropFilter: "blur(8px)",
        zIndex: 1000,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: "clamp(12px, 3vw, 24px)",
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          background: S.card,
          border: `1px solid ${S.borderLight}`,
          borderRadius: "18px",
          width: "min(920px, 96vw)",
          maxHeight: "90vh",
          overflowY: "auto",
          display: "flex",
          flexDirection: "column",
          boxShadow: "0 24px 60px rgba(0, 0, 0, 0.9)",
          position: "relative",
        }}
      >
        {/* Close Button */}
        <button
          onClick={onClose}
          style={{
            position: "absolute",
            top: "14px",
            right: "14px",
            background: "rgba(0, 0, 0, 0.6)",
            border: `1px solid ${S.borderLight}`,
            borderRadius: "50%",
            width: "36px",
            height: "36px",
            color: S.textSecondary,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            cursor: "pointer",
            zIndex: 10,
            transition: "all 0.15s",
          }}
          onMouseEnter={(e) => {
            (e.currentTarget as HTMLButtonElement).style.color = "#fff";
            (e.currentTarget as HTMLButtonElement).style.borderColor = S.cyan;
          }}
          onMouseLeave={(e) => {
            (e.currentTarget as HTMLButtonElement).style.color = S.textSecondary;
            (e.currentTarget as HTMLButtonElement).style.borderColor = S.borderLight;
          }}
        >
          <X size={18} />
        </button>

        {/* Modal Content Grid */}
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(min(280px, 100%), 1fr))",
            gap: "20px",
            padding: "clamp(14px, 3vw, 24px)",
          }}
        >
          {/* Left: Image Preview */}
          <div
            style={{
              position: "relative",
              borderRadius: "14px",
              overflow: "hidden",
              background: S.isDark ? "#08080c" : S.surfaceLight,
              border: `1px solid ${S.borderLight}`,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              maxHeight: "520px",
            }}
          >
            <img
              src={item.image_url}
              alt={item.title || "Artwork preview"}
              style={{
                width: "100%",
                height: "100%",
                objectFit: "cover",
                display: "block",
              }}
            />
            {/* Category Pill */}
            <div
              style={{
                position: "absolute",
                top: "12px",
                left: "12px",
                padding: "4px 10px",
                borderRadius: "9999px",
                background: "rgba(0,0,0,0.75)",
                backdropFilter: "blur(6px)",
                fontSize: "11px",
                fontWeight: 700,
                color: S.cyan,
                border: "1px solid rgba(232, 125, 179,0.3)",
              }}
            >
              {item.category}
            </div>

            {/* Pinch & Zoom Lightbox Affordance Badge (§5.2 & §5.4.1) */}
            {onZoom && (
              <button
                type="button"
                onClick={() => onZoom(item)}
                style={{
                  position: "absolute",
                  bottom: "12px",
                  left: "12px",
                  display: "flex",
                  alignItems: "center",
                  gap: "5px",
                  padding: "5px 10px",
                  borderRadius: "9999px",
                  background: "rgba(0,0,0,0.75)",
                  backdropFilter: "blur(6px)",
                  border: "1px solid rgba(255,255,255,0.2)",
                  color: "#ffffff",
                  fontSize: "11px",
                  fontWeight: 600,
                  cursor: "pointer",
                  transition: "all 0.15s",
                }}
                onMouseEnter={(e) => {
                  (e.currentTarget as HTMLButtonElement).style.borderColor = S.cyan;
                  (e.currentTarget as HTMLButtonElement).style.color = S.cyan;
                }}
                onMouseLeave={(e) => {
                  (e.currentTarget as HTMLButtonElement).style.borderColor = "rgba(255,255,255,0.2)";
                  (e.currentTarget as HTMLButtonElement).style.color = "#ffffff";
                }}
              >
                <ZoomIn size={12} />
                <span>Pinch &amp; Zoom</span>
              </button>
            )}

            {/* Like button in modal */}
            <button
              onClick={() => onLikeToggle(item.id)}
              style={{
                position: "absolute",
                bottom: "12px",
                right: "12px",
                display: "flex",
                alignItems: "center",
                gap: "6px",
                padding: "6px 12px",
                borderRadius: "9999px",
                background: "rgba(0,0,0,0.75)",
                backdropFilter: "blur(6px)",
                border: isLiked ? "1px solid rgba(239,68,68,0.5)" : `1px solid ${S.borderLight}`,
                cursor: "pointer",
                color: isLiked ? "#ef4444" : "#ffffff",
                fontSize: "12px",
                fontWeight: 600,
              }}
            >
              <Heart size={14} style={{ fill: isLiked ? "#ef4444" : "none" }} />
              {item.likes_count ?? 0}
            </button>
          </div>

          {/* Right: Info, DRM Recipe, and Actions */}
          <div style={{ display: "flex", flexDirection: "column", gap: "16px", justifyContent: "space-between" }}>
            <div>
              {/* Author Attribution & Royalty Split */}
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "12px" }}>
                <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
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
                      fontSize: "13px",
                      fontWeight: 700,
                      overflow: "hidden",
                    }}
                  >
                    {item.author_avatar && (item.author_avatar.startsWith("http") || item.author_avatar.startsWith("/")) ? (
                      <img src={item.author_avatar} alt={item.author_name || "Creator"} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
                    ) : (
                      (item.author_avatar || item.author_name || item.author_handle || "CA").replace(/^@+/, "").slice(0, 2).toUpperCase()
                    )}
                  </div>
                  <div>
                    <h3 style={{ margin: 0, fontSize: "15px", color: S.textPrimary, fontWeight: 700 }}>
                      {item.title || "Community Artwork"}
                    </h3>
                    <p style={{ margin: 0, fontSize: "12px", color: S.textSecondary }}>
                      by @{String(item.author_handle || "creator").replace(/^@+/, "")}
                    </p>
                  </div>
                </div>

                {/* Creator Royalty Badge */}
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: "5px",
                    padding: "4px 10px",
                    borderRadius: "9999px",
                    background: "rgba(16, 185, 129, 0.12)",
                    border: "1px solid rgba(16, 185, 129, 0.3)",
                    color: S.success,
                    fontSize: "11px",
                    fontWeight: 700,
                  }}
                  title="Author receives creator royalty on every remix generation"
                >
                  <Sparkles size={12} />
                  <span>{royaltyPercent}% Royalty</span>
                </div>
              </div>

              {/* Inspiration Prompt Recipe Card (Unmasked & 1-Click Copy) */}
              <div
                style={{
                  background: S.isDark ? "#14141e" : "#f8fafc",
                  border: `1px solid ${S.borderLight}`,
                  borderRadius: "14px",
                  padding: "16px",
                  marginBottom: "16px",
                  display: "flex",
                  flexDirection: "column",
                  gap: "10px",
                }}
              >
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                  <div style={{ display: "flex", alignItems: "center", gap: "6px", color: S.cyan, fontSize: "12px", fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.05em" }}>
                    <Sparkles size={14} />
                    <span>Prompt Recipe</span>
                  </div>
                  <button
                    onClick={handleCopyPrompt}
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: "5px",
                      padding: "5px 10px",
                      borderRadius: "8px",
                      background: isCopied ? "rgba(16, 185, 129, 0.15)" : "rgba(255, 255, 255, 0.08)",
                      border: isCopied ? "1px solid rgba(16, 185, 129, 0.4)" : `1px solid ${S.borderLight}`,
                      color: isCopied ? S.success : S.textPrimary,
                      fontSize: "11px",
                      fontWeight: 600,
                      cursor: "pointer",
                      transition: "all 0.15s ease",
                    }}
                  >
                    {isCopied ? <Check size={12} /> : <Copy size={12} />}
                    <span>{isCopied ? "Copied!" : "Copy Prompt"}</span>
                  </button>
                </div>

                <p style={{ margin: 0, fontSize: "13px", color: S.isDark ? "#e2e8f0" : "#161616", lineHeight: 1.6 }}>
                  {effectivePrompt}
                </p>

                {/* Tag Pills */}
                {Array.isArray(item.tags) && item.tags.length > 0 && (
                  <div style={{ display: "flex", flexWrap: "wrap", gap: "6px", marginTop: "4px" }}>
                    {item.tags.map((tag) => (
                      <span
                        key={tag}
                        style={{
                          fontSize: "11px",
                          padding: "2px 8px",
                          borderRadius: "6px",
                          background: "rgba(232, 125, 179, 0.08)",
                          border: "1px solid rgba(232, 125, 179, 0.2)",
                          color: S.cyan,
                          fontWeight: 500,
                        }}
                      >
                        #{tag}
                      </span>
                    ))}
                  </div>
                )}

                {/* Negative Prompt Collapsible (if available) */}
                {item.negative_prompt && (
                  <div style={{ marginTop: "4px", borderTop: `1px solid ${S.borderLight}`, paddingTop: "8px" }}>
                    <button
                      onClick={() => setShowNegative(!showNegative)}
                      style={{
                        background: "none",
                        border: "none",
                        padding: 0,
                        color: S.textMuted,
                        fontSize: "11px",
                        cursor: "pointer",
                        display: "flex",
                        alignItems: "center",
                        gap: "4px",
                      }}
                    >
                      <ChevronDown size={12} style={{ transform: showNegative ? "rotate(180deg)" : "none", transition: "transform 0.15s" }} />
                      <span>{showNegative ? "Hide Negative Prompt" : "Show Negative Prompt"}</span>
                    </button>
                    {showNegative && (
                      <p style={{ margin: "6px 0 0", fontSize: "11px", color: S.textSecondary, fontStyle: "italic", lineHeight: 1.4 }}>
                        {item.negative_prompt}
                      </p>
                    )}
                  </div>
                )}
              </div>

              {/* Remix stats */}
              <div style={{ display: "flex", gap: "16px", fontSize: "12px", color: S.textMuted }}>
                <span>⚡ {item.remix_count ?? 0} Community remixes</span>
                <span>•</span>
                <span>Model: {item.model}</span>
                {item.aspect_ratio && (
                  <>
                    <span>•</span>
                    <span>Ratio: {item.aspect_ratio}</span>
                  </>
                )}
              </div>
            </div>

            {/* Tri-Action Buttons (MeiGen Parity with Direct Studio Handover) */}
            <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
              {/* 1. Use as Prompt */}
              <button
                id="btn-use-as-prompt"
                onClick={() => {
                  onClose();
                  router.push(
                    `/studio?prompt=${encodeURIComponent(effectivePrompt)}&remixPromptId=${item.id}&aspectRatio=${encodeURIComponent(item.aspect_ratio || '1:1')}`
                  );
                }}
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: "8px",
                  padding: "12px 16px",
                  borderRadius: "38px",
                  background: "var(--grad-ai-cosmic, linear-gradient(90deg, #946DF0 0%, #E87DB3 53.6%, #F3B178 100%))",
                  border: "none",
                  color: "#000000",
                  fontSize: "13px",
                  fontWeight: 700,
                  cursor: "pointer",
                  boxShadow: "0 0 16px rgba(232, 125, 179, 0.35)",
                  transition: "all 0.15s",
                }}
                onMouseEnter={(e) => ((e.currentTarget as HTMLButtonElement).style.opacity = "0.9")}
                onMouseLeave={(e) => ((e.currentTarget as HTMLButtonElement).style.opacity = "1")}
              >
                <Wand2 size={16} />
                Use as Prompt in Studio
              </button>

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px" }}>
                {/* 2. Use as Ref */}
                <button
                  id="btn-use-as-ref"
                  onClick={() => {
                    onClose();
                    router.push(
                      `/studio?imageUrl=${encodeURIComponent(item.image_url)}&remixPromptId=${item.id}&prompt=${encodeURIComponent(effectivePrompt)}`
                    );
                  }}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    gap: "6px",
                    padding: "10px",
                    borderRadius: "10px",
                    background: "rgba(255, 255, 255, 0.05)",
                    border: `1px solid ${S.borderLight}`,
                    color: S.textPrimary,
                    fontSize: "12px",
                    fontWeight: 600,
                    cursor: "pointer",
                    transition: "all 0.15s",
                  }}
                  onMouseEnter={(e) => {
                    (e.currentTarget as HTMLButtonElement).style.borderColor = S.cyan;
                    (e.currentTarget as HTMLButtonElement).style.color = S.cyan;
                  }}
                  onMouseLeave={(e) => {
                    (e.currentTarget as HTMLButtonElement).style.borderColor = S.borderLight;
                    (e.currentTarget as HTMLButtonElement).style.color = S.textPrimary;
                  }}
                >
                  <ImageIcon size={14} />
                  Use as Ref
                </button>

                {/* 3. Remix on My Photo */}
                <button
                  id="btn-remix-my-photo"
                  onClick={() => {
                    onClose();
                    if (onRemixPhoto) {
                      onRemixPhoto(item);
                    } else {
                      router.push(
                        `/studio?faceLock=true&remixPromptId=${item.id}&prompt=${encodeURIComponent(effectivePrompt)}&imageUrl=${encodeURIComponent(item.image_url)}`
                      );
                    }
                  }}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    gap: "6px",
                    padding: "10px",
                    borderRadius: "10px",
                    background: "rgba(168, 85, 247, 0.12)",
                    border: "1px solid rgba(168, 85, 247, 0.3)",
                    color: "#c084fc",
                    fontSize: "12px",
                    fontWeight: 600,
                    cursor: "pointer",
                    transition: "all 0.15s",
                  }}
                  onMouseEnter={(e) => {
                    (e.currentTarget as HTMLButtonElement).style.background = "rgba(168, 85, 247, 0.22)";
                    (e.currentTarget as HTMLButtonElement).style.borderColor = "#c084fc";
                  }}
                  onMouseLeave={(e) => {
                    (e.currentTarget as HTMLButtonElement).style.background = "rgba(168, 85, 247, 0.12)";
                    (e.currentTarget as HTMLButtonElement).style.borderColor = "rgba(168, 85, 247, 0.3)";
                  }}
                >
                  <Camera size={14} />
                  ⚡ Remix on My Photo
                </button>
              </div>

              {/* 4. Bookmark to Saved Gallery */}
              <button
                onClick={() => onBookmarkToggle(item)}
                style={{
                  marginTop: "10px",
                  width: "100%",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: "8px",
                  padding: "10px",
                  borderRadius: "10px",
                  background: isBookmarked ? "rgba(232, 125, 179, 0.15)" : "rgba(255, 255, 255, 0.04)",
                  border: isBookmarked ? "1px solid rgba(232, 125, 179, 0.45)" : `1px solid ${S.borderLight}`,
                  color: isBookmarked ? S.cyan : S.textPrimary,
                  fontSize: "12px",
                  fontWeight: 600,
                  cursor: "pointer",
                  transition: "all 0.15s",
                }}
              >
                <Bookmark size={14} style={{ fill: isBookmarked ? S.cyan : "none" }} />
                {isBookmarked ? "Saved in Your Gallery (Tap to Remove)" : "Save to Saved Gallery"}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════════
   GALLERY CARD (DRM Compliant with Masked Summary)
═══════════════════════════════════════════════════════════════ */
function GalleryCard({
  item,
  onClick,
  onLikeToggle,
  isLiked,
  onBookmarkToggle,
  isBookmarked,
  onZoom,
}: {
  item: Artwork;
  onClick: () => void;
  onLikeToggle: (id: string) => void;
  isLiked: boolean;
  onBookmarkToggle: (item: Artwork) => void;
  isBookmarked: boolean;
  onZoom?: (item: Artwork) => void;
}) {
  const router = useRouter();
  const { colors: S } = useTheme();
  const [hovered, setHovered] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const explorePollinationsKey = process.env.NEXT_PUBLIC_POLLINATIONS_API_KEY || "";
  const [imgSrc, setImgSrc] = useState(
    item.image_url ||
    `https://gen.pollinations.ai/image/${encP(item.prompt)}?model=flux&width=512&height=${item.height || 360
    }&seed=${item.seed}&nologo=true&key=${explorePollinationsKey}`
  );

  const displayH = Math.min(480, Math.max(280, item.height || 360));
  const fallback =
    item.fallback_url ||
    "https://images.unsplash.com/photo-1578632767115-351597cf2477?q=80&w=600&auto=format&fit=crop";

  return (
    <div
      onClick={onClick}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      style={{
        borderRadius: "14px",
        overflow: "hidden",
        position: "relative",
        cursor: "pointer",
        height: displayH,
        background: S.isDark ? "#08080c" : S.surfaceLight,
        border: hovered ? `1.5px solid ${S.cyan}` : `1.5px solid ${S.cardBorder}`,
        transition: "border-color 0.2s, transform 0.2s, box-shadow 0.2s",
        transform: hovered ? "translateY(-3px)" : "translateY(0)",
        boxShadow: hovered ? "0 12px 30px rgba(232, 125, 179, 0.25)" : "none",
      }}
    >
      {/* Shimmer while loading */}
      {!loaded && (
        <div
          style={{
            position: "absolute",
            inset: 0,
            background: S.isDark ? "linear-gradient(90deg, #0E0E0E 25%, #1C1C1C 50%, #0E0E0E 75%)" : "linear-gradient(90deg, #e2e8f0 25%, #f1f5f9 50%, #e2e8f0 75%)",
            backgroundSize: "200% 100%",
            animation: "shimmer 1.5s infinite",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <div
            style={{
              width: "28px",
              height: "28px",
              borderRadius: "50%",
              border: "2px solid #1C1C1C",
              borderTopColor: S.cyan,
              animation: "spin 0.8s linear infinite",
            }}
          />
        </div>
      )}

      <img
        src={imgSrc}
        alt={item.title || "Community creation"}
        loading="lazy"
        onLoad={() => setLoaded(true)}
        onError={() => {
          if (imgSrc !== fallback) {
            setImgSrc(fallback);
          }
          setLoaded(true);
        }}
        style={{
          width: "100%",
          height: "100%",
          objectFit: "cover",
          objectPosition: "center",
          display: "block",
          opacity: loaded ? 1 : 0,
          transition: "opacity 0.3s, transform 0.4s",
          transform: hovered ? "scale(1.04)" : "scale(1)",
        }}
      />

      {/* Category Pill Top-Left */}
      <div
        style={{
          position: "absolute",
          top: "10px",
          left: "10px",
          display: "flex",
          alignItems: "center",
          gap: "6px",
          zIndex: 3,
        }}
      >
        <button
          onClick={(e) => {
            e.stopPropagation();
            router.push(`/explore/category/${encodeURIComponent(item.category.toLowerCase())}`);
          }}
          title={`Explore all ${item.category} creations`}
          style={{
            padding: "3px 8px",
            borderRadius: "6px",
            background: "rgba(0,0,0,0.75)",
            backdropFilter: "blur(6px)",
            fontSize: "11px",
            fontWeight: 700,
            color: S.cyan,
            border: "1px solid rgba(232, 125, 179,0.3)",
            cursor: "pointer",
            opacity: hovered ? 1 : 0,
            transform: hovered ? "translateY(0)" : "translateY(-4px)",
            pointerEvents: hovered ? "auto" : "none",
            transition: "opacity 0.2s ease, transform 0.2s ease, border-color 0.15s",
          }}
          onMouseEnter={(e) => {
            (e.currentTarget as HTMLButtonElement).style.transform = "scale(1.06)";
            (e.currentTarget as HTMLButtonElement).style.borderColor = S.cyan;
          }}
          onMouseLeave={(e) => {
            (e.currentTarget as HTMLButtonElement).style.transform = hovered ? "translateY(0)" : "translateY(-4px)";
            (e.currentTarget as HTMLButtonElement).style.borderColor = "rgba(232, 125, 179,0.3)";
          }}
        >
          {item.category}
        </button>
      </div>

      {/* Top-Right Action Controls (Magnifier Zoom, Bookmark & Like - Hover-Only Reveal) */}
      <div
        style={{
          position: "absolute",
          top: "10px",
          right: "10px",
          display: "flex",
          alignItems: "center",
          gap: "6px",
          zIndex: 3,
          opacity: hovered ? 1 : 0.85,
          transform: "translateY(0)",
          pointerEvents: "auto",
          transition: "opacity 0.2s ease, transform 0.2s ease",
        }}
      >
        {/* Quick Lightbox Zoom Button */}
        {onZoom && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onZoom(item);
            }}
            title="Full-Screen Zoom"
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              width: "30px",
              height: "30px",
              borderRadius: "7px",
              background: "rgba(0,0,0,0.75)",
              backdropFilter: "blur(6px)",
              border: "1px solid rgba(255,255,255,0.18)",
              cursor: "pointer",
              color: "#cbd5e1",
              transition: "all 0.15s",
            }}
            onMouseEnter={(e) => {
              (e.currentTarget as HTMLButtonElement).style.borderColor = "#E87DB3";
              (e.currentTarget as HTMLButtonElement).style.color = "#E87DB3";
            }}
            onMouseLeave={(e) => {
              (e.currentTarget as HTMLButtonElement).style.borderColor = "rgba(255,255,255,0.18)";
              (e.currentTarget as HTMLButtonElement).style.color = "#cbd5e1";
            }}
          >
            <ZoomIn size={13} />
          </button>
        )}

        {/* Bookmark / Save Button */}
        <button
          onClick={(e) => {
            e.stopPropagation();
            onBookmarkToggle(item);
          }}
          title={isBookmarked ? "Saved in your gallery (click to remove)" : "Save to gallery"}
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            width: "30px",
            height: "30px",
            borderRadius: "7px",
            background: isBookmarked ? "rgba(232, 125, 179, 0.28)" : "rgba(0,0,0,0.75)",
            backdropFilter: "blur(6px)",
            border: isBookmarked ? "1.5px solid #E87DB3" : "1px solid rgba(255,255,255,0.18)",
            cursor: "pointer",
            color: isBookmarked ? "#E87DB3" : "#cbd5e1",
            boxShadow: isBookmarked ? "0 0 14px rgba(232, 125, 179, 0.55)" : "none",
            transition: "all 0.15s",
          }}
          onMouseEnter={(e) => {
            (e.currentTarget as HTMLButtonElement).style.borderColor = "#E87DB3";
            (e.currentTarget as HTMLButtonElement).style.color = "#E87DB3";
          }}
          onMouseLeave={(e) => {
            (e.currentTarget as HTMLButtonElement).style.borderColor = isBookmarked ? "#E87DB3" : "rgba(255,255,255,0.18)";
            (e.currentTarget as HTMLButtonElement).style.color = isBookmarked ? "#E87DB3" : "#cbd5e1";
          }}
        >
          <Bookmark
            size={14}
            style={{
              fill: isBookmarked ? "#E87DB3" : "none",
              stroke: isBookmarked ? "#E87DB3" : "currentColor",
            }}
          />
        </button>

        {/* Like Button */}
        <button
          onClick={(e) => {
            e.stopPropagation();
            onLikeToggle(item.id);
          }}
          style={{
            display: "flex",
            alignItems: "center",
            gap: "5px",
            padding: "4px 8px",
            height: "28px",
            borderRadius: "6px",
            background: "rgba(0,0,0,0.75)",
            backdropFilter: "blur(6px)",
            border: isLiked ? "1px solid rgba(239,68,68,0.5)" : "1px solid rgba(255,255,255,0.1)",
            cursor: "pointer",
            color: isLiked ? "#ef4444" : "#9ca3af",
            fontSize: "12px",
            fontWeight: 600,
            transition: "all 0.15s",
          }}
        >
          <Heart size={12} style={{ fill: isLiked ? "#ef4444" : "none" }} />
          {item.likes_count ?? 0}
        </button>
      </div>

      {/* Hover Overlay */}
      <div
        style={{
          position: "absolute",
          inset: 0,
          background: "linear-gradient(to top, rgba(0,0,0,0.92) 0%, rgba(0,0,0,0.2) 50%, transparent 100%)",
          opacity: hovered ? 1 : 0,
          transition: "opacity 0.25s",
        }}
      />

      {/* Bottom Info Bar */}
      <div
        style={{
          position: "absolute",
          bottom: 0,
          left: 0,
          right: 0,
          padding: "12px",
          opacity: hovered ? 1 : 0,
          transform: hovered ? "translateY(0)" : "translateY(8px)",
          transition: "opacity 0.25s, transform 0.25s",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
          <div
            style={{
              width: "26px",
              height: "26px",
              borderRadius: "50%",
              background: "linear-gradient(90deg, #946DF0 0%, #E87DB3 53.6%, #F3B178 100%)",
                      color: "#000000",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontSize: "11px",
              fontWeight: 700,
              flexShrink: 0,
              overflow: "hidden",
            }}
          >
            {item.author_avatar && (item.author_avatar.startsWith("http") || item.author_avatar.startsWith("/")) ? (
              <img src={item.author_avatar} alt={item.author_name || "Creator"} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
            ) : (
              (item.author_avatar || item.author_name || item.author_handle || "CA").replace(/^@+/, "").slice(0, 2).toUpperCase()
            )}
          </div>
          <span style={{ fontSize: "12px", color: "#e5e7eb", fontWeight: 500 }}>
            {item.author_name && item.author_name !== "Creator"
              ? item.author_name
              : `@${String(item.author_handle || "creator").replace(/^@+/, "")}`}
          </span>
        </div>

        <div style={{ fontSize: "11px", color: S.cyan, fontWeight: 600 }}>
          ⚡ {item.remix_count ?? 0} remixes
        </div>
      </div>
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════════
   MAIN EXPLORE PAGE COMPONENT
═══════════════════════════════════════════════════════════════ */
const BASIC_THEME_STYLES = [
  { label: "AI Trending", slug: "ai-trending", preview: "/assets/images/basic/theme_ai_trending.png" },
  { label: "Pre-Wedding", slug: "prewedding", preview: "/assets/images/basic/theme_prewedding.png" },
  { label: "Valentine's Day", slug: "valentines-day", preview: "/assets/images/basic/theme_valentine.png" },
  { label: "Birthday’s", slug: "birthdays", preview: "/assets/images/basic/theme_birthday.png" },
  { label: "Love", slug: "love", preview: "/assets/images/basic/theme_love.png" },
];

export default function ExplorePage() {
  const router = useRouter();
  const { colors: S, appMode } = useTheme();
  const { openTrending } = useDrawer();
  const { isAuthenticated, gateOpen, actionLabel, requireAuth, closeGate } = useGuestAuthGate();
  const [items, setItems] = useState<Artwork[]>([]);
  const [basicTemplates, setBasicTemplates] = useState<PublicTemplateItem[]>([]);
  const [basicLoading, setBasicLoading] = useState<boolean>(false);
  const [basicCategory, setBasicCategory] = useState<string>("AI Trending");
  const [basicSearch, setBasicSearch] = useState<string>("");
  const [category, setCategory] = useState("All");
  const [categoriesList, setCategoriesList] = useState<CategoryItem[]>(CANONICAL_CATEGORIES);
  const [selectedModel, setSelectedModel] = useState("All Models");
  const [selectedRatio, setSelectedRatio] = useState("All");
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedArtwork, setSelectedArtwork] = useState<Artwork | null>(null);
  const [selectedTemplateForRemix, setSelectedTemplateForRemix] = useState<Artwork | null>(null);
  const [selectedBasicTemplate, setSelectedBasicTemplate] = useState<PublicTemplateItem | null>(null);
  const [collectionSaveTarget, setCollectionSaveTarget] = useState<Artwork | null>(null);
  const [lightboxArtwork, setLightboxArtwork] = useState<Artwork | null>(null);
  const [likedMap, setLikedMap] = useState<Record<string, boolean>>({});
  const [bookmarkedMap, setBookmarkedMap] = useState<Record<string, boolean>>({});
  const likingInFlightRef = useRef<Set<string>>(new Set());

  const syncBookmarks = async (artworksList: Artwork[]) => {
    try {
      const { fetchBookmarks } = await import("@/lib/supabase/db");
      await fetchBookmarks();
    } catch {}
    const bMap: Record<string, boolean> = {};
    artworksList.forEach((item) => {
      bMap[item.id] = isArtworkBookmarked(item.id, item.image_url);
    });
    setBookmarkedMap(bMap);
  };

  useEffect(() => {
    fetchCategories().then((cats) => {
      if (Array.isArray(cats) && cats.length > 0) {
        setCategoriesList(cats);
      }
    });

    fetchArtworks().then((data) => {
      setItems(data);
      const lMap: Record<string, boolean> = {};
      data.forEach((item) => {
        if (item.is_liked) lMap[item.id] = true;
      });
      setLikedMap(lMap);
      syncBookmarks(data);
    });

    const handleUpdate = () => {
      setItems((currentItems) => {
        syncBookmarks(currentItems);
        return currentItems;
      });
    };

    let lastFocusSync = Date.now();
    const syncOnFocus = () => {
      if (document.visibilityState === "hidden") return;
      const now = Date.now();
      if (now - lastFocusSync < 15000) return;
      lastFocusSync = now;
      fetchArtworks().then((data) => {
        setItems(data);
        const lMap: Record<string, boolean> = {};
        data.forEach((item) => {
          if (item.is_liked) lMap[item.id] = true;
        });
        setLikedMap(lMap);
        syncBookmarks(data);
      });
    };

    window.addEventListener("craftai_bookmarks_updated", handleUpdate);
    window.addEventListener("focus", syncOnFocus);
    document.addEventListener("visibilitychange", syncOnFocus);
    return () => {
      window.removeEventListener("craftai_bookmarks_updated", handleUpdate);
      window.removeEventListener("focus", syncOnFocus);
      document.removeEventListener("visibilitychange", syncOnFocus);
    };
  }, []);

  useEffect(() => {
    if (!isAuthenticated) {
      setLikedMap({});
      setBookmarkedMap({});
      return;
    }
    let active = true;
    let channel: any = null;
    let sbClient: any = null;

    import("@/lib/supabase/client").then(({ createClient }) => {
      if (!active) return;
      sbClient = createClient();
      if (!sbClient) return;
      sbClient.auth.getUser().then(({ data }: { data: { user: { id: string } | null } }) => {
        const uid = data?.user?.id;
        if (!active || !uid) return;
        channel = sbClient
          .channel(`explore_live_${uid}_${Date.now()}`)
          .on(
            "postgres_changes",
            { event: "UPDATE", schema: "public", table: "explore_prompts" },
            (payload: any) => {
              const row = payload?.new;
              if (!row?.id) return;
              const pid = String(row.id);
              setItems((prev) =>
                prev.map((item) =>
                  item.id === pid
                    ? {
                        ...item,
                        likes_count: Number(row.likes_count ?? item.likes_count ?? 0),
                        downloads_count: Number(row.downloads_count ?? item.downloads_count ?? 0),
                        remix_count: Number(row.total_remixes ?? row.remixes_count ?? item.remix_count ?? 0),
                      }
                    : item
                )
              );
            }
          )
          .on(
            "postgres_changes",
            { event: "INSERT", schema: "public", table: "prompt_likes", filter: `user_id=eq.${uid}` },
            (payload: any) => {
              const pid = payload?.new?.prompt_id ? String(payload.new.prompt_id) : "";
              if (!pid) return;
              setLikedMap((prev) => ({ ...prev, [pid]: true }));
              setItems((prev) =>
                prev.map((item) => (item.id === pid ? { ...item, is_liked: true } : item))
              );
            }
          )
          .on(
            "postgres_changes",
            { event: "DELETE", schema: "public", table: "prompt_likes", filter: `user_id=eq.${uid}` },
            (payload: any) => {
              const pid = payload?.old?.prompt_id ? String(payload.old.prompt_id) : "";
              if (!pid) return;
              setLikedMap((prev) => ({ ...prev, [pid]: false }));
              setItems((prev) =>
                prev.map((item) => (item.id === pid ? { ...item, is_liked: false } : item))
              );
            }
          )
          .on(
            "postgres_changes",
            { event: "*", schema: "public", table: "collection_items", filter: `user_id=eq.${uid}` },
            () => {
              setItems((currentItems) => {
                syncBookmarks(currentItems);
                return currentItems;
              });
            }
          )
          .subscribe();
      });
    });

    return () => {
      active = false;
      if (sbClient && channel) {
        try {
          sbClient.removeChannel(channel);
        } catch {}
      }
    };
  }, [isAuthenticated]);

  const handleLikeToggle = async (id: string) => {
    if (!requireAuth("like creations")) return;
    if (likingInFlightRef.current.has(id)) return;
    likingInFlightRef.current.add(id);
    const nextIsLiked = !likedMap[id];
    setLikedMap((prev) => ({ ...prev, [id]: nextIsLiked }));
    setItems((prev) =>
      prev.map((item) =>
        item.id === id
          ? {
              ...item,
              is_liked: nextIsLiked,
              likes_count: nextIsLiked
                ? (item.likes_count || 0) + 1
                : Math.max(0, (item.likes_count || 1) - 1),
            }
          : item
      )
    );
    try {
      const serverCount = await toggleArtworkLike(id, nextIsLiked);
      if (serverCount >= 0) {
        setItems((prev) =>
          prev.map((item) => (item.id === id ? { ...item, likes_count: serverCount } : item))
        );
      }
    } finally {
      likingInFlightRef.current.delete(id);
    }
  };

  const handleBookmarkToggle = (item: Artwork) => {
    if (!requireAuth("save creations")) return;
    const isSaved = Boolean(bookmarkedMap[item.id]);
    if (isSaved) {
      removePrivateArtwork(item.id);
      removePrivateArtwork(item.image_url);
      setBookmarkedMap((prev) => ({ ...prev, [item.id]: false }));
    } else {
      setCollectionSaveTarget(item);
    }
  };

  const filtered = useMemo(() => {
    const normalize = (val: string) => val.toLowerCase().replace(/[^a-z0-9]/g, "");
    let result = items;
    if (category !== "All") {
      const targetCat = normalize(category);
      result = result.filter((i) => normalize(i.category || "") === targetCat);
    }

    if (selectedModel !== "All Models") {
      result = result.filter((i) => {
        const itemModel = (i.model || "").toLowerCase();
        const target = selectedModel.toLowerCase();
        if (target.includes("flux")) return itemModel.includes("flux");
        if (target.includes("turbo")) return itemModel.includes("turbo");
        if (target.includes("realvis")) return itemModel.includes("realvis");
        if (target.includes("gemini") || target.includes("imagen")) return itemModel.includes("gemini") || itemModel.includes("imagen");
        if (target.includes("sdxl") || target.includes("stable diffusion")) return itemModel.includes("sdxl") || itemModel.includes("stable");
        return itemModel.includes(target);
      });
    }

    if (selectedRatio !== "All" && selectedRatio !== "All Ratios") {
      result = result.filter((i) => {
        const r = (i.aspect_ratio || "").toLowerCase();
        if (selectedRatio.includes("1:1")) {
          return r.includes("1:1") || (!i.aspect_ratio && (!i.height || i.height === 360));
        }
        if (selectedRatio.includes("9:16")) {
          return r.includes("9:16") || (i.height && i.height >= 480);
        }
        if (selectedRatio.includes("4:5")) {
          return r.includes("4:5") || (i.height && i.height > 360 && i.height < 480);
        }
        if (selectedRatio.includes("16:9")) {
          return r.includes("16:9") || (i.width && i.height && i.width > i.height);
        }
        return true;
      });
    }

    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      result = result.filter(
        (i) =>
          (i.title && i.title.toLowerCase().includes(q)) ||
          (i.masked_summary && i.masked_summary.toLowerCase().includes(q)) ||
          (i.author_handle && i.author_handle.toLowerCase().includes(q)) ||
          (i.category && i.category.toLowerCase().includes(q)) ||
          (i.model && i.model.toLowerCase().includes(q))
      );
    }
    return result;
  }, [items, category, selectedModel, selectedRatio, searchQuery]);

  const [colCount, setColCount] = useState(4);

  useEffect(() => {
    const handleResize = () => {
      const w = window.innerWidth;
      if (w < 640) setColCount(1);
      else if (w < 1024) setColCount(2);
      else if (w < 1440) setColCount(3);
      else setColCount(4);
    };
    handleResize();
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  useEffect(() => {
    if (appMode !== "basic") return;
    setBasicCategory("AI Trending");
    setBasicSearch("");
    let mounted = true;
    setBasicLoading(true);
    fetchPublicTemplates("basic")
      .then((templates) => {
        if (mounted) setBasicTemplates(templates);
      })
      .finally(() => {
        if (mounted) setBasicLoading(false);
      });
    return () => {
      mounted = false;
    };
  }, [appMode]);

  const filteredBasicTemplates = useMemo(() => {
    const normalize = (val: string) => val.toLowerCase().replace(/[^a-z0-9]/g, "");
    const selectedStyle = BASIC_THEME_STYLES.find((s) => s.label === basicCategory);
    let result = basicTemplates;

    if (basicCategory === "AI Trending") {
      result = result.filter(
        (t) => t.is_trending || normalize(t.category_slug) === "aitrending"
      );
    } else if (selectedStyle) {
      const targetSlug = normalize(selectedStyle.slug);
      const targetLabel = normalize(basicCategory);
      result = result.filter((t) => {
        const tplCat = normalize(t.category_slug || "");
        return (
          tplCat === targetSlug ||
          tplCat === targetLabel ||
          (targetSlug === "birthdays" && tplCat === "birthday") ||
          (targetSlug === "valentinesday" && tplCat.includes("valentine"))
        );
      });
    }

    if (basicSearch.trim()) {
      const q = basicSearch.trim().toLowerCase();
      result = result.filter(
        (t) =>
          t.title.toLowerCase().includes(q) ||
          (t.tagline || "").toLowerCase().includes(q) ||
          t.category_slug.toLowerCase().includes(q)
      );
    }
    return result;
  }, [basicTemplates, basicCategory, basicSearch]);

  const handleBasicTemplateCreate = (tpl: PublicTemplateItem) => {
    setSelectedBasicTemplate(tpl);
  };

  const cols = useMemo(() => {
    const arr: Artwork[][] = Array.from({ length: colCount }, () => []);
    filtered.forEach((item, i) => {
      arr[i % colCount].push(item);
    });
    return arr;
  }, [filtered, colCount]);

  useEffect(() => {
    if (appMode === "basic") {
      setSelectedArtwork(null);
      setCollectionSaveTarget(null);
      setLightboxArtwork(null);
      setSelectedTemplateForRemix(null);
    }
  }, [appMode]);

  if (appMode === "basic") {
    return (
      <div style={{ minHeight: "100%", background: S.background, display: "flex", flexDirection: "column" }}>
        {/* ── Basic Mode Theme Style Header & Selector ─────────── */}
        <div
          style={{
            padding: "18px clamp(14px, 3vw, 28px) 14px",
            borderBottom: `1px solid ${S.borderLight}`,
            display: "flex",
            flexDirection: "column",
            gap: "14px",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "12px", flexWrap: "wrap" }}>
            <h2 style={{ margin: 0, fontSize: "18px", fontWeight: 700, color: S.textPrimary }}>
              Theme style
            </h2>
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: "8px",
                padding: "0 12px",
                height: "36px",
                borderRadius: "9999px",
                background: S.surface,
                border: `1px solid ${S.border}`,
                minWidth: "220px",
              }}
            >
              <Search size={14} style={{ color: S.textMuted, flexShrink: 0 }} />
              <input
                type="text"
                value={basicSearch}
                onChange={(e) => setBasicSearch(e.target.value)}
                placeholder="Search theme or idea..."
                className="placeholder:text-[#94a3b8] placeholder:opacity-100"
                style={{
                  background: "transparent",
                  border: "none",
                  outline: "none",
                  color: S.textPrimary,
                  fontSize: "13px",
                  width: "100%",
                }}
              />
            </div>
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: "18px", overflowX: "auto", paddingBottom: "4px" }}>
            {BASIC_THEME_STYLES.map((styleItem) => {
              const active = basicCategory === styleItem.label;
              const thumbUrl = styleItem.preview;
              return (
                <button
                  key={styleItem.slug}
                  type="button"
                  onClick={() => setBasicCategory(styleItem.label)}
                  style={{
                    display: "flex",
                    flexDirection: "column",
                    alignItems: "center",
                    gap: "7px",
                    background: "transparent",
                    border: "none",
                    cursor: "pointer",
                    padding: 0,
                    flexShrink: 0,
                  }}
                >
                  <div
                    style={{
                      width: "66px",
                      height: "66px",
                      borderRadius: "50%",
                      padding: "2px",
                      background: active
                        ? "linear-gradient(135deg, #946DF0 0%, #E87DB3 53.6%, #F3B178 100%)"
                        : S.border,
                      transition: "transform 0.15s ease",
                    }}
                  >
                    <img
                      src={thumbUrl}
                      alt={styleItem.label}
                      style={{
                        width: "100%",
                        height: "100%",
                        borderRadius: "50%",
                        objectFit: "cover",
                        display: "block",
                      }}
                    />
                  </div>
                  <span
                    style={{
                      fontSize: "12px",
                      fontWeight: active ? 700 : 500,
                      color: active ? S.textPrimary : S.textSecondary,
                      whiteSpace: "nowrap",
                    }}
                  >
                    {styleItem.label}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* ── Basic Mode Suggestions Grid (No Like Icon) ───────── */}
        <div style={{ padding: "18px clamp(14px, 3vw, 28px) 96px", flex: 1 }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "14px" }}>
            <h3 style={{ margin: 0, fontSize: "16px", fontWeight: 700, color: S.textPrimary }}>
              Suggestions
            </h3>
            <span style={{ fontSize: "12px", color: S.textSecondary }}>
              {filteredBasicTemplates.length} templates
            </span>
          </div>

          {basicLoading ? (
            <ThemeLoader size="lg" label="Loading templates..." sublabel="Fetching Basic Mode styles for you" />
          ) : filteredBasicTemplates.length === 0 ? (
            <div style={{ color: S.textSecondary, fontSize: "13px", padding: "40px 16px", textAlign: "center", display: "flex", flexDirection: "column", alignItems: "center", gap: "12px" }}>
              <div>No templates available in {basicCategory} right now.</div>
              {basicCategory !== "AI Trending" && (
                <button
                  type="button"
                  onClick={() => {
                    setBasicCategory("AI Trending");
                    setBasicSearch("");
                  }}
                  style={{
                    padding: "8px 16px",
                    borderRadius: "9999px",
                    background: S.surfaceLight,
                    border: `1px solid ${S.border}`,
                    color: S.textPrimary,
                    fontSize: "12.5px",
                    fontWeight: 600,
                    cursor: "pointer",
                  }}
                >
                  Show AI Trending
                </button>
              )}
            </div>
          ) : (
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fill, minmax(195px, 240px))",
                gap: "16px",
              }}
            >
              {filteredBasicTemplates.map((tpl) => {
                const isAi = tpl.render_mode !== "local_compose" || tpl.face_lock;
                return (
                  <div
                    key={tpl.id}
                    style={{
                      borderRadius: "18px",
                      overflow: "hidden",
                      background: S.surface,
                      border: `1px solid ${S.border}`,
                      position: "relative",
                      display: "flex",
                      flexDirection: "column",
                      aspectRatio: "4 / 5",
                    }}
                  >
                    <div style={{ position: "relative", flex: 1, width: "100%", height: "100%", background: S.surfaceLight }}>
                      <img
                        src={tpl.preview_image_url}
                        alt={tpl.title}
                        style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }}
                      />
                      {isAi && (
                        <span
                          style={{
                            position: "absolute",
                            top: "10px",
                            left: "10px",
                            padding: "4px 9px",
                            borderRadius: "9999px",
                            background: "rgba(15, 23, 42, 0.72)",
                            border: "1px solid rgba(255, 255, 255, 0.18)",
                            color: "#ffffff",
                            fontSize: "11px",
                            fontWeight: 700,
                            display: "inline-flex",
                            alignItems: "center",
                            gap: "4px",
                          }}
                        >
                          <Sparkles size={11} />
                          AI
                        </span>
                      )}
                      <div
                        style={{
                          position: "absolute",
                          inset: "auto 0 0 0",
                          padding: "36px 12px 12px",
                          background: "linear-gradient(180deg, transparent 0%, rgba(0, 0, 0, 0.82) 100%)",
                          display: "flex",
                          flexDirection: "column",
                          gap: "8px",
                        }}
                      >
                        <div>
                          <div style={{ fontSize: "14px", fontWeight: 700, color: "#ffffff", lineHeight: 1.25 }}>
                            {tpl.title}
                          </div>
                          {tpl.tagline && (
                            <div style={{ fontSize: "11.5px", color: "rgba(255, 255, 255, 0.78)", marginTop: "2px" }}>
                              {tpl.tagline}
                            </div>
                          )}
                        </div>
                        <button
                          type="button"
                          onClick={() => handleBasicTemplateCreate(tpl)}
                          style={{
                            width: "100%",
                            height: "36px",
                            borderRadius: "9999px",
                            border: "none",
                            background: "linear-gradient(90deg, #946DF0 0%, #E87DB3 53.6%, #F3B178 100%)",
                            color: "#000000",
                            fontSize: "12.5px",
                            fontWeight: 700,
                            cursor: "pointer",
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                            gap: "6px",
                          }}
                        >
                          <Sparkles size={13} />
                          <span>
                            {tpl.cta_label || "Create"} | {tpl.credit_cost} Cr
                          </span>
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {selectedBasicTemplate && (
          <BasicCreateModal
            template={selectedBasicTemplate}
            onClose={() => setSelectedBasicTemplate(null)}
          />
        )}

        {selectedTemplateForRemix && (
          <TemplatePhotoRemixModal
            template={selectedTemplateForRemix}
            onClose={() => setSelectedTemplateForRemix(null)}
          />
        )}

        <GuestAuthGateModal
          open={gateOpen}
          actionLabel={actionLabel}
          onClose={closeGate}
        />
      </div>
    );
  }

  return (
    <div style={{ minHeight: "100%", background: S.background, display: "flex", flexDirection: "column" }}>
      {/* ── Top Filter Bar & Trending Ideas (Mobile Pro Parity) ── */}
      <div
        style={{
          borderBottom: `1px solid ${S.borderLight}`,
          background: S.background,
          padding: "14px clamp(12px, 3vw, 24px)",
          display: "flex",
          flexDirection: "column",
          gap: "12px",
        }}
      >
        {items.length > 0 && (
          <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
              <span style={{ fontSize: "13px", fontWeight: 700, color: S.textPrimary }}>
                Trending Ideas
              </span>
              <button
                type="button"
                onClick={openTrending}
                style={{
                  background: "transparent",
                  border: "none",
                  color: S.primary,
                  fontSize: "12px",
                  fontWeight: 600,
                  cursor: "pointer",
                  padding: 0,
                }}
              >
                See all
              </button>
            </div>
            <div
              style={{
                display: "flex",
                gap: "12px",
                overflowX: "auto",
                paddingBottom: "4px",
              }}
            >
              {(items.filter((a) => a.is_trending || a.id.startsWith("10000000-")).length > 0
                ? items.filter((a) => a.is_trending || a.id.startsWith("10000000-"))
                : items
              )
                .slice(0, 10)
                .map((idea) => (
                  <button
                    key={idea.id}
                    type="button"
                    onClick={() => setSelectedTemplateForRemix(idea)}
                    style={{
                      display: "flex",
                      flexDirection: "column",
                      alignItems: "center",
                      gap: "6px",
                      background: "transparent",
                      border: "none",
                      cursor: "pointer",
                      padding: 0,
                      width: "76px",
                      flexShrink: 0,
                    }}
                  >
                    <div
                      style={{
                        width: "72px",
                        height: "72px",
                        borderRadius: "16px",
                        overflow: "hidden",
                        border: `1px solid ${S.borderLight}`,
                        background: S.surface,
                      }}
                    >
                      <img
                        src={idea.image_url}
                        alt={idea.title}
                        loading="lazy"
                        style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }}
                      />
                    </div>
                    <span
                      style={{
                        width: "76px",
                        fontSize: "11px",
                        fontWeight: 600,
                        color: S.textSecondary,
                        overflow: "hidden",
                        textOverflow: "ellipsis",
                        whiteSpace: "nowrap",
                        textAlign: "center",
                      }}
                    >
                      {idea.title}
                    </span>
                  </button>
                ))}
            </div>
          </div>
        )}

        <ExploreFilterBar
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          categories={categoriesList.map((c) => c.name)}
          selectedCategory={category}
          onSelectCategory={setCategory}
          models={MODELS_FILTER}
          selectedModel={selectedModel}
          onSelectModel={setSelectedModel}
          aspectRatios={RATIOS_FILTER}
          selectedAspectRatio={selectedRatio}
          onSelectAspectRatio={setSelectedRatio}
          onResetAll={() => {
            setCategory("All");
            setSelectedModel("All Models");
            setSelectedRatio("All");
            setSearchQuery("");
          }}
        />

        {/* ── Trending Templates Quick Banner (ChatGPT Flow) ── */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            padding: "10px 16px",
            borderRadius: "12px",
            background: "linear-gradient(135deg, rgba(239, 68, 68, 0.10) 0%, rgba(148, 109, 240, 0.10) 100%)",
            border: "1px solid rgba(239, 68, 68, 0.3)",
            gap: "12px",
            flexWrap: "wrap",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
            <div
              style={{
                width: "32px",
                height: "32px",
                borderRadius: "8px",
                background: "linear-gradient(135deg, #ef4444 0%, #f59e0b 100%)",
                color: "#fff",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                boxShadow: "0 0 10px rgba(239, 68, 68, 0.4)",
                flexShrink: 0,
              }}
            >
              <Flame size={18} />
            </div>
            <div>
              <div style={{ fontSize: "13px", fontWeight: 700, color: S.textPrimary }}>
                ChatGPT-Style Trending Templates &amp; Photo Remix
              </div>
              <div style={{ fontSize: "11px", color: S.textSecondary }}>
                Pick any viral AI style, snap a selfie or upload your photo, and auto-generate with Subject-Lock!
              </div>
            </div>
          </div>

          <button
            id="explore-open-trending-drawer-btn"
            onClick={openTrending}
            style={{
              padding: "7px 16px",
              borderRadius: "9999px",
              background: "linear-gradient(90deg, #946DF0 0%, #E87DB3 53.6%, #F3B178 100%)",
              border: "none",
              color: "#ffffff",
              fontSize: "12px",
              fontWeight: 700,
              cursor: "pointer",
              display: "flex",
              alignItems: "center",
              gap: "6px",
              boxShadow: "0 0 14px rgba(239, 68, 68, 0.35)",
              transition: "all 0.15s ease",
            }}
            onMouseEnter={(e) => ((e.currentTarget as HTMLButtonElement).style.transform = "scale(1.04)")}
            onMouseLeave={(e) => ((e.currentTarget as HTMLButtonElement).style.transform = "scale(1)")}
          >
            <Zap size={14} />
            <span>Browse Trending Templates</span>
          </button>
        </div>



      </div>

      {/* ── Responsive Masonry Grid ───────────────────────────── */}
      <div
        style={{
          padding: "clamp(12px, 3vw, 24px)",
          display: "grid",
          gridTemplateColumns: `repeat(${colCount}, 1fr)`,
          gap: "clamp(10px, 2vw, 16px)",
          alignItems: "start",
          flex: 1,
        }}
      >
        {cols.map((col, colIdx) => (
          <div key={colIdx} style={{ display: "flex", flexDirection: "column", gap: "clamp(10px, 2vw, 16px)" }}>
            {col.map((item) => (
              <GalleryCard
                key={item.id}
                item={item}
                onClick={() => router.push(`/explore/${item.id}`)}
                onLikeToggle={handleLikeToggle}
                isLiked={Boolean(likedMap[item.id])}
                onBookmarkToggle={handleBookmarkToggle}
                isBookmarked={Boolean(bookmarkedMap[item.id])}
                onZoom={(it) => setLightboxArtwork(it)}
              />
            ))}
          </div>
        ))}
      </div>

      {/* ── Card Detail Modal (MeiGen Parity) ────────────────── */}
      {selectedArtwork && (
        <CardDetailModal
          item={selectedArtwork}
          onClose={() => setSelectedArtwork(null)}
          onLikeToggle={handleLikeToggle}
          isLiked={Boolean(likedMap[selectedArtwork.id])}
          onBookmarkToggle={handleBookmarkToggle}
          isBookmarked={Boolean(bookmarkedMap[selectedArtwork.id])}
          onZoom={(it) => setLightboxArtwork(it)}
          onRemixPhoto={(it) => setSelectedTemplateForRemix(it)}
        />
      )}

      {/* ── ChatGPT-Style Template Photo Remix Modal ───────────── */}
      {selectedTemplateForRemix && (
        <TemplatePhotoRemixModal
          template={selectedTemplateForRemix}
          onClose={() => setSelectedTemplateForRemix(null)}
        />
      )}

      {/* ── Full-Screen Zoomable Lightbox Modal (§5.2.1 & §6.3) ── */}
      <ImageLightboxModal
        isOpen={Boolean(lightboxArtwork)}
        onClose={() => setLightboxArtwork(null)}
        imageUrl={lightboxArtwork?.image_url || ""}
        title={lightboxArtwork?.title || "Community Creation"}
        subtitle={`${lightboxArtwork?.model || "FLUX.1 Schnell"} • Community Artwork by @${lightboxArtwork?.author_handle || "creator"}`}
        aspectRatio={lightboxArtwork?.aspect_ratio || "1:1"}
        onShare={() => {
          if (!lightboxArtwork) return;
          void copyToClipboard(`${window.location.origin}/explore/${lightboxArtwork.id}`);
          alert("Link copied to clipboard!");
        }}
        onDownload={async () => {
          if (!requireAuth("download creations")) return;
          if (!lightboxArtwork) return;
          void trackArtworkDownload(lightboxArtwork.id).then((nextDownloads) => {
            if (nextDownloads >= 0) {
              setItems((prev) =>
                prev.map((it) =>
                  it.id === lightboxArtwork.id ? { ...it, downloads_count: nextDownloads } : it
                )
              );
            }
          });
          try {
            const resp = await fetch(lightboxArtwork.image_url);
            const blob = await resp.blob();
            const blobUrl = URL.createObjectURL(blob);
            const a = document.createElement("a");
            a.href = blobUrl;
            a.download = `craftai-${lightboxArtwork.id}.png`;
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            setTimeout(() => URL.revokeObjectURL(blobUrl), 1500);
          } catch {
            const a = document.createElement("a");
            a.href = lightboxArtwork.image_url;
            a.download = `craftai-${lightboxArtwork.id}.png`;
            a.target = "_blank";
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
          }
        }}
      />

      <GuestAuthGateModal
        open={gateOpen}
        actionLabel={actionLabel}
        onClose={closeGate}
      />

      {collectionSaveTarget && (
        <SaveToCollectionModal
          artwork={{
            id: collectionSaveTarget.id,
            prompt: collectionSaveTarget.prompt || collectionSaveTarget.title,
            image_url: collectionSaveTarget.image_url,
            model: collectionSaveTarget.model,
            aspect_ratio: collectionSaveTarget.aspect_ratio || "1:1",
          }}
          onSaved={() => {
            setBookmarkedMap((prev) => ({ ...prev, [collectionSaveTarget.id]: true }));
          }}
          onClose={() => setCollectionSaveTarget(null)}
        />
      )}

      <style>{`
        @keyframes spin { to { transform: rotate(360deg); } }
        @keyframes shimmer { 0% { background-position: 200% 0; } 100% { background-position: -200% 0; } }
      `}</style>
    </div>
  );
}
