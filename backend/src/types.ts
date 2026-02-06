export type Slot = "top" | "bottom" | "footwear" | "accessory" | "unknown";

export type Product = {
  sku_id: string;
  title: string;
  lowest_price: number | null;
  brand_name?: string | null | undefined;
  category?: string | null;
  sub_category?: string | null;
  product_type?: string | null;
  gender?: string | null;
  description?: string | null;
  tags_raw?: string | null;
  featured_image?: string | null;
  sector?: string | null; // some datasets have this
};

export type NormalizedProduct = Product & {
  slot: Slot;
  colors: string[];
  styles: string[];
  seasons: string[];
  occasions: string[];
  tags: string[];
  price_missing: boolean;
  price_value: number;
};

export type OutfitItem = {
  slot: Exclude<Slot, "unknown">;
  product: NormalizedProduct;
};

export type Outfit = {
  outfit_id: string;
  items: OutfitItem[];
  match_score: number; // 0..1
  reasons: string[];
  total_price: number;
};

export type RecommendationResponse = {
  base_sku: string;
  outfits: Outfit[];
  latency_ms: number;
};
