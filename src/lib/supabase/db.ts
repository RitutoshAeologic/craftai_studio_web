import { createClient } from "./client";
import { safeUUID } from "@/lib/utils/uuid";
import {
  deleteLibraryAsset,
  fetchCategories,
  type CategoryItem,
  CANONICAL_CATEGORIES,
} from "@/lib/api/backend-client";

export { fetchCategories, type CategoryItem, CANONICAL_CATEGORIES };

export interface Artwork {
  id: string;
  title: string;
  prompt: string;
  negative_prompt?: string;
  tags?: string[];
  is_trending?: boolean;
  masked_summary?: string;
  image_url: string;
  fallback_url?: string;
  model: string;
  category: string;
  likes_count: number;
  downloads_count?: number;
  is_liked?: boolean;
  remix_count?: number;
  remix_fee?: number;
  creator_royalty_cut?: number;
  author_name: string;
  author_handle: string;
  author_avatar: string;
  seed: number;
  aspect_ratio?: string;
  width: number;
  height: number;
  created_at?: string;
}

export interface Generation {
  id: string;
  original_id?: string;
  prompt: string;
  image_url: string;
  model: string;
  aspect_ratio: string;
  seed?: number;
  user_id?: string;
  user_email?: string;
  created_at: string;
  is_download_unlocked?: boolean;
  credits_deducted?: number;
  type?: string;
  category?: string;
}

export interface Wallet {
  user_id: string;
  credits: number;
  purchased_balance: number;
  earned_royalty_balance: number;
  welcome_credits_balance?: number;
}

export interface CreditPackage {
  id: string;
  package_id?: string;
  name: string;
  price_inr: number;
  credits: number;
  bonus_credits: number;
  badge?: string;
  is_popular?: boolean;
  sort_order: number;
  is_active: boolean;
}

export interface WalletLedgerItem {
  id: string;
  user_id: string;
  amount: number;
  balance_after: number;
  event_type: string;
  description: string;
  reference_id?: string;
  created_at: string;
}

export interface ChatMessage {
  id?: string;
  session_id?: string;
  role: "user" | "ai";
  content: string;
  time?: string;
  created_at?: string;
}

