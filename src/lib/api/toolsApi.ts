/**
 * CraftAI Studio — Creative AI Tools API Client
 * Compatible with FastAPI v2.1.0 backend (/api/v1/prompt-engineering/tools and /api/v1/tools)
 * Features automatic camelCase -> snake_case serialization, JWT auth, and tunnel tolerance.
 */

import { getFreshAccessToken } from "@/lib/supabase/auth-token";

// Normalize base URL to always target the FastAPI Gateway (Port 8000 by default)
const rawBase =
  process.env.NEXT_PUBLIC_API_BASE_URL ||
  process.env.NEXT_PUBLIC_BACKEND_URL ||
  process.env.NEXT_PUBLIC_API_URL ||
  "https://130.210.0.250.sslip.io/api/v1";

export const API_BASE = rawBase.replace(/\/+$/, "").endsWith("/api/v1")
  ? rawBase.replace(/\/+$/, "")
  : `${rawBase.replace(/\/+$/, "")}/api/v1`;

let customAuthToken: string | null = null;

export const setAuthToken = (token?: string) => {
  customAuthToken = token || null;
};

async function getRequestHeaders(forceRefresh = false): Promise<Record<string, string>> {
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    "ngrok-skip-browser-warning": "true",
    "Bypass-Tunnel-Reminder": "true",
  };

  if (customAuthToken && !forceRefresh) {
    headers["Authorization"] = `Bearer ${customAuthToken}`;
    return headers;
  }

  const token = await getFreshAccessToken(forceRefresh);
  if (token) {
    headers["Authorization"] = `Bearer ${token}`;
  }

  return headers;
}

async function fetchWithAuthRetry(
  url: string,
  init: RequestInit,
  isMultipart = false
): Promise<Response> {
  const headers = await getRequestHeaders(false);
  const reqHeaders: Record<string, string> = isMultipart
    ? (headers.Authorization ? { Authorization: headers.Authorization } : {})
    : { ...headers, ...((init.headers as Record<string, string>) || {}) };

  let res = await fetch(url, { ...init, headers: reqHeaders });
  if (res.status === 401) {
    const refreshedHeaders = await getRequestHeaders(true);
    if (refreshedHeaders.Authorization && refreshedHeaders.Authorization !== headers.Authorization) {
      const retryHeaders: Record<string, string> = isMultipart
        ? { Authorization: refreshedHeaders.Authorization }
        : { ...refreshedHeaders, ...((init.headers as Record<string, string>) || {}) };
      res = await fetch(url, { ...init, headers: retryHeaders });
    }
    if (res.status === 401 && reqHeaders.Authorization && typeof window !== "undefined") {
      window.dispatchEvent(new CustomEvent("craftai_session_expired"));
    }
  }
  return res;
}

// ── Types ─────────────────────────────────────────────────────────────
export interface BaseToolResponse {
  task_id: string;
  status: "completed" | "failed" | string;
  output_url: string;
  image_url: string;
  url: string;
  cutout_url?: string;
  credits_deducted: number;
  tokens_consumed: number;
  latency_ms?: number;
  error_message?: string;
  mode?: string;
  target_ratio?: string;
  resolution?: string;
  original_resolution?: string;
  upscaled_resolution?: string;
  engine?: string;
  is_free?: boolean;
  product_name?: string;
  topic?: string;
  headline?: string;
}

export interface AiBackgroundPayload {
  imageUrl?: string;
  image_url?: string;
  mode?: "pure_white" | "smart" | "custom" | "edit_image" | string;
  customBackdrop?: string;
  custom_backdrop?: string;
  aspectRatio?: "Auto" | "1:1" | "4:5" | "9:16" | "16:9" | string;
  aspect_ratio?: string;
  quality?: "1k" | "2k";
  harmonizeLighting?: boolean;
  harmonize_lighting?: boolean;
  userId?: string;
  user_id?: string;
}

