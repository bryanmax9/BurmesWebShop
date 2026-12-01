import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  ActivityIndicator,
  Image,
  Platform,
  useWindowDimensions,
} from "react-native";
import { useAuth } from "../../contexts/AuthContext";
import Footer from "../../Shared/Footer";
import {
  GEM_TYPES,
  GEM_COLORS,
  GEM_SHAPES,
  GEM_TREATMENT_FILTER_OPTIONS,
  GEM_ORIGINS,
  GEM_TYPE_BY_KEY,
  BIRTH_MONTHS,
  BIRTH_MONTH_BY_KEY,
} from "../../assets/data/gemstoneOptions";
import { isSold, formatPrice, gemSpecLine, certInfo } from "./gemUtils";
import CertBadge from "./CertBadge";
import FacetedGem, { colorsFromCss } from "./FacetedGem";
import ShapeIcon from "./ShapeIcon";
import GemTypeIcon from "./GemTypeIcon";
import MonthTile from "./MonthTile";

const web = Platform.OS === "web";
const PAGE_SIZE = 24;

// Page palette (warm cream, like the rest of a luxury catalogue)
const C = {
  page: "#f5f1e8",
  panel: "#fbf9f4",
  border: "#d9d2c2",
  badge: "#e7e1d1",
  ink: "#1a1a1a",
  text: "#4a463d",
  muted: "#7a7567",
  gold: "#9b8c6e",
};

const BANNER = { image: require("../../assets/gems/banner.jpg"), w: 1600, h: 900, focus: 44 };

const SORTS = [
  { key: "newest", label: "Más recientes" },
  { key: "price_asc", label: "Precio: menor a mayor" },
  { key: "price_desc", label: "Precio: mayor a menor" },
  { key: "carat_asc", label: "Quilates: menor a mayor" },
  { key: "carat_desc", label: "Quilates: mayor a menor" },
  { key: "name", label: "Alfabético, A-Z" },
];

const EMPTY_FILTERS = {
  types: [],
  colors: [],
  shapes: [],
  months: [],
  treatments: [],
  origins: [],
  certified: null, // null = ambas, true / false
  caratMin: "", caratMax: "",
  priceMin: "", priceMax: "",
  lengthMin: "", lengthMax: "",
  widthMin: "", widthMax: "",
  depthMin: "", depthMax: "",
};

const num = (v) => {
  const n = Number(String(v).replace(",", "."));
  return String(v).trim() === "" || !Number.isFinite(n) ? null : n;
};

const inRange = (value, min, max) => {
  const lo = num(min);
  const hi = num(max);
  if (lo == null && hi == null) return true;
  if (value == null) return false;
  return (lo == null || value >= lo) && (hi == null || value <= hi);
};

const toggle = (list, key) => (list.includes(key) ? list.filter((x) => x !== key) : [...list, key]);

/* ───────────── hero ───────────── */

// Same banner design as before; only the picture changed. `focus` = vertical position (%) of the
// part of the photo to keep in view (the stones).
function Hero({ hPad, small, onHome }) {
  const [w, setW] = useState(0);
  const height = small ? 380 : 480;
  const scale = w > 0 ? Math.max(w / BANNER.w, height / BANNER.h) : 1;
  const iw = BANNER.w * scale;
  const ih = BANNER.h * scale;
  const top = Math.min(0, Math.max(height - ih, height / 2 - (BANNER.focus / 100) * ih));
  return (
    <View style={[s.hero, { height }]} onLayout={(e) => setW(e.nativeEvent.layout.width)}>
      {w > 0 && (
        <Image
          source={BANNER.image}
          resizeMode="stretch"
          style={{ position: "absolute", width: iw, height: ih, left: (w - iw) / 2, top }}
        />
      )}
      {/* dark scrim so the centered text stays readable over the photo */}
      <View
        pointerEvents="none"
        style={[
          StyleSheet.absoluteFill,
          web
            ? { backgroundImage: "linear-gradient(to bottom, rgba(22,17,12,0.62) 0%, rgba(22,17,12,0.5) 45%, rgba(22,17,12,0.68) 100%)" }
            : { backgroundColor: "rgba(22,17,12,0.58)" },
        ]}
      />
      <View style={[s.heroInner, { paddingHorizontal: hPad }]}>
        <Text style={s.crumbs}>
          <Text onPress={onHome} style={s.crumbLink}>Inicio</Text>
          {"   /   "}Gemas sueltas
        </Text>
        <Text style={[s.heroTitle, { fontSize: small ? 40 : 66, lineHeight: small ? 48 : 76 }]} accessibilityRole="header" aria-level={1}>
          Gemas sueltas
        </Text>
        <Text style={[s.heroText, { fontSize: small ? 15 : 18, lineHeight: small ? 24 : 29 }]}>
          La piedra de la foto es la piedra que recibes. Cada una está clasificada y fotografiada
          individualmente: cómprala suelta o crea una joya alrededor de ella.
        </Text>
      </View>
    </View>
  );
}

