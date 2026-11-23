import { GEM_TREATMENT_BY_KEY } from "../../assets/data/gemstoneOptions";

export const isSold = (g) =>
  g?.inventoryStatus === "sold" || (typeof g?.countInStock === "number" && g.countInStock <= 0);

export const formatPrice = (price) => {
  if (price == null || Number.isNaN(Number(price))) return "Precio a consultar";
  return `$${Number(price).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
};

/** "Madagascar · Sin tratamiento · Certificada" */
export const gemSpecLine = (g) =>
  [
    g?.origin && g.origin !== "No determinado" ? g.origin : null,
    GEM_TREATMENT_BY_KEY[g?.treatment]?.label || null,
    g?.certified ? "Certificada" : null,
  ]
    .filter(Boolean)
    .join(" · ");