export interface AiExpandPayload {
  imageUrl?: string;
  image_url?: string;
  targetRatio?: "16:9" | "9:16" | "1:1" | "4:5" | "3:4" | "4:3" | "2:3" | "3:2" | string;
  target_ratio?: string;
  alignment?: "auto" | "center" | "left" | "right" | string;
  prompt?: string;
  scenePrompt?: string;
  scene_prompt?: string;
  engine?: "diffusion" | "reflection" | string;
  quality?: "1k" | "2k";
  harmonizeLighting?: boolean;
  harmonize_lighting?: boolean;
  userId?: string;
  user_id?: string;
}

export interface UpscaleParams {
  imageUrl?: string;
  image_url?: string;
  imageId?: string;
  image_id?: string;
  scale?: 2 | 4;
  scaleFactor?: 2 | 4 | number | string;
  scale_factor?: 2 | 4 | number | string;
  mode?: "photo" | "portrait" | "anime" | "fast" | string;
  userId?: string;
  user_id?: string;
}

export type UpscalePayload = UpscaleParams;

export interface UpscaleResponse {
  task_id: string;
  status: "completed" | "failed" | string;
  scale: number;
  mode: string;
  original_resolution: string;
  upscaled_resolution: string;
  output_url: string;
  image_url: string;
  tokens_consumed?: number;
  is_free?: boolean;
  engine: string;
}

export interface ProductDetailPayload {
  imageUrl?: string;
  image_url?: string;
  productName?: string;
  product_name?: string;
  aspectRatio?: string;
  aspect_ratio?: string;
  language?: string;
  quality?: "1k" | "2k";
  harmonizeLighting?: boolean;
  harmonize_lighting?: boolean;
  userId?: string;
  user_id?: string;
}

export interface MarketingPosterPayload {
  imageUrl?: string;
  image_url?: string;
  topic?: string;
  category?: "Beverage" | "Fashion" | "Hiring" | "Flash Sale" | "Event" | "Commercial" | "Promotion" | string;
  headline?: string;
  subtext?: string;
  discountBadge?: string;
  discount_badge?: string;
  theme?: "bold_sale" | "minimal_luxury" | "cyber_neon" | "organic_natural" | string;
  aspectRatio?: "4:5" | "9:16" | "1:1" | "16:9" | string;
  aspect_ratio?: string;
  language?: string;
  quality?: "1k" | "2k";
  userId?: string;
  user_id?: string;
}

export interface ObjectEraserPayload {
  imageUrl?: string;
  image_url?: string;
  maskBase64?: string;
  mask_base64?: string;
  maskUrl?: string;
  mask_url?: string;
  userId?: string;
  user_id?: string;
}


export interface ProductPackResponse {
  task_id: string;
  status: string;
  product_name: string;
  amazon_white_url: string;
  studio_pedestal_url: string;
  lifestyle_table_url: string;
  story_flyer_url: string;
  pack: {
    amazon_white?: string;
    studio_pedestal?: string;
    lifestyle_table?: string;
    story_flyer?: string;
    amazon_white_url?: string;
    studio_pedestal_url?: string;
    lifestyle_table_url?: string;
    story_flyer_url?: string;
    [key: string]: string | undefined;
  };
  all_urls: string[];
  tokens_consumed?: number;
  credits_deducted?: number;
  is_free?: boolean;
}

export interface MagicGrabPayload {
  imageUrl?: string;
  image_url?: string;
  maskUrl?: string;
  mask_url?: string;
  imageBase64?: string;
  image_base64?: string;
  maskBase64?: string;
  mask_base64?: string;
  userId?: string;
  user_id?: string;
}

export interface MagicGrabResponse {
  task_id: string;
  status: string;
  cutout_url: string;
  clean_background_url: string;
  background_url: string;
  all_urls: string[];
  tokens_consumed?: number;
  credits_deducted?: number;
  latency_ms?: number;
  is_free?: boolean;
}

export interface ColorizerPayload {
  imageUrl?: string;
  image_url?: string;
  saturation?: number;
  userId?: string;
  user_id?: string;
}

