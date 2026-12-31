'use client'

import { useState, useRef, useEffect, useCallback, Suspense } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import Link from "next/link";
import {
  Wand2,
  Scissors,
  SunMedium,
  Maximize2,
  Upload,
  Download,
  Check,
  Sparkles,
  ArrowRight,
  ShieldCheck,
  Zap,
  Sliders,
  Split,
  Eye,
  Trash2,
  RefreshCw,
  Sun,
  Camera,
  History,
  Layers,
  Box,
  FileText,
  Image as ImageIcon,
  Palette,
} from "lucide-react";
import { RelightPresetId } from "@/lib/utils/image-processing";
import { useUser } from "@/context/UserContext";
import { useDrawer } from "@/context/DrawerContext";
import { toolsApi, type ToolHistoryItem, type BaseToolResponse } from "@/lib/api/toolsApi";
import { ToolHistoryModal } from "@/components/tools/ToolHistoryModal";
import { MagicObjectEraser } from "@/components/tools/MagicObjectEraser";
import { PhotoColorizer } from "@/components/tools/PhotoColorizer";
import { MagicGrabTool } from "@/components/tools/MagicGrabTool";
import { type ProductPackResponse } from "@/lib/api/toolsApi";
import { saveGeneration } from "@/lib/supabase/db";
import { theme } from "@/lib/theme/themeGuard";
import { useTheme } from "@/context/ThemeContext";
import { ThemeLoader } from "@/components/ui/ThemeLoader";
import { toFriendlyErrorMessage } from "@/lib/utils/friendlyError";
import { GuestAuthGateModal, useGuestAuthGate } from "@/components/auth/GuestAuthGate";

const S = theme.colors;

type ToolTab =
  | "edit_image"
  | "cutout"
  | "magic_grab"
  | "object_eraser"
  | "colorizer"
  | "ai_background"
  | "ai_expand"
  | "upscale"
  | "product_detail"
  | "marketing_poster"
  | "relight";

const RELIGHT_PRESETS: {
  id: RelightPresetId;
  label: string;
  icon: string;
  desc: string;
  filter: string;
  badge: string;
}[] = [
  {
    id: "golden_hour",
    label: "Golden Hour Sunset",
    icon: "🌅",
    desc: "Warm amber sun flare and soft skin tones",
    filter: "brightness(1.06) contrast(1.08) saturate(1.28) sepia(0.2)",
    badge: "Warm 3200K Sunset Flare",
  },
  {
    id: "studio_neon",
    label: "Studio Cyber Neon",
    icon: "🌆",
    desc: "Vibrant cyan & magenta dual-rim highlights",
    filter: "contrast(1.22) saturate(1.3) brightness(0.96)",
    badge: "Dual Cyan/Magenta Rim",
  },
  {
    id: "rim_light",
    label: "Dramatic Rim Light",
    icon: "⚡",
    desc: "High-contrast edge separation for subjects",
    filter: "contrast(1.3) brightness(0.9)",
    badge: "Chiaroscuro Silhouette",
  },
  {
    id: "soft_bokeh",
    label: "85mm Portrait Bokeh",
    icon: "📸",
    desc: "Ultra-shallow depth of field blur & light discs",
    filter: "contrast(1.05) saturate(1.1)",
    badge: "85mm f/1.4 Lens Blur",
  },
];

/* ── Optical Lighting & Atmospheric Overlays (Zero-Token, Zero-CORS, 60fps) ── */
function OpticalLightingOverlay({
  preset,
  intensity = 0.85,
}: {
  preset: RelightPresetId;
  intensity?: number;
}) {
  if (preset === "golden_hour") {
    return (
      <div style={{ position: "absolute", inset: 0, pointerEvents: "none", opacity: intensity }}>
        <div
          style={{
            position: "absolute",
            inset: 0,
            background: "linear-gradient(135deg, rgba(255, 175, 45, 0.45) 0%, rgba(255, 110, 20, 0.25) 50%, rgba(180, 50, 0, 0.12) 100%)",
            mixBlendMode: "color-burn",
          }}
        />
        <div
          style={{
            position: "absolute",
            inset: 0,
            background: "radial-gradient(circle at 18% 14%, rgba(255, 255, 230, 0.88) 0%, rgba(255, 190, 60, 0.5) 25%, rgba(255, 120, 30, 0.25) 50%, transparent 75%)",
            mixBlendMode: "screen",
          }}
        />
        <div
          style={{
            position: "absolute",
            inset: 0,
            background: "rgba(255, 180, 50, 0.22)",
            mixBlendMode: "soft-light",
          }}
        />
        <div
          style={{
            position: "absolute",
            inset: 0,
            background: "linear-gradient(180deg, rgba(255, 215, 0, 0.35) 0%, transparent 28%)",
            mixBlendMode: "screen",
          }}
        />
      </div>
    );
  }

  if (preset === "studio_neon") {
    return (
      <div style={{ position: "absolute", inset: 0, pointerEvents: "none", opacity: intensity }}>
        <div
          style={{
            position: "absolute",
            inset: 0,
            background: "radial-gradient(circle at 50% 50%, transparent 35%, rgba(10, 5, 25, 0.75) 100%)",
            mixBlendMode: "multiply",
          }}
        />
        <div
          style={{
            position: "absolute",
            inset: 0,
            background: "linear-gradient(90deg, rgba(0, 229, 255, 0.72) 0%, rgba(0, 229, 255, 0.35) 16%, transparent 40%, transparent 60%, rgba(255, 0, 128, 0.35) 84%, rgba(255, 0, 128, 0.72) 100%)",
            mixBlendMode: "screen",
          }}
        />
        <div
          style={{
            position: "absolute",
            inset: 0,
            background: "linear-gradient(90deg, rgba(0, 180, 255, 0.35) 0%, transparent 25%, transparent 75%, rgba(230, 0, 110, 0.35) 100%)",
            mixBlendMode: "color-dodge",
          }}
        />
      </div>
    );
  }

  if (preset === "rim_light") {
    return (
      <div style={{ position: "absolute", inset: 0, pointerEvents: "none", opacity: intensity }}>
        <div
          style={{
            position: "absolute",
            inset: 0,
            background: "radial-gradient(circle at 50% 50%, transparent 30%, rgba(5, 5, 10, 0.85) 100%)",
            mixBlendMode: "multiply",
          }}
        />
        <div
          style={{
            position: "absolute",
            inset: 0,
            background: "linear-gradient(90deg, rgba(255, 255, 255, 0.6) 0%, rgba(255, 255, 255, 0.15) 10%, transparent 22%, transparent 78%, rgba(255, 255, 255, 0.15) 90%, rgba(255, 255, 255, 0.6) 100%)",
            mixBlendMode: "screen",
          }}
        />
      </div>
    );
  }

  if (preset === "soft_bokeh") {
    return (
      <div style={{ position: "absolute", inset: 0, pointerEvents: "none", opacity: intensity }}>
        <div
          style={{
            position: "absolute",
            inset: 0,
            backdropFilter: "blur(4px)",
            WebkitBackdropFilter: "blur(4px)",
            maskImage: "radial-gradient(circle at 50% 48%, transparent 28%, black 72%)",
            WebkitMaskImage: "radial-gradient(circle at 50% 48%, transparent 28%, black 72%)",
          }}
        />
      </div>
    );
  }

  return null;
}

