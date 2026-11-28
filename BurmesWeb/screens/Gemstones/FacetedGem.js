import React, { useMemo } from "react";

/**
 * Original faceted-gem icon (round brilliant seen from above), drawn as SVG.
 * `colors` is one hex (single-color stone) or two hexes (left / right halves).
 * Facets are shaded as if lit from the top-left, so any color looks like a cut stone.
 */

const rgb = (hex) => {
  const h = hex.replace("#", "");
  const f = h.length === 3 ? h.split("").map((c) => c + c).join("") : h;
  return [0, 2, 4].map((i) => parseInt(f.slice(i, i + 2), 16));
};
const toHex = (c) => `rgb(${c.map((v) => Math.max(0, Math.min(255, Math.round(v)))).join(",")})`;
export const shade = (hex, f) => {
  // f < 1 darkens, f > 1 lightens toward white
  const c = rgb(hex);
  return f <= 1 ? toHex(c.map((v) => v * f)) : toHex(c.map((v) => v + (255 - v) * (f - 1)));
};

const pt = (r, deg) => {
  const a = (deg * Math.PI) / 180;
  return [50 + r * Math.cos(a), 50 + r * Math.sin(a)];
};
const poly = (pts) => pts.map((p) => p.map((v) => v.toFixed(2)).join(",")).join(" ");
const LIGHT = -135; // light comes from the top-left

const buildFacets = () => {
  const facets = [];
  const R = 46, S = 31, T = 19;
  for (let k = 0; k < 8; k++) {
    const a = k * 45;
    const nextA = a + 45;
    const midA = a + 22.5;
    const prevMid = a - 22.5;
    // kite: table vertex → star points → girdle point
    facets.push({ pts: [pt(T, a), pt(S, prevMid), pt(R, a), pt(S, midA)], angle: a, kind: "kite" });
    // star triangle between two table vertices
    facets.push({ pts: [pt(T, a), pt(T, nextA), pt(S, midA)], angle: midA, kind: "star" });
    // upper-girdle facet
    facets.push({ pts: [pt(S, midA), pt(R, a), pt(R, midA), pt(R, nextA)], angle: midA, kind: "girdle" });
  }
  facets.push({ pts: Array.from({ length: 8 }, (_, k) => pt(T, k * 45)), angle: LIGHT, kind: "table" });
  return facets;
};

const FACETS = buildFacets();

export default function FacetedGem({ colors, size = 44 }) {
  const list = Array.isArray(colors) ? colors : [colors];
  const id = useMemo(() => `fg${Math.random().toString(36).slice(2, 8)}`, []);
  const base = (cx) => (list.length > 1 ? (cx < 50 ? list[0] : list[1]) : list[0]);

  return (
    <svg width={size} height={size} viewBox="0 0 100 100" role="img" aria-hidden="true">
      <defs>
        <radialGradient id={`${id}-glow`} cx="35%" cy="30%" r="70%">
          <stop offset="0%" stopColor="#fff" stopOpacity="0.55" />
          <stop offset="55%" stopColor="#fff" stopOpacity="0" />
        </radialGradient>
        <clipPath id={`${id}-clip`}>
          <circle cx="50" cy="50" r="47" />
        </clipPath>
      </defs>
      <circle cx="50" cy="50" r="47.5" fill={shade(list[0], 0.55)} />
      <g clipPath={`url(#${id}-clip)`}>
        {FACETS.map((f, i) => {
          const cx = f.pts.reduce((s, p) => s + p[0], 0) / f.pts.length;
          const b = base(cx);
          // brightness from the facet's direction relative to the light, plus a bit per facet type
          const dir = Math.cos(((f.angle - LIGHT) * Math.PI) / 180);
          const kindBoost = { table: 1.28, star: 1.12, kite: 1.0, girdle: 0.82 }[f.kind];
          const factor = f.kind === "table" ? 1.3 : (0.78 + 0.34 * dir) * kindBoost;
          return (
            <polygon
              key={i}
              points={poly(f.pts)}
              fill={shade(b, factor)}
              stroke="rgba(255,255,255,0.42)"
              strokeWidth="0.7"
              strokeLinejoin="round"
            />
          );
        })}
        <circle cx="50" cy="50" r="47" fill={`url(#${id}-glow)`} />
      </g>
      <circle cx="50" cy="50" r="47" fill="none" stroke="rgba(0,0,0,0.28)" strokeWidth="1.2" />
    </svg>
  );
}

/** Pulls the hex colors out of a CSS value like "linear-gradient(135deg,#1f4fa3 50%,#1f8a5b 50%)". */
export const colorsFromCss = (value) => {
  if (!value) return ["#bdbdbd"];
  const found = value.match(/#[0-9a-fA-F]{3,6}/g);
  return found && found.length ? (found.length > 1 ? found.slice(0, 2) : found) : ["#bdbdbd"];
};
