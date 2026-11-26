'use client'

import React, { useState, useRef, useEffect } from "react";
import { ChevronDown, Check, Zap, X } from "lucide-react";
import { theme } from "@/lib/theme/themeGuard";
import { useTheme } from "@/context/ThemeContext";

export const STYLE_BOOSTERS = [
  { label: "Cinematic Lighting", icon: "✨", modifier: "cinematic dramatic lighting, volumetric rim light" },
  { label: "Photorealistic 8K", icon: "📸", modifier: "8k photorealistic, raw camera optics, highly detailed" },
  { label: "Cyberpunk Neon", icon: "🌆", modifier: "cyberpunk neon glow, wet reflections, synthwave palette" },
  { label: "Studio Ghibli Anime", icon: "🎨", modifier: "studio ghibli aesthetic, anime hand-painted visual" },
  { label: "Octane 3D Render", icon: "⚡", modifier: "octane 3D render, smooth raytracing, subsurface scattering" },
  { label: "Volumetric Fog", icon: "🌫️", modifier: "volumetric atmospheric fog, god rays, depth of field" },
  { label: "Unreal Engine 5", icon: "🎮", modifier: "unreal engine 5 lumen lighting, hyper-detailed textures" },
  { label: "Holographic Glow", icon: "🔮", modifier: "iridescent holographic glow, translucent crystal shards" },
];

interface Props {
  activeBoosters: string[];
  onToggleBooster: (boosterLabel: string) => void;
  onClearBoosters?: () => void;
  disabled?: boolean;
}

export default function StyleBoostersDropdown({
  activeBoosters,
  onToggleBooster,
  onClearBoosters,
  disabled = false,
}: Props) {
  const { colors: S } = useTheme();
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  const activeCount = activeBoosters.length;

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }
    if (isOpen) {
      document.addEventListener("mousedown", handleClickOutside);
    }
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [isOpen]);

  return (
    <div ref={dropdownRef} style={{ position: "relative" }}>
      <button
        type="button"
        id="btn-style-boosters-dropdown"
        disabled={disabled}
        onClick={() => setIsOpen(!isOpen)}
        title="Toggle Style Boosters"
        style={{
          display: "flex",
          alignItems: "center",
          gap: "6px",
          padding: "6px 12px",
          borderRadius: "9999px",
          background: activeCount > 0 ? (S.isDark ? "rgba(234, 179, 8, 0.12)" : "rgba(217, 119, 6, 0.12)") : S.surface,
          border: activeCount > 0 ? (S.isDark ? "1px solid rgba(234, 179, 8, 0.4)" : "1px solid rgba(217, 119, 6, 0.4)") : `1px solid ${S.borderLight}`,
          color: activeCount > 0 ? (S.isDark ? "#facc15" : "#b45309") : S.textSecondary,
          fontSize: "12px",
          fontWeight: activeCount > 0 ? 700 : 600,
          cursor: disabled ? "not-allowed" : "pointer",
          opacity: disabled ? 0.6 : 1,
          transition: "all 0.15s",
          whiteSpace: "nowrap",
        }}
        onMouseEnter={(e) => {
          if (!disabled) {
            (e.currentTarget as HTMLButtonElement).style.borderColor = S.isDark ? "#facc15" : "#b45309";
          }
        }}
        onMouseLeave={(e) => {
          if (!disabled) {
            (e.currentTarget as HTMLButtonElement).style.borderColor =
              activeCount > 0 ? (S.isDark ? "rgba(234, 179, 8, 0.4)" : "rgba(217, 119, 6, 0.4)") : S.borderLight;
          }
        }}
      >
        <Zap size={13} style={{ color: activeCount > 0 ? (S.isDark ? "#facc15" : "#b45309") : S.textMuted }} />
        <span>Boosters{activeCount > 0 ? ` (${activeCount})` : ""}</span>
        <ChevronDown
          size={13}
          style={{
            color: S.textSecondary,
            transition: "transform 0.2s",
            transform: isOpen ? "rotate(180deg)" : "none",
          }}
        />
      </button>

      {isOpen && (
        <div
          style={{
            position: "absolute",
            bottom: "calc(100% + 8px)",
            left: 0,
            background: S.surfaceElevated || S.surface,
            border: `1px solid ${S.borderLight}`,
            borderRadius: "14px",
            padding: "8px",
            zIndex: 1000,
            boxShadow: S.isDark
              ? "0 16px 40px rgba(0, 0, 0, 0.75), 0 0 0 1px rgba(234, 179, 8, 0.15)"
              : "0 16px 40px rgba(15, 23, 42, 0.15)",
            minWidth: "250px",
            backdropFilter: "blur(12px)",
          }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              padding: "4px 8px 8px",
              borderBottom: `1px solid ${S.borderLight}`,
              marginBottom: "6px",
            }}
          >
            <span style={{ fontSize: "11px", fontWeight: 700, color: S.textMuted, textTransform: "uppercase", letterSpacing: "0.06em" }}>
              Style Boosters {activeCount > 0 && `(${activeCount} Active)`}
            </span>
            {activeCount > 0 && onClearBoosters && (
              <button
                type="button"
                onClick={onClearBoosters}
                style={{
                  background: "transparent",
                  border: "none",
                  color: S.accentError,
                  fontSize: "11px",
                  fontWeight: 600,
                  cursor: "pointer",
                  display: "flex",
                  alignItems: "center",
                  gap: "3px",
                  padding: 0,
                }}
              >
                <X size={11} />
                <span>Reset</span>
              </button>
            )}
          </div>

          <div style={{ display: "flex", flexDirection: "column", gap: "3px" }}>
            {STYLE_BOOSTERS.map((booster) => {
              const isApplied = activeBoosters.includes(booster.label);

              return (
                <button
                  key={booster.label}
                  type="button"
                  onClick={() => onToggleBooster(booster.label)}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    padding: "7px 10px",
                    borderRadius: "8px",
                    background: isApplied ? "rgba(234, 179, 8, 0.12)" : "transparent",
                    border: isApplied ? "1px solid rgba(234, 179, 8, 0.3)" : "1px solid transparent",
                    cursor: "pointer",
                    textAlign: "left",
                    color: isApplied ? (S.isDark ? "#fef08a" : "#b45309") : S.textPrimary,
                    transition: "all 0.15s",
                    width: "100%",
                  }}
                  onMouseEnter={(e) => {
                    if (!isApplied) {
                      (e.currentTarget as HTMLButtonElement).style.background = S.surfaceLight;
                    }
                  }}
                  onMouseLeave={(e) => {
                    if (!isApplied) {
                      (e.currentTarget as HTMLButtonElement).style.background = "transparent";
                    }
                  }}
                >
                  <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                    <span style={{ fontSize: "14px" }}>{booster.icon}</span>
                    <span style={{ fontSize: "12.5px", fontWeight: isApplied ? 600 : 500 }}>
                      {booster.label}
                    </span>
                  </div>

                  <div
                    style={{
                      width: "16px",
                      height: "16px",
                      borderRadius: "4px",
                      border: isApplied ? "1px solid #facc15" : `1px solid ${S.borderLight}`,
                      background: isApplied ? "#facc15" : "transparent",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      color: "#000",
                    }}
                  >
                    {isApplied && <Check size={11} strokeWidth={3} />}
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

