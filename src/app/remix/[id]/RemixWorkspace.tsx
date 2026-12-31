'use client'

import { useState, useRef, useEffect } from "react";
import {
  Wand2,
  Paperclip,
  ArrowLeft,
  Sparkles,
  Shield,
  Layers,
  Sliders,
  CheckCircle2,
  Image as ImageIcon,
} from "lucide-react";
import { saveGeneration } from "@/lib/supabase/db";
import { stripWatermark } from "@/lib/api/generate";
import { initRemixSession, sendRemixChat, dispatchGeneration, subscribeGenerationProgress, uploadReferenceDataUri } from "@/lib/api/backend-client";
import { useUser } from "@/context/UserContext";
import { useTheme } from "@/context/ThemeContext";
import { useDrawer } from "@/context/DrawerContext";
import { safeUUID } from "@/lib/utils/uuid";
import { GuestAuthGateModal, useGuestAuthGate } from "@/components/auth/GuestAuthGate";
import { toFriendlyErrorMessage } from "@/lib/utils/friendlyError";

interface ChatMsg {
  role: "ai" | "user";
  content: string;
  time: string;
}

const QUICK_MODS = [
  "+ Cyberpunk Neon",
  "+ Studio Ghibli Anime",
  "+ 3D Octane Render",
  "+ Dark Moody Cinematic",
  "+ Watercolor Dreamscape",
];