/* ── Initial seed dataset matching Figma prototype & Curated Trending Templates ──────────── */
export const SEED_ARTWORKS: Artwork[] = [
  {
    id: "10000000-0000-4000-8000-000000000001",
    title: "Cyberpunk Neo-Tokyo Rain",
    prompt: "Cinematic wide night street in neo-Tokyo with towering illuminated neon signage, rain-slicked asphalt reflecting vibrant magenta and cyan lights, futuristic cyberpunk atmosphere, 8k resolution, photorealistic cinematic lighting",
    negative_prompt: "blurry, low quality, distorted, extra limbs, bad anatomy, text, watermark",
    tags: ["cyberpunk", "neon", "rain", "tokyo", "street"],
    is_trending: true,
    masked_summary: "Neo-Tokyo • Neon Street • Rain Reflections",
    image_url: "https://images.unsplash.com/photo-1503899036084-c55cdd92da26?w=800&auto=format&fit=crop",
    fallback_url: "https://images.unsplash.com/photo-1503899036084-c55cdd92da26?w=800&auto=format&fit=crop",
    model: "FLUX.1 Schnell",
    category: "Cyberpunk",
    likes_count: 0,
    remix_count: 0,
    remix_fee: 4.0,
    creator_royalty_cut: 1.6,
    author_name: "Kaito Vance",
    author_handle: "kaitovance",
    author_avatar: "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=100&auto=format&fit=crop",
    seed: 2001,
    aspect_ratio: "9:16",
    width: 768,
    height: 1344,
  },
  {
    id: "10000000-0000-4000-8000-000000000002",
    title: "Golden Hour Editorial Portrait",
    prompt: "High fashion editorial magazine cover portrait of a subject in warm golden hour sunset light, wind-blown hair, natural skin texture, visible freckles, dramatic rim light, soft creamy bokeh, 85mm f/1.2, photorealistic masterpiece",
    negative_prompt: "plastic skin, airbrushed, cartoon, oversaturated, deformed, watermark",
    tags: ["portrait", "goldenhour", "fashion", "editorial", "photorealistic"],
    is_trending: true,
    masked_summary: "Natural Beauty • Golden Hour • 85mm Bokeh",
    image_url: "https://images.unsplash.com/photo-1529626455594-4ff0802cfb7e?w=800&auto=format&fit=crop",
    fallback_url: "https://images.unsplash.com/photo-1529626455594-4ff0802cfb7e?w=800&auto=format&fit=crop",
    model: "FLUX.1 Schnell",
    category: "Photorealism",
    likes_count: 0,
    remix_count: 0,
    remix_fee: 4.0,
    creator_royalty_cut: 1.6,
    author_name: "Elena Rostova",
    author_handle: "elena_visuals",
    author_avatar: "https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=100&auto=format&fit=crop",
    seed: 2002,
    aspect_ratio: "1:1",
    width: 1024,
    height: 1024,
  },
  {
    id: "10000000-0000-4000-8000-000000000003",
    title: "Studio Luxury Perfume Splash",
    prompt: "Commercial luxury perfume bottle photography, clear faceted crystal glass flacon with delicate pink fragrance, surrounded by soft blush rose petals and floating water droplets, studio softbox lighting, shallow depth of field, high-end cosmetics advertisement",
    negative_prompt: "blurry, low resolution, cheap, noisy, text, label distortion",
    tags: ["product", "commercial", "perfume", "luxury", "cosmetics"],
    is_trending: true,
    masked_summary: "Luxury Perfume • Crystal Flacon • Rose Petals",
    image_url: "https://images.unsplash.com/photo-1592945403244-b3fbafd7f539?w=800&auto=format&fit=crop",
    fallback_url: "https://images.unsplash.com/photo-1592945403244-b3fbafd7f539?w=800&auto=format&fit=crop",
    model: "FLUX.1 Schnell",
    category: "Commercial",
    likes_count: 0,
    remix_count: 0,
    remix_fee: 4.0,
    creator_royalty_cut: 1.6,
    author_name: "Studio Lux",
    author_handle: "studiolux_3d",
    author_avatar: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=100&auto=format&fit=crop",
    seed: 2003,
    aspect_ratio: "1:1",
    width: 1024,
    height: 1024,
  },
  {
    id: "10000000-0000-4000-8000-000000000004",
    title: "Woodland Red Fox in Snow",
    prompt: "Close-up wildlife portrait of a fluffy red fox sitting in pristine white snow, warm golden winter sunlight rim-lighting the fur, soft bokeh pine forest background, national geographic style, crystal clear 8k resolution, shot on 400mm telephoto lens",
    negative_prompt: "2D, flat, ugly, distorted, harsh shadows, cartoon, bad anatomy",
    tags: ["wildlife", "fox", "winter", "snow", "nature"],
    is_trending: true,
    masked_summary: "Red Fox • Sunlit Snow • National Geographic",
    image_url: "https://images.unsplash.com/photo-1474511320723-9a56873867b5?w=800&auto=format&fit=crop",
    fallback_url: "https://images.unsplash.com/photo-1474511320723-9a56873867b5?w=800&auto=format&fit=crop",
    model: "FLUX.1 Schnell",
    category: "Wildlife",
    likes_count: 0,
    remix_count: 0,
    remix_fee: 4.0,
    creator_royalty_cut: 1.6,
    author_name: "Wild Horizon",
    author_handle: "wildhorizon",
    author_avatar: "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=100&auto=format&fit=crop",
    seed: 2004,
    aspect_ratio: "4:5",
    width: 896,
    height: 1120,
  },
  {
    id: "10000000-0000-4000-8000-000000000005",
    title: "Anime Sakura Blossom Stream",
    prompt: "Breathtaking night view of a serene Tokyo river canal arched over with blooming pink cherry blossom trees, glowing traditional paper lanterns casting soft pink and warm amber reflections on the water, Makoto Shinkai anime style, dreamy and atmospheric 4k",
    negative_prompt: "bad anatomy, 3d, realistic photograph, western comic, low resolution",
    tags: ["anime", "shinkai", "sakura", "lanterns", "night"],
    is_trending: true,
    masked_summary: "Sakura River • Glowing Lanterns • Anime Dream",
    image_url: "https://images.unsplash.com/photo-1524413840807-0c3cb6fa808d?w=800&auto=format&fit=crop",
    fallback_url: "https://images.unsplash.com/photo-1524413840807-0c3cb6fa808d?w=800&auto=format&fit=crop",
    model: "FLUX.1 Schnell",
    category: "Anime",
    likes_count: 0,
    remix_count: 0,
    remix_fee: 4.0,
    creator_royalty_cut: 1.6,
    author_name: "Sora Anime",
    author_handle: "sorashinkai",
    author_avatar: "https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=100&auto=format&fit=crop",
    seed: 2005,
    aspect_ratio: "16:9",
    width: 1344,
    height: 768,
  },
  {
    id: "10000000-0000-4000-8000-000000000006",
    title: "Futuristic Biophilic Pool Villa",
    prompt: "Architectural digest photo of an ultra-luxury modern biophilic villa with curved glass walls, cantilevered infinity pool overlooking lush tropical gardens, sunlit terrace with palm trees, clean modern lines, bright daylight, hyperrealistic architectural photography",
    negative_prompt: "distorted walls, cartoon, messy structure, noisy, oversaturated",
    tags: ["architecture", "villa", "pool", "luxury", "modern"],
    is_trending: true,
    masked_summary: "Luxury Pool Villa • Palm Trees • Modern Architecture",
    image_url: "https://images.unsplash.com/photo-1512917774080-9991f1c4c750?w=800&auto=format&fit=crop",
    fallback_url: "https://images.unsplash.com/photo-1512917774080-9991f1c4c750?w=800&auto=format&fit=crop",
    model: "FLUX.1 Schnell",
    category: "Architecture",
    likes_count: 0,
    remix_count: 0,
    remix_fee: 4.0,
    creator_royalty_cut: 1.6,
    author_name: "ArchDaily AI",
    author_handle: "archdaily_ai",
    author_avatar: "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=100&auto=format&fit=crop",
    seed: 2006,
    aspect_ratio: "16:9",
    width: 1344,
    height: 768,
  },
  {
    id: "10000000-0000-4000-8000-000000000007",
    title: "Midnight Supercar Horizon",
    prompt: "Cinematic low-angle tracking shot of a sleek aerodynamic black sports car cruising on an open coastal highway during twilight, glowing red LED taillights, motion blur wheels, reflections of sunset sky on polished gloss metallic body, Top Gear automotive photography",
    negative_prompt: "poor reflections, cartoon, toy car, low detail wheels, distorted perspective",
    tags: ["car", "supercar", "highway", "porsche", "automotive"],
    is_trending: true,
    masked_summary: "Black Supercar • Twilight Highway • LED Lights",
    image_url: "https://images.unsplash.com/photo-1503376780353-7e6692767b70?w=800&auto=format&fit=crop",
    fallback_url: "https://images.unsplash.com/photo-1503376780353-7e6692767b70?w=800&auto=format&fit=crop",
    model: "FLUX.1 Schnell",
    category: "Concept Art",
    likes_count: 0,
    remix_count: 0,
    remix_fee: 4.0,
    creator_royalty_cut: 1.6,
    author_name: "Velocity Lab",
    author_handle: "velocity_ai",
    author_avatar: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=100&auto=format&fit=crop",
    seed: 2007,
    aspect_ratio: "16:9",
    width: 1344,
    height: 768,
  },
  {
    id: "10000000-0000-4000-8000-000000000008",
    title: "Majestic Forest Stag Spirit",
    prompt: "Magnificent wild stag with large branched antlers standing proudly in an ancient sunlit woodland, ethereal rays of light filtering through the tree canopy, lush green mossy forest floor, magical mythical nature photography, 8k crisp details",
    negative_prompt: "ugly, deformed antlers, blurry, grainy, flat colors",
    tags: ["wildlife", "stag", "deer", "forest", "nature"],
    is_trending: true,
    masked_summary: "Forest Stag • Grand Antlers • Sunlit Woodland",
    image_url: "https://images.unsplash.com/photo-1484406566174-9da000fda645?w=800&auto=format&fit=crop",
    fallback_url: "https://images.unsplash.com/photo-1484406566174-9da000fda645?w=800&auto=format&fit=crop",
    model: "FLUX.1 Schnell",
    category: "Wildlife",
    likes_count: 0,
    remix_count: 0,
    remix_fee: 4.0,
    creator_royalty_cut: 1.6,
    author_name: "Mythic Dreamer",
    author_handle: "mythic_dreamer",
    author_avatar: "https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=100&auto=format&fit=crop",
    seed: 2008,
    aspect_ratio: "1:1",
    width: 1024,
    height: 1024,
  },
  {
    id: "10000000-0000-4000-8000-000000000009",
    title: "Retro Boho Sunglasses Portrait",
    prompt: "Vibrant vintage 70s summer fashion portrait of a stylish woman holding round sunglasses, retro bohemian crop top, warm sun-kissed skin, golden sunlight against a sunny backdrop, authentic Kodachrome film grain, analog color grade, effortless indie aesthetic",
    negative_prompt: "digital render, modern plastic look, low detail, oversaturated neon, bad eyes",
    tags: ["vintage", "70s", "portrait", "sunglasses", "summer"],
    is_trending: true,
    masked_summary: "70s Boho Chic • Round Sunglasses • Golden Summer",
    image_url: "https://images.unsplash.com/photo-1469334031218-e382a71b716b?w=800&auto=format&fit=crop",
    fallback_url: "https://images.unsplash.com/photo-1469334031218-e382a71b716b?w=800&auto=format&fit=crop",
    model: "FLUX.1 Schnell",
    category: "Photorealism",
    likes_count: 0,
    remix_count: 0,
    remix_fee: 4.0,
    creator_royalty_cut: 1.6,
    author_name: "Chloe Laurent",
    author_handle: "chloelaurent",
    author_avatar: "https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=100&auto=format&fit=crop",
    seed: 2009,
    aspect_ratio: "9:16",
    width: 768,
    height: 1344,
  },
  {
    id: "10000000-0000-4000-8000-000000000010",
    title: "Cosmic Mirror Ocean Sanctuary",
    prompt: "Surreal fantasy landscape of a lone sailboat on a perfectly calm mirror ocean under an awe-inspiring starry night sky and glowing purple galaxy nebula, surreal cosmic reflection on the water surface, serene and peaceful dreamscape, 8k wallpaper",
    negative_prompt: "turbulent water, modern city, pollution, blurry stars, low resolution",
    tags: ["surreal", "fantasy", "ocean", "galaxy", "stars"],
    is_trending: true,
    masked_summary: "Cosmic Ocean • Starry Galaxy • Mirror Reflection",
    image_url: "https://images.unsplash.com/photo-1534447677768-be436bb09401?w=800&auto=format&fit=crop",
    fallback_url: "https://images.unsplash.com/photo-1534447677768-be436bb09401?w=800&auto=format&fit=crop",
    model: "FLUX.1 Schnell",
    category: "Surrealism",
    likes_count: 0,
    remix_count: 0,
    remix_fee: 4.0,
    creator_royalty_cut: 1.6,
    author_name: "Dreamscape AI",
    author_handle: "dreamscape_ai",
    author_avatar: "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=100&auto=format&fit=crop",
    seed: 2010,
    aspect_ratio: "16:9",
    width: 1344,
    height: 768,
  },
  {
    id: "10000000-0000-4000-8000-000000000011",
    title: "Neon Cyberpunk Studio Portrait",
    prompt: "Moody high-fashion cyberpunk studio portrait of a subject with slicked-back hair, striking dual neon lighting with electric cyan and magenta side highlights on cheekbones, dark cinematic gradient backdrop, flawless skin texture, 85mm prime lens f/1.4, vogue cyberpunk",
    negative_prompt: "deformed eyes, blurry seams, flat texture, cartoonish, low resolution",
    tags: ["cyberpunk", "portrait", "neon", "editorial", "model"],
    is_trending: true,
    masked_summary: "Cyan & Violet Neon • Studio Rim Light • Cyberpunk Chic",
    image_url: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=800&auto=format&fit=crop",
    fallback_url: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=800&auto=format&fit=crop",
    model: "FLUX.1 Schnell",
    category: "Cyberpunk",
    likes_count: 0,
    remix_count: 0,
    remix_fee: 4.0,
    creator_royalty_cut: 1.6,
    author_name: "Kurogane Lab",
    author_handle: "kurogane_ai",
    author_avatar: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=100&auto=format&fit=crop",
    seed: 2011,
    aspect_ratio: "4:5",
    width: 896,
    height: 1120,
  },
  {
    id: "10000000-0000-4000-8000-000000000012",
    title: "Nordic Minimalist Oak Living Room",
    prompt: "Interior design photography of a sunlit Scandinavian minimalist living room, natural light oak furniture, warm caramel leather sofa, large fiddle leaf fig plant in ceramic pot, neutral warm linen textiles, clean serene architecture, Kinfolk aesthetic, 8k resolution",
    negative_prompt: "busy, cluttered, messy textures, cloudy, distorted lines, plastic furniture",
    tags: ["architecture", "interior", "minimalist", "nordic", "livingroom"],
    is_trending: true,
    masked_summary: "Nordic Oak • Caramel Leather • Sunlit Living Room",
    image_url: "https://images.unsplash.com/photo-1600210492486-724fe5c67fb0?w=800&auto=format&fit=crop",
    fallback_url: "https://images.unsplash.com/photo-1600210492486-724fe5c67fb0?w=800&auto=format&fit=crop",
    model: "FLUX.1 Schnell",
    category: "Architecture",
    likes_count: 0,
    remix_count: 0,
    remix_fee: 4.0,
    creator_royalty_cut: 1.6,
    author_name: "Nordic Spaces",
    author_handle: "nordicspaces",
    author_avatar: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=100&auto=format&fit=crop",
    seed: 2012,
    aspect_ratio: "1:1",
    width: 1024,
    height: 1024,
  },
];

