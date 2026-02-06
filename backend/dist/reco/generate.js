"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.generateOutfits = generateOutfits;
// src/reco/generate.ts
const crypto_1 = __importDefault(require("crypto"));
const hardFilters_1 = require("./hardFilters");
function clamp01(x) {
    return Math.max(0, Math.min(1, x));
}
function pickRandom(arr, n) {
    const a = [...arr];
    for (let i = a.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [a[i], a[j]] = [a[j], a[i]];
    }
    return a.slice(0, n);
}
function knownPrice(p) {
    return p.price_missing ? 0 : p.price_value;
}
function hasKnownPrice(p) {
    return (!p.price_missing && Number.isFinite(p.price_value) && p.price_value > 0);
}
function outfitKnownTotal(items) {
    return items.reduce((sum, p) => sum + knownPrice(p), 0);
}
function missingPriceCount(items) {
    return items.reduce((c, p) => c + (p.price_missing ? 1 : 0), 0);
}
function colorScore(base, item) {
    const neutrals = new Set([
        "black",
        "white",
        "grey",
        "gray",
        "navy",
        "beige",
        "cream",
        "brown",
        "tan",
        "khaki",
    ]);
    const baseColors = base.colors || [];
    const itemColors = item.colors || [];
    // If either is neutral-heavy, easy harmony
    if (baseColors.some((c) => neutrals.has(c)) ||
        itemColors.some((c) => neutrals.has(c)))
        return 1;
    // Share a color keyword
    if (baseColors.some((c) => itemColors.includes(c)))
        return 0.85;
    // Missing color info, do not punish too much
    if (baseColors.length === 0 || itemColors.length === 0)
        return 0.65;
    return 0.45;
}
function styleScore(base, item) {
    const a = base.styles || [];
    const b = item.styles || [];
    if (a.length === 0 || b.length === 0)
        return 0.6;
    if (a.some((s) => b.includes(s)))
        return 1;
    return 0.5;
}
function totalScore(base, items, budget) {
    const total_known = outfitKnownTotal(items);
    const missing_prices = missingPriceCount(items);
    // Budget score: based on known total; discount confidence if prices are missing
    let budgetScore = 1;
    if (budget) {
        const over = Math.max(0, total_known - budget);
        budgetScore = clamp01(1 - over / budget);
        // If we are missing prices, reduce budget confidence
        if (missing_prices > 0) {
            const confidence = clamp01(1 - missing_prices * 0.15);
            budgetScore *= confidence;
        }
    }
    const c = items.reduce((sum, it) => sum + colorScore(base, it), 0) / items.length;
    const s = items.reduce((sum, it) => sum + styleScore(base, it), 0) / items.length;
    const score = clamp01(0.45 * c + 0.35 * s + 0.2 * budgetScore);
    const reasons = [];
    reasons.push(c >= 0.85
        ? "Strong color harmony with the base item"
        : "Colors kept safe (neutrals and low-clash picks)");
    reasons.push(s >= 0.85
        ? "Style tags align well across items"
        : "Style kept compatible (adjacent style families)");
    if (budget) {
        if (missing_prices > 0) {
            reasons.push("Budget fit estimated (some items have unknown price)");
        }
        else {
            reasons.push(total_known <= budget
                ? "Fits within budget"
                : "Above budget but best-scoring combination");
        }
    }
    else if (missing_prices > 0) {
        reasons.push("Some items have unknown price");
    }
    return { score, reasons, total_known, missing_prices };
}
function safeSlot(base) {
    // Fail-safe: if slot detection ever returns unknown, default to top
    return base.slot === "unknown" ? "top" : base.slot;
}
function slotCaps(budget) {
    // Simple heuristic caps per slot
    // Top/bottom/footwear can be bigger; accessory should stay smaller
    return {
        top: Math.max(500, Math.floor(budget * 0.45)),
        bottom: Math.max(500, Math.floor(budget * 0.4)),
        footwear: Math.max(700, Math.floor(budget * 0.55)),
        accessory: Math.max(200, Math.floor(budget * 0.2)),
    };
}
function poolWithBudget(products, slot, baseSku, budget, hard) {
    const basePool = products
        .filter((p) => p.slot === slot && p.sku_id !== baseSku)
        .filter((p) => (hard ? (0, hardFilters_1.passesHardFilters)(p, hard) : true));
    if (!budget) {
        // Prefer known-price items but allow missing-price items if needed
        const known = basePool.filter(hasKnownPrice);
        return known.length > 0 ? known : basePool;
    }
    const caps = slotCaps(budget);
    const cap = caps[slot];
    // Prefer known prices within cap
    const withinCapKnown = basePool.filter((p) => hasKnownPrice(p) && p.price_value <= cap);
    if (withinCapKnown.length > 0)
        return withinCapKnown;
    // If too strict, relax: any known price (even above cap)
    const anyKnown = basePool.filter(hasKnownPrice);
    if (anyKnown.length > 0)
        return anyKnown;
    // Last fallback: include unknown-price items
    return basePool;
}
function byScoreDesc(a, b) {
    return b.match_score - a.match_score;
}
function generateOutfits(params) {
    const { baseSku, products, limit, budget, gender, season, occasion } = params;
    const base = products.find((p) => p.sku_id === baseSku);
    if (!base)
        return [];
    const hard = { gender, season, occasion };
    const tops = poolWithBudget(products, "top", baseSku, budget, hard);
    const bottoms = poolWithBudget(products, "bottom", baseSku, budget, hard);
    const footwear = poolWithBudget(products, "footwear", baseSku, budget, hard);
    const accessories = poolWithBudget(products, "accessory", baseSku, budget, hard);
    const baseSlot = safeSlot(base);
    // Need at least one option in each pool to build outfits
    if (tops.length === 0 ||
        bottoms.length === 0 ||
        footwear.length === 0 ||
        accessories.length === 0)
        return [];
    // Generate more than needed, then rank + apply diversity filter
    const tries = Math.max(40, limit * 15);
    const candidates = [];
    for (let i = 0; i < tries; i++) {
        const top = baseSlot === "top" ? base : pickRandom(tops, 1)[0];
        const bottom = baseSlot === "bottom" ? base : pickRandom(bottoms, 1)[0];
        const shoe = baseSlot === "footwear" ? base : pickRandom(footwear, 1)[0];
        const acc = baseSlot === "accessory" ? base : pickRandom(accessories, 1)[0];
        const items = [top, bottom, shoe, acc];
        // If budget is provided and all prices are known, discard obvious overages quickly
        if (budget) {
            const totalKnown = outfitKnownTotal(items);
            const missing = missingPriceCount(items);
            if (missing === 0 && totalKnown > budget * 1.35)
                continue; // too far over
        }
        const { score, reasons, total_known, missing_prices } = totalScore(base, items, budget);
        // Add a small note about price completeness (without changing schema)
        const reasonsFinal = missing_prices > 0
            ? [
                ...reasons,
                `Total shown excludes ${missing_prices} unknown-price item(s)`,
            ]
            : reasons;
        candidates.push({
            outfit_id: crypto_1.default.randomUUID(),
            items: [
                { slot: "top", product: top },
                { slot: "bottom", product: bottom },
                { slot: "footwear", product: shoe },
                { slot: "accessory", product: acc },
            ],
            match_score: score,
            reasons: reasonsFinal,
            total_price: total_known, // total of known prices only
        });
    }
    // Deduplicate by SKU set
    const seen = new Set();
    const unique = candidates.filter((o) => {
        const key = o.items
            .map((x) => x.product.sku_id)
            .sort()
            .join("|");
        if (seen.has(key))
            return false;
        seen.add(key);
        return true;
    });
    unique.sort(byScoreDesc);
    // Simple diversity: avoid repeating the same bottom and footwear too much
    const picked = [];
    const bottomUse = new Map();
    const shoeUse = new Map();
    for (const o of unique) {
        if (picked.length >= limit)
            break;
        const bottomSku = o.items.find((it) => it.slot === "bottom")?.product.sku_id ?? "";
        const shoeSku = o.items.find((it) => it.slot === "footwear")?.product.sku_id ?? "";
        const bCount = bottomUse.get(bottomSku) ?? 0;
        const sCount = shoeUse.get(shoeSku) ?? 0;
        // Allow some repetition but not too much
        if (bCount >= 2 || sCount >= 2)
            continue;
        picked.push(o);
        bottomUse.set(bottomSku, bCount + 1);
        shoeUse.set(shoeSku, sCount + 1);
    }
    // If diversity filter was too strict, top up with remaining best
    if (picked.length < limit) {
        for (const o of unique) {
            if (picked.length >= limit)
                break;
            if (!picked.some((p) => p.outfit_id === o.outfit_id))
                picked.push(o);
        }
    }
    return picked.slice(0, limit);
}
