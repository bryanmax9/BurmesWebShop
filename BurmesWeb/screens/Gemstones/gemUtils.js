import { GEM_TREATMENT_BY_KEY, GEM_CERT_LABS, GEM_CERT_LAB_BY_KEY, GEM_CLARITY_GRADE_BY_KEY, GEM_FILLER_BY_KEY, CLARITY_TREATMENT_KEYS, SAPPHIRE_TREATMENT_BY_KEY } from "../../assets/data/gemstoneOptions";

export const isSold = (g) =>
  g?.inventoryStatus === "sold" || (typeof g?.countInStock === "number" && g.countInStock <= 0);

/**
 * Certificate of a stone as { key, label, number }, or null when it has none.
 * Also understands older gems, where the lab box held free text (a lab name or just the number).
 */
export const certInfo = (g) => {
  if (!g) return null;
  const raw = String(g.certLab || "").trim();
  let key = null;
  let name = g.certLabName ? String(g.certLabName).trim() : null;
  let number = g.certNumber ? String(g.certNumber).trim() : null;
  if (GEM_CERT_LAB_BY_KEY[raw]) key = raw;
  else if (raw) {
    const hit = GEM_CERT_LABS.find((l) => l.label.toLowerCase() === raw.toLowerCase());
    if (hit) key = hit.key;
    else if (/^[\d\s-]+$/.test(raw)) number = number || raw; // old data: the number was typed as the lab
    else { key = "other"; name = name || raw; }
  }
  if (!key && !number && g.certified !== true) return null;
  const label = key === "other" ? name || "Otro laboratorio" : key ? GEM_CERT_LAB_BY_KEY[key].label : "Certificada";
  return { key, label, number };
};

/**
 * Treatment as { label, summary, notes[] }, or null.
 *  - summary: "Aceite · F2"
 *  - notes: the subtitle lines ("Material de relleno: Tipo A · …", "Grado de tratamiento: F2 · …"), emeralds only
 */
export const treatmentInfo = (g) => {
  // Sapphires use GIA's sapphire wording (with a one-line explanation as the subtitle).
  if (g && g.gemType === "sapphire" && SAPPHIRE_TREATMENT_BY_KEY[g.treatment]) {
    const st = SAPPHIRE_TREATMENT_BY_KEY[g.treatment];
    return { label: st.label, summary: st.label, notes: st.desc ? [st.desc] : [] };
  }
  const t = GEM_TREATMENT_BY_KEY[g && g.treatment];
  if (!t) return null;
  // Grade and filler classification are reported for emeralds only.
  const emeraldFill = CLARITY_TREATMENT_KEYS.includes(g.treatment) && g.gemType === "emerald";
  const grade = emeraldFill ? GEM_CLARITY_GRADE_BY_KEY[g.clarityGrade] : null;
  const filler = emeraldFill ? GEM_FILLER_BY_KEY[g.fillerType] : null;
  const notes = [];
  if (filler) notes.push(`Material de relleno: ${filler.label} · ${filler.desc}`);
  if (grade) notes.push(`Grado de tratamiento: ${grade.label} · ${grade.desc}`);
  return { label: t.label, summary: grade ? `${t.label} · ${grade.label}` : t.label, notes };
};

/** Where to check a certificate: { url, copy } (copy = the number must be pasted on the lab's page), or null. */
export const certVerify = (cert) => {
  const lab = cert && cert.key ? GEM_CERT_LAB_BY_KEY[cert.key] : null;
  if (!lab) return null;
  if (lab.verify && cert.number) return { url: lab.verify(cert.number), copy: false };
  if (lab.page) return { url: lab.page, copy: !!cert.number };
  return null;
};

export const formatPrice = (price) => {
  if (price == null || Number.isNaN(Number(price))) return "Precio a consultar";
  return `$${Number(price).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} USD`;
};

/** "Madagascar · Sin tratamiento · Certificada" */
export const gemSpecLine = (g) =>
  [
    g?.origin && g.origin !== "No determinado" ? g.origin : null,
    treatmentInfo(g)?.summary || null,
    certInfo(g) ? (certInfo(g).key ? `Certificada ${certInfo(g).label}` : "Certificada") : null,
  ]
    .filter(Boolean)
    .join(" · ");