export const SEED_GENERATIONS: Generation[] = [
  {
    id: "gen-1",
    prompt: "surreal cosmic landscape, glowing iridescent nebula clouds, glowing geometric obsidian monolith centered",
    image_url: "https://images.unsplash.com/photo-1518709268805-4e9042af9f23?q=80&w=1200&auto=format&fit=crop",
    model: "Flux Schnell",
    aspect_ratio: "1:1",
    seed: 7777,
    created_at: new Date(Date.now() - 1000 * 60 * 5).toISOString(),
  },
  {
    id: "gen-2",
    prompt: "neon cyberpunk city night rain cinematic reflections",
    image_url: "https://images.unsplash.com/photo-1578632767115-351597cf2477?q=80&w=600&auto=format&fit=crop",
    model: "Flux Schnell",
    aspect_ratio: "1:1",
    seed: 1001,
    created_at: new Date(Date.now() - 1000 * 60 * 30).toISOString(),
  },
  {
    id: "gen-3",
    prompt: "futuristic tower golden sunrise aerial perspective",
    image_url: "https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?q=80&w=600&auto=format&fit=crop",
    model: "SDXL",
    aspect_ratio: "16:9",
    seed: 1002,
    created_at: new Date(Date.now() - 1000 * 60 * 120).toISOString(),
  },
  {
    id: "gen-4",
    prompt: "robot warrior cyborg portrait glowing blue ocular sensors",
    image_url: "https://images.unsplash.com/photo-1546776310-eef45dd6d63c?q=80&w=600&auto=format&fit=crop",
    model: "Turbo",
    aspect_ratio: "1:1",
    seed: 1003,
    created_at: new Date(Date.now() - 1000 * 60 * 240).toISOString(),
  },
  {
    id: "gen-5",
    prompt: "colorful abstract fluid art explosion in water",
    image_url: "https://images.unsplash.com/photo-1541701494587-cb58502866ab?q=80&w=600&auto=format&fit=crop",
    model: "Flux Schnell",
    aspect_ratio: "1:1",
    seed: 1004,
    created_at: new Date(Date.now() - 1000 * 60 * 360).toISOString(),
  },
];

/* ── Local Storage Cache Keys for Zero-Latency ───────────────── */
const ARTWORKS_KEY = "craftai_db_artworks_v5";
const GENERATIONS_KEY = "craftai_db_generations_v1";

/* ── Fetch Artworks directly from Supabase (explore_prompts primary), with offline cache fallback ── */
export async function fetchArtworks(categoryFilter?: string): Promise<Artwork[]> {
  const isFiltered = Boolean(categoryFilter && categoryFilter.toLowerCase() !== "all");

  // 1. Fetch live from Supabase DB first (`explore_prompts` is the single source of truth matching Mobile)
  const supabase = createClient();
  if (supabase) {
    try {
      let epQuery = supabase
        .from("explore_prompts")
        .select("*");
      if (isFiltered && categoryFilter) {
        epQuery = epQuery.ilike("category", categoryFilter);
      }
      const { data: epData, error: epError } = await epQuery.order("created_at", { ascending: false });

      const combined: Artwork[] = [];
      const seenIds = new Set<string>();
      const seenUrls = new Set<string>();

      if (!epError && Array.isArray(epData)) {
        for (const ep of epData) {
          const epId = String(ep.id);
          const imgUrl = ep.image_url || ep.preview_url || ep.preview_image_url || "";
          if (seenIds.has(epId) || (imgUrl && seenUrls.has(imgUrl))) {
            continue;
          }
          seenIds.add(epId);
          if (imgUrl) seenUrls.add(imgUrl);
          combined.push({
            id: epId,
            title: ep.title || "Community Artwork",
            prompt: ep.prompt || ep.masked_prompt_summary || ep.title || "",
            negative_prompt: ep.negative_prompt || "",
            tags: Array.isArray(ep.tags) ? ep.tags : [],
            is_trending: Boolean(ep.is_trending),
            masked_summary: ep.masked_prompt_summary || ep.masked_summary || "",
            image_url: imgUrl,
            fallback_url: imgUrl,
            model: ep.model_used || "FLUX.1 Schnell",
            category: ep.category || "Photorealism",
            likes_count: Number(ep.likes_count ?? 0),
            downloads_count: Number(ep.downloads_count ?? 0),
            remix_count: Number(ep.total_remixes ?? ep.remixes_count ?? 0),
            remix_fee: Number(ep.base_remix_fee ?? 4.0),
            creator_royalty_cut: Number(ep.author_royalty_cut ?? 1.6),
            author_name: ep.author_name || "Creator",
            author_handle: String(ep.author_handle || "creator").replace(/^@+/, ""),
            author_avatar: ep.author_avatar || "",
            seed: ep.seed || 42,
            aspect_ratio: ep.aspect_ratio || "1:1",
            width: 512,
            height: 512,
            created_at: ep.created_at || new Date().toISOString(),
          });
        }
      }

      // Fallback to legacy `artworks` table ONLY if `explore_prompts` returned 0 rows
      if (combined.length === 0) {
        let query = supabase.from("artworks").select("*");
        if (isFiltered && categoryFilter) {
          query = query.ilike("category", categoryFilter);
        }
        const { data, error } = await query.order("created_at", { ascending: false });
        if (!error && Array.isArray(data)) {
          for (const item of data) {
            const itemId = String(item.id || "");
            const itemUrl = String(item.image_url || "");
            if ((itemId && seenIds.has(itemId)) || (itemUrl && seenUrls.has(itemUrl))) {
              continue;
            }
            if (itemId) seenIds.add(itemId);
            if (itemUrl) seenUrls.add(itemUrl);
            combined.push({
              ...(item as Artwork),
              author_handle: String((item as Artwork).author_handle || "creator").replace(/^@+/, ""),
            });
          }
        }
      }

      if (combined.length > 0) {
        try {
          const { data: userData } = await supabase.auth.getUser();
          const uid = userData?.user?.id;
          if (uid) {
            const ids = combined.map((a) => a.id).filter(Boolean);
            if (ids.length > 0) {
              const { data: likedRows } = await supabase
                .from("prompt_likes")
                .select("prompt_id")
                .eq("user_id", uid)
                .in("prompt_id", ids);
              if (Array.isArray(likedRows)) {
                const likedSet = new Set(
                  (likedRows as Array<{ prompt_id?: string | number }>).map((r) => String(r.prompt_id ?? ""))
                );
                for (const item of combined) {
                  if (likedSet.has(item.id)) {
                    item.is_liked = true;
                  }
                }
              }
            }
          }
        } catch {
          // Graceful fallback if prompt_likes table is not migrated yet
        }
        if (!isFiltered && typeof window !== "undefined") {
          localStorage.setItem(ARTWORKS_KEY, JSON.stringify(combined));
        }
        return combined;
      }
    } catch {
      // Table unmigrated or network fallback - seamlessly use cache/seed
    }
  }

  // 3. Offline/error fallback: return last cached artworks if available, else SEED_ARTWORKS
  if (!isFiltered && typeof window !== "undefined") {
    try {
      const cached = localStorage.getItem(ARTWORKS_KEY);
      if (cached) {
        const parsed = JSON.parse(cached);
        if (Array.isArray(parsed) && parsed.length > 0) {
          return parsed;
        }
      }
    } catch {
      // Ignore localStorage error
    }
  }
  let fallbackList = SEED_ARTWORKS;
  if (isFiltered && categoryFilter) {
    fallbackList = SEED_ARTWORKS.filter(
      (a) => a.category.toLowerCase() === categoryFilter.toLowerCase()
    );
    if (fallbackList.length === 0) fallbackList = SEED_ARTWORKS;
  }

  if (!isFiltered && typeof window !== "undefined") {
    localStorage.setItem(ARTWORKS_KEY, JSON.stringify(SEED_ARTWORKS));
  }
  return fallbackList;
}

async function syncArtworksFromSupabase() {
  const supabase = createClient();
  if (!supabase) return;
  try {
    const { data, error } = await supabase.from("artworks").select("*").order("created_at", { ascending: false });
    if (!error && data && data.length > 0 && typeof window !== "undefined") {
      localStorage.setItem(ARTWORKS_KEY, JSON.stringify(data));
    }
  } catch {
    // Background sync error safely ignored
  }
}

/**
 * Toggles like status for an artwork via atomic `toggle_prompt_like` RPC.
 */
export async function toggleArtworkLike(id: string, isLiked: boolean): Promise<number> {
  const supabase = createClient();
  if (!supabase) return -1;

  try {
    const { data: rpcCount, error: rpcErr } = await supabase.rpc("toggle_prompt_like", {
      prompt_id: id,
      is_liked: isLiked,
    });
    if (!rpcErr && typeof rpcCount === "number") {
      return rpcCount;
    }
  } catch (err) {
    console.warn("[toggleArtworkLike] RPC notice:", err);
  }

  return -1;
}

/**
 * Increments download count in Supabase via atomic `increment_prompt_download` RPC.
 * Returns -1 when offline or if the update could not be verified.
 */
export async function trackArtworkDownload(id: string): Promise<number> {
  const supabase = createClient();
  if (!supabase) return -1;

  try {
    const { data: { session } } = await supabase.auth.getSession();
    if (!session?.user) return -1;

    const { data: rpcCount, error: rpcErr } = await supabase.rpc("increment_prompt_download", {
      prompt_id: id,
    });
    if (!rpcErr && typeof rpcCount === "number") {
      return rpcCount;
    }
  } catch (err) {
    console.warn("[trackArtworkDownload] RPC notice:", err);
  }

  return -1;
}

