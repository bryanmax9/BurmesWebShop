import React, { useEffect, useMemo, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Image,
  Linking,
  Platform,
  useWindowDimensions,
} from "react-native";
import { useAuth } from "../../contexts/AuthContext";
import Footer from "../../Shared/Footer";
import SpinViewer from "./SpinViewer";
import VideoThumb from "./VideoThumb";
import {
  GEM_TYPE_BY_KEY,
  GEM_COLOR_BY_KEY,
  GEM_SHAPE_BY_KEY,
  GEM_TREATMENT_BY_KEY,
  formatCarat,
} from "../../assets/data/gemstoneOptions";
import { isSold, formatPrice, certInfo, treatmentInfo } from "./gemUtils";
import CertBadge from "./CertBadge";

const WHATSAPP_NUMBER = "51969762316";
const GEMSTONES_COLLECTION = "gemstones";

export default function GemstoneDetail({ gem, onBack, navigate, onNavigate }) {
  const { user, isAdmin, getCart, setCart } = useAuth();
  const { width } = useWindowDimensions();
  const isSmall = width < 768;
  const hPad = width < 600 ? 20 : isSmall ? 40 : 72;
  const [stageW, setStageW] = useState(0);
  const [ratio, setRatio] = useState(1); // width / height of the cover photo
  // The stage takes the cover photo's proportions, so the photo fills it (no coloured frame around it).
  const maxH = isSmall ? 560 : 720;
  const mediaH = stageW > 0 ? Math.round(Math.max(320, Math.min(maxH, stageW / ratio))) : isSmall ? Math.min(width - hPad * 2, 480) : 560;

  const cart = user ? getCart() || [] : [];
  const sold = isSold(gem);
  const reserved = !sold && gem.inventoryStatus === "reserved";

  // Order: photos, 360°, then videos.
  const media = useMemo(() => {
    const items = (gem.images || []).map((url) => ({ type: "image", url }));
    if (gem.spinFrames?.length > 1) items.push({ type: "spin", frames: gem.spinFrames, url: gem.spinFrames[0] });
    (gem.videos || []).filter(Boolean).forEach((url) => items.push({ type: "video", url }));
    return items;
  }, [gem]);

  const coverUrl = gem.images && gem.images[0];
  useEffect(() => {
    if (!coverUrl || typeof Image.getSize !== "function") return;
    Image.getSize(coverUrl, (w, h) => { if (w > 0 && h > 0) setRatio(w / h); }, () => {});
  }, [coverUrl]);

  const [mediaIndex, setMediaIndex] = useState(0);
  useEffect(() => setMediaIndex(0), [gem.id]);
  const current = media[Math.min(mediaIndex, media.length - 1)];

  const inCart = cart.some((i) => (i.productId || i.id) === gem.id);

  const addToRequest = () => {
    if (!user || !setCart || sold || inCart) return;
    setCart([
      ...cart,
      {
        productId: gem.id,
        collection: GEMSTONES_COLLECTION,
        productName: gem.name,
        image: gem.image || null,
        description: gem.description || null,
        price: gem.price != null ? Number(gem.price) : null,
        quantity: 1,
        countInStock: typeof gem.countInStock === "number" ? gem.countInStock : null,
      },
    ]);
  };

  const whatsapp = () => {
    const text = `Hola! Me interesa esta gema suelta que vi en su página: *${gem.name}* (SKU ${gem.sku || "—"}). ¿Podrían indicarme disponibilidad y opciones de montura? Gracias.`;
    Linking.openURL(`https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(text)}`).catch(() => {});
  };

  const colors = (gem.colors || []).map((k) => GEM_COLOR_BY_KEY[k]?.label).filter(Boolean).join(", ");
  const dims = [gem.length, gem.width, gem.depth].some((v) => v != null)
    ? [gem.length, gem.width, gem.depth].map((v) => (v != null ? Number(v).toFixed(2) : "—")).join(" × ") + " mm"
    : null;

  const cert = certInfo(gem);
  const treat = treatmentInfo(gem);

  const specs = [
    ["Tipo de gema", GEM_TYPE_BY_KEY[gem.gemType]?.label],
    ["Variedad", gem.gemType === "sapphire" ? gem.variety : null],
    ["Color", colors],
    ["Forma", GEM_SHAPE_BY_KEY[gem.shape]?.label],
    ["Peso", gem.caratWeight != null ? `${formatCarat(gem.caratWeight)} ct` : null],
    ["Medidas (L × A × P)", dims],
    [
      "Tratamiento",
      treat && treat.summary,
      treat && (
        <View style={{ flex: 1, alignItems: "flex-end" }}>
          <Text style={s.specV}>{treat.summary}</Text>
          {treat.notes.map((n) => (
            <Text key={n} style={s.specNote}>{n}</Text>
          ))}
        </View>
      ),
    ],
    ["Certificación", cert ? "Sí" : "No", cert ? <CertBadge cert={cert} height={22} showNumber align="flex-end" /> : null],
    ["Origen", gem.origin],
    ["SKU", gem.sku],
  ].filter(([, v]) => v);

  // The facts buyers look for first, shown right under the price.
  const highlights = [
    ["Origen", gem.origin && gem.origin !== "No determinado" ? gem.origin : null],
    ["Tratamiento", treat && treat.summary],
    ["Peso", gem.caratWeight != null ? `${formatCarat(gem.caratWeight)} ct` : null],
  ].filter(([, v]) => v);

  const thumb = (m) => (m.type === "video" ? null : m.url);

  return (
    <ScrollView style={s.page} contentContainerStyle={{ paddingTop: 96 }}>
      <TouchableOpacity style={[s.back, { marginHorizontal: hPad }]} onPress={onBack}>
        <Text style={s.backText}>‹  Volver a gemas sueltas</Text>
      </TouchableOpacity>

      <View style={[s.row, { paddingHorizontal: hPad, paddingTop: 12, paddingBottom: isSmall ? 72 : 110, flexDirection: isSmall ? "column" : "row", gap: isSmall ? 28 : 56 }]}>
        {/* Gallery */}
        <View style={{ flex: isSmall ? undefined : 1, width: isSmall ? "100%" : undefined }}>
          <View style={[s.stage, { height: mediaH }]} onLayout={(e) => setStageW(e.nativeEvent.layout.width)}>
            {current?.type === "spin" ? (
              <SpinViewer frames={current.frames} height={mediaH} />
            ) : current?.type === "video" ? (
              Platform.OS === "web" ? (
                <iframe
                  src={current.url}
                  style={{ width: "100%", height: mediaH, border: "none", display: "block" }}
                  allow="autoplay; fullscreen"
                  allowFullScreen
                  title="Video de la gema"
                />
              ) : null
            ) : current?.url ? (
              <Image source={{ uri: current.url }} style={{ width: "100%", height: "100%" }} resizeMode="contain" />
            ) : (
              <View style={s.noImg}><Text style={{ fontSize: 48 }}>💎</Text></View>
            )}
            {(sold || reserved) && (
              <View style={[s.badge, sold ? s.badgeSold : s.badgeReserved]}>
                <Text style={s.badgeText}>{sold ? "Vendida" : "Reservada"}</Text>
              </View>
            )}
          </View>

          {media.length > 1 && (
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 10, paddingTop: 16, paddingBottom: 4 }}>
              {media.map((m, i) => (
                <TouchableOpacity key={`${m.type}-${i}`} onPress={() => setMediaIndex(i)} style={[s.thumb, i === mediaIndex && s.thumbOn]}>
                  {thumb(m) ? (
                    <Image source={{ uri: thumb(m) }} style={{ width: "100%", height: "100%" }} resizeMode="cover" />
                  ) : (
                    <VideoThumb url={m.url} badge={28} />
                  )}
                  {m.type === "spin" && <View style={s.thumbTag}><Text style={s.thumbTagText}>360°</Text></View>}
                </TouchableOpacity>
              ))}
            </ScrollView>
          )}
        </View>

        {/* Info */}
        <View style={{ flex: isSmall ? undefined : 1, width: isSmall ? "100%" : undefined }}>
          <Text style={s.title}>{gem.name}</Text>
          <Text style={s.price}>{formatPrice(gem.price)}</Text>

          {(highlights.length > 0 || cert) && (
            <View style={s.hlRow}>
              {highlights.map(([k, v]) => (
                <View key={k} style={s.hl}>
                  <Text style={s.hlK}>{k}</Text>
                  <Text style={s.hlV}>{v}</Text>
                </View>
              ))}
              {cert && (
                <View style={[s.hl, { justifyContent: "center" }]}>
                  <Text style={s.hlK}>Certificado</Text>
                  <View style={{ marginTop: 6 }}><CertBadge cert={cert} height={26} showNumber /></View>
                </View>
              )}
            </View>
          )}

          {!!gem.description && <Text style={s.desc}>{gem.description}</Text>}

          <View style={s.specs}>
            {specs.map(([k, v, node], i) => (
              <View key={k} style={[s.specRow, i % 2 === 0 && s.specZebra, node && { alignItems: "center" }]}>
                <Text style={s.specK}>{k}</Text>
                {node || <Text style={s.specV}>{v}</Text>}
              </View>
            ))}
          </View>

          <View style={{ marginTop: 26, gap: 10 }}>
            {!isAdmin && !sold && (
              user ? (
                <TouchableOpacity style={[s.cta, inCart && s.ctaDone]} onPress={inCart ? () => navigate && navigate("/cart") : addToRequest}>
                  <Text style={s.ctaText}>{inCart ? "En tu solicitud · Ver carrito" : "Agregar a mi solicitud"}</Text>
                </TouchableOpacity>
              ) : (
                <TouchableOpacity style={s.cta} onPress={() => navigate && navigate("/sign-in")}>
                  <Text style={s.ctaText}>Inicia sesión para solicitar esta gema</Text>
                </TouchableOpacity>
              )
            )}
            <TouchableOpacity style={s.ctaAlt} onPress={whatsapp}>
              <Text style={s.ctaAltText}>Consultar por WhatsApp</Text>
            </TouchableOpacity>
            <TouchableOpacity style={s.ctaAlt} onPress={() => onNavigate && onNavigate("made-for-you")}>
              <Text style={s.ctaAltText}>Montar en una joya a medida</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>

      <View style={{ height: 70 }} />
      <Footer onNavigate={onNavigate} />
    </ScrollView>
  );
}