export interface VisionScanResponse {
  extracted_prompt: string;
  detected_style: string;
  lighting_optics: string;
  model_used: string;
}

export interface ToolHistoryItem {
  id: string;
  user_id: string;
  tool_type: string;
  input_image_url?: string;
  output_image_url: string;
  parameters?: Record<string, any>;
  credits_consumed: number;
  latency_ms?: number;
  status: string;
  created_at: string;
}

/**
 * Normalizes any frontend payload object to strict snake_case expected by FastAPI
 */
function normalizePayload(body: Record<string, any>): Record<string, any> {
  const normalized: Record<string, any> = {};
  for (const [key, value] of Object.entries(body)) {
    if (value === undefined) continue;
    // Map camelCase keys to snake_case
    switch (key) {
      case "imageUrl":
        normalized["image_url"] = value;
        break;
      case "imageId":
        normalized["image_id"] = value;
        break;
      case "customBackdrop":
        normalized["custom_backdrop"] = value;
        break;
      case "aspectRatio":
        normalized["aspect_ratio"] = value;
        break;
      case "targetRatio":
        normalized["target_ratio"] = value;
        break;
      case "productName":
        normalized["product_name"] = value;
        break;
      case "maskBase64":
        normalized["mask_base64"] = value;
        break;
      case "maskUrl":
        normalized["mask_url"] = value;
        break;
      case "scaleFactor":
        normalized["scale_factor"] = value;
        break;
      case "userId":
        normalized["user_id"] = value;
        break;
      case "harmonizeLighting":
        normalized["harmonize_lighting"] = value;
        break;
      case "discountBadge":
        normalized["discount_badge"] = value;
        break;
      case "scenePrompt":
        normalized["prompt"] = value;
        break;
      case "imageBase64":
        normalized["image_base64"] = value;
        break;
      default:
        normalized[key] = value;
    }
  }
  return normalized;
}

async function handleToolRequest<T extends Record<string, any>>(
  endpoint: string,
  rawBody: Record<string, any>
): Promise<T> {
  const body = normalizePayload(rawBody);

  // Both direct /tools and /prompt-engineering/tools are supported by the backend
  const url = `${API_BASE}/prompt-engineering/tools${endpoint}`;

  try {
    const res = await fetchWithAuthRetry(url, {
      method: "POST",
      body: JSON.stringify(body),
    });

    if (res.ok) {
      const data = (await res.json()) as any;
      if (data && typeof data === "object") {
        if (!data.image_url) data.image_url = data.output_url || data.url || data.cutout_url || data.amazon_white_url || "";
        if (!data.output_url) data.output_url = data.image_url || data.url || data.clean_background_url || data.studio_pedestal_url || "";
        if (!data.url) data.url = data.output_url || data.image_url || "";
      }
      return data as T;
    }

    let errorDetail = `Tool request failed with status ${res.status}`;
    try {
      const errJson = await res.json();
      errorDetail =
        errJson.message ||
        (Array.isArray(errJson.detail) ? errJson.detail.map((d: any) => d.msg).join(", ") : errJson.detail) ||
        errJson.error ||
        errorDetail;
    } catch {}

    throw new Error(errorDetail);
  } catch (err: any) {
    console.warn(`[toolsApi${endpoint}] Network / execution error:`, err);
    throw err;
  }
}

// ── Standalone Upscale Functions ──────────────────────────────────────
export async function upscaleImage({
  imageUrl,
  image_url,
  imageId,
  image_id,
  scale = 2,
  mode = "photo",
  userId,
  user_id,
}: UpscaleParams): Promise<UpscaleResponse> {
  const url = `${API_BASE}/prompt-engineering/tools/upscale`;

  const body = {
    image_url: imageUrl || image_url,
    image_id: imageId || image_id,
    scale: scale,
    scale_factor: scale,
    mode: mode,
    user_id: userId || user_id,
  };

  const res = await fetchWithAuthRetry(url, {
    method: "POST",
    body: JSON.stringify(body),
  });

  if (!res.ok) {
    let errMessage = `Upscale failed: ${res.statusText}`;
    try {
      const errJson = await res.json();
      errMessage = errJson.message || errJson.detail || errMessage;
    } catch {}
    throw new Error(errMessage);
  }

  const data = (await res.json()) as UpscaleResponse;
  if (!data.image_url) data.image_url = data.output_url || "";
  if (!data.output_url) data.output_url = data.image_url || "";
  return data;
}