/* ── User-Scoped Cache Key Helper ────────────────────────────── */
export function getUserGenerationsKey(userIdentifier?: string): string {
  if (!userIdentifier || userIdentifier === "default" || userIdentifier === "guest") {
    return "craftai_db_generations_v1";
  }
  const clean = userIdentifier.toLowerCase().replace(/[^a-z0-9_]/g, "_");
  return `craftai_generations_${clean}`;
}

/* ── Fetch Generations History (User-Scoped, Connected to live Supabase jobs) ─ */
function resolveGenerationImageUrl(url?: string): string {
  if (!url) return "";
  if (url.startsWith("https://gen.pollinations.ai/image/") && !url.includes("key=")) {
    const apiKey = process.env.NEXT_PUBLIC_POLLINATIONS_API_KEY || "";
    if (apiKey) {
      const sep = url.includes("?") ? "&" : "?";
      return `${url}${sep}key=${encodeURIComponent(apiKey)}`;
    }
  }
  return url;
}

export async function fetchGenerations(userIdentifier?: string): Promise<Generation[]> {
  const key = getUserGenerationsKey(userIdentifier);

  // 1. Check local cache first for 0ms instant render
  let cachedGens: Generation[] = [];
  if (typeof window !== "undefined") {
    try {
      const cached = localStorage.getItem(key);
      if (cached !== null) {
        const parsed = JSON.parse(cached);
        if (Array.isArray(parsed)) {
          cachedGens = parsed
            .filter((g: Generation) => {
              if (!g || !g.id) return false;
              if (["gen-1", "gen-2", "gen-3", "gen-4", "gen-5"].includes(g.id)) return false;
              const p = (g.prompt || "").trim().toLowerCase();
              return p.length >= 3 && !p.startsWith("hrll") && !p.startsWith("test");
            })
            .map((g: Generation) => ({
              ...g,
              image_url: resolveGenerationImageUrl(g.image_url),
            }));
        }
      }
    } catch {
      // Ignore JSON error
    }
  }

  // 2. Fetch from live Supabase jobs API
  try {
    let targetUserId =
      userIdentifier && !userIdentifier.includes("@") && userIdentifier !== "default" && userIdentifier !== "guest"
        ? userIdentifier
        : undefined;

    if (!targetUserId) {
      const supabase = createClient();
      if (supabase) {
        try {
          const { data } = await supabase.auth.getSession();
          if (data?.session?.user?.id) {
            targetUserId = data.session.user.id;
          }
        } catch {}
      }
    }

    const supabase = createClient();
    if (supabase && targetUserId) {
      const { data: jobs, error } = await supabase
        .from("jobs")
        .select("*")
        .eq("user_id", targetUserId)
        .order("created_at", { ascending: false });

      if (!error && Array.isArray(jobs)) {
        const mapped: Generation[] = jobs.map((j: any) => ({
          id: j.job_id || j.id,
          prompt: j.prompt,
          image_url: resolveGenerationImageUrl(
            j.preview_image_url || j.master_image_url || j.preview_url || ""
          ),
          model: j.model_used || j.type || "FLUX.1",
          aspect_ratio: j.aspect_ratio || "1:1",
          user_id: j.user_id,
          created_at: j.created_at,
          is_download_unlocked: Boolean(j.is_download_unlocked),
          credits_deducted: j.credits_deducted || 0,
          type: j.type,
        }));

        if (typeof window !== "undefined") {
          localStorage.setItem(key, JSON.stringify(mapped));
        }
        return mapped;
      }
    }
  } catch (e) {
    console.warn("Supabase jobs fetch error:", e);
  }

  return cachedGens;
}

/**
 * Detects whether a generation was produced by Creative Tools (cutout, background, expand, upscale, poster, product, etc.)
 */
export function isCreativeToolGeneration(gen: Generation): boolean {
  if (!gen) return false;
  const type = (gen.type || "").toLowerCase();
  if (
    type.startsWith("tool") ||
    type.includes("cutout") ||
    type.includes("remove_bg") ||
    type.includes("remove-bg") ||
    type.includes("ai_background") ||
    type.includes("ai-background") ||
    type.includes("ai_expand") ||
    type.includes("ai-expand") ||
    type.includes("outpaint") ||
    type.includes("upscale") ||
    type.includes("product") ||
    type.includes("poster")
  ) {
    return true;
  }
  const model = (gen.model || "").toLowerCase();
  if (
    model.includes("tool engine") ||
    model.startsWith("tool_") ||
    model.startsWith("tool-")
  ) {
    return true;
  }
  const prompt = (gen.prompt || "").toLowerCase();
  if (
    prompt.startsWith("ai expand") ||
    prompt.startsWith("ai background") ||
    prompt.startsWith("background cutout") ||
    prompt.startsWith("ai 4k upscale") ||
    prompt.startsWith("product detail") ||
    prompt.startsWith("marketing poster") ||
    prompt.startsWith("ai tool edit") ||
    prompt.includes("rmbg-") ||
    prompt.includes("(rmbg")
  ) {
    return true;
  }
  return false;
}

/**
 * Ensures any generated image (data URI, blob URL, or external temporary URL like
 * gen.pollinations.ai) is uploaded to the Supabase `user_generations` bucket so it
 * persists across devices and never expires or breaks behind third-party quotas.
 */
async function ensurePersistedInUserGenerations(
  imageUrl: string,
  userId?: string,
  idHint?: string
): Promise<string> {
  if (!imageUrl || typeof window === "undefined") return imageUrl;
  if (imageUrl.includes("/storage/v1/object/public/user_generations/")) {
    return imageUrl;
  }

  const supabase = createClient();
  if (!supabase || !userId) return imageUrl;

  try {
    const res = await fetch(imageUrl);
    if (!res.ok) return imageUrl;

    const blob = await res.blob();
    if (!blob || blob.size === 0) return imageUrl;

    const contentType = blob.type && blob.type.startsWith("image/") ? blob.type : "image/png";
    const ext = contentType.includes("webp")
      ? "webp"
      : contentType.includes("jpeg") || contentType.includes("jpg")
      ? "jpg"
      : "png";
    const safeHint = (idHint || "gen").replace(/[^a-zA-Z0-9_-]/g, "_").slice(0, 48);
    const storagePath = `generations/${userId}/${safeHint}_${Date.now()}.${ext}`;

    const { error: uploadError } = await supabase.storage
      .from("user_generations")
      .upload(storagePath, blob, {
        contentType,
        cacheControl: "31536000",
        upsert: true,
      });

    if (uploadError) {
      console.warn("[Storage] user_generations upload skipped:", uploadError.message);
      return imageUrl;
    }

    const { data: pub } = supabase.storage
      .from("user_generations")
      .getPublicUrl(storagePath);

    return pub?.publicUrl || imageUrl;
  } catch (err) {
    console.warn("[Storage] Failed to persist image to user_generations:", err);
    return imageUrl;
  }
}

/* ── Save or Update a Generation in DB & Cache (User Associated & Supabase Synced) ────── */
export async function saveGeneration(
  gen: Omit<Generation, "id" | "created_at">,
  userIdentifier?: string,
  existingId?: string | null
): Promise<Generation> {
  const cleanPrompt = (gen.prompt || "").trim();
  if (!cleanPrompt || cleanPrompt.length < 3 || cleanPrompt.toLowerCase().startsWith("hrll")) {
    throw new Error("Invalid prompt");
  }

  const resolvedUserEmail = gen.user_email || (userIdentifier && userIdentifier.includes("@") ? userIdentifier : undefined);
  let resolvedUserId = gen.user_id || (userIdentifier && !userIdentifier.includes("@") && userIdentifier !== "default" && userIdentifier !== "guest" ? userIdentifier : undefined);

  if (!resolvedUserId) {
    const supabase = createClient();
    if (supabase) {
      try {
        const { data } = await supabase.auth.getSession();
        if (data?.session?.user?.id) {
          resolvedUserId = data.session.user.id;
        }
      } catch {}
    }
  }

  const key = getUserGenerationsKey(userIdentifier || resolvedUserEmail || resolvedUserId || "guest");

  let targetId = (gen as any).id || existingId || null;
  let isUpdate = false;

  // Check if targetId exists in cache
  if (targetId && typeof window !== "undefined") {
    try {
      const cached = localStorage.getItem(key);
      const current: Generation[] = cached ? JSON.parse(cached) : [];
      if (current.some((g) => g.id === targetId)) {
        isUpdate = true;
      }
    } catch {}
  }

  if (!targetId) {
    targetId = safeUUID();
  }

  // Persist any non-Supabase image URL (data URI, Pollinations fallback, etc.) into `user_generations`
  const persistedImageUrl = await ensurePersistedInUserGenerations(
    gen.image_url,
    resolvedUserId,
    targetId
  );

  const savedGen: Generation = {
    ...gen,
    image_url: persistedImageUrl,
    id: targetId,
    prompt: cleanPrompt,
    user_email: resolvedUserEmail,
    user_id: resolvedUserId,
    created_at: new Date().toISOString(),
  };

  // 1. Optimistically update local cache immediately (0ms delay)
  if (typeof window !== "undefined") {
    try {
      const cached = localStorage.getItem(key);
      const current: Generation[] = cached ? JSON.parse(cached) : [];
      const cleanCurrent = Array.isArray(current)
        ? current.filter((g) => !["gen-1", "gen-2", "gen-3", "gen-4", "gen-5"].includes(g.id))
        : [];
      
      const filtered = cleanCurrent.filter((g) => g.id !== targetId);
      const updated = [savedGen, ...filtered].slice(0, 50);
      localStorage.setItem(key, JSON.stringify(updated));

      // Also update default key if distinct
      if (key !== GENERATIONS_KEY) {
        try {
          const defCached = localStorage.getItem(GENERATIONS_KEY);
          const defCurrent: Generation[] = defCached ? JSON.parse(defCached) : [];
          const defClean = Array.isArray(defCurrent)
            ? defCurrent.filter((g) => !["gen-1", "gen-2", "gen-3", "gen-4", "gen-5"].includes(g.id))
            : [];
          const defFiltered = defClean.filter((g) => g.id !== targetId);
          localStorage.setItem(GENERATIONS_KEY, JSON.stringify([savedGen, ...defFiltered].slice(0, 50)));
        } catch {}
      }

      window.dispatchEvent(new Event("craftai_generations_updated"));
    } catch {
      // Ignore
    }
  }

  // 2. Persist to live Supabase jobs table via authenticated client (RLS)
  const supabase = createClient();
  if (supabase && resolvedUserId) {
    try {
      const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
      const dbId = uuidRegex.test(targetId) ? targetId : safeUUID();
      const { error: jobErr } = await supabase.from("jobs").upsert(
        {
          id: dbId,
          job_id: targetId,
          user_id: resolvedUserId,
          type: gen.type || "IMAGE_GEN",
          status: "completed",
          prompt: cleanPrompt,
          prompt_text: cleanPrompt,
          preview_image_url: savedGen.image_url,
          preview_url: savedGen.image_url,
          credits_deducted: gen.credits_deducted || 0,
          is_download_unlocked: gen.is_download_unlocked || false,
        },
        { onConflict: "job_id" }
      );
      if (jobErr) {
        console.warn("Supabase job sync error:", jobErr.message);
      }
    } catch (e) {
      console.warn("Supabase job sync error:", e);
    }
  }

  return savedGen;
}

