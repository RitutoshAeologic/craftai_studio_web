'use client'

import React, { useState, useRef, useEffect } from "react";
import { ChevronDown, Check, Crop } from "lucide-react";
import { type AspectRatio } from "@/lib/api/generate";
import { ASPECT_OPTIONS, type AspectRatioOption } from "./AspectRatioFrameSelector";
import { theme } from "@/lib/theme/themeGuard";
import { useTheme } from "@/context/ThemeContext";

interface Props {
  selectedRatioId: AspectRatio;
  onSelectRatio: (ratio: AspectRatio) => void;
  disabled?: boolean;
}

export default function AspectRatioDropdown({
  selectedRatioId,
  onSelectRatio,
  disabled = false,
}: Props) {
  const { colors: S } = useTheme();
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  const currentOption =
    ASPECT_OPTIONS.find((o) => o.id === selectedRatioId) || ASPECT_OPTIONS[0];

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
        id="btn-aspect-ratio-dropdown"
        disabled={disabled}
        onClick={() => setIsOpen(!isOpen)}
        title="Choose Aspect Ratio & Frame"
        style={{
          display: "flex",
          alignItems: "center",
          gap: "6px",
          padding: "6px 12px",
          borderRadius: "9999px",
          background: S.surface,
          border: `1px solid ${S.borderLight}`,
          color: S.textSecondary,
          fontSize: "12px",
          fontWeight: 600,
          cursor: disabled ? "not-allowed" : "pointer",
          opacity: disabled ? 0.6 : 1,
          transition: "all 0.15s",
          whiteSpace: "nowrap",
        }}
        onMouseEnter={(e) => {
          if (!disabled) {
            (e.currentTarget as HTMLButtonElement).style.borderColor = S.cyan;
          }
        }}
        onMouseLeave={(e) => {
          if (!disabled) {
            (e.currentTarget as HTMLButtonElement).style.borderColor = S.borderLight;
          }
        }}
      >
        {/* Miniature frame shape preview */}
        <div
          style={{
            width: "14px",
            height: "14px",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <div
            style={{
              width: `${Math.min(14, (currentOption.iconWidth / 24) * 14)}px`,
              height: `${Math.min(14, (currentOption.iconHeight / 24) * 14)}px`,
              border: `1.5px solid ${S.cyan}`,
              borderRadius: "2px",
            }}
          />
        </div>

        <span>{currentOption.ratioLabel}</span>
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
            padding: "6px",
            zIndex: 1000,
            boxShadow: S.isDark
              ? "0 16px 40px rgba(0, 0, 0, 0.75), 0 0 0 1px rgba(232, 125, 179, 0.1)"
              : "0 16px 40px rgba(15, 23, 42, 0.15)",
            minWidth: "220px",
            backdropFilter: "blur(12px)",
          }}
        >
          <div style={{ padding: "6px 8px 4px", fontSize: "11px", fontWeight: 700, color: S.textMuted, textTransform: "uppercase", letterSpacing: "0.06em" }}>
            Aspect Ratio & Frame
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: "2px" }}>
            {ASPECT_OPTIONS.map((option) => {
              const isSelected = option.id === selectedRatioId;

              return (
                <button
                  key={option.id}
                  type="button"
                  onClick={() => {
                    onSelectRatio(option.id);
                    setIsOpen(false);
                  }}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    padding: "8px 10px",
                    borderRadius: "8px",
                    background: isSelected ? (S.isDark ? "rgba(232, 125, 179, 0.12)" : "rgba(148, 109, 240, 0.12)") : "transparent",
                    border: "none",
                    cursor: "pointer",
                    textAlign: "left",
                    color: isSelected ? (S.isDark ? S.cyan : S.primaryDark) : S.textPrimary,
                    fontWeight: isSelected ? 700 : 500,
                    transition: "all 0.15s",
                    width: "100%",
                  }}
                  onMouseEnter={(e) => {
                    if (!isSelected) {
                      (e.currentTarget as HTMLButtonElement).style.background = S.surfaceLight;
                    }
                  }}
                  onMouseLeave={(e) => {
                    if (!isSelected) {
                      (e.currentTarget as HTMLButtonElement).style.background = "transparent";
                    }
                  }}
                >
                  <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                    <div
                      style={{
                        width: "28px",
                        height: "28px",
                        borderRadius: "6px",
                        background: isSelected ? (S.isDark ? "rgba(232, 125, 179, 0.2)" : "rgba(148, 109, 240, 0.15)") : (S.isDark ? "rgba(255, 255, 255, 0.06)" : "rgba(0, 0, 0, 0.04)"),
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        flexShrink: 0,
                      }}
                    >
                      <div
                        style={{
                          width: `${Math.min(18, (option.iconWidth / 26) * 18)}px`,
                          height: `${Math.min(18, (option.iconHeight / 26) * 18)}px`,
                          border: isSelected ? `2px solid ${S.isDark ? S.cyan : S.primaryDark}` : `1.5px solid ${S.textMuted}`,
                          borderRadius: "2px",
                        }}
                      />
                    </div>
                    <div>
                      <div style={{ fontSize: "12.5px", fontWeight: isSelected ? 700 : 500, color: isSelected ? (S.isDark ? S.cyan : S.primaryDark) : S.textPrimary }}>
                        {option.ratioLabel}
                      </div>
                      <div style={{ fontSize: "11px", color: S.textMuted }}>
                        {option.subtitle} • {option.dimensions}
                      </div>
                    </div>
                  </div>

                  {isSelected && <Check size={14} style={{ color: S.isDark ? S.cyan : S.primaryDark, flexShrink: 0 }} />}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

