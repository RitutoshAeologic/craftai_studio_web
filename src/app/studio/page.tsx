'use client'

import { useState, useRef, useEffect, Suspense } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import {
  ChevronDown, Upload, Sparkles, Shield, Globe,
  Wand2, CheckCircle2, Zap, Bookmark, Check, User, Palette, Mountain, Plus,
  Image as ImageIcon, Lock, Camera, Copy, AlertCircle, RefreshCw, Layers, ArrowRight,
  ScanSearch,
} from "lucide-react";
import { generateFreeImage, stripWatermark, type ImageModel, type AspectRatio } from "@/lib/api/generate";
import { GenerationOrb } from "@/components/studio/GenerationOrb";
import {
  dispatchGeneration,
  subscribeGenerationProgress,
  expandPrompt,
  compileChatDelta,
  uploadReferencePhoto,
  uploadReferenceDataUri,
  cleanupReferencePhoto,
  scanAestheticVision,
  editPresetTool,
  fetchAIModels,
  FALLBACK_AI_MODELS,
  InsufficientCreditsError,
  ModelUnavailableError,
  type AIModel,
  type StructuredPromptMetadata,
} from "@/lib/api/backend-client";
import { PromptInspectorModal } from "@/components/studio/PromptInspectorModal";
import { GuestAuthGateModal, useGuestAuthGate } from "@/components/auth/GuestAuthGate";
import { copyToClipboard } from "@/lib/utils/browserUtils";
import ArtisticPresetDropdown from "@/components/studio/ArtisticPresetDropdown";
import AspectRatioDropdown from "@/components/studio/AspectRatioDropdown";
import StyleBoostersDropdown, { STYLE_BOOSTERS } from "@/components/studio/StyleBoostersDropdown";
import { ARTISTIC_PRESETS, type ArtisticPreset } from "@/components/studio/ArtisticStylePresetBar";
import PromptCopilotModal from "@/components/studio/PromptCopilotModal";
import { useGeneration } from "@/context/GenerationContext";
import { saveGeneration, publishArtwork, savePrivateArtwork, fetchWallet } from "@/lib/supabase/db";
import { useUser } from "@/context/UserContext";
import { useLLMConfig } from "@/context/LLMConfigContext";
import { useTheme } from "@/context/ThemeContext";
import { theme } from "@/lib/theme/themeGuard";
import { safeUUID } from "@/lib/utils/uuid";

/* ── Types & Constants ──────────────────────────────────────── */
type Model = AIModel;
type Ratio = { id: AspectRatio; label: string };
type AnchorMode = "character" | "style" | "scene";

const MODELS: AIModel[] = FALLBACK_AI_MODELS;

const RATIOS: Ratio[] = [
  { id: "1:1",  label: "1:1 Square"   },
  { id: "16:9", label: "16:9 Wide"    },
  { id: "9:16", label: "9:16 Portrait"},
  { id: "4:5",  label: "4:5 Portrait" },
];

const ASPECT_DIMENSIONS: Record<AspectRatio, { width: number; height: number; cssRatio: string }> = {
  "1:1":  { width: 1024, height: 1024, cssRatio: "1 / 1" },
  "16:9": { width: 1344, height: 768,  cssRatio: "16 / 9" },
  "9:16": { width: 768,  height: 1344, cssRatio: "9 / 16" },
  "4:5":  { width: 896,  height: 1120, cssRatio: "4 / 5" },
};

// LLM_ENGINES is now derived dynamically from the backend config (see StudioContent).
// Fallback list used only when the backend is unreachable.
const FALLBACK_LLM_ENGINES = [
  { id: "gemini", label: "Gemini 2.5 Flash (Live AI)" },
  { id: "groq",   label: "Groq Llama 3.3 (Fast)" },
  { id: "openai", label: "GPT-4o Mini" },
  { id: "claude", label: "Claude 3.5 Sonnet (Pro)" },
  { id: "local",  label: "Local (Offline Engine)" },
];

const ANCHOR_TAGS = [
  "Woman Portrait",
  "Man Portrait",
  "Anime Character",
  "Cyberpunk Avatar",
  "Facial Likeness",
];

/* ── Shared style tokens matching Mobile & Web Spec (Linked to Theme Guard) ── */
const S = theme.colors;

interface ChatDeltaDiff {
  added: string[];
  removed: string[];
}

interface StudioChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  timestamp: string;
  status?: "synthesizing" | "completed";
  diff?: ChatDeltaDiff;
  suggestedChips?: string[];
  deltaSummary?: string;
  structuredMetadata?: StructuredPromptMetadata;
}