/* ── Delete Generation from DB & Cache (Permanent & User-Scoped) ── */
export async function deleteGeneration(id: string, userIdentifier?: string): Promise<void> {
  const keysToClean = [
    getUserGenerationsKey(userIdentifier),
    GENERATIONS_KEY,
    "craftai_db_bookmarks_v1",
  ];

  if (typeof window !== "undefined") {
    try {
      keysToClean.forEach((key) => {
        const cached = localStorage.getItem(key);
        if (cached) {
          const parsed = JSON.parse(cached);
          if (Array.isArray(parsed)) {
            // Remove the deleted generation AND ensure static seeds are never retained
            const filtered = parsed.filter(
              (g: Generation) => g.id !== id && !["gen-1", "gen-2", "gen-3", "gen-4", "gen-5"].includes(g.id)
            );
            localStorage.setItem(key, JSON.stringify(filtered));
          }
        }
      });
      window.dispatchEvent(new Event("craftai_generations_updated"));
    } catch {
      // Ignore
    }
  }

  const supabase = createClient();
  if (supabase) {
    try {
      await supabase.from("jobs").delete().eq("id", id);
    } catch {}
  }

  // Trigger atomic backend storage & database asset purge
  try {
    deleteLibraryAsset(id).catch(() => {});
  } catch {}
}

/* ── Fetch Single Artwork by ID ──────────────────────────────── */
export async function fetchArtworkById(id: string): Promise<Artwork | null> {
  const all = await fetchArtworks();
  return all.find((a) => a.id === id) ?? null;
}

/* ── Bookmarks / Private Saved Cache Key ─────────────────────── */
export const BOOKMARKS_KEY = "craftai_db_bookmarks_v1";

/* ── Publish Artwork to Explore Gallery & DB (§3.3 & §3.7) ───── */
export async function publishArtwork(params: {
  prompt: string;
  image_url: string;
  title?: string;
  category?: string;
  model?: string;
  aspect_ratio?: string;
  user_id?: string;
  author_id?: string;
  author_name?: string;
  author_handle?: string;
  author_avatar?: string;
}): Promise<Artwork> {
  const cleanPrompt = (params.prompt || "").trim();
  const cleanTitle =
    params.title?.trim() ||
    (cleanPrompt.length > 36 ? `${cleanPrompt.slice(0, 36)}...` : cleanPrompt || "Studio Artwork");
  const chosenCategory = params.category?.trim() || "Photorealism";
  const imageUrl = (params.image_url || "").trim();

  // 1. Cloud URL Check: only allow http:// or https:// URLs
  if (!/^https?:\/\//i.test(imageUrl)) {
    throw new Error("Only cloud HTTPS image URLs can be published to Explore.");
  }

  const supabase = createClient();
  const creatorId = params.user_id || params.author_id;
  const realAvatar =
    params.author_avatar && /^https?:\/\//i.test(params.author_avatar)
      ? params.author_avatar
      : "";

  // 2. Duplicate Publish Guard
  if (supabase && creatorId) {
    const { data: existing } = await supabase
      .from("explore_prompts")
      .select("id")
      .eq("author_id", creatorId)
      .eq("preview_image_url", imageUrl)
      .maybeSingle();

    if (existing) {
      throw new Error("Already Published");
    }
  }

  let publishedId = `art-${Date.now()}`;

  // 3. Persist to explore_prompts first with accurate initial metadata (0 counts)
  if (supabase) {
    const { data: epInserted, error: epErr } = await supabase
      .from("explore_prompts")
      .insert([
        {
          title: cleanTitle,
          prompt: cleanPrompt,
          masked_summary: `${chosenCategory} • Masterpiece • [Secret Recipe Encrypted]`,
          masked_prompt_summary: `${chosenCategory} • Masterpiece • [Secret Recipe Encrypted]`,
          preview_url: imageUrl,
          preview_image_url: imageUrl,
          image_url: imageUrl,
          model_used: params.model || "FLUX.1 Schnell",
          category: chosenCategory,
          author_name: params.author_name || "Creator",
          author_handle: params.author_handle || "@creator",
          author_avatar: realAvatar,
          author_id: creatorId,
          likes_count: 0,
          remixes_count: 0,
          total_remixes: 0,
          downloads_count: 0,
          is_marketplace_public: true,
          base_remix_fee: 4.0,
          author_royalty_cut: 1.6,
        },
      ])
      .select("id")
      .single();

    if (epErr || !epInserted?.id) {
      throw new Error(epErr?.message || "Failed to publish creation to Explore.");
    }
    publishedId = String(epInserted.id);

    // 4. Mirror to artworks using the exact same id (valid columns only)
    try {
      await supabase.from("artworks").insert([
        {
          id: publishedId,
          title: cleanTitle,
          prompt: cleanPrompt,
          image_url: imageUrl,
          model: params.model || "FLUX.1 Schnell",
          category: chosenCategory,
          likes_count: 0,
          remixes_count: 0,
          author_name: params.author_name || "Creator",
          author_handle: params.author_handle || "@creator",
          author_avatar: realAvatar,
          seed: Math.floor(Math.random() * 9000) + 1000,
          width: 512,
          height: 512,
          user_id: creatorId,
        },
      ]);
    } catch (err) {
      console.debug("[Supabase] artworks publish sync notice:", err);
    }
  }

  const newArt: Artwork = {
    id: publishedId,
    title: cleanTitle,
    prompt: cleanPrompt,
    image_url: imageUrl,
    fallback_url: imageUrl,
    model: params.model || "FLUX.1 Schnell",
    category: chosenCategory,
    likes_count: 0,
    author_name: params.author_name || "Creator",
    author_handle: params.author_handle || "@creator",
    author_avatar: realAvatar,
    seed: Math.floor(Math.random() * 9000) + 1000,
    width: 512,
    height: 512,
    created_at: new Date().toISOString(),
  };

  // Update local Explore Gallery cache
  if (typeof window !== "undefined") {
    try {
      const current = await fetchArtworks();
      const updated = [newArt, ...current.filter((a) => a.id !== newArt.id)];
      localStorage.setItem(ARTWORKS_KEY, JSON.stringify(updated));
      window.dispatchEvent(new Event("craftai_artworks_updated"));
    } catch {
      // Ignore
    }
  }

  return newArt;
}

/* ── Save Private Artwork / Bookmark ─────────────────────────── */
export interface CollectionFolder {
  id: string;
  name: string;
  cover_image_url?: string;
  is_default?: boolean;
  items: Array<{
    id: string;
    image_url: string;
    explore_prompt_id?: string | null;
    job_id?: string | null;
    created_at?: string;
  }>;
}

