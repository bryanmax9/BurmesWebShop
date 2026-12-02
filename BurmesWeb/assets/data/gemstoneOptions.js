// Shared option lists for the loose gemstones catalog (admin form + store filters).
// `key` is what we store in Firestore; `label` is shown in the UI (Spanish).

export const GEM_TYPES = [
  { key: "alexandrite", label: "Alejandrita", hex: "#6b8f71", image: require("../gems/types/alexandrite.png") },
  { key: "amethyst", label: "Amatista", hex: "#8e5bb5", image: require("../gems/types/amethyst.png") },
  { key: "aquamarine", label: "Aguamarina", hex: "#7fd1de", image: require("../gems/types/aquamarine.png") },
  { key: "citrine", label: "Citrino", hex: "#e9a935", image: require("../gems/types/citrine.png") },
  { key: "diamond", label: "Diamante", hex: "#dfe9f2", image: require("../gems/types/diamond.png") },
  { key: "emerald", label: "Esmeralda", hex: "#1f8a5b", image: require("../gems/types/emerald.png") },
  { key: "garnet", label: "Granate", hex: "#a0242f" },
  { key: "jade", label: "Jade", hex: "#4f9a6a", kind: "cab" },
  { key: "opal", label: "Ópalo", hex: "#cfe3e8", image: require("../gems/types/opal.png") },
  { key: "peridot", label: "Peridoto", hex: "#8cbd2a" },
  { key: "pearl", label: "Perlas", hex: "#efe6dd", kind: "pearl" },
  { key: "ruby", label: "Rubí", hex: "#c2182b", image: require("../gems/types/ruby.png") },
  { key: "sapphire", label: "Zafiro", hex: "#1f4fa3", image: require("../gems/types/sapphire.png") },
  { key: "spinel", label: "Espinela", hex: "#d6477a", image: require("../gems/types/spinel.png") },
  { key: "tanzanite", label: "Tanzanita", hex: "#4b4bb3", image: require("../gems/types/tanzanite.png") },
  { key: "topaz", label: "Topacio", hex: "#ea7d2c" },
  { key: "tourmaline", label: "Turmalina", hex: "#2f9a7a", image: require("../gems/types/tourmaline.png") },
  { key: "zircon", label: "Circón", hex: "#5fa8d3", image: require("../gems/types/zircon.png") },
].sort((a, b) => a.label.localeCompare(b.label, "es"));

export const GEM_COLORS = [
  { key: "bicolor", label: "Bicolor", hex: "linear-gradient(135deg,#1f4fa3 50%,#1f8a5b 50%)" },
  { key: "black", label: "Negro", hex: "#1c1c1c" },
  { key: "blue", label: "Azul", hex: "#1f4fa3" },
  { key: "brown", label: "Marrón", hex: "#7a4b2a" },
  { key: "color_change", label: "Cambio de color", hex: "linear-gradient(135deg,#3f8f5f 50%,#8a3fa0 50%)" },
  { key: "gray", label: "Gris", hex: "#8c8f94" },
  { key: "green", label: "Verde", hex: "#1f8a5b" },
  { key: "light_blue", label: "Celeste", hex: "#78c6ee" },
  { key: "orange", label: "Naranja", hex: "#e8731c" },
  { key: "padparadscha", label: "Padparadscha", hex: "#f08a6b" },
  { key: "paraiba", label: "Paraíba", hex: "#17c3c8" },
  { key: "peach", label: "Durazno", hex: "#f4b99a" },
  { key: "pink", label: "Rosa", hex: "#ec7fa9" },
  { key: "purple", label: "Morado", hex: "#7d47a8" },
  { key: "red", label: "Rojo", hex: "#c2182b" },
  { key: "teal", label: "Turquesa", hex: "#1c8f94" },
  { key: "white", label: "Blanco", hex: "#f4f4f4" },
  { key: "yellow", label: "Amarillo", hex: "#f2cf2e" },
  { key: "other", label: "Otro", hex: "#bdbdbd" },
];

