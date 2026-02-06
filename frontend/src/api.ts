import type { HealthResponse, RecommendationsResponse } from "./types";

// In dev, Vite proxies /api -> http://localhost:8000 (see vite.config.ts).
// In prod, you can set VITE_API_BASE to your backend URL (no trailing slash).
const API_BASE =
  (import.meta.env.VITE_API_BASE as string | undefined) ?? "/api";

function joinUrl(base: string, path: string): string {
  if (!base) return path;
  if (base.endsWith("/") && path.startsWith("/")) return base + path.slice(1);
  if (!base.endsWith("/") && !path.startsWith("/")) return `${base}/${path}`;
  return base + path;
}

async function requestJson<T>(url: string): Promise<T> {
  const res = await fetch(url, { headers: { Accept: "application/json" } });
  const text = await res.text();
  const data = text ? (JSON.parse(text) as unknown) : null;

  if (!res.ok) {
    const msg =
      typeof data === "object" && data && "error" in (data as any)
        ? JSON.stringify((data as any).error)
        : text || `${res.status} ${res.statusText}`;
    throw new Error(msg);
  }

  return data as T;
}

export async function getHealth(): Promise<HealthResponse> {
  return requestJson(joinUrl(API_BASE, "/health"));
}

export type RecommendationsQuery = {
  base_sku: string;
  limit?: number;
  budget?: number;
  gender?: string;
  season?: string;
  occasion?: string;
};

export async function getRecommendations(
  q: RecommendationsQuery,
): Promise<RecommendationsResponse> {
  const url = new URL(joinUrl(API_BASE, "/recommendations"), window.location.href);
  Object.entries(q).forEach(([k, v]) => {
    if (v === undefined || v === null || v === "") return;
    url.searchParams.set(k, String(v));
  });
  return requestJson(url.toString());
}


