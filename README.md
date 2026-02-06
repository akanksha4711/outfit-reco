# AI-Powered Outfit Recommendation System

## a. Project Overview
This project takes a single **base product (SKU)** and returns **complete outfits** around it.

Each outfit contains:
- **Top**
- **Bottom**
- **Footwear**
- **Accessory**

The backend exposes `/health` and `/recommendations`.  
A small frontend UI calls these endpoints and shows results as a “stylist board” (query panel + outfit cards).

---

## b. Architecture Explanation
### What runs where
- **Backend (Node + TypeScript)**: loads product data, normalizes it, generates outfits, scores them, and serves API responses.
- **Frontend**: calls `/health` and `/recommendations` and renders outfits.

### Data flow
1. **Startup**
   - Load products from CSV
   - Add a small mock dataset for bottoms (to ensure outfits can always be complete)
   - Normalize products (tags, slot, colors, style, season, occasion, price flags)

2. **Request**
   - Frontend calls `/recommendations?base_sku=...`
   - Backend checks cache
     - If hit: return cached outfits
     - If miss: generate outfits → store in cache → return

---

## c. Recommendation Logic
### 1) Normalize products
Each product is converted into a consistent format:
- **slot**: top / bottom / footwear / accessory
- **tags**: parsed into an array
- **colors/styles/seasons/occasions**: derived from title/tags/category text
- **price handling**:
  - `lowest_price` stays `null` if missing
  - `price_missing` and `price_value` are used internally for scoring

### 2) Generate outfits
Given a base SKU:
- Identify the base item’s slot
- Build candidate pools for the other slots
- Create multiple outfit candidates by combining 1 item from each required slot
- Remove duplicates (same SKU set)

### 3) Filter (hard filters)
If provided, these reduce the candidate pool:
- `gender`
- `season`
- `occasion`

(If a product is missing that metadata, it is allowed, so we don’t lose too many options.)

### 4) Score and rank
Each outfit gets a `match_score` from **0 to 1** based on:
- **Color harmony**
- **Style compatibility**
- **Budget fit** (if provided)

The response includes short “Why this works” bullets.

### 5) Keep outfits distinct
When returning the top results:
- Avoid repeating the same footwear too much
- Avoid repeating the same bottoms too much
- Prefer different combinations (not tiny variations)

---

## d. Performance Strategy (sub-1s)
The API is designed to stay fast even as the dataset grows.

### Why responses are fast
- Outfit generation uses **small candidate pools** and lightweight scoring (no heavy ML at request time).
- An in-memory **cache** stores results using a cache key based on:
  - `base_sku`, `limit`, `gender`, `season`, `occasion`, and a **budget bucket**
- Subsequent identical requests return instantly as **cache hits**.

### Caching details
- Budget uses buckets (example: 0–2k, 2k–5k, 5k–10k, etc.) so cache size stays manageable.
- Cache entries have a TTL (auto expiry).

---

## e. AI Usage (if any)
No external AI/LLM API is used.

The “AI” part here is a **rule + scoring based recommender**, similar to how a stylist would reason:
- extract attributes from product text and tags
- score compatibility
- rank best combinations

This keeps responses fast and predictable.

---

## f. How to Run
### Prerequisites
- Node.js 18+

### Backend
```bash
cd backend
npm install
npm run dev
```

### Frontend
```bash
cd frontend
npm install
npm run dev
```