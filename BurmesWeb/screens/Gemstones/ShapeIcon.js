import React from "react";

/**
 * Original line-art icons for each gem shape, drawn as SVG (viewBox 100×100).
 *  - "step"      → step cuts (emerald, baguette, asscher…): concentric inset outlines + corner lines
 *  - "brilliant" → brilliant cuts (round, oval, pear…): table + radiating facet lines
 *  - "cab"       → cabochon (sugarloaf): smooth dome, no facets
 */

const rad = (d) => (d * Math.PI) / 180;

/** Fit a point list into a 80×80 box centered at (50,50), keeping the aspect ratio. */
const fit = (pts, box = 80) => {
  const xs = pts.map((p) => p[0]);
  const ys = pts.map((p) => p[1]);
  const minX = Math.min(...xs), maxX = Math.max(...xs);
  const minY = Math.min(...ys), maxY = Math.max(...ys);
  const k = box / Math.max(maxX - minX, maxY - minY);
  const cx = (minX + maxX) / 2, cy = (minY + maxY) / 2;
  return pts.map(([x, y]) => [50 + (x - cx) * k, 50 + (y - cy) * k]);
};

const ellipse = (rx, ry, n = 32) =>
  Array.from({ length: n }, (_, i) => [rx * Math.cos(rad((360 / n) * i - 90)), ry * Math.sin(rad((360 / n) * i - 90))]);

const roundedRect = (w, h, r, seg = 6) => {
  const pts = [];
  const corners = [
    [w / 2 - r, -h / 2 + r, -90],
    [w / 2 - r, h / 2 - r, 0],
    [-w / 2 + r, h / 2 - r, 90],
    [-w / 2 + r, -h / 2 + r, 180],
  ];
  corners.forEach(([cx, cy, a0]) => {
    for (let i = 0; i <= seg; i++) {
      const a = rad(a0 + (90 / seg) * i);
      pts.push([cx + r * Math.cos(a), cy + r * Math.sin(a)]);
    }
  });
  return pts;
};

/** Rectangle with the four corners cut at 45°. */
const cutRect = (w, h, c) => [
  [-w / 2 + c, -h / 2], [w / 2 - c, -h / 2], [w / 2, -h / 2 + c], [w / 2, h / 2 - c],
  [w / 2 - c, h / 2], [-w / 2 + c, h / 2], [-w / 2, h / 2 - c], [-w / 2, -h / 2 + c],
];

const heart = () =>
  Array.from({ length: 48 }, (_, i) => {
    const t = rad((360 / 48) * i);
    return [16 * Math.sin(t) ** 3, -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t))];
  });

const pear = () =>
  Array.from({ length: 48 }, (_, i) => {
    const t = rad((360 / 48) * i);
    return [Math.sin(t) * Math.sin(t / 2) ** 2, -Math.cos(t)];
  });

const marquise = () => {
  const up = Array.from({ length: 13 }, (_, i) => {
    const y = -1 + (2 * i) / 12;
    return [0.55 * (1 - y * y), y];
  });
  const down = up.slice(1, -1).map(([x, y]) => [-x, y]).reverse();
  return [...up, ...down];
};

const star = (outer, inner, points) =>
  Array.from({ length: points * 2 }, (_, i) => {
    const r = i % 2 === 0 ? outer : inner;
    const a = rad((180 / points) * i - 90);
    return [r * Math.cos(a), r * Math.sin(a)];
  });

// Irregular organic outline for "forma libre".
const freeForm = () =>
  Array.from({ length: 40 }, (_, i) => {
    const t = rad((360 / 40) * i);
    const r = 36 + 9 * Math.sin(2 * t + 0.9) + 6 * Math.sin(3 * t + 2.1) + 3 * Math.sin(5 * t);
    return [r * Math.cos(t) * 1.08, r * Math.sin(t) * 0.92];
  });

const dome = () => {
  const arc = Array.from({ length: 17 }, (_, i) => {
    const a = rad(180 + (180 / 16) * i);
    return [Math.cos(a), 0.95 * Math.sin(a)];
  });
  return [...arc, [1, 0.35], [-1, 0.35]];
};

