'use client'

import { useState, useEffect, useMemo, useRef } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  Download,
  CheckCircle2,
  Lock,
  Sparkles,
  Search,
  ExternalLink,
  Coins,
  ChevronRight,
  ShieldCheck,
  X,
  Layers,
  ArrowLeft,
  Trash2,
  ZoomIn,
  Bookmark,
  Image as ImageIcon,
  FolderHeart,
  FolderPlus,
} from "lucide-react";
import {
  fetchGenerations,
  deleteGeneration,
  unlockGenerationDownload,
  fetchWallet,
  fetchBookmarks,
  fetchCollections,
  createCollection,
  deleteCollection,
  removePrivateArtwork,
  type Generation,
  type Wallet,
  type CollectionFolder,
} from "@/lib/supabase/db";
import { useUser } from "@/context/UserContext";
import { useTheme } from "@/context/ThemeContext";
import { theme } from "@/lib/theme/themeGuard";
import { ImageLightboxModal } from "@/components/ui/ImageLightboxModal";
import { DeleteConfirmationModal } from "@/components/ui/DeleteConfirmationModal";
import { ThemeLoader } from "@/components/ui/ThemeLoader";
import { downloadMediaFile } from "@/lib/utils/browserUtils";

const S = theme.colors;

function formatTimeAgo(dateStr: string) {
  try {
    const d = new Date(dateStr);
    const diffSec = Math.floor((Date.now() - d.getTime()) / 1000);
    if (diffSec < 60) return "just now";
    if (diffSec < 3600) return `${Math.floor(diffSec / 60)}m ago`;
    if (diffSec < 86400) return `${Math.floor(diffSec / 3600)}h ago`;
    return `${Math.floor(diffSec / 86400)}d ago`;
  } catch {
    return "recent";
  }
}

function getAspectRatioValue(aspectRatio?: string): string {
  if (!aspectRatio) return "1 / 1";
  const r = aspectRatio.trim().toLowerCase();
  if (r.includes("16:9")) return "16 / 9";
  if (r.includes("9:16")) return "9 / 16";
  if (r.includes("4:5")) return "4 / 5";
  return "1 / 1";
}