// Simple outline paths drawn in a 0..48 box (used by <ShapeIcon/>).
export const GEM_SHAPES = [
  { key: "baguette", label: "Baguette", path: "M16 6h16v36H16z" },
  { key: "cabochon", label: "Cabujón", path: "M24 5c10 0 16 8 16 19s-6 19-16 19S8 35 8 24 14 5 24 5z" },
  { key: "cushion_elongated", label: "Cojín alargado", path: "M14 6h20q6 0 6 6v24q0 6-6 6H14q-6 0-6-6V12q0-6 6-6z", scale: [0.7, 1] },
  { key: "cushion_square", label: "Cojín cuadrado", path: "M14 6h20q8 0 8 8v20q0 8-8 8H14q-8 0-8-8V14q0-8 8-8z" },
  { key: "emerald_radiant", label: "Esmeralda / Radiante", path: "M13 6h22l7 7v22l-7 7H13l-7-7V13z", scale: [0.8, 1] },
  { key: "emerald_radiant_octagonal", label: "Esmeralda-Radiante (octogonal)", path: "M16 6h16l10 10v16L32 42H16L6 32V16z" },
  { key: "fancy", label: "Forma fantasía", path: "M24 4l7 12 13 2-9 10 3 14-14-7-14 7 3-14-9-10 13-2z" },
  { key: "free_form", label: "Forma libre", path: "M10 26C8 14 20 6 31 9c10 3 12 11 8 18-3 6-1 11-9 13-9 2-18-3-20-14z" },
  { key: "heart", label: "Corazón", path: "M24 42S6 30 6 17c0-6 4-10 9-10 4 0 7 2 9 6 2-4 5-6 9-6 5 0 9 4 9 10 0 13-18 25-18 25z" },
  { key: "marquise", label: "Marquesa", path: "M24 3c10 9 14 24 0 42C10 27 14 12 24 3z" },
  { key: "octagon", label: "Octágono", path: "M16 6h16l10 10v16L32 42H16L6 32V16z" },
  { key: "oval", label: "Ovalado", path: "M24 5c10 0 16 8 16 19s-6 19-16 19S8 35 8 24 14 5 24 5z" },
  { key: "pear", label: "Pera", path: "M24 4c8 10 16 18 16 28a16 14 0 0 1-32 0C8 22 16 14 24 4z" },
  { key: "round", label: "Redondo", path: "M24 5a19 19 0 1 1 0 38 19 19 0 0 1 0-38z" },
  { key: "shield", label: "Escudo", path: "M8 7h32v18c0 9-8 15-16 18C16 40 8 34 8 25z" },
  { key: "square_asscher", label: "Cuadrado – Asscher", path: "M14 6h20l8 8v20l-8 8H14l-8-8V14z" },
  { key: "sugarloaf", label: "Sugarloaf", path: "M24 5c10 0 18 8 18 20v10H6V25C6 13 14 5 24 5z" },
  { key: "trillion", label: "Trillón", path: "M24 5l19 34H5z" },
];

// Piedra del mes de nacimiento. Cada mes lista los tipos de gema que le corresponden;
// la piedra principal (primera) es la que se dibuja en el filtro.
export const BIRTH_MONTHS = [
  { key: "enero", abbr: "ENE", label: "Enero", types: ["garnet"] },
  { key: "febrero", abbr: "FEB", label: "Febrero", types: ["amethyst"] },
  { key: "marzo", abbr: "MAR", label: "Marzo", types: ["aquamarine"] },
  { key: "abril", abbr: "ABR", label: "Abril", types: ["diamond"] },
  { key: "mayo", abbr: "MAY", label: "Mayo", types: ["emerald"] },
  { key: "junio", abbr: "JUN", label: "Junio", types: ["pearl", "alexandrite"] },
  { key: "julio", abbr: "JUL", label: "Julio", types: ["ruby"] },
  { key: "agosto", abbr: "AGO", label: "Agosto", types: ["peridot", "spinel"] },
  { key: "septiembre", abbr: "SEP", label: "Septiembre", types: ["sapphire"] },
  { key: "octubre", abbr: "OCT", label: "Octubre", types: ["opal", "tourmaline"] },
  { key: "noviembre", abbr: "NOV", label: "Noviembre", types: ["topaz", "citrine"] },
  { key: "diciembre", abbr: "DIC", label: "Diciembre", types: ["tanzanite", "zircon"] },
];

