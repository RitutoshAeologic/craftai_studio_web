/**
 * CraftAI Studio — Central Theme & Color Schema Guard
 * 
 * Single source of truth for all styling, colors, and design tokens across
 * all screens (Studio, Explore, Library, Wallet, Tools, Profile, Navigation).
 * Changing tokens here dynamically updates CSS root variables and every linked component.
 */

export interface ThemeColorSchema {
  primary: string;           // Primary buttons, active tabs, highlights (#6366F1)
  primaryDark: string;       // Hover / active states (#4F46E5)
  primaryGlow: string;       // Primary button glow & focus rings
  surface: string;           // Main card backgrounds, modal sheets, canvas (#121218 / #FFFFFF)
  surfaceLight: string;      // Input fields, secondary cards, pill badges (bg-surface-muted)
  surfaceElevated?: string;  // Floating bars, tooltips, dropdowns (bg-surface-elevated)
  surfaceHover: string;      // Card hover background
  background: string;        // Root canvas background (bg-canvas)
  border: string;            // Card borders, dividers, outlines (border-default)
  borderLight: string;       // Subtle borders and dividers (border-subtle)
  textPrimary: string;       // Main headings, active inputs (text-primary)
  textSecondary: string;     // Subtitles, helper text, inactive chips (text-secondary)
  textMuted: string;         // Timestamps, counters, placeholder text (text-muted)
  textTertiary?: string;     // Disabled text, placeholders (text-tertiary)
  accentSuccess: string;     // Unlocked downloads, completed jobs (#10B981)
  accentWarning: string;     // Low credits warning, pending alerts (#F59E0B)
  accentError: string;       // Server errors, validation errors, liked heart (#EF4444)
  copilotAccent: string;     // Studio Copilot, quick modifiers (#06B6D4)
  purpleAccent: string;      // Pro / VIP membership tiers (#A855F7)

  // Glass & Theme Spec Tokens
  glassSurface?: string;
  glassBorder?: string;
  gradAiCosmic?: string;
  gradGlassSpecular?: string;
  isDark: boolean;

  // Legacy aliases for full backwards compatibility
  bg: string;
  card: string;
  cardBorder: string;
  panel: string;
  panelBorder: string;
  cyan: string;
  cyanDark: string;
  success: string;
  warning: string;
  error: string;
  purple: string;
}

export type ThemePresetName = "obsidian" | "defaultDark";

const OBSIDIAN_THEME: ThemeColorSchema = {
  primary: "#E87DB3",
  primaryDark: "#946DF0",
  primaryGlow: "rgba(232, 125, 179, 0.28)",
  surface: "#0E0E0E",
  surfaceLight: "rgba(140, 140, 140, 0.20)",
  surfaceElevated: "#141414",
  surfaceHover: "#181818",
  background: "#000000",
  border: "#1C1C1C",
  borderLight: "#1C1C1C",
  textPrimary: "#FFFFFF",
  textSecondary: "#DDDDDD",
  textMuted: "#AAAAAA",
  textTertiary: "#777777",
  accentSuccess: "#10B981",
  accentWarning: "#F3B178",
  accentError: "#F87171",
  copilotAccent: "#F3B178",
  purpleAccent: "#946DF0",
  glassSurface: "rgba(80, 80, 80, 0.55)",
  glassBorder: "rgba(255, 255, 255, 0.14)",
  gradAiCosmic: "linear-gradient(90deg, #946DF0 0%, #E87DB3 53.6%, #F3B178 100%)",
  gradGlassSpecular: "linear-gradient(135deg, rgba(255, 255, 255, 0.12) 0%, rgba(232, 125, 179, 0.06) 100%)",
  isDark: true,

  bg: "#000000",
  card: "#0E0E0E",
  cardBorder: "#1C1C1C",
  panel: "#0E0E0E",
  panelBorder: "#1C1C1C",
  cyan: "#F3B178",
  cyanDark: "#E87DB3",
  success: "#10B981",
  warning: "#F3B178",
  error: "#F87171",
  purple: "#946DF0",
};

export const THEME_PRESETS: Record<ThemePresetName, ThemeColorSchema> = {
  obsidian: OBSIDIAN_THEME,
  defaultDark: OBSIDIAN_THEME,
};

// Global active schema state
let currentPreset: ThemePresetName = "defaultDark";
let activeColors: ThemeColorSchema = { ...THEME_PRESETS.defaultDark };
const listeners: Set<(colors: ThemeColorSchema) => void> = new Set();

/**
 * Injects CSS variables into :root so all Tailwind and vanilla CSS rules sync instantly.
 */