/* ───────────── filter pieces ───────────── */

function FilterCard({ label, sub, selected, onPress, round, children }) {
  const { width: screenW } = useWindowDimensions();
  return (
    <TouchableOpacity style={[s.fCard, screenW < 600 && { width: 84 }, selected && s.fCardOn]} onPress={onPress} activeOpacity={0.85}>
      <View style={[s.fVisual, round && s.fRing, round && selected && s.fRingOn]}>{children}</View>
      <Text style={[s.fLabel, !!sub && { minHeight: 0 }, selected && s.fLabelOn]} numberOfLines={3}>{label}</Text>
      {!!sub && <Text style={s.fSub} numberOfLines={2}>{sub}</Text>}
    </TouchableOpacity>
  );
}

function Arrow({ dir, disabled, onPress }) {
  return (
    <TouchableOpacity
      onPress={onPress}
      disabled={disabled}
      accessibilityLabel={dir === "prev" ? "Anterior" : "Siguiente"}
      style={[s.arrowBtn, disabled && { opacity: 0.35 }]}
    >
      <Text style={s.arrowText}>{dir === "prev" ? "‹" : "›"}</Text>
    </TouchableOpacity>
  );
}

function FilterPanel({ title, count, countLabel, children }) {
  const { width: screenW } = useWindowDimensions();
  const compact = screenW < 600; // phones: swipe instead of arrow buttons, tighter padding
  const ref = useRef(null);
  const [x, setX] = useState(0);
  const [cw, setCw] = useState(0);
  const [vw, setVw] = useState(0);
  const canPrev = x > 4;
  const canNext = x + vw < cw - 4;
  const go = (d) => ref.current?.scrollTo({ x: Math.max(0, x + d * vw * 0.8), animated: true });
  return (
    <View style={[s.panel, compact && { paddingHorizontal: 12, paddingTop: 16 }]}>
      <View style={s.panelHead}>
        <Text style={s.panelTitle}>{title}</Text>
        <View style={s.countBadge}>
          <Text style={s.countBadgeText}>{count} {countLabel}</Text>
        </View>
      </View>
      <View style={s.carouselRow}>
        {!compact && <Arrow dir="prev" disabled={!canPrev} onPress={() => go(-1)} />}
        <ScrollView
          ref={ref}
          horizontal
          showsHorizontalScrollIndicator={false}
          scrollEventThrottle={16}
          onScroll={(e) => setX(e.nativeEvent.contentOffset.x)}
          onContentSizeChange={(w) => setCw(w)}
          onLayout={(e) => setVw(e.nativeEvent.layout.width)}
          style={{ flex: 1 }}
          contentContainerStyle={{ gap: 8, paddingVertical: 6 }}
        >
          {children}
        </ScrollView>
        {!compact && <Arrow dir="next" disabled={!canNext} onPress={() => go(1)} />}
      </View>
    </View>
  );
}

function RangeInputs({ label, unit, min, max, onMin, onMax }) {
  return (
    <View style={{ flex: 1, minWidth: 220 }}>
      <Text style={s.fieldLabel}>{label}</Text>
      <View style={s.rangeRow}>
        <View style={s.rangeBox}>
          <TextInput style={s.rangeInput} value={min} onChangeText={onMin} placeholder="Mín." placeholderTextColor="#aaa49a" keyboardType="decimal-pad" />
          {!!unit && <Text style={s.rangeUnit}>{unit}</Text>}
        </View>
        <Text style={s.rangeTo}>a</Text>
        <View style={s.rangeBox}>
          <TextInput style={s.rangeInput} value={max} onChangeText={onMax} placeholder="Máx." placeholderTextColor="#aaa49a" keyboardType="decimal-pad" />
          {!!unit && <Text style={s.rangeUnit}>{unit}</Text>}
        </View>
      </View>
    </View>
  );
}