// Keys heat / heat_beryllium / clarity_oil / none / other are kept so gems saved earlier still match.
export const GEM_TREATMENTS = [
  { key: "none", label: "Sin tratamiento" },
  { key: "heat", label: "Calor" },
  { key: "heat_beryllium", label: "Berilio" },
  { key: "clarity_oil", label: "Aceite" },
  { key: "thermal", label: "Térmico" },
  { key: "thermal_fusion", label: "Fusión térmica" },
  { key: "radiation", label: "Radiación" },
  { key: "irradiation", label: "Irradiación" },
  { key: "fracture_fill", label: "Relleno de fisuras" },
  { key: "diffusion", label: "Difusión" },
  { key: "dyed", label: "Tintado" },
  { key: "bleached", label: "Blanqueado" },
  { key: "coating", label: "Recubrimiento" },
  { key: "other", label: "Otro" },
];

/**
 * Treatments as GIA reports them for sapphires (each lab has its own wording; this follows GIA).
 * Shared keys (none, heat, heat_beryllium, dyed, coating, other) match the general list so older gems still read correctly.
 */
export const SAPPHIRE_TREATMENTS = [
  { key: "none", label: "Sin indicios de calentamiento", desc: "No se detectan evidencias de tratamiento térmico." },
  { key: "heat", label: "Calentamiento convencional", desc: "Tratamiento térmico para mejorar el color o la claridad." },
  { key: "heat_residues_insignificant", label: "Calentamiento con residuos insignificantes", desc: "Cantidades insignificantes de residuos en las fisuras." },
  { key: "heat_residues_minor", label: "Calentamiento con residuos menores", desc: "Pequeñas cantidades de residuos en las fisuras." },
  { key: "heat_residues_moderate", label: "Calentamiento con residuos moderados", desc: "Cantidad moderada de residuos en las fisuras." },
  { key: "heat_residues_significant", label: "Calentamiento con residuos significativos", desc: "Cantidad considerable de residuos en las fisuras." },
  { key: "titanium_diffusion", label: "Difusión de titanio", desc: "Modificación del color, generalmente azul." },
  { key: "heat_beryllium", label: "Difusión de berilio", desc: "Modificación del color mediante la incorporación de berilio." },
  { key: "glass_filling", label: "Relleno de vidrio", desc: "Relleno de fracturas con material vítreo." },
  { key: "lead_glass_filling", label: "Relleno de vidrio de plomo", desc: "Mejora artificial de la transparencia mediante vidrio con plomo." },
  { key: "dyed", label: "Teñido", desc: "Incorporación de colorantes artificiales." },
  { key: "coating", label: "Recubrimiento superficial", desc: "Aplicación de una capa artificial sobre la gema." },
  { key: "asterism_diffusion", label: "Difusión para asterismo", desc: "Creación o intensificación artificial del efecto estrella." },
  { key: "pht", label: "Tratamiento térmico bajo presión (PHT)", desc: "Tratamiento térmico bajo presión (nomenclatura GRS)." },
  { key: "other", label: "Otro", desc: null },
];

/** Treatment choices for a gem type: sapphires use GIA's sapphire wording, everything else the general list. */
export const treatmentOptionsFor = (gemType) => (gemType === "sapphire" ? SAPPHIRE_TREATMENTS : GEM_TREATMENTS);

/** Treatments that fill fractures (oil, resin…): they get a grade and, for emeralds, a filler type. */
export const CLARITY_TREATMENT_KEYS = ["clarity_oil", "fracture_fill"];

/** GIA's quantification of clarity enhancement. */
export const GEM_CLARITY_GRADES = [
  { key: "f1", label: "F1", desc: "Mejora de claridad menor" },
  { key: "f2", label: "F2", desc: "Mejora de claridad moderada" },
  { key: "f3", label: "F3", desc: "Mejora de claridad significativa" },
];

/** Filler identification GIA reports for emeralds. */
export const GEM_FILLER_TYPES = [
  { key: "A", label: "Tipo A", desc: "Aceites, ceras y/o resinas naturales" },
  { key: "B", label: "Tipo B", desc: "Resinas artificiales, como las resinas epóxicas (p. ej. Opticon, Permasafe, Araldite)" },
  { key: "unidentified", label: "Sin identificar", desc: "Material de relleno no identificado" },
];

