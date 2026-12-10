'use client'

import { useState, useRef, useEffect } from "react";
import { useRouter } from "next/navigation";
import {
  Sparkles,
  ArrowUp,
  Image as ImageIcon,
  PenTool,
  Globe,
  Paperclip,
  Wand2,
  Cpu,
  ChevronDown,
} from "lucide-react";
import { saveGeneration } from "@/lib/supabase/db";
import PromptCopilotModal from "@/components/studio/PromptCopilotModal";
import { ARTISTIC_PRESETS, type ArtisticPreset } from "@/components/studio/ArtisticStylePresetBar";
import ArtisticPresetDropdown from "@/components/studio/ArtisticPresetDropdown";
import AspectRatioDropdown from "@/components/studio/AspectRatioDropdown";
import StyleBoostersDropdown, { STYLE_BOOSTERS } from "@/components/studio/StyleBoostersDropdown";
import { type AspectRatio } from "@/lib/api/generate";
import { useTheme } from "@/context/ThemeContext";

const QUICK_PROMPTS = [
  {
    icon: ImageIcon,
    label: "Create an image or sticker",
    prompt: "high quality vector sticker of a cute cybernetic red panda astronaut, holographic outline, vibrant colors",
  },
  {
    icon: Sparkles,
    label: "Surreal cosmic monolith landscape",
    prompt: "surreal cosmic landscape, glowing iridescent nebula clouds, glowing geometric obsidian monolith centered, reflections on dark water",
  },
  {
    icon: PenTool,
    label: "Cyberpunk samurai neon warrior",
    prompt: "cyberpunk warrior dark armor glowing neon eyes futuristic tokyo city night rain reflections 8k",
  },
  {
    icon: Globe,
    label: "Ghibli anime cottage on green hills",
    prompt: "storybook countryside cottage rolling green hills fluffy summer clouds studio ghibli anime aesthetic watercolor",
  },
];

const ENGINES = [
  { id: "flux", label: "Flux Schnell" },
  { id: "sdxl", label: "SDXL-Lightning" },
  { id: "turbo", label: "SDXL Turbo" },
  { id: "gemini", label: "Gemini Imagen 3" },
  { id: "chatgpt", label: "ChatGPT DALL-E 3" },
];

