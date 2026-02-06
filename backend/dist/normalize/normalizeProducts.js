"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.normalizeProduct = normalizeProduct;
const normalizeTags_1 = require("./normalizeTags");
const COLOR_WORDS = [
    "black",
    "white",
    "grey",
    "gray",
    "navy",
    "blue",
    "red",
    "green",
    "beige",
    "cream",
    "brown",
    "tan",
    "khaki",
    "maroon",
    "burgundy",
    "pink",
    "purple",
    "yellow",
    "orange",
    "teal",
    "olive",
    "gold",
    "silver",
    "multicolor",
];
const STYLE_WORDS = [
    "casual",
    "formal",
    "smart",
    "streetwear",
    "athleisure",
    "athletic",
    "sports",
    "minimal",
    "classic",
    "vintage",
    "party",
    "workwear",
];
const SEASON_WORDS = [
    "summer",
    "winter",
    "spring",
    "autumn",
    "fall",
    "monsoon",
];
const OCCASION_WORDS = [
    "office",
    "work",
    "party",
    "wedding",
    "travel",
    "gym",
    "date",
    "everyday",
    "outing",
];
function safeLower(s) {
    return String(s ?? "").toLowerCase();
}
function extractByDictionary(text, dict) {
    const hits = new Set();
    for (const w of dict) {
        if (text.includes(w))
            hits.add(w);
    }
    return Array.from(hits);
}
function toSearchText(p, tags) {
    return [
        p.title,
        p.description,
        p.category,
        p.sub_category,
        p.product_type,
        p.sector,
        tags.join(" "),
    ]
        .map((x) => safeLower(x))
        .join(" ");
}
function detectSlot(p, tags) {
    const strongText = [
        p.category,
        p.sub_category,
        p.product_type,
        p.sector,
        tags.join(" "),
        p.title,
    ]
        .map((x) => safeLower(x))
        .join(" ");
    const weakText = safeLower(p.description);
    // Hard negatives first
    if (strongText.includes("case") ||
        strongText.includes("earphone") ||
        strongText.includes("consumer electronics") ||
        strongText.includes("electronics") ||
        strongText.includes("footwear accessories") ||
        strongText.includes("shoe care") ||
        strongText.includes("shoe trees") ||
        strongText.includes("crease protector")) {
        return "accessory";
    }
    // Footwear should rely on strong signals
    if (strongText.includes("footwear") ||
        strongText.includes("sneaker") ||
        strongText.includes("shoe") ||
        strongText.includes("boot") ||
        strongText.includes("loafer") ||
        strongText.includes("sandal") ||
        strongText.includes("slipper"))
        return "footwear";
    // Accessory
    if (strongText.includes("accessor") ||
        strongText.includes("socks") ||
        strongText.includes("cap") ||
        strongText.includes("belt") ||
        strongText.includes("bag") ||
        strongText.includes("wallet") ||
        strongText.includes("watch") ||
        strongText.includes("case"))
        return "accessory";
    // Bottom
    if (strongText.includes("jean") ||
        strongText.includes("trouser") ||
        strongText.includes("pant") ||
        strongText.includes("chino") ||
        strongText.includes("short") ||
        strongText.includes("skirt"))
        return "bottom";
    // Top
    if (strongText.includes("hoodie") ||
        strongText.includes("sweatshirt") ||
        strongText.includes("t-shirt") ||
        strongText.includes("shirt") ||
        strongText.includes("jacket") ||
        strongText.includes("sweater"))
        return "top";
    // As a last resort, use weakText for hints
    if (weakText.includes("sweatshirt") || weakText.includes("hoodie"))
        return "top";
    return "unknown";
}
function normalizeProduct(p) {
    const tags = (0, normalizeTags_1.parseTags)(p.tags_raw);
    const text = toSearchText(p, tags);
    const colors = extractByDictionary(text, COLOR_WORDS);
    const styles = [
        ...extractByDictionary(text, STYLE_WORDS),
        // simple extra mapping
        ...(text.includes("hoodie") || text.includes("sneaker") ? ["casual"] : []),
        ...(text.includes("athletic") || text.includes("gym")
            ? ["athleisure"]
            : []),
    ];
    const seasons = extractByDictionary(text, SEASON_WORDS);
    const occasions = [
        ...extractByDictionary(text, OCCASION_WORDS),
        ...(styles.includes("formal") ? ["office"] : []),
        ...(styles.includes("party") ? ["party"] : []),
        ...(styles.includes("athleisure") ? ["gym"] : []),
        ...(styles.includes("casual") ? ["everyday"] : []),
    ];
    const slot = detectSlot(p, tags);
    const raw = p.lowest_price;
    const price_missing = raw === null || raw === 0 || !Number.isFinite(raw);
    const price_value = price_missing ? 999999 : raw;
    // IMPORTANT: keep lowest_price clean for API output
    const lowest_price = price_missing ? null : raw;
    return {
        ...p,
        lowest_price,
        price_missing,
        price_value,
        tags,
        slot,
        colors,
        styles: Array.from(new Set(styles)),
        seasons: Array.from(new Set(seasons)),
        occasions: Array.from(new Set(occasions)),
    };
}
