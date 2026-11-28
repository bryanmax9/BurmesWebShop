import React from "react";
import { View, Text, StyleSheet, Platform } from "react-native";
import { shade } from "./FacetedGem";

/**
 * Calendar-style tile for the birthstone filter: a header band in the month's stone color with the
 * month abbreviation, and the month number below. Reads as "which month" first, stone second.
 */

const web = Platform.OS === "web";

const luminance = (hex) => {
  const h = hex.replace("#", "");
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};

export default function MonthTile({ abbr, number, hex, selected }) {
  const light = luminance(hex) > 0.62; // pearl / diamond: dark text on a pale band
  const band = web
    ? { backgroundImage: `linear-gradient(135deg, ${shade(hex, 1.18)} 0%, ${shade(hex, 0.78)} 100%)` }
    : { backgroundColor: hex };
  return (
    <View style={[s.tile, selected && s.tileOn]}>
      <View style={[s.band, band, light && s.bandLight]}>
        <Text style={[s.abbr, light && { color: "#3a372f" }]}>{abbr}</Text>
      </View>
      <View style={s.body}>
        <Text style={[s.num, selected && { color: "#1a1a1a" }]}>{String(number).padStart(2, "0")}</Text>
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  tile: { width: 56, height: 58, backgroundColor: "#fff", borderWidth: 1, borderColor: "#d9d2c2", borderRadius: 6, overflow: "hidden" },
  tileOn: { borderColor: "#1a1a1a", borderWidth: 2 },
  band: { height: 19, alignItems: "center", justifyContent: "center" },
  bandLight: { borderBottomWidth: 1, borderBottomColor: "#d9d2c2" },
  abbr: { fontSize: 10, fontWeight: "800", color: "#fff", letterSpacing: 1.4 },
  body: { flex: 1, alignItems: "center", justifyContent: "center" },
  num: { fontSize: 22, color: "#4a463d", fontFamily: "'Playfair Display', Georgia, serif" },
});
