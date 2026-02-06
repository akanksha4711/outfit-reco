"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.passesHardFilters = passesHardFilters;
function norm(s) {
    return String(s ?? "")
        .trim()
        .toLowerCase();
}
function normalizeGender(g) {
    const x = norm(g);
    if (!x)
        return "unknown";
    if (["m", "male", "men", "man", "mens"].includes(x))
        return "male";
    if (["f", "female", "women", "woman", "womens"].includes(x))
        return "female";
    if (["unisex", "u"].includes(x))
        return "unisex";
    return "unknown";
}
/**
 * Hard filter policy:
 * - If a filter is provided, items that have explicit metadata must match it.
 * - If an item is missing that metadata (unknown), we allow it (so we don't wipe out results).
 *   This keeps the system robust for messy datasets.
 */
function passesHardFilters(p, f) {
    // Gender
    if (f.gender) {
        const want = normalizeGender(f.gender);
        const have = normalizeGender(p.gender);
        // allow unknown gender items
        if (have !== "unknown") {
            // allow unisex always
            if (have !== "unisex" && want !== "unisex" && have !== want)
                return false;
        }
    }
    // Season
    if (f.season) {
        const want = norm(f.season);
        const seasons = (p.seasons ?? []).map(norm);
        // allow unknown season items
        if (seasons.length > 0 && !seasons.includes(want))
            return false;
    }
    // Occasion
    if (f.occasion) {
        const want = norm(f.occasion);
        const occasions = (p.occasions ?? []).map(norm);
        // allow unknown occasion items
        if (occasions.length > 0 && !occasions.includes(want))
            return false;
    }
    return true;
}