function CheckList({ options, selected, onToggle }) {
  return (
    <View style={s.checkWrap}>
      {options.map((o) => {
        const on = selected.includes(o.key);
        return (
          <TouchableOpacity key={o.key} style={s.checkItem} onPress={() => onToggle(o.key)}>
            <View style={[s.checkBox, on && s.checkBoxOn]}>{on && <Text style={s.checkTick}>✓</Text>}</View>
            <Text style={s.checkLabel}>{o.label}</Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );
}

function MorePanel({ title, children }) {
  const { width: screenW } = useWindowDimensions();
  return (
    <View style={[s.morePanel, screenW < 600 && { padding: 14 }]}>
      <Text style={s.panelTitle}>{title}</Text>
      <View style={{ marginTop: 18, gap: 16 }}>{children}</View>
    </View>
  );
}

/* ───────────── product card ───────────── */

function GemCard({ gem, onPress, width }) {
  const sold = isSold(gem);
  const reserved = !sold && gem.inventoryStatus === "reserved";
  const spec = gemSpecLine(gem);
  return (
    <TouchableOpacity style={{ width, marginBottom: 34 }} onPress={() => onPress(gem)} activeOpacity={0.92}>
      <View style={s.cardTile}>
        {gem.image ? (
          <Image source={{ uri: gem.image }} style={s.cardImg} resizeMode="contain" />
        ) : (
          <View style={[s.cardImg, s.cardNoImg]}><Text style={{ fontSize: 40 }}>💎</Text></View>
        )}
        <View style={s.tagRow}>
          {certInfo(gem) && (
            <View style={[s.tag, { justifyContent: "center" }]}>
              {certInfo(gem).key === "gia" ? <CertBadge cert={certInfo(gem)} height={13} /> : <Text style={s.tagText}>{certInfo(gem).key ? `Cert. ${certInfo(gem).label}` : "Certificada"}</Text>}
            </View>
          )}
          {gem.spinFrames?.length > 0 && <View style={s.tag}><Text style={s.tagText}>360°</Text></View>}
        </View>
        {(sold || reserved) && (
          <View style={[s.statusTag, sold ? s.statusSold : s.statusReserved]}>
            <Text style={s.statusText}>{sold ? "Vendida" : "Reservada"}</Text>
          </View>
        )}
      </View>
      <Text style={s.cardTitle} numberOfLines={2}>{gem.name}</Text>
      {!!spec && <Text style={s.cardSpec} numberOfLines={2}>{spec}</Text>}
      <Text style={s.cardPrice}>{formatPrice(gem.price)}</Text>
    </TouchableOpacity>
  );
}

/* ───────────── main page ───────────── */

export default function GemstoneCollection({ onGemPress, onNavigate, initialType, onScroll }) {
  const { getGemstones } = useAuth();
  const { width } = useWindowDimensions();
  const [gems, setGems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [filters, setFilters] = useState({ ...EMPTY_FILTERS, types: initialType ? [initialType] : [] });
  const [moreOpen, setMoreOpen] = useState(false);
  const [showSold, setShowSold] = useState(false);
  const [sort, setSort] = useState("newest");
  const [sortOpen, setSortOpen] = useState(false);
  const [visible, setVisible] = useState(PAGE_SIZE);

  const small = width < 768;
  const hPad = width < 600 ? 16 : width < 1024 ? 28 : 40;
  const cols = width >= 1100 ? 4 : width >= 700 ? 3 : 2;
  const gap = width < 600 ? 14 : 24;
  const gridW = Math.min(width, 1440) - hPad * 2;
  const cardW = Math.floor((gridW - gap * (cols - 1) - 1) / cols);

  useEffect(() => {
    let alive = true;
    setLoading(true);
    getGemstones()
      .then((l) => alive && setGems(l || []))
      .catch(() => alive && setError(true))
      .finally(() => alive && setLoading(false));
    return () => { alive = false; };
  }, [getGemstones]);

  useEffect(() => {
    setFilters((f) => ({ ...f, types: initialType ? [initialType] : [] }));
  }, [initialType]);

  const set = (patch) => { setFilters((f) => ({ ...f, ...patch })); setVisible(PAGE_SIZE); };

  const results = useMemo(() => {
    const f = filters;
    let list = gems.filter((g) => {
      if (!showSold && isSold(g)) return false;
      if (f.types.length && !f.types.includes(g.gemType)) return false;
      if (f.colors.length && !(g.colors || []).some((c) => f.colors.includes(c))) return false;
      if (f.shapes.length && !f.shapes.includes(g.shape)) return false;
      if (f.months.length && !f.months.some((m) => BIRTH_MONTH_BY_KEY[m]?.types.includes(g.gemType))) return false;
      if (f.treatments.length && !f.treatments.includes(g.treatment)) return false;
      if (f.origins.length && !f.origins.includes(g.origin)) return false;
      if (f.certified != null && !!g.certified !== f.certified) return false;
      return (
        inRange(g.caratWeight, f.caratMin, f.caratMax) &&
        inRange(g.price, f.priceMin, f.priceMax) &&
        inRange(g.length, f.lengthMin, f.lengthMax) &&
        inRange(g.width, f.widthMin, f.widthMax) &&
        inRange(g.depth, f.depthMin, f.depthMax)
      );
    });
    const by = {
      newest: (a, b) => (b.createdAt || "").localeCompare(a.createdAt || ""),
      price_asc: (a, b) => (a.price ?? Infinity) - (b.price ?? Infinity),
      price_desc: (a, b) => (b.price ?? -Infinity) - (a.price ?? -Infinity),
      carat_asc: (a, b) => (a.caratWeight ?? Infinity) - (b.caratWeight ?? Infinity),
      carat_desc: (a, b) => (b.caratWeight ?? -Infinity) - (a.caratWeight ?? -Infinity),
      name: (a, b) => (a.name || "").localeCompare(b.name || "", "es"),
    }[sort];
    list = [...list].sort(by);
    // Sold stones sink to the end when "recently sold" is shown.
    return list.sort((a, b) => Number(isSold(a)) - Number(isSold(b)));
  }, [gems, filters, showSold, sort]);

  const dirty = JSON.stringify(filters) !== JSON.stringify(EMPTY_FILTERS) || showSold;
  const reset = () => { setFilters({ ...EMPTY_FILTERS }); setShowSold(false); setVisible(PAGE_SIZE); };

  return (
    <ScrollView
      style={s.page}
      showsVerticalScrollIndicator={false}
      onScroll={(e) => onScroll && onScroll(e.nativeEvent.contentOffset.y)}
      scrollEventThrottle={16}
    >
      <Hero hPad={hPad} small={small} onHome={() => onNavigate && onNavigate("home")} />

      <View style={s.body}>
        {/* Filters */}
        <View style={[s.filters, { paddingHorizontal: hPad }]}>
          <FilterPanel title="TIPO DE GEMA" count={GEM_TYPES.length} countLabel="tipos">
            {GEM_TYPES.map((t) => (
              <FilterCard key={t.key} round label={t.label} selected={filters.types.includes(t.key)} onPress={() => set({ types: toggle(filters.types, t.key) })}>
                <GemTypeIcon type={t} size={44} />
              </FilterCard>
            ))}
          </FilterPanel>

          <FilterPanel title="COLOR" count={GEM_COLORS.length} countLabel="colores">
            {GEM_COLORS.map((c) => (
              <FilterCard key={c.key} round label={c.label} selected={filters.colors.includes(c.key)} onPress={() => set({ colors: toggle(filters.colors, c.key) })}>
                <FacetedGem colors={colorsFromCss(c.hex)} size={44} />
              </FilterCard>
            ))}
          </FilterPanel>

          <FilterPanel title="FORMA" count={GEM_SHAPES.length} countLabel="formas">
            {GEM_SHAPES.map((sh) => (
              <FilterCard key={sh.key} label={sh.label} selected={filters.shapes.includes(sh.key)} onPress={() => set({ shapes: toggle(filters.shapes, sh.key) })}>
                <ShapeIcon shape={sh.key} size={46} />
              </FilterCard>
            ))}
          </FilterPanel>

          <FilterPanel title="PIEDRA DEL MES DE NACIMIENTO" count={BIRTH_MONTHS.length} countLabel="meses">
            {BIRTH_MONTHS.map((m, i) => (
              <FilterCard
                key={m.key}
                label={m.label}
                sub={m.types.map((k) => GEM_TYPE_BY_KEY[k]?.label).filter(Boolean).join(" · ")}
                selected={filters.months.includes(m.key)}
                onPress={() => set({ months: toggle(filters.months, m.key) })}
              >
                <MonthTile abbr={m.abbr} number={i + 1} hex={GEM_TYPE_BY_KEY[m.types[0]].hex} selected={filters.months.includes(m.key)} />
              </FilterCard>
            ))}
          </FilterPanel>

          <View style={{ alignItems: "flex-end" }}>
            <TouchableOpacity style={s.moreBtn} onPress={() => setMoreOpen((o) => !o)}>
              <Text style={s.moreText}>{moreOpen ? "Ocultar filtros" : "Más filtros"}</Text>
              <Text style={[s.moreChevron, moreOpen && { transform: [{ rotate: "180deg" }] }]}>⌄</Text>
            </TouchableOpacity>
          </View>

          {moreOpen && (
            <View style={s.moreWrap}>
              <View style={[s.moreGrid, small && { flexDirection: "column" }]}>
                <MorePanel title="PESO EN QUILATES">
                  <RangeInputs label="Quilates" unit="ct" min={filters.caratMin} max={filters.caratMax} onMin={(v) => set({ caratMin: v })} onMax={(v) => set({ caratMax: v })} />
                </MorePanel>
                <MorePanel title="RANGO DE PRECIO">
                  <RangeInputs label="USD" unit="$" min={filters.priceMin} max={filters.priceMax} onMin={(v) => set({ priceMin: v })} onMax={(v) => set({ priceMax: v })} />
                </MorePanel>
              </View>
              <View style={[s.moreGrid, small && { flexDirection: "column" }]}>
                <MorePanel title="TRATAMIENTO">
                  <CheckList options={GEM_TREATMENT_FILTER_OPTIONS} selected={filters.treatments} onToggle={(k) => set({ treatments: toggle(filters.treatments, k) })} />
                </MorePanel>
                <MorePanel title="GEMA CERTIFICADA">
                  <View style={s.checkWrap}>
                    {[{ v: false, l: "No" }, { v: true, l: "Sí" }, { v: null, l: "Ambas" }].map((o) => (
                      <TouchableOpacity key={String(o.v)} style={s.checkItem} onPress={() => set({ certified: o.v })}>
                        <View style={[s.radio, filters.certified === o.v && s.radioOn]} />
                        <Text style={s.checkLabel}>{o.l}</Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                </MorePanel>
              </View>
              <MorePanel title="MEDIDAS">
                <View style={[s.moreGrid, small && { flexDirection: "column" }]}>
                  <RangeInputs label="Largo" unit="mm" min={filters.lengthMin} max={filters.lengthMax} onMin={(v) => set({ lengthMin: v })} onMax={(v) => set({ lengthMax: v })} />
                  <RangeInputs label="Ancho" unit="mm" min={filters.widthMin} max={filters.widthMax} onMin={(v) => set({ widthMin: v })} onMax={(v) => set({ widthMax: v })} />
                  <RangeInputs label="Profundidad" unit="mm" min={filters.depthMin} max={filters.depthMax} onMin={(v) => set({ depthMin: v })} onMax={(v) => set({ depthMax: v })} />
                </View>
              </MorePanel>
              <MorePanel title="ORIGEN">
                <CheckList options={GEM_ORIGINS.map((o) => ({ key: o, label: o }))} selected={filters.origins} onToggle={(k) => set({ origins: toggle(filters.origins, k) })} />
              </MorePanel>
            </View>
          )}
        </View>

        {/* Results */}
        <View style={[s.results, { paddingHorizontal: hPad }]}>
          <View style={[s.toolbar, small && { flexDirection: "column", alignItems: "stretch" }]}>
            <Text style={s.count}>
              {results.length} <Text style={s.countUnit}>{results.length === 1 ? "gema" : "gemas"}</Text>
            </Text>
            <View style={[s.toolRight, small && { justifyContent: "space-between", columnGap: 12, rowGap: 14 }]}>
              <TouchableOpacity style={s.soldToggle} onPress={() => { setShowSold((v) => !v); setVisible(PAGE_SIZE); }}>
                <View style={[s.checkBox, showSold && s.checkBoxOn]}>{showSold && <Text style={s.checkTick}>✓</Text>}</View>
                <Text style={s.checkLabel}>Mostrar vendidas recientemente</Text>
              </TouchableOpacity>
              <TouchableOpacity onPress={reset} disabled={!dirty}>
                <Text style={[s.reset, !dirty && { opacity: 0.4 }]}>↺  Restablecer filtros</Text>
              </TouchableOpacity>
              <View>
                <TouchableOpacity style={s.sortBtn} onPress={() => setSortOpen((o) => !o)}>
                  <Text style={s.sortIcon}>≡</Text>
                  <Text style={s.sortText}>Ordenar</Text>
                </TouchableOpacity>
                {sortOpen && (
                  <View style={s.sortMenu}>
                    {SORTS.map((o) => (
                      <TouchableOpacity key={o.key} style={s.sortItem} onPress={() => { setSort(o.key); setSortOpen(false); }}>
                        <Text style={[s.sortItemText, sort === o.key && { fontWeight: "800" }]}>{o.label}</Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                )}
              </View>
            </View>
          </View>

          {loading ? (
            <View style={s.center}><ActivityIndicator size="large" color={C.gold} /><Text style={s.muted}>Cargando gemas…</Text></View>
          ) : error ? (
            <View style={s.center}><Text style={s.emptyTitle}>No se pudieron cargar las gemas.</Text><Text style={s.muted}>Inténtalo de nuevo en unos minutos.</Text></View>
          ) : results.length === 0 ? (
            <View style={s.center}>
              <Text style={s.emptyTitle}>{gems.length === 0 ? "Pronto encontrarás gemas aquí" : "Ninguna gema coincide con tus filtros"}</Text>
              {dirty && <TouchableOpacity onPress={reset}><Text style={s.reset}>Restablecer filtros</Text></TouchableOpacity>}
            </View>
          ) : (
            <>
              <View style={[s.grid, { columnGap: gap, width: gridW }]}>
                {results.slice(0, visible).map((g) => (
                  <GemCard key={g.id} gem={g} width={cardW} onPress={onGemPress} />
                ))}
              </View>
              {visible < results.length && (
                <TouchableOpacity style={s.loadMore} onPress={() => setVisible((v) => v + PAGE_SIZE)}>
                  <Text style={s.loadMoreText}>VER MÁS</Text>
                </TouchableOpacity>
              )}
            </>
          )}
        </View>
      </View>

      {/* Guide */}
      <View style={[s.guide, { paddingHorizontal: hPad }]}>
        <Text style={s.guideTitle}>Comprar una gema suelta</Text>
        <Text style={s.guideLede}>Respuestas breves a lo que la gente pregunta antes de comprar una piedra en línea.</Text>
        <View style={[s.guideCols, small && { flexDirection: "column" }]}>
          <View style={s.guideCol}>
            <Text style={s.guideH}>¿Cómo se clasifica?</Text>
            <Text style={s.guideP}>Cada piedra es examinada por un gemólogo y, cuando se indica, respaldada por un informe de laboratorio independiente. La ficha muestra peso, medidas, origen y tratamiento.</Text>
          </View>
          <View style={s.guideCol}>
            <Text style={s.guideH}>¿Puedo montarla?</Text>
            <Text style={s.guideP}>Sí. Elige cualquier gema suelta y crea un anillo, dije o aretes a su alrededor. Apruebas el diseño antes de que se fabrique nada.</Text>
            <Text style={s.guideLink} onPress={() => onNavigate && onNavigate("made-for-you")}>Crear una pieza a medida</Text>
          </View>
          <View style={s.guideCol}>
            <Text style={s.guideH}>¿Puedo verla antes?</Text>
            <Text style={s.guideP}>Escríbenos por WhatsApp para coordinar una videollamada y ver la piedra en vivo antes de decidir.</Text>
          </View>
        </View>
      </View>

      <Footer onNavigate={onNavigate} />
    </ScrollView>
  );
}

const s = StyleSheet.create({
  page: { flex: 1, backgroundColor: C.page, width: "100%" },

  /* hero */
  hero: { width: "100%", backgroundColor: "#2a221b", justifyContent: "center", paddingTop: 70, overflow: "hidden" },
  heroInner: { alignItems: "center" },
  crumbs: { color: "rgba(255,255,255,0.85)", fontSize: 13, letterSpacing: 0.5, marginBottom: 18 },
  crumbLink: { textDecorationLine: "underline" },
  heroTitle: { color: "#fff", fontWeight: "500", letterSpacing: 0.5, textAlign: "center", fontFamily: "'Playfair Display', Georgia, serif" },
  heroText: { color: "rgba(255,255,255,0.92)", textAlign: "center", maxWidth: 640, marginTop: 18, letterSpacing: 0.2 },

  body: { backgroundColor: C.page, paddingTop: 56 },

  /* filter panels */
  filters: { width: "100%", maxWidth: 1180, alignSelf: "center", gap: 16 },
  panel: { backgroundColor: C.panel, borderWidth: 1, borderColor: C.border, paddingHorizontal: 22, paddingTop: 20, paddingBottom: 14 },
  panelHead: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 14 },
  panelTitle: { fontSize: 12, fontWeight: "700", color: C.text, letterSpacing: 2.2 },
  countBadge: { backgroundColor: C.badge, paddingHorizontal: 10, paddingVertical: 5 },
  countBadgeText: { fontSize: 12, color: C.text },
  carouselRow: { flexDirection: "row", alignItems: "center", gap: 10 },
  arrowBtn: { width: 34, height: 34, borderRadius: 17, backgroundColor: "#fff", borderWidth: 1, borderColor: C.border, alignItems: "center", justifyContent: "center" },
  arrowText: { fontSize: 20, color: C.ink, lineHeight: 22, marginTop: -2 },

  fCard: { width: 100, alignItems: "center", paddingVertical: 8, paddingHorizontal: 4, borderWidth: 1, borderColor: "transparent" },
  fCardOn: { borderColor: C.border, backgroundColor: "#fff" },
  fVisual: { width: 56, height: 56, alignItems: "center", justifyContent: "center" },
  fRing: { borderRadius: 28, backgroundColor: C.badge },
  fRingOn: { borderWidth: 2, borderColor: C.ink },
  fLabel: { marginTop: 8, fontSize: 13, color: C.text, textAlign: "center", minHeight: 36, lineHeight: 17 },
  fSub: { marginTop: 2, fontSize: 11, color: C.muted, textAlign: "center", minHeight: 28, lineHeight: 14 },
  fLabelOn: { color: C.ink, fontWeight: "700" },

  moreBtn: { flexDirection: "row", alignItems: "center", gap: 10, paddingVertical: 12, paddingHorizontal: 20, backgroundColor: "#fff", borderWidth: 1, borderColor: C.border },
  moreText: { fontSize: 14, fontWeight: "600", color: C.ink },
  moreChevron: { fontSize: 16, color: C.ink, marginTop: -4 },
  moreWrap: { gap: 16 },
  moreGrid: { flexDirection: "row", gap: 16 },
  morePanel: { flex: 1, backgroundColor: C.panel, borderWidth: 1, borderColor: C.border, padding: 22 },
  fieldLabel: { fontSize: 13, fontWeight: "600", color: C.text, marginBottom: 8 },
  rangeRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  rangeBox: { flex: 1, flexDirection: "row", alignItems: "center", borderWidth: 1, borderColor: C.border, backgroundColor: "#fff", paddingHorizontal: 10 },
  rangeInput: { flex: 1, paddingVertical: 10, fontSize: 14, minWidth: 40, color: C.ink },
  rangeUnit: { fontSize: 12, color: C.muted, marginLeft: 4 },
  rangeTo: { color: C.muted, fontSize: 12 },
  checkWrap: { flexDirection: "row", flexWrap: "wrap", columnGap: 20, rowGap: 12 },
  checkItem: { flexDirection: "row", alignItems: "center", gap: 9 },
  checkBox: { width: 18, height: 18, borderWidth: 1.5, borderColor: "#8a8577", alignItems: "center", justifyContent: "center", backgroundColor: "#fff" },
  checkBoxOn: { backgroundColor: C.ink, borderColor: C.ink },
  checkTick: { color: "#fff", fontSize: 11, fontWeight: "900", lineHeight: 13 },
  checkLabel: { fontSize: 13, color: C.text },
  radio: { width: 18, height: 18, borderRadius: 9, borderWidth: 1.5, borderColor: "#8a8577", backgroundColor: "#fff" },
  radioOn: { borderColor: C.ink, borderWidth: 5 },

  /* results */
  results: { width: "100%", maxWidth: 1440, alignSelf: "center", marginTop: 34 },
  toolbar: { flexDirection: "row", flexWrap: "wrap", justifyContent: "space-between", alignItems: "center", gap: 16, paddingTop: 26, paddingBottom: 24, borderTopWidth: 1, borderTopColor: C.border, zIndex: 5 },
  count: { fontSize: 38, color: C.ink, fontFamily: "'Playfair Display', Georgia, serif" },
  countUnit: { fontSize: 15, color: C.muted },
  toolRight: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: 22 },
  soldToggle: { flexDirection: "row", alignItems: "center", gap: 9 },
  reset: { fontSize: 13, color: C.muted, letterSpacing: 0.2 },
  sortBtn: { flexDirection: "row", alignItems: "center", gap: 10, paddingVertical: 12, paddingHorizontal: 20, backgroundColor: "#fff", borderWidth: 1, borderColor: C.border },
  sortIcon: { fontSize: 18, color: C.ink, marginTop: -2 },
  sortText: { fontSize: 14, fontWeight: "600", color: C.ink },
  sortMenu: { position: "absolute", top: 52, right: 0, minWidth: 230, backgroundColor: "#fff", borderWidth: 1, borderColor: C.border, paddingVertical: 6, zIndex: 20, shadowColor: "#000", shadowOpacity: 0.1, shadowRadius: 12, shadowOffset: { width: 0, height: 4 } },
  sortItem: { paddingVertical: 11, paddingHorizontal: 16 },
  sortItemText: { fontSize: 13, color: C.text },

  grid: { flexDirection: "row", flexWrap: "wrap", alignSelf: "center" },
  cardTile: { width: "100%", aspectRatio: 1, backgroundColor: "#fff", position: "relative", padding: 14 },
  cardImg: { width: "100%", height: "100%" },
  cardNoImg: { alignItems: "center", justifyContent: "center" },
  tagRow: { position: "absolute", top: 10, left: 10, flexDirection: "row", gap: 6 },
  tag: { backgroundColor: C.badge, paddingHorizontal: 8, paddingVertical: 3 },
  tagText: { fontSize: 10, fontWeight: "700", color: C.ink, textTransform: "uppercase", letterSpacing: 0.5 },
  statusTag: { position: "absolute", bottom: 10, left: 10, paddingHorizontal: 10, paddingVertical: 4 },
  statusSold: { backgroundColor: "#a93226" },
  statusReserved: { backgroundColor: "#b8620a" },
  statusText: { color: "#fff", fontSize: 10, fontWeight: "800", textTransform: "uppercase", letterSpacing: 0.6 },
  cardTitle: { marginTop: 14, fontSize: 15, color: C.ink },
  cardSpec: { marginTop: 4, fontSize: 13, color: C.muted },
  cardPrice: { marginTop: 8, fontSize: 15, color: C.ink },
  loadMore: { alignSelf: "center", marginVertical: 24, paddingVertical: 15, paddingHorizontal: 48, backgroundColor: C.ink },
  loadMoreText: { color: "#fff", fontWeight: "700", letterSpacing: 2, fontSize: 13 },
  center: { alignItems: "center", paddingVertical: 90, gap: 12 },
  muted: { color: C.muted, fontSize: 14 },
  emptyTitle: { fontSize: 20, color: C.text, textAlign: "center", fontFamily: "'Playfair Display', Georgia, serif" },

  /* guide */
  guide: { paddingVertical: 72, marginTop: 56, backgroundColor: C.panel, borderTopWidth: 1, borderTopColor: C.border },
  guideTitle: { fontSize: 32, fontWeight: "500", color: C.ink, textAlign: "center", fontFamily: "'Playfair Display', Georgia, serif" },
  guideLede: { fontSize: 15, color: C.muted, textAlign: "center", marginTop: 10, marginBottom: 40 },
  guideCols: { flexDirection: "row", gap: 40, maxWidth: 1100, alignSelf: "center", width: "100%" },
  guideCol: { flex: 1 },
  guideH: { fontSize: 17, fontWeight: "700", color: C.ink, marginBottom: 10 },
  guideP: { fontSize: 14, lineHeight: 23, color: C.text },
  guideLink: { marginTop: 12, fontSize: 14, fontWeight: "700", color: C.ink, textDecorationLine: "underline" },
});
