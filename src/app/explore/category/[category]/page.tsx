'use client'

import { useState, useEffect, useMemo, useRef } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import {
  ArrowLeft,
  Heart,
  ChevronDown,
  Sparkles,
  Layers,
  Search,
  Filter,
  Bookmark,
} from "lucide-react";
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
} from "@/lib/supabase/db";
import { theme } from "@/lib/theme/themeGuard";
import { useTheme } from "@/context/ThemeContext";
import { GuestAuthGateModal, useGuestAuthGate } from "@/components/auth/GuestAuthGate";

const S = theme.colors;

const ALL_CATEGORIES = [
  "Cyberpunk",
  "Photorealism",
  "Anime",
  "Product",
  "Character",
  "Architecture",
  "3D Render",
];

const SORT_OPTIONS = ["Trending Now", "Newest First", "Most Liked", "Most Remixed"];

/* ═══════════════════════════════════════════════════════════════
   CATEGORY ARTWORK CARD (Hover-Reveal Overlay Controls)
═══════════════════════════════════════════════════════════════ */
function CategoryArtworkCard({
  item,
  isLiked,
  isBookmarked,
  onLikeToggle,
  onBookmarkToggle,
  router,
}: {
  item: Artwork;
  isLiked: boolean;
  isBookmarked: boolean;
  onLikeToggle: (id: string) => void;
  onBookmarkToggle: (item: Artwork) => void;
  router: ReturnType<typeof useRouter>;
}) {
  const { colors: S } = useTheme();
  const [hovered, setHovered] = useState(false);

  return (
    <div
      onClick={() => router.push(`/explore/${item.id}`)}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      style={{
        position: "relative",
        borderRadius: "16px",
        overflow: "hidden",
        background: S.surface,
        border: `1px solid ${hovered ? S.cyan : S.borderLight}`,
        cursor: "pointer",
        aspectRatio: "1 / 1",
        transform: hovered ? "translateY(-4px)" : "translateY(0)",
        boxShadow: hovered ? (S.isDark ? "0 16px 36px rgba(0, 0, 0, 0.6)" : "0 16px 36px rgba(15, 23, 42, 0.12)") : "none",
        transition: "transform 0.2s ease, border-color 0.2s ease, box-shadow 0.2s ease",
      }}
    >
      <img
        src={item.image_url}
        alt={item.title || "Category creation"}
        onContextMenu={(e) => e.preventDefault()}
        style={{
          width: "100%",
          height: "100%",
          objectFit: "cover",
          display: "block",
          transform: hovered ? "scale(1.04)" : "scale(1)",
          transition: "transform 0.3s ease",
        }}
      />

      {/* Category Pill Top-Left (Hover-Only Reveal) */}
      <button
        onClick={(e) => {
          e.stopPropagation();
          router.push(`/explore/category/${encodeURIComponent(item.category.toLowerCase())}`);
        }}
        style={{
          position: "absolute",
          top: "10px",
          left: "10px",
          padding: "4px 10px",
          borderRadius: "6px",
          background: "rgba(0, 0, 0, 0.75)",
          backdropFilter: "blur(6px)",
          fontSize: "11px",
          fontWeight: 700,
          color: S.cyan,
          border: "1px solid rgba(232, 125, 179, 0.35)",
          cursor: "pointer",
          zIndex: 3,
          opacity: hovered ? 1 : 0,
          transform: hovered ? "translateY(0)" : "translateY(-4px)",
          pointerEvents: hovered ? "auto" : "none",
          transition: "opacity 0.2s ease, transform 0.2s ease, border-color 0.15s",
        }}
        onMouseEnter={(e) => {
          (e.currentTarget as HTMLButtonElement).style.borderColor = S.cyan;
        }}
        onMouseLeave={(e) => {
          (e.currentTarget as HTMLButtonElement).style.borderColor = "rgba(232, 125, 179, 0.35)";
        }}
      >
        {item.category}
      </button>

      {/* Top-Right Action Controls (Bookmark & Like - Hover-Only Reveal) */}
      <div
        style={{
          position: "absolute",
          top: "10px",
          right: "10px",
          display: "flex",
          alignItems: "center",
          gap: "6px",
          zIndex: 3,
          opacity: hovered ? 1 : 0,
          transform: hovered ? "translateY(0)" : "translateY(-4px)",
          pointerEvents: hovered ? "auto" : "none",
          transition: "opacity 0.2s ease, transform 0.2s ease",
        }}
      >
        {/* Bookmark Button */}
        <button
          onClick={(e) => {
            e.stopPropagation();
            onBookmarkToggle(item);
          }}
          title={isBookmarked ? "Remove from Saved Gallery" : "Save to Saved Gallery"}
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
            padding: "4px 9px",
            height: "30px",
            borderRadius: "7px",
            background: "rgba(0, 0, 0, 0.75)",
            backdropFilter: "blur(6px)",
            border: isLiked ? "1px solid rgba(239, 68, 68, 0.5)" : "1px solid rgba(255, 255, 255, 0.1)",
            cursor: "pointer",
            color: isLiked ? "#ef4444" : "#cbd5e1",
            fontSize: "11px",
            fontWeight: 600,
          }}
        >
          <Heart size={12} style={{ fill: isLiked ? "#ef4444" : "none" }} />
          <span>{item.likes_count ?? 0}</span>
        </button>
      </div>

      {/* Bottom Overlay Info (Hover-Only Reveal) */}
      <div
        style={{
          position: "absolute",
          bottom: 0,
          left: 0,
          right: 0,
          padding: "12px 14px",
          background: "linear-gradient(to top, rgba(0,0,0,0.92) 0%, rgba(0,0,0,0.3) 60%, transparent 100%)",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          opacity: hovered ? 1 : 0,
          transform: hovered ? "translateY(0)" : "translateY(6px)",
          pointerEvents: hovered ? "auto" : "none",
          transition: "opacity 0.25s ease, transform 0.25s ease",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
          <div
            style={{
              width: "24px",
              height: "24px",
              borderRadius: "50%",
              background: "linear-gradient(90deg, #946DF0 0%, #E87DB3 53.6%, #F3B178 100%)",
              color: "#000000",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontSize: "10px",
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
          <span style={{ fontSize: "12px", color: "#e5e7eb", fontWeight: 600 }}>
            {item.author_name && item.author_name !== "Creator"
              ? item.author_name
              : `@${String(item.author_handle || "creator").replace(/^@+/, "")}`}
          </span>
        </div>

        <span style={{ fontSize: "11px", color: S.cyan, fontWeight: 600 }}>
          ⚡ {item.remix_count ?? 0}
        </span>
      </div>
    </div>
  );
}

export default function CategoryExplorePage() {
  const router = useRouter();
  const { colors: S } = useTheme();
  const { isAuthenticated, gateOpen, actionLabel, requireAuth, closeGate } = useGuestAuthGate();
  const params = useParams();
  const rawCategory = (params?.category as string) || "all";
  const activeCategory = decodeURIComponent(rawCategory).toLowerCase();

  const [items, setItems] = useState<Artwork[]>([]);
  const [categoriesList, setCategoriesList] = useState<CategoryItem[]>(CANONICAL_CATEGORIES);
  const [loading, setLoading] = useState(true);
  const [sortBy, setSortBy] = useState("Trending Now");
  const [sortOpen, setSortOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [likedMap, setLikedMap] = useState<Record<string, boolean>>({});
  const [bookmarkedMap, setBookmarkedMap] = useState<Record<string, boolean>>({});
  const likingInFlightRef = useRef<Set<string>>(new Set());

  const syncBookmarks = (artworksList: Artwork[]) => {
    const bMap: Record<string, boolean> = {};
    artworksList.forEach((item) => {
      bMap[item.id] = isArtworkBookmarked(item.id, item.image_url);
    });
    setBookmarkedMap(bMap);
  };

  useEffect(() => {
    let isMounted = true;

    fetchCategories().then((cats) => {
      if (isMounted && Array.isArray(cats) && cats.length > 0) {
        setCategoriesList(cats);
      }
    });

    fetchArtworks(activeCategory).then((data) => {
      if (isMounted) {
        setItems(data);
        const lMap: Record<string, boolean> = {};
        data.forEach((item) => {
          if (item.is_liked) lMap[item.id] = true;
        });
        setLikedMap(lMap);
        syncBookmarks(data);
        setLoading(false);
      }
    });

    const handleUpdate = () => {
      setItems((current) => {
        syncBookmarks(current);
        return current;
      });
    };

    window.addEventListener("craftai_bookmarks_updated", handleUpdate);
    return () => {
      isMounted = false;
      window.removeEventListener("craftai_bookmarks_updated", handleUpdate);
    };
  }, []);

  useEffect(() => {
    if (!isAuthenticated) {
      setLikedMap({});
      setBookmarkedMap({});
    }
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
      savePrivateArtwork({
        id: item.id,
        prompt: item.prompt || item.title,
        image_url: item.image_url,
        model: item.model,
        aspect_ratio: item.aspect_ratio || "1:1",
      });
      setBookmarkedMap((prev) => ({ ...prev, [item.id]: true }));
    }
  };

  const normalizeCat = (val: string) =>
    val.trim().toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

  const filtered = useMemo(() => {
    let result = items.filter((item) => {
      if (activeCategory === "all") return true;
      const itemCat = (item.category || "").toLowerCase();
      return itemCat === activeCategory || normalizeCat(itemCat) === normalizeCat(activeCategory);
    });

    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      result = result.filter(
        (i) =>
          (i.title && i.title.toLowerCase().includes(q)) ||
          (i.masked_summary && i.masked_summary.toLowerCase().includes(q)) ||
          (i.author_handle && i.author_handle.toLowerCase().includes(q))
      );
    }

    if (sortBy === "Trending Now") {
      result = [...result].sort((a, b) => (b.remix_count || 0) - (a.remix_count || 0));
    } else if (sortBy === "Newest First") {
      result = [...result].sort(
        (a, b) => new Date(b.created_at || 0).getTime() - new Date(a.created_at || 0).getTime()
      );
    } else if (sortBy === "Most Liked") {
      result = [...result].sort((a, b) => b.likes_count - a.likes_count);
    } else if (sortBy === "Most Remixed") {
      result = [...result].sort((a, b) => (b.remix_count || 0) - (a.remix_count || 0));
    }
    return result;
  }, [items, activeCategory, searchQuery, sortBy]);

  const displayCategoryTitle =
    categoriesList.find((c) => c.slug.toLowerCase() === activeCategory || c.name.toLowerCase() === activeCategory)?.name ||
    activeCategory.charAt(0).toUpperCase() + activeCategory.slice(1);

  return (
    <div style={{ flex: 1, padding: "clamp(16px, 3vw, 32px)", maxWidth: "1600px", margin: "0 auto", width: "100%", boxSizing: "border-box" }}>
      {/* ── TOP HEADER & BREADCRUMB ── */}
      <div style={{ marginBottom: "28px" }}>
        <button
          onClick={() => router.push("/explore")}
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: "6px",
            background: S.surfaceLight,
            border: `1px solid ${S.borderLight}`,
            padding: "6px 12px",
            borderRadius: "8px",
            color: S.textPrimary,
            cursor: "pointer",
            fontWeight: 500,
            fontSize: "13px",
            marginBottom: "16px",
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
          <ArrowLeft size={14} />
          <span>Back to Explore</span>
        </button>

        <div style={{ display: "flex", alignItems: "flex-end", justifyContent: "space-between", flexWrap: "wrap", gap: "16px" }}>
          <div>
            <div style={{ display: "flex", alignItems: "center", gap: "10px", marginBottom: "4px" }}>
              <span style={{ fontSize: "12px", fontWeight: 700, color: S.cyan, textTransform: "uppercase", letterSpacing: "0.08em" }}>
                Category Hub
              </span>
              <span style={{ fontSize: "12px", color: S.textMuted }}>•</span>
              <span style={{ fontSize: "12px", color: S.textMuted }}>
                {filtered.length} {filtered.length === 1 ? "Artwork" : "Artworks"}
              </span>
            </div>
            <h1
              style={{
                fontSize: "clamp(24px, 4vw, 36px)",
                fontWeight: 800,
                color: S.textPrimary,
                letterSpacing: "-0.02em",
                margin: 0,
                fontFamily: "var(--font-outfit, Outfit, sans-serif)",
              }}
            >
              {displayCategoryTitle}
            </h1>
            <p style={{ margin: "6px 0 0", fontSize: "14px", color: S.textSecondary, maxWidth: "600px" }}>
              Explore top trending and community-crafted AI artwork generated under the {displayCategoryTitle} aesthetic.
            </p>
          </div>

          {/* Search in Category */}
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "8px",
              background: S.surfaceLight,
              border: `1px solid ${S.borderLight}`,
              borderRadius: "10px",
              padding: "8px 14px",
              width: "min(320px, 100%)",
            }}
          >
            <Search size={15} style={{ color: S.textMuted }} />
            <input
              type="text"
              placeholder={`Search in ${displayCategoryTitle}...`}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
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
      </div>

      {/* ── FAST CATEGORY SWITCHER & SORT BAR ── */}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: "14px",
          marginBottom: "28px",
          flexWrap: "wrap",
          borderBottom: `1px solid ${S.borderLight}`,
          paddingBottom: "16px",
        }}
      >
        {/* Horizontal Category Switcher Pills */}
        <div style={{ display: "flex", alignItems: "center", gap: "8px", overflowX: "auto", paddingBottom: "4px", maxWidth: "100%" }}>
          <button
            onClick={() => router.push("/explore")}
            style={{
              padding: "6px 14px",
              borderRadius: "9999px",
              border: `1px solid ${S.borderLight}`,
              background: S.surface,
              color: S.textSecondary,
              fontSize: "12.5px",
              fontWeight: 500,
              cursor: "pointer",
              whiteSpace: "nowrap",
              transition: "all 0.15s",
            }}
          >
            All
          </button>
          {categoriesList
            .filter((c) => c.slug !== "all")
            .map((cat) => {
              const isCurrent =
                cat.slug.toLowerCase() === activeCategory ||
                cat.name.toLowerCase() === activeCategory;
              return (
                <button
                  key={cat.id}
                  onClick={() => router.push(`/explore/category/${encodeURIComponent(cat.slug)}`)}
                  style={{
                    padding: "6px 14px",
                    borderRadius: "9999px",
                    border: isCurrent ? `1px solid ${S.primary}` : `1px solid ${S.borderLight}`,
                    background: isCurrent ? (S.isDark ? "rgba(148, 109, 240, 0.22)" : "rgba(148, 109, 240, 0.12)") : S.surface,
                    color: isCurrent ? S.primary : S.textSecondary,
                    fontSize: "12.5px",
                    fontWeight: isCurrent ? 700 : 500,
                    cursor: "pointer",
                    whiteSpace: "nowrap",
                    transition: "all 0.15s",
                  }}
                >
                  {cat.name}
                </button>
              );
            })}
        </div>

        {/* Sort Dropdown */}
        <div style={{ position: "relative" }}>
          <button
            onClick={() => setSortOpen(!sortOpen)}
            style={{
              display: "flex",
              alignItems: "center",
              gap: "8px",
              padding: "7px 14px",
              borderRadius: "8px",
              background: S.surface,
              border: `1px solid ${S.borderLight}`,
              color: S.textPrimary,
              fontSize: "12.5px",
              fontWeight: 600,
              cursor: "pointer",
            }}
          >
            <Filter size={13} style={{ color: S.cyan }} />
            <span>{sortBy}</span>
            <ChevronDown size={13} />
          </button>

          {sortOpen && (
            <div
              style={{
                position: "absolute",
                top: "calc(100% + 6px)",
                right: 0,
                background: S.surfaceElevated || S.surface,
                border: `1px solid ${S.borderLight}`,
                borderRadius: "10px",
                padding: "6px",
                zIndex: 100,
                minWidth: "160px",
                boxShadow: S.isDark ? "0 12px 32px rgba(0,0,0,0.8)" : "0 12px 32px rgba(15, 23, 42, 0.15)",
              }}
            >
              {SORT_OPTIONS.map((opt) => (
                <button
                  key={opt}
                  onClick={() => {
                    setSortBy(opt);
                    setSortOpen(false);
                  }}
                  style={{
                    width: "100%",
                    padding: "7px 12px",
                    borderRadius: "6px",
                    background: sortBy === opt ? (S.isDark ? "rgba(232, 125, 179, 0.15)" : "rgba(148, 109, 240, 0.1)") : "transparent",
                    border: "none",
                    color: sortBy === opt ? S.primary : S.textPrimary,
                    fontSize: "12px",
                    fontWeight: sortBy === opt ? 700 : 400,
                    textAlign: "left",
                    cursor: "pointer",
                  }}
                >
                  {opt}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* ── MASONRY / GRID OF CATEGORY ARTWORKS ── */}
      {loading ? (
        <div style={{ display: "flex", alignItems: "center", justifyContent: "center", minHeight: "40vh", color: S.textSecondary }}>
          <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: "10px" }}>
            <div style={{ width: "30px", height: "30px", borderRadius: "50%", border: `3px solid ${S.cyan}`, borderTopColor: "transparent", animation: "spin 0.8s linear infinite" }} />
            <span style={{ fontSize: "13px" }}>Loading {displayCategoryTitle} artworks...</span>
          </div>
        </div>
      ) : filtered.length === 0 ? (
        <div style={{ textAlign: "center", padding: "60px 20px", color: S.textSecondary }}>
          <Sparkles size={36} style={{ color: S.cyan, marginBottom: "12px", opacity: 0.7 }} />
          <h3 style={{ color: S.textPrimary, fontSize: "18px", margin: "0 0 6px" }}>No artworks found</h3>
          <p style={{ fontSize: "13px", maxWidth: "420px", margin: "0 auto 20px" }}>
            There are no creations matching &quot;{searchQuery || displayCategoryTitle}&quot; yet. Be the first to generate one in Studio!
          </p>
          <button
            onClick={() => router.push(`/studio?prompt=${encodeURIComponent(displayCategoryTitle + " masterpiece")}`)}
            style={{
              padding: "10px 22px",
              borderRadius: "9999px",
              background: "var(--grad-ai-cosmic, linear-gradient(90deg, #946DF0 0%, #E87DB3 53.6%, #F3B178 100%))",
              border: "none",
              color: "#000000",
              fontSize: "13px",
              fontWeight: 700,
              cursor: "pointer",
            }}
          >
            Create in Studio
          </button>
        </div>
      ) : (
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fill, minmax(280px, 1fr))",
            gap: "20px",
          }}
        >
          {filtered.map((item) => (
            <CategoryArtworkCard
              key={item.id}
              item={item}
              isLiked={!!likedMap[item.id]}
              isBookmarked={!!bookmarkedMap[item.id]}
              onLikeToggle={handleLikeToggle}
              onBookmarkToggle={handleBookmarkToggle}
              router={router}
            />
          ))}
        </div>
      )}

      <GuestAuthGateModal
        open={gateOpen}
        actionLabel={actionLabel}
        onClose={closeGate}
      />
    </div>
  );
}