export async function fetchCollections(userId?: string): Promise<CollectionFolder[]> {
  const supabase = createClient();
  if (!supabase) return [];
  let effectiveUserId = userId && !userId.includes("@") && userId !== "default" && userId !== "guest" ? userId : undefined;
  if (!effectiveUserId) {
    try {
      const { data } = await supabase.auth.getSession();
      effectiveUserId = data?.session?.user?.id;
    } catch {}
  }
  if (!effectiveUserId) return [];

  try {
    const { data: cols } = await supabase
      .from("collections")
      .select("id,name,cover_image_url,is_default,created_at")
      .eq("user_id", effectiveUserId)
      .order("created_at", { ascending: true });

    const { data: items } = await supabase
      .from("collection_items")
      .select("id,collection_id,image_url,explore_prompt_id,job_id,created_at")
      .eq("user_id", effectiveUserId)
      .order("created_at", { ascending: false });

    const byCol: Record<string, CollectionFolder["items"]> = {};
    (items || []).forEach((it: any) => {
      const cid = String(it.collection_id || "");
      if (!byCol[cid]) byCol[cid] = [];
      byCol[cid].push({
        id: String(it.id),
        image_url: String(it.image_url || ""),
        explore_prompt_id: it.explore_prompt_id || null,
        job_id: it.job_id || null,
        created_at: it.created_at,
      });
    });

    return (cols || []).map((c: any) => ({
      id: String(c.id),
      name: String(c.name || "Saved"),
      cover_image_url: c.cover_image_url || byCol[String(c.id)]?.[0]?.image_url || undefined,
      is_default: Boolean(c.is_default),
      items: byCol[String(c.id)] || [],
    }));
  } catch (err) {
    console.warn("[fetchCollections] notice:", err);
    return [];
  }
}

export async function createCollection(name: string, userId?: string): Promise<CollectionFolder | null> {
  const cleanName = name.trim();
  if (!cleanName) return null;
  const supabase = createClient();
  if (!supabase) return null;
  let effectiveUserId = userId && !userId.includes("@") && userId !== "default" && userId !== "guest" ? userId : undefined;
  if (!effectiveUserId) {
    try {
      const { data } = await supabase.auth.getSession();
      effectiveUserId = data?.session?.user?.id;
    } catch {}
  }
  if (!effectiveUserId) return null;

  try {
    const { data, error } = await supabase
      .from("collections")
      .insert({
        user_id: effectiveUserId,
        name: cleanName,
        is_default: false,
        is_private: true,
      })
      .select("id,name,cover_image_url,is_default")
      .single();
    if (!error && data) {
      if (typeof window !== "undefined") {
        window.dispatchEvent(new Event("craftai_bookmarks_updated"));
      }
      return {
        id: String(data.id),
        name: String(data.name),
        cover_image_url: data.cover_image_url || undefined,
        is_default: Boolean(data.is_default),
        items: [],
      };
    }
  } catch (err) {
    console.warn("[createCollection] notice:", err);
  }
  return null;
}

export async function deleteCollection(collectionId: string): Promise<void> {
  const supabase = createClient();
  if (!supabase || !collectionId) return;
  try {
    await supabase.from("collection_items").delete().eq("collection_id", collectionId);
    await supabase.from("collections").delete().eq("id", collectionId);
    if (typeof window !== "undefined") {
      window.dispatchEvent(new Event("craftai_bookmarks_updated"));
    }
  } catch (err) {
    console.warn("[deleteCollection] notice:", err);
  }
}

export async function savePrivateArtwork(params: {
  id?: string;
  prompt: string;
  image_url: string;
  model?: string;
  aspect_ratio?: string;
  user_id?: string;
  collectionId?: string;
}): Promise<Generation> {
  const cleanPrompt = (params.prompt || "").trim();
  const savedItem: Generation = {
    id: params.id || `saved-${Date.now()}`,
    original_id: params.id,
    prompt: cleanPrompt,
    image_url: params.image_url,
    model: params.model || "Flux Schnell",
    aspect_ratio: params.aspect_ratio || "1:1",
    created_at: new Date().toISOString(),
    user_id: params.user_id,
  };

  if (typeof window !== "undefined") {
    try {
      const existing: Generation[] = JSON.parse(localStorage.getItem(BOOKMARKS_KEY) || "[]");
      const updated = [
        savedItem,
        ...existing.filter(
          (item) =>
            item.image_url !== savedItem.image_url &&
            item.id !== savedItem.id &&
            (!params.id || (item.original_id !== params.id && item.id !== params.id))
        ),
      ];
      localStorage.setItem(BOOKMARKS_KEY, JSON.stringify(updated));
      window.dispatchEvent(new Event("craftai_bookmarks_updated"));
    } catch {
      // Ignore
    }
  }

  // Cross-device sync to Supabase collection_items
  const supabase = createClient();
  let effectiveUserId = params.user_id;
  if (!effectiveUserId || effectiveUserId.includes("@") || effectiveUserId === "default") {
    if (supabase) {
      try {
        const { data } = await supabase.auth.getSession();
        if (data?.session?.user?.id) effectiveUserId = data.session.user.id;
      } catch {}
    }
  }

  if (supabase && effectiveUserId && !effectiveUserId.includes("@") && effectiveUserId !== "default" && effectiveUserId !== "guest") {
    try {
      // 1. Use chosen collectionId or find/create default "All Saved" collection for this user
      let collectionId: string | null = params.collectionId || null;
      if (!collectionId) {
        const { data: defaultCols } = await supabase
          .from("collections")
          .select("id")
          .eq("user_id", effectiveUserId)
          .eq("name", "All Saved")
          .limit(1);

        if (defaultCols && defaultCols.length > 0) {
          collectionId = defaultCols[0].id;
        } else {
          const { data: createdCol } = await supabase
            .from("collections")
            .insert({
              user_id: effectiveUserId,
              name: "All Saved",
              is_default: true,
              is_private: true,
            })
            .select("id")
            .single();
          if (createdCol) collectionId = createdCol.id;
        }
      }

      if (collectionId) {
        const itemId = params.id || `item_${Date.now()}`;
        const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(itemId);

        const payload: Record<string, any> = {
          collection_id: collectionId,
          user_id: effectiveUserId,
          image_url: params.image_url,
        };
        if (isUuid) {
          // Determine whether itemId belongs to `jobs` or `explore_prompts` to satisfy FK constraints
          const { data: jobRow } = await supabase
            .from("jobs")
            .select("id")
            .eq("id", itemId)
            .limit(1)
            .maybeSingle();
          if (jobRow?.id) {
            payload.job_id = itemId;
          } else {
            payload.explore_prompt_id = itemId;
          }
        }

        const { error: insertErr } = await supabase.from("collection_items").insert(payload);
        if (insertErr) {
          console.warn("[savePrivateArtwork] collection_items insert error:", insertErr.message);
        }

        // Update collection cover image if null
        await supabase
          .from("collections")
          .update({ cover_image_url: params.image_url, updated_at: new Date().toISOString() })
          .eq("id", collectionId)
          .is("cover_image_url", null);
      }
    } catch (err) {
      console.warn("[savePrivateArtwork] Supabase sync notice:", err);
    }
  }

  return savedItem;
}

/* ── Remove Saved Private Artwork / Bookmark ─────────────────── */
export async function removePrivateArtwork(imageUrlOrId: string, userId?: string): Promise<void> {
  if (typeof window !== "undefined") {
    try {
      const existing: Generation[] = JSON.parse(localStorage.getItem(BOOKMARKS_KEY) || "[]");
      const updated = existing.filter(
        (item) =>
          item.id !== imageUrlOrId &&
          item.original_id !== imageUrlOrId &&
          item.image_url !== imageUrlOrId
      );
      localStorage.setItem(BOOKMARKS_KEY, JSON.stringify(updated));
      window.dispatchEvent(new Event("craftai_bookmarks_updated"));
    } catch {}
  }

  const supabase = createClient();
  let effectiveUserId = userId;
  if (!effectiveUserId || effectiveUserId.includes("@") || effectiveUserId === "default") {
    if (supabase) {
      try {
        const { data } = await supabase.auth.getSession();
        if (data?.session?.user?.id) effectiveUserId = data.session.user.id;
      } catch {}
    }
  }

  if (supabase && effectiveUserId && !effectiveUserId.includes("@") && effectiveUserId !== "default" && effectiveUserId !== "guest") {
    try {
      const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(imageUrlOrId);
      const orFilter = isUuid
        ? `image_url.eq.${imageUrlOrId},explore_prompt_id.eq.${imageUrlOrId},job_id.eq.${imageUrlOrId}`
        : `image_url.eq.${imageUrlOrId}`;
      await supabase
        .from("collection_items")
        .delete()
        .eq("user_id", effectiveUserId)
        .or(orFilter);
    } catch (err) {
      console.warn("[removePrivateArtwork] Supabase delete notice:", err);
    }
  }
}

export function isArtworkBookmarked(idOrUrl?: string, secondaryUrl?: string): boolean {
  if (!idOrUrl && !secondaryUrl) return false;
  if (typeof window !== "undefined") {
    try {
      const existing: Generation[] = JSON.parse(localStorage.getItem(BOOKMARKS_KEY) || "[]");
      return existing.some((item) => {
        if (idOrUrl) {
          if (item.id === idOrUrl || item.original_id === idOrUrl || item.image_url === idOrUrl) return true;
        }
        if (secondaryUrl) {
          if (item.image_url === secondaryUrl || item.id === secondaryUrl || item.original_id === secondaryUrl) return true;
        }
        return false;
      });
    } catch {}
  }
  return false;
}

