import React, { useState } from "react";
import { View, Text, Image, StyleSheet } from "react-native";

/** Google Drive makes a still image for every video; this builds its URL from a Drive video link. */
export const videoThumbUrl = (url, width = 400) => {
  const str = String(url || "");
  const m = str.match(/\/d\/([^/?#]+)/) || str.match(/[?&]id=([^&]+)/);
  return m ? `https://drive.google.com/thumbnail?id=${m[1]}&sz=w${width}` : null;
};

/**
 * A "sneak peek" of a video: its still frame with a play badge on top.
 * Drive can take a few minutes to create the still for a new upload, so while it
 * isn't there (or fails to load) a neutral tile with a play icon is shown instead.
 */
export default function VideoThumb({ url, badge = 26 }) {
  const [failed, setFailed] = useState(false);
  const src = videoThumbUrl(url);
  return (
    <View style={s.fill}>
      {src && !failed ? (
        <Image source={{ uri: src }} style={s.fill} resizeMode="cover" onError={() => setFailed(true)} />
      ) : (
        <View style={[s.fill, s.placeholder]} />
      )}
      <View style={s.center} pointerEvents="none">
        <View style={[s.badge, { width: badge, height: badge, borderRadius: badge / 2 }]}>
          <Text style={[s.play, { fontSize: Math.round(badge * 0.42), marginLeft: Math.round(badge * 0.08) }]}>▶</Text>
        </View>
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  fill: { ...StyleSheet.absoluteFillObject },
  placeholder: { backgroundColor: "#eceaf5" },
  center: { ...StyleSheet.absoluteFillObject, alignItems: "center", justifyContent: "center" },
  badge: { backgroundColor: "rgba(28,28,28,0.78)", alignItems: "center", justifyContent: "center" },
  play: { color: "#fff" },
});