export default function RemixWorkspace({
  referenceImage,
  initialPrompt,
  remixedFromPromptId,
  onBack,
}: {
  referenceImage: string;
  initialPrompt?: string;
  remixedFromPromptId?: string;
  onBack?: () => void;
}) {
  const { colors: S } = useTheme();
  const { profile, user } = useUser();
  const { gateOpen, actionLabel, requireAuth, closeGate } = useGuestAuthGate();
  const userKey = user?.id || profile.email || "default";

  const [currentImgUrl, setCurrentImgUrl] = useState(referenceImage);
  const [imgError, setImgError] = useState(false);
  const [promptMod, setPromptMod] = useState(
    initialPrompt || "Add vibrant neon backlights, transform to cyberpunk anime aesthetic with rich iridescent highlights"
  );
  const [styleWeight, setStyleWeight] = useState(0.55);
  const [generating, setGenerating] = useState(false);
  const { setGlobalProcessing } = useDrawer();

  useEffect(() => {
    setGlobalProcessing(generating);
    return () => setGlobalProcessing(false);
  }, [generating, setGlobalProcessing]);
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [turnCount, setTurnCount] = useState(0);
  const [quickChips, setQuickChips] = useState<string[]>(QUICK_MODS);
  const [messages, setMessages] = useState<ChatMsg[]>([
    {
      role: "ai",
      content: "Reference artwork locked as composition anchor. Enter your style modifications, choose quick presets below, or ask for specific lighting and texture tweaks.",
      time: "Just now",
    },
  ]);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const sendingRef = useRef(false);

  useEffect(() => {
    if (referenceImage) {
      initRemixSession({
        anchor_image_url: referenceImage,
        source_type: "explore_card",
        style_weight: styleWeight,
      })
        .then((sess) => {
          if (sess.session_id) setSessionId(sess.session_id);
          if (sess.welcome_message) {
            setMessages([
              {
                role: "ai",
                content: sess.welcome_message,
                time: "Just now",
              },
            ]);
          }
          if (sess.suggested_chips && sess.suggested_chips.length > 0) {
            setQuickChips(sess.suggested_chips);
          }
        })
        .catch(() => {});
    }
  }, [referenceImage]);

  // Resizable Right Panel Width (Draggable Remix Assistant)
  const [panelWidth, setPanelWidth] = useState<number>(420);
  const [isResizing, setIsResizing] = useState(false);
  const isDraggingRef = useRef(false);

  useEffect(() => {
    try {
      const saved = localStorage.getItem("craftai_remix_panel_width");
      if (saved) {
        const val = parseInt(saved, 10);
        if (!isNaN(val) && val >= 320 && val <= 800) {
          setPanelWidth(val);
        }
      }
    } catch {}
  }, []);

  const [isMobileOrTablet, setIsMobileOrTablet] = useState(false);
  const [activeMobileTab, setActiveMobileTab] = useState<"canvas" | "assistant">("canvas");

  useEffect(() => {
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
      const clamped = Math.max(320, Math.min(newWidth, Math.min(800, window.innerWidth - 350)));
      setPanelWidth(clamped);
      try {
        localStorage.setItem("craftai_remix_panel_width", String(clamped));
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

  // Sync currentImgUrl when referenceImage prop changes
  useEffect(() => {
    if (referenceImage) {
      setCurrentImgUrl(referenceImage);
      setImgError(false);
    }
  }, [referenceImage]);

  // Watermark cleanup for initial or updated remix image
  useEffect(() => {
    if (currentImgUrl && currentImgUrl.includes("pollinations.ai")) {
      stripWatermark(currentImgUrl).then((clean) => {
        if (clean && clean !== currentImgUrl) setCurrentImgUrl(clean);
      });
    }
  }, []);

  async function handleSend() {
    if (!requireAuth("use Remix Lab")) return;
    if (!promptMod.trim() || generating || sendingRef.current) return;
    if (turnCount >= 5) {
      setMessages((p) => [
        ...p,
        {
          role: "ai",
          content: "5/5 turn limit reached for this remix session. Start a new remix session to continue.",
          time: "Just now",
        },
      ]);
      return;
    }
    sendingRef.current = true;
    setGenerating(true);

    const userInput = promptMod;
    const userMsg: ChatMsg = { role: "user", content: userInput, time: "Just now" };
    setMessages((p) => [...p, userMsg]);
    setPromptMod("");
    if (isMobileOrTablet) {
      setActiveMobileTab("canvas");
    }

    try {
      let refinedPrompt = userInput;
      let aiExplanation = `Remix generated with FLUX.1 engine (Style Anchor: ${Math.round(styleWeight * 100)}%).`;

      // Conversational remix chat turn with Groq / Gemini (§2.12)
      if (sessionId) {
        try {
          const chatRes = await sendRemixChat({
            session_id: sessionId,
            user_instruction: userInput,
            base_prompt: userInput,
          });
          if (typeof chatRes.turn_count === "number") {
            setTurnCount(chatRes.turn_count);
          }
          if (chatRes.refined_prompt) {
            refinedPrompt = chatRes.refined_prompt;
          }
          if (chatRes.explanation) {
            aiExplanation = chatRes.explanation;
          }
          if (chatRes.suggested_chips && chatRes.suggested_chips.length > 0) {
            setQuickChips(chatRes.suggested_chips);
          }
        } catch (chatErr: any) {
          const msg = String(chatErr?.message || "").toLowerCase();
          if (msg.includes("limit") || msg.includes("429") || msg.includes("402") || msg.includes("daily")) {
            setPromptMod(userInput);
            setMessages((p) => [
              ...p,
              {
                role: "ai",
                content: toFriendlyErrorMessage(chatErr, "Turn or daily remix limit reached. Please try again later."),
                time: "Just now",
              },
            ]);
            setGenerating(false);
            return;
          }
        }
      }

      // Upload user reference photo if it's a data: URI or reuse https URL
      let uploadedRefUrl: string | null = null;
      if (currentImgUrl) {
        if (/^https?:\/\//i.test(currentImgUrl)) {
          uploadedRefUrl = currentImgUrl;
        } else if (currentImgUrl.startsWith("data:")) {
          try {
            uploadedRefUrl = await uploadReferenceDataUri(currentImgUrl, "remix_reference.jpg");
          } catch {
            uploadedRefUrl = null;
          }
        }
      }

      // Generate remix artwork via backend (never silently fall back to broken Pollinations URLs)
      let finalUrl = "";
      const dispatchRes = await dispatchGeneration({
        prompt: `${refinedPrompt}, style weight ${styleWeight}`,
        face_reference_urls: uploadedRefUrl ? [uploadedRefUrl] : null,
        remixed_from_prompt_id: remixedFromPromptId || null, // Auto-triggers 1.60 Credit royalty to original author (§8.3)
        model: "auto",
        width: 1024,
        height: 1024,
        idempotency_key: safeUUID(),
        enhance_prompt: false,
      });

      if (dispatchRes.direct_image_url && !dispatchRes.direct_image_url.includes("gen.pollinations.ai")) {
        finalUrl = dispatchRes.direct_image_url;
      } else if (dispatchRes.task_id && !dispatchRes.task_id.startsWith("task_")) {
        await new Promise<void>((resolve) => {
          const unsubscribe = subscribeGenerationProgress(
            dispatchRes.task_id,
            (event) => {
              if (event.output_url) finalUrl = event.output_url;
            },
            (outputUrl) => {
              if (outputUrl) finalUrl = outputUrl;
              unsubscribe();
              resolve();
            },
            () => {
              unsubscribe();
              resolve();
            }
          );
          setTimeout(() => {
            unsubscribe();
            resolve();
          }, 90000);
        });
      }

      if (!finalUrl || finalUrl.includes("gen.pollinations.ai")) {
        throw new Error("AI generation server is currently unavailable. Please try again.");
      }

      const cleanUrl = finalUrl.includes("pollinations.ai")
        ? await stripWatermark(finalUrl)
        : finalUrl;
      setImgError(false);
      setCurrentImgUrl(cleanUrl);
      setTurnCount((prev) => Math.min(5, prev + 1));
      window.dispatchEvent(new Event("craftai_wallet_updated"));

      await saveGeneration({
        prompt: `Remix: ${refinedPrompt}`,
        image_url: cleanUrl,
        model: "Flux Schnell (Remix)",
        aspect_ratio: "1:1",
        user_id: user?.id,
        user_email: profile.email,
      }, userKey);

      const aiReply: ChatMsg = {
        role: "ai",
        content: `${aiExplanation} New variation saved to your Cloud Library.`,
        time: "Just now",
      };
      setMessages((p) => [...p, aiReply]);
    } catch (err: any) {
      setPromptMod(userInput);
      setMessages((p) => [
        ...p,
        {
          role: "ai",
          content: toFriendlyErrorMessage(
            err,
            "Could not generate this remix variation right now. Your prompt was restored so you can retry."
          ),
          time: "Just now",
        },
      ]);
    } finally {
      sendingRef.current = false;
      setGenerating(false);
    }
  }

  return (
    <div style={{ height: "100%", width: "100%", background: S.background, display: "flex", flexDirection: "column", overflow: "hidden" }}>
      {/* ── Sub-header Toolbar ──────────────────────────────── */}
      <div
        style={{
          padding: "10px 20px",
          borderBottom: `1px solid ${S.borderLight}`,
          background: S.isDark ? "#080c14" : S.surface,
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: "12px",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
          {onBack && (
            <button
              type="button"
              disabled={generating}
              onClick={onBack}
              title="Back to Launchpad"
              style={{
                display: "flex",
                alignItems: "center",
                gap: "6px",
                padding: "6px 12px",
                borderRadius: "8px",
                background: S.surfaceLight,
                border: `1px solid ${S.borderLight}`,
                color: S.textSecondary,
                fontSize: "12px",
                fontWeight: 500,
                cursor: generating ? "not-allowed" : "pointer",
                opacity: generating ? 0.5 : 1,
                transition: "all 0.15s",
              }}
              onMouseEnter={(e) => (e.currentTarget as HTMLButtonElement).style.borderColor = "#E87DB3"}
              onMouseLeave={(e) => (e.currentTarget as HTMLButtonElement).style.borderColor = S.borderLight}
            >
              <ArrowLeft size={13} />
              <span>Change Reference</span>
            </button>
          )}

          <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
            <span style={{ fontSize: "11px", fontWeight: 700, color: "#64748b", letterSpacing: "0.06em", textTransform: "uppercase" }}>
              Active Mode
            </span>
            <span style={{ fontSize: "12px", color: "#946DF0", background: "rgba(148, 109, 240, 0.12)", padding: "2px 8px", borderRadius: "6px", fontWeight: 600 }}>
              Image-to-Image Remix
            </span>
            <span style={{ fontSize: "11px", color: turnCount >= 4 ? "#fb923c" : "#E87DB3", background: "rgba(232, 125, 179, 0.12)", padding: "2px 8px", borderRadius: "999px", fontWeight: 600 }}>
              {turnCount}/5 Turns
            </span>
          </div>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "6px", fontSize: "12px", color: S.textSecondary }}>
            <Sliders size={13} style={{ color: "#E87DB3" }} />
            <span>Anchor Weight: {Math.round(styleWeight * 100)}%</span>
          </div>
          <input
            type="range"
            disabled={generating}
            min="0.1"
            max="0.9"
            step="0.05"
            value={styleWeight}
            onChange={(e) => setStyleWeight(parseFloat(e.target.value))}
            style={{ width: "90px", accentColor: "#E87DB3", cursor: generating ? "not-allowed" : "pointer", opacity: generating ? 0.5 : 1 }}
          />
        </div>
      </div>

      {/* ── Mobile/Tablet View Switcher Bar ────────────────── */}
      {isMobileOrTablet && (
        <div style={{
          display: "flex",
          background: S.isDark ? "#080c14" : S.surface,
          borderBottom: `1px solid ${S.borderLight}`,
          padding: "8px 12px",
          gap: "8px",
          flexShrink: 0,
        }}>
          <button
            id="remix-mobile-tab-canvas"
            onClick={() => setActiveMobileTab("canvas")}
            style={{
              flex: 1,
              padding: "8px 12px",
              borderRadius: "8px",
              background: activeMobileTab === "canvas" ? "rgba(232, 125, 179, 0.12)" : S.surfaceLight,
              border: activeMobileTab === "canvas" ? "1px solid rgba(232, 125, 179, 0.4)" : `1px solid ${S.borderLight}`,
              color: activeMobileTab === "canvas" ? "#E87DB3" : S.textSecondary,
              fontSize: "13px",
              fontWeight: 600,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              gap: "6px",
              cursor: "pointer",
              transition: "all 0.15s",
            }}
          >
            <ImageIcon size={14} />
            Remix Artwork
          </button>
          <button
            id="remix-mobile-tab-assistant"
            onClick={() => setActiveMobileTab("assistant")}
            style={{
              flex: 1,
              padding: "8px 12px",
              borderRadius: "8px",
              background: activeMobileTab === "assistant" ? "rgba(232, 125, 179, 0.12)" : S.surfaceLight,
              border: activeMobileTab === "assistant" ? "1px solid rgba(232, 125, 179, 0.4)" : `1px solid ${S.borderLight}`,
              color: activeMobileTab === "assistant" ? "#E87DB3" : S.textSecondary,
              fontSize: "13px",
              fontWeight: 600,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              gap: "6px",
              cursor: "pointer",
              transition: "all 0.15s",
              position: "relative",
            }}
          >
            <Sparkles size={14} />
            Remix Assistant
            {generating && (
              <span style={{
                width: "6px",
                height: "6px",
                borderRadius: "50%",
                background: "#E87DB3",
                display: "inline-block",
              }} />
            )}
          </button>
        </div>
      )}

      {/* ── 2-Column Split View (With Resizable Assistant Panel) ── */}
      <div style={{ flex: 1, display: "flex", overflow: "hidden", minHeight: 0 }}>
        {/* Left: Dual / Active Artwork Canvas */}
        <div
          style={{
            flex: 1,
            display: isMobileOrTablet ? (activeMobileTab === "canvas" ? "flex" : "none") : "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            background: S.isDark ? "#070a10" : S.surfaceLight,
            borderRight: isMobileOrTablet ? "none" : `1px solid ${S.borderLight}`,
            position: "relative",
            padding: "20px",
            overflow: "hidden",
            minWidth: 0,
          }}
        >
          {generating ? (
            /* Shimmer Skeleton during remix synthesis */
            <div
              className="skeleton-shimmer"
              style={{
                width: "100%",
                maxWidth: "540px",
                aspectRatio: "1/1",
                borderRadius: "16px",
                border: "1px solid rgba(232, 125, 179, 0.25)",
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                justifyContent: "center",
                boxShadow: "0 0 32px rgba(232, 125, 179, 0.15)",
                padding: "24px",
                textAlign: "center",
              }}
            >
              <div
                style={{
                  width: "48px",
                  height: "48px",
                  borderRadius: "50%",
                  border: "3px solid #E87DB3",
                  borderTopColor: "transparent",
                  animation: "spin 0.8s linear infinite",
                  marginBottom: "16px",
                }}
              />
              <p style={{ color: "#E87DB3", fontSize: "15px", fontWeight: 700, margin: "0 0 6px" }}>
                Synthesizing Image Remix...
              </p>
              <p style={{ color: S.textSecondary, fontSize: "12px", margin: 0 }}>
                Anchor preservation active · High fidelity diffusion
              </p>
            </div>
          ) : !currentImgUrl || imgError ? (
            <div
              style={{
                width: "100%",
                maxWidth: "460px",
                aspectRatio: "1/1",
                borderRadius: "16px",
                border: `1px dashed ${S.borderLight}`,
                background: S.surface,
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                justifyContent: "center",
                gap: "10px",
                padding: "24px",
                textAlign: "center",
              }}
            >
              <ImageIcon size={32} style={{ color: S.textMuted, opacity: 0.6 }} />
              <p style={{ margin: 0, fontSize: "13px", fontWeight: 600, color: S.textSecondary }}>
                Reference image preview unavailable
              </p>
              <p style={{ margin: 0, fontSize: "12px", color: S.textMuted }}>
                Choose another image or upload a photo to remix.
              </p>
            </div>
          ) : (
            /* Rendered Remix Image */
            <div
              style={{
                position: "relative",
                maxWidth: "100%",
                maxHeight: "calc(100vh - 170px)",
                borderRadius: "16px",
                overflow: "hidden",
                boxShadow: S.isDark ? "0 20px 48px rgba(0,0,0,0.8)" : "0 20px 48px rgba(0,0,0,0.1)",
                border: `1px solid ${S.borderLight}`,
              }}
            >
              <img
                src={currentImgUrl}
                alt="Remix artwork"
                onError={() => setImgError(true)}
                onLoad={() => setImgError(false)}
                style={{
                  maxWidth: "100%",
                  maxHeight: "calc(100vh - 170px)",
                  objectFit: "contain",
                  display: "block",
                  ...(currentImgUrl.includes("pollinations.ai")
                    ? { clipPath: "inset(0 0 40px 0)", marginBottom: "-40px" }
                    : {}),
                }}
              />
              <div
                style={{
                  position: "absolute",
                  top: "14px",
                  left: "14px",
                  padding: "4px 10px",
                  borderRadius: "6px",
                  background: "rgba(0,0,0,0.8)",
                  backdropFilter: "blur(8px)",
                  border: "1px solid rgba(232, 125, 179,0.3)",
                  fontSize: "11px",
                  color: "#E87DB3",
                  fontWeight: 600,
                  display: "flex",
                  alignItems: "center",
                  gap: "5px",
                }}
              >
                <Layers size={11} />
                <span>Active Remix Canvas</span>
              </div>
            </div>
          )}

          {/* Mobile quick button to switch to assistant */}
          {isMobileOrTablet && (
            <button
              id="remix-mobile-edit-btn"
              onClick={() => setActiveMobileTab("assistant")}
              style={{
                marginTop: "16px",
                display: "flex",
                alignItems: "center",
                gap: "6px",
                padding: "8px 16px",
                background: "rgba(232, 125, 179, 0.12)",
                border: "1px solid rgba(232, 125, 179, 0.35)",
                borderRadius: "8px",
                color: "#E87DB3",
                fontSize: "13px",
                fontWeight: 600,
                cursor: "pointer",
              }}
            >
              <Sparkles size={14} />
              Open Remix Assistant &amp; Tune Prompt
            </button>
          )}
        </div>

        {/* ── DRAGGABLE RESIZE DIVIDER HANDLE ── */}
        {!isMobileOrTablet && (
          <div
            onMouseDown={startResizing}
            title="Drag to resize panel width"
            style={{
              width: "6px",
              cursor: "col-resize",
              background: isResizing ? "#E87DB3" : "transparent",
              position: "relative",
              zIndex: 30,
              transition: "background 0.15s",
              flexShrink: 0,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
            onMouseEnter={(e) => {
              if (!isResizing) (e.currentTarget as HTMLDivElement).style.background = "rgba(232, 125, 179, 0.4)";
            }}
            onMouseLeave={(e) => {
              if (!isResizing) (e.currentTarget as HTMLDivElement).style.background = "transparent";
            }}
          >
            {/* Subtle grab indicator notch */}
            <div
              style={{
                width: "2px",
                height: "36px",
                borderRadius: "1px",
                background: isResizing ? "#ffffff" : "rgba(255, 255, 255, 0.25)",
                pointerEvents: "none",
              }}
            />
          </div>
        )}

        {/* Right: Clean Conversational Remix Chat (Resizable) */}
        <div
          suppressHydrationWarning
          style={{
            width: isMobileOrTablet ? "100%" : `${panelWidth}px`,
            minWidth: isMobileOrTablet ? "100%" : "320px",
            maxWidth: isMobileOrTablet ? "100%" : "800px",
            display: isMobileOrTablet ? (activeMobileTab === "assistant" ? "flex" : "none") : "flex",
            flexDirection: "column",
            background: S.surface,
            height: "100%",
            overflow: "hidden",
            userSelect: isResizing ? "none" : "auto",
            transition: isResizing ? "none" : "width 0.05s ease-out",
          }}
        >
          {/* Header */}
          <div
            style={{
              padding: "14px 18px",
              borderBottom: `1px solid ${S.borderLight}`,
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
            }}
          >
            <div>
              <p style={{ margin: 0, fontSize: "13px", fontWeight: 700, color: S.textPrimary }}>
                Remix Assistant
              </p>
              <p style={{ margin: 0, fontSize: "11px", color: S.textMuted }}>
                Conversational prompt tuning
              </p>
            </div>
            <span style={{ fontSize: "11px", color: "#E87DB3", background: "rgba(232,125,179,0.08)", padding: "2px 8px", borderRadius: "10px" }}>
              Remix Active
            </span>
          </div>

          {/* Clean Message Stream */}
          <div
            style={{
              flex: 1,
              overflowY: "auto",
              padding: "14px 18px",
              display: "flex",
              flexDirection: "column",
              gap: "10px",
            }}
          >
            {messages.map((msg, i) => (
              <div
                key={i}
                style={{
                  display: "flex",
                  flexDirection: "column",
                  alignItems: msg.role === "user" ? "flex-end" : "flex-start",
                  gap: "3px",
                }}
              >
                <div
                  style={{
                    maxWidth: "90%",
                    padding: "9px 13px",
                    borderRadius: msg.role === "user" ? "14px 14px 2px 14px" : "14px 14px 14px 2px",
                    background: msg.role === "user" ? (S.isDark ? "#161616" : S.surfaceLight) : "rgba(232, 125, 179,0.05)",
                    border: msg.role === "user" ? `1px solid ${S.borderLight}` : "1px solid rgba(232, 125, 179,0.18)",
                    fontSize: "12px",
                    lineHeight: "1.5",
                    color: msg.role === "user" ? S.textPrimary : S.textSecondary,
                  }}
                >
                  {msg.content}
                </div>
                <span style={{ fontSize: "10px", color: S.textMuted, padding: "0 4px" }}>
                  {msg.role === "user" ? "You" : "Assistant"} · {msg.time}
                </span>
              </div>
            ))}
          </div>

          {/* Quick Modifier Chips */}
          <div style={{ padding: "8px 18px", borderTop: `1px solid ${S.borderLight}` }}>
            <p style={{ fontSize: "10px", fontWeight: 700, color: S.textMuted, textTransform: "uppercase", letterSpacing: "0.05em", margin: "0 0 6px" }}>
              Quick Modifiers
            </p>
            <div style={{ display: "flex", gap: "6px", flexWrap: "wrap" }}>
              {quickChips.map((mod) => (
                <button
                  key={mod}
                  type="button"
                  disabled={generating}
                  onClick={() => setPromptMod((prev) => `${prev}, ${mod}`)}
                  style={{
                    padding: "4px 10px",
                    borderRadius: "6px",
                    background: S.surfaceLight,
                    border: `1px solid ${S.borderLight}`,
                    color: S.textSecondary,
                    fontSize: "11px",
                    fontWeight: 500,
                    cursor: generating ? "not-allowed" : "pointer",
                    opacity: generating ? 0.5 : 1,
                    transition: "all 0.12s",
                  }}
                  onMouseEnter={(e) => {
                    (e.currentTarget as HTMLButtonElement).style.borderColor = "#E87DB3";
                    (e.currentTarget as HTMLButtonElement).style.color = S.textPrimary;
                  }}
                  onMouseLeave={(e) => {
                    (e.currentTarget as HTMLButtonElement).style.borderColor = S.borderLight;
                    (e.currentTarget as HTMLButtonElement).style.color = S.textSecondary;
                  }}
                >
                  {mod}
                </button>
              ))}
            </div>
          </div>

          {/* Prompt & Input Box */}
          <div style={{ padding: "12px 18px 16px", borderTop: `1px solid ${S.borderLight}` }}>
            <textarea
              rows={3}
              disabled={generating}
              value={promptMod}
              onChange={(e) => setPromptMod(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  handleSend();
                }
              }}
              placeholder="Describe what to change in the reference image..."
              style={{
                width: "100%",
                background: S.surfaceLight,
                border: `1px solid ${S.borderLight}`,
                borderRadius: "10px",
                padding: "10px 12px",
                color: S.textPrimary,
                fontSize: "13px",
                lineHeight: "1.5",
                resize: "none",
                outline: "none",
                boxSizing: "border-box",
                marginBottom: "10px",
                fontFamily: "var(--font-inter, Inter, sans-serif)",
              }}
            />

            <button
              onClick={handleSend}
              disabled={generating || !promptMod.trim() || turnCount >= 5}
              style={{
                width: "100%",
                padding: "12px",
                borderRadius: "10px",
                background: generating || turnCount >= 5 ? "rgba(232, 125, 179, 0.35)" : "linear-gradient(90deg, #946DF0 0%, #E87DB3 53.6%, #F3B178 100%)",
                color: generating || turnCount >= 5 ? "#ffffff" : "#000000",
                border: "none",
                fontSize: "13px",
                fontWeight: 700,
                cursor: generating || turnCount >= 5 ? "not-allowed" : "pointer",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                gap: "8px",
                boxShadow: generating || turnCount >= 5 ? "none" : "0 0 16px rgba(148, 109, 240, 0.4)",
                transition: "all 0.15s",
              }}
            >
              <Wand2 size={14} />
              <span>
                {turnCount >= 5
                  ? "5/5 Turns Reached"
                  : generating
                  ? "Generating Variation..."
                  : "Generate Remix"}
              </span>
            </button>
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
