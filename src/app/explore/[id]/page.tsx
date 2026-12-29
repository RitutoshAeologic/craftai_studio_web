'use client'

import { useState, useEffect, useRef } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import {
  ArrowLeft,
  Heart,
  Wand2,
  Lock,
  Sparkles,
  Image as ImageIcon,
  Camera,
  Share2,
  Layers,
  ChevronRight,
  ExternalLink,
  Bookmark,
  ZoomIn,
  Download,
} from "lucide-react";
import { fetchArtworkById, fetchArtworks, savePrivateArtwork, removePrivateArtwork, isArtworkBookmarked, toggleArtworkLike, trackArtworkDownload, type Artwork } from "@/lib/supabase/db";
import { theme } from "@/lib/theme/themeGuard";
import { BACKEND_URL, fetchSimilarCreations } from "@/lib/api/backend-client";
import { ImageLightboxModal } from "@/components/ui/ImageLightboxModal";
import { BackButton } from "@/components/ui/BackButton";
import { useTheme } from "@/context/ThemeContext";
import { GuestAuthGateModal, useGuestAuthGate } from "@/components/auth/GuestAuthGate";
import { SaveToCollectionModal } from "@/components/collections/SaveToCollectionModal";
import { TemplatePhotoRemixModal } from "@/components/trending/TemplatePhotoRemixModal";
import { copyToClipboard } from "@/lib/utils/browserUtils";