const SHAPES = {
  baguette: () => ({ kind: "step", pts: [[-17, -40], [17, -40], [17, 40], [-17, 40]], insets: [6, 11.5] }),
  cabochon: () => ({ kind: "cab", pts: ellipse(33, 41) }),
  cushion_elongated: () => ({ kind: "brilliant", pts: roundedRect(58, 76, 20) }),
  cushion_square: () => ({ kind: "brilliant", pts: roundedRect(76, 76, 24) }),
  emerald_radiant: () => ({ kind: "step", pts: cutRect(62, 80, 14), rings: [0.76, 0.54, 0.32] }),
  emerald_radiant_octagonal: () => ({ kind: "step", pts: cutRect(72, 80, 22), rings: [0.76, 0.54, 0.32] }),
  free_form: () => ({ kind: "brilliant", pts: freeForm() }),
  fancy: () => ({ kind: "brilliant", pts: star(46, 18, 4), segStep: 1 }),
  heart: () => ({ kind: "brilliant", pts: heart() }),
  marquise: () => ({ kind: "brilliant", pts: marquise() }),
  octagon: () => ({ kind: "step", pts: cutRect(76, 76, 24), rings: [0.76, 0.54, 0.32] }),
  oval: () => ({ kind: "brilliant", pts: ellipse(30, 40) }),
  pear: () => ({ kind: "brilliant", pts: pear() }),
  round: () => ({ kind: "brilliant", pts: ellipse(40, 40) }),
  shield: () => ({
    kind: "brilliant",
    pts: [[-34, -34], [34, -34], [34, 0], [30, 14], [20, 26], [0, 42], [-20, 26], [-30, 14], [-34, 0]],
    segStep: 1,
  }),
  square_asscher: () => ({ kind: "step", pts: cutRect(74, 74, 18), rings: [0.8, 0.62, 0.44, 0.26] }),
  sugarloaf: () => ({ kind: "cab", pts: dome() }),
  trillion: () => ({ kind: "brilliant", pts: [[0, -42], [42, 34], [-42, 34]], segStep: 1, dense: true }),
};

const centroid = (pts) => [pts.reduce((s, p) => s + p[0], 0) / pts.length, pts.reduce((s, p) => s + p[1], 0) / pts.length];
const scaleAbout = (pts, c, k) => pts.map(([x, y]) => [c[0] + (x - c[0]) * k, c[1] + (y - c[1]) * k]);
const d = (pts) => `M${pts.map((p) => p.map((v) => v.toFixed(2)).join(" ")).join("L")}Z`;

// Densify a polygon so a few-vertex shape (triangle) still gets smooth facet lines.
const densify = (pts, per = 5) => {
  const out = [];
  pts.forEach((p, i) => {
    const q = pts[(i + 1) % pts.length];
    for (let s = 0; s < per; s++) out.push([p[0] + ((q[0] - p[0]) * s) / per, p[1] + ((q[1] - p[1]) * s) / per]);
  });
  return out;
};

const INK = "#3a372f";
const STONE = "#efe9da";

export default function ShapeIcon({ shape, size = 48 }) {
  const make = SHAPES[shape];
  if (!make) return null;
  const spec = make();
  const outer = fit(spec.pts);
  const c = centroid(outer);

  const lines = [];
  const rings = [];
  let table = null;

  if (spec.kind === "step") {
    if (spec.insets) {
      // Sharp rectangle: every step is inset the same distance on all four sides.
      spec.insets.forEach((dd) =>
        rings.push(outer.map(([x, y]) => [x - Math.sign(x - c[0]) * dd, y - Math.sign(y - c[1]) * dd]))
      );
    } else {
      spec.rings.forEach((k) => rings.push(scaleAbout(outer, c, k)));
    }
    const inner = rings[rings.length - 1];
    outer.forEach((p, i) => lines.push([p, rings[0][i]]));
    rings.slice(0, -1).forEach((r, ri) => {
      // corner lines between consecutive rings
      r.forEach((p, i) => lines.push([p, rings[ri + 1][i]]));
    });
    table = inner;
  } else if (spec.kind === "brilliant") {
    const base = spec.dense ? densify(outer) : outer;
    table = scaleAbout(base, c, 0.5);
    const step = spec.segStep || Math.max(1, Math.round(base.length / 11));
    base.forEach((p, i) => {
      if (i % step === 0) lines.push([p, table[i]]);
    });
    // star facets: connect each table point to the midpoint of the outline between facet lines
    if (step > 1) {
      base.forEach((p, i) => {
        if (i % step === 0) {
          const nxt = base[(i + step) % base.length];
          lines.push([table[i], [(p[0] + nxt[0]) / 2, (p[1] + nxt[1]) / 2]]);
        }
      });
    }
  } else {
    // cabochon: a smooth inner highlight instead of facets
    rings.push(scaleAbout(outer, c, 0.68));
  }

  return (
    <svg width={size} height={size} viewBox="0 0 100 100" fill="none" stroke={INK} strokeLinejoin="round" strokeLinecap="round" role="img" aria-hidden="true">
      <path d={d(outer)} fill={STONE} strokeWidth="2.4" />
      {rings.map((r, i) => (
        <path key={i} d={d(r)} strokeWidth="1.4" fill={i === rings.length - 1 && spec.kind === "step" ? "rgba(255,255,255,0.7)" : "none"} />
      ))}
      {table && spec.kind === "brilliant" && <path d={d(table)} strokeWidth="1.4" fill="rgba(255,255,255,0.7)" />}
      {lines.map(([a, b], i) => (
        <line key={i} x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} strokeWidth="1.1" />
      ))}
    </svg>
  );
}