const s = StyleSheet.create({
  page: { flex: 1, backgroundColor: "#fff", width: "100%" },
  back: { marginTop: 24, marginBottom: 28 },
  backText: { fontSize: 14, color: "#777" },
  row: { alignItems: "flex-start" },
  stage: { width: "100%", backgroundColor: "#ffffff", overflow: "hidden", position: "relative" },
  noImg: { flex: 1, alignItems: "center", justifyContent: "center" },
  badge: { position: "absolute", top: 14, left: 14, paddingHorizontal: 12, paddingVertical: 5, borderRadius: 4 },
  badgeSold: { backgroundColor: "#c0392b" },
  badgeReserved: { backgroundColor: "#b8620a" },
  badgeText: { color: "#fff", fontSize: 11, fontWeight: "800", textTransform: "uppercase", letterSpacing: 0.6 },
  thumb: { width: 72, height: 72, borderWidth: 2, borderColor: "transparent", backgroundColor: "#f4f2ee", overflow: "hidden" },
  thumbOn: { borderColor: "#1a1a1a" },
  thumbVideo: { flex: 1, alignItems: "center", justifyContent: "center", backgroundColor: "#eceaf5" },
  thumbTag: { position: "absolute", bottom: 4, left: 4, backgroundColor: "rgba(28,28,28,0.85)", paddingHorizontal: 5, paddingVertical: 2, borderRadius: 3 },
  thumbTagText: { color: "#fff", fontSize: 9, fontWeight: "800" },
  title: { fontSize: 30, fontWeight: "600", color: "#1a1a1a", lineHeight: 38 },
  price: { fontSize: 24, fontWeight: "700", color: "#1a1a1a", marginTop: 10 },
  hlRow: { flexDirection: "row", flexWrap: "wrap", gap: 10, marginTop: 18 },
  hl: { borderWidth: 1, borderColor: "#d9d2c2", backgroundColor: "#fbf9f4", paddingVertical: 8, paddingHorizontal: 14, borderRadius: 4, minWidth: 110 },
  hlK: { fontSize: 10, fontWeight: "700", letterSpacing: 1.6, color: "#9b8c6e", textTransform: "uppercase" },
  hlV: { fontSize: 15, fontWeight: "600", color: "#1a1a1a", marginTop: 3 },
  desc: { fontSize: 15, lineHeight: 24, color: "#555", marginTop: 18 },
  specs: { marginTop: 24, borderWidth: 1, borderColor: "#eee" },
  specRow: { flexDirection: "row", justifyContent: "space-between", paddingVertical: 11, paddingHorizontal: 14, gap: 16 },
  specZebra: { backgroundColor: "#faf9f6" },
  specNote: { fontSize: 12, color: "#777", textAlign: "right", marginTop: 3, lineHeight: 17 },
  specK: { fontSize: 13, color: "#777", flexShrink: 0 },
  specV: { fontSize: 14, color: "#1a1a1a", fontWeight: "600", textAlign: "right", flexShrink: 1 },
  cta: { backgroundColor: "#1a1a1a", paddingVertical: 15, alignItems: "center", borderRadius: 4 },
  ctaDone: { backgroundColor: "#2d7a4a" },
  ctaText: { color: "#fff", fontWeight: "700", letterSpacing: 0.8, fontSize: 13, textTransform: "uppercase" },
  ctaAlt: { borderWidth: 1, borderColor: "#1a1a1a", paddingVertical: 14, alignItems: "center", borderRadius: 4 },
  ctaAltText: { color: "#1a1a1a", fontWeight: "700", letterSpacing: 0.8, fontSize: 13, textTransform: "uppercase" },
});
