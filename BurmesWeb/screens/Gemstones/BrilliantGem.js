import React, { useMemo } from "react";
import { shade } from "./FacetedGem";

/**
 * Round-brilliant gem icon in a flat "starburst" style: two rings of small light/dark triangles
 * around a bright star-shaped table, in one hue with no outline, so it sits naturally next to the
 * other gem-type icons in the filter. Facet brightness is pseudo-random but deterministic.
 */

const pt = (r, deg) => {
  const a = (deg * Math.PI) / 180;
  return [50 + r * Math.cos(a), 50 + r * Math.sin(a)];
};
const poly = (pts) => pts.map((p) => p.map((v) => v.toFixed(2)).join(",")).join(" ");
const LIGHT = -135;
const rnd = (i) => {
  const x = Math.sin(i * 12.9898 + 78.233) * 43758.5453;
  return x - Math.floor(x);
};

const build = () => {
  const facets = [];
  let k = 0;
  const light = (angle) => 0.14 * Math.cos(((angle - LIGHT) * Math.PI) / 180);
  const tone = (angle, lo, hi) => lo + (hi - lo) * rnd(k++) + light(angle);

  // outer ring (girdle facets): 24 base triangles + 24 pointing triangles
  const N1 = 24, s1 = 360 / N1, R = 49.5, Rm = 33;
  for (let j = 0; j < N1; j++) {
    const a0 = j * s1, a1 = a0 + s1, mid = a0 + s1 / 2;
    facets.push({ pts: [pt(R, a0), pt(R, a1), pt(Rm, mid)], f: tone(mid, 0.72, 1.22) });
    facets.push({ pts: [pt(Rm, mid), pt(Rm, mid + s1), pt(R, a1)], f: tone(a1, 0.66, 1.16) });
  }
  // middle ring: 12 long triangles converging on the table
  const N2 = 12, s2 = 360 / N2, Rt = 14;
  for (let j = 0; j < N2; j++) {
    const b0 = j * s2 + s2 / 2, b1 = b0 + s2, bm = b0 + s2 / 2;
    facets.push({ pts: [pt(Rm, b0), pt(Rm, b1), pt(Rt, bm)], f: tone(bm, 0.6, 1.28) });
    facets.push({ pts: [pt(Rt, bm), pt(Rt, bm + s2), pt(Rm, b1)], f: tone(b1, 0.78, 1.2) });
  }
  return facets;
};
const FACETS = build();

export default function BrilliantGem({ hex, size = 44 }) {
  const id = useMemo(() => `bg${Math.random().toString(36).slice(2, 8)}`, []);
  return (
    <svg width={size} height={size} viewBox="0 0 100 100" role="img" aria-hidden="true">
      <defs>
        <radialGradient id={`${id}-g`} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#fff" stopOpacity="0.38" />
          <stop offset="38%" stopColor="#fff" stopOpacity="0.05" />
          <stop offset="82%" stopColor="#000" stopOpacity="0" />
          <stop offset="100%" stopColor="#000" stopOpacity="0.22" />
        </radialGradient>
        <clipPath id={`${id}-c`}>
          <circle cx="50" cy="50" r="49.5" />
        </clipPath>
      </defs>
      <circle cx="50" cy="50" r="49.5" fill={shade(hex, 0.8)} />
      <g clipPath={`url(#${id}-c)`}>
        {FACETS.map((f, i) => (
          <polygon key={i} points={poly(f.pts)} fill={shade(hex, f.f)} stroke={shade(hex, 0.9)} strokeWidth="0.35" strokeLinejoin="round" />
        ))}
        {/* table: bright octagon with a darker 8-point star */}
        <polygon points={poly(Array.from({ length: 8 }, (_, k) => pt(14, k * 45 + 22.5)))} fill={shade(hex, 1.2)} />
        <polygon points={poly(Array.from({ length: 16 }, (_, k) => pt(k % 2 ? 4 : 14, k * 22.5 - 90)))} fill={shade(hex, 0.86)} opacity="0.9" />
        <circle cx="50" cy="50" r="49.5" fill={`url(#${id}-g)`} />
      </g>
    </svg>
  );
}