export default function LibraryPage() {
  const router = useRouter();
  const { colors: S, appMode } = useTheme();
  const { profile, user, loading: userLoading } = useUser();
  const userKey = user?.id || profile.email || "default";

  const [generations, setGenerations] = useState<Generation[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [savedItems, setSavedItems] = useState<Generation[]>([]);
  const [collections, setCollections] = useState<CollectionFolder[]>([]);
  const [selectedCollectionId, setSelectedCollectionId] = useState<string | null>(null);
  const [newCollectionName, setNewCollectionName] = useState("");
  const [showNewCollectionInput, setShowNewCollectionInput] = useState(false);
  const [creatingCollection, setCreatingCollection] = useState(false);
  const [wallet, setWallet] = useState<Wallet | null>(null);
  const [selectedJob, setSelectedJob] = useState<Generation | null>(null);
  const [paywallModalJob, setPaywallModalJob] = useState<Generation | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [unlocking, setUnlocking] = useState(false);
  const unlockLockRef = useRef(false);
  const [filterTab, setFilterTab] = useState<"all" | "unlocked" | "cloud" | "saved">("all");
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});
  const [lightboxJob, setLightboxJob] = useState<Generation | null>(null);
  const [deleteModalJob, setDeleteModalJob] = useState<Generation | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [colCount, setColCount] = useState(3);

  useEffect(() => {
    const handleResize = () => {
      const w = window.innerWidth;
      if (w < 640) setColCount(2);
      else if (w < 1024) setColCount(3);
      else setColCount(4);
    };
    handleResize();
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  const loadData = async () => {
    setIsLoading(true);
    try {
      const [gens, w, bookmarks, cols] = await Promise.all([
        fetchGenerations(userKey),
        fetchWallet(userKey),
        fetchBookmarks(userKey).catch(() => [] as Generation[]),
        fetchCollections(userKey).catch(() => [] as CollectionFolder[]),
      ]);
      setGenerations(gens);
      setFailedImages({});
      setWallet(w);
      setSavedItems(bookmarks);
      setCollections(cols);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (userLoading) return;
    loadData();
    window.addEventListener("craftai_generations_updated", loadData);
    window.addEventListener("craftai_wallet_updated", loadData);
    return () => {
      window.removeEventListener("craftai_generations_updated", loadData);
      window.removeEventListener("craftai_wallet_updated", loadData);
    };
  }, [userKey, userLoading]);

  useEffect(() => {
    if (appMode === "basic" && filterTab !== "all") {
      setFilterTab("all");
    }
  }, [appMode, filterTab]);

  // Handle Download Logic (Rule 1: Download Paywall Gate)
  const handleDownloadClick = async (job: Generation, e?: React.MouseEvent) => {
    e?.stopPropagation();
    if (appMode === "basic" || job.is_download_unlocked) {
      // Basic mode & unlocked 4K re-downloads are free
      triggerLosslessDownload(job.image_url, `craftai-${job.id}.png`);
    } else {
      // Open Paywall Modal
      setPaywallModalJob(job);
    }
  };

  const handleConfirmPaywallUnlock = async () => {
    if (!paywallModalJob || unlocking || unlockLockRef.current) return;
    unlockLockRef.current = true;
    setUnlocking(true);
    try {
      const res = await unlockGenerationDownload(paywallModalJob.id, userKey);
      if (res.success) {
        // Trigger lossless download
        triggerLosslessDownload(paywallModalJob.image_url, `craftai-${paywallModalJob.id}-4k.png`);
        setPaywallModalJob(null);
        await loadData();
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

  const triggerLosslessDownload = (url: string, filename: string) => {
    void downloadMediaFile(url, filename);
  };

  const filtered = generations.filter((g) => {
    if (filterTab === "unlocked" && !g.is_download_unlocked) return false;
    if (filterTab === "cloud" && g.is_download_unlocked) return false;
    if (searchQuery) {
      return g.prompt.toLowerCase().includes(searchQuery.toLowerCase());
    }
    return true;
  });

  const cols = useMemo(() => {
    const columns: Generation[][] = Array.from({ length: colCount }, () => []);
    filtered.forEach((item, idx) => {
      columns[idx % colCount].push(item);
    });
    return columns;
  }, [filtered, colCount]);

  const handleDeleteConfirm = async () => {
    if (!deleteModalJob) return;
    setIsDeleting(true);
    try {
      await deleteGeneration(deleteModalJob.id, userKey);
      setGenerations((prev) => prev.filter((g) => g.id !== deleteModalJob.id));
      setDeleteModalJob(null);
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <div style={{ minHeight: "100%", background: S.background, display: "flex", flexDirection: "column" }}>
      {/* ── Top Header ───────────────────────────────────────── */}
      <div
        style={{
          padding: "18px clamp(14px, 3vw, 28px)",
          borderBottom: `1px solid ${S.borderLight}`,
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          flexWrap: "wrap",
          gap: "14px",
        }}
      >
        <div>
          <h1 style={{ margin: 0, fontSize: "20px", fontWeight: 700, color: S.textPrimary, display: "flex", alignItems: "center", gap: "8px" }}>
            <Layers size={20} style={{ color: S.cyan }} />
            {appMode === "basic" ? "Library" : "Cloud Library"}
          </h1>
          <p style={{ margin: "4px 0 0", fontSize: "12px", color: S.textSecondary }}>
            {appMode === "basic"
              ? "Your saved creations and instant downloads."
              : "All your studio creations, saved bookmarks & lossless 4K export downloads."}
          </p>
        </div>

        {/* Right Info: Wallet balance indicator */}
        <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
          {appMode !== "basic" && (
            <Link
              href="/wallet"
              style={{
                display: "flex",
                alignItems: "center",
                gap: "6px",
                padding: "6px 12px",
                borderRadius: "9999px",
                background: "rgba(232, 125, 179, 0.08)",
                border: "1px solid rgba(232, 125, 179, 0.25)",
                color: S.cyan,
                fontSize: "12px",
                fontWeight: 600,
                textDecoration: "none",
              }}
            >
              <Coins size={14} />
              <span>{wallet?.credits !== undefined && wallet?.credits !== null ? `${wallet.credits} Credits` : "— Credits"}</span>
            </Link>
          )}

          <Link
            href={appMode === "basic" ? "/explore" : "/studio"}
            style={{
              display: "flex",
              alignItems: "center",
              gap: "6px",
              padding: "7px 14px",
              borderRadius: "38px",
              background: "var(--grad-ai-cosmic, linear-gradient(90deg, #946DF0 0%, #E87DB3 53.6%, #F3B178 100%))",
              color: "#000000",
              fontSize: "12px",
              fontWeight: 700,
              textDecoration: "none",
            }}
          >
            <Sparkles size={14} />
            {appMode === "basic" ? "Explore Templates" : "Create New"}
          </Link>
        </div>
      </div>

      {/* ── Subheader Filters & Search ────────────────────────── */}
      <div
        style={{
          padding: "12px clamp(14px, 3vw, 28px)",
          borderBottom: `1px solid ${S.borderLight}`,
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          flexWrap: "wrap",
          gap: "12px",
        }}
      >
        {/* Tabs (Unified Creations + Saved in Pro Mode; Creations only in Basic Mode) */}
        <div style={{ display: "flex", gap: "6px", flexWrap: "wrap" }}>
          {(appMode === "basic"
            ? (["all"] as const)
            : (["all", "saved", "unlocked", "cloud"] as const)
          ).map((tab) => (
            <button
              key={tab}
              onClick={() => setFilterTab(tab)}
              style={{
                padding: "6px 14px",
                borderRadius: "9999px",
                border: filterTab === tab ? "none" : `1px solid ${S.borderLight}`,
                background: filterTab === tab ? S.primary : S.surface,
                color: filterTab === tab ? "#ffffff" : S.textSecondary,
                fontSize: "12px",
                fontWeight: filterTab === tab ? 700 : 500,
                cursor: "pointer",
                textTransform: "capitalize",
              }}
            >
              {tab === "all"
                ? `All Creations (${generations.length})`
                : tab === "saved"
                ? `Saved (${savedItems.length})`
                : tab === "unlocked"
                ? "Unlocked 4K"
                : "Cloud Saved (Free)"}
            </button>
          ))}
        </div>

        {/* Search */}
        <div style={{ position: "relative", minWidth: "220px" }}>
          <Search size={14} style={{ position: "absolute", left: "12px", top: "50%", transform: "translateY(-50%)", color: S.textMuted }} />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search creations..."
            className="placeholder:text-[#94a3b8] placeholder:opacity-100"
            style={{
              width: "100%",
              padding: "7px 12px 7px 34px",
              background: S.card,
              border: `1px solid ${S.borderLight}`,
              borderRadius: "9999px",
              color: S.textPrimary,
              fontSize: "12px",
              outline: "none",
              boxSizing: "border-box",
            }}
          />
        </div>
      </div>

      {/* ── Grid of User Creations / Saved ───────────────────── */}
      <div style={{ flex: 1, padding: "clamp(14px, 3vw, 28px)" }}>
        {isLoading || userLoading ? (
          <ThemeLoader size="lg" label="Loading your library..." sublabel="Syncing creations from cloud" />
        ) : filterTab === "saved" ? (
          <div style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
            {/* ── Collection Folders Bar (Mobile LibraryScreen Parity) ── */}
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: "10px" }}>
              <div style={{ display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap" }}>
                <button
                  type="button"
                  onClick={() => setSelectedCollectionId(null)}
                  style={{
                    padding: "7px 14px",
                    borderRadius: "9999px",
                    border: selectedCollectionId === null ? "none" : `1px solid ${S.borderLight}`,
                    background: selectedCollectionId === null ? S.primary : S.surface,
                    color: selectedCollectionId === null ? "#ffffff" : S.textSecondary,
                    fontSize: "12px",
                    fontWeight: 600,
                    cursor: "pointer",
                  }}
                >
                  All Saved ({savedItems.length})
                </button>
                {collections
                  .filter((col) => !(col.is_default && col.name.trim().toLowerCase() === "all saved"))
                  .map((col) => (
                  <div key={col.id} style={{ display: "inline-flex", alignItems: "center", gap: "4px" }}>
                    <button
                      type="button"
                      onClick={() => setSelectedCollectionId(col.id)}
                      style={{
                        padding: "7px 12px",
                        borderRadius: "9999px",
                        border: selectedCollectionId === col.id ? "none" : `1px solid ${S.borderLight}`,
                        background: selectedCollectionId === col.id ? S.primary : S.surface,
                        color: selectedCollectionId === col.id ? "#ffffff" : S.textSecondary,
                        fontSize: "12px",
                        fontWeight: 600,
                        cursor: "pointer",
                        display: "inline-flex",
                        alignItems: "center",
                        gap: "6px",
                      }}
                    >
                      <FolderHeart size={13} />
                      <span>{col.name} ({col.items.length})</span>
                    </button>
                    {!col.is_default && (
                      <button
                        type="button"
                        title={`Delete ${col.name}`}
                        onClick={async () => {
                          await deleteCollection(col.id);
                          if (selectedCollectionId === col.id) setSelectedCollectionId(null);
                          await loadData();
                        }}
                        style={{
                          width: "26px",
                          height: "26px",
                          borderRadius: "50%",
                          border: `1px solid ${S.borderLight}`,
                          background: S.surface,
                          color: S.textMuted,
                          cursor: "pointer",
                          display: "inline-flex",
                          alignItems: "center",
                          justifyContent: "center",
                        }}
                      >
                        <Trash2 size={11} />
                      </button>
                    )}
                  </div>
                ))}
              </div>

              <div style={{ display: "flex", gap: "8px", alignItems: "center" }}>
                {showNewCollectionInput ? (
                  <>
                    <input
                      type="text"
                      autoFocus
                      value={newCollectionName}
                      onChange={(e) => setNewCollectionName(e.target.value)}
                      onKeyDown={async (e) => {
                        if (e.key === "Enter" && newCollectionName.trim() && !creatingCollection) {
                          setCreatingCollection(true);
                          try {
                            await createCollection(newCollectionName.trim(), userKey);
                            setNewCollectionName("");
                            setShowNewCollectionInput(false);
                            await loadData();
                          } finally {
                            setCreatingCollection(false);
                          }
                        } else if (e.key === "Escape") {
                          setNewCollectionName("");
                          setShowNewCollectionInput(false);
                        }
                      }}
                      placeholder="Folder name..."
                      style={{
                        height: "34px",
                        padding: "0 12px",
                        borderRadius: "9999px",
                        background: S.surface,
                        border: `1px solid ${S.cyan}`,
                        color: S.textPrimary,
                        fontSize: "12px",
                        outline: "none",
                      }}
                    />
                    <button
                      type="button"
                      disabled={!newCollectionName.trim() || creatingCollection}
                      onClick={async () => {
                        if (!newCollectionName.trim()) return;
                        setCreatingCollection(true);
                        try {
                          await createCollection(newCollectionName.trim(), userKey);
                          setNewCollectionName("");
                          setShowNewCollectionInput(false);
                          await loadData();
                        } finally {
                          setCreatingCollection(false);
                        }
                      }}
                      style={{
                        height: "34px",
                        padding: "0 14px",
                        borderRadius: "9999px",
                        border: "none",
                        background: newCollectionName.trim()
                          ? "linear-gradient(90deg, #946DF0 0%, #E87DB3 53.6%, #F3B178 100%)"
                          : S.surface,
                        color: newCollectionName.trim() ? "#000000" : S.textMuted,
                        fontSize: "12px",
                        fontWeight: 700,
                        cursor: newCollectionName.trim() ? "pointer" : "not-allowed",
                      }}
                    >
                      {creatingCollection ? "Creating..." : "Create"}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setNewCollectionName("");
                        setShowNewCollectionInput(false);
                      }}
                      style={{
                        width: "32px",
                        height: "32px",
                        borderRadius: "50%",
                        border: `1px solid ${S.borderLight}`,
                        background: S.surface,
                        color: S.textSecondary,
                        cursor: "pointer",
                        display: "inline-flex",
                        alignItems: "center",
                        justifyContent: "center",
                      }}
                      title="Cancel"
                    >
                      <X size={13} />
                    </button>
                  </>
                ) : (
                  <button
                    type="button"
                    onClick={() => setShowNewCollectionInput(true)}
                    style={{
                      height: "34px",
                      padding: "0 14px",
                      borderRadius: "9999px",
                      border: `1px solid ${S.borderLight}`,
                      background: S.surface,
                      color: S.textPrimary,
                      fontSize: "12px",
                      fontWeight: 600,
                      cursor: "pointer",
                      display: "inline-flex",
                      alignItems: "center",
                      gap: "6px",
                    }}
                  >
                    <FolderPlus size={13} style={{ color: S.cyan }} />
                    <span>New Collection</span>
                  </button>
                )}
              </div>
            </div>

            {(() => {
              const activeFolder = selectedCollectionId
                ? collections.find((c) => c.id === selectedCollectionId)
                : null;
              const displayedSaved: Generation[] = activeFolder
                ? activeFolder.items.map((it) => {
                    const itemId = it.explore_prompt_id || it.job_id || it.id;
                    const enriched = savedItems.find(
                      (s) => s.id === itemId || s.image_url === it.image_url
                    );
                    return (
                      enriched || {
                        id: itemId,
                        prompt: activeFolder.name,
                        image_url: it.image_url,
                        model: "Saved Bookmark",
                        aspect_ratio: "1:1",
                        created_at: it.created_at || new Date().toISOString(),
                      }
                    );
                  })
                : savedItems;
              const visibleSaved = displayedSaved.filter(
                (s) =>
                  !searchQuery ||
                  s.prompt.toLowerCase().includes(searchQuery.toLowerCase()) ||
                  (s.category && s.category.toLowerCase().includes(searchQuery.toLowerCase()))
              );

              if (visibleSaved.length === 0) {
                return (
                  <div style={{ padding: "48px 20px", textAlign: "center", display: "flex", flexDirection: "column", alignItems: "center", gap: "12px" }}>
                    <Bookmark size={40} style={{ color: S.textMuted }} />
                    <h3 style={{ margin: 0, fontSize: "16px", color: S.textPrimary }}>No saved artworks in this collection</h3>
                    <p style={{ margin: 0, fontSize: "13px", color: S.textSecondary, maxWidth: "380px" }}>
                      Save artworks from Explore and organize them into collections right here.
                    </p>
                  </div>
                );
              }

              return (
                <div style={{ display: "grid", gridTemplateColumns: `repeat(${colCount}, 1fr)`, gap: "16px" }}>
                  {visibleSaved.map((item, idx) => (
                    <div
                      key={`${item.id}-${idx}`}
                      onClick={() => setLightboxJob(item)}
                      style={{
                        background: S.surface,
                        border: `1px solid ${S.borderLight}`,
                        borderRadius: "14px",
                        overflow: "hidden",
                        display: "flex",
                        flexDirection: "column",
                        cursor: "pointer",
                        transition: "border-color 0.2s, transform 0.2s",
                      }}
                      onMouseEnter={(e) => {
                        (e.currentTarget as HTMLDivElement).style.borderColor = S.cyan;
                        (e.currentTarget as HTMLDivElement).style.transform = "translateY(-2px)";
                      }}
                      onMouseLeave={(e) => {
                        (e.currentTarget as HTMLDivElement).style.borderColor = S.borderLight;
                        (e.currentTarget as HTMLDivElement).style.transform = "translateY(0)";
                      }}
                    >
                      <div
                        style={{
                          position: "relative",
                          width: "100%",
                          aspectRatio: "4 / 5",
                          background: S.isDark ? "#08080c" : S.surfaceLight,
                          overflow: "hidden",
                        }}
                      >
                        {failedImages[item.id] || !item.image_url ? (
                          <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center", color: S.textMuted }}>
                            <ImageIcon size={28} />
                          </div>
                        ) : (
                          <img
                            src={item.image_url}
                            alt={item.prompt || "Saved artwork"}
                            onError={() => setFailedImages((p) => ({ ...p, [item.id]: true }))}
                            style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }}
                          />
                        )}

                        {/* Category / Saved Pill */}
                        <div
                          style={{
                            position: "absolute",
                            top: "10px",
                            left: "10px",
                            padding: "3px 9px",
                            borderRadius: "9999px",
                            background: "rgba(0,0,0,0.68)",
                            backdropFilter: "blur(6px)",
                            border: "1px solid rgba(255,255,255,0.14)",
                            fontSize: "10px",
                            fontWeight: 700,
                            color: S.cyan,
                          }}
                        >
                          {item.category || "Saved"}
                        </div>

                        {/* Top-Right Quick Actions: Zoom & Remove */}
                        <div
                          style={{
                            position: "absolute",
                            top: "10px",
                            right: "10px",
                            display: "flex",
                            alignItems: "center",
                            gap: "6px",
                          }}
                        >
                          <button
                            type="button"
                            title="Zoom Fullscreen"
                            onClick={(e) => {
                              e.stopPropagation();
                              setLightboxJob(item);
                            }}
                            style={{
                              width: "28px",
                              height: "28px",
                              borderRadius: "8px",
                              background: "rgba(0,0,0,0.62)",
                              backdropFilter: "blur(6px)",
                              border: "1px solid rgba(255,255,255,0.16)",
                              color: "#ffffff",
                              cursor: "pointer",
                              display: "inline-flex",
                              alignItems: "center",
                              justifyContent: "center",
                            }}
                          >
                            <ZoomIn size={13} />
                          </button>
                          <button
                            type="button"
                            title="Remove from Saved"
                            onClick={async (e) => {
                              e.stopPropagation();
                              await removePrivateArtwork(item.id, user?.id);
                              await loadData();
                            }}
                            style={{
                              width: "28px",
                              height: "28px",
                              borderRadius: "8px",
                              background: "rgba(0,0,0,0.62)",
                              backdropFilter: "blur(6px)",
                              border: "1px solid rgba(239, 68, 68, 0.35)",
                              color: "#f87171",
                              cursor: "pointer",
                              display: "inline-flex",
                              alignItems: "center",
                              justifyContent: "center",
                            }}
                          >
                            <Trash2 size={13} />
                          </button>
                        </div>
                      </div>

                      {/* Compact Footer */}
                      <div style={{ padding: "12px", display: "flex", alignItems: "center", justifyContent: "space-between", gap: "10px" }}>
                        <div style={{ minWidth: 0, flex: 1 }}>
                          <p
                            style={{
                              margin: 0,
                              fontSize: "12px",
                              fontWeight: 600,
                              color: S.textPrimary,
                              overflow: "hidden",
                              textOverflow: "ellipsis",
                              whiteSpace: "nowrap",
                            }}
                            title={item.prompt}
                          >
                            {item.prompt}
                          </p>
                          <span style={{ fontSize: "11px", color: S.textMuted }}>
                            {formatTimeAgo(item.created_at)}
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            router.push(`/studio?imageUrl=${encodeURIComponent(item.image_url)}&prompt=${encodeURIComponent(item.prompt)}`);
                          }}
                          style={{
                            padding: "5px 10px",
                            borderRadius: "9999px",
                            border: `1px solid ${S.borderLight}`,
                            background: "rgba(255,255,255,0.04)",
                            color: S.textPrimary,
                            fontSize: "11px",
                            fontWeight: 600,
                            cursor: "pointer",
                            whiteSpace: "nowrap",
                          }}
                        >
                          Use in Studio
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              );
            })()}
          </div>
        ) : filtered.length === 0 ? (
          <div
            style={{
              padding: "60px 20px",
              textAlign: "center",
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              gap: "12px",
            }}
          >
            <Layers size={40} style={{ color: S.textMuted }} />
            <h3 style={{ margin: 0, fontSize: "16px", color: S.textPrimary }}>No creations found</h3>
            <p style={{ margin: 0, fontSize: "13px", color: S.textSecondary, maxWidth: "380px" }}>
              Generate stunning diffusion images in Prompt Master Studio, and they will appear here saved in your cloud library.
            </p>
            <Link
              href="/studio"
              style={{
                marginTop: "10px",
                padding: "8px 18px",
                borderRadius: "38px",
                background: "var(--grad-ai-cosmic, linear-gradient(90deg, #946DF0 0%, #E87DB3 53.6%, #F3B178 100%))",
                color: "#000000",
                fontSize: "13px",
                fontWeight: 600,
                textDecoration: "none",
              }}
            >
              Start Generating
            </Link>
          </div>
        ) : (
          <div
            style={{
              display: "grid",
              gridTemplateColumns: `repeat(${colCount}, 1fr)`,
              gap: "16px",
              alignItems: "start",
            }}
          >
            {cols.map((colItems, colIdx) => (
              <div key={colIdx} style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
                {colItems.map((item) => (
                  <div
                    key={item.id}
                    onClick={() => router.push(`/library/${item.id}`)}
                    style={{
                      background: S.surface,
                      border: `1px solid ${S.borderLight}`,
                      borderRadius: "14px",
                      overflow: "hidden",
                      display: "flex",
                      flexDirection: "column",
                      cursor: "pointer",
                      transition: "all 0.2s",
                    }}
                    onMouseEnter={(e) => {
                      (e.currentTarget as HTMLDivElement).style.borderColor = S.cyan;
                      (e.currentTarget as HTMLDivElement).style.transform = "translateY(-2px)";
                    }}
                    onMouseLeave={(e) => {
                      (e.currentTarget as HTMLDivElement).style.borderColor = S.borderLight;
                      (e.currentTarget as HTMLDivElement).style.transform = "translateY(0)";
                    }}
                  >
                    {/* Image Preview Container with Native Aspect Ratio */}
                    <div
                      style={{
                        position: "relative",
                        width: "100%",
                        aspectRatio: getAspectRatioValue(item.aspect_ratio),
                        background: S.isDark ? "#08080c" : S.surfaceLight,
                        overflow: "hidden",
                      }}
                    >
                      {failedImages[item.id] || !item.image_url ? (
                        <div
                          style={{
                            width: "100%",
                            height: "100%",
                            display: "flex",
                            flexDirection: "column",
                            alignItems: "center",
                            justifyContent: "center",
                            gap: "8px",
                            color: S.textMuted,
                            padding: "16px",
                            textAlign: "center",
                          }}
                        >
                          <ImageIcon size={28} />
                          <span style={{ fontSize: "11px" }}>Preview unavailable</span>
                        </div>
                      ) : (
                        <img
                          src={item.image_url}
                          alt="Creation preview"
                          onError={() => setFailedImages((p) => ({ ...p, [item.id]: true }))}
                          style={{
                            width: "100%",
                            height: "100%",
                            objectFit: "cover",
                            display: "block",
                          }}
                        />
                      )}
                      {appMode === "pro" && (
                        <div
                          style={{
                            position: "absolute",
                            top: "10px",
                            left: "10px",
                            padding: "3px 8px",
                            borderRadius: "6px",
                            background: "rgba(0,0,0,0.75)",
                            backdropFilter: "blur(6px)",
                            fontSize: "10px",
                            fontWeight: 700,
                            color: item.is_download_unlocked ? S.success : S.cyan,
                            border: `1px solid ${item.is_download_unlocked ? "rgba(16,185,129,0.4)" : "rgba(232, 125, 179,0.4)"}`,
                          }}
                        >
                          {item.is_download_unlocked ? "Unlocked (4K Ready)" : "Cloud Saved (Free)"}
                        </div>
                      )}

                      {/* Quick Zoom Button */}
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          setLightboxJob(item);
                        }}
                        title="Zoom Fullscreen"
                        style={{
                          position: "absolute",
                          top: "10px",
                          right: "10px",
                          padding: "6px",
                          borderRadius: "8px",
                          background: "rgba(0,0,0,0.6)",
                          backdropFilter: "blur(6px)",
                          border: "1px solid rgba(255,255,255,0.15)",
                          color: "#ffffff",
                          cursor: "pointer",
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                        }}
                      >
                        <ZoomIn size={13} />
                      </button>
                    </div>

                    {/* Info & Prompt */}
                    <div style={{ padding: "12px", display: "flex", flexDirection: "column", flex: 1, justifyContent: "space-between", gap: "10px" }}>
                      <div>
                        <p
                          style={{
                            margin: 0,
                            fontSize: "12px",
                            color: S.textPrimary,
                            lineHeight: 1.4,
                            display: "-webkit-box",
                            WebkitLineClamp: 2,
                            WebkitBoxOrient: "vertical",
                            overflow: "hidden",
                          }}
                          title={item.prompt}
                        >
                          {item.prompt}
                        </p>
                        <div style={{ display: "flex", alignItems: "center", gap: "6px", marginTop: "6px", flexWrap: "wrap" }}>
                          {item.category && (
                            <span
                              style={{
                                fontSize: "10px",
                                padding: "2px 6px",
                                borderRadius: "4px",
                                background: "rgba(168, 85, 247, 0.15)",
                                color: "#c084fc",
                                fontWeight: 600,
                              }}
                            >
                              {item.category}
                            </span>
                          )}
                          <span style={{ fontSize: "10px", color: S.textMuted }}>
                            {formatTimeAgo(item.created_at)} • {item.aspect_ratio || "1:1"}
                          </span>
                        </div>
                      </div>

                      {/* Action Button: Re-Download (Free) or Download 4K (2 Cr) */}
                      <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                        <button
                          onClick={(e) => handleDownloadClick(item, e)}
                          style={{
                            flex: 1,
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                            gap: "6px",
                            padding: "8px 12px",
                            borderRadius: "9999px",
                            background:
                              appMode === "basic" || item.is_download_unlocked
                                ? "rgba(16, 185, 129, 0.15)"
                                : "var(--grad-ai-cosmic, linear-gradient(90deg, #946DF0 0%, #E87DB3 53.6%, #F3B178 100%))",
                            border: appMode === "basic" || item.is_download_unlocked ? "1px solid rgba(16, 185, 129, 0.4)" : "none",
                            color: appMode === "basic" || item.is_download_unlocked ? S.success : "#000000",
                            fontSize: "11px",
                            fontWeight: 700,
                            cursor: "pointer",
                          }}
                        >
                          <Download size={13} />
                          <span>
                            {appMode === "basic"
                              ? "Download"
                              : item.is_download_unlocked
                              ? "Re-Download (Free $0.00)"
                              : "Download 4K (2 Cr)"}
                          </span>
                        </button>

                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            setDeleteModalJob(item);
                          }}
                          title="Delete from Library"
                          style={{
                            padding: "8px",
                            borderRadius: "8px",
                            background: "rgba(255,255,255,0.04)",
                            border: `1px solid ${S.borderLight}`,
                            color: S.textMuted,
                            cursor: "pointer",
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                          }}
                          onMouseEnter={(e) => ((e.currentTarget as HTMLButtonElement).style.color = "#ef4444")}
                          onMouseLeave={(e) => ((e.currentTarget as HTMLButtonElement).style.color = S.textMuted)}
                        >
                          <Trash2 size={13} />
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* ══ DOWNLOAD PAYWALL GATE MODAL (Rule 1) ═══════════════ */}
      {paywallModalJob && (
        <div
          onClick={() => {
            if (!unlocking) setPaywallModalJob(null);
          }}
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
              boxShadow: "0 20px 50px rgba(0,0,0,0.9)",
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
                type="button"
                disabled={unlocking}
                onClick={() => {
                  if (!unlocking) setPaywallModalJob(null);
                }}
                style={{
                  background: "transparent",
                  border: "none",
                  color: S.textSecondary,
                  cursor: unlocking ? "not-allowed" : "pointer",
                  opacity: unlocking ? 0.4 : 1,
                }}
              >
                <X size={18} />
              </button>
            </div>

            <div style={{ borderRadius: "10px", overflow: "hidden", maxHeight: "160px", background: S.isDark ? "#000" : S.surfaceLight }}>
              <img
                src={paywallModalJob.image_url}
                alt=""
                style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }}
              />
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
                type="button"
                disabled={unlocking}
                onClick={() => {
                  if (!unlocking) setPaywallModalJob(null);
                }}
                style={{
                  flex: 1,
                  padding: "10px",
                  borderRadius: "8px",
                  background: "transparent",
                  border: `1px solid ${S.borderLight}`,
                  color: S.textSecondary,
                  fontSize: "12px",
                  fontWeight: 600,
                  cursor: unlocking ? "not-allowed" : "pointer",
                  opacity: unlocking ? 0.4 : 1,
                }}
              >
                Cancel
              </button>

              <button
                onClick={handleConfirmPaywallUnlock}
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
      {/* ── IMAGE LIGHTBOX MODAL ─────────────────────────────── */}
      <ImageLightboxModal
        isOpen={Boolean(lightboxJob)}
        imageUrl={lightboxJob?.image_url || ""}
        title={lightboxJob?.prompt || "Creation Master"}
        subtitle={lightboxJob?.category || lightboxJob?.model || "AI Generation"}
        aspectRatio={lightboxJob?.aspect_ratio}
        isUnlocked={lightboxJob?.is_download_unlocked}
        onClose={() => setLightboxJob(null)}
        onDownload={() => {
          if (lightboxJob) handleDownloadClick(lightboxJob);
        }}
      />

      {/* ── DELETE CONFIRMATION MODAL ───────────────────────── */}
      <DeleteConfirmationModal
        isOpen={Boolean(deleteModalJob)}
        title="Delete Creation"
        description="Are you sure you want to permanently delete this creation from your Cloud Library? This action cannot be undone."
        isDeleting={isDeleting}
        onConfirm={handleDeleteConfirm}
        onClose={() => setDeleteModalJob(null)}
      />
    </div>
  );
}