/* ── Fetch Saved Bookmarks (Synced to Supabase collection_items with local cache) ── */
export async function fetchBookmarks(userIdentifier?: string): Promise<Generation[]> {
  const supabase = createClient();
  let effectiveUserId = userIdentifier && !userIdentifier.includes("@") && userIdentifier !== "default" && userIdentifier !== "guest"
    ? userIdentifier
    : undefined;

  if (!effectiveUserId && supabase) {
    try {
      const { data } = await supabase.auth.getSession();
      if (data?.session?.user?.id) effectiveUserId = data.session.user.id;
    } catch {}
  }

  if (supabase && effectiveUserId) {
    try {
      const { data, error } = await supabase
        .from("collection_items")
        .select("*")
        .eq("user_id", effectiveUserId)
        .order("created_at", { ascending: false });

      if (!error && Array.isArray(data)) {
        // Enrich saved items with real titles/prompts from explore_prompts when available
        const exploreIds = Array.from(
          new Set(
            data
              .map((item: any) => item.explore_prompt_id)
              .filter((v: any): v is string => typeof v === "string" && v.length > 0)
          )
        );
        const exploreMap: Record<string, { title?: string; prompt?: string; category?: string; model?: string; aspect_ratio?: string }> = {};
        if (exploreIds.length > 0) {
          try {
            const { data: epRows } = await supabase
              .from("explore_prompts")
              .select("id,title,prompt,category,model,aspect_ratio")
              .in("id", exploreIds);
            if (Array.isArray(epRows)) {
              for (const ep of epRows) {
                exploreMap[ep.id] = ep;
              }
            }
          } catch {}
        }

        const jobIds = Array.from(
          new Set(
            data
              .map((item: any) => item.job_id)
              .filter((v: any): v is string => typeof v === "string" && v.length > 0)
          )
        );
        const jobMap: Record<string, { prompt?: string; category?: string; model?: string; aspect_ratio?: string }> = {};
        if (jobIds.length > 0) {
          try {
            const { data: jobRows } = await supabase
              .from("generation_jobs")
              .select("id,prompt,category,model,aspect_ratio")
              .in("id", jobIds);
            if (Array.isArray(jobRows)) {
              for (const jr of jobRows) {
                jobMap[jr.id] = jr;
              }
            }
          } catch {}
        }

        const seenKeys = new Set<string>();
        const mapped: Generation[] = [];
        for (const item of data as any[]) {
          const itemId = item.job_id || item.explore_prompt_id || item.id;
          const dedupeKey = `${itemId}::${item.image_url || ""}`;
          if (seenKeys.has(dedupeKey)) continue;
          seenKeys.add(dedupeKey);

          const ep = item.explore_prompt_id ? exploreMap[item.explore_prompt_id] : undefined;
          const jr = item.job_id ? jobMap[item.job_id] : undefined;
          mapped.push({
            id: itemId,
            original_id: item.job_id || item.explore_prompt_id || item.id,
            prompt: ep?.title || ep?.prompt || jr?.prompt || "Saved Artwork",
            category: ep?.category || jr?.category,
            image_url: item.image_url,
            model: ep?.model || jr?.model || "Saved Bookmark",
            aspect_ratio: ep?.aspect_ratio || jr?.aspect_ratio || "1:1",
            created_at: item.created_at,
            user_id: item.user_id,
          });
        }
        if (typeof window !== "undefined") {
          localStorage.setItem(BOOKMARKS_KEY, JSON.stringify(mapped));
        }
        return mapped;
      }
    } catch (err) {
      console.warn("[fetchBookmarks] DB query notice:", err);
    }
  }

  if (typeof window !== "undefined") {
    try {
      const existing = JSON.parse(localStorage.getItem(BOOKMARKS_KEY) || "[]");
      if (Array.isArray(existing) && existing.length > 0) return existing;
    } catch {}
  }
  return [];
}

/* ── Fetch Single Generation by ID ──────────────────────────── */
export async function fetchGenerationById(
  id: string,
  userIdentifier?: string
): Promise<Generation | null> {
  const gens = await fetchGenerations(userIdentifier);
  const found = gens.find((g) => g.id === id);
  if (found) return found;
  const bookmarks = await fetchBookmarks();
  return bookmarks.find((g) => g.id === id) || null;
}

/* ── Wallet & Credits Ledger ─────────────────────────────────── */
const WALLET_KEY_PREFIX = "craftai_wallet_";

export async function fetchWallet(userIdentifier?: string): Promise<Wallet> {
  const cleanKey = getUserGenerationsKey(userIdentifier);
  const key = `${WALLET_KEY_PREFIX}${cleanKey}`;

  // Try Supabase wallets table FIRST when authenticated so balance is never stale
  const supabase = createClient();
  let effectiveUserId = userIdentifier;
  if ((!effectiveUserId || effectiveUserId.includes("default") || effectiveUserId.includes("@")) && supabase) {
    try {
      const { data } = await supabase.auth.getSession();
      if (data.session?.user?.id) {
        effectiveUserId = data.session.user.id;
      }
    } catch {}
  }

  if (supabase && effectiveUserId && !effectiveUserId.includes("default") && !effectiveUserId.includes("@")) {
    try {
      const { data, error } = await supabase
        .from("wallets")
        .select("*")
        .eq("user_id", effectiveUserId)
        .maybeSingle();
      if (error) {
        const msg = String(error.message || "").toLowerCase();
        const code = String((error as { code?: string }).code || "");
        if (
          typeof window !== "undefined" &&
          (code === "401" ||
            code === "403" ||
            code === "PGRST301" ||
            msg.includes("jwt") ||
            msg.includes("does not exist"))
        ) {
          window.dispatchEvent(new CustomEvent("craftai_session_expired"));
        }
      }
      if (data) {
        const welcomeCol = Number(data.welcome_credits_balance ?? 0);
        const legacyFreeCol = Number(data.free_daily_balance ?? 0);
        const freeDaily = welcomeCol > 0 ? welcomeCol : legacyFreeCol;
        const purchased = Number(data.purchased_balance ?? 0);
        const royalties = Number(data.earned_royalty_balance ?? 0);
        const totalCredits = Number(data.credits ?? (freeDaily + purchased + royalties));
        const resolved: Wallet = {
          user_id: data.user_id || effectiveUserId || "user_default",
          credits: totalCredits,
          purchased_balance: purchased,
          earned_royalty_balance: royalties,
          welcome_credits_balance: freeDaily,
        };
        if (typeof window !== "undefined")
          localStorage.setItem(key, JSON.stringify(resolved));
        return resolved;
      }
    } catch {}
  }

  if (typeof window !== "undefined") {
    try {
      const cached = localStorage.getItem(key);
      if (cached) {
        const parsed = JSON.parse(cached);
        if (parsed && typeof parsed === "object") {
          return {
            user_id: parsed.user_id || userIdentifier || "user_default",
            credits: typeof parsed.credits === "number" ? parsed.credits : 0,
            purchased_balance:
              typeof parsed.purchased_balance === "number"
                ? parsed.purchased_balance
                : 0,
            earned_royalty_balance:
              typeof parsed.earned_royalty_balance === "number"
                ? parsed.earned_royalty_balance
                : 0,
            welcome_credits_balance:
              typeof parsed.welcome_credits_balance === "number"
                ? parsed.welcome_credits_balance
                : 0,
          };
        }
      }
    } catch {}
  }

  // Default initial wallet (do not attempt client-side RLS-blocked upsert)
  const defaultWallet: Wallet = {
    user_id: effectiveUserId || userIdentifier || "user_default",
    credits: 0,
    purchased_balance: 0,
    earned_royalty_balance: 0,
    welcome_credits_balance: 0,
  };
  return defaultWallet;
}

export async function topUpCredits(
  _amount: number,
  _userIdentifier?: string
): Promise<Wallet> {
  throw new Error("Client-side wallet top-up is disabled. Use verified Razorpay checkout.");
}

/**
 * 2-Credit Download Paywall Gate
 * If is_download_unlocked is true, re-download is 100% free (Idempotent).
 * If false, deducts 2 credits from wallet, marks job as unlocked, and returns true.
 */