function ToolsContent() {
  const router = useRouter();
  const { colors: S } = useTheme();
  const { setGlobalProcessing } = useDrawer();
  const searchParams = useSearchParams();
  const queryImage = searchParams.get("image");
  const queryAction = searchParams.get("action");
  const { user, profile } = useUser();
  const { gateOpen, actionLabel, requireAuth, closeGate } = useGuestAuthGate();

  const parseInitialTab = (): ToolTab => {
    if (queryAction === "edit_image" || queryAction === "edit") return "edit_image";
    if (queryAction === "ai_background" || queryAction === "background") return "ai_background";
    if (queryAction === "upscale") return "upscale";
    if (queryAction === "marketing_poster" || queryAction === "poster") return "marketing_poster";
    if (queryAction === "relight") return "relight";
    return "cutout";
  };

  const [activeTab, setActiveTab] = useState<ToolTab>(parseInitialTab);

  // Source & Result Image States (Independent per tool tab so uploaded images do not bleed across tools)
  const [tabImages, setTabImages] = useState<Record<ToolTab, string | null>>(() => {
    const initialTab = parseInitialTab();
    const map: Record<ToolTab, string | null> = {
      edit_image: null,
      cutout: null,
      magic_grab: null,
      object_eraser: null,
      colorizer: null,
      ai_background: null,
      ai_expand: null,
      upscale: null,
      product_detail: null,
      marketing_poster: null,
      relight: null,
    };
    if (queryImage) {
      map[initialTab] = queryImage;
    }
    return map;
  });

  const [tabOutputs, setTabOutputs] = useState<Record<ToolTab, string | null>>({
    edit_image: null,
    cutout: null,
    magic_grab: null,
    object_eraser: null,
    colorizer: null,
    ai_background: null,
    ai_expand: null,
    upscale: null,
    product_detail: null,
    marketing_poster: null,
    relight: null,
  });

  const sourceImage = tabImages[activeTab] || "";
  const cutoutOutput = tabOutputs.cutout;
  const toolOutput = tabOutputs[activeTab];
  const setCutoutOutput = (url: string | null) => {
    setTabOutputs((prev) => ({ ...prev, cutout: url }));
  };
  const setToolOutput = (url: string | null) => {
    setTabOutputs((prev) => ({ ...prev, [activeTab]: url }));
  };
  const [isProcessing, setIsProcessing] = useState<boolean>(false);
  const toolExecLockRef = useRef(false);
  const packExecLockRef = useRef(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    setErrorMessage(null);
  }, [activeTab]);
  const [tabAspectRatios, setTabAspectRatios] = useState<Record<string, string>>({});
  const [viewMode, setViewMode] = useState<"slider" | "result" | "original">("slider");
  const [sliderPos, setSliderPos] = useState<number>(50);

  // Edit Image State (Mobile ToolScreen.edit parity)
  const [editPrompt, setEditPrompt] = useState<string>("");
  const [editStrength, setEditStrength] = useState<"subtle" | "balanced" | "creative">("balanced");

  // AI Backgrounds State
  const [bgMode, setBgMode] = useState<"pure_white" | "smart" | "custom">("pure_white");
  const [customBackdrop, setCustomBackdrop] = useState<string>("Modern concrete podium with soft morning sunlight");
  const [bgRatio, setBgRatio] = useState<string>("1:1");
  const [bgQuality, setBgQuality] = useState<"1k" | "2k">("1k");
  const [bgTemplates, setBgTemplates] = useState<Array<{ id: string; name: string; description: string; credit_cost: number; prompt_suffix: string }>>([]);

  useEffect(() => {
    toolsApi.getAiBackgroundTemplates().then((tpls) => {
      if (Array.isArray(tpls) && tpls.length > 0) {
        setBgTemplates(tpls);
      }
    });
  }, []);

  // AI Expand State
  const [expandRatio, setExpandRatio] = useState<string>("16:9");
  const [expandQuality, setExpandQuality] = useState<"1k" | "2k">("1k");

  // Upscale State (Zero-Token Super-Resolution)
  const [upscaleScale, setUpscaleScale] = useState<2 | 4>(2);
  const [upscaleMode, setUpscaleMode] = useState<"photo" | "portrait" | "anime" | "fast">("photo");
  const [upscaleMeta, setUpscaleMeta] = useState<{ originalRes?: string; upscaledRes?: string; engine?: string } | null>(null);
  const [isUpscaleActive, setIsUpscaleActive] = useState<boolean>(true);

  // Product Detail State
  const [productName, setProductName] = useState<string>("Minimalist Chrono Watch");
  const [prodRatio, setProdRatio] = useState<string>("4:5");
  const [prodLang, setProdLang] = useState<string>("English");

  // Harmonization & Expansion States
  const [harmonizeLighting, setHarmonizeLighting] = useState<boolean>(true);
  const [expandAlignment, setExpandAlignment] = useState<"auto" | "center" | "left" | "right">("auto");
  const [expandPrompt, setExpandPrompt] = useState<string>("");

  // Product Pack State (4-Pack Listing Suite)
  const [productPackResult, setProductPackResult] = useState<ProductPackResponse | null>(null);
  const [isGeneratingPack, setIsGeneratingPack] = useState<boolean>(false);

  useEffect(() => {
    const busy = isProcessing || isGeneratingPack;
    setGlobalProcessing(busy);
    return () => setGlobalProcessing(false);
  }, [isProcessing, isGeneratingPack, setGlobalProcessing]);

  // Marketing Poster Extra States
  const [posterSubtext, setPosterSubtext] = useState<string>("");
  const [posterDiscount, setPosterDiscount] = useState<string>("");
  const [posterTheme, setPosterTheme] = useState<string>("bold_sale");

    // Marketing Poster State
  const [posterTopic, setPosterTopic] = useState<string>("Summer Cold Brew Iced Coffee Launch");
  const [posterHeadline, setPosterHeadline] = useState<string>("Cold. Bold. Refreshing.");
  const [posterCategory, setPosterCategory] = useState<string>("Commercial");
  const [posterRatio, setPosterRatio] = useState<string>("9:16");
  const [posterQuality, setPosterQuality] = useState<"1k" | "2k">("1k");

  // Relight States
  const [selectedRelightPreset, setSelectedRelightPreset] = useState<RelightPresetId>("golden_hour");
  const [relightIntensity, setRelightIntensity] = useState<number>(85);
  const [isRelightActive, setIsRelightActive] = useState<boolean>(true);

  // History Modal State
  const [isHistoryOpen, setIsHistoryOpen] = useState<boolean>(false);
  const [historyItems, setHistoryItems] = useState<ToolHistoryItem[]>([]);
  const [isLoadingHistory, setIsLoadingHistory] = useState<boolean>(false);
  const [hasMoreHistory, setHasMoreHistory] = useState<boolean>(true);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const isDraggingRef = useRef<boolean>(false);
  const [isDragging, setIsDragging] = useState<boolean>(false);

  // Handle Dragging of Comparison Slider with Sub-Pixel Precision
  const handleSliderMove = useCallback((clientX: number) => {
    if (!containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    const x = clientX - rect.left;
    const pct = Math.max(0, Math.min(100, (x / rect.width) * 100));
    setSliderPos(Math.round(pct * 10) / 10);
  }, []);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.preventDefault();
    isDraggingRef.current = true;
    setIsDragging(true);
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {}
    handleSliderMove(e.clientX);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (isDraggingRef.current) {
      e.preventDefault();
      handleSliderMove(e.clientX);
    }
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    isDraggingRef.current = false;
    setIsDragging(false);
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {}
  };

  const handleFileUpload = (file: File) => {
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setErrorMessage("Please choose a valid photo (JPG, PNG, or WEBP).");
      return;
    }
    if (file.size > 15 * 1024 * 1024) {
      setErrorMessage("This photo is larger than 15 MB. Please choose a smaller image.");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = reader.result as string;
      const probe = new Image();
      probe.onload = () => {
        if (probe.naturalWidth > 0 && probe.naturalHeight > 0) {
          setTabAspectRatios((prev) => ({
            ...prev,
            [activeTab]: `${probe.naturalWidth} / ${probe.naturalHeight}`,
          }));
        }
      };
      probe.src = dataUrl;
      setTabImages((prev) => ({ ...prev, [activeTab]: dataUrl }));
      setTabOutputs((prev) => ({ ...prev, [activeTab]: null }));
      if (activeTab === "cutout") setCutoutOutput(null);
      setToolOutput(null);
      setProductPackResult(null);
      setUpscaleMeta(null);
      setErrorMessage(null);
      setViewMode("slider");
      setSliderPos(50);
    };
    reader.onerror = () => {
      setErrorMessage("Could not read this photo. Please try another image.");
    };
    reader.readAsDataURL(file);
  };

  const handleRemoveImage = () => {
    setTabImages((prev) => ({ ...prev, [activeTab]: null }));
    setTabOutputs((prev) => ({ ...prev, [activeTab]: null }));
    if (activeTab === "cutout") setCutoutOutput(null);
    setToolOutput(null);
    setProductPackResult(null);
    setUpscaleMeta(null);
    setErrorMessage(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  // Open Tool History Modal
  const handleOpenHistory = async () => {
    setIsHistoryOpen(true);
    setIsLoadingHistory(true);
    try {
      const items = await toolsApi.getHistory(user?.id || profile.email || "default", undefined, 20, 0);
      setHistoryItems(items);
      setHasMoreHistory(items.length >= 20);
    } catch (e) {
      console.warn("Failed to load history:", e);
    } finally {
      setIsLoadingHistory(false);
    }
  };

  // Load next paginated page of history
  const handleLoadMoreHistory = async () => {
    if (isLoadingHistory || !hasMoreHistory) return;
    setIsLoadingHistory(true);
    try {
      const offset = historyItems.length;
      const nextBatch = await toolsApi.getHistory(user?.id || profile.email || "default", undefined, 20, offset);
      if (nextBatch.length < 20) {
        setHasMoreHistory(false);
      }
      setHistoryItems((prev) => [...prev, ...nextBatch]);
    } catch (e) {
      console.warn("Failed to load more history:", e);
    } finally {
      setIsLoadingHistory(false);
    }
  };

  /* ── E-Commerce 4-Pack Suite Generator ──────────────────────── */
  const handleGenerateProductPack = async () => {
    if (!requireAuth("use AI tools")) return;
    if (!sourceImage || isProcessing || isGeneratingPack || packExecLockRef.current) return;
    packExecLockRef.current = true;
    setIsGeneratingPack(true);
    setErrorMessage(null);

    try {
      const packRes = await toolsApi.generateProductPack({
        imageUrl: sourceImage,
        productName: productName.trim() || "Commercial Product",
        aspectRatio: prodRatio,
        language: prodLang,
        harmonizeLighting,
        userId: user?.id,
      });

      setProductPackResult(packRes);
      const heroUrl = packRes.studio_pedestal_url || packRes.amazon_white_url || packRes.all_urls[0];
      if (heroUrl) {
        setToolOutput(heroUrl);
        setViewMode("result");
      }

      if (heroUrl) {
        saveGeneration(
          {
            prompt: `E-Commerce 4-Pack Listing (${productName || "Product Listing"})`,
            image_url: heroUrl,
            model: "TOOL_PRODUCT_PACK",
            aspect_ratio: "4:5",
            user_id: user?.id,
            user_email: profile.email,
            credits_deducted: 0,
            type: "TOOL_GEN",
          },
          user?.id || profile.email
        ).catch(() => {});
      }
      window.dispatchEvent(new Event("craftai_wallet_updated"));
    } catch (err: any) {
      console.error("Product pack failed:", err);
      window.dispatchEvent(new Event("craftai_wallet_updated"));
      setErrorMessage(toFriendlyErrorMessage(err, "Could not generate product pack right now."));
    } finally {
      packExecLockRef.current = false;
      setIsGeneratingPack(false);
    }
  };

    /* ── Unified Tool Execution Handler ────────────────────────── */
  const handleExecuteActiveTool = async () => {
    if (!sourceImage || isProcessing || toolExecLockRef.current) return;
    if (!requireAuth("use AI tools")) return;
    toolExecLockRef.current = true;
    setIsProcessing(true);
    setErrorMessage(null);

    try {
      let res: BaseToolResponse | null = null;

      if (activeTab === "edit_image") {
        if (!editPrompt.trim()) {
          setErrorMessage("Please describe what you want to change in your photo.");
          setIsProcessing(false);
          return;
        }
        res = await toolsApi.generateAiBackground({
          imageUrl: sourceImage,
          mode: "edit_image",
          customBackdrop: `${editPrompt.trim()} (edit strength: ${editStrength})`,
          aspectRatio: "Auto",
          userId: user?.id,
        });
        const url = res.output_url || res.image_url;
        setToolOutput(url);
        setViewMode("slider");
        setSliderPos(50);
      } else if (activeTab === "cutout") {
        res = await toolsApi.removeBackground(sourceImage, user?.id);
        const url = res.cutout_url || res.output_url || res.image_url;
        setCutoutOutput(url);
        setToolOutput(url);
        setViewMode("result");
      } else if (activeTab === "ai_background") {
        res = await toolsApi.generateAiBackground({
          imageUrl: sourceImage,
          mode: bgMode,
          customBackdrop: bgMode === "custom" ? customBackdrop : undefined,
          aspectRatio: bgRatio,
          quality: bgQuality,
          harmonizeLighting,
          userId: user?.id,
        });
        const url = res.output_url || res.image_url;
        setToolOutput(url);
        setViewMode("slider");
        setSliderPos(50);
      } else if (activeTab === "ai_expand") {
        res = await toolsApi.expandImage({
          imageUrl: sourceImage,
          targetRatio: expandRatio,
          alignment: expandAlignment,
          prompt: expandPrompt.trim() || undefined,
          quality: expandQuality,
          userId: user?.id,
        });
        const url = res.output_url || res.image_url;
        setToolOutput(url);
        setViewMode("slider");
        setSliderPos(50);
      } else if (activeTab === "upscale") {
        res = await toolsApi.upscaleImage({
          imageUrl: sourceImage,
          scale: upscaleScale,
          scaleFactor: upscaleScale,
          mode: upscaleMode,
          userId: user?.id,
        });
        const url = res.output_url || res.image_url;
        setToolOutput(url);
        setIsUpscaleActive(true);
        if (res.original_resolution && res.upscaled_resolution) {
          setUpscaleMeta({
            originalRes: res.original_resolution,
            upscaledRes: res.upscaled_resolution,
            engine: res.engine,
          });
        }
        setViewMode("slider");
        setSliderPos(50);
      } else if (activeTab === "product_detail") {
        res = await toolsApi.generateProductDetail({
          imageUrl: sourceImage,
          productName: productName.trim() || "Commercial Product",
          aspectRatio: prodRatio,
          language: prodLang,
          harmonizeLighting,
          userId: user?.id,
        });
        const url = res.output_url || res.image_url;
        setToolOutput(url);
        setViewMode("result");
      } else if (activeTab === "marketing_poster") {
        res = await toolsApi.generateMarketingPoster({
          imageUrl: sourceImage,
          topic: posterTopic.trim() || "Promotional Launch",
          category: posterCategory,
          headline: posterHeadline.trim() || undefined,
          subtext: posterSubtext.trim() || undefined,
          discountBadge: posterDiscount.trim() || undefined,
          theme: posterTheme,
          aspectRatio: posterRatio,
          quality: posterQuality,
          userId: user?.id,
        });
        const url = res.output_url || res.image_url;
        setToolOutput(url);
        setViewMode("result");
      }

      if (res && res.credits_deducted > 0) {
        window.dispatchEvent(new Event("craftai_wallet_updated"));
      }

      // Auto-save output to live Supabase DB and Cloud Library
      if (res) {
        const finalUrl = res.cutout_url || res.output_url || res.image_url;
        if (finalUrl) {
          const promptLabel =
            activeTab === "cutout"
              ? "Background Cutout (RMBG-1.4)"
              : activeTab === "ai_background"
              ? `AI Background (${bgMode})`
              : activeTab === "ai_expand"
              ? `AI Expand Outpaint (${expandRatio})`
              : activeTab === "upscale"
              ? `AI Upscale (${upscaleScale}x)`
              : activeTab === "product_detail"
              ? `Product Detail (${productName || "Product Showroom"})`
              : activeTab === "marketing_poster"
              ? `Marketing Poster (${posterTopic || "Promotional Launch"})`
              : "AI Tool Edit";

          const toolTypeTag =
            activeTab === "cutout"
              ? "TOOL_CUTOUT"
              : activeTab === "ai_background"
              ? "TOOL_AI_BACKGROUND"
              : activeTab === "ai_expand"
              ? "TOOL_AI_EXPAND"
              : activeTab === "upscale"
              ? "TOOL_UPSCALE"
              : activeTab === "product_detail"
              ? "TOOL_PRODUCT_DETAIL"
              : activeTab === "marketing_poster"
              ? "TOOL_MARKETING_POSTER"
              : "TOOL_EDIT";

          const effectiveUserId = user?.id || undefined;
          if (effectiveUserId) {
            saveGeneration(
              {
                prompt: promptLabel,
                image_url: finalUrl,
                model: "CraftAI Tool Engine",
                aspect_ratio: "1:1",
                user_id: effectiveUserId,
                type: toolTypeTag,
                credits_deducted: res.credits_deducted || 0,
                is_download_unlocked: activeTab === "cutout" || activeTab === "upscale" || (activeTab === "ai_background" && bgMode === "pure_white"),
              },
              effectiveUserId
            ).catch((err) => console.warn("Auto-save tool creation notice:", err));
          }
        }
      }
    } catch (err: any) {
      console.error("Tool execution error:", err);
      window.dispatchEvent(new Event("craftai_wallet_updated"));
      setErrorMessage(
        toFriendlyErrorMessage(
          err,
          "Could not process this image right now. Please try again in a moment."
        )
      );
    } finally {
      toolExecLockRef.current = false;
      setIsProcessing(false);
    }
  };

  // Download Trigger
  const triggerDownload = async (url: string) => {
    const ext = `${activeTab}.png`;
    try {
      const resp = await fetch(url);
      const blob = await resp.blob();
      const blobUrl = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = blobUrl;
      a.download = `craftai-${ext}`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(() => URL.revokeObjectURL(blobUrl), 1500);
    } catch {
      const a = document.createElement("a");
      a.href = url;
      a.download = `craftai-${ext}`;
      a.target = "_blank";
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
    }
  };

  const activePresetObj = RELIGHT_PRESETS.find(p => p.id === selectedRelightPreset);

  const currentOutput =
    activeTab === "cutout"
      ? cutoutOutput
      : activeTab === "relight"
      ? sourceImage
      : toolOutput || sourceImage;

  const remixPromptTitle =
    activeTab === "cutout"
      ? "Refine transparent cutout"
      : activeTab === "ai_background"
      ? `Refine backdrop (${bgMode})`
      : activeTab === "ai_expand"
      ? `Expand canvas ${expandRatio}`
      : activeTab === "upscale"
      ? "Enhance 4K resolution"
      : activeTab === "product_detail"
      ? `Commercial showcase for ${productName}`
      : activeTab === "marketing_poster"
      ? `Marketing poster for ${posterTopic}`
      : `Relight with ${activePresetObj?.label || "optical lights"}`;

  return (
    <div
      style={{
        minHeight: "100%",
        background: S.background,
        display: "flex",
        flexDirection: "column",
        padding: "clamp(16px, 4vw, 36px)",
      }}
    >
      {/* Hidden SVG 4K Convolution Sharpening Filter */}
      <svg style={{ position: "absolute", width: 0, height: 0, pointerEvents: "none" }} aria-hidden="true">
        <defs>
          <filter id="craftai-4k-sharpen">
            <feConvolveMatrix
              order="3 3"
              preserveAlpha="true"
              kernelMatrix="0 -0.85 0 -0.85 4.4 -0.85 0 -0.85 0"
            />
          </filter>
        </defs>
      </svg>

      <div style={{ maxWidth: "1160px", margin: "0 auto", width: "100%" }}>
        {/* ── Page Header ────────────────────────────────────── */}
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "20px", flexWrap: "wrap", gap: "12px" }}>
          <div>
            <h1
              style={{
                margin: 0,
                fontSize: "22px",
                fontWeight: 700,
                color: S.textPrimary,
                display: "flex",
                alignItems: "center",
                gap: "10px",
              }}
            >
              <Wand2 size={24} style={{ color: S.cyan }} />
              Creative Tools
            </h1>
            <p style={{ margin: "6px 0 0", fontSize: "13px", color: S.textSecondary }}>
              Zero-token CPU cutout, contextual backdrops, generative canvas outpaint &amp; e-commerce generators.
            </p>
          </div>

          <button
            id="btn-open-tool-history"
            disabled={isProcessing || isGeneratingPack}
            onClick={handleOpenHistory}
            style={{
              display: "flex",
              alignItems: "center",
              gap: "6px",
              padding: "8px 14px",
              borderRadius: "8px",
              background: "rgba(255, 255, 255, 0.05)",
              border: `1px solid ${S.borderLight}`,
              color: S.textPrimary,
              fontSize: "12.5px",
              fontWeight: 600,
              cursor: isProcessing || isGeneratingPack ? "not-allowed" : "pointer",
              opacity: isProcessing || isGeneratingPack ? 0.5 : 1,
            }}
          >
            <History size={15} style={{ color: S.cyan }} />
            <span>Audit History</span>
          </button>
        </div>

        {/* ── Tool Tabs (All 6 Skills + Optical Relight) ───────── */}
        <div
          style={{
            display: "flex",
            gap: "8px",
            borderBottom: `1px solid ${S.borderLight}`,
            paddingBottom: "12px",
            marginBottom: "24px",
            overflowX: "auto",
            pointerEvents: isProcessing || isGeneratingPack ? "none" : "auto",
            opacity: isProcessing || isGeneratingPack ? 0.55 : 1,
          }}
        >
          <button
            onClick={() => router.push("/studio")}
            style={{
              display: "flex",
              alignItems: "center",
              gap: "8px",
              padding: "8px 14px",
              borderRadius: "10px",
              background: S.card,
              border: `1px solid ${S.borderLight}`,
              color: S.textSecondary,
              fontSize: "12.5px",
              fontWeight: 500,
              cursor: "pointer",
              whiteSpace: "nowrap",
            }}
          >
            <Wand2 size={15} style={{ color: S.primary }} />
            <span>AI Generation</span>
          </button>

          <button
            onClick={() => { setActiveTab("edit_image"); setViewMode("slider"); setSliderPos(50); setErrorMessage(null); }}
            style={{
              display: "flex",
              alignItems: "center",
              gap: "8px",
              padding: "8px 14px",
              borderRadius: "10px",
              background: activeTab === "edit_image" ? "rgba(6, 182, 212, 0.14)" : S.card,
              border: activeTab === "edit_image" ? `1px solid ${S.cyan}` : `1px solid ${S.borderLight}`,
              color: activeTab === "edit_image" ? "#ffffff" : S.textSecondary,
              fontSize: "12.5px",
              fontWeight: activeTab === "edit_image" ? 700 : 500,
              cursor: "pointer",
              whiteSpace: "nowrap",
            }}
          >
            <ImageIcon size={15} style={{ color: S.cyan }} />
            <span>Edit Image</span>
          </button>

          <button
            onClick={() => { setActiveTab("cutout"); setViewMode("slider"); setSliderPos(50); }}
            style={{
              display: "flex",
              alignItems: "center",
              gap: "8px",
              padding: "8px 14px",
              borderRadius: "10px",
              background: activeTab === "cutout" ? "rgba(168, 85, 247, 0.18)" : S.card,
              border: activeTab === "cutout" ? `1px solid ${S.purple}` : `1px solid ${S.borderLight}`,
              color: activeTab === "cutout" ? "#ffffff" : S.textSecondary,
              fontSize: "12.5px",
              fontWeight: activeTab === "cutout" ? 700 : 500,
              cursor: "pointer",
              whiteSpace: "nowrap",
            }}
          >
            <Scissors size={15} style={{ color: S.purple }} />
            <span>Remove Background (Free)</span>
          </button>

          <button
            onClick={() => { setActiveTab("ai_background"); setViewMode("slider"); setSliderPos(50); }}
            style={{
              display: "flex",
              alignItems: "center",
              gap: "8px",
              padding: "8px 14px",
              borderRadius: "10px",
              background: activeTab === "ai_background" ? "rgba(232, 125, 179, 0.18)" : S.card,
              border: activeTab === "ai_background" ? `1px solid ${S.cyan}` : `1px solid ${S.borderLight}`,
              color: activeTab === "ai_background" ? "#ffffff" : S.textSecondary,
              fontSize: "12.5px",
              fontWeight: activeTab === "ai_background" ? 700 : 500,
              cursor: "pointer",
              whiteSpace: "nowrap",
            }}
          >
            <Sparkles size={15} style={{ color: S.cyan }} />
            <span>AI Backgrounds (10 Cr)</span>
          </button>

          <button
            onClick={() => { setActiveTab("marketing_poster"); setViewMode("result"); }}
            style={{
              display: "flex",
              alignItems: "center",
              gap: "8px",
              padding: "8px 14px",
              borderRadius: "10px",
              background: activeTab === "marketing_poster" ? "rgba(251, 146, 60, 0.18)" : S.card,
              border: activeTab === "marketing_poster" ? "1px solid #fb923c" : `1px solid ${S.borderLight}`,
              color: activeTab === "marketing_poster" ? S.textPrimary : S.textSecondary,
              fontSize: "12.5px",
              fontWeight: activeTab === "marketing_poster" ? 700 : 500,
              cursor: "pointer",
              whiteSpace: "nowrap",
            }}
          >
            <FileText size={15} style={{ color: "#fb923c" }} />
            <span>Marketing Poster (10 Cr)</span>
          </button>

          <button
            onClick={() => { setActiveTab("upscale"); setViewMode("slider"); setSliderPos(50); }}
            style={{
              display: "flex",
              alignItems: "center",
              gap: "8px",
              padding: "8px 14px",
              borderRadius: "10px",
              background: activeTab === "upscale" ? "rgba(16, 185, 129, 0.18)" : S.card,
              border: activeTab === "upscale" ? `1px solid ${S.success}` : `1px solid ${S.borderLight}`,
              color: activeTab === "upscale" ? S.textPrimary : S.textSecondary,
              fontSize: "12.5px",
              fontWeight: activeTab === "upscale" ? 700 : 500,
              cursor: "pointer",
              whiteSpace: "nowrap",
            }}
          >
            <Maximize2 size={15} style={{ color: S.success }} />
            <span>4K Upscale (2 Cr)</span>
          </button>
        </div>

        {/* ── Error Banner ────────────────────────────────────── */}
        {errorMessage && (
          <div
            style={{
              marginBottom: "20px",
              padding: "12px 16px",
              background: "rgba(239, 68, 68, 0.12)",
              border: "1px solid rgba(239, 68, 68, 0.3)",
              borderRadius: "10px",
              color: "#fca5a5",
              fontSize: "13px",
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
            }}
          >
            <span>⚠️ {errorMessage}</span>
            <button
              onClick={() => setErrorMessage(null)}
              style={{
                background: "transparent",
                border: "none",
                color: "#fca5a5",
                cursor: "pointer",
                fontWeight: 700,
              }}
            >
              ✕
            </button>
          </div>
        )}

        {/* ── Main Workspace Grid ─────────────────────────────── */}
        {activeTab === "magic_grab" ? (
          <MagicGrabTool
            initialImageUrl={tabImages.magic_grab || undefined}
            onImageChange={(url) => setTabImages((prev) => ({ ...prev, magic_grab: url }))}
            onSavedToLibrary={(cutoutUrl) => {
              setTabOutputs((prev) => ({ ...prev, magic_grab: cutoutUrl }));
              setToolOutput(cutoutUrl);
            }}
          />
        ) : activeTab === "object_eraser" ? (
          <MagicObjectEraser
            initialImageUrl={tabImages.object_eraser || undefined}
            onImageChange={(url) => setTabImages((prev) => ({ ...prev, object_eraser: url }))}
            onSavedToLibrary={(url) => {
              setTabOutputs((prev) => ({ ...prev, object_eraser: url }));
              setToolOutput(url);
            }}
          />
        ) : activeTab === "colorizer" ? (
          <PhotoColorizer
            initialImageUrl={tabImages.colorizer || undefined}
            onImageChange={(url) => setTabImages((prev) => ({ ...prev, colorizer: url }))}
            onSavedToLibrary={(url) => {
              setTabOutputs((prev) => ({ ...prev, colorizer: url }));
              setToolOutput(url);
            }}
          />
        ) : (
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(min(340px, 100%), 1fr))",
              gap: "24px",
              alignItems: "start",
            }}
          >
          {/* Left Canvas (Before / After Comparison or Preview) */}
          <div
            style={{
              background: S.card,
              border: `1px solid ${S.borderLight}`,
              borderRadius: "18px",
              padding: "20px",
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
            }}
          >
            {/* View Mode Controls Bar */}
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                width: "100%",
                marginBottom: "12px",
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap" }}>
                <span
                  style={{
                    fontSize: "11px",
                    fontWeight: 700,
                    padding: "3px 8px",
                    borderRadius: "5px",
                    background: "rgba(148, 109, 240, 0.2)",
                    color: "#c7d2fe",
                    textTransform: "uppercase",
                  }}
                >
                  {activeTab.replace(/_/g, " ")}
                </span>

                {sourceImage && (
                  <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                    <button
                      type="button"
                      disabled={isProcessing || isGeneratingPack}
                      onClick={() => fileInputRef.current?.click()}
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: "4px",
                        padding: "3px 8px",
                        borderRadius: "6px",
                        background: "rgba(255, 255, 255, 0.06)",
                        border: `1px solid ${S.borderLight}`,
                        color: S.textPrimary,
                        fontSize: "11px",
                        fontWeight: 600,
                        cursor: isProcessing || isGeneratingPack ? "not-allowed" : "pointer",
                        opacity: isProcessing || isGeneratingPack ? 0.45 : 1,
                      }}
                      title="Replace image for this tool"
                    >
                      <Upload size={11} style={{ color: S.primary }} />
                      <span>Replace</span>
                    </button>
                    <button
                      type="button"
                      disabled={isProcessing || isGeneratingPack}
                      onClick={handleRemoveImage}
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: "4px",
                        padding: "3px 8px",
                        borderRadius: "6px",
                        background: "rgba(239, 68, 68, 0.08)",
                        border: "1px solid rgba(239, 68, 68, 0.25)",
                        color: "#f87171",
                        fontSize: "11px",
                        fontWeight: 600,
                        cursor: isProcessing || isGeneratingPack ? "not-allowed" : "pointer",
                        opacity: isProcessing || isGeneratingPack ? 0.45 : 1,
                      }}
                      title="Remove image from this tool"
                    >
                      <Trash2 size={11} />
                      <span>Remove</span>
                    </button>
                  </div>
                )}
              </div>

              {/* Toggle Buttons: Split Slider vs Result Only (shown once output exists) */}
              {(Boolean(currentOutput) || (activeTab === "relight" && Boolean(sourceImage))) && (
              <div
                style={{
                  display: "flex",
                  gap: "4px",
                  background: "rgba(255, 255, 255, 0.04)",
                  padding: "3px",
                  borderRadius: "8px",
                }}
              >
                <button
                  onClick={() => setViewMode("slider")}
                  style={{
                    padding: "4px 9px",
                    borderRadius: "6px",
                    border: "none",
                    background: viewMode === "slider" ? S.borderLight : "transparent",
                    color: viewMode === "slider" ? "#ffffff" : S.textSecondary,
                    fontSize: "11px",
                    fontWeight: 600,
                    cursor: "pointer",
                    display: "flex",
                    alignItems: "center",
                    gap: "4px",
                  }}
                >
                  <Split size={12} />
                  <span>Compare</span>
                </button>

                <button
                  onClick={() => setViewMode("result")}
                  style={{
                    padding: "4px 9px",
                    borderRadius: "6px",
                    border: "none",
                    background: viewMode === "result" ? S.borderLight : "transparent",
                    color: viewMode === "result" ? "#ffffff" : S.textSecondary,
                    fontSize: "11px",
                    fontWeight: 600,
                    cursor: "pointer",
                    display: "flex",
                    alignItems: "center",
                    gap: "4px",
                  }}
                >
                  <Eye size={12} />
                  <span>Result</span>
                </button>
              </div>
              )}
            </div>

            {/* Canvas Display Container */}
            <div
              ref={containerRef}
              onPointerDown={sourceImage && (Boolean(currentOutput) || activeTab === "relight") ? handlePointerDown : undefined}
              onPointerMove={sourceImage && (Boolean(currentOutput) || activeTab === "relight") ? handlePointerMove : undefined}
              onPointerUp={sourceImage ? handlePointerUp : undefined}
              onPointerCancel={sourceImage ? handlePointerUp : undefined}
              style={{
                position: "relative",
                width: "100%",
                borderRadius: "14px",
                overflow: "hidden",
                background: S.isDark ? "#08080c" : S.surfaceLight,
                aspectRatio: sourceImage ? (tabAspectRatios[activeTab] || "1/1") : "1/1",
                maxHeight: "70vh",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                boxShadow: "0 12px 36px rgba(0,0,0,0.7)",
                userSelect: "none",
                touchAction: "none",
                cursor: !sourceImage ? "default" : viewMode === "slider" && (Boolean(currentOutput) || activeTab === "relight") ? "ew-resize" : "default",
              }}
            >
              {isProcessing && (
                <ThemeLoader
                  overlay
                  size="lg"
                  label="Processing your photo..."
                  sublabel="Please wait while AI finishes this edit."
                />
              )}
              {!sourceImage ? (
                <div
                  onClick={() => fileInputRef.current?.click()}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={(e) => {
                    e.preventDefault();
                    const file = e.dataTransfer.files?.[0];
                    if (file) handleFileUpload(file);
                  }}
                  style={{
                    width: "100%",
                    height: "100%",
                    display: "flex",
                    flexDirection: "column",
                    alignItems: "center",
                    justifyContent: "center",
                    padding: "36px 24px",
                    textAlign: "center",
                    cursor: "pointer",
                    border: "2px dashed rgba(255, 255, 255, 0.12)",
                    borderRadius: "14px",
                    background: "rgba(255, 255, 255, 0.02)",
                    transition: "all 0.2s ease",
                    boxSizing: "border-box",
                  }}
                >
                  <div
                    style={{
                      width: "60px",
                      height: "60px",
                      borderRadius: "16px",
                      background: "rgba(148, 109, 240, 0.12)",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      color: S.primary,
                      marginBottom: "16px",
                    }}
                  >
                    <Upload size={28} />
                  </div>
                  <p style={{ margin: "0 0 6px", fontSize: "16px", fontWeight: 700, color: S.textPrimary }}>
                    Upload Image to Start
                  </p>
                  <p style={{ margin: "0 0 16px", fontSize: "13px", color: S.textSecondary, maxWidth: "340px", lineHeight: 1.5 }}>
                    Drag & drop an image here or click to browse. Supports high-resolution PNG, JPG, or WebP.
                  </p>
                  <span
                    style={{
                      padding: "9px 20px",
                      borderRadius: "9999px",
                      background: "var(--grad-ai-cosmic, linear-gradient(90deg, #946DF0 0%, #E87DB3 53.6%, #F3B178 100%))",
                      color: "#000000",
                      fontSize: "13px",
                      fontWeight: 700,
                      boxShadow: `0 0 16px ${S.primaryGlow}`,
                    }}
                  >
                    Choose Image
                  </span>
                </div>
              ) : (
                <>
                  {/* Image Rendering Logic */}
              {activeTab === "relight" ? (
                /* Optical Relight View */
                <div style={{ position: "relative", width: "100%", height: "100%" }}>
                  <img
                    src={sourceImage}
                    alt="Original"
                    style={{ width: "100%", height: "100%", objectFit: "contain", display: "block" }}
                  />
                  {viewMode === "slider" ? (
                    <>
                      <div
                        style={{
                          position: "absolute",
                          inset: 0,
                          clipPath: `inset(0 ${100 - sliderPos}% 0 0)`,
                          WebkitClipPath: `inset(0 ${100 - sliderPos}% 0 0)`,
                          pointerEvents: "none",
                        }}
                      >
                        <img
                          src={sourceImage}
                          alt="Relit"
                          style={{
                            width: "100%",
                            height: "100%",
                            objectFit: "contain",
                            filter: activePresetObj?.filter,
                            display: "block",
                          }}
                        />
                        <OpticalLightingOverlay preset={selectedRelightPreset} intensity={relightIntensity / 100} />
                      </div>
                    </>
                  ) : (
                    <div style={{ position: "absolute", inset: 0 }}>
                      <img
                        src={sourceImage}
                        alt="Relit"
                        style={{ width: "100%", height: "100%", objectFit: "contain", filter: activePresetObj?.filter }}
                      />
                      <OpticalLightingOverlay preset={selectedRelightPreset} intensity={relightIntensity / 100} />
                    </div>
                  )}
                </div>
              ) : activeTab === "cutout" && cutoutOutput ? (
                /* Cutout View */
                <div style={{ position: "relative", width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center" }}>
                  {viewMode === "result" ? (
                    <>
                      <div
                        style={{
                          position: "absolute",
                          inset: 0,
                          backgroundImage: `linear-gradient(45deg, #181824 25%, transparent 25%), linear-gradient(-45deg, #181824 25%, transparent 25%), linear-gradient(45deg, transparent 75%, #181824 75%), linear-gradient(-45deg, transparent 75%, #181824 75%)`,
                          backgroundSize: "20px 20px",
                          backgroundPosition: "0 0, 0 10px, 10px -10px, -10px 0px",
                        }}
                      />
                      <img
                        src={cutoutOutput}
                        alt="Transparent Cutout"
                        style={{ position: "relative", width: "100%", height: "100%", objectFit: "contain" }}
                      />
                    </>
                  ) : (
                    <>
                      {/* Layer 1: Clean Transparent Cutout Result (Bottom layer with checkerboard pattern) */}
                      <div
                        style={{
                          position: "absolute",
                          inset: 0,
                          backgroundImage: `linear-gradient(45deg, #181824 25%, transparent 25%), linear-gradient(-45deg, #181824 25%, transparent 25%), linear-gradient(45deg, transparent 75%, #181824 75%), linear-gradient(-45deg, transparent 75%, #181824 75%)`,
                          backgroundSize: "20px 20px",
                          backgroundPosition: "0 0, 0 10px, 10px -10px, -10px 0px",
                        }}
                      />
                      <img
                        src={cutoutOutput}
                        alt="Cutout After"
                        style={{
                          position: "absolute",
                          inset: 0,
                          width: "100%",
                          height: "100%",
                          objectFit: "contain",
                          display: "block",
                          pointerEvents: "none",
                        }}
                      />

                      {/* Layer 2: Original Before (Top layer clipped via clip-path for exact 1:1 alignment) */}
                      <img
                        src={sourceImage}
                        alt="Original Before"
                        style={{
                          position: "absolute",
                          inset: 0,
                          width: "100%",
                          height: "100%",
                          objectFit: "contain",
                          display: "block",
                          clipPath: `inset(0 ${100 - sliderPos}% 0 0)`,
                          WebkitClipPath: `inset(0 ${100 - sliderPos}% 0 0)`,
                          pointerEvents: "none",
                        }}
                      />

                      {/* Divider line */}
                      <div
                        style={{
                          position: "absolute",
                          top: 0,
                          bottom: 0,
                          left: `${sliderPos}%`,
                          width: "2px",
                          background: S.purple,
                          boxShadow: "0 0 10px rgba(168, 85, 247, 0.8)",
                          pointerEvents: "none",
                          transform: "translateX(-50%)",
                        }}
                      />
                    </>
                  )}
                </div>
              ) : toolOutput ? (
                /* Generalized AI Output (AI Backgrounds, Expand, Upscale, Product Detail, Poster) */
                <div style={{ position: "relative", width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center" }}>
                  {viewMode === "result" ? (
                    <img
                      src={toolOutput}
                      alt="AI Tool Result"
                      style={{ width: "100%", height: "100%", objectFit: "contain" }}
                    />
                  ) : (
                    <>
                      {/* Layer 1: Tool Output Result (Bottom layer) */}
                      <img
                        src={toolOutput}
                        alt="Processed After"
                        style={{
                          position: "absolute",
                          inset: 0,
                          width: "100%",
                          height: "100%",
                          objectFit: "contain",
                          display: "block",
                          pointerEvents: "none",
                        }}
                      />

                      {/* Layer 2: Original Before (Top layer clipped via clip-path for exact 1:1 alignment) */}
                      <img
                        src={sourceImage}
                        alt="Original Before"
                        style={{
                          position: "absolute",
                          inset: 0,
                          width: "100%",
                          height: "100%",
                          objectFit: "contain",
                          display: "block",
                          clipPath: `inset(0 ${100 - sliderPos}% 0 0)`,
                          WebkitClipPath: `inset(0 ${100 - sliderPos}% 0 0)`,
                          pointerEvents: "none",
                        }}
                      />

                      {/* Divider line */}
                      <div
                        style={{
                          position: "absolute",
                          top: 0,
                          bottom: 0,
                          left: `${sliderPos}%`,
                          width: "2px",
                          background: S.cyan,
                          boxShadow: "0 0 10px rgba(6, 182, 212, 0.8)",
                          pointerEvents: "none",
                          transform: "translateX(-50%)",
                        }}
                      />
                    </>
                  )}
                </div>
              ) : (
                /* Unprocessed Source Preview */
                <div style={{ position: "relative", width: "100%", height: "100%" }}>
                  <img
                    src={sourceImage}
                    alt="Source"
                    onLoad={(e) => {
                      const img = e.currentTarget;
                      if (img.naturalWidth > 0 && img.naturalHeight > 0) {
                        const nextRatio = `${img.naturalWidth} / ${img.naturalHeight}`;
                        setTabAspectRatios((prev) =>
                          prev[activeTab] === nextRatio ? prev : { ...prev, [activeTab]: nextRatio }
                        );
                      }
                    }}
                    style={{ width: "100%", height: "100%", objectFit: "contain", display: "block" }}
                  />
                </div>
              )}

              {/* Compare divider line handles comparison without floating circle icon */}
            </>
          )}
        </div>


            {/* ── Product Pack 4-Format Listing Suite Display ── */}
            {productPackResult && activeTab === "product_detail" && (
              <div
                style={{
                  width: "100%",
                  marginTop: "16px",
                  background: S.surfaceLight,
                  border: "1px solid rgba(244, 114, 182, 0.3)",
                  borderRadius: "14px",
                  padding: "16px",
                  display: "flex",
                  flexDirection: "column",
                  gap: "12px",
                  boxSizing: "border-box",
                }}
              >
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "8px" }}>
                  <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                    <Box size={16} color="#f472b6" />
                    <span style={{ fontSize: "13.5px", fontWeight: 700, color: "#ffffff" }}>
                      E-Commerce 4-Pack Marketplace Suite
                    </span>
                    <span style={{ fontSize: "11px", color: S.textMuted }}>
                      ({productPackResult.product_name})
                    </span>
                  </div>
                  <span
                    style={{
                      fontSize: "10px",
                      fontWeight: 700,
                      color: "#f472b6",
                      background: "rgba(244, 114, 182, 0.15)",
                      padding: "2px 8px",
                      borderRadius: "10px",
                      border: "1px solid rgba(244, 114, 182, 0.3)",
                    }}
                  >
                    4 Formats Rendered
                  </span>
                </div>

                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(130px, 1fr))", gap: "10px" }}>
                  {[
                    { label: "Amazon White", ratio: "1:1", url: productPackResult.amazon_white_url, desc: "Catalog Standard" },
                    { label: "Studio Pedestal", ratio: "4:5", url: productPackResult.studio_pedestal_url, desc: "Luxury Stage" },
                    { label: "Lifestyle Table", ratio: "4:5", url: productPackResult.lifestyle_table_url, desc: "Warm Ambient" },
                    { label: "Story Flyer", ratio: "9:16", url: productPackResult.story_flyer_url, desc: "Social Media" },
                  ].map((item, idx) => (
                    <div
                      key={idx}
                      onClick={() => { setToolOutput(item.url); setViewMode("result"); }}
                      style={{
                        background: toolOutput === item.url ? "rgba(244, 114, 182, 0.15)" : S.surfaceLight,
                        border: toolOutput === item.url ? "2px solid #f472b6" : `1px solid ${S.borderLight}`,
                        borderRadius: "10px",
                        padding: "8px",
                        cursor: "pointer",
                        display: "flex",
                        flexDirection: "column",
                        gap: "6px",
                        transition: "all 0.15s ease",
                      }}
                      title="Click to view in high-res on main stage"
                    >
                      <div style={{ width: "100%", aspectRatio: "1/1", borderRadius: "6px", overflow: "hidden", background: S.isDark ? "#000" : S.surface }}>
                        <img src={item.url} alt={item.label} style={{ width: "100%", height: "100%", objectFit: "contain" }} />
                      </div>
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                        <span style={{ fontSize: "11px", fontWeight: 700, color: S.textPrimary }}>{item.label}</span>
                        <span style={{ fontSize: "9px", color: S.textMuted }}>{item.ratio}</span>
                      </div>
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: "2px" }}>
                        <span style={{ fontSize: "9.5px", color: S.textSecondary }}>{item.desc}</span>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            triggerDownload(item.url);
                          }}
                          style={{
                            background: "transparent",
                            border: "none",
                            color: "#f472b6",
                            cursor: "pointer",
                            padding: "2px",
                          }}
                          title="Download format"
                        >
                          <Download size={13} />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Bottom Actions: ⚡ Remix in Lab, Download, Replace & Remove */}
            <div style={{ display: "flex", gap: "10px", width: "100%", marginTop: "16px", flexWrap: "wrap" }}>
              {sourceImage && (
                <Link
                  href={`/remix?anchorImageUrl=${encodeURIComponent(currentOutput || sourceImage)}&initialPrompt=${encodeURIComponent(remixPromptTitle)}`}
                  style={{
                    flex: 1,
                    minWidth: "170px",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    gap: "8px",
                    padding: "10px 16px",
                    borderRadius: "10px",
                    background: "linear-gradient(135deg, rgba(148, 109, 240, 0.25) 0%, rgba(168, 85, 247, 0.25) 100%)",
                    border: "1px solid rgba(148, 109, 240, 0.5)",
                    color: "#ffffff",
                    fontSize: "13px",
                    fontWeight: 700,
                    textDecoration: "none",
                    boxShadow: "0 0 16px rgba(148, 109, 240, 0.25)",
                  }}
                >
                  <Zap size={14} style={{ color: "#F3B178" }} />
                  <span>⚡ Remix in Lab (Chat)</span>
                </Link>
              )}

              {sourceImage && (
                <button
                  type="button"
                  disabled={isProcessing || isGeneratingPack}
                  onClick={() => triggerDownload(currentOutput || sourceImage)}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    gap: "6px",
                    padding: "10px 16px",
                    borderRadius: "10px",
                    background: "rgba(255, 255, 255, 0.06)",
                    border: `1px solid ${S.borderLight}`,
                    color: S.textPrimary,
                    fontSize: "13px",
                    fontWeight: 600,
                    cursor: isProcessing || isGeneratingPack ? "not-allowed" : "pointer",
                    opacity: isProcessing || isGeneratingPack ? 0.45 : 1,
                  }}
                >
                  <Download size={14} />
                  <span>Download</span>
                </button>
              )}

              <button
                type="button"
                disabled={isProcessing || isGeneratingPack}
                onClick={() => fileInputRef.current?.click()}
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: "6px",
                  padding: "10px 14px",
                  borderRadius: "10px",
                  background: !sourceImage ? S.primary : "rgba(255, 255, 255, 0.06)",
                  border: !sourceImage ? "none" : `1px solid ${S.borderLight}`,
                  color: !sourceImage ? "#ffffff" : S.textPrimary,
                  fontSize: "13px",
                  fontWeight: 600,
                  cursor: isProcessing || isGeneratingPack ? "not-allowed" : "pointer",
                  opacity: isProcessing || isGeneratingPack ? 0.45 : 1,
                  boxShadow: !sourceImage ? `0 0 14px ${S.primaryGlow}` : "none",
                }}
              >
                <Upload size={14} style={{ color: !sourceImage ? "#ffffff" : S.primary }} />
                <span>{sourceImage ? "Replace Image" : "Upload Image"}</span>
              </button>

              {sourceImage && (
                <button
                  type="button"
                  disabled={isProcessing || isGeneratingPack}
                  onClick={handleRemoveImage}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    gap: "6px",
                    padding: "10px 14px",
                    borderRadius: "10px",
                    cursor: isProcessing || isGeneratingPack ? "not-allowed" : "pointer",
                    opacity: isProcessing || isGeneratingPack ? 0.45 : 1,
                    background: "rgba(239, 68, 68, 0.08)",
                    border: "1px solid rgba(239, 68, 68, 0.25)",
                    color: "#f87171",
                    fontSize: "13px",
                    fontWeight: 600,
                  }}
                  title="Remove image from this tool"
                >
                  <Trash2 size={14} />
                  <span>Remove</span>
                </button>
              )}

              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                style={{ display: "none" }}
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  e.target.value = "";
                  if (file) handleFileUpload(file);
                }}
              />
            </div>
          </div>

          {/* Right Panel: Tool Parameters & Execution Controls */}
          <div
            style={{
              background: S.card,
              border: `1px solid ${S.borderLight}`,
              borderRadius: "18px",
              padding: "24px",
              display: "flex",
              flexDirection: "column",
              gap: "20px",
            }}
          >
            {/* ── 1. REMOVE BACKGROUND CONTROLS ──────────────── */}
            {/* ── 0. EDIT IMAGE CONTROLS (Mobile ToolScreen.edit parity) ── */}
            {activeTab === "edit_image" && (
              <>
                <div>
                  <div style={{ display: "flex", alignItems: "center", gap: "8px", color: S.cyan, fontSize: "14px", fontWeight: 700 }}>
                    <ImageIcon size={18} />
                    <span>Edit Image</span>
                  </div>
                  <p style={{ margin: "6px 0 0", fontSize: "12px", color: S.textSecondary, lineHeight: 1.5 }}>
                    Change anything in your photo by describing it while preserving subject identity.
                  </p>
                </div>

                <div>
                  <span style={{ fontSize: "11px", fontWeight: 700, color: S.textSecondary, textTransform: "uppercase" }}>
                    Describe Your Edit
                  </span>
                  <textarea
                    value={editPrompt}
                    onChange={(e) => setEditPrompt(e.target.value)}
                    rows={3}
                    placeholder="e.g. Change jacket to navy blue, add warm golden hour rim lighting"
                    style={{
                      width: "100%",
                      background: S.surfaceLight,
                      border: `1px solid ${S.borderLight}`,
                      borderRadius: "8px",
                      padding: "10px 12px",
                      color: S.textPrimary,
                      fontSize: "12.5px",
                      marginTop: "6px",
                      resize: "none",
                      outline: "none",
                      boxSizing: "border-box",
                    }}
                  />
                </div>

                <div>
                  <span style={{ fontSize: "11px", fontWeight: 700, color: S.textSecondary, textTransform: "uppercase" }}>
                    Edit Strength
                  </span>
                  <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(90px, 100%), 1fr))", gap: "8px", marginTop: "8px" }}>
                    {(["subtle", "balanced", "creative"] as const).map((s) => (
                      <button
                        key={s}
                        type="button"
                        onClick={() => setEditStrength(s)}
                        style={{
                          padding: "8px",
                          borderRadius: "8px",
                          background: editStrength === s ? "rgba(6, 182, 212, 0.14)" : S.surfaceLight,
                          border: editStrength === s ? `1px solid ${S.cyan}` : `1px solid ${S.borderLight}`,
                          color: editStrength === s ? "#ffffff" : S.textSecondary,
                          fontSize: "12px",
                          fontWeight: 700,
                          cursor: "pointer",
                          textTransform: "capitalize",
                        }}
                      >
                        {s}
                      </button>
                    ))}
                  </div>
                </div>

                <button
                  onClick={() => (!sourceImage ? fileInputRef.current?.click() : handleExecuteActiveTool())}
                  disabled={isProcessing || (Boolean(sourceImage) && !editPrompt.trim())}
                  style={{
                    width: "100%",
                    padding: "13px 20px",
                    borderRadius: "9999px",
                    background: isProcessing ? "#1C1C1C" : "var(--grad-ai-cosmic, linear-gradient(90deg, #946DF0 0%, #E87DB3 53.6%, #F3B178 100%))",
                    border: "none",
                    color: isProcessing ? "#ffffff" : "#000000",
                    fontSize: "13px",
                    fontWeight: 700,
                    cursor: isProcessing || (Boolean(sourceImage) && !editPrompt.trim()) ? "not-allowed" : "pointer",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    gap: "8px",
                    opacity: Boolean(sourceImage) && !editPrompt.trim() ? 0.6 : 1,
                  }}
                >
                  {!sourceImage ? <Upload size={16} /> : <Sparkles size={16} />}
                  <span>
                    {isProcessing
                      ? "Applying Image Edit..."
                      : !sourceImage
                      ? "Upload Photo to Edit"
                      : "Apply Edit"}
                  </span>
                </button>
              </>
            )}

            {/* ── 1. REMOVE BACKGROUND CONTROLS ──────────────── */}
            {activeTab === "cutout" && (
              <>
                <div>
                  <div style={{ display: "flex", alignItems: "center", gap: "8px", color: S.purple, fontSize: "14px", fontWeight: 700 }}>
                    <Scissors size={18} />
                    <span>Instant Transparent PNG Cutout</span>
                  </div>
                  <p style={{ margin: "6px 0 0", fontSize: "12px", color: S.textSecondary, lineHeight: 1.5 }}>
                    1-tap CPU background removal using U2-Net ONNX. 100% free with zero GPU token consumption.
                  </p>
                </div>

                <div
                  style={{
                    background: "rgba(168, 85, 247, 0.08)",
                    border: "1px solid rgba(168, 85, 247, 0.25)",
                    borderRadius: "12px",
                    padding: "14px",
                    fontSize: "12px",
                    color: "#d8b4fe",
                  }}
                >
                  <p style={{ margin: "0 0 4px", fontWeight: 700 }}>
                    🔒 Zero Object Hallucination Guarantee
                  </p>
                  Foreground subject pixels remain untouched. Alpha mask is extracted cleanly with anti-aliased edge feathering.
                </div>

                <button
                  onClick={!sourceImage ? () => fileInputRef.current?.click() : handleExecuteActiveTool}
                  disabled={isProcessing}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    gap: "8px",
                    padding: "14px 20px",
                    borderRadius: "9999px",
                    background: isProcessing ? "#1C1C1C" : "var(--grad-ai-cosmic, linear-gradient(90deg, #946DF0 0%, #E87DB3 53.6%, #F3B178 100%))",
                    border: "none",
                    color: isProcessing ? "#ffffff" : "#000000",
                    fontWeight: 700,
                    cursor: isProcessing ? "not-allowed" : "pointer",
                  }}
                >
                  {!sourceImage ? <Upload size={16} /> : <Scissors size={16} />}
                  <span>
                    {isProcessing
                      ? "Extracting Foreground Cutout..."
                      : !sourceImage
                      ? "Upload Image to Remove Background"
                      : "Remove Background (Free / 0 Cr)"}
                  </span>
                </button>
              </>
            )}

            {/* ── 2. AI BACKGROUNDS CONTROLS ─────────────────── */}
            {activeTab === "ai_background" && (
              <>
                <div>
                  <div style={{ display: "flex", alignItems: "center", gap: "8px", color: S.cyan, fontSize: "14px", fontWeight: 700 }}>
                    <Sparkles size={18} />
                    <span>AI Studio &amp; Contextual Backdrops</span>
                  </div>
                  <p style={{ margin: "6px 0 0", fontSize: "12px", color: S.textSecondary, lineHeight: 1.5 }}>
                    100% subject preservation: Foreground is isolated and composited onto a freshly synthesized backdrop with directional contact shadow.
                  </p>
                </div>

                {/* Mode Selector */}
                <div>
                  <span style={{ fontSize: "11px", fontWeight: 700, color: S.textSecondary, textTransform: "uppercase" }}>
                    Backdrop Mode
                  </span>
                  <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(96px, 100%), 1fr))", gap: "8px", marginTop: "8px" }}>
                    {[
                      { id: "pure_white", label: "Studio White", price: "0 Cr (Free)" },
                      { id: "smart", label: "Smart Studio", price: "10 Cr" },
                      { id: "custom", label: "Custom Scene", price: "10 Cr" },
                    ].map((m) => (
                      <button
                        key={m.id}
                        onClick={() => setBgMode(m.id as any)}
                        style={{
                          padding: "10px 8px",
                          borderRadius: "8px",
                          background: bgMode === m.id ? "rgba(232, 125, 179, 0.15)" : S.card,
                          border: bgMode === m.id ? `1px solid ${S.cyan}` : `1px solid ${S.borderLight}`,
                          color: bgMode === m.id ? "#ffffff" : S.textSecondary,
                          cursor: "pointer",
                          textAlign: "center",
                        }}
                      >
                        <div style={{ fontSize: "12px", fontWeight: 700 }}>{m.label}</div>
                        <div style={{ fontSize: "10px", color: S.cyan, marginTop: "2px" }}>{m.price}</div>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Dynamic Studio Templates Discovery (§2.14) */}
                {bgTemplates.length > 0 && (
                  <div>
                    <span style={{ fontSize: "11px", fontWeight: 700, color: S.textSecondary, textTransform: "uppercase" }}>
                      Featured Studio Backdrops
                    </span>
                    <div style={{ display: "flex", gap: "6px", flexWrap: "wrap", marginTop: "6px" }}>
                      {bgTemplates.map((tpl) => (
                        <button
                          key={tpl.id}
                          type="button"
                          onClick={() => {
                            if (tpl.id === "pure_white" || tpl.id === "smart") {
                              setBgMode(tpl.id as any);
                            } else {
                              setBgMode("custom");
                              if (tpl.prompt_suffix) setCustomBackdrop(tpl.prompt_suffix);
                            }
                          }}
                          style={{
                            padding: "5px 10px",
                            borderRadius: "6px",
                            background: "rgba(255, 255, 255, 0.04)",
                            border: `1px solid ${S.borderLight}`,
                            color: S.textSecondary,
                            fontSize: "11px",
                            fontWeight: 600,
                            cursor: "pointer",
                          }}
                        >
                          {tpl.name} ({tpl.credit_cost} Cr)
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {/* Custom Backdrop Textarea */}
                {bgMode === "custom" && (
                  <div>
                    <span style={{ fontSize: "11px", fontWeight: 700, color: S.textSecondary, textTransform: "uppercase" }}>
                      Custom Scene Description
                    </span>
                    <textarea
                      value={customBackdrop}
                      onChange={(e) => setCustomBackdrop(e.target.value)}
                      rows={2}
                      placeholder="e.g. Modern concrete podium with soft morning sunlight and monstera leaves"
                      style={{
                        width: "100%",
                        background: S.surfaceLight,
                        border: `1px solid ${S.borderLight}`,
                        borderRadius: "8px",
                        padding: "8px 10px",
                        color: S.textPrimary,
                        fontSize: "12px",
                        marginTop: "6px",
                        resize: "none",
                        outline: "none",
                        boxSizing: "border-box",
                      }}
                    />
                  </div>
                )}

                {/* Aspect Ratio & Quality */}
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px" }}>
                  <div>
                    <span style={{ fontSize: "11px", fontWeight: 700, color: S.textSecondary, textTransform: "uppercase" }}>
                      Aspect Ratio
                    </span>
                    <select
                      value={bgRatio}
                      onChange={(e) => setBgRatio(e.target.value)}
                      style={{
                        width: "100%",
                        background: S.surfaceLight,
                        border: `1px solid ${S.borderLight}`,
                        borderRadius: "8px",
                        padding: "8px 10px",
                        color: S.textPrimary,
                        fontSize: "12px",
                        marginTop: "6px",
                      }}
                    >
                      <option value="Auto">Auto (Original)</option>
                      <option value="1:1">1:1 Square</option>
                      <option value="4:5">4:5 Portrait</option>
                      <option value="9:16">9:16 Story</option>
                      <option value="16:9">16:9 Widescreen</option>
                    </select>
                  </div>

                  <div>
                    <span style={{ fontSize: "11px", fontWeight: 700, color: S.textSecondary, textTransform: "uppercase" }}>
                      Quality Tier
                    </span>
                    <div style={{ display: "flex", gap: "6px", marginTop: "6px" }}>
                      {["1k", "2k"].map((q) => (
                        <button
                          key={q}
                          onClick={() => setBgQuality(q as any)}
                          style={{
                            flex: 1,
                            padding: "8px 0",
                            borderRadius: "8px",
                            background: bgQuality === q ? "rgba(232, 125, 179, 0.15)" : S.card,
                            border: bgQuality === q ? `1px solid ${S.cyan}` : `1px solid ${S.borderLight}`,
                            color: bgQuality === q ? "#ffffff" : S.textSecondary,
                            fontSize: "12px",
                            fontWeight: 600,
                            cursor: "pointer",
                          }}
                        >
                          {q.toUpperCase()}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Lighting & Shadow Harmonization Toggle */}
                <div
                  onClick={() => setHarmonizeLighting(!harmonizeLighting)}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    padding: "10px 12px",
                    borderRadius: "10px",
                    background: harmonizeLighting ? "rgba(232, 125, 179, 0.08)" : S.card,
                    border: harmonizeLighting ? `1px solid ${S.cyan}` : `1px solid ${S.borderLight}`,
                    cursor: "pointer",
                    transition: "all 0.15s ease",
                  }}
                >
                  <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                    <Sun size={15} style={{ color: harmonizeLighting ? S.cyan : S.textSecondary }} />
                    <div>
                      <div style={{ fontSize: "12px", fontWeight: 700, color: harmonizeLighting ? "#ffffff" : S.textSecondary }}>
                        Lighting &amp; Shadow Harmonization
                      </div>
                      <div style={{ fontSize: "10.5px", color: S.textMuted, marginTop: "1px" }}>
                        Transfers ambient lighting, color bounce &amp; contact shadows
                      </div>
                    </div>
                  </div>
                  <div
                    style={{
                      width: "36px",
                      height: "20px",
                      borderRadius: "12px",
                      background: harmonizeLighting ? S.cyan : "#2a2e3d",
                      position: "relative",
                      transition: "all 0.2s ease",
                    }}
                  >
                    <div
                      style={{
                        width: "16px",
                        height: "16px",
                        borderRadius: "50%",
                        background: "#ffffff",
                        position: "absolute",
                        top: "2px",
                        left: harmonizeLighting ? "18px" : "2px",
                        transition: "all 0.2s ease",
                      }}
                    />
                  </div>
                </div>

                <button
                  onClick={!sourceImage ? () => fileInputRef.current?.click() : handleExecuteActiveTool}
                  disabled={isProcessing}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    gap: "8px",
                    padding: "14px 20px",
                    borderRadius: "9999px",
                    background: isProcessing ? "#1C1C1C" : "var(--grad-ai-cosmic, linear-gradient(90deg, #946DF0 0%, #E87DB3 53.6%, #F3B178 100%))",
                    border: "none",
                    color: isProcessing ? "#ffffff" : "#000000",
                    fontWeight: 700,
                    cursor: isProcessing ? "not-allowed" : "pointer",
                  }}
                >
                  {!sourceImage ? <Upload size={16} /> : <Sparkles size={16} />}
                  <span>
                    {isProcessing
                      ? "Synthesizing Studio Backdrop..."
                      : !sourceImage
                      ? "Upload Image to Generate Backdrop"
                      : bgMode === "pure_white"
                      ? "Generate Backdrop (Free / 0 Cr)"
                      : "Generate Backdrop (10 Credits)"}
                  </span>
                </button>
              </>
            )}

            {/* ── 3. AI EXPAND CONTROLS ──────────────────────── */}
            {activeTab === "ai_expand" && (
              <>
                <div>
                  <div style={{ display: "flex", alignItems: "center", gap: "8px", color: "#946DF0", fontSize: "14px", fontWeight: 700 }}>
                    <Layers size={18} />
                    <span>Generative Canvas Outpainting</span>
                  </div>
                  <p style={{ margin: "6px 0 0", fontSize: "12px", color: S.textSecondary, lineHeight: 1.5 }}>
                    Extends canvas boundaries to any ratio while locking the original center content 100% untouched.
                  </p>
                </div>

                {/* Target Ratio Grid */}
                <div>
                  <span style={{ fontSize: "11px", fontWeight: 700, color: S.textSecondary, textTransform: "uppercase" }}>
                    Target Outpaint Ratio
                  </span>
                  <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(62px, 100%), 1fr))", gap: "6px", marginTop: "8px" }}>
                    {["16:9", "9:16", "1:1", "4:5", "3:4", "4:3", "2:3", "3:2"].map((r) => (
                      <button
                        key={r}
                        onClick={() => setExpandRatio(r)}
                        style={{
                          padding: "8px 0",
                          borderRadius: "8px",
                          background: expandRatio === r ? "rgba(148, 109, 240, 0.2)" : S.card,
                          border: expandRatio === r ? `1px solid ${S.primary}` : `1px solid ${S.borderLight}`,
                          color: expandRatio === r ? "#ffffff" : S.textSecondary,
                          fontSize: "11.5px",
                          fontWeight: 600,
                          cursor: "pointer",
                          textAlign: "center",
                        }}
                      >
                        {r}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Canvas Anchor Alignment */}
                <div>
                  <span style={{ fontSize: "11px", fontWeight: 700, color: S.textSecondary, textTransform: "uppercase" }}>
                    Canvas Anchor Alignment
                  </span>
                  <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(70px, 100%), 1fr))", gap: "6px", marginTop: "8px" }}>
                    {[
                      { id: "auto", label: "Auto" },
                      { id: "center", label: "Center" },
                      { id: "left", label: "Left" },
                      { id: "right", label: "Right" },
                    ].map((a) => (
                      <button
                        key={a.id}
                        type="button"
                        onClick={() => setExpandAlignment(a.id as any)}
                        style={{
                          padding: "8px 0",
                          borderRadius: "8px",
                          background: expandAlignment === a.id ? "rgba(148, 109, 240, 0.2)" : S.card,
                          border: expandAlignment === a.id ? `1px solid ${S.primary}` : `1px solid ${S.borderLight}`,
                          color: expandAlignment === a.id ? "#ffffff" : S.textSecondary,
                          fontSize: "12px",
                          fontWeight: 600,
                          cursor: "pointer",
                          textAlign: "center",
                        }}
                      >
                        {a.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Optional Scene Guidance / Outpaint Prompt */}
                <div>
                  <span style={{ fontSize: "11px", fontWeight: 700, color: S.textSecondary, textTransform: "uppercase" }}>
                    Expansion Scene Guidance (Optional)
                  </span>
                  <input
                    type="text"
                    value={expandPrompt}
                    onChange={(e) => setExpandPrompt(e.target.value)}
                    placeholder="e.g. misty pine forest background, cinematic golden hour horizon"
                    style={{
                      width: "100%",
                      background: S.surfaceLight,
                      border: `1px solid ${S.borderLight}`,
                      borderRadius: "8px",
                      padding: "10px",
                      color: S.textPrimary,
                      fontSize: "12.5px",
                      marginTop: "6px",
                      outline: "none",
                      boxSizing: "border-box",
                    }}
                  />
                </div>

                <div
                  style={{
                    background: "rgba(148, 109, 240, 0.08)",
                    border: "1px solid rgba(148, 109, 240, 0.25)",
                    borderRadius: "12px",
                    padding: "14px",
                    fontSize: "12px",
                    color: "#c7d2fe",
                  }}
                >
                  <p style={{ margin: "0 0 4px", fontWeight: 700 }}>
                    ✨ Seamless Edge Feathering
                  </p>
                  Atmospheric ambient canvas expansion with content-aware texture synthesis and soft edge blending.
                </div>

                <button
                  onClick={!sourceImage ? () => fileInputRef.current?.click() : handleExecuteActiveTool}
                  disabled={isProcessing}
                  style={{
                    padding: "14px 20px",
                    borderRadius: "9999px",
                    background: isProcessing ? "#1C1C1C" : "var(--grad-ai-cosmic, linear-gradient(90deg, #946DF0 0%, #E87DB3 53.6%, #F3B178 100%))",
                    border: "none",
                    color: isProcessing ? "#ffffff" : "#000000",
                    fontSize: "13px",
                    fontWeight: 700,
                    cursor: isProcessing ? "not-allowed" : "pointer",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    gap: "8px",
                    boxShadow: "0 0 20px rgba(148, 109, 240, 0.35)",
                  }}
                >
                  {!sourceImage ? <Upload size={16} /> : <Layers size={16} />}
                  <span>
                    {isProcessing
                      ? "Expanding Canvas Boundary..."
                      : !sourceImage
                      ? "Upload Image to Expand Canvas"
                      : `Expand Canvas (${expandQuality === "2k" ? "14 Credits" : "10 Credits"})`}
                  </span>
                </button>
              </>
            )}

            {/* ── 4. UPSCALE 4K CONTROLS ─────────────────────── */}
            {activeTab === "upscale" && (
              <>
                <div>
                  <div style={{ display: "flex", alignItems: "center", gap: "8px", color: S.success, fontSize: "14px", fontWeight: 700 }}>
                    <Maximize2 size={18} />
                    <span>4K Super-Resolution Detail Upscaler</span>
                  </div>
                  <p style={{ margin: "6px 0 0", fontSize: "12px", color: S.textSecondary, lineHeight: 1.5 }}>
                    Zero-token optical super-resolution with Lanczos multi-frequency unsharp masking restoring ultra-clear lines up to 4096px.
                  </p>
                </div>

                {/* Scale Factor Selection */}
                <div>
                  <span style={{ fontSize: "11px", fontWeight: 700, color: S.textSecondary, textTransform: "uppercase" }}>
                    Scale Factor Multiplier
                  </span>
                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px", marginTop: "8px" }}>
                    {[
                      { factor: 2, label: "2X Super HD", detail: "2048 × 2048 px" },
                      { factor: 4, label: "4X Ultra 4K", detail: "4096 × 4096 px" },
                    ].map((s) => (
                      <button
                        key={s.factor}
                        onClick={() => setUpscaleScale(s.factor as any)}
                        style={{
                          padding: "12px",
                          borderRadius: "10px",
                          background: upscaleScale === s.factor ? "rgba(16, 185, 129, 0.15)" : S.card,
                          border: upscaleScale === s.factor ? `1px solid ${S.success}` : `1px solid ${S.borderLight}`,
                          color: upscaleScale === s.factor ? "#ffffff" : S.textSecondary,
                          cursor: "pointer",
                          textAlign: "center",
                          transition: "all 0.15s ease",
                        }}
                      >
                        <div style={{ fontSize: "13px", fontWeight: 700 }}>{s.label}</div>
                        <div style={{ fontSize: "11px", color: S.success, marginTop: "2px" }}>{s.detail}</div>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Enhancement Mode Selection */}
                <div>
                  <span style={{ fontSize: "11px", fontWeight: 700, color: S.textSecondary, textTransform: "uppercase" }}>
                    Enhancement Mode
                  </span>
                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "8px", marginTop: "8px" }}>
                    {[
                      { mode: "photo", label: "Photo", desc: "Fine micro-textures & edges" },
                      { mode: "portrait", label: "Portrait", desc: "Face feature clarity & contouring" },
                      { mode: "anime", label: "Anime / Art", desc: "Clean lines & crisp colors" },
                      { mode: "fast", label: "Fast (<50ms)", desc: "Sub-second instant Lanczos" },
                    ].map((m) => (
                      <button
                        key={m.mode}
                        onClick={() => setUpscaleMode(m.mode as any)}
                        style={{
                          padding: "10px",
                          borderRadius: "10px",
                          background: upscaleMode === m.mode ? "rgba(16, 185, 129, 0.15)" : S.card,
                          border: upscaleMode === m.mode ? `1px solid ${S.success}` : `1px solid ${S.borderLight}`,
                          color: upscaleMode === m.mode ? "#ffffff" : S.textSecondary,
                          cursor: "pointer",
                          textAlign: "left",
                          transition: "all 0.15s ease",
                        }}
                      >
                        <div style={{ fontSize: "12px", fontWeight: 700, color: upscaleMode === m.mode ? S.success : "#ffffff" }}>
                          {m.label}
                        </div>
                        <div style={{ fontSize: "10.5px", color: S.textMuted, marginTop: "2px", lineHeight: 1.3 }}>
                          {m.desc}
                        </div>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Upscale Meta Output Pill */}
                {upscaleMeta && (
                  <div
                    style={{
                      padding: "10px 12px",
                      borderRadius: "10px",
                      background: "rgba(16, 185, 129, 0.08)",
                      border: "1px solid rgba(16, 185, 129, 0.25)",
                      display: "flex",
                      flexDirection: "column",
                      gap: "4px",
                    }}
                  >
                    <div style={{ fontSize: "11px", color: S.success, fontWeight: 700, display: "flex", justifyContent: "space-between" }}>
                      <span>Resolution Enhancement</span>
                      <span>{upscaleMeta.originalRes} → {upscaleMeta.upscaledRes}</span>
                    </div>
                    {upscaleMeta.engine && (
                      <div style={{ fontSize: "10px", color: S.textSecondary }}>
                        Engine: {upscaleMeta.engine} • Zero Tokens
                      </div>
                    )}
                  </div>
                )}

                <button
                  onClick={!sourceImage ? () => fileInputRef.current?.click() : handleExecuteActiveTool}
                  disabled={isProcessing}
                  style={{
                    padding: "14px 20px",
                    borderRadius: "9999px",
                    background: isProcessing ? "#1C1C1C" : "var(--grad-ai-cosmic, linear-gradient(90deg, #946DF0 0%, #E87DB3 53.6%, #F3B178 100%))",
                    border: "none",
                    color: isProcessing ? "#ffffff" : "#000000",
                    fontSize: "13px",
                    fontWeight: 700,
                    cursor: isProcessing ? "not-allowed" : "pointer",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    gap: "8px",
                    boxShadow: !sourceImage ? `0 0 20px ${S.primaryGlow}` : "0 0 20px rgba(16, 185, 129, 0.25)",
                  }}
                >
                  {!sourceImage ? <Upload size={16} /> : <Maximize2 size={16} />}
                  <span>
                    {isProcessing
                      ? "Synthesizing Super-Resolution..."
                      : !sourceImage
                      ? "Upload Image to Upscale"
                      : "Upscale Image (2 Credits)"}
                  </span>
                </button>
              </>
            )}

            {/* ── 5. PRODUCT DETAIL CONTROLS ─────────────────── */}
            {activeTab === "product_detail" && (
              <>
                <div>
                  <div style={{ display: "flex", alignItems: "center", gap: "8px", color: "#f472b6", fontSize: "14px", fontWeight: 700 }}>
                    <Box size={18} />
                    <span>Product Detail E-Commerce Hero</span>
                  </div>
                  <p style={{ margin: "6px 0 0", fontSize: "12px", color: S.textSecondary, lineHeight: 1.5 }}>
                    Isolates merchandise photo and mounts onto luxury commercial showroom stage with directional lighting.
                  </p>
                </div>

                <div>
                  <span style={{ fontSize: "11px", fontWeight: 700, color: S.textSecondary, textTransform: "uppercase" }}>
                    Product Title / Name
                  </span>
                  <input
                    type="text"
                    value={productName}
                    onChange={(e) => setProductName(e.target.value)}
                    placeholder="e.g. Obsidian Matte Minimalist Chrono Watch"
                    style={{
                      width: "100%",
                      background: S.surfaceLight,
                      border: `1px solid ${S.borderLight}`,
                      borderRadius: "8px",
                      padding: "10px",
                      color: S.textPrimary,
                      fontSize: "12.5px",
                      marginTop: "6px",
                      outline: "none",
                      boxSizing: "border-box",
                    }}
                  />
                </div>

                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px" }}>
                  <div>
                    <span style={{ fontSize: "11px", fontWeight: 700, color: S.textSecondary, textTransform: "uppercase" }}>
                      Aspect Ratio
                    </span>
                    <select
                      value={prodRatio}
                      onChange={(e) => setProdRatio(e.target.value)}
                      style={{
                        width: "100%",
                        background: S.surfaceLight,
                        border: `1px solid ${S.borderLight}`,
                        borderRadius: "8px",
                        padding: "8px 10px",
                        color: S.textPrimary,
                        fontSize: "12px",
                        marginTop: "6px",
                      }}
                    >
                      <option value="4:5">4:5 Amazon / Shopify</option>
                      <option value="1:1">1:1 Square</option>
                      <option value="9:16">9:16 Story / Reel</option>
                      <option value="16:9">16:9 Banner</option>
                    </select>
                  </div>

                  <div>
                    <span style={{ fontSize: "11px", fontWeight: 700, color: S.textSecondary, textTransform: "uppercase" }}>
                      Language
                    </span>
                    <select
                      value={prodLang}
                      onChange={(e) => setProdLang(e.target.value)}
                      style={{
                        width: "100%",
                        background: S.surfaceLight,
                        border: `1px solid ${S.borderLight}`,
                        borderRadius: "8px",
                        padding: "8px 10px",
                        color: S.textPrimary,
                        fontSize: "12px",
                        marginTop: "6px",
                      }}
                    >
                      <option value="English">English</option>
                      <option value="Spanish">Spanish</option>
                      <option value="French">French</option>
                      <option value="German">German</option>
                      <option value="Japanese">Japanese</option>
                    </select>
                  </div>
                </div>

                {/* Lighting Harmonization Toggle */}
                <div
                  onClick={() => setHarmonizeLighting(!harmonizeLighting)}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    padding: "10px 12px",
                    borderRadius: "10px",
                    background: harmonizeLighting ? "rgba(244, 114, 182, 0.08)" : S.card,
                    border: harmonizeLighting ? "1px solid #f472b6" : `1px solid ${S.borderLight}`,
                    cursor: "pointer",
                    transition: "all 0.15s ease",
                  }}
                >
                  <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                    <Sun size={15} style={{ color: harmonizeLighting ? "#f472b6" : S.textSecondary }} />
                    <div>
                      <div style={{ fontSize: "12px", fontWeight: 700, color: harmonizeLighting ? "#ffffff" : S.textSecondary }}>
                        Studio Light &amp; Shadow Harmonization
                      </div>
                      <div style={{ fontSize: "10.5px", color: S.textMuted, marginTop: "1px" }}>
                        Preserves product details &amp; blends realistic drop shadows
                      </div>
                    </div>
                  </div>
                  <div
                    style={{
                      width: "36px",
                      height: "20px",
                      borderRadius: "12px",
                      background: harmonizeLighting ? "#f472b6" : "#2a2e3d",
                      position: "relative",
                      transition: "all 0.2s ease",
                    }}
                  >
                    <div
                      style={{
                        width: "16px",
                        height: "16px",
                        borderRadius: "50%",
                        background: "#ffffff",
                        position: "absolute",
                        top: "2px",
                        left: harmonizeLighting ? "18px" : "2px",
                        transition: "all 0.2s ease",
                      }}
                    />
                  </div>
                </div>

                {/* E-Commerce 4-Pack Suite Featured CTA */}
                <button
                  type="button"
                  onClick={!sourceImage ? () => fileInputRef.current?.click() : handleGenerateProductPack}
                  disabled={isProcessing || isGeneratingPack}
                  style={{
                    padding: "13px",
                    borderRadius: "10px",
                    background: isGeneratingPack ? "#1C1C1C" : "linear-gradient(135deg, rgba(244, 114, 182, 0.2) 0%, rgba(148, 109, 240, 0.2) 100%)",
                    border: "1.5px solid #f472b6",
                    color: "#ffffff",
                    fontSize: "12.5px",
                    fontWeight: 700,
                    cursor: isProcessing || isGeneratingPack ? "not-allowed" : "pointer",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    gap: "8px",
                    boxShadow: "0 0 16px rgba(244, 114, 182, 0.25)",
                    transition: "all 0.15s ease",
                  }}
                >
                  <Sparkles size={16} color="#f472b6" />
                  <span>
                    {isGeneratingPack
                      ? "Rendering 4 Marketplace Formats..."
                      : "⚡ Generate 4-Pack Listing (Amazon, Pedestal, Table, Story)"}
                  </span>
                </button>
                <button
                  onClick={!sourceImage ? () => fileInputRef.current?.click() : handleExecuteActiveTool}
                  disabled={isProcessing}
                  style={{
                    padding: "14px 20px",
                    borderRadius: "9999px",
                    background: isProcessing ? "#1C1C1C" : "var(--grad-ai-cosmic, linear-gradient(90deg, #946DF0 0%, #E87DB3 53.6%, #F3B178 100%))",
                    border: "none",
                    color: isProcessing ? "#ffffff" : "#000000",
                    fontSize: "13px",
                    fontWeight: 700,
                    cursor: isProcessing ? "not-allowed" : "pointer",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    gap: "8px",
                    boxShadow: !sourceImage ? `0 0 20px ${S.primaryGlow}` : "0 0 20px rgba(244, 114, 182, 0.3)",
                  }}
                >
                  {!sourceImage ? <Upload size={16} /> : <Box size={16} />}
                  <span>
                    {isProcessing
                      ? "Rendering Commercial Showcase..."
                      : !sourceImage
                      ? "Upload Image to Create Showcase"
                      : "Generate Product Detail (10 Credits)"}
                  </span>
                </button>
              </>
            )}

            {/* ── 6. MARKETING POSTER CONTROLS ───────────────── */}
            {activeTab === "marketing_poster" && (
              <>
                <div>
                  <div style={{ display: "flex", alignItems: "center", gap: "8px", color: "#fb923c", fontSize: "14px", fontWeight: 700 }}>
                    <FileText size={18} />
                    <span>Marketing Poster &amp; Commercial Promos</span>
                  </div>
                  <p style={{ margin: "6px 0 0", fontSize: "12px", color: S.textSecondary, lineHeight: 1.5 }}>
                    Generates promotional advertising graphics with typography layouts from a single topic line.
                  </p>
                </div>

                <div>
                  <span style={{ fontSize: "11px", fontWeight: 700, color: S.textSecondary, textTransform: "uppercase" }}>
                    Campaign Topic
                  </span>
                  <input
                    type="text"
                    value={posterTopic}
                    onChange={(e) => setPosterTopic(e.target.value)}
                    placeholder="e.g. Summer Cold Brew Iced Coffee Launch"
                    style={{
                      width: "100%",
                      background: S.surfaceLight,
                      border: `1px solid ${S.borderLight}`,
                      borderRadius: "8px",
                      padding: "10px",
                      color: S.textPrimary,
                      fontSize: "12.5px",
                      marginTop: "6px",
                      outline: "none",
                      boxSizing: "border-box",
                    }}
                  />
                </div>

                <div>
                  <span style={{ fontSize: "11px", fontWeight: 700, color: S.textSecondary, textTransform: "uppercase" }}>
                    Headline (Optional)
                  </span>
                  <input
                    type="text"
                    value={posterHeadline}
                    onChange={(e) => setPosterHeadline(e.target.value)}
                    placeholder="e.g. Cold. Bold. Refreshing."
                    style={{
                      width: "100%",
                      background: S.surfaceLight,
                      border: `1px solid ${S.borderLight}`,
                      borderRadius: "8px",
                      padding: "10px",
                      color: S.textPrimary,
                      fontSize: "12.5px",
                      marginTop: "6px",
                      outline: "none",
                      boxSizing: "border-box",
                    }}
                  />
                </div>

                <div>
                  <span style={{ fontSize: "11px", fontWeight: 700, color: S.textSecondary, textTransform: "uppercase" }}>
                    Supporting Subtext (Optional)
                  </span>
                  <input
                    type="text"
                    value={posterSubtext}
                    onChange={(e) => setPosterSubtext(e.target.value)}
                    placeholder="e.g. Single-origin cold brew • Available at all flagship stores"
                    style={{
                      width: "100%",
                      background: S.surfaceLight,
                      border: `1px solid ${S.borderLight}`,
                      borderRadius: "8px",
                      padding: "10px",
                      color: S.textPrimary,
                      fontSize: "12.5px",
                      marginTop: "6px",
                      outline: "none",
                      boxSizing: "border-box",
                    }}
                  />
                </div>

                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px" }}>
                  <div>
                    <span style={{ fontSize: "11px", fontWeight: 700, color: S.textSecondary, textTransform: "uppercase" }}>
                      Discount / Promo Badge (Optional)
                    </span>
                    <input
                      type="text"
                      value={posterDiscount}
                      onChange={(e) => setPosterDiscount(e.target.value)}
                      placeholder="e.g. 50% OFF, BUY 1 GET 1"
                      style={{
                        width: "100%",
                        background: S.surfaceLight,
                        border: `1px solid ${S.borderLight}`,
                        borderRadius: "8px",
                        padding: "10px",
                        color: S.textPrimary,
                        fontSize: "12px",
                        marginTop: "6px",
                        outline: "none",
                        boxSizing: "border-box",
                      }}
                    />
                  </div>

                  <div>
                    <span style={{ fontSize: "11px", fontWeight: 700, color: S.textSecondary, textTransform: "uppercase" }}>
                      Poster Theme
                    </span>
                    <select
                      value={posterTheme}
                      onChange={(e) => setPosterTheme(e.target.value)}
                      style={{
                        width: "100%",
                        background: S.surfaceLight,
                        border: `1px solid ${S.borderLight}`,
                        borderRadius: "8px",
                        padding: "10px",
                        color: S.textPrimary,
                        fontSize: "12px",
                        marginTop: "6px",
                      }}
                    >
                      <option value="bold_sale">Bold Commercial Sale</option>
                      <option value="minimal_luxury">Minimalist Luxury</option>
                      <option value="cyber_neon">Cyberpunk Tech Neon</option>
                      <option value="organic_natural">Organic Earthy Lifestyle</option>
                    </select>
                  </div>
                </div>

                <div>
                  <span style={{ fontSize: "11px", fontWeight: 700, color: S.textSecondary, textTransform: "uppercase" }}>
                    Category
                  </span>
                  <div style={{ display: "flex", flexWrap: "wrap", gap: "6px", marginTop: "6px" }}>
                    {["Commercial", "Beverage", "Fashion", "Hiring", "Flash Sale", "Event", "Promotion"].map((cat) => (
                      <button
                        key={cat}
                        onClick={() => setPosterCategory(cat)}
                        style={{
                          padding: "6px 10px",
                          borderRadius: "6px",
                          background: posterCategory === cat ? "rgba(251, 146, 60, 0.2)" : S.card,
                          border: posterCategory === cat ? "1px solid #fb923c" : `1px solid ${S.borderLight}`,
                          color: posterCategory === cat ? "#ffffff" : S.textSecondary,
                          fontSize: "11px",
                          fontWeight: 600,
                          cursor: "pointer",
                        }}
                      >
                        {cat}
                      </button>
                    ))}
                  </div>
                </div>

                <button
                  onClick={!sourceImage ? () => fileInputRef.current?.click() : handleExecuteActiveTool}
                  disabled={isProcessing}
                  style={{
                    padding: "14px 20px",
                    borderRadius: "9999px",
                    background: isProcessing ? "#1C1C1C" : "var(--grad-ai-cosmic, linear-gradient(90deg, #946DF0 0%, #E87DB3 53.6%, #F3B178 100%))",
                    border: "none",
                    color: isProcessing ? "#ffffff" : "#000000",
                    fontSize: "13px",
                    fontWeight: 700,
                    cursor: isProcessing ? "not-allowed" : "pointer",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    gap: "8px",
                    boxShadow: !sourceImage ? `0 0 20px ${S.primaryGlow}` : "0 0 20px rgba(251, 146, 60, 0.3)",
                  }}
                >
                  {!sourceImage ? <Upload size={16} /> : <FileText size={16} />}
                  <span>
                    {isProcessing
                      ? "Synthesizing Promotional Poster..."
                      : !sourceImage
                      ? "Upload Image to Generate Poster"
                      : `Generate Poster (${posterQuality === "2k" ? "14 Credits" : "10 Credits"})`}
                  </span>
                </button>
              </>
            )}

            {/* ── 7. PORTRAIT RELIGHTING CONTROLS ────────────── */}
            {activeTab === "relight" && (
              <>
                <div>
                  <div style={{ display: "flex", alignItems: "center", gap: "8px", color: "#f59e0b", fontSize: "14px", fontWeight: 700 }}>
                    <SunMedium size={18} />
                    <span>Portrait Relighting &amp; Depth Bokeh</span>
                  </div>
                  <p style={{ margin: "6px 0 0", fontSize: "12px", color: S.textSecondary, lineHeight: 1.5 }}>
                    Zero-token, 60 FPS client optical blend layers simulating physical camera lighting and focal depth.
                  </p>
                </div>

                <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
                  {RELIGHT_PRESETS.map((p) => {
                    const isSelected = selectedRelightPreset === p.id && isRelightActive;
                    return (
                      <button
                        key={p.id}
                        onClick={() => {
                          setSelectedRelightPreset(p.id);
                          setIsRelightActive(true);
                          setViewMode("slider");
                          setSliderPos(50);
                        }}
                        style={{
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "space-between",
                          padding: "12px 14px",
                          borderRadius: "12px",
                          background: isSelected ? "rgba(245, 158, 11, 0.12)" : "rgba(255, 255, 255, 0.02)",
                          border: isSelected ? "1px solid #f59e0b" : `1px solid ${S.borderLight}`,
                          cursor: "pointer",
                          textAlign: "left",
                        }}
                      >
                        <div>
                          <div style={{ fontWeight: 700, fontSize: "13px", color: isSelected ? "#f59e0b" : S.textPrimary, display: "flex", alignItems: "center", gap: "6px" }}>
                            <span>{p.icon}</span>
                            <span>{p.label}</span>
                          </div>
                          <div style={{ fontSize: "11px", color: S.textSecondary, marginTop: "4px" }}>
                            {p.desc}
                          </div>
                        </div>
                        {isSelected && (
                          <div
                            style={{
                              width: "22px",
                              height: "22px",
                              borderRadius: "50%",
                              background: "#f59e0b",
                              display: "flex",
                              alignItems: "center",
                              justifyContent: "center",
                              color: "#000",
                            }}
                          >
                            <Check size={14} strokeWidth={3} />
                          </div>
                        )}
                      </button>
                    );
                  })}
                </div>

                {/* Lighting Intensity Slider */}
                <div
                  style={{
                    background: "rgba(255, 255, 255, 0.03)",
                    border: `1px solid ${S.borderLight}`,
                    borderRadius: "12px",
                    padding: "14px",
                  }}
                >
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "8px" }}>
                    <span style={{ fontSize: "12px", fontWeight: 600, color: S.textSecondary, display: "flex", alignItems: "center", gap: "6px" }}>
                      <Sun size={14} style={{ color: "#f59e0b" }} />
                      Lighting Strength
                    </span>
                    <span style={{ fontSize: "12px", fontWeight: 700, color: "#f59e0b" }}>
                      {relightIntensity}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min="30"
                    max="100"
                    value={relightIntensity}
                    onChange={(e) => setRelightIntensity(Number(e.target.value))}
                    style={{
                      width: "100%",
                      accentColor: "#f59e0b",
                      cursor: "pointer",
                    }}
                  />
                </div>

                {!sourceImage && (
                  <button
                    onClick={() => fileInputRef.current?.click()}
                    style={{
                      padding: "14px 20px",
                      borderRadius: "9999px",
                      background: "var(--grad-ai-cosmic, linear-gradient(90deg, #946DF0 0%, #E87DB3 53.6%, #F3B178 100%))",
                      border: "none",
                      color: "#000000",
                      fontSize: "13px",
                      fontWeight: 700,
                      cursor: "pointer",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      gap: "8px",
                      boxShadow: `0 0 20px ${S.primaryGlow}`,
                    }}
                  >
                    <Upload size={16} />
                    <span>Upload Image to Relight</span>
                  </button>
                )}
              </>
            )}
          </div>
        </div>
        )}
      </div>

      {/* Tool History Modal */}
      <ToolHistoryModal
        isOpen={isHistoryOpen}
        onClose={() => setIsHistoryOpen(false)}
        items={historyItems}
        isLoading={isLoadingHistory}
        hasMore={hasMoreHistory}
        onLoadMore={handleLoadMoreHistory}
        onSelectImage={(url) => {
          setTabImages((prev) => ({ ...prev, [activeTab]: url }));
          setTabOutputs((prev) => ({ ...prev, [activeTab]: null }));
          setProductPackResult(null);
          setUpscaleMeta(null);
          setErrorMessage(null);
          setViewMode("result");
        }}
      />

      <GuestAuthGateModal
        open={gateOpen}
        actionLabel={actionLabel}
        onClose={closeGate}
      />
    </div>
  );
}

export default function ToolsPage() {
  return (
    <Suspense fallback={<ThemeLoader size="lg" label="Loading Creative Tools..." />}>
      <ToolsContent />
    </Suspense>
  );
}
