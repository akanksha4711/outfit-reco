import Fastify from "fastify";
import cors from "@fastify/cors";
import swagger from "@fastify/swagger";
import swaggerUI from "@fastify/swagger-ui";
import { loadProducts } from "./data/loadProducts";
import { NormalizedProduct } from "./types";
import { normalizeProduct } from "./normalize/normalizeProducts";
import { loadMockBottoms } from "./data/loadMockBottoms";
import { generateOutfits } from "./reco/generate";
import { z } from "zod";
import {
  cacheSize,
  getRecoFromCache,
  makeRecoCacheKey,
  setRecoInCache,
} from "./cache/recoCache";

const app = Fastify({ logger: true });

const PRODUCTS: NormalizedProduct[] = [];

async function main() {
  await app.register(cors, { origin: true });

  await app.register(swagger, {
    openapi: {
      info: {
        title: "Outfit Recommendation API",
        version: "1.0.0",
      },
    },
  });

  await app.register(swaggerUI, { routePrefix: "/docs" });

  const products = await loadProducts();
  const mockBottoms = loadMockBottoms();
  const allProducts = [...products, ...mockBottoms];
  const normalized = allProducts.map(normalizeProduct);
  PRODUCTS.push(...normalized);

  const counts = normalized.reduce<Record<string, number>>((acc, p) => {
    acc[p.slot] = (acc[p.slot] || 0) + 1;
    return acc;
  }, {});

  app.get("/health", async () => ({ ok: true, products: counts }));

  app.get("/recommendations", async (req, reply) => {
    const t0 = Date.now();

    const schema = z.object({
      base_sku: z.string().min(1),
      limit: z.coerce.number().int().min(1).max(10).default(5),
      budget: z.coerce.number().int().positive().optional(),
      gender: z.string().optional(),
      season: z.string().optional(),
      occasion: z.string().optional(),
    });

    const parsed = schema.safeParse((req as any).query);
    if (!parsed.success) {
      return reply.status(400).send({ error: parsed.error.flatten() });
    }

    const { base_sku, limit, budget, gender, season, occasion } = parsed.data;

    const key = makeRecoCacheKey({
      base_sku,
      limit,
      budget,
      gender,
      season,
      occasion,
    });

    const cached = getRecoFromCache(key);
    if (cached) {
      const latency_ms = Date.now() - t0;
      req.log.info(
        { cache: "hit", key, cacheSize: cacheSize(), latency_ms },
        "recommendations",
      );

      return {
        base_sku,
        outfits: cached,
        latency_ms,
        cache: "hit",
      };
    }

    const outfits = generateOutfits({
      baseSku: base_sku,
      products: PRODUCTS,
      limit,
      budget,
      gender,
      season,
      occasion,
    });

    setRecoInCache(key, outfits);

    const latency_ms = Date.now() - t0;
    req.log.info(
      { cache: "miss", key, cacheSize: cacheSize(), latency_ms },
      "recommendations",
    );

    return {
      base_sku,
      outfits,
      latency_ms,
      cache: "miss",
    };
  });

  const port = Number(process.env.PORT || 8000);
  await app.listen({ port, host: "0.0.0.0" });
}

main().catch((err) => {
  app.log.error(err);
  process.exit(1);
});