export async function unlockGenerationDownload(
  id: string,
  userIdentifier?: string
): Promise<{
  success: boolean;
  creditsLeft: number;
  wasAlreadyUnlocked: boolean;
  insufficientCredits?: boolean;
  error?: string;
}> {
  const key = getUserGenerationsKey(userIdentifier);
  const wallet = await fetchWallet(userIdentifier);

  let gen: Generation | null = null;
  let gens: Generation[] = [];

  if (typeof window !== "undefined") {
    try {
      gens = JSON.parse(localStorage.getItem(key) || "[]");
      gen = gens.find((g) => g.id === id) || null;
    } catch {}
  }

  // Idempotent: already unlocked
  if (gen?.is_download_unlocked) {
    return { success: true, creditsLeft: wallet.credits, wasAlreadyUnlocked: true };
  }

  const supabase = createClient();
  const sessionRes = supabase ? await supabase.auth.getSession() : null;
  const accessToken = sessionRes?.data?.session?.access_token;
  if (!accessToken) {
    return { success: false, creditsLeft: wallet.credits, wasAlreadyUnlocked: false };
  }

  // Server-authoritative 4K unlock via FastAPI Backend (atomic WalletService deduction)
  try {
    const rawBackend =
      process.env.NEXT_PUBLIC_API_BASE_URL ||
      process.env.NEXT_PUBLIC_BACKEND_URL ||
      process.env.NEXT_PUBLIC_API_URL ||
      "https://137.23.35.118.sslip.io/api/v1";
    const cleanBase = rawBackend.replace(/\/+$/, "");
    const apiBase = cleanBase.endsWith("/api/v1") ? cleanBase : `${cleanBase}/api/v1`;

    const res = await fetch(`${apiBase}/library/${encodeURIComponent(id)}/unlock-download`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
    });
    if (!res.ok) {
      if ((res.status === 401 || res.status === 403) && typeof window !== "undefined") {
        window.dispatchEvent(new CustomEvent("craftai_session_expired"));
      }
      let errMsg = "Could not unlock 4K download right now.";
      try {
        const errBody = await res.json();
        errMsg = errBody?.detail || errBody?.message || errMsg;
      } catch {}
      return {
        success: false,
        creditsLeft: wallet.credits,
        wasAlreadyUnlocked: false,
        insufficientCredits: res.status === 402,
        error: errMsg,
      };
    }
    const payload = await res.json();
    const creditsLeft =
      typeof payload?.credits_left === "number" ? payload.credits_left : Math.max(0, wallet.credits - 2);
    const updatedWallet: Wallet = {
      ...wallet,
      credits: creditsLeft,
    };

    if (typeof window !== "undefined") {
      localStorage.setItem(`${WALLET_KEY_PREFIX}${key}`, JSON.stringify(updatedWallet));
      if (gens.length > 0) {
        const updatedGens = gens.map((g) =>
          g.id === id ? { ...g, is_download_unlocked: true } : g
        );
        localStorage.setItem(key, JSON.stringify(updatedGens));
        window.dispatchEvent(new Event("craftai_generations_updated"));
      }
      window.dispatchEvent(new Event("craftai_wallet_updated"));
    }

    return {
      success: true,
      creditsLeft,
      wasAlreadyUnlocked: Boolean(payload?.was_already_unlocked),
    };
  } catch {
    return {
      success: false,
      creditsLeft: wallet.credits,
      wasAlreadyUnlocked: false,
      insufficientCredits: false,
      error: "Network error while unlocking 4K download. Please try again.",
    };
  }
}

/* ── Dynamic Razorpay Credit Packages & Ledger (§7) ────────── */
export const CANONICAL_CREDIT_PACKAGES: CreditPackage[] = [
  {
    id: "pack_starter_99",
    package_id: "pack_starter_99",
    name: "Starter Pack",
    price_inr: 99,
    credits: 100,
    bonus_credits: 0,
    badge: "Great for Beginners",
    is_popular: false,
    sort_order: 1,
    is_active: true,
  },
  {
    id: "pack_creator_249",
    package_id: "pack_creator_249",
    name: "Creator Pack",
    price_inr: 249,
    credits: 250,
    bonus_credits: 50,
    badge: "Most Popular ★",
    is_popular: true,
    sort_order: 2,
    is_active: true,
  },
  {
    id: "pack_pro_499",
    package_id: "pack_pro_499",
    name: "Pro Studio",
    price_inr: 499,
    credits: 500,
    bonus_credits: 150,
    badge: "Best Value • 30% Bonus",
    is_popular: false,
    sort_order: 3,
    is_active: true,
  },
  {
    id: "pack_master_999",
    package_id: "pack_master_999",
    name: "Agency / Master",
    price_inr: 999,
    credits: 1000,
    bonus_credits: 500,
    badge: "Mega Saver • 50% Bonus",
    is_popular: false,
    sort_order: 4,
    is_active: true,
  },
];

export async function fetchCreditPackages(): Promise<CreditPackage[]> {
  const supabase = createClient();
  if (supabase) {
    try {
      const { data, error } = await supabase
        .from("credit_packages")
        .select("*")
        .eq("is_active", true)
        .order("sort_order", { ascending: true });
      if (!error && Array.isArray(data) && data.length > 0) {
        return data.map((p: any) => ({
          id: p.id || p.package_id,
          package_id: p.package_id || p.id,
          name: p.name,
          price_inr: Number(p.price_inr) || 99,
          credits: Number(p.credits) || 100,
          bonus_credits: Number(p.bonus_credits) || 0,
          badge: p.badge || undefined,
          is_popular: Boolean(p.is_popular),
          sort_order: Number(p.sort_order) || 0,
          is_active: Boolean(p.is_active),
        }));
      }
    } catch (err) {
      console.warn("[fetchCreditPackages] DB query fallback:", err);
    }
  }
  return CANONICAL_CREDIT_PACKAGES;
}

export async function fetchWalletLedger(userIdentifier?: string): Promise<WalletLedgerItem[]> {
  const cleanKey = getUserGenerationsKey(userIdentifier);
  const cacheKey = `craftai_ledger_${cleanKey}`;

  const supabase = createClient();
  let effectiveUserId = userIdentifier;
  if ((!effectiveUserId || effectiveUserId.includes("default") || effectiveUserId.includes("@")) && supabase) {
    try {
      const { data } = await supabase.auth.getSession();
      if (data.session?.user?.id) {
        effectiveUserId = data.session.user.id;
      }
    } catch {}
  }

  if (supabase && effectiveUserId && !effectiveUserId.includes("default") && !effectiveUserId.includes("@")) {
    try {
      const { data, error } = await supabase
        .from("wallet_ledger")
        .select("*")
        .eq("user_id", effectiveUserId)
        .order("created_at", { ascending: false })
        .limit(30);
      if (!error && Array.isArray(data)) {
        const mapped: WalletLedgerItem[] = data.map((item: any) => ({
          id: item.id || `tx_${Math.random().toString(36).substring(2, 9)}`,
          user_id: item.user_id,
          amount: Number(item.amount ?? item.credits) || 0,
          balance_after: Number(item.balance_after) || 0,
          event_type: item.tx_type || item.event_type || item.transaction_type || "transaction",
          description: item.description || "Credit Transaction",
          reference_id: item.reference_id || item.razorpay_payment_id || undefined,
          created_at: item.created_at || new Date().toISOString(),
        }));
        if (typeof window !== "undefined") {
          localStorage.setItem(cacheKey, JSON.stringify(mapped));
        }
        return mapped;
      }
    } catch (err) {
      console.warn("[fetchWalletLedger] DB query fallback:", err);
    }
  }

  if (typeof window !== "undefined") {
    try {
      const cached = localStorage.getItem(cacheKey);
      if (cached) {
        const parsed = JSON.parse(cached);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {}
  }

  return [];
}

/* ── Dynamic App Templates (DRM-safe v_public_templates) ─────── */
export interface PublicTemplateItem {
  id: string;
  slug: string;
  app_mode: "basic" | "pro";
  category_slug: string;
  title: string;
  tagline?: string;
  cta_label: string;
  preview_image_url: string;
  preview_video_url?: string;
  render_mode: "local_compose" | "ai_face_swap" | "ai_generate" | "retro_print";
  default_overlay_text?: string;
  max_photos: number;
  face_lock: boolean;
  credit_cost: number;
  religion_tags: string[];
  language_codes: string[];
  is_trending: boolean;
  sort_order: number;
}

const PUBLIC_TEMPLATES_KEY = "craftai_db_public_templates_v1";

function normalizePublicTemplate(item: PublicTemplateItem): PublicTemplateItem {
  return {
    ...item,
    preview_image_url: item.preview_image_url?.startsWith("asset://")
      ? item.preview_image_url.replace(/^asset:\/\//, "/")
      : item.preview_image_url,
    preview_video_url: item.preview_video_url?.startsWith("asset://")
      ? item.preview_video_url.replace(/^asset:\/\//, "/")
      : item.preview_video_url,
  };
}

export async function fetchPublicTemplates(
  appMode: "basic" | "pro" = "basic",
  categorySlug?: string
): Promise<PublicTemplateItem[]> {
  const supabase = createClient();
  if (supabase) {
    try {
      let query = supabase
        .from("v_public_templates")
        .select(
          "id,slug,app_mode,category_slug,title,tagline,cta_label,preview_image_url,preview_video_url,render_mode,default_overlay_text,max_photos,face_lock,credit_cost,religion_tags,language_codes,is_trending,sort_order"
        )
        .eq("app_mode", appMode);

      if (categorySlug && categorySlug !== "all" && categorySlug !== "ai-trending") {
        query = query.eq("category_slug", categorySlug);
      }
      const { data, error } = await query.order("sort_order", { ascending: true }).limit(50);
      if (!error && Array.isArray(data)) {
        const items = (data as PublicTemplateItem[]).map(normalizePublicTemplate);
        if (!categorySlug && typeof window !== "undefined") {
          localStorage.setItem(`${PUBLIC_TEMPLATES_KEY}_${appMode}`, JSON.stringify(items));
        }
        return items;
      }
    } catch {}
  }

  if (typeof window !== "undefined") {
    try {
      const cached = localStorage.getItem(`${PUBLIC_TEMPLATES_KEY}_${appMode}`);
      if (cached) {
        const parsed = JSON.parse(cached);
        if (Array.isArray(parsed)) return (parsed as PublicTemplateItem[]).map(normalizePublicTemplate);
      }
    } catch {}
  }
  return [];
}