function StudioContent() {
  const router = useRouter();
  const { colors: S } = useTheme();
  const { profile, user } = useUser();
  const { gateOpen, actionLabel, requireAuth, closeGate } = useGuestAuthGate();
  // ── Multi-LLM Config from Supabase (via backend ConfigService) ──────────
  const { llmConfig, isLoadingConfig } = useLLMConfig();
  const userKey = user?.id || profile.email || "default";
  const searchParams = useSearchParams();

  // Query parameters from Explore or Home
  const queryPrompt = searchParams.get("prompt");
  const queryEngine = searchParams.get("engine");
  const autoGen = searchParams.get("autoGen");
  const querySessionId = searchParams.get("sessionId") || searchParams.get("genId");
  const queryImage = searchParams.get("imageUrl");
  const queryRefUrl = searchParams.get("refUrl");
  const queryRemixId = searchParams.get("remixPromptId") || searchParams.get("remixId");
  const queryFaceLock = searchParams.get("faceLock") === "true";
  const queryAspectRatio = searchParams.get("aspectRatio");
  const queryPreset = searchParams.get("preset");
  const queryMode = searchParams.get("mode");

  const activeSessionId = useRef<string | null>(querySessionId);
  const remixedFromPromptId = useRef<string | null>(queryRemixId);

  // Stable UUID identifying this copilot conversation session.
  // Required by backend PromptDeltaRequest.session_id (Field(...) — not nullable).
  // Generated once per component mount; persists for the lifetime of the Studio session.
  const copilotSessionId = useRef<string>(safeUUID());
  // Tracks how many delta turns have occurred in this session (max 5 per backend rule)
  const copilotTurnCount = useRef<number>(0);
  // Active RNG seed for image continuity across Chat Copilot iterations
  const activeSeedRef = useRef<number>(Math.floor(Math.random() * 900_000) + 100_000);

  useEffect(() => {
    if (querySessionId) activeSessionId.current = querySessionId;
    if (queryRemixId) remixedFromPromptId.current = queryRemixId;
    if (queryPrompt) {
      setPromptRecipe(queryPrompt);
      setLastGeneratedPrompt(queryPrompt);
      if (queryImage) {
        setCurrentImage(queryImage);
      }
      if (autoGen !== "true") {
        setChatMessages([
          {
            id: `msg-load-${Date.now()}`,
            role: "assistant",
            content: `Loaded concept: "${queryPrompt.length > 60 ? queryPrompt.slice(0, 60) + '...' : queryPrompt}". How would you like to refine it?`,
            timestamp: "Just now",
            status: "completed",
            suggestedChips: ["Make it cinematic", "Photorealistic 8K", "Add golden hour", "Cyberpunk neon street"],
          },
        ]);
      }
    } else if (queryMode === "edit") {
      setChatMessages([
        {
          id: `msg-edit-${Date.now()}`,
          role: "assistant",
          content: "Edit Image mode ready: upload a reference photo in the left panel or describe the exact edit you want (e.g. 'change the wall color to warm yellow').",
          timestamp: "Just now",
          status: "completed",
          suggestedChips: ["Change background color", "Warm golden hour lighting", "Remove unwanted clutter", "Studio portrait look"],
        },
      ]);
    }
  }, [queryPrompt, querySessionId, queryRemixId, queryImage, queryMode]);

  // Messages in Chat Copilot
  const [chatMessages, setChatMessages] = useState<StudioChatMessage[]>(() => {
    const msgs: StudioChatMessage[] = [];
    if (queryPrompt) {
      msgs.push({
        id: "msg-init-ai",
        role: "assistant",
        content: autoGen === "true"
          ? `Synthesizing your concept with ${queryEngine || "FLUX.1 Schnell"}...`
          : `Concept loaded into workspace. You can enhance it with Gemini, apply style boosters, or instruct Copilot to refine specific details.`,
        timestamp: "Just now",
        status: autoGen === "true" ? "synthesizing" : "completed",
        suggestedChips: ["Make it cinematic", "Photorealistic 8K", "Add golden hour", "Cyberpunk neon street"],
      });
    } else {
      msgs.push({
        id: "msg-welcome",
        role: "assistant",
        content: "Welcome to CraftAI Studio! Enter your concept below, apply style boosters, or enhance with Gemini to craft artwork.",
        timestamp: "Just now",
        status: "completed",
        suggestedChips: ["Make it cinematic", "Add golden hour", "Cyberpunk neon street"],
      });
    }
    return msgs;
  });

  const chatEndRef = useRef<HTMLDivElement>(null);

  // Model & Engine settings
  const [availableModels, setAvailableModels] = useState<AIModel[]>(FALLBACK_AI_MODELS);
  const [model, setModel] = useState<AIModel>(() => {
    if (queryEngine) {
      const found = FALLBACK_AI_MODELS.find((m) => m.id === queryEngine);
      if (found) return found;
    }
    return FALLBACK_AI_MODELS[0];
  });
  const [enhancePromptToggle, setEnhancePromptToggle] = useState<boolean>(false);

  // Sync dynamic model catalog with Supabase for zero-redeploy key auto-adoption
  useEffect(() => {
    let mounted = true;
    const syncModels = async () => {
      try {
        const liveList = await fetchAIModels();
        if (mounted && liveList && liveList.length > 0) {
          // Always ensure "Auto (Recommended)" is preserved in the available models catalog
          const autoModel = FALLBACK_AI_MODELS[0];
          const fullList = liveList.some((m) => m.id === "auto")
            ? liveList
            : [autoModel, ...liveList];
          setAvailableModels(fullList);
          setModel((prev) => {
            const match = fullList.find((m) => m.id === prev.id);
            return match || prev;
          });
        }
      } catch (err) {
        console.warn("[Studio] Error syncing live model catalog:", err);
      }
    };

    syncModels();
    const interval = setInterval(syncModels, 60000);
    return () => {
      mounted = false;
      clearInterval(interval);
    };
  }, []);

  // selectedEngine is initialized from the backend's active_provider.
  // Once llmConfig loads, it stays in sync via the useEffect below.
  const [selectedEngine, setSelectedEngine] = useState<string>("gemini");

  // Sync selectedEngine whenever the backend config resolves or changes
  useEffect(() => {
    if (!isLoadingConfig && llmConfig.active_provider) {
      setSelectedEngine(llmConfig.active_provider);
    }
  }, [llmConfig.active_provider, isLoadingConfig]);

  // Build the engine list from available_providers + model_mappings
  const llmEngines = (llmConfig.available_providers.length > 0
    ? llmConfig.available_providers
    : ["gemini", "groq", "local"]
  ).map((provider) => {
    const fallback = FALLBACK_LLM_ENGINES.find((e) => e.id === provider);
    const modelName = llmConfig.model_mappings[provider] || provider;
    return {
      id: provider,
      label: fallback?.label ?? `${provider.charAt(0).toUpperCase() + provider.slice(1)} (${modelName})`,
    };
  });

  const { startBackgroundGeneration, isGenerating: isGlobalGenerating } = useGeneration();
  const [selectedArtisticPreset, setSelectedArtisticPreset] = useState<ArtisticPreset>(() => {
    if (queryPreset) {
      const found = ARTISTIC_PRESETS.find((p) => p.id === queryPreset);
      if (found) return found;
    }
    return ARTISTIC_PRESETS[0];
  });
  const [isCopilotModalOpen, setIsCopilotModalOpen] = useState(false);

  const [ratio, setRatio] = useState<Ratio>(() => {
    if (queryAspectRatio) {
      const found = RATIOS.find((r) => r.id === queryAspectRatio);
      if (found) return found;
    }
    return RATIOS[0];
  });

  const handleRatioSelect = (newRatioId: AspectRatio) => {
    const found = RATIOS.find((r) => r.id === newRatioId);
    if (found) {
      setRatio(found);
    }
  };

  // Generation & Progress states
  const [generating, setGenerating] = useState(false);
  const [imageLoading, setImageLoading] = useState(false);
  const [progressPercent, setProgressPercent] = useState<number>(0);
  const [progressMessage, setProgressMessage] = useState<string>("");
  const [isEnhancing, setIsEnhancing] = useState<boolean>(false);
  const [generationError, setGenerationError] = useState<string | null>(null);

  const isBusy = generating || imageLoading || isEnhancing || isGlobalGenerating;

  // Prompt Formula States (Rule 4 DRM: Clean prompt displayed, armed recipe sent to FLUX)
  const [promptRecipe, setPromptRecipe] = useState(
    queryPrompt || "surreal cosmic landscape, glowing iridescent nebula clouds, glowing geometric obsidian monolith centered"
  );
  const [lastGeneratedPrompt, setLastGeneratedPrompt] = useState(
    queryPrompt || "surreal cosmic landscape, glowing iridescent nebula clouds, glowing geometric obsidian monolith centered"
  );
  const [armedMasterFormula, setArmedMasterFormula] = useState<string | null>(null);
  const [structuredMetadata, setStructuredMetadata] = useState<StructuredPromptMetadata | null>(null);
  const [negativePrompt, setNegativePrompt] = useState<string | null>(null);
  const [complexityScore, setComplexityScore] = useState<number>(3);
  const [isInspectorOpen, setIsInspectorOpen] = useState<boolean>(false);

  // Reference photos & Face Lock
  const [refImage, setRefImage] = useState<string | null>(() => {
    if (queryImage) return queryImage;
    if (queryRefUrl) return queryRefUrl;
    if (typeof window !== "undefined") {
      try {
        const stored = sessionStorage.getItem("craftai_pending_remix_photo");
        if (stored) {
          sessionStorage.removeItem("craftai_pending_remix_photo");
          return stored;
        }
      } catch {}
    }
    return null;
  });
  const [refName, setRefName] = useState<string>(() => {
    if (typeof window !== "undefined") {
      try {
        const t = sessionStorage.getItem("craftai_pending_template_title");
        if (t) {
          sessionStorage.removeItem("craftai_pending_template_title");
          return t;
        }
      } catch {}
    }
    return "";
  });
  const [anchorMode, setAnchorMode] = useState<AnchorMode>("character");
  const [anchorSubject, setAnchorSubject] = useState<string>("");
  const [isFaceLockActive, setIsFaceLockActive] = useState<boolean>(() => {
    if (queryFaceLock) return true;
    if (typeof window !== "undefined") {
      try {
        const fl = sessionStorage.getItem("craftai_pending_facelock");
        if (fl === "true") {
          sessionStorage.removeItem("craftai_pending_facelock");
          return true;
        }
      } catch {}
    }
    return false;
  });
  const [faceAngleSlots, setFaceAngleSlots] = useState<{ front?: string; angle45?: string; profile?: string }>({});

  // Image & Feedback Notice States
  const [currentImage, setCurrentImage] = useState(queryImage || "");
  const [imageLoadError, setImageLoadError] = useState(false);
  const [saveNotice, setSaveNotice] = useState(false);
  const [publishNotice, setPublishNotice] = useState(false);
  const [copiedNotice, setCopiedNotice] = useState(false);

  const [modelOpen, setModelOpen] = useState(false);
  const [engineOpen, setEngineOpen] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const faceInputRef = useRef<HTMLInputElement>(null);
  const hasAutoGenerated = useRef<string | null>(null);

  // Resizable Right Panel Width (Draggable Assistant Panel)
  const [panelWidth, setPanelWidth] = useState<number>(380);
  const [isResizing, setIsResizing] = useState(false);
  const isDraggingRef = useRef(false);

  const [isMobileOrTablet, setIsMobileOrTablet] = useState(false);
  const [activeMobileTab, setActiveMobileTab] = useState<"canvas" | "assistant">("canvas");

  useEffect(() => {
    try {
      const saved = localStorage.getItem("craftai_studio_panel_width");
      if (saved) {
        const val = parseInt(saved, 10);
        if (!isNaN(val) && val >= 300 && val <= 800) setPanelWidth(val);
      }
    } catch {}

    const handleResize = () => {
      setIsMobileOrTablet(window.innerWidth < 960);
    };
    handleResize();
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  const startResizing = (e: React.MouseEvent) => {
    e.preventDefault();
    isDraggingRef.current = true;
    setIsResizing(true);
  };

  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      if (!isDraggingRef.current) return;
      const newWidth = window.innerWidth - e.clientX;
      const clamped = Math.max(300, Math.min(newWidth, Math.min(800, window.innerWidth - 350)));
      setPanelWidth(clamped);
      try {
        localStorage.setItem("craftai_studio_panel_width", String(clamped));
      } catch {}
    };

    const handleMouseUp = () => {
      if (isDraggingRef.current) {
        isDraggingRef.current = false;
        setIsResizing(false);
      }
    };

    window.addEventListener("mousemove", handleMouseMove);
    window.addEventListener("mouseup", handleMouseUp);
    return () => {
      window.removeEventListener("mousemove", handleMouseMove);
      window.removeEventListener("mouseup", handleMouseUp);
    };
  }, []);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [chatMessages, isBusy]);

  // Strip watermark from initial query preview
  useEffect(() => {
    if (currentImage && currentImage.includes("pollinations.ai")) {
      stripWatermark(currentImage).then((clean) => {
        if (clean && clean !== currentImage) setCurrentImage(clean);
      });
    }
  }, []);

  // Handle auto-generation from Home page
  useEffect(() => {
    if (queryPrompt && autoGen === "true" && hasAutoGenerated.current !== queryPrompt) {
      hasAutoGenerated.current = queryPrompt;
      executeGenerate(queryPrompt);
    }
  }, [queryPrompt, autoGen]);

  /* ── 1. Magic Enhance (Prompt Expansion via active LLM provider) ─── */
  async function handleEnhance() {
    const raw = promptRecipe.trim();
    if (!raw || isBusy) return;

    setIsEnhancing(true);
    try {
      // Use selectedEngine (which defaults to backend's active_provider) so
      // the backend honours the Supabase LLM config with its fallback cascade.
      const res = await expandPrompt({
        raw_prompt: raw,
        aspect_ratio: ratio.id,
        ai_model: selectedEngine,
      });

      if (res?.master_prompt) {
        setArmedMasterFormula(res.master_prompt);
        if (res.structured_metadata) setStructuredMetadata(res.structured_metadata);
        if (res.negative_prompt) setNegativePrompt(res.negative_prompt);
        if (res.complexity_score) setComplexityScore(res.complexity_score);

        // Add info message to chat with visual breakdown
        setChatMessages((prev) => [
          ...prev,
          {
            id: `enhance-${Date.now()}`,
            role: "assistant",
            content: `✨ Enhanced prompt with ${res.model_used || llmConfig.model_mappings[selectedEngine] || selectedEngine}. Visual director details applied.`,
            timestamp: "Just now",
            status: "completed",
            structuredMetadata: res.structured_metadata,
            suggestedChips: ["Add cinematic lighting", "Make photorealistic 8K", "Add volumetric fog"],
          },
        ]);
      }
    } catch (err) {
      console.warn("Enhance error:", err);
    } finally {
      setIsEnhancing(false);
    }
  }

  /* ── 2. Prompt Chat Copilot (Delta Instruction Compiler & Subject-Locked Modifiers) ─── */
  async function handleChatDeltaSubmit(instruction: string) {
    const cleanInstruction = instruction.trim();
    if (!cleanInstruction || isBusy) return;

    const userMsgId = `user-${Date.now()}`;
    const aiMsgId = `ai-${Date.now()}`;

    // Add user message immediately
    setChatMessages((prev) => [
      ...prev,
      {
        id: userMsgId,
        role: "user",
        content: cleanInstruction,
        timestamp: "Just now",
      },
      {
        id: aiMsgId,
        role: "assistant",
        content: "Analyzing modification request...",
        timestamp: "Just now",
        status: "synthesizing",
      },
    ]);

    const lower = cleanInstruction.toLowerCase();
    const isBokeh = lower.includes("bokeh") || lower.includes("depth of field");
    const isGoldenHour = lower.includes("golden hour") || lower.includes("sunset warmth");
    const isNeon = lower.includes("neon") || lower.includes("cyberpunk");
    const isRimOrCinematic = lower.includes("cinematic") || lower.includes("lighting") || lower.includes("rim");
    const isUpscale = lower.includes("8k") || lower.includes("upscale") || lower.includes("photorealistic");

    const hasActiveImage = currentImage && currentImage.startsWith("http") && !currentImage.includes("unsplash.com");

    // Route 1: Instant Zero-Token Subject-Locked Filter/Optics/Lighting Transform on the EXACT current image
    if (hasActiveImage && (isBokeh || isGoldenHour || isNeon || isRimOrCinematic || isUpscale)) {
      let action: "relight" | "bokeh" | "upscale" = "relight";
      let preset = "golden_hour";
      let label = "Golden Hour Warmth";

      if (isBokeh) {
        action = "bokeh";
        preset = "soft_bokeh";
        label = "Depth of Field Bokeh";
      } else if (isGoldenHour) {
        action = "relight";
        preset = "golden_hour";
        label = "Golden Hour Warmth";
      } else if (isNeon) {
        action = "relight";
        preset = "studio_neon";
        label = "Cyberpunk Studio Neon";
      } else if (isRimOrCinematic) {
        action = "relight";
        preset = "rim_light";
        label = "Cinematic Rim Lighting";
      } else if (isUpscale) {
        action = "upscale";
        preset = "ultra_hd";
        label = "2X HD Detail Upscale";
      }

      setGenerating(true);
      setImageLoading(true);
      setProgressPercent(45);
      setProgressMessage(`Modifying artwork with ${label}...`);

      try {
        const toolRes = await editPresetTool({
          image_url: currentImage,
          action,
          target_preset: preset,
          lock_subject: true,
        });

        if (toolRes.output_url) {
          setCurrentImage(toolRes.output_url);
          setProgressPercent(100);
          setProgressMessage("✨ Modification applied!");

          setChatMessages((prev) =>
            prev.map((msg) =>
              msg.id === aiMsgId
                ? {
                    ...msg,
                    content: `✨ Applied ${label} to your artwork with 100% subject and scene preservation!`,
                    status: "completed",
                    suggestedChips: [
                      "Make him wear glasses",
                      "Add warm studio lighting",
                      "Add depth of field bokeh",
                      "Change shirt to navy blue",
                    ],
                  }
                : msg
            )
          );

          // Save modified artwork to history
          await saveGeneration(
            {
              prompt: `${lastGeneratedPrompt || promptRecipe} (${label} Mod)`,
              image_url: toolRes.output_url,
              model: `${model.label} + ${label}`,
              aspect_ratio: ratio.id,
              user_id: user?.id,
              user_email: profile.email,
            },
            userKey,
            activeSessionId.current
          );

          setGenerating(false);
          setImageLoading(false);
          setProgressPercent(0);
          setProgressMessage("");
          return;
        }
      } catch (toolErr) {
        console.warn("Preset tool transform failed, falling back to prompt delta:", toolErr);
      }
    }

    // Route 2: Semantic / Structural Prompt Modification with Seed & Subject Continuity
    try {
      const baseToUse = lastGeneratedPrompt || promptRecipe;
      // Increment turn counter (backend enforces max 5 turns per session)
      copilotTurnCount.current = Math.min(copilotTurnCount.current + 1, 5);

      const res = await compileChatDelta({
        base_prompt: baseToUse,
        user_instruction: cleanInstruction,
        session_id: copilotSessionId.current,
        turn_count: copilotTurnCount.current,
        ai_model: selectedEngine || llmConfig.active_provider || "groq",
      });

      if (res?.compiled_prompt) {
        setPromptRecipe(res.compiled_prompt);
        setArmedMasterFormula(null); // Refined prompt becomes the new recipe
        if (res.structured_metadata) setStructuredMetadata(res.structured_metadata);

        setChatMessages((prev) =>
          prev.map((msg) =>
            msg.id === aiMsgId
              ? {
                  ...msg,
                  content: res.delta_summary || `Applied adjustments: "${cleanInstruction}". Refining artwork with preserved subject likeness...`,
                  status: "completed",
                  diff: res.diff,
                  suggestedChips: res.suggested_chips || ["Add depth of field bokeh", "Add cinematic lighting", "Make him wear glasses"],
                  deltaSummary: res.delta_summary,
                  structuredMetadata: res.structured_metadata,
                }
              : msg
          )
        );

        // Auto trigger generation with refined prompt, retaining seed and anchoring existing image
        executeGenerate(res.compiled_prompt, { isModification: true, seed: activeSeedRef.current, instruction: cleanInstruction });
      }
    } catch {
      setChatMessages((prev) =>
        prev.map((msg) =>
          msg.id === aiMsgId
            ? {
                ...msg,
                content: `Could not compile prompt delta. Refining directly with: "${cleanInstruction}"`,
                status: "completed",
              }
            : msg
        )
      );
      executeGenerate(`${promptRecipe}, ${cleanInstruction}`, { isModification: true, seed: activeSeedRef.current });
    }
  }

  /* ── 3. Reference Image & Face-Lock Upload Handlers ──────── */
  const handleFileUpload = async (file: File) => {
    if (!file || !file.type.startsWith("image/")) return;
    try {
      const res = await uploadReferencePhoto(file);
      setRefImage(res.url);
      setRefName(file.name);
      setAnchorSubject(file.name.replace(/\.[^/.]+$/, "").replace(/[-_]/g, " "));
      setIsFaceLockActive(true);
    } catch (err) {
      console.warn("Upload reference error:", err);
    }
  };

  const handleFaceAngleUpload = async (file: File, angle: "front" | "angle45" | "profile") => {
    if (!file || !file.type.startsWith("image/")) return;
    try {
      const res = await uploadReferencePhoto(file);
      setFaceAngleSlots((prev) => ({ ...prev, [angle]: res.url }));
      setRefImage(res.url);
      setIsFaceLockActive(true);
    } catch (err) {
      console.warn("Angle photo upload error:", err);
    }
  };

  const [isScanningVision, setIsScanningVision] = useState(false);

  const handleScanAesthetic = async () => {
    if (!refImage) return;
    setIsScanningVision(true);
    try {
      const scan = await scanAestheticVision(refImage);
      if (scan?.extracted_prompt) {
        setPromptRecipe(scan.extracted_prompt);
        setChatMessages((prev) => [
          ...prev,
          {
            id: `scan-${Date.now()}`,
            role: "assistant",
            content: `Aesthetic Vision Scanned! Extracted Style: "${scan.detected_style || "Natural"}", Lighting: "${scan.lighting_optics || "Cinematic"}"`,
            timestamp: "Just now",
            status: "completed",
            suggestedChips: [scan.detected_style, scan.lighting_optics, "Make it cinematic"].filter(Boolean),
          },
        ]);
      }
    } catch (err) {
      console.warn("Vision scan failed:", err);
    } finally {
      setIsScanningVision(false);
    }
  };

  /* ── 4. Style Booster Tag Toggling ───────────────────────── */
  const toggleBooster = (tag: string) => {
    const hasActiveImage = currentImage && currentImage.startsWith("http") && !currentImage.includes("unsplash.com");
    if (hasActiveImage) {
      // Send directly to Chat Copilot to modify the active artwork with subject preservation
      handleChatDeltaSubmit(tag);
    } else {
      // Append / toggle in promptRecipe for upcoming initial generation
      const isApplied = promptRecipe.toLowerCase().includes(tag.toLowerCase());
      if (isApplied) {
        const escaped = tag.replace(/[-/\^+?.()|[\]{}]/g, "\$&");
        let updated = promptRecipe.replace(new RegExp(`\s*,\s*${escaped}`, "gi"), "");
        updated = updated.replace(new RegExp(`${escaped}\s*,?\s*`, "gi"), "");
        updated = updated.replace(/\s*,\s*$/, "").replace(/^\s*,\s*/, "").trim();
        setPromptRecipe(updated);
      } else {
        const clean = promptRecipe.trim();
        const separator = clean.length > 0 && !clean.endsWith(",") ? ", " : " ";
        setPromptRecipe(clean ? `${clean}${separator}${tag}` : tag);
      }
    }
  };

  /* ── 5. Main Generation Execution (FastAPI + WebSocket Stream with Seed Continuity) ── */
  const executeLockRef = useRef<boolean>(false);
  async function executeGenerate(recipe: string, options?: { isModification?: boolean; seed?: number; instruction?: string; targetRatio?: Ratio }) {
    const clean = recipe.trim();
    if (!clean || clean.length < 3 || isBusy || executeLockRef.current) return;
    executeLockRef.current = true;

    const activeRatio = options?.targetRatio ?? ratio;
    const currentSeed = options?.seed ?? activeSeedRef.current;
    activeSeedRef.current = currentSeed;

    setGenerating(true);
    setImageLoading(true);
    setGenerationError(null);
    setProgressPercent(5);
    setProgressMessage(options?.isModification ? `Reframing into ${activeRatio.label} with subject preservation...` : "Preparing creative canvas...");

    const aiMsgId = `ai-${Date.now()}`;

    setChatMessages((prev) => [
      ...prev,
      {
        id: aiMsgId,
        role: "assistant",
        content: options?.isModification
          ? `Refining artwork with ${model.label} (${activeRatio.label}, Subject & Scene Locked)...`
          : `Synthesizing latents with ${model.label} (${activeRatio.label})...`,
        timestamp: "Just now",
        status: "synthesizing",
      },
    ]);

    // Prepare dispatch payload
    const { width, height } = ASPECT_DIMENSIONS[activeRatio.id];
    let faceUrls = Object.values(faceAngleSlots).filter(Boolean) as string[];
    if (refImage && !faceUrls.includes(refImage)) {
      faceUrls.push(refImage);
    }
    // Detect if instruction is explicitly transforming subject identity or gender
    const isIdentityOrGenderChange = /\b(female|woman|girl|lady|male|man|boy|guy|different person|new person|change person)\b/i.test(options?.instruction || clean);

    // If modifying an active image, only anchor existing photo if we are NOT replacing the person/gender
    if (options?.isModification && currentImage && currentImage.startsWith("http") && !currentImage.includes("unsplash.com") && !faceUrls.includes(currentImage)) {
      if (!isIdentityOrGenderChange) {
        faceUrls.push(currentImage);
      }
    }

    // Resolve any data: base64 URIs via Oracle's upload-reference gateway
    faceUrls = await Promise.all(
      faceUrls.map(async (url) => {
        if (url.startsWith("data:")) {
          const uploadedUrl = await uploadReferenceDataUri(url, "face_reference.jpg");
          if (uploadedUrl) {
            if (url === refImage) {
              setRefImage(uploadedUrl);
            }
            return uploadedUrl;
          }
        }
        return url;
      })
    );

    // Determine prompt to send
    let promptToSend = armedMasterFormula || clean;
    if (refImage && !armedMasterFormula) {
      if (clean.includes("DO NOT CHANGE THE HUMAN SUBJECT") || clean.includes("HUMAN SUBJECT — ABSOLUTE LOCK")) {
        promptToSend = clean;
      } else {
        const subject = anchorSubject.trim() || refName.replace(/\.[^/.]+$/, "").replace(/[-_]/g, " ") || "character likeness";
        if (anchorMode === "character") {
          promptToSend = `Featuring character likeness: (${subject}), seamless integration into: ${clean}, detailed face, 8k masterpiece`;
        } else if (anchorMode === "style") {
          promptToSend = `In the visual aesthetic and art style of reference: (${subject}), applied to: ${clean}, 8k render`;
        } else {
          promptToSend = `Atmosphere inspired by reference: (${subject}), scene: ${clean}`;
        }
      }
    } else if (options?.isModification && !armedMasterFormula) {
      if (isIdentityOrGenderChange) {
        promptToSend = `Seamless modification into: ${clean}, natural anatomically correct posture, delicate female wrists, single wristwatch on left wrist only, photorealistic 8k`;
      } else if (faceUrls.length > 0) {
        promptToSend = `Featuring exact same character and scene composition: seamless modification into: ${clean}, maintaining subject likeness, photorealistic 8k`;
      }
    }

    // Apply Artistic Style Preset modifier if active
    const presetModifier = selectedArtisticPreset.id !== "none" ? selectedArtisticPreset.modifier : "";
    if (presetModifier && !promptToSend.toLowerCase().includes(presetModifier.toLowerCase())) {
      promptToSend = `${promptToSend}, ${presetModifier}`;
    }

    try {
      const hasFaceReference = faceUrls.length > 0;
      const baseCost = model.credit_cost || 2;
      const creditsCost = hasFaceReference && baseCost < 3 ? 3 : baseCost;

      // Unique client-side idempotency key to prevent double charging on retry/double-click
      const idempotencyKey = safeUUID();

      // Conditional prompt enhancement: skip on curated trending templates, use toggle for custom prompts
      const shouldEnhancePrompt = remixedFromPromptId.current ? false : enhancePromptToggle;

      // Step A: Dispatch task to FastAPI backend with locked seed
      const dispatchRes = await dispatchGeneration({
        prompt: promptToSend,
        negative_prompt: negativePrompt,
        structured_metadata: structuredMetadata,
        face_reference_urls: faceUrls.length > 0 ? faceUrls : null,
        width,
        height,
        seed: currentSeed,
        model: model.id,
        remixed_from_prompt_id: remixedFromPromptId.current,
        edit_instruction: options?.instruction ?? null,
        idempotency_key: idempotencyKey,
        enhance_prompt: shouldEnhancePrompt,
        quality: model.tier === "premium" ? "premium" : "standard",
      });

      // Deduct wallet credits optimistically only AFTER dispatch successfully resolves
      try {
        const stored = localStorage.getItem(`craftai_wallet_${userKey}`);
        if (stored) {
          const w = JSON.parse(stored);
          if (w && typeof w.credits === "number") {
            const updated = { ...w, credits: Math.max(0, w.credits - creditsCost) };
            localStorage.setItem(`craftai_wallet_${userKey}`, JSON.stringify(updated));
            window.dispatchEvent(new Event("craftai_wallet_updated"));
          }
        }
      } catch {}

      const taskId = dispatchRes.task_id;
      let finalUrl = dispatchRes.direct_image_url;

      // Step B: Connect to WebSocket progress stream ONLY if task is queued/processing
      if (dispatchRes.status === "ready" && finalUrl) {
        setProgressPercent(60);
        setProgressMessage("Rendering pixels...");
        await new Promise((r) => setTimeout(r, 400));
        setProgressPercent(100);
      } else {
        await new Promise<void>((resolve) => {
          const unsubscribe = subscribeGenerationProgress(
            taskId,
            (event) => {
              setProgressPercent(event.progress);
              setProgressMessage(event.message || "Diffusing image latents...");
              if (event.output_url) finalUrl = event.output_url;
            },
            (outputUrl) => {
              if (outputUrl) finalUrl = outputUrl;
              setProgressPercent(100);
              setProgressMessage("✨ Masterpiece ready! Rendering pixels...");
              unsubscribe();
              setTimeout(resolve, 400);
            },
            (errMsg) => {
              console.warn("WebSocket stream error, fallback:", errMsg);
              unsubscribe();
              resolve();
            }
          );

          // 35-second hard safety timeout
          setTimeout(() => {
            unsubscribe();
            resolve();
          }, 35000);
        });
      }

      // Step C: Reject offline Pollinations 402 fallback or empty URLs
      if (!finalUrl || finalUrl.includes("gen.pollinations.ai")) {
        throw new Error("Image generation service is temporarily unavailable. Please try again.");
      }

      const cleanUrl = finalUrl;
      setImageLoadError(false);
      setCurrentImage(cleanUrl);
      setLastGeneratedPrompt(clean);
      setArmedMasterFormula(null); // Reset armed formula on success

      // Save to Supabase jobs & local history (pass taskId to prevent duplicate rows)
      const effectiveJobId = taskId || activeSessionId.current || undefined;
      const saved = await saveGeneration(
        {
          prompt: clean,
          image_url: cleanUrl,
          model: model.label,
          aspect_ratio: activeRatio.id,
          user_id: user?.id,
          user_email: profile.email,
        },
        user?.id || userKey,
        effectiveJobId
      );

      activeSessionId.current = saved.id;

      // Update AI message in chat
      setChatMessages((prev) =>
        prev.map((msg) =>
          msg.id === aiMsgId
            ? {
                ...msg,
                content: options?.isModification
                  ? `Artwork modified with ${model.label}! Subject likeness and scene preserved.`
                  : `Artwork generated with ${model.label}! Ready to refine or download in 4K.`,
                status: "completed",
                suggestedChips: ["Add cinematic lighting", "Make photorealistic 8K", "Add depth of field bokeh"],
              }
            : msg
        )
      );

      // Ephemeral face-lock photo auto-purge notice
      if (refImage && refImage.startsWith("http")) {
        cleanupReferencePhoto(refImage);
      }
    } catch (err: any) {
      console.error("Studio Generation Error:", err);
      if (err instanceof InsufficientCreditsError) {
        setGenerationError("Insufficient credits! Please top up your wallet to continue generating.");
        // Redirect user to wallet top-up modal / screen
        router.push("/wallet");
      } else if (err instanceof ModelUnavailableError) {
        setGenerationError(`Model '${model.label}' is currently unavailable. Automatically switched to Auto (Recommended).`);
        const autoModel = availableModels.find((m) => m.id === "auto") || FALLBACK_AI_MODELS[0];
        setModel(autoModel);
      } else {
        setGenerationError(err?.message || "Generation pipeline timed out. Please try again.");
      }
      setChatMessages((prev) =>
        prev.map((msg) =>
          msg.id === aiMsgId
            ? {
                ...msg,
                content: `Generation encountered an issue: ${err?.message || "Network timeout"}. Please retry.`,
                status: "completed",
              }
            : msg
        )
      );
    } finally {
      executeLockRef.current = false;
      setGenerating(false);
      setImageLoading(false);
      setProgressPercent(0);
      setProgressMessage("");

      // Re-synchronize live wallet balance from Supabase after server atomic deduction
      fetchWallet(userKey)
        .then(() => {
          window.dispatchEvent(new Event("craftai_wallet_updated"));
        })
        .catch(() => {});
    }
  }

  function handleGenerate() {
    if (!requireAuth("generate AI creations")) return;
    if (isBusy) return;
    const textToRun = promptRecipe.trim();
    if (!textToRun) return;
    if (isMobileOrTablet) setActiveMobileTab("canvas");
    // Fresh concept generation creates a new random seed
    activeSeedRef.current = Math.floor(Math.random() * 900_000) + 100_000;
    executeGenerate(textToRun, { isModification: false, seed: activeSeedRef.current });
  }

  /* ── Save & Publish Handlers ──────────────────────────────── */
  async function handleSavePrivate() {
    if (!currentImage) return;
    try {
      await savePrivateArtwork({
        prompt: lastGeneratedPrompt || promptRecipe,
        image_url: currentImage,
        model: model.label,
        aspect_ratio: ratio.id,
      });
      setSaveNotice(true);
      setTimeout(() => setSaveNotice(false), 2500);
    } catch (err) {
      console.warn("[Studio] Save to Cloud failed:", err);
    }
  }

  async function handlePublishPublic() {
    if (!currentImage) return;
    if (!user?.id) {
      setGenerationError("Please sign in to publish creations to Explore.");
      return;
    }
    try {
      await publishArtwork({
        prompt: lastGeneratedPrompt || promptRecipe,
        image_url: currentImage,
        model: model.label,
        aspect_ratio: ratio.id,
        user_id: user.id,
        author_id: user.id,
        author_name: profile.name,
        author_handle: profile.handle,
        author_avatar: profile.avatarUrl || "",
      });
      setPublishNotice(true);
      setTimeout(() => setPublishNotice(false), 3500);
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Could not publish creation.";
      setGenerationError(msg);
      console.warn("[Studio] Publish to Explore failed:", err);
    }
  }

  const handleCopyPrompt = () => {
    void copyToClipboard(promptRecipe);
    setCopiedNotice(true);
    setTimeout(() => setCopiedNotice(false), 2000);
  };

  return (
    <div style={{ height: "100%", width: "100%", background: S.background, display: "flex", flexDirection: "column", overflow: "hidden" }}>
      {/* ── Mobile/Tablet View Switcher ────────────────────── */}
      {isMobileOrTablet && (
        <div style={{
          display: "flex",
          borderBottom: `1px solid ${S.panelBorder}`,
          background: S.panel,
          padding: "6px 12px",
          gap: "8px",
          flexShrink: 0,
        }}>
          <button
            onClick={() => setActiveMobileTab("canvas")}
            style={{
              flex: 1,
              padding: "8px 12px",
              borderRadius: "8px",
              border: activeMobileTab === "canvas" ? `1px solid ${S.primary}` : "1px solid transparent",
              background: activeMobileTab === "canvas" ? "rgba(148, 109, 240,0.18)" : "transparent",
              color: activeMobileTab === "canvas" ? S.textPrimary : S.textSecondary,
              fontSize: "13px",
              fontWeight: 600,
              cursor: "pointer",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              gap: "6px",
            }}
          >
            <ImageIcon size={14} />
            Canvas Preview
          </button>
          <button
            onClick={() => setActiveMobileTab("assistant")}
            style={{
              flex: 1,
              padding: "8px 12px",
              borderRadius: "8px",
              border: activeMobileTab === "assistant" ? `1px solid ${S.primary}` : "1px solid transparent",
              background: activeMobileTab === "assistant" ? "rgba(148, 109, 240,0.18)" : "transparent",
              color: activeMobileTab === "assistant" ? S.textPrimary : S.textSecondary,
              fontSize: "13px",
              fontWeight: 600,
              cursor: "pointer",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              gap: "6px",
            }}
          >
            <Sparkles size={14} />
            Copilot &amp; Prompt
            {isBusy && (
              <span style={{ width: "6px", height: "6px", borderRadius: "50%", background: S.cyan }} />
            )}
          </button>
        </div>
      )}

      {/* ══ EXPLORE CREATOR REMIX ATTRIBUTION (if active) ══ */}
      {remixedFromPromptId.current && (
        <div
          style={{
            background: S.surfaceLight,
            borderBottom: `1px solid ${S.panelBorder}`,
            padding: "8px 16px",
            display: "flex",
            alignItems: "center",
            justifyContent: "flex-end",
            flexWrap: "wrap",
            gap: "10px",
            flexShrink: 0,
          }}
        >
          <div style={{
            fontSize: "11px",
            color: S.primary,
            display: "flex",
            alignItems: "center",
            gap: "5px",
            background: "rgba(148, 109, 240, 0.12)",
            padding: "3px 10px",
            borderRadius: "9999px",
            border: "1px solid rgba(148, 109, 240, 0.3)",
          }}>
            <Sparkles size={12} />
            <span>Remix Royalty Split (40% Author Credit)</span>
          </div>
        </div>
      )}

      {/* ══ TWO COLUMN WORKSPACE ════════════════════════════════ */}
      <div style={{ flex: 1, display: "flex", overflow: "hidden", minHeight: 0 }}>
        {/* ── LEFT CANVAS & CONTROLS ──────────────────────────── */}
        <div style={{
          flex: 1,
          display: isMobileOrTablet ? (activeMobileTab === "canvas" ? "flex" : "none") : "flex",
          flexDirection: "column",
          borderRight: isMobileOrTablet ? "none" : `1px solid ${S.panelBorder}`,
          background: S.background,
          minWidth: 0,
          overflow: "hidden",
        }}>

          {/* Model & Aspect Ratio Toolbar */}
          <div style={{
            padding: "8px 16px",
            borderBottom: `1px solid ${S.panelBorder}`,
            background: S.surfaceLight,
            display: "flex",
            alignItems: "center",
            gap: "12px",
            flexWrap: "wrap",
            opacity: isBusy ? 0.6 : 1,
            pointerEvents: isBusy ? "none" : "auto",
            transition: "opacity 0.2s",
          }}>
            <span style={{ fontSize: "11px", fontWeight: 700, color: S.textSecondary, letterSpacing: "0.08em", textTransform: "uppercase" }}>
              Active Model
            </span>

            {/* Model Selector Pill */}
            <div style={{ position: "relative" }}>
              <button
                id="studio-model-selector"
                onClick={() => setModelOpen(!modelOpen)}
                style={{
                  display: "flex", alignItems: "center", gap: "8px",
                  padding: "5px 12px", borderRadius: "8px",
                  background: S.card, border: `1px solid ${S.cardBorder}`,
                  color: S.textPrimary, fontSize: "12px", fontWeight: 600,
                  cursor: "pointer",
                }}
              >
                <span>{model.label}</span>
                <span
                  style={{
                    fontSize: "10px",
                    padding: "1px 6px",
                    borderRadius: "4px",
                    background: model.active_mode === "paid_api" ? (S.isDark ? "rgba(16, 185, 129, 0.2)" : "rgba(5, 150, 105, 0.15)") : (S.isDark ? "rgba(148, 109, 240, 0.2)" : "rgba(79, 70, 229, 0.12)"),
                    color: model.active_mode === "paid_api" ? (S.isDark ? "#34d399" : "#047857") : (S.isDark ? S.cyan : S.primaryDark),
                    fontWeight: 700,
                  }}
                >
                  {model.active_mode === "paid_api" ? "HD Cloud" : "Local"}
                </span>
                <span style={{ fontSize: "11px", color: S.textMuted }}>{model.credit_cost || 2} Cr</span>
                <ChevronDown size={13} style={{ color: S.textSecondary }} />
              </button>

              {modelOpen && (
                <div style={{
                  position: "absolute", top: "calc(100% + 6px)", left: 0,
                  background: S.panel, border: `1px solid ${S.cardBorder}`,
                  borderRadius: "10px", padding: "6px", zIndex: 100,
                  minWidth: "260px", boxShadow: S.isDark ? "0 12px 32px rgba(0,0,0,0.7)" : "0 12px 32px rgba(15,23,42,0.15)",
                }}>
                  {availableModels.map((m) => {
                    const hasFaceLockActive = Boolean(refImage || Object.values(faceAngleSlots).some(Boolean));
                    const isFacelockSupported = m.id === "auto" || m.capabilities?.supports_facelock || m.tasks?.includes("face_lock_remix");
                    const isTaskCompatible = !hasFaceLockActive || isFacelockSupported;
                    const isSelectable = m.is_available && isTaskCompatible;

                    return (
                      <button
                        key={m.id}
                        disabled={!isSelectable}
                        onClick={() => {
                          if (!isSelectable) return;
                          setModel(m);
                          setModelOpen(false);
                        }}
                        style={{
                          width: "100%", display: "flex", alignItems: "center", justifyContent: "space-between",
                          padding: "8px 12px", borderRadius: "6px",
                          background: model.id === m.id ? (S.isDark ? "rgba(148, 109, 240,0.15)" : "rgba(148, 109, 240,0.1)") : "transparent",
                          border: model.id === m.id ? `1px solid ${S.isDark ? "rgba(148, 109, 240,0.3)" : "rgba(148, 109, 240,0.2)"}` : "1px solid transparent",
                          color: model.id === m.id ? (S.isDark ? S.cyan : S.primaryDark) : isSelectable ? S.textPrimary : S.textMuted,
                          fontSize: "12px", fontWeight: model.id === m.id ? 700 : 500,
                          cursor: isSelectable ? "pointer" : "not-allowed", textAlign: "left",
                          opacity: isSelectable ? 1 : 0.5,
                          marginBottom: "2px",
                        }}
                      >
                        <div style={{ display: "flex", flexDirection: "column", gap: "2px" }}>
                          <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                            <span>{m.label}</span>
                            {m.id === "auto" && (
                              <span style={{ fontSize: "9px", background: S.isDark ? "rgba(245, 158, 11, 0.2)" : "rgba(217, 119, 6, 0.15)", color: S.isDark ? "#fbbf24" : "#b45309", padding: "1px 4px", borderRadius: "3px", fontWeight: 700 }}>Auto</span>
                            )}
                          </div>
                          {!isSelectable && (
                            <span style={{ fontSize: "10px", color: S.isDark ? "#f87171" : "#dc2626", fontWeight: 600 }}>
                              {!m.is_available ? "Key not active in Supabase" : "No Face-Lock support"}
                            </span>
                          )}
                        </div>
                        <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                          <span
                            style={{
                              fontSize: "9.5px",
                              padding: "1px 5px",
                              borderRadius: "4px",
                              background: m.active_mode === "paid_api" ? (S.isDark ? "rgba(16, 185, 129, 0.15)" : "rgba(5, 150, 105, 0.12)") : (S.isDark ? "rgba(148, 163, 184, 0.15)" : "rgba(100, 116, 139, 0.1)"),
                              color: m.active_mode === "paid_api" ? (S.isDark ? "#34d399" : "#047857") : (S.isDark ? S.textMuted : S.textSecondary),
                              fontWeight: 700,
                            }}
                          >
                            {m.active_mode === "paid_api" ? "HD Cloud" : "Local Engine"}
                          </span>
                          <span style={{ fontSize: "11px", fontWeight: 700, color: S.textSecondary }}>{m.credit_cost || 2} Cr</span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            <div style={{ width: "1px", height: "18px", background: S.panelBorder }} />

            {/* Aspect Ratio Buttons */}
            {RATIOS.map((r) => (
              <button
                key={r.id}
                id={`ratio-${r.id.replace(":", "-")}`}
                onClick={() => setRatio(r)}
                style={{
                  padding: "5px 12px",
                  borderRadius: "8px",
                  border: ratio.id === r.id ? `1px solid ${S.primary}` : `1px solid ${S.cardBorder}`,
                  background: ratio.id === r.id ? S.primary : "transparent",
                  color: ratio.id === r.id ? "#ffffff" : S.textSecondary,
                  cursor: "pointer",
                  transition: "all 0.2s ease",
                }}
              >
                {r.label}
              </button>
            ))}

            <div style={{ width: "1px", height: "18px", background: S.panelBorder }} />

            {/* Reference Image & Vision Scanner Bar */}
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

            {!refImage ? (
              <button
                onClick={() => fileInputRef.current?.click()}
                disabled={isBusy}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "6px",
                  padding: "5px 12px",
                  borderRadius: "8px",
                  border: `1px dashed ${S.cardBorder}`,
                  background: "transparent",
                  color: S.textSecondary,
                  fontSize: "11px",
                  cursor: isBusy ? "not-allowed" : "pointer",
                }}
              >
                <Camera size={13} />
                <span>+ Ref / Face</span>
              </button>
            ) : (
              <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: "6px",
                    padding: "3px 8px",
                    borderRadius: "8px",
                    background: "rgba(148, 109, 240, 0.15)",
                    border: `1px solid ${S.primary}`,
                    color: S.textPrimary,
                    fontSize: "11px",
                  }}
                >
                  <img
                    src={refImage}
                    alt="Ref"
                    style={{ width: "16px", height: "16px", borderRadius: "50%", objectFit: "cover" }}
                  />
                  <span>Ref Active</span>
                  <button
                    onClick={() => {
                      setRefImage(null);
                      setIsFaceLockActive(false);
                    }}
                    style={{ background: "transparent", border: "none", color: S.textMuted, cursor: "pointer", fontSize: "11px" }}
                  >
                    ✕
                  </button>
                </div>

                {/* 1-Tap Aesthetic Vision Scanner */}
                <button
                  onClick={handleScanAesthetic}
                  disabled={isScanningVision || isBusy}
                  title="Reverse-engineer aesthetic concepts & camera optics via Gemini Vision"
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: "4px",
                    padding: "4px 10px",
                    borderRadius: "8px",
                    background: isScanningVision ? "rgba(243, 177, 120, 0.2)" : "rgba(255, 255, 255, 0.05)",
                    border: `1px solid ${S.cyan}`,
                    color: S.cyan,
                    fontSize: "11px",
                    fontWeight: 600,
                    cursor: isScanningVision ? "not-allowed" : "pointer",
                  }}
                >
                  <Sparkles size={12} />
                  <span>{isScanningVision ? "Scanning..." : "Scan Aesthetic"}</span>
                </button>
              </div>
            )}
          </div>

          {/* Canvas with Live Progress Card & Image Display */}
          <div style={{
            flex: 1,
            background: S.isDark ? "#080c14" : S.surfaceLight,
            position: "relative",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            overflow: "hidden",
            padding: "20px",
          }}>
            {/* Live Generation Orb */}
            {generating && (
              <GenerationOrb
                progressPercent={progressPercent}
                message={progressMessage || "Creating your artwork..."}
              />
            )}

            {/* Error Card with Actionable Recovery */}
            {generationError && !generating && (
              <div style={{
                position: "absolute",
                top: "20px",
                left: "20px",
                right: "20px",
                padding: "12px 16px",
                borderRadius: "10px",
                background: "rgba(239, 68, 68, 0.15)",
                border: "1px solid rgba(239, 68, 68, 0.4)",
                color: "#fca5a5",
                fontSize: "12px",
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                gap: "12px",
                zIndex: 15,
                boxShadow: "0 8px 24px rgba(0,0,0,0.5)",
              }}>
                <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                  <AlertCircle size={16} style={{ color: "#ef4444", flexShrink: 0 }} />
                  <span>{generationError}</span>
                </div>
                <div style={{ display: "flex", alignItems: "center", gap: "8px", flexShrink: 0 }}>
                  {generationError.toLowerCase().includes("credit") ? (
                    <button
                      onClick={() => router.push("/wallet")}
                      style={{
                        padding: "5px 12px",
                        borderRadius: "6px",
                        background: S.primary,
                        color: "#fff",
                        border: "none",
                        fontWeight: 700,
                        cursor: "pointer",
                        fontSize: "11px",
                      }}
                    >
                      Top Up Wallet
                    </button>
                  ) : generationError.toLowerCase().includes("unavailable") ? (
                    <button
                      onClick={() => {
                        const autoModel = availableModels.find((m) => m.id === "auto") || FALLBACK_AI_MODELS[0];
                        setModel(autoModel);
                        setGenerationError(null);
                        executeGenerate(lastGeneratedPrompt || promptRecipe);
                      }}
                      style={{
                        padding: "5px 12px",
                        borderRadius: "6px",
                        background: S.primary,
                        color: "#fff",
                        border: "none",
                        fontWeight: 700,
                        cursor: "pointer",
                        fontSize: "11px",
                      }}
                    >
                      Switch to Auto &amp; Retry
                    </button>
                  ) : (
                    <button
                      onClick={() => executeGenerate(lastGeneratedPrompt || promptRecipe)}
                      style={{
                        padding: "5px 12px",
                        borderRadius: "6px",
                        background: "#ef4444",
                        color: "#fff",
                        border: "none",
                        fontWeight: 700,
                        cursor: "pointer",
                        fontSize: "11px",
                      }}
                    >
                      Retry
                    </button>
                  )}
                </div>
              </div>
            )}

            {/* Rendered Artwork Image */}
            <div
              style={{
                position: "relative",
                aspectRatio: ASPECT_DIMENSIONS[ratio.id].cssRatio,
                maxWidth: "100%",
                maxHeight: "calc(100vh - 180px)",
                width: ratio.id === "16:9" ? "min(960px, 100%)" : ratio.id === "9:16" ? "min(500px, 100%)" : ratio.id === "4:5" ? "min(580px, 100%)" : "min(700px, 100%)",
                display: generating ? "none" : "flex",
                alignItems: "center",
                justifyContent: "center",
                borderRadius: "16px",
                overflow: "hidden",
                boxShadow: "0 24px 60px rgba(0,0,0,0.85)",
                border: `1px solid ${S.cardBorder}`,
                transition: "all 0.35s cubic-bezier(0.4, 0, 0.2, 1)",
                background: S.isDark ? "#080c14" : S.surfaceLight,
              }}
            >
              {!currentImage || imageLoadError ? (
                <div
                  style={{
                    width: "100%",
                    height: "100%",
                    display: "flex",
                    flexDirection: "column",
                    alignItems: "center",
                    justifyContent: "center",
                    gap: "10px",
                    padding: "24px",
                    textAlign: "center",
                    color: S.textMuted,
                  }}
                >
                  <Sparkles size={28} style={{ color: S.primary, opacity: 0.7 }} />
                  <p style={{ margin: 0, fontSize: "13px", fontWeight: 600, color: S.textSecondary }}>
                    {imageLoadError ? "Preview unavailable" : "Ready to generate your artwork"}
                  </p>
                  <p style={{ margin: 0, fontSize: "12px", color: S.textMuted }}>
                    {imageLoadError
                      ? "Click Generate Artwork to retry."
                      : "Enter or refine your prompt on the right and click Generate."}
                  </p>
                </div>
              ) : (
                <img
                  src={currentImage}
                  alt="Generated artwork"
                  onLoad={() => {
                    setImageLoading(false);
                    setImageLoadError(false);
                  }}
                  onError={() => {
                    setImageLoadError(true);
                    setImageLoading(false);
                  }}
                  style={{
                    width: "100%",
                    height: "100%",
                    objectFit: "cover",
                    display: "block",
                    transition: "opacity 0.2s ease",
                  }}
                />
              )}

              {/* Active Aspect Ratio & Resolution Badge */}
              <div
                style={{
                  position: "absolute",
                  bottom: "12px",
                  right: "12px",
                  padding: "4px 10px",
                  borderRadius: "8px",
                  background: "rgba(11, 11, 15, 0.75)",
                  backdropFilter: "blur(8px)",
                  border: "1px solid rgba(255, 255, 255, 0.12)",
                  color: S.textSecondary,
                  fontSize: "11px",
                  fontWeight: 600,
                  letterSpacing: "0.5px",
                  display: "flex",
                  alignItems: "center",
                  gap: "6px",
                  pointerEvents: "none",
                }}
              >
                <span style={{ color: S.cyan }}>{ratio.label}</span>
                <span style={{ color: S.textMuted }}>•</span>
                <span>{ASPECT_DIMENSIONS[ratio.id].width}×{ASPECT_DIMENSIONS[ratio.id].height}</span>
              </div>
            </div>
          </div>

          {/* Action Row Under Canvas (Download 4K, Save, Publish) */}
          <div style={{
            padding: "10px 16px",
            borderTop: `1px solid ${S.panelBorder}`,
            background: S.panel,
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            flexWrap: "wrap",
            gap: "10px",
          }}>
            <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
              {/* Go to Library detail */}
              <button
                onClick={() => router.push("/library")}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "6px",
                  padding: "7px 12px",
                  borderRadius: "8px",
                  background: S.isDark ? "rgba(255,255,255,0.05)" : S.surfaceLight,
                  border: `1px solid ${S.cardBorder}`,
                  color: S.textPrimary,
                  fontSize: "12px",
                  fontWeight: 600,
                  cursor: "pointer",
                }}
              >
                <ImageIcon size={13} />
                Open Library
              </button>

              <button
                onClick={handleCopyPrompt}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "6px",
                  padding: "7px 12px",
                  borderRadius: "8px",
                  background: S.isDark ? "transparent" : S.surfaceLight,
                  border: `1px solid ${S.cardBorder}`,
                  color: S.textPrimary,
                  fontSize: "12px",
                  fontWeight: 600,
                  cursor: "pointer",
                }}
              >
                {copiedNotice ? <Check size={13} style={{ color: S.success }} /> : <Copy size={13} />}
                {copiedNotice ? "Copied!" : "Copy Prompt"}
              </button>
            </div>

            <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
              <button
                onClick={handleSavePrivate}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "6px",
                  padding: "7px 14px",
                  borderRadius: "8px",
                  background: saveNotice ? (S.isDark ? "rgba(16,185,129,0.15)" : "rgba(5,150,105,0.12)") : (S.isDark ? "transparent" : S.surfaceLight),
                  border: `1px solid ${saveNotice ? S.success : S.cardBorder}`,
                  color: saveNotice ? S.success : S.textPrimary,
                  fontSize: "12px",
                  fontWeight: 600,
                  cursor: "pointer",
                }}
              >
                {saveNotice ? <Check size={13} /> : <Bookmark size={13} />}
                {saveNotice ? "Saved to Cloud" : "Save to Cloud (Free)"}
              </button>

              <button
                onClick={handlePublishPublic}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "6px",
                  padding: "7px 14px",
                  borderRadius: "8px",
                  background: publishNotice ? "rgba(148, 109, 240,0.2)" : S.primary,
                  border: "none",
                  color: "#ffffff",
                  fontSize: "12px",
                  fontWeight: 700,
                  cursor: "pointer",
                }}
              >
                {publishNotice ? <Check size={13} /> : <Globe size={13} />}
                {publishNotice ? "Published to Explore!" : "+ Publish (Earn Royalties)"}
              </button>
            </div>
          </div>
        </div>

        {/* ── DRAGGABLE RESIZER HANDLE ────────────────────────── */}
        {!isMobileOrTablet && (
          <div
            onMouseDown={startResizing}
            style={{
              width: "6px",
              cursor: "col-resize",
              background: isResizing ? S.primary : "transparent",
              transition: "background 0.15s",
              zIndex: 30,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <div style={{ width: "2px", height: "32px", borderRadius: "1px", background: "rgba(255,255,255,0.2)" }} />
          </div>
        )}

        {/* ══ RIGHT PANEL: PROMPT COPILOT & ARMING CONTROLS ═════ */}
        <div
          style={{
            width: isMobileOrTablet ? "100%" : `${panelWidth}px`,
            minWidth: isMobileOrTablet ? "100%" : "300px",
            maxWidth: isMobileOrTablet ? "100%" : "800px",
            display: isMobileOrTablet ? (activeMobileTab === "assistant" ? "flex" : "none") : "flex",
            flexDirection: "column",
            background: S.panel,
            height: "100%",
            borderLeft: isMobileOrTablet ? "none" : `1px solid ${S.panelBorder}`,
            overflow: "hidden",
          }}
        >
          {/* Header */}
          <div style={{
            padding: "12px 16px",
            borderBottom: `1px solid ${S.panelBorder}`,
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            flexShrink: 0,
          }}>
            <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
              <Sparkles size={16} style={{ color: S.cyan }} />
              <span style={{ fontSize: "13px", fontWeight: 700, color: S.textPrimary }}>
                Prompt Chat Copilot
              </span>
            </div>

            {/* Engine Selector Dropdown */}
            <div style={{ position: "relative" }}>
              <button
                onClick={() => setEngineOpen(!engineOpen)}
                style={{
                  background: "rgba(255,255,255,0.05)",
                  border: `1px solid ${S.cardBorder}`,
                  borderRadius: "6px",
                  padding: "4px 8px",
                  color: S.textSecondary,
                  fontSize: "11px",
                  fontWeight: 600,
                  display: "flex",
                  alignItems: "center",
                  gap: "4px",
                  cursor: "pointer",
                }}
              >
                <span>{selectedEngine.toUpperCase()}</span>
                <ChevronDown size={11} />
              </button>
              {engineOpen && (
                <div style={{
                  position: "absolute", top: "calc(100% + 4px)", right: 0,
                  background: S.panel, border: `1px solid ${S.cardBorder}`,
                  borderRadius: "8px", padding: "4px", zIndex: 100, minWidth: "180px",
                  boxShadow: "0 8px 24px rgba(0,0,0,0.8)",
                }}>
                  {llmEngines.map((eng) => (
                    <button
                      key={eng.id}
                      onClick={() => { setSelectedEngine(eng.id); setEngineOpen(false); }}
                      style={{
                        width: "100%", padding: "6px 10px", borderRadius: "4px",
                        background: selectedEngine === eng.id ? "rgba(148, 109, 240,0.2)" : "transparent",
                        border: "none", color: selectedEngine === eng.id ? S.cyan : S.textPrimary,
                        fontSize: "11px", textAlign: "left", cursor: "pointer",
                        display: "flex", alignItems: "center", justifyContent: "space-between",
                      }}
                    >
                      <span>{eng.label}</span>
                      {eng.id === llmConfig.active_provider && (
                        <span style={{ fontSize: "9px", color: S.success, fontWeight: 700 }}>ACTIVE</span>
                      )}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Conversation Stream */}
          <div style={{
            flex: 1,
            overflowY: "auto",
            padding: "14px 16px",
            display: "flex",
            flexDirection: "column",
            gap: "10px",
            minHeight: "120px",
          }}>
            {chatMessages.map((msg) => (
              <div
                key={msg.id}
                style={{
                  display: "flex",
                  flexDirection: "column",
                  alignItems: msg.role === "user" ? "flex-end" : "flex-start",
                  gap: "3px",
                }}
              >
                <div style={{
                  maxWidth: "92%",
                  padding: "9px 13px",
                  borderRadius: msg.role === "user" ? "14px 14px 2px 14px" : "14px 14px 14px 2px",
                  background: msg.role === "user" ? (S.isDark ? "#161616" : S.surfaceLight) : (S.isDark ? "rgba(232, 125, 179, 0.05)" : "rgba(148, 109, 240, 0.06)"),
                  border: msg.role === "user" ? `1px solid ${S.borderLight}` : "1px solid rgba(232, 125, 179, 0.2)",
                  fontSize: "12px",
                  lineHeight: "1.5",
                  color: S.textPrimary,
                }}>
                  {msg.content}

                  {/* Visual Director Chips if message has structured metadata */}
                  {msg.structuredMetadata && (
                    <div style={{
                      marginTop: "8px",
                      paddingTop: "8px",
                      borderTop: "1px solid rgba(255,255,255,0.08)",
                      display: "flex",
                      flexDirection: "column",
                      gap: "5px",
                    }}>
                      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                        <span style={{ fontSize: "10px", fontWeight: 700, color: S.cyan, textTransform: "uppercase", letterSpacing: "0.04em" }}>
                          Visual Director Breakdown
                        </span>
                        <button
                          onClick={() => {
                            if (msg.structuredMetadata) setStructuredMetadata(msg.structuredMetadata);
                            setIsInspectorOpen(true);
                          }}
                          style={{
                            background: "none",
                            border: "none",
                            color: "#946DF0",
                            fontSize: "10px",
                            cursor: "pointer",
                            display: "flex",
                            alignItems: "center",
                            gap: "3px",
                            padding: 0,
                          }}
                        >
                          <ScanSearch size={10} />
                          <span>Inspect</span>
                        </button>
                      </div>
                      <div style={{ display: "flex", flexWrap: "wrap", gap: "4px" }}>
                        {msg.structuredMetadata.subject && (
                          <span style={{ fontSize: "10px", padding: "2px 6px", borderRadius: "4px", background: S.isDark ? "rgba(148, 109, 240,0.12)" : "rgba(148, 109, 240,0.1)", color: S.isDark ? "#c7d2fe" : "#3730a3", fontWeight: 700 }}>
                            👤 {msg.structuredMetadata.subject.length > 28 ? msg.structuredMetadata.subject.slice(0, 28) + "..." : msg.structuredMetadata.subject}
                          </span>
                        )}
                        {msg.structuredMetadata.lighting && (
                          <span style={{ fontSize: "10px", padding: "2px 6px", borderRadius: "4px", background: S.isDark ? "rgba(245,158,11,0.12)" : "rgba(217,119,6,0.12)", color: S.isDark ? "#fde68a" : "#92400e", fontWeight: 700 }}>
                            💡 {msg.structuredMetadata.lighting.length > 22 ? msg.structuredMetadata.lighting.slice(0, 22) + "..." : msg.structuredMetadata.lighting}
                          </span>
                        )}
                        {msg.structuredMetadata.camera_optics && (
                          <span style={{ fontSize: "10px", padding: "2px 6px", borderRadius: "4px", background: S.isDark ? "rgba(16,185,129,0.12)" : "rgba(5,150,105,0.12)", color: S.isDark ? "#a7f3d0" : "#065f46", fontWeight: 700 }}>
                            📷 {msg.structuredMetadata.camera_optics.length > 20 ? msg.structuredMetadata.camera_optics.slice(0, 20) + "..." : msg.structuredMetadata.camera_optics}
                          </span>
                        )}
                      </div>
                    </div>
                  )}

                  {/* Diff Badges if returned by Delta compiler */}
                  {msg.diff && (
                    <div style={{ display: "flex", flexWrap: "wrap", gap: "4px", marginTop: "6px" }}>
                      {msg.diff.added?.map((tag, idx) => (
                        <span key={idx} style={{ fontSize: "10px", background: "rgba(16,185,129,0.18)", color: S.success, padding: "2px 6px", borderRadius: "4px", fontWeight: 700 }}>
                          + {tag}
                        </span>
                      ))}
                      {msg.diff.removed?.map((tag, idx) => (
                        <span key={idx} style={{ fontSize: "10px", background: "rgba(239,68,68,0.18)", color: S.error, padding: "2px 6px", borderRadius: "4px", fontWeight: 700 }}>
                          - {tag}
                        </span>
                      ))}
                    </div>
                  )}

                  {/* Suggested Chips */}
                  {msg.suggestedChips && msg.suggestedChips.length > 0 && (
                    <div style={{ display: "flex", flexWrap: "wrap", gap: "5px", marginTop: "8px" }}>
                      {msg.suggestedChips.map((chip, idx) => (
                        <button
                          key={idx}
                          disabled={isBusy}
                          onClick={() => handleChatDeltaSubmit(chip)}
                          style={{
                            fontSize: "10px",
                            padding: "3px 8px",
                            borderRadius: "9999px",
                            background: S.isDark ? "rgba(148, 109, 240,0.18)" : "rgba(148, 109, 240,0.1)",
                            border: S.isDark ? "1px solid rgba(148, 109, 240,0.35)" : "1px solid rgba(148, 109, 240,0.25)",
                            color: S.isDark ? "#c7d2fe" : S.primaryDark,
                            cursor: isBusy ? "not-allowed" : "pointer",
                            fontWeight: 700,
                          }}
                        >
                          + {chip}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
                <span style={{ fontSize: "10px", color: S.textMuted }}>
                  {msg.role === "user" ? "You" : "Copilot"} · {msg.timestamp}
                </span>
              </div>
            ))}
            <div ref={chatEndRef} />
          </div>

          {/* ── BOTTOM CONTROLS & RECIPE INPUT ── */}
          <div style={{ flexShrink: 0, borderTop: `1px solid ${S.panelBorder}`, background: S.panel }}>
            {/* Studio Dropdowns Toolbar: Style Preset, Aspect Ratio & Frame, Style Boosters */}
            <div
              style={{
                padding: "10px 16px 8px",
                display: "flex",
                alignItems: "center",
                gap: "8px",
                flexWrap: "wrap",
                borderBottom: "1px solid rgba(255, 255, 255, 0.05)",
              }}
            >
              {/* 1. Artistic Style Preset Dropdown */}
              <ArtisticPresetDropdown
                selectedPresetId={selectedArtisticPreset.id}
                onSelectPreset={setSelectedArtisticPreset}
                disabled={isBusy}
              />

              {/* 2. Aspect Ratio & Frame Dropdown */}
              <AspectRatioDropdown
                selectedRatioId={ratio.id}
                onSelectRatio={handleRatioSelect}
                disabled={isBusy}
              />

              {/* 3. Style Boosters Dropdown */}
              <StyleBoostersDropdown
                activeBoosters={STYLE_BOOSTERS.map((b) => b.label).filter((label) =>
                  promptRecipe.toLowerCase().includes(label.toLowerCase())
                )}
                onToggleBooster={toggleBooster}
                onClearBoosters={() => {
                  let cleaned = promptRecipe;
                  STYLE_BOOSTERS.forEach((b) => {
                    const esc = b.label.replace(/[-/\^+?.()|[\]{}]/g, "\$&");
                    cleaned = cleaned.replace(new RegExp(`\\s*,?\\s*${esc}`, "gi"), "");
                    cleaned = cleaned.replace(new RegExp(`${esc}\\s*,?\\s*`, "gi"), "");
                  });
                  setPromptRecipe(cleaned.trim());
                }}
                disabled={isBusy}
              />
            </div>

            {/* Interactive Prompt Recipe Box */}
            <div style={{ padding: "8px 16px 10px" }}>
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "5px" }}>
                <span style={{ fontSize: "11px", fontWeight: 700, color: S.textSecondary, textTransform: "uppercase" }}>
                  Prompt Recipe
                </span>
                <span style={{ fontSize: "10px", color: S.textMuted }}>
                  {promptRecipe.length}/4000
                </span>
              </div>

              <textarea
                id="studio-prompt-recipe"
                value={promptRecipe}
                disabled={isBusy}
                onChange={(e) => setPromptRecipe(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey) {
                    e.preventDefault();
                    if (promptRecipe.trim() && !isBusy) {
                      handleChatDeltaSubmit(promptRecipe);
                    }
                  }
                }}
                rows={3}
                placeholder={isBusy ? "Synthesis in progress..." : "Type instructions or concept (press Enter to send to Copilot)..."}
                style={{
                  width: "100%",
                  background: isBusy ? (S.isDark ? "#0a0e18" : S.surfaceLight) : S.card,
                  border: `1px solid ${isBusy ? S.cardBorder : S.cardBorder}`,
                  borderRadius: "8px",
                  padding: "8px 10px",
                  color: isBusy ? S.textMuted : S.textPrimary,
                  fontSize: "12.5px",
                  lineHeight: "1.4",
                  resize: "none",
                  outline: "none",
                  boxSizing: "border-box",
                  minHeight: "64px",
                  opacity: isBusy ? 0.6 : 1,
                }}
              />

              {/* ✨ Option A: "AI Master Formula Armed" Indicator Pill */}
              {armedMasterFormula && (
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    padding: "6px 12px",
                    borderRadius: "8px",
                    background: S.isDark ? "rgba(148, 109, 240, 0.15)" : "rgba(148, 109, 240, 0.08)",
                    border: `1px solid ${S.primary}`,
                    marginTop: "6px",
                    fontSize: "11px",
                    color: S.isDark ? "#c7d2fe" : S.primaryDark,
                    fontWeight: 700,
                  }}
                >
                  <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                    <Sparkles size={12} style={{ color: S.cyan }} />
                    <span>AI Master Formula Armed • Ready for FLUX</span>
                  </div>
                  <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                    <button
                      onClick={() => setIsInspectorOpen(true)}
                      style={{
                        background: S.isDark ? "rgba(148, 109, 240, 0.3)" : "rgba(148, 109, 240, 0.18)",
                        border: "none",
                        borderRadius: "4px",
                        padding: "2px 6px",
                        color: S.isDark ? "#ffffff" : S.primaryDark,
                        cursor: "pointer",
                        fontSize: "10.5px",
                        fontWeight: 700,
                        display: "flex",
                        alignItems: "center",
                        gap: "3px",
                      }}
                    >
                      <ScanSearch size={11} />
                      <span>Inspect</span>
                    </button>
                    <button
                      onClick={() => {
                        setArmedMasterFormula(null);
                        setStructuredMetadata(null);
                      }}
                      title="Disarm Master Formula and return to clean prompt"
                      style={{
                        background: "transparent",
                        border: "none",
                        color: S.textMuted,
                        cursor: "pointer",
                        fontSize: "12px",
                      }}
                    >
                      ✕
                    </button>
                  </div>
                </div>
              )}

              {/* Visual Director Chips Breakdown */}
              {structuredMetadata && (
                <div
                  style={{
                    marginTop: "6px",
                    padding: "7px 10px",
                    borderRadius: "8px",
                    background: S.surfaceLight,
                    border: `1px solid ${S.borderLight}`,
                    display: "flex",
                    flexDirection: "column",
                    gap: "5px",
                  }}
                >
                  <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                    <span style={{ fontSize: "10px", fontWeight: 700, color: S.cyan, letterSpacing: "0.04em", textTransform: "uppercase" }}>
                      Visual Director Breakdown
                    </span>
                    <button
                      onClick={() => setIsInspectorOpen(true)}
                      style={{
                        background: "none",
                        border: "none",
                        color: S.isDark ? "#E87DB3" : S.primaryDark,
                        fontSize: "10px",
                        fontWeight: 700,
                        cursor: "pointer",
                        display: "flex",
                        alignItems: "center",
                        gap: "3px",
                        padding: 0,
                      }}
                    >
                      <ScanSearch size={10} />
                      <span>Inspector</span>
                    </button>
                  </div>
                  <div style={{ display: "flex", flexWrap: "wrap", gap: "4px" }}>
                    {structuredMetadata.lighting && (
                      <span
                        style={{
                          padding: "2px 7px",
                          borderRadius: "4px",
                          background: S.isDark ? "rgba(245, 158, 11, 0.1)" : "rgba(217, 119, 6, 0.1)",
                          border: S.isDark ? "1px solid rgba(245, 158, 11, 0.25)" : "1px solid rgba(217, 119, 6, 0.2)",
                          color: S.isDark ? "#fde68a" : "#92400e",
                          fontSize: "10px",
                          fontWeight: 700,
                        }}
                        title={structuredMetadata.lighting}
                      >
                        💡 {structuredMetadata.lighting.length > 25 ? structuredMetadata.lighting.slice(0, 25) + '...' : structuredMetadata.lighting}
                      </span>
                    )}
                    {structuredMetadata.camera_optics && (
                      <span
                        style={{
                          padding: "2px 7px",
                          borderRadius: "4px",
                          background: S.isDark ? "rgba(232, 125, 179, 0.1)" : "rgba(2, 132, 199, 0.1)",
                          border: S.isDark ? "1px solid rgba(232, 125, 179, 0.25)" : "1px solid rgba(2, 132, 199, 0.2)",
                          color: S.isDark ? "#7dd3fc" : "#0369a1",
                          fontSize: "10px",
                          fontWeight: 700,
                        }}
                        title={structuredMetadata.camera_optics}
                      >
                        📷 {structuredMetadata.camera_optics.length > 22 ? structuredMetadata.camera_optics.slice(0, 22) + '...' : structuredMetadata.camera_optics}
                      </span>
                    )}
                    {structuredMetadata.art_style && (
                      <span
                        style={{
                          padding: "2px 7px",
                          borderRadius: "4px",
                          background: S.isDark ? "rgba(244, 114, 182, 0.1)" : "rgba(190, 24, 93, 0.1)",
                          border: S.isDark ? "1px solid rgba(244, 114, 182, 0.25)" : "1px solid rgba(190, 24, 93, 0.2)",
                          color: S.isDark ? "#f472b6" : "#9d174d",
                          fontSize: "10px",
                          fontWeight: 700,
                        }}
                        title={structuredMetadata.art_style}
                      >
                        🎨 {structuredMetadata.art_style.length > 20 ? structuredMetadata.art_style.slice(0, 20) + '...' : structuredMetadata.art_style}
                      </span>
                    )}
                  </div>
                </div>
              )}

              {/* Action Toolbar under Box */}
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginTop: "8px", gap: "6px" }}>
                <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                  <button
                    id="btn-open-copilot-modal"
                    disabled={isBusy}
                    onClick={() => setIsCopilotModalOpen(true)}
                    title="Open Prompt Copilot (Conversational Refinement Mode)"
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: "5px",
                      padding: "6px 12px",
                      borderRadius: "8px",
                      background: S.isDark ? "rgba(16, 185, 129, 0.15)" : "rgba(5, 150, 105, 0.12)",
                      border: S.isDark ? "1px solid rgba(16, 185, 129, 0.35)" : "1px solid rgba(5, 150, 105, 0.3)",
                      color: S.isDark ? "#6ee7b7" : "#047857",
                      fontSize: "11px",
                      fontWeight: 700,
                      cursor: isBusy ? "not-allowed" : "pointer",
                      transition: "all 0.15s",
                    }}
                  >
                    <Sparkles size={12} />
                    <span>Copilot ✨</span>
                  </button>

                  {/* Conditional Prompt Enhancement Toggle */}
                  {!remixedFromPromptId.current && (
                    <button
                      id="btn-toggle-auto-enhance"
                      disabled={isBusy}
                      onClick={() => setEnhancePromptToggle(!enhancePromptToggle)}
                      title="Automatically enhance custom prompt with text LLM during generation"
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: "5px",
                        padding: "6px 10px",
                        borderRadius: "8px",
                        background: enhancePromptToggle ? (S.isDark ? "rgba(148, 109, 240, 0.25)" : "rgba(148, 109, 240, 0.15)") : (S.isDark ? "rgba(255, 255, 255, 0.05)" : S.surface),
                        border: enhancePromptToggle ? `1px solid ${S.primary}` : `1px solid ${S.cardBorder}`,
                        color: enhancePromptToggle ? (S.isDark ? "#ffffff" : S.primaryDark) : S.textPrimary,
                        fontSize: "11px",
                        fontWeight: 700,
                        cursor: isBusy ? "not-allowed" : "pointer",
                      }}
                    >
                      <Sparkles size={11} style={{ color: enhancePromptToggle ? S.cyan : S.textMuted }} />
                      <span>{enhancePromptToggle ? "Auto-Enhance: ON" : "Auto-Enhance: OFF"}</span>
                    </button>
                  )}

                  <button
                    id="btn-enhance-prompt"
                    disabled={isBusy}
                    onClick={handleEnhance}
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: "6px",
                      padding: "6px 12px",
                      borderRadius: "8px",
                      background: S.isDark ? "rgba(232, 125, 179, 0.1)" : "rgba(2, 132, 199, 0.1)",
                      border: S.isDark ? "1px solid rgba(232, 125, 179, 0.3)" : "1px solid rgba(2, 132, 199, 0.3)",
                      color: S.isDark ? S.cyan : S.cyanDark,
                      fontSize: "11px",
                      fontWeight: 700,
                      cursor: isBusy ? "not-allowed" : "pointer",
                    }}
                  >
                    <Sparkles size={12} />
                    <span>{isEnhancing ? "Enhancing..." : "✨ Enhance with Gemini"}</span>
                  </button>

                  <button
                    id="btn-open-inspector"
                    onClick={() => setIsInspectorOpen(true)}
                    title="Prompt Lifecycle & Visual Director Inspector"
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: "4px",
                      padding: "6px 10px",
                      borderRadius: "8px",
                      background: S.isDark ? "rgba(148, 109, 240, 0.12)" : "rgba(148, 109, 240, 0.08)",
                      border: S.isDark ? "1px solid rgba(148, 109, 240, 0.3)" : `1px solid ${S.borderLight}`,
                      color: S.isDark ? "#946DF0" : S.primaryDark,
                      fontSize: "11px",
                      fontWeight: 700,
                      cursor: "pointer",
                    }}
                  >
                    <ScanSearch size={12} />
                    <span>Inspector</span>
                  </button>
                </div>

                <button
                  id="btn-copilot-tweak"
                  disabled={isBusy || !promptRecipe.trim()}
                  onClick={() => handleChatDeltaSubmit(promptRecipe)}
                  title="Send instruction to Chat Copilot to modify artwork"
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: "5px",
                    padding: "6px 12px",
                    borderRadius: "8px",
                    background: S.isDark ? "rgba(148, 109, 240,0.22)" : "rgba(148, 109, 240,0.12)",
                    border: S.isDark ? "1px solid rgba(148, 109, 240,0.45)" : "1px solid rgba(148, 109, 240,0.3)",
                    color: S.isDark ? "#c7d2fe" : S.primaryDark,
                    fontSize: "11px",
                    fontWeight: 700,
                    cursor: isBusy || !promptRecipe.trim() ? "not-allowed" : "pointer",
                  }}
                >
                  <span>Send to Copilot</span>
                  <ArrowRight size={11} />
                </button>
              </div>
            </div>

            {/* Dynamic Credit Generate Button (Task Lockdown Protected) */}
            <div style={{ padding: "10px 16px 14px", borderTop: `1px solid ${S.panelBorder}`, background: S.panel }}>
              <button
                id="studio-generate-btn"
                onClick={handleGenerate}
                disabled={isBusy}
                style={{
                  width: "100%",
                  padding: "12px",
                  background: isBusy ? "#161616" : "var(--grad-ai-cosmic, linear-gradient(90deg, #946DF0 0%, #E87DB3 53.6%, #F3B178 100%))",
                  border: "none",
                  borderRadius: "38px",
                  cursor: isBusy ? "not-allowed" : "pointer",
                  color: isBusy ? S.textMuted : "#000000",
                  fontSize: "13px",
                  fontWeight: 700,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: "8px",
                  boxShadow: isBusy ? "none" : "0 0 20px rgba(232, 125, 179, 0.35)",
                  transition: "all 0.15s",
                }}
              >
                {isBusy ? (
                  <>
                    <div style={{
                      width: "14px", height: "14px", borderRadius: "50%",
                      border: `2px solid ${S.textMuted}`, borderTopColor: S.cyan,
                      animation: "spin 0.8s linear infinite",
                    }} />
                    <span>Synthesizing ({progressPercent}%)...</span>
                  </>
                ) : (
                  <>
                    <Sparkles size={15} />
                    <span>Generate Artwork ({model.credit_cost || 2} Credits)</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      </div>

      <style>{`
        @keyframes spin { to { transform: rotate(360deg); } }
      `}</style>

      {/* Visual Director & Prompt Lifecycle Inspector Modal */}
      <PromptInspectorModal
        isOpen={isInspectorOpen}
        onClose={() => setIsInspectorOpen(false)}
        rawPrompt={promptRecipe}
        compiledPrompt={armedMasterFormula || lastGeneratedPrompt || promptRecipe}
        modelUsed={llmConfig.model_mappings[selectedEngine] || selectedEngine}
        targetModel={model.label}
        complexityScore={complexityScore}
        structuredMetadata={structuredMetadata}
        negativePrompt={negativePrompt}
      />

      {/* Prompt Copilot (Conversational Refinement Mode - Mobile Parity) */}
      <PromptCopilotModal
        isOpen={isCopilotModalOpen}
        onClose={() => setIsCopilotModalOpen(false)}
        initialPrompt={promptRecipe}
        onApplyPrompt={(refined) => {
          setPromptRecipe(refined);
          setLastGeneratedPrompt(refined);
        }}
        onGenerateNow={(refined) => {
          setPromptRecipe(refined);
          setLastGeneratedPrompt(refined);
          setIsCopilotModalOpen(false);
          activeSeedRef.current = Math.floor(Math.random() * 900_000) + 100_000;
          executeGenerate(refined, { isModification: false, seed: activeSeedRef.current });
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

export default function StudioPage() {
  return (
    <Suspense fallback={<div style={{ padding: "40px", color: "#64748b" }}>Loading Studio...</div>}>
      <StudioContent />
    </Suspense>
  );
}
