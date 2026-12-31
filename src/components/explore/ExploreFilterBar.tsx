"use client";

import React, { useState, useRef, useEffect } from "react";
import { Search, X, ChevronDown, Check } from "lucide-react";
import { useTheme } from "@/context/ThemeContext";

export interface ExploreFilterBarProps {
  searchQuery: string;
  onSearchChange: (query: string) => void;
  categories: string[];
  selectedCategory: string;
  onSelectCategory: (cat: string) => void;
  models: string[];
  selectedModel: string;
  onSelectModel: (model: string) => void;
  aspectRatios: string[];
  selectedAspectRatio: string;
  onSelectAspectRatio: (ratio: string) => void;
  onResetAll: () => void;
}

export function ExploreFilterBar({
  searchQuery,
  onSearchChange,
  categories,
  selectedCategory,
  onSelectCategory,
  models,
  selectedModel,
  onSelectModel,
  aspectRatios,
  selectedAspectRatio,
  onSelectAspectRatio,
  onResetAll,
}: ExploreFilterBarProps) {
  const { colors } = useTheme();

  // Count active non-default filters
  const activeCount =
    (selectedCategory && selectedCategory.toLowerCase() !== "all" ? 1 : 0) +
    (selectedModel && selectedModel !== "All Models" ? 1 : 0) +
    (selectedAspectRatio && selectedAspectRatio !== "All" && selectedAspectRatio !== "All Ratios" ? 1 : 0) +
    (searchQuery.trim().length > 0 ? 1 : 0);

  return (
    <div className="w-full space-y-3 pb-3">
      {/* 1. Integrated Search Bar */}
      <div
        style={{
          background: colors.surfaceLight,
          borderColor: colors.borderLight,
        }}
        className="relative flex items-center w-full h-11 px-3.5 border rounded-full focus-within:border-indigo-500 focus-within:ring-1 focus-within:ring-indigo-500/50 transition-all shadow-sm"
      >
        <Search style={{ color: colors.textMuted }} className="w-4 h-4 mr-2.5 shrink-0" />
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => onSearchChange(e.target.value)}
          placeholder="Search prompts, artists, styles..."
          style={{ color: colors.textPrimary }}
          className="w-full bg-transparent text-sm placeholder:text-[#94a3b8] placeholder:opacity-100 focus:outline-none"
        />
        {searchQuery.trim().length > 0 && (
          <button
            type="button"
            onClick={() => onSearchChange("")}
            style={{ color: colors.textMuted }}
            className="p-1 hover:opacity-100 rounded-full transition-colors cursor-pointer"
            title="Clear search"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* 2. Header & 3-Dropdown Filter Row */}
      <div className="flex items-center justify-between pt-1">
        <h2 style={{ color: colors.textPrimary }} className="text-base font-extrabold tracking-tight">Explore Feed</h2>
        {activeCount > 0 && (
          <div className="flex items-center gap-2">
            <span
              style={{
                color: colors.primary,
                background: `${colors.primary}18`,
                borderColor: `${colors.primary}40`,
              }}
              className="px-2.5 py-0.5 text-xs font-bold border rounded-full"
            >
              {activeCount} Active Filter{activeCount > 1 ? "s" : ""}
            </span>
            <button
              type="button"
              onClick={onResetAll}
              style={{ color: colors.textSecondary }}
              className="flex items-center gap-1 text-xs font-semibold hover:opacity-80 transition-colors cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
              <span>Reset All</span>
            </button>
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
        <FilterSelect
          options={categories.map((cat) => ({
            value: cat,
            label: cat.toLowerCase() === "all" ? "Categories (All)" : cat,
          }))}
          value={selectedCategory}
          isActive={Boolean(selectedCategory && selectedCategory.toLowerCase() !== "all")}
          onChange={onSelectCategory}
          colors={colors}
        />
        <FilterSelect
          options={models.map((mod) => ({
            value: mod,
            label: mod === "All Models" ? "Models (All)" : mod,
          }))}
          value={selectedModel}
          isActive={Boolean(selectedModel && selectedModel !== "All Models")}
          onChange={onSelectModel}
          colors={colors}
        />
        <FilterSelect
          options={aspectRatios.map((ratio) => ({
            value: ratio,
            label: ratio === "All" || ratio === "All Ratios" ? "Aspect Ratio (All)" : ratio,
          }))}
          value={selectedAspectRatio}
          isActive={Boolean(selectedAspectRatio && selectedAspectRatio !== "All" && selectedAspectRatio !== "All Ratios")}
          onChange={onSelectAspectRatio}
          colors={colors}
        />
      </div>
    </div>
  );
}

function FilterSelect({
  options,
  value,
  isActive,
  onChange,
  colors,
}: {
  options: Array<{ value: string; label: string }>;
  value: string;
  isActive: boolean;
  onChange: (val: string) => void;
  colors: ReturnType<typeof useTheme>["colors"];
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const handleOutside = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", handleOutside);
    document.addEventListener("keydown", handleEsc);
    return () => {
      document.removeEventListener("mousedown", handleOutside);
      document.removeEventListener("keydown", handleEsc);
    };
  }, [open]);

  const currentLabel = options.find((o) => o.value === value)?.label ?? value;

  return (
    <div ref={ref} className="relative w-full">
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen((prev) => !prev)}
        style={{
          background: colors.surfaceLight,
          borderColor: open || isActive ? colors.primary : colors.borderLight,
          color: isActive ? colors.primary : colors.textSecondary,
        }}
        className="w-full h-10 pl-3.5 pr-3 text-xs font-semibold rounded-full border transition-all flex items-center justify-between cursor-pointer"
      >
        <span className="truncate">{currentLabel}</span>
        <ChevronDown
          style={{
            color: colors.textMuted,
            transform: open ? "rotate(180deg)" : "none",
            transition: "transform 0.15s ease",
          }}
          className="w-3.5 h-3.5 shrink-0 ml-2"
        />
      </button>
      {open && (
        <div
          role="listbox"
          style={{
            position: "absolute",
            left: 0,
            right: 0,
            top: "calc(100% + 6px)",
            maxHeight: "240px",
            overflowY: "auto",
            background: colors.surface,
            border: `1px solid ${colors.border}`,
            borderRadius: "12px",
            boxShadow: "0 12px 32px rgba(0,0,0,0.35)",
            padding: "4px",
            zIndex: 60,
          }}
        >
          {options.map((opt) => {
            const selected = opt.value === value;
            return (
              <button
                key={opt.value}
                type="button"
                role="option"
                aria-selected={selected}
                onClick={() => {
                  onChange(opt.value);
                  setOpen(false);
                }}
                style={{
                  width: "100%",
                  padding: "8px 10px",
                  borderRadius: "8px",
                  border: "none",
                  background: selected ? `${colors.primary}22` : "transparent",
                  color: selected ? colors.primary : colors.textPrimary,
                  fontSize: "12px",
                  fontWeight: 600,
                  cursor: "pointer",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  textAlign: "left",
                }}
              >
                <span className="truncate">{opt.label}</span>
                {selected && <Check className="w-3.5 h-3.5 shrink-0 ml-2" />}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

