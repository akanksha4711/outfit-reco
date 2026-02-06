"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.loadProducts = loadProducts;
// src/data/loadProducts.ts
const fs_1 = __importDefault(require("fs"));
const path_1 = __importDefault(require("path"));
const papaparse_1 = __importDefault(require("papaparse"));
function toNumberOrNull(v) {
    if (v === null || v === undefined)
        return null;
    const s = String(v).trim();
    if (!s)
        return null;
    const n = Number(s);
    return Number.isFinite(n) ? n : null;
}
async function loadProducts() {
    const filePath = path_1.default.join(process.cwd(), "data", "products.csv");
    const csv = fs_1.default.readFileSync(filePath, "utf-8");
    const parsed = papaparse_1.default.parse(csv, {
        header: true,
        skipEmptyLines: true,
    });
    if (parsed.errors?.length) {
        throw new Error(`CSV parse errors: ${parsed.errors.map((e) => e.message).join(", ")}`);
    }
    const rows = parsed.data;
    const products = rows
        .map((r) => {
        const sku_id = (r["sku_id"] || r["sku"] || r["id"] || "").trim();
        if (!sku_id)
            return null;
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
        };
    })
        .filter(Boolean);
    return products;
}