export async function upscaleWithFetch(
  imageUrl: string,
  scale: 2 | 4 = 2,
  mode: "photo" | "portrait" | "anime" | "fast" = "photo"
): Promise<string> {
  const data = await upscaleImage({ imageUrl, scale, mode });
  return data.output_url || data.image_url;
}

// ── API Methods ────────────────────────────────────────────────────────
export const toolsApi = {
  // 1. Remove Background (Free / 0 Cr)
  removeBackground: async (
    imageUrl: string,
    userId?: string
  ): Promise<BaseToolResponse> => {
    return handleToolRequest<BaseToolResponse>("/remove-background", {
      image_url: imageUrl,
      user_id: userId,
    });
  },

  // 2. AI Backgrounds (pure_white 0 Cr, smart 10 Cr, custom 10 Cr)
  generateAiBackground: async (
    payload: AiBackgroundPayload
  ): Promise<BaseToolResponse> => {
    return handleToolRequest<BaseToolResponse>("/ai-background", payload);
  },

  // 3. AI Expand Outpainting (10 Cr)
  expandImage: async (payload: AiExpandPayload): Promise<BaseToolResponse> => {
    return handleToolRequest<BaseToolResponse>("/ai-expand", payload);
  },

  // 4. Upscale Super-Resolution (Zero-Token Free Tool)
  upscaleImage: async (
    payload: UpscalePayload
  ): Promise<UpscaleResponse & BaseToolResponse> => {
    const scale =
      payload.scale ||
      (typeof payload.scaleFactor === "number" ? (payload.scaleFactor as 2 | 4) : 2);
    const body = {
      image_url: payload.imageUrl || payload.image_url,
      image_id: payload.imageId || payload.image_id,
      scale: scale,
      scale_factor: payload.scale_factor || scale,
      mode: payload.mode || "photo",
      user_id: payload.userId || payload.user_id,
    };
    return handleToolRequest<UpscaleResponse & BaseToolResponse>("/upscale", body);
  },

  // 5. Product Detail Showcase (10 Cr)
  generateProductDetail: async (
    payload: ProductDetailPayload
  ): Promise<BaseToolResponse> => {
    return handleToolRequest<BaseToolResponse>("/product-detail", payload);
  },

  // 6. Marketing Promotional Poster (10 Cr)
  generateMarketingPoster: async (
    payload: MarketingPosterPayload
  ): Promise<BaseToolResponse> => {
    return handleToolRequest<BaseToolResponse>("/marketing-poster", payload);
  },

  // 7. Magic Object Eraser (LaMa FFC Neural Inpainting - Sub-second & 0 Cr)
  eraseObject: async (
    payload: ObjectEraserPayload
  ): Promise<BaseToolResponse> => {
    return handleToolRequest<BaseToolResponse>("/remove-object", {
      image_url: payload.imageUrl || payload.image_url,
      mask_base64: payload.maskBase64 || payload.mask_base64,
      mask_url: payload.maskUrl || payload.mask_url,
      user_id: payload.userId || payload.user_id,
    });
  },

  // 8. Vintage Photo Colorizer (DDColor Neural Restorer - Sub-second & 0 Cr)
  colorizePhoto: async (
    payload: ColorizerPayload
  ): Promise<BaseToolResponse> => {
    return handleToolRequest<BaseToolResponse>("/colorize", {
      image_url: payload.imageUrl || payload.image_url,
      saturation: payload.saturation ?? 1.2,
      user_id: payload.userId || payload.user_id,
    });
  },

  // 9. Multimodal Aesthetic Vision Scanner
  scanVision: async (imageUrl: string): Promise<VisionScanResponse> => {
    const headers = await getRequestHeaders();
    const url = `${API_BASE}/vision-scan`;
    const res = await fetch(url, {
      method: "POST",
      headers,
      body: JSON.stringify({ image_url: imageUrl }),
    });
    if (!res.ok) {
      throw new Error(`Vision scanner failed: ${res.statusText}`);
    }
    return (await res.json()) as VisionScanResponse;
  },

  // 10. Tool Presets (Relight, Blur, Custom Preset)
  editPreset: async (params: {
    imageId?: string;
    image_id?: string;
    imageUrl?: string;
    image_url?: string;
    action: "relight" | "change_background" | "upscale" | string;
    targetPreset?: string;
    target_preset?: string;
    lockSubject?: boolean;
    lock_subject?: boolean;
  }): Promise<BaseToolResponse> => {
    return handleToolRequest<BaseToolResponse>("/edit-preset", {
      image_id: params.imageId || params.image_id,
      image_url: params.imageUrl || params.image_url,
      action: params.action,
      target_preset: params.targetPreset || params.target_preset,
      lock_subject: params.lockSubject ?? params.lock_subject ?? true,
    });
  },

  // 11. E-Commerce 4-Pack Suite (Amazon, Studio Pedestal, Lifestyle, Story Flyer)
  generateProductPack: async (
    payload: ProductDetailPayload
  ): Promise<ProductPackResponse> => {
    return handleToolRequest<ProductPackResponse>("/product-pack", payload);
  },

  // 12. Magic Grab (Canva & Pixel Magic Editor Parity)
  magicGrab: async (
    payload: MagicGrabPayload
  ): Promise<MagicGrabResponse> => {
    return handleToolRequest<MagicGrabResponse>("/magic-grab", {
      image_url: payload.imageUrl || payload.image_url,
      mask_base64: payload.maskBase64 || payload.mask_base64,
      mask_url: payload.maskUrl || payload.mask_url,
      image_base64: payload.imageBase64 || payload.image_base64,
      user_id: payload.userId || payload.user_id,
    });
  },

  // Tool History
  getHistory: async (
    userId: string,
    toolType?: string,
    limit: number = 20,
    offset: number = 0
  ): Promise<ToolHistoryItem[]> => {
    if (!userId || userId === "undefined" || userId === "null") {
      return [];
    }
    const headers = await getRequestHeaders();
    const query = new URLSearchParams({
      user_id: userId,
      limit: String(limit),
      offset: String(offset),
    });
    if (toolType) query.append("tool_type", toolType);

    const url = `${API_BASE}/prompt-engineering/tools/history?${query.toString()}`;

    try {
      const res = await fetch(url, { headers });
      if (res.ok) {
        const rows = (await res.json()) as any[];
        return rows.map((r) => ({
          id: String(r.id || r.job_id || ""),
          user_id: String(r.user_id || userId),
          status: String(r.status || "completed"),
          tool_type: String(r.tool_type || r.tool_applied || "tool"),
          input_image_url: r.input_image_url || undefined,
          output_image_url: String(r.output_image_url || r.preview_image_url || r.master_url || ""),
          prompt: r.prompt || r.prompt_text || undefined,
          preset: r.preset || undefined,
          credits_consumed: Number(r.credits_consumed ?? r.actual_cost ?? 0),
          created_at: String(r.created_at || new Date().toISOString()),
        }));
      }
    } catch (err) {
      console.warn("[toolsApi.getHistory] Error fetching history:", err);
    }
    return [];
  },

  // 13. Dynamic AI Background Templates Discovery (§2.14)
  getAiBackgroundTemplates: async (): Promise<Array<{
    id: string;
    name: string;
    title?: string;
    description: string;
    subtitle?: string;
    credit_cost: number;
    credits?: number;
    prompt_suffix: string;
    backdrop?: string;
    icon?: string;
  }>> => {
    const headers = await getRequestHeaders();
    try {
      const res = await fetch(`${API_BASE}/tools/ai-background/templates`, { headers });
      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data.templates)) {
          return data.templates.map((t: any) => ({
            id: t.id,
            name: t.name || t.title || t.id,
            title: t.title || t.name || t.id,
            description: t.description || t.subtitle || "",
            subtitle: t.subtitle || t.description || "",
            credit_cost: typeof t.credit_cost === "number" ? t.credit_cost : (typeof t.credits === "number" ? t.credits : 0),
            credits: typeof t.credits === "number" ? t.credits : (typeof t.credit_cost === "number" ? t.credit_cost : 0),
            prompt_suffix: t.prompt_suffix || t.backdrop || "",
            backdrop: t.backdrop || t.prompt_suffix || "",
            icon: t.icon,
          }));
        }
      }
    } catch (err) {
      console.warn("[toolsApi.getAiBackgroundTemplates] Fallback:", err);
    }
    return [
      { id: "pure_white", name: "Pure White Studio", title: "Pure white", description: "High-key, shadowless e-commerce white background", subtitle: "Commercial Cyclo", credit_cost: 0, credits: 0, prompt_suffix: "clean seamless infinite pure white studio backdrop, soft high-key commercial lighting", backdrop: "", icon: "⚪" },
      { id: "smart", name: "Smart Contextual AI", title: "Smart Studio", description: "AI automatically analyzes product subject and generates the optimal aesthetic scene", subtitle: "Product Keylight", credit_cost: 10, credits: 10, prompt_suffix: "photorealistic studio setting with organic shadows matching product geometry", backdrop: "commercial photorealistic studio keylight", icon: "🏢" },
      { id: "marble", name: "Luxury Marble Podium", title: "Luxury Marble", description: "Italian Carrara marble pedestal with soft window illumination", subtitle: "Studio Pedestal", credit_cost: 10, credits: 10, prompt_suffix: "luxurious white Carrara marble pedestal, architectural minimalist interior, soft window dappled sunlight", backdrop: "luxury marble pedestal overhead soft spotlight", icon: "🏛️" },
      { id: "wood", name: "Rustic Natural Wood", title: "Warm Wood", description: "Warm artisanal oak tabletop with morning bokeh", subtitle: "Cozy Cafe Table", credit_cost: 10, credits: 10, prompt_suffix: "warm rustic oak timber tabletop, warm morning daylight, soft blurred kitchen background", backdrop: "warm wooden tabletop cafe ambient lighting", icon: "🪵" },
      { id: "neon", name: "Cyberpunk Neon", title: "Cyber Neon", description: "Futuristic moody reflections with vibrant edge lighting", subtitle: "Futuristic Glow", credit_cost: 10, credits: 10, prompt_suffix: "dark reflective acrylic floor, vibrant cyan and magenta neon edge rim lighting, futuristic studio", backdrop: "cyberpunk neon city illumination reflections", icon: "🌆" },
      { id: "custom", name: "Custom User Prompt", title: "Custom Backdrop", description: "Describe your own custom studio backdrop and lighting", subtitle: "Write Any Prompt", credit_cost: 10, credits: 10, prompt_suffix: "", backdrop: "", icon: "✍️" },
    ];
  },

  // 14. Basic Mode Video Composition via Oracle FFmpeg (§3.2 & §4.4.1)
  composeVideo: async (params: {
    video: Blob | File;
    overlay: Blob | File;
    filename?: string;
  }): Promise<{ blob: Blob; url: string }> => {
    const formData = new FormData();
    formData.append("video", params.video, params.filename || "template.mp4");
    formData.append("overlay", params.overlay, "overlay.png");

    const res = await fetchWithAuthRetry(
      `${API_BASE}/tools/compose-video`,
      {
        method: "POST",
        body: formData,
      },
      true
    );

    if (!res.ok) {
      const errText = await res.text().catch(() => "Video composition failed");
      throw new Error(errText || `compose-video failed (${res.status})`);
    }

    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    return { blob, url };
  },
};
