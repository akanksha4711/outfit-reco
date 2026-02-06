"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.budgetBucket = budgetBucket;
exports.makeRecoCacheKey = makeRecoCacheKey;
exports.getRecoFromCache = getRecoFromCache;
exports.setRecoInCache = setRecoInCache;
exports.cacheSize = cacheSize;
const CACHE = new Map();
// keep it simple for take-home
const DEFAULT_TTL_MS = 10 * 60 * 1000; // 10 minutes
const MAX_CACHE_SIZE = 5000;
function norm(s) {
    return String(s ?? "")
        .trim()
        .toLowerCase();
}
// Bucket budget to avoid cache explosion
function budgetBucket(budget) {
    if (!budget || !Number.isFinite(budget) || budget <= 0)
        return "no_budget";
    if (budget < 2000)
        return "b0_1999";
    if (budget < 5000)
        return "b2000_4999";
    if (budget < 10000)
        return "b5000_9999";
    if (budget < 20000)
        return "b10000_19999";
    return "b20000_plus";
}
function makeRecoCacheKey(p) {
    // Note: only bucketed budget goes into the key
    const bb = budgetBucket(p.budget);
    return [
        `base:${p.base_sku}`,
        `limit:${p.limit}`,
        `budget:${bb}`,
        `gender:${norm(p.gender) || "any"}`,
        `season:${norm(p.season) || "any"}`,
        `occasion:${norm(p.occasion) || "any"}`,
    ].join("|");
}
function getRecoFromCache(key, ttlMs = DEFAULT_TTL_MS) {
    const v = CACHE.get(key);
    if (!v)
        return null;
    const age = Date.now() - v.createdAt;
    if (age > ttlMs) {
        CACHE.delete(key);
        return null;
    }
    return v.outfits;
}
function setRecoInCache(key, outfits) {
    // simple eviction to prevent unbounded growth
    if (CACHE.size >= MAX_CACHE_SIZE) {
        // delete oldest ~10% (cheap approach)
        const entries = Array.from(CACHE.entries()).sort((a, b) => a[1].createdAt - b[1].createdAt);
        const toRemove = Math.ceil(MAX_CACHE_SIZE * 0.1);
        for (let i = 0; i < toRemove; i++)
            CACHE.delete(entries[i][0]);
    }
    CACHE.set(key, { outfits, createdAt: Date.now() });
}
function cacheSize() {
    return CACHE.size;
}