export default function HomePage() {
  const router = useRouter();
  const { colors } = useTheme();
  const [prompt, setPrompt] = useState("");
  const [engine, setEngine] = useState(ENGINES[0]);
  const [engineMenuOpen, setEngineMenuOpen] = useState(false);
  const [autoEnhance, setAutoEnhance] = useState(true);
  const [isCopilotOpen, setIsCopilotOpen] = useState(false);
  const [selectedPreset, setSelectedPreset] = useState<ArtisticPreset>(ARTISTIC_PRESETS[0]);
  const [selectedRatio, setSelectedRatio] = useState<AspectRatio>("1:1");
  const [activeBoosters, setActiveBoosters] = useState<string[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const engineMenuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (engineMenuRef.current && !engineMenuRef.current.contains(event.target as Node)) {
        setEngineMenuOpen(false);
      }
    }
    if (engineMenuOpen) {
      document.addEventListener("mousedown", handleClickOutside);
    }
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [engineMenuOpen]);

  const handleToggleBooster = (label: string) => {
    setActiveBoosters((prev) =>
      prev.includes(label) ? prev.filter((b) => b !== label) : [...prev, label]
    );
  };

  const handleClearBoosters = () => {
    setActiveBoosters([]);
  };

  async function handleSubmit(selectedPrompt?: string) {
    const textToUse = selectedPrompt || prompt;
    if (!textToUse.trim() || submitting) return;

    setSubmitting(true);
    const presetModifier = selectedPreset.id !== "none" ? selectedPreset.modifier : "";
    const boosterModifiers = activeBoosters
      .map((b) => STYLE_BOOSTERS.find((sb) => sb.label === b)?.modifier || b)
      .join(", ");

    let finalPrompt = textToUse.trim();
    if (presetModifier && !finalPrompt.toLowerCase().includes(presetModifier.toLowerCase())) {
      finalPrompt = `${finalPrompt}, ${presetModifier}`;
    }
    if (boosterModifiers && !finalPrompt.toLowerCase().includes(boosterModifiers.toLowerCase())) {
      finalPrompt = `${finalPrompt}, ${boosterModifiers}`;
    }

    // Seamlessly transition to Studio with prompt, engine, aspect ratio, preset, and boosters
    router.push(
      `/studio?prompt=${encodeURIComponent(finalPrompt)}&engine=${engine.id}&aspectRatio=${selectedRatio}&preset=${selectedPreset.id}&autoGen=true`
    );
  }

  return (
    <div
      style={{
        minHeight: "100%",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        padding: "clamp(20px, 4vw, 40px) clamp(14px, 3vw, 24px) 60px",
        position: "relative",
      }}
    >
      {/* Background radial glow */}
      <div
        style={{
          position: "absolute",
          top: "30%",
          left: "50%",
          transform: "translate(-50%, -50%)",
          width: "min(600px, 90vw)",
          height: "350px",
          background: "radial-gradient(ellipse, rgba(232, 125, 179, 0.05) 0%, rgba(148, 109, 240, 0.03) 50%, transparent 70%)",
          pointerEvents: "none",
        }}
      />

      {/* Center Main Content */}
      <div style={{ width: "100%", maxWidth: "720px", textAlign: "center", position: "relative", zIndex: 1 }}>
        {/* Headline matching ChatGPT style */}
        <h1
          style={{
            fontSize: "clamp(22px, 4.5vw, 36px)",
            fontWeight: 700,
            color: colors.textPrimary,
            letterSpacing: "-0.02em",
            marginBottom: "clamp(20px, 3vw, 24px)",
            fontFamily: "var(--font-outfit, Outfit, sans-serif)",
          }}
        >
          What would you like to create today?
        </h1>

        {/* Central Input Pill Bar */}
        <div
          style={{
            width: "100%",
            background: colors.surface,
            border: `1px solid ${colors.border}`,
            borderRadius: "20px",
            padding: "12px 14px 10px",
            boxShadow: colors.isDark
              ? "0 12px 40px rgba(0, 0, 0, 0.4), 0 0 0 1px rgba(232, 125, 179, 0.08)"
              : "0 12px 32px rgba(15, 23, 42, 0.08), 0 0 0 1px rgba(148, 109, 240, 0.12)",
            transition: "border-color 0.2s, box-shadow 0.2s",
            display: "flex",
            flexDirection: "column",
            gap: "10px",
          }}
        >
          {/* Text input row */}
          <div style={{ display: "flex", alignItems: "flex-start", gap: "10px" }}>
            <textarea
              id="home-prompt-input"
              rows={2}
              value={prompt}
              disabled={submitting}
              onChange={(e) => setPrompt(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  handleSubmit();
                }
              }}
              placeholder={submitting ? "Opening studio and generating artwork..." : "Ask anything or describe the artwork you want to create..."}
              style={{
                flex: 1,
                background: "transparent",
                border: "none",
                outline: "none",
                color: submitting ? colors.textMuted : colors.textPrimary,
                fontSize: "14px",
                lineHeight: "1.5",
                resize: "none",
                fontFamily: "var(--font-inter, Inter, sans-serif)",
                padding: "4px 0",
                cursor: submitting ? "not-allowed" : "text",
              }}
            />
          </div>

          {/* Row 1: Generation Settings & Parameter Tiles */}
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "8px",
              flexWrap: "wrap",
              paddingTop: "4px",
            }}
          >
            {/* 1. Engine Selector Dropdown */}
            <div ref={engineMenuRef} style={{ position: "relative" }}>
              <button
                type="button"
                id="btn-engine-dropdown"
                onClick={() => setEngineMenuOpen(!engineMenuOpen)}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "6px",
                  padding: "6px 12px",
                  borderRadius: "9999px",
                  background: colors.surfaceLight,
                  border: `1px solid ${colors.borderLight}`,
                  color: colors.textSecondary,
                  fontSize: "12px",
                  fontWeight: 600,
                  cursor: "pointer",
                  transition: "all 0.15s",
                  whiteSpace: "nowrap",
                }}
                onMouseEnter={(e) => (e.currentTarget as HTMLButtonElement).style.borderColor = colors.primary}
                onMouseLeave={(e) => (e.currentTarget as HTMLButtonElement).style.borderColor = colors.borderLight}
              >
                <Cpu size={13} style={{ color: colors.copilotAccent || colors.primary }} />
                <span>{engine.label}</span>
                <ChevronDown
                  size={13}
                  style={{
                    color: colors.textMuted,
                    transition: "transform 0.2s",
                    transform: engineMenuOpen ? "rotate(180deg)" : "none",
                  }}
                />
              </button>

              {engineMenuOpen && (
                <div
                  style={{
                    position: "absolute",
                    bottom: "calc(100% + 8px)",
                    left: 0,
                    background: colors.surfaceElevated || colors.surface,
                    border: `1px solid ${colors.border}`,
                    borderRadius: "12px",
                    overflow: "hidden",
                    zIndex: 100,
                    boxShadow: "0 10px 30px rgba(0,0,0,0.4)",
                    minWidth: "150px",
                  }}
                >
                  {ENGINES.map((e) => (
                    <button
                      key={e.id}
                      type="button"
                      onClick={() => {
                        setEngine(e);
                        setEngineMenuOpen(false);
                      }}
                      style={{
                        width: "100%",
                        textAlign: "left",
                        padding: "8px 14px",
                        background: engine.id === e.id ? `${colors.primary}22` : "transparent",
                        color: engine.id === e.id ? colors.primary : colors.textPrimary,
                        border: "none",
                        fontSize: "13px",
                        cursor: "pointer",
                      }}
                    >
                      {e.label}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* 2. Artistic Style Preset Dropdown */}
            <ArtisticPresetDropdown
              selectedPresetId={selectedPreset.id}
              onSelectPreset={setSelectedPreset}
              disabled={submitting}
            />

            {/* 3. Aspect Ratio & Frame Dropdown */}
            <AspectRatioDropdown
              selectedRatioId={selectedRatio}
              onSelectRatio={setSelectedRatio}
              disabled={submitting}
            />

            {/* 4. Style Boosters Dropdown */}
            <StyleBoostersDropdown
              activeBoosters={activeBoosters}
              onToggleBooster={handleToggleBooster}
              onClearBoosters={handleClearBoosters}
              disabled={submitting}
            />
          </div>

          {/* Row 2: Prompt AI Assistance Tools & Submit Action */}
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap: "8px",
              paddingTop: "8px",
              borderTop: "1px solid rgba(255, 255, 255, 0.05)",
            }}
          >
            {/* Left AI Tools: Auto-Enhance and Copilot */}
            <div style={{ display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap" }}>
              {/* 5. Auto-Enhance Toggle Pill */}
              <button
                type="button"
                id="btn-auto-enhance"
                onClick={() => setAutoEnhance(!autoEnhance)}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "6px",
                  padding: "6px 12px",
                  borderRadius: "9999px",
                  background: autoEnhance ? "rgba(148, 109, 240, 0.15)" : "transparent",
                  border: autoEnhance ? "1px solid rgba(148, 109, 240, 0.35)" : "1px solid #1e2533",
                  color: autoEnhance ? "#E87DB3" : "#64748b",
                  fontSize: "12px",
                  fontWeight: 600,
                  cursor: "pointer",
                  transition: "all 0.15s",
                  whiteSpace: "nowrap",
                }}
              >
                <Wand2 size={13} />
                <span>Auto-Enhance {autoEnhance ? "On" : "Off"}</span>
              </button>

              {/* 6. Prompt Copilot Button */}
              <button
                type="button"
                id="btn-prompt-copilot"
                onClick={() => setIsCopilotOpen(true)}
                title="Open Prompt Copilot (Conversational Refinement Mode)"
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "6px",
                  padding: "6px 12px",
                  borderRadius: "9999px",
                  background: "rgba(16, 185, 129, 0.12)",
                  border: "1px solid rgba(16, 185, 129, 0.3)",
                  color: "#6ee7b7",
                  fontSize: "12px",
                  fontWeight: 600,
                  cursor: "pointer",
                  transition: "all 0.15s",
                  whiteSpace: "nowrap",
                }}
              >
                <Sparkles size={13} />
                <span>Copilot ✨</span>
              </button>
            </div>

            {/* Right: Submit Arrow Button */}
            <button
              id="home-submit-btn"
              type="button"
              onClick={() => handleSubmit()}
              disabled={!prompt.trim() || submitting}
              style={{
                width: "34px",
                height: "34px",
                borderRadius: "50%",
                background: prompt.trim() && !submitting ? "var(--grad-ai-cosmic, linear-gradient(90deg, #946DF0 0%, #E87DB3 53.6%, #F3B178 100%))" : colors.surfaceLight,
                border: "none",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                cursor: prompt.trim() && !submitting ? "pointer" : "not-allowed",
                color: prompt.trim() && !submitting ? "#000000" : colors.textMuted,
                transition: "all 0.15s",
                boxShadow: prompt.trim() && !submitting ? `0 0 16px ${colors.primaryGlow || "rgba(232, 125, 179, 0.35)"}` : "none",
                flexShrink: 0,
              }}
            >
              <ArrowUp size={16} strokeWidth={2.5} />
            </button>
          </div>
        </div>

        {/* Quick Action Prompt Chips (Matching ChatGPT Screenshot) */}
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(min(260px, 100%), 1fr))",
            gap: "10px",
            marginTop: "24px",
          }}
        >
          {QUICK_PROMPTS.map((item, idx) => {
            const Icon = item.icon;
            return (
              <button
                key={idx}
                id={`chip-${idx}`}
                type="button"
                onClick={() => {
                  setPrompt(item.prompt);
                  handleSubmit(item.prompt);
                }}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "12px",
                  padding: "12px 16px",
                  borderRadius: "14px",
                  background: colors.surface,
                  border: `1px solid ${colors.borderLight}`,
                  color: colors.textSecondary,
                  fontSize: "13px",
                  textAlign: "left",
                  cursor: "pointer",
                  transition: "all 0.15s",
                }}
                onMouseEnter={(e) => {
                  (e.currentTarget as HTMLButtonElement).style.borderColor = colors.primary;
                  (e.currentTarget as HTMLButtonElement).style.background = colors.surfaceHover;
                  (e.currentTarget as HTMLButtonElement).style.transform = "translateY(-1px)";
                }}
                onMouseLeave={(e) => {
                  (e.currentTarget as HTMLButtonElement).style.borderColor = colors.borderLight;
                  (e.currentTarget as HTMLButtonElement).style.background = colors.surface;
                  (e.currentTarget as HTMLButtonElement).style.transform = "translateY(0)";
                }}
              >
                <div
                  style={{
                    width: "28px",
                    height: "28px",
                    borderRadius: "8px",
                    background: "rgba(232, 125, 179, 0.08)",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    flexShrink: 0,
                  }}
                >
                  <Icon size={14} style={{ color: "#E87DB3" }} />
                </div>
                <span style={{ fontWeight: 500, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                  {item.label}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Prompt Copilot (Conversational Refinement Mode) */}
      <PromptCopilotModal
        isOpen={isCopilotOpen}
        onClose={() => setIsCopilotOpen(false)}
        initialPrompt={prompt}
        onApplyPrompt={(refined) => {
          setPrompt(refined);
        }}
        onGenerateNow={(refined) => {
          setPrompt(refined);
          setIsCopilotOpen(false);
          const presetModifier = selectedPreset.id !== "none" ? selectedPreset.modifier : "";
          let finalPrompt = refined.trim();
          if (presetModifier && !finalPrompt.toLowerCase().includes(presetModifier.toLowerCase())) {
            finalPrompt = `${finalPrompt}, ${presetModifier}`;
          }
          router.push(
            `/studio?prompt=${encodeURIComponent(finalPrompt)}&engine=${engine.id}&aspectRatio=${selectedRatio}&preset=${selectedPreset.id}&autoGen=true`
          );
        }}
      />
    </div>
  );
}