export default function ExploreDetailPage() {
  const router = useRouter();
  const { colors: S } = useTheme();
  const { isAuthenticated, gateOpen, actionLabel, requireAuth, closeGate } = useGuestAuthGate();
  const params = useParams();
  const artworkId = params?.id as string;

  const [artwork, setArtwork] = useState<Artwork | null>(null);
  const [similarArtworks, setSimilarArtworks] = useState<Artwork[]>([]);
  const [loading, setLoading] = useState(true);
  const [liked, setLiked] = useState(false);
  const [isBookmarked, setIsBookmarked] = useState(false);
  const [collectionModalOpen, setCollectionModalOpen] = useState(false);
  const [photoRemixOpen, setPhotoRemixOpen] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const likingRef = useRef(false);

  useEffect(() => {
    if (!artworkId) return;

    let isMounted = true;
    setLoading(true);

    async function loadData() {
      try {
        const found = await fetchArtworkById(artworkId);
        if (!isMounted) return;

        if (found) {
          setArtwork(found);
          setLiked(Boolean(found.is_liked));
          setIsBookmarked(isArtworkBookmarked(found.id));

          // Fetch similar artworks via backend with fallback to same category in DB (§2.15)
          try {
            const similarList = await fetchSimilarCreations(artworkId, 8);
            if (Array.isArray(similarList) && similarList.length > 0) {
              const formatted: Artwork[] = similarList.map((item: any) => ({
                id: item.id,
                title: item.title,
                prompt: item.title,
                masked_summary: `${item.category || found.category} • Masterpiece • [Secret Recipe Encrypted]`,
                image_url: item.image_url || item.preview_url || "/placeholder.png",
                model: item.model_used || "FLUX.1 Schnell",
                category: item.category || found.category,
                likes_count: item.likes_count ?? 0,
                remix_count: item.remix_count ?? 0,
                author_name: item.author_name || "Creator",
                author_handle: item.author_handle?.replace(/^@/, "") || "creator",
                author_avatar: item.author_avatar || "CR",
                seed: item.seed || 42,
                width: 512,
                height: 512,
              }));
              if (isMounted) {
                setSimilarArtworks(formatted.filter((a) => a.id !== artworkId));
                setLoading(false);
                return;
              }
            }
          } catch {
            // Backend similar API unavailable, fall back to DB artworks
          }

          // Fallback: fetch artworks with same category or any other artworks
          const all = await fetchArtworks();
          if (isMounted) {
            const matches = all.filter(
              (a) => a.id !== artworkId && a.category.toLowerCase() === found.category.toLowerCase()
            );
            const fallbackList = matches.length >= 4 ? matches : all.filter((a) => a.id !== artworkId);
            setSimilarArtworks(fallbackList.slice(0, 8));
          }
        }
      } catch (err) {
        console.error("Failed to load artwork detail:", err);
      } finally {
        if (isMounted) setLoading(false);
      }
    }

    loadData();
    return () => {
      isMounted = false;
    };
  }, [artworkId]);

  const handleShare = () => {
    if (typeof window !== "undefined") {
      void copyToClipboard(window.location.href);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2000);
    }
  };

  useEffect(() => {
    if (!isAuthenticated) {
      setLiked(false);
      setIsBookmarked(false);
      return;
    }
    if (!artworkId) return;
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
          .channel(`explore_detail_${artworkId}_${uid}_${Date.now()}`)
          .on(
            "postgres_changes",
            { event: "UPDATE", schema: "public", table: "explore_prompts", filter: `id=eq.${artworkId}` },
            (payload: any) => {
              const row = payload?.new;
              if (!row) return;
              setArtwork((prev) =>
                prev
                  ? {
                      ...prev,
                      likes_count: Number(row.likes_count ?? prev.likes_count ?? 0),
                      downloads_count: Number(row.downloads_count ?? prev.downloads_count ?? 0),
                      remix_count: Number(row.total_remixes ?? row.remixes_count ?? prev.remix_count ?? 0),
                    }
                  : prev
              );
            }
          )
          .on(
            "postgres_changes",
            { event: "INSERT", schema: "public", table: "prompt_likes", filter: `user_id=eq.${uid}` },
            (payload: any) => {
              if (String(payload?.new?.prompt_id || "") === artworkId) {
                setLiked(true);
              }
            }
          )
          .on(
            "postgres_changes",
            { event: "DELETE", schema: "public", table: "prompt_likes", filter: `user_id=eq.${uid}` },
            (payload: any) => {
              if (String(payload?.old?.prompt_id || "") === artworkId) {
                setLiked(false);
              }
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
  }, [isAuthenticated, artworkId]);

  const handleLikeToggle = async () => {
    if (!requireAuth("like creations")) return;
    if (!artwork || likingRef.current) return;
    likingRef.current = true;
    const nextLiked = !liked;
    setLiked(nextLiked);
    setArtwork((prev) =>
      prev
        ? {
            ...prev,
            is_liked: nextLiked,
            likes_count: nextLiked
              ? (prev.likes_count || 0) + 1
              : Math.max(0, (prev.likes_count || 1) - 1),
          }
        : prev
    );
    try {
      const serverCount = await toggleArtworkLike(artwork.id, nextLiked);
      if (serverCount >= 0) {
        setArtwork((prev) => (prev ? { ...prev, likes_count: serverCount } : prev));
      }
    } finally {
      likingRef.current = false;
    }
  };

  const handleBookmarkToggle = () => {
    if (!requireAuth("save creations")) return;
    if (!artwork) return;
    if (isBookmarked) {
      removePrivateArtwork(artwork.id);
      setIsBookmarked(false);
    } else {
      setCollectionModalOpen(true);
    }
  };

  const handleDownload = async () => {
    if (!requireAuth("download creations")) return;
    if (!artwork) return;
    void trackArtworkDownload(artwork.id).then((nextDownloads) => {
      if (nextDownloads >= 0) {
        setArtwork((prev) => (prev ? { ...prev, downloads_count: nextDownloads } : prev));
      }
    });
    try {
      const resp = await fetch(artwork.image_url);
      const blob = await resp.blob();
      const blobUrl = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = blobUrl;
      a.download = `craftai-${artwork.id}.png`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(() => URL.revokeObjectURL(blobUrl), 1500);
    } catch {
      const a = document.createElement("a");
      a.href = artwork.image_url;
      a.download = `craftai-${artwork.id}.png`;
      a.target = "_blank";
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
    }
  };

  if (loading) {
    return (
      <div style={{ flex: 1, display: "flex", alignItems: "center", justifyContent: "center", minHeight: "60vh", color: S.textSecondary }}>
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: "12px" }}>
          <div style={{ width: "32px", height: "32px", borderRadius: "50%", border: `3px solid ${S.primary}`, borderTopColor: "transparent", animation: "spin 0.8s linear infinite" }} />
          <span style={{ fontSize: "14px" }}>Loading generation details...</span>
        </div>
      </div>
    );
  }

  if (!artwork) {
    return (
      <div style={{ flex: 1, padding: "40px 24px", maxWidth: "800px", margin: "0 auto", textAlign: "center" }}>
        <h2 style={{ color: S.textPrimary, fontSize: "22px", marginBottom: "8px" }}>Generation Not Found</h2>
        <p style={{ color: S.textSecondary, fontSize: "14px", marginBottom: "20px" }}>
          The requested artwork could not be located in the explore gallery.
        </p>
        <button
          onClick={() => router.push("/explore")}
          style={{
            padding: "10px 22px",
            background: "var(--grad-ai-cosmic, linear-gradient(90deg, #946DF0 0%, #E87DB3 53.6%, #F3B178 100%))",
            border: "none",
            borderRadius: "9999px",
            color: "#000000",
            fontWeight: 700,
            cursor: "pointer",
          }}
        >
          Return to Explore
        </button>
      </div>
    );
  }

  const royaltyPercent =
    artwork.remix_fee && artwork.creator_royalty_cut
      ? Math.round((artwork.creator_royalty_cut / artwork.remix_fee) * 100)
      : 40;

  const displayMasked =
    artwork.masked_summary ||
    `${artwork.category} • High Fidelity • Masterpiece • [Secret Recipe Encrypted]`;

  return (
    <div style={{ flex: 1, padding: "clamp(16px, 3vw, 32px)", maxWidth: "1400px", margin: "0 auto", width: "100%", boxSizing: "border-box" }}>
      {/* ── PERSISTENT PINNED BREADCRUMBS & TOP BAR (§5.4.1) ── */}
      <div
        style={{
          position: "sticky",
          top: 0,
          zIndex: 30,
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          padding: "14px clamp(12px, 3vw, 24px)",
          marginBottom: "24px",
          gap: "12px",
          flexWrap: "wrap",
          background: S.isDark ? "rgba(11, 13, 20, 0.9)" : "rgba(255, 255, 255, 0.92)",
          backdropFilter: "blur(14px)",
          borderBottom: `1px solid ${S.borderLight}`,
          borderRadius: "0 0 16px 16px",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: "8px", fontSize: "13px", color: S.textSecondary }}>
          <BackButton onClick={() => router.push("/explore")} ariaLabel="Back to Explore" />

          <ChevronRight size={14} style={{ opacity: 0.4 }} />

          <Link
            href={`/explore/category/${encodeURIComponent(artwork.category.toLowerCase())}`}
            style={{ color: S.cyan, textDecoration: "none", fontWeight: 600 }}
          >
            {artwork.category}
          </Link>

          <ChevronRight size={14} style={{ opacity: 0.4 }} />

          <span style={{ color: S.textPrimary, maxWidth: "200px", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
            {artwork.title || "Artwork Detail"}
          </span>
        </div>

        {/* Top Header Actions (Bookmark & Share) */}
        <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
          {/* Bookmark Button */}
          <button
            id="btn-bookmark-generation"
            onClick={handleBookmarkToggle}
            style={{
              display: "flex",
              alignItems: "center",
              gap: "6px",
              background: isBookmarked ? "rgba(232, 125, 179, 0.15)" : "rgba(255, 255, 255, 0.05)",
              border: isBookmarked ? "1px solid rgba(232, 125, 179, 0.5)" : `1px solid ${S.borderLight}`,
              padding: "6px 14px",
              borderRadius: "8px",
              color: isBookmarked ? S.cyan : S.textSecondary,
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
              (e.currentTarget as HTMLButtonElement).style.borderColor = isBookmarked ? "rgba(232, 125, 179, 0.5)" : S.borderLight;
              (e.currentTarget as HTMLButtonElement).style.color = isBookmarked ? S.cyan : S.textSecondary;
            }}
          >
            <Bookmark size={13} style={{ fill: isBookmarked ? S.cyan : "none" }} />
            <span>{isBookmarked ? "Saved in Gallery" : "Save to Gallery"}</span>
          </button>

          {/* Share Button */}
          <button
            onClick={handleShare}
            style={{
              display: "flex",
              alignItems: "center",
              gap: "6px",
              background: "rgba(255, 255, 255, 0.05)",
              border: `1px solid ${S.borderLight}`,
              padding: "6px 14px",
              borderRadius: "8px",
              color: S.textSecondary,
              fontSize: "12px",
              cursor: "pointer",
              transition: "all 0.15s",
            }}
            onMouseEnter={(e) => ((e.currentTarget as HTMLButtonElement).style.color = "#ffffff")}
            onMouseLeave={(e) => ((e.currentTarget as HTMLButtonElement).style.color = S.textSecondary)}
          >
            <Share2 size={13} />
            <span>{copiedLink ? "Link Copied!" : "Share Link"}</span>
          </button>
        </div>
      </div>

      {/* ── MAIN GENERATION DISPLAY (TWO COLUMNS) ── */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(min(360px, 100%), 1fr))",
          gap: "28px",
          background: S.card,
          border: `1px solid ${S.borderLight}`,
          borderRadius: "20px",
          padding: "clamp(16px, 3vw, 28px)",
          boxShadow: "0 24px 60px rgba(0, 0, 0, 0.4)",
          marginBottom: "40px",
        }}
      >
        {/* Left: High-Res Image Display */}
        <div
          onClick={() => setLightboxOpen(true)}
          title="Click to open Full-Screen Zoomable Lightbox"
          style={{
            position: "relative",
            borderRadius: "16px",
            overflow: "hidden",
            background: S.isDark ? "#08080c" : S.surfaceLight,
            border: `1px solid ${S.borderLight}`,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            minHeight: "440px",
            maxHeight: "680px",
            cursor: "zoom-in",
          }}
        >
          <img
            src={artwork.image_url}
            alt={artwork.title || "Artwork detail preview"}
            onContextMenu={(e) => e.preventDefault()}
            style={{
              width: "100%",
              height: "100%",
              maxHeight: "680px",
              objectFit: "contain",
              display: "block",
              userSelect: "none",
            }}
          />

          {/* Pinch & Zoom Affordance Badge (§5.2.1 & §5.4.1) */}
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setLightboxOpen(true);
            }}
            style={{
              position: "absolute",
              bottom: "14px",
              right: "14px",
              display: "flex",
              alignItems: "center",
              gap: "6px",
              padding: "6px 12px",
              borderRadius: "9999px",
              background: "rgba(0, 0, 0, 0.75)",
              backdropFilter: "blur(8px)",
              border: "1px solid rgba(255, 255, 255, 0.25)",
              color: "#ffffff",
              fontSize: "11px",
              fontWeight: 600,
              cursor: "pointer",
              transition: "all 0.15s",
              boxShadow: "0 4px 14px rgba(0,0,0,0.6)",
              zIndex: 3,
            }}
            onMouseEnter={(e) => {
              (e.currentTarget as HTMLButtonElement).style.borderColor = S.cyan;
              (e.currentTarget as HTMLButtonElement).style.color = S.cyan;
            }}
            onMouseLeave={(e) => {
              (e.currentTarget as HTMLButtonElement).style.borderColor = "rgba(255, 255, 255, 0.25)";
              (e.currentTarget as HTMLButtonElement).style.color = "#ffffff";
            }}
          >
            <ZoomIn size={12} />
            <span>Pinch &amp; Zoom</span>
          </button>

          {/* Interactive Category Badge Top-Left */}
          <button
            onClick={() => router.push(`/explore/category/${encodeURIComponent(artwork.category.toLowerCase())}`)}
            style={{
              position: "absolute",
              top: "14px",
              left: "14px",
              padding: "5px 12px",
              borderRadius: "9999px",
              background: "rgba(0, 0, 0, 0.75)",
              backdropFilter: "blur(8px)",
              fontSize: "12px",
              fontWeight: 700,
              color: S.cyan,
              border: "1px solid rgba(232, 125, 179, 0.35)",
              cursor: "pointer",
              transition: "transform 0.15s, border-color 0.15s",
            }}
            onMouseEnter={(e) => {
              (e.currentTarget as HTMLButtonElement).style.transform = "scale(1.05)";
              (e.currentTarget as HTMLButtonElement).style.borderColor = S.cyan;
            }}
            onMouseLeave={(e) => {
              (e.currentTarget as HTMLButtonElement).style.transform = "scale(1)";
              (e.currentTarget as HTMLButtonElement).style.borderColor = "rgba(232, 125, 179, 0.35)";
            }}
          >
            {artwork.category}
          </button>

          {/* Like Button */}
          <button
            onClick={handleLikeToggle}
            style={{
              position: "absolute",
              bottom: "14px",
              right: "14px",
              display: "flex",
              alignItems: "center",
              gap: "6px",
              padding: "7px 14px",
              borderRadius: "9999px",
              background: "rgba(0, 0, 0, 0.8)",
              backdropFilter: "blur(8px)",
              border: liked ? "1px solid rgba(239, 68, 68, 0.6)" : `1px solid ${S.borderLight}`,
              cursor: "pointer",
              color: liked ? "#ef4444" : "#ffffff",
              fontSize: "13px",
              fontWeight: 600,
              transition: "all 0.15s",
            }}
          >
            <Heart size={15} style={{ fill: liked ? "#ef4444" : "none" }} />
            <span>{artwork.likes_count ?? 0}</span>
          </button>
        </div>

        {/* Right: Metadata, Secret Formula DRM, and Action Buttons */}
        <div style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", gap: "20px" }}>
          <div>
            {/* Author Attribution & Royalty Split */}
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "16px", flexWrap: "wrap", gap: "10px" }}>
              <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
                <div
                  style={{
                    width: "42px",
                    height: "42px",
                    borderRadius: "50%",
                    background: "linear-gradient(90deg, #946DF0 0%, #E87DB3 53.6%, #F3B178 100%)",
                    color: "#000000",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    fontSize: "15px",
                    fontWeight: 700,
                    overflow: "hidden",
                  }}
                >
                  {artwork.author_avatar && (artwork.author_avatar.startsWith("http") || artwork.author_avatar.startsWith("/")) ? (
                    <img src={artwork.author_avatar} alt={artwork.author_name || "Creator"} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
                  ) : (
                    (artwork.author_avatar || artwork.author_name || artwork.author_handle || "CA").replace(/^@+/, "").slice(0, 2).toUpperCase()
                  )}
                </div>
                <div>
                  <h1 style={{ margin: 0, fontSize: "20px", color: S.textPrimary, fontWeight: 700 }}>
                    {artwork.title || "Community Artwork"}
                  </h1>
                  <p style={{ margin: "2px 0 0", fontSize: "13px", color: S.textSecondary }}>
                    by @{String(artwork.author_handle || "creator").replace(/^@+/, "")}
                  </p>
                </div>
              </div>

              {/* Creator Royalty Badge */}
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "6px",
                  padding: "5px 12px",
                  borderRadius: "9999px",
                  background: "rgba(16, 185, 129, 0.12)",
                  border: "1px solid rgba(16, 185, 129, 0.35)",
                  color: S.success,
                  fontSize: "12px",
                  fontWeight: 700,
                }}
                title="Author receives creator royalty on every remix generation"
              >
                <Sparkles size={13} />
                <span>{royaltyPercent}% Royalty</span>
              </div>
            </div>

            {/* Secret Formula DRM Box (Anti-Theft Protected) */}
            <div
              style={{
                background: S.surfaceLight,
                border: `1px solid ${S.borderLight}`,
                borderRadius: "14px",
                padding: "16px",
                marginBottom: "20px",
              }}
            >
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "10px" }}>
                <div style={{ display: "flex", alignItems: "center", gap: "6px", color: S.cyan, fontSize: "11.5px", fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.05em" }}>
                  <Lock size={13} />
                  <span>Public Style Tags (Secret Formula DRM)</span>
                </div>
                <span style={{ fontSize: "11px", color: S.textMuted }}>
                  Encrypted Master Recipe
                </span>
              </div>
              <p style={{ margin: 0, fontSize: "13.5px", color: S.textPrimary, lineHeight: 1.6, fontFamily: "monospace" }}>
                {displayMasked}
              </p>
            </div>

            {/* Stats Row */}
            <div style={{ display: "flex", gap: "16px", fontSize: "12.5px", color: S.textMuted, marginBottom: "20px", flexWrap: "wrap" }}>
              <span>⚡ {artwork.remix_count ?? 0} Community remixes</span>
              <span>•</span>
              <span>Model: {artwork.model}</span>
              {artwork.aspect_ratio && (
                <>
                  <span>•</span>
                  <span>Ratio: {artwork.aspect_ratio}</span>
                </>
              )}
            </div>
          </div>

          {/* Action Buttons */}
          <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
            {/* 1. Use as Prompt */}
            <button
              id="btn-use-as-prompt"
              onClick={() => {
                router.push(
                  `/studio?prompt=${encodeURIComponent(displayMasked)}&remixPromptId=${artwork.id}&engine=flux`
                );
              }}
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                gap: "8px",
                padding: "13px 18px",
                borderRadius: "38px",
                background: "var(--grad-ai-cosmic, linear-gradient(90deg, #946DF0 0%, #E87DB3 53.6%, #F3B178 100%))",
                border: "none",
                color: "#000000",
                fontSize: "14px",
                fontWeight: 700,
                cursor: "pointer",
                boxShadow: "0 0 20px rgba(232, 125, 179, 0.35)",
                transition: "all 0.15s",
              }}
              onMouseEnter={(e) => ((e.currentTarget as HTMLButtonElement).style.opacity = "0.9")}
              onMouseLeave={(e) => ((e.currentTarget as HTMLButtonElement).style.opacity = "1")}
            >
              <Wand2 size={16} />
              <span>Use as Prompt (Credit Author)</span>
            </button>

            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px" }}>
              {/* 2. Use as Ref */}
              <button
                id="btn-use-as-ref"
                onClick={() => {
                  router.push(
                    `/studio?imageUrl=${encodeURIComponent(artwork.image_url)}&remixPromptId=${artwork.id}&prompt=${encodeURIComponent(displayMasked)}`
                  );
                }}
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: "7px",
                  padding: "11px",
                  borderRadius: "11px",
                  background: "rgba(255, 255, 255, 0.05)",
                  border: `1px solid ${S.borderLight}`,
                  color: S.textPrimary,
                  fontSize: "13px",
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
                <ImageIcon size={15} />
                <span>Use as Ref</span>
              </button>

              {/* 3. Remix on My Photo */}
              <button
                id="btn-remix-my-photo"
                onClick={() => {
                  if (!requireAuth("remix with your photo")) return;
                  setPhotoRemixOpen(true);
                }}
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: "7px",
                  padding: "11px",
                  borderRadius: "11px",
                  background: "rgba(168, 85, 247, 0.12)",
                  border: "1px solid rgba(168, 85, 247, 0.35)",
                  color: "#c084fc",
                  fontSize: "13px",
                  fontWeight: 600,
                  cursor: "pointer",
                  transition: "all 0.15s",
                }}
                onMouseEnter={(e) => {
                  (e.currentTarget as HTMLButtonElement).style.background = "rgba(168, 85, 247, 0.2)";
                }}
                onMouseLeave={(e) => {
                  (e.currentTarget as HTMLButtonElement).style.background = "rgba(168, 85, 247, 0.12)";
                }}
              >
                <Camera size={15} />
                <span>Remix on My Photo</span>
              </button>
            </div>

            {/* Save to Collection & Download Action Row */}
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px" }}>
              <button
                id="btn-save-to-gallery-action"
                onClick={handleBookmarkToggle}
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: "8px",
                  padding: "11px",
                  borderRadius: "11px",
                  background: isBookmarked ? "rgba(232, 125, 179, 0.15)" : "rgba(255, 255, 255, 0.04)",
                  border: isBookmarked ? "1px solid rgba(232, 125, 179, 0.45)" : `1px solid ${S.borderLight}`,
                  color: isBookmarked ? S.cyan : S.textPrimary,
                  fontSize: "13px",
                  fontWeight: 600,
                  cursor: "pointer",
                  transition: "all 0.15s",
                }}
                onMouseEnter={(e) => {
                  (e.currentTarget as HTMLButtonElement).style.borderColor = S.cyan;
                }}
                onMouseLeave={(e) => {
                  (e.currentTarget as HTMLButtonElement).style.borderColor = isBookmarked ? "rgba(232, 125, 179, 0.45)" : S.borderLight;
                }}
              >
                <Bookmark size={15} style={{ fill: isBookmarked ? S.cyan : "none" }} />
                <span>{isBookmarked ? "Saved" : "Save"}</span>
              </button>

              <button
                id="btn-download-artwork-action"
                onClick={handleDownload}
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: "8px",
                  padding: "11px",
                  borderRadius: "11px",
                  background: "rgba(255, 255, 255, 0.04)",
                  border: `1px solid ${S.borderLight}`,
                  color: S.textPrimary,
                  fontSize: "13px",
                  fontWeight: 600,
                  cursor: "pointer",
                  transition: "all 0.15s",
                }}
                onMouseEnter={(e) => {
                  (e.currentTarget as HTMLButtonElement).style.borderColor = S.primary;
                }}
                onMouseLeave={(e) => {
                  (e.currentTarget as HTMLButtonElement).style.borderColor = S.borderLight;
                }}
              >
                <Download size={15} />
                <span>Download ({artwork.downloads_count ?? 0})</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* ── SIMILAR GENERATIONS SECTION ── */}
      <div style={{ marginTop: "40px" }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "20px" }}>
          <div>
            <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
              <Sparkles size={18} style={{ color: S.cyan }} />
              <h2 style={{ fontSize: "20px", fontWeight: 700, color: S.textPrimary, margin: 0 }}>
                Similar Generations
              </h2>
            </div>
            <p style={{ fontSize: "13px", color: S.textSecondary, margin: "4px 0 0" }}>
              More community creations in <span style={{ color: S.cyan, fontWeight: 600 }}>{artwork.category}</span> and matching aesthetic styles
            </p>
          </div>

          <Link
            href={`/explore/category/${encodeURIComponent(artwork.category.toLowerCase())}`}
            style={{
              fontSize: "13px",
              color: S.cyan,
              textDecoration: "none",
              fontWeight: 600,
              display: "flex",
              alignItems: "center",
              gap: "4px",
            }}
          >
            <span>View All</span>
            <ChevronRight size={14} />
          </Link>
        </div>

        {/* Similar Grid */}
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fill, minmax(260px, 1fr))",
            gap: "18px",
          }}
        >
          {similarArtworks.map((item) => (
            <div
              key={item.id}
              onClick={() => router.push(`/explore/${item.id}`)}
              style={{
                position: "relative",
                borderRadius: "14px",
                overflow: "hidden",
                background: S.surface,
                border: `1px solid ${S.borderLight}`,
                cursor: "pointer",
                aspectRatio: "1 / 1",
                transition: "transform 0.2s, border-color 0.2s, box-shadow 0.2s",
              }}
              onMouseEnter={(e) => {
                const el = e.currentTarget as HTMLDivElement;
                el.style.transform = "translateY(-4px)";
                el.style.borderColor = S.cyan;
                el.style.boxShadow = "0 12px 30px rgba(0, 0, 0, 0.6)";
              }}
              onMouseLeave={(e) => {
                const el = e.currentTarget as HTMLDivElement;
                el.style.transform = "translateY(0)";
                el.style.borderColor = S.borderLight;
                el.style.boxShadow = "none";
              }}
            >
              <img
                src={item.image_url}
                alt={item.title || "Similar creation"}
                style={{
                  width: "100%",
                  height: "100%",
                  objectFit: "cover",
                  display: "block",
                }}
              />

              {/* Category Tag */}
              <div
                style={{
                  position: "absolute",
                  top: "10px",
                  left: "10px",
                  padding: "4px 8px",
                  borderRadius: "6px",
                  background: "rgba(0, 0, 0, 0.75)",
                  backdropFilter: "blur(6px)",
                  fontSize: "11px",
                  fontWeight: 700,
                  color: S.cyan,
                  border: "1px solid rgba(232, 125, 179, 0.3)",
                }}
              >
                {item.category}
              </div>

              {/* Likes Top-Right */}
              <div
                style={{
                  position: "absolute",
                  top: "10px",
                  right: "10px",
                  display: "flex",
                  alignItems: "center",
                  gap: "4px",
                  padding: "4px 8px",
                  borderRadius: "6px",
                  background: "rgba(0, 0, 0, 0.75)",
                  backdropFilter: "blur(6px)",
                  color: "#cbd5e1",
                  fontSize: "11px",
                  fontWeight: 600,
                }}
              >
                <Heart size={11} style={{ fill: "#ef4444", color: "#ef4444" }} />
                <span>{item.likes_count ?? 0}</span>
              </div>

              {/* Bottom Info Bar */}
              <div
                style={{
                  position: "absolute",
                  bottom: 0,
                  left: 0,
                  right: 0,
                  padding: "10px 12px",
                  background: "linear-gradient(to top, rgba(0,0,0,0.9) 0%, transparent 100%)",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                }}
              >
                <span style={{ fontSize: "11.5px", color: "#e2e8f0", fontWeight: 600 }}>
                  {item.author_name && item.author_name !== "Creator"
                    ? item.author_name
                    : `@${String(item.author_handle || "creator").replace(/^@+/, "")}`}
                </span>
                <span style={{ fontSize: "10.5px", color: S.cyan }}>
                  ⚡ {item.remix_count ?? 0}
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* ── Full-Screen Zoomable Lightbox Modal (§5.2.1 & §6.3) ── */}
      <ImageLightboxModal
        isOpen={lightboxOpen}
        onClose={() => setLightboxOpen(false)}
        imageUrl={artwork.image_url}
        title={artwork.title || "Community Creation"}
        subtitle={`${artwork.model || "FLUX.1 Schnell"} • By @${artwork.author_handle || "artist"}`}
        aspectRatio={artwork.aspect_ratio || "1:1"}
        onShare={handleShare}
        onDownload={handleDownload}
      />

      <GuestAuthGateModal
        open={gateOpen}
        actionLabel={actionLabel}
        onClose={closeGate}
      />

      {collectionModalOpen && artwork && (
        <SaveToCollectionModal
          artwork={{
            id: artwork.id,
            prompt: artwork.prompt || artwork.title,
            image_url: artwork.image_url,
            model: artwork.model,
            aspect_ratio: artwork.aspect_ratio || "1:1",
          }}
          onSaved={() => setIsBookmarked(true)}
          onClose={() => setCollectionModalOpen(false)}
        />
      )}

      {photoRemixOpen && artwork && (
        <TemplatePhotoRemixModal
          template={artwork}
          onClose={() => setPhotoRemixOpen(false)}
        />
      )}
    </div>
  );
}

