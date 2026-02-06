import React from "react";
import { getHealth, getRecommendations, type RecommendationsQuery } from "./api";
import type { HealthResponse, RecommendationsResponse, Outfit } from "./types";
import { ProductCard } from "./components/ProductCard";

function formatMoneyKnownTotal(n: number): string {
  if (!Number.isFinite(n)) return "—";
  return new Intl.NumberFormat(undefined, {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(n);
}

function OutfitView(props: { o: Outfit }): React.ReactElement {
  const { o } = props;

  return (
    <div className="outfitCard">
      <div className="outfitHeader">
        <div className="meta">
          <span className="pill">
            Score <strong>{o.match_score.toFixed(2)}</strong>
          </span>
          <span className="pill">
            Known total <strong>{formatMoneyKnownTotal(o.total_price)}</strong>
          </span>
        </div>
        <span className="pill">
          Outfit <strong>{o.outfit_id.slice(0, 8)}</strong>
        </span>
      </div>
      <div className="items">
        {o.items.map((it) => (
          <ProductCard
            key={`${o.outfit_id}:${it.slot}:${it.product.sku_id}`}
            slotLabel={it.slot}
            p={it.product}
          />
        ))}
      </div>
      {o.reasons?.length ? (
        <div style={{ padding: "0 12px 12px", color: "var(--muted)" }}>
          <div style={{ fontSize: 12, marginBottom: 6 }}>Why this works</div>
          <ul style={{ margin: 0, paddingLeft: 18, fontSize: 12, lineHeight: 1.5 }}>
            {o.reasons.slice(0, 4).map((r, idx) => (
              <li key={`${o.outfit_id}:r:${idx}`}>{r}</li>
            ))}
          </ul>
        </div>
      ) : null}
    </div>
  );
}

export function App(): React.ReactElement {
  const [health, setHealth] = React.useState<HealthResponse | null>(null);
  const [healthError, setHealthError] = React.useState<string | null>(null);

  const [query, setQuery] = React.useState<RecommendationsQuery>({
    base_sku: "",
    limit: 5,
  });

  const [reco, setReco] = React.useState<RecommendationsResponse | null>(null);
  const [recoError, setRecoError] = React.useState<string | null>(null);
  const [loading, setLoading] = React.useState(false);

  React.useEffect(() => {
    let cancelled = false;
    getHealth()
      .then((h) => {
        if (cancelled) return;
        setHealth(h);
        setHealthError(null);
      })
      .catch((e: unknown) => {
        if (cancelled) return;
        setHealth(null);
        setHealthError(e instanceof Error ? e.message : String(e));
      });
    return () => {
      cancelled = true;
    };
  }, []);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setRecoError(null);
    setReco(null);
    try {
      const res = await getRecommendations(query);
      setReco(res);
    } catch (err: unknown) {
      setRecoError(err instanceof Error ? err.message : String(err));
    } finally {
      setLoading(false);
    }
  }

  const productCounts = health?.products ?? {};

  return (
    <div className="container">
      <div className="topbar">
        <div>
          <div className="title">Outfit Recommendation UI</div>
          <div className="subtitle">
            Calls backend <code>/health</code> + <code>/recommendations</code>
          </div>
        </div>
        <div className="row">
          <span className="pill">
            Backend{" "}
            <strong>
              {health ? "ok" : healthError ? "error" : "…"}
            </strong>
          </span>
          {health ? (
            <span className="pill">
              Products{" "}
              <strong>
                {Object.values(productCounts).reduce((a, b) => a + b, 0)}
              </strong>
            </span>
          ) : null}
        </div>
      </div>

      <div className="grid">
        <div className="panel">
          <div className="panelHeader">
            <div style={{ fontWeight: 700 }}>Query</div>
            <div className="subtitle" style={{ marginTop: 6 }}>
              Enter a <strong>base SKU</strong> from your dataset.
            </div>
          </div>
          <div className="panelBody">
            {healthError ? (
              <div className="error" style={{ marginBottom: 12 }}>
                Health check failed: {healthError}
              </div>
            ) : null}

            <form onSubmit={onSubmit}>
              <div className="row">
                <div className="field" style={{ minWidth: 220 }}>
                  <label>base_sku</label>
                  <input
                    value={query.base_sku}
                    placeholder="e.g. SKU123"
                    onChange={(e) =>
                      setQuery((q) => ({ ...q, base_sku: e.target.value }))
                    }
                  />
                </div>
                <div className="field">
                  <label>limit (1–10)</label>
                  <input
                    type="number"
                    min={1}
                    max={10}
                    value={query.limit ?? 5}
                    onChange={(e) =>
                      setQuery((q) => ({
                        ...q,
                        limit: Number(e.target.value),
                      }))
                    }
                  />
                </div>
              </div>

              <div className="row" style={{ marginTop: 10 }}>
                <div className="field">
                  <label>budget (optional)</label>
                  <input
                    type="number"
                    min={1}
                    placeholder="e.g. 5000"
                    value={query.budget ?? ""}
                    onChange={(e) =>
                      setQuery((q) => ({
                        ...q,
                        budget: e.target.value ? Number(e.target.value) : undefined,
                      }))
                    }
                  />
                </div>
                <div className="field">
                  <label>gender (optional)</label>
                  <input
                    placeholder="male/female/unisex"
                    value={query.gender ?? ""}
                    onChange={(e) =>
                      setQuery((q) => ({
                        ...q,
                        gender: e.target.value || undefined,
                      }))
                    }
                  />
                </div>
              </div>

              <div className="row" style={{ marginTop: 10 }}>
                <div className="field">
                  <label>season (optional)</label>
                  <input
                    placeholder="winter/summer/..."
                    value={query.season ?? ""}
                    onChange={(e) =>
                      setQuery((q) => ({
                        ...q,
                        season: e.target.value || undefined,
                      }))
                    }
                  />
                </div>
                <div className="field">
                  <label>occasion (optional)</label>
                  <input
                    placeholder="office/everyday/..."
                    value={query.occasion ?? ""}
                    onChange={(e) =>
                      setQuery((q) => ({
                        ...q,
                        occasion: e.target.value || undefined,
                      }))
                    }
                  />
                </div>
              </div>

              <div className="row" style={{ marginTop: 12 }}>
                <button className="btn" disabled={loading || !query.base_sku}>
                  {loading ? "Loading…" : "Get recommendations"}
                </button>
                <button
                  type="button"
                  className="btn btnSecondary"
                  onClick={() => {
                    setReco(null);
                    setRecoError(null);
                  }}
                >
                  Clear
                </button>
              </div>
            </form>

            {health ? (
              <div style={{ marginTop: 14 }}>
                <div className="subtitle">Inventory snapshot</div>
                <div className="row" style={{ marginTop: 8 }}>
                  {Object.entries(productCounts).map(([slot, count]) => (
                    <span className="pill" key={`slot:${slot}`}>
                      {slot} <strong>{count}</strong>
                    </span>
                  ))}
                </div>
              </div>
            ) : null}
          </div>
        </div>

        <div className="panel">
          <div className="panelHeader">
            <div style={{ fontWeight: 700 }}>Results</div>
            <div className="subtitle" style={{ marginTop: 6 }}>
              Outfits include 4 items: top/bottom/footwear/accessory.
            </div>
          </div>
          <div className="panelBody">
            {recoError ? <div className="error">{recoError}</div> : null}

            {reco ? (
              <div style={{ marginBottom: 12 }} className="row">
                <span className="pill">
                  base_sku <strong>{reco.base_sku}</strong>
                </span>
                <span className="pill">
                  outfits <strong>{reco.outfits.length}</strong>
                </span>
                <span className="pill">
                  latency <strong>{reco.latency_ms}ms</strong>
                </span>
                {reco.cache ? (
                  <span className="pill">
                    cache <strong>{reco.cache}</strong>
                  </span>
                ) : null}
              </div>
            ) : null}

            {!reco && !recoError ? (
              <div className="subtitle">
                Submit a query to see outfits here.
              </div>
            ) : null}

            {reco && reco.outfits.length === 0 ? (
              <div className="subtitle">No outfits found for that base SKU.</div>
            ) : null}

            {reco && reco.outfits.length > 0 ? (
              <div className="outfits">
                {reco.outfits.map((o) => (
                  <OutfitView key={o.outfit_id} o={o} />
                ))}
              </div>
            ) : null}
          </div>
        </div>
      </div>
    </div>
  );
}