export const GEM_ORIGINS = [
  "Afganistán",
  "África",
  "África Oriental",
  "Alemania",
  "Australia",
  "Birmania (Burma)",
  "Brasil",
  "Camboya",
  "Canadá",
  "China",
  "Colombia",
  "Estados Unidos",
  "Etiopía",
  "India",
  "Kenia",
  "Madagascar",
  "Montana (EE. UU.)",
  "Mozambique",
  "Nigeria",
  "Pakistán",
  "Perú",
  "Rusia",
  "Sri Lanka",
  "Tailandia",
  "Tanzania",
  "Vietnam",
  "Zambia",
  "No determinado",
];

export const INVENTORY_STATUSES = [
  { key: "available", label: "Disponible" },
  { key: "reserved", label: "Reservado" },
  { key: "sold", label: "Vendido" },
];

const byKey = (list) => Object.fromEntries(list.map((x) => [x.key, x]));
export const GEM_TYPE_BY_KEY = byKey(GEM_TYPES);
export const BIRTH_MONTH_BY_KEY = byKey(BIRTH_MONTHS);
export const GEM_COLOR_BY_KEY = byKey(GEM_COLORS);
export const GEM_SHAPE_BY_KEY = byKey(GEM_SHAPES);
export const GEM_TREATMENT_BY_KEY = byKey(GEM_TREATMENTS);
export const GEM_CLARITY_GRADE_BY_KEY = byKey(GEM_CLARITY_GRADES);
export const SAPPHIRE_TREATMENT_BY_KEY = byKey(SAPPHIRE_TREATMENTS);

/** Every treatment (general + sapphire-specific) for the shop filter, so no stone is left out of it. */
export const GEM_TREATMENT_FILTER_OPTIONS = [
  ...GEM_TREATMENTS.filter((t) => t.key !== "other"),
  ...SAPPHIRE_TREATMENTS.filter((t) => t.key !== "other" && !GEM_TREATMENT_BY_KEY[t.key]),
  { key: "other", label: "Otro" },
];
export const GEM_FILLER_BY_KEY = byKey(GEM_FILLER_TYPES);

/**
 * Gemological laboratories a stone can be certified by (the certificate is optional).
 *  - verify(number): a link that opens that exact report on the lab's site.
 *  - page: the lab's report-verification page, for labs that can't be linked to a specific number
 *    (the customer pastes the number there; the app copies it for them).
 *  - Labs with neither have no public online checker we could confirm, so the number is shown as plain text.
 */
export const GEM_CERT_LABS = [
  { key: "gia", label: "GIA", page: "https://www.gia.edu/report-check-landing", verify: (n) => `https://www.gia.edu/report-check?reportno=${encodeURIComponent(n)}` },
  { key: "grs", label: "GRS", page: "https://www.gemresearch.ch/report-verification" },
  { key: "ssef", label: "SSEF", page: "https://www.myssef.ch" },
  { key: "gubelin", label: "Gübelin", page: "https://gubelingemlab.com/en/gemlab/report-verification" },
  { key: "agl", label: "AGL" }, // AGL states it has no online report check
  { key: "igi", label: "IGI", verify: (n) => `https://www.igi.org/Verify-Your-Report/?r=${encodeURIComponent(n)}` },
  { key: "lotus", label: "Lotus", page: "https://lotusgemology.com/reports/report-lookup-guide" },
  { key: "aigs", label: "AIGS" },
  { key: "cgl", label: "CGL", page: "https://www.cgl.co.jp/english/report" },
  { key: "gfco", label: "GFCO" },
  { key: "git", label: "GIT" },
  { key: "hrd", label: "HRD" },
  { key: "other", label: "Otro" },
];
export const GEM_CERT_LAB_BY_KEY = byKey(GEM_CERT_LABS);

export const formatCarat = (n) => (n == null || Number.isNaN(Number(n)) ? "" : Number(n).toFixed(2));

/** "2.58 quilates Zafiro Durazno" — used as default listing title. */
export const buildGemTitle = ({ caratWeight, gemType, colors, variety }) => {
  const parts = [];
  if (caratWeight != null && caratWeight !== "") parts.push(`${formatCarat(caratWeight)} quilates`);
  const c = (colors || []).map((k) => GEM_COLOR_BY_KEY[k]?.label).filter(Boolean)[0];
  const t = GEM_TYPE_BY_KEY[gemType]?.label;
  if (t) parts.push(t);
  const v = gemType === "sapphire" && variety ? String(variety).trim() : "";
  if (v) parts.push(v);
  else if (c && gemType !== "ruby" && gemType !== "emerald") parts.push(c);
  return parts.join(" ");
};
