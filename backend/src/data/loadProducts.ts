// src/data/loadProducts.ts
import fs from "fs";
import path from "path";
import Papa from "papaparse";
import { Product } from "../types";

function toNumberOrNull(v: unknown): number | null {
  if (v === null || v === undefined) return null;
  const s = String(v).trim();
  if (!s) return null;
  const n = Number(s);
  return Number.isFinite(n) ? n : null;
}

export async function loadProducts(): Promise<Product[]> {
  const filePath = path.join(process.cwd(), "data", "products.csv");
  const csv = fs.readFileSync(filePath, "utf-8");

  const parsed = Papa.parse<Record<string, string>>(csv, {
    header: true,
    skipEmptyLines: true,
  });

  if (parsed.errors?.length) {
    throw new Error(
      `CSV parse errors: ${parsed.errors.map((e) => e.message).join(", ")}`,
    );
  }

  const rows = parsed.data;

  const products = rows
    .map((r) => {
      const sku_id = (r["sku_id"] || r["sku"] || r["id"] || "").trim();
      if (!sku_id) return null;

      return {
        sku_id,
        title: (r["title"] || "").trim(),
        lowest_price: toNumberOrNull(r["lowest_price"] ?? r["price"]),
        brand_name: (r["brand_name"] ?? "")?.trim() || null,
        category: (r["category"] ?? "")?.trim() || null,
        sub_category: (r["sub_category"] ?? "")?.trim() || null,
        product_type: (r["product_type"] ?? "")?.trim() || null,
        gender: (r["gender"] ?? "")?.trim() || null,
        description: (r["description"] ?? "")?.trim() || null,
        tags_raw: (r["tags"] ?? "")?.trim() || null,
        featured_image: (r["featured_image"] ?? "")?.trim() || null,
        sector: (r["sector"] ?? "")?.trim() || null,
      } satisfies Product;
    })
    .filter(Boolean) as Product[];

  return products;
}
