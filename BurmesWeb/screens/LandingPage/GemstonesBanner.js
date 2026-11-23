import React, { useState } from "react";
import {
  View,
  Text,
  Image,
  StyleSheet,
  TouchableOpacity,
  Platform,
  useWindowDimensions,
} from "react-native";
import { useNavigate } from "react-router-dom";

/**
 * "Gemas sueltas" band for the home page. One category, one band:
 * a large natural photo on one side, an editorial text panel on the other
 * (heading, intro, numbered steps, key points, two buttons).
 */

const web = Platform.OS === "web";

// Natural photo, no tinting. `focus` = where the stones sit vertically (%), `zoom` trims the dark lens ring.
const PHOTO = { image: require("../../assets/gems/gems1.jpg"), w: 1170, h: 1280, focus: 66, zoom: 1.22 };

const STEPS = [
  ["1", "Elige tu gema", "Explora las gemas sueltas y filtra por tipo, color, forma y origen."],
  ["2", "Elige la montura", "Parte de uno de nuestros diseños o trae tu propia idea, en oro 14k o 18k."],
  ["3", "La hacemos", "Apruebas el diseño antes de que se fabrique nada."],
];

const POINTS = [
  "Cada gema clasificada y fotografiada individualmente",
  "Vista 360° de cada piedra, con fotos y video",
  "Tratamiento y certificación indicados en cada ficha",
];

const cropFor = (p, width, height) => {
  const scale = Math.max(width / p.w, height / p.h) * p.zoom;
  const w = p.w * scale;
  const h = p.h * scale;
  const top = Math.min(0, Math.max(height - h, height / 2 - (p.focus / 100) * h));
  return { w, h, left: (width - w) / 2, top };
};

const GemstonesBanner = () => {
  const navigate = useNavigate();
  const { width } = useWindowDimensions();
  const [box, setBox] = useState({ w: 0, h: 0 });
  const [btnHover, setBtnHover] = useState(null);

  const small = width < 900;
  const padX = width < 600 ? 24 : width < 1024 ? 48 : 88;
  const crop = box.w > 0 && box.h > 0 ? cropFor(PHOTO, box.w, box.h) : null;

  const go = (path) => {
    navigate(path);
    if (web && typeof window !== "undefined") window.scrollTo({ top: 0, behavior: "smooth" });
  };

  return (
    <View style={[s.band, { flexDirection: small ? "column" : "row" }]}>
      {/* Photo */}
      <View
        style={[s.media, small ? { height: 380 } : { flex: 1, minHeight: 700 }]}
        onLayout={(e) => setBox({ w: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height })}
      >
        {crop && (
          <Image
            source={PHOTO.image}
            resizeMode="stretch"
            accessibilityLabel="Zafiros, alejandritas y otras gemas sueltas sobre una superficie blanca"
            style={{ position: "absolute", width: crop.w, height: crop.h, left: crop.left, top: crop.top }}
          />
        )}
      </View>

      {/* Text */}
      <View style={[s.text, small ? { paddingHorizontal: padX, paddingVertical: 56 } : { flex: 1, paddingHorizontal: padX, paddingVertical: 72 }]}>
        <View style={{ maxWidth: 600 }}>
          <Text style={s.eyebrow}>Gemas sueltas</Text>
          <Text style={[s.title, { fontSize: small ? 34 : 48, lineHeight: small ? 42 : 58 }]} accessibilityRole="header" aria-level={2}>
            Elige la piedra primero.
          </Text>
          <Text style={[s.lede, { fontSize: small ? 15 : 17, lineHeight: small ? 25 : 28 }]}>
            La mayoría de las joyerías te venden un anillo con la piedra ya puesta. Aquí eliges primero
            la gema, ya sea zafiro, rubí, esmeralda, diamante o alejandrita, y creamos la joya a su alrededor.
          </Text>

          <View style={s.steps}>
            {STEPS.map(([n, title, desc]) => (
              <View key={n} style={s.step}>
                <Text style={s.stepNum}>{n}</Text>
                <View style={{ flex: 1 }}>
                  <Text style={s.stepTitle}>{title}</Text>
                  <Text style={s.stepDesc}>{desc}</Text>
                </View>
              </View>
            ))}
          </View>

          <View style={s.points}>
            {POINTS.map((p) => (
              <View key={p} style={s.point}>
                <Text style={s.dash}>—</Text>
                <Text style={s.pointText}>{p}</Text>
              </View>
            ))}
          </View>

          <View style={s.buttons}>
            <TouchableOpacity
              style={[s.btn, s.btnDark, btnHover === "a" && s.btnDarkHover]}
              onPress={() => go("/gemas")}
              onMouseEnter={() => setBtnHover("a")}
              onMouseLeave={() => setBtnHover(null)}
              activeOpacity={0.9}
            >
              <Text style={s.btnDarkText}>Ver gemas sueltas</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[s.btn, s.btnLine, btnHover === "b" && s.btnLineHover]}
              onPress={() => go("/made-for-you")}
              onMouseEnter={() => setBtnHover("b")}
              onMouseLeave={() => setBtnHover(null)}
              activeOpacity={0.9}
            >
              <Text style={[s.btnLineText, btnHover === "b" && { color: "#fff" }]}>Hablemos de una pieza a medida</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </View>
  );
};

