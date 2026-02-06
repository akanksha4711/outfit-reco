import type { NormalizedProduct } from "../types";
import React from "react";

function formatMoney(n: number | null): string {
  if (n === null || !Number.isFinite(n)) return "—";
  return new Intl.NumberFormat(undefined, {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(n);
}

export function ProductCard(props: {
  slotLabel: string;
  p: NormalizedProduct;
}): React.ReactElement {
  const { p, slotLabel } = props;

  return (
    <div className="productCard">
      <div className="thumb">
        {p.featured_image ? (
          <img src={p.featured_image} alt={p.title} />
        ) : (
          <div className="ph">No image</div>
        )}
      </div>
      <div>
        <p className="pTitle">{p.title || p.sku_id}</p>
        <p className="pSub">
          {slotLabel} · {p.brand_name ?? "Unknown brand"} ·{" "}
          <strong style={{ color: "var(--text)" }}>
            {formatMoney(p.lowest_price)}
          </strong>
        </p>
        <div className="tags">
          <span className="tag">SKU: {p.sku_id}</span>
          {p.colors?.slice(0, 2).map((c) => (
            <span className="tag" key={`c:${p.sku_id}:${c}`}>
              {c}
            </span>
          ))}
          {p.styles?.slice(0, 2).map((s) => (
            <span className="tag" key={`s:${p.sku_id}:${s}`}>
              {s}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}