export function applyThemeToCssVariables(colors: ThemeColorSchema): void {
  if (typeof document === "undefined") return;
  const root = document.documentElement;

  // Toggle data-theme and Tailwind dark class on <html>
  if (colors.isDark) {
    root.setAttribute("data-theme", "dark");
    root.setAttribute("data-theme-preset", currentPreset);
    root.classList.add("dark");
    root.classList.remove("light");
    root.style.colorScheme = "dark";
  } else {
    root.setAttribute("data-theme", "light");
    root.setAttribute("data-theme-preset", currentPreset);
    root.classList.remove("dark");
    root.classList.add("light");
    root.style.colorScheme = "light";
  }

  // 1. Brand Accents & Gradients (Specification Section 1 & 2)
  root.style.setProperty("--brand-primary", colors.primary);
  root.style.setProperty("--brand-secondary", "#8B5CF6");
  root.style.setProperty("--brand-vip", colors.purpleAccent);
  root.style.setProperty("--accent-cyan", colors.copilotAccent);
  root.style.setProperty("--accent-success", colors.accentSuccess);
  root.style.setProperty("--accent-warning", colors.accentWarning);
  root.style.setProperty("--accent-error", colors.accentError);

  if (colors.gradAiCosmic) {
    root.style.setProperty("--grad-ai-cosmic", colors.gradAiCosmic);
  }
  if (colors.gradGlassSpecular) {
    root.style.setProperty("--grad-glass-specular", colors.gradGlassSpecular);
  }

  // 2. Dynamic Semantic Spec Tokens (Specification Section 3)
  root.style.setProperty("--bg-canvas", colors.background);
  root.style.setProperty("--bg-surface", colors.surface);
  root.style.setProperty("--bg-surface-elevated", colors.surfaceElevated || colors.surface);
  root.style.setProperty("--bg-surface-muted", colors.surfaceLight);
  root.style.setProperty("--border-default", colors.border);
  root.style.setProperty("--border-subtle", colors.borderLight);
  root.style.setProperty("--glass-surface", colors.glassSurface || (colors.isDark ? "rgba(22, 27, 38, 0.80)" : "rgba(255, 255, 255, 0.82)"));
  root.style.setProperty("--glass-border", colors.glassBorder || (colors.isDark ? "rgba(255, 255, 255, 0.18)" : "rgba(99, 102, 241, 0.20)"));
  root.style.setProperty("--text-primary", colors.textPrimary);
  root.style.setProperty("--text-secondary", colors.textSecondary);
  root.style.setProperty("--text-muted", colors.textMuted);
  root.style.setProperty("--text-tertiary", colors.textTertiary || colors.textMuted);

  // 3. Theme Guard Specific Vars & Aliases
  root.style.setProperty("--theme-primary", colors.primary);
  root.style.setProperty("--theme-primary-dark", colors.primaryDark);
  root.style.setProperty("--theme-primary-glow", colors.primaryGlow);
  root.style.setProperty("--theme-surface", colors.surface);
  root.style.setProperty("--theme-surface-light", colors.surfaceLight);
  root.style.setProperty("--theme-surface-hover", colors.surfaceHover);
  root.style.setProperty("--theme-background", colors.background);
  root.style.setProperty("--theme-border", colors.border);
  root.style.setProperty("--theme-border-light", colors.borderLight);
  root.style.setProperty("--theme-text-primary", colors.textPrimary);
  root.style.setProperty("--theme-text-secondary", colors.textSecondary);
  root.style.setProperty("--theme-text-muted", colors.textMuted);
  root.style.setProperty("--theme-success", colors.accentSuccess);
  root.style.setProperty("--theme-warning", colors.accentWarning);
  root.style.setProperty("--theme-error", colors.accentError);
  root.style.setProperty("--theme-copilot", colors.copilotAccent);
  root.style.setProperty("--theme-purple", colors.purpleAccent);

  // 4. Sync legacy CSS vars
  root.style.setProperty("--canvas", colors.background);
  root.style.setProperty("--surface", colors.surface);
  root.style.setProperty("--surface-hover", colors.surfaceHover);
  root.style.setProperty("--surface-border", colors.border);
  root.style.setProperty("--cyan", colors.copilotAccent);
  root.style.setProperty("--indigo", colors.primary);
}

/**
 * Switch the active theme system-wide.
 * Automatically updates CSS variables and notifies all React subscribers.
 */
export function setThemePreset(preset: ThemePresetName): void {
  if (!THEME_PRESETS[preset]) return;
  currentPreset = preset;
  activeColors = { ...THEME_PRESETS[preset] };
  applyThemeToCssVariables(activeColors);
  if (typeof window !== "undefined") {
    try {
      localStorage.setItem("craftai_theme_preset", preset);
    } catch { }
  }
  listeners.forEach((listener) => listener(activeColors));
}

/**
 * Initialize active Obsidian Dark theme (clears any legacy removed presets from localStorage).
 */
export function initTheme(): void {
  if (typeof window === "undefined") return;
  try {
    const saved = localStorage.getItem("craftai_theme_preset") as ThemePresetName;
    if (saved && THEME_PRESETS[saved]) {
      setThemePreset(saved);
      return;
    }
    localStorage.setItem("craftai_theme_preset", "obsidian");
  } catch { }
  applyThemeToCssVariables(activeColors);
}

/**
 * Hook or subscriber for reactive theme changes.
 */
export function subscribeTheme(listener: (colors: ThemeColorSchema) => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

const colorsProxy = new Proxy({} as ThemeColorSchema, {
  get(_target, prop: string | symbol) {
    return (activeColors as any)[prop];
  },
  ownKeys() {
    return Reflect.ownKeys(activeColors);
  },
  getOwnPropertyDescriptor(_target, prop) {
    return Reflect.getOwnPropertyDescriptor(activeColors, prop);
  },
});

/**
 * Global theme object export.
 * `theme.colors` gives instant access to all design tokens across every component,
 * proxying dynamically to the active theme palette so it never gets stale.
 */
export const theme = {
  get colors(): ThemeColorSchema {
    return colorsProxy;
  },
  get preset(): ThemePresetName {
    return currentPreset;
  },
  setPreset: setThemePreset,
  init: initTheme,
};