const s = StyleSheet.create({
  band: { width: "100%", backgroundColor: "#f6f3ec" },
  media: { overflow: "hidden", backgroundColor: "#e9e6e0", position: "relative" },
  text: { justifyContent: "center", backgroundColor: "#f6f3ec" },

  eyebrow: { fontSize: 11, fontWeight: "600", color: "#9b8c6e", letterSpacing: 3, textTransform: "uppercase", marginBottom: 16 },
  title: { fontWeight: "600", color: "#1a1a1a", letterSpacing: 0.3, fontFamily: "'Playfair Display', Georgia, serif" },
  lede: { color: "#555", marginTop: 20, letterSpacing: 0.2 },

  steps: { marginTop: 34, borderTopWidth: 1, borderTopColor: "#ddd7c9" },
  step: { flexDirection: "row", paddingVertical: 20, borderBottomWidth: 1, borderBottomColor: "#ddd7c9" },
  stepNum: { width: 58, fontSize: 22, color: "#9b8c6e", fontFamily: "'Playfair Display', Georgia, serif" },
  stepTitle: { fontSize: 16, fontWeight: "600", color: "#1a1a1a", marginBottom: 6, letterSpacing: 0.2 },
  stepDesc: { fontSize: 14, lineHeight: 22, color: "#666", letterSpacing: 0.15 },

  points: { marginTop: 26, gap: 12 },
  point: { flexDirection: "row", alignItems: "flex-start" },
  dash: { width: 26, color: "#9b8c6e", fontSize: 14 },
  pointText: { flex: 1, fontSize: 14, lineHeight: 21, color: "#555", letterSpacing: 0.15 },

  buttons: { flexDirection: "row", flexWrap: "wrap", gap: 12, marginTop: 34 },
  btn: { paddingVertical: 16, paddingHorizontal: 28, borderWidth: 1, ...(web ? { transition: "background-color 0.2s ease, color 0.2s ease" } : {}) },
  btnDark: { backgroundColor: "#1a1a1a", borderColor: "#1a1a1a" },
  btnDarkHover: { backgroundColor: "#9b8c6e", borderColor: "#9b8c6e" },
  btnDarkText: { color: "#fff", fontSize: 13, fontWeight: "700", letterSpacing: 1.6, textTransform: "uppercase" },
  btnLine: { backgroundColor: "transparent", borderColor: "#1a1a1a" },
  btnLineHover: { backgroundColor: "#1a1a1a" },
  btnLineText: { color: "#1a1a1a", fontSize: 13, fontWeight: "700", letterSpacing: 1.6, textTransform: "uppercase" },
});

export default GemstonesBanner;
