"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const fastify_1 = __importDefault(require("fastify"));
const cors_1 = __importDefault(require("@fastify/cors"));
const swagger_1 = __importDefault(require("@fastify/swagger"));
const swagger_ui_1 = __importDefault(require("@fastify/swagger-ui"));
const loadProducts_1 = require("./data/loadProducts");
const normalizeProducts_1 = require("./normalize/normalizeProducts");
const loadMockBottoms_1 = require("./data/loadMockBottoms");
const generate_1 = require("./reco/generate");
const zod_1 = require("zod");
const recoCache_1 = require("./cache/recoCache");
const app = (0, fastify_1.default)({ logger: true });
const PRODUCTS = [];
async function main() {
    await app.register(cors_1.default, { origin: true });
    await app.register(swagger_1.default, {
        openapi: {
            info: {
                title: "Outfit Recommendation API",
                version: "1.0.0",
            },
        },
    });
    await app.register(swagger_ui_1.default, { routePrefix: "/docs" });
    const products = await (0, loadProducts_1.loadProducts)();
    const mockBottoms = (0, loadMockBottoms_1.loadMockBottoms)();
    const allProducts = [...products, ...mockBottoms];
    const normalized = allProducts.map(normalizeProducts_1.normalizeProduct);
    PRODUCTS.push(...normalized);
    const counts = normalized.reduce((acc, p) => {
        acc[p.slot] = (acc[p.slot] || 0) + 1;
        return acc;
    }, {});
    app.get("/health", async () => ({ ok: true, products: counts }));
    app.get("/recommendations", async (req, reply) => {
        const t0 = Date.now();
        const schema = zod_1.z.object({
            base_sku: zod_1.z.string().min(1),
            limit: zod_1.z.coerce.number().int().min(1).max(10).default(5),
            budget: zod_1.z.coerce.number().int().positive().optional(),
            gender: zod_1.z.string().optional(),
            season: zod_1.z.string().optional(),
            occasion: zod_1.z.string().optional(),
        });
        const parsed = schema.safeParse(req.query);
        if (!parsed.success) {
            return reply.status(400).send({ error: parsed.error.flatten() });
        }
        const { base_sku, limit, budget, gender, season, occasion } = parsed.data;
        const key = (0, recoCache_1.makeRecoCacheKey)({
            base_sku,
            limit,
            budget,
            gender,
            season,
            occasion,
        });
        const cached = (0, recoCache_1.getRecoFromCache)(key);
        if (cached) {
            const latency_ms = Date.now() - t0;
            req.log.info({ cache: "hit", key, cacheSize: (0, recoCache_1.cacheSize)(), latency_ms }, "recommendations");
            return {
                base_sku,
                outfits: cached,
                latency_ms,
                cache: "hit",
            };
        }
        const outfits = (0, generate_1.generateOutfits)({
            baseSku: base_sku,
            products: PRODUCTS,
            limit,
            budget,
            gender,
            season,
            occasion,
        });
        (0, recoCache_1.setRecoInCache)(key, outfits);
        const latency_ms = Date.now() - t0;
        req.log.info({ cache: "miss", key, cacheSize: (0, recoCache_1.cacheSize)(), latency_ms }, "recommendations");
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
