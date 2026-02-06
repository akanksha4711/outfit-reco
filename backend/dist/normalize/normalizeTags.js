"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.parseTags = parseTags;
function parseTags(tagsRaw) {
    if (!tagsRaw)
        return [];
    let s = tagsRaw.trim();
    if (!s || s === "[]")
        return [];
    // JSON array
    if (s.startsWith("[") && s.endsWith("]") && s.includes('"')) {
        try {
            const arr = JSON.parse(s);
            if (Array.isArray(arr)) {
                return arr.map((x) => String(x).trim().toLowerCase()).filter(Boolean);
            }
        }
        catch { }
    }
    // Python list style: ['a', 'b', 'c']
    if (s.startsWith("[") && s.endsWith("]") && s.includes("'")) {
        s = s.slice(1, -1); // remove [ ]
        return s
            .split(",")
            .map((x) => x.trim().replace(/^'+|'+$/g, "")) // strip single quotes
            .filter(Boolean)
            .map((x) => x.toLowerCase());
    }
    // fallback: comma or pipe separated
    return s
        .split(/[,|]/g)
        .map((x) => x.trim().replace(/^"+|"+$/g, ""))
        .filter(Boolean)
        .map((x) => x.toLowerCase());
}
