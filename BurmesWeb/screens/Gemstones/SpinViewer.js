import React, { useEffect, useRef, useState } from "react";
import { View, Text, ActivityIndicator, StyleSheet, TouchableOpacity } from "react-native";

/**
 * Drag-to-rotate 360° viewer. `frames` is an ordered list of image URLs taken
 * around the stone. Dragging (mouse or touch) or using the arrow keys scrubs
 * through them; it rotates by itself on load; the ▶/❚❚ button pauses and resumes it.
 */
export default function SpinViewer({ frames, height = 480, background = "#ffffff" }) {
  const [idx, setIdx] = useState(0);
  const [loaded, setLoaded] = useState(0);
  const [auto, setAuto] = useState(true);
  const drag = useRef(null);
  const boxRef = useRef(null);
  const n = frames.length;
  const ready = loaded >= n;

  // Preload every frame so dragging never waits on the network.
  useEffect(() => {
    setLoaded(0);
    setIdx(0);
    setAuto(true);
    if (typeof Image === "undefined") return undefined;
    let alive = true;
    frames.forEach((src) => {
      const im = new window.Image();
      const done = () => alive && setLoaded((c) => c + 1);
      im.onload = done;
      im.onerror = done;
      im.src = src;
    });
    return () => { alive = false; };
  }, [frames]);

  useEffect(() => {
    if (!auto || !ready || n < 2) return undefined;
    const t = setInterval(() => setIdx((i) => (i + 1) % n), 90);
    return () => clearInterval(t);
  }, [auto, ready, n]);

  const step = (d) => setIdx((i) => (((i + d) % n) + n) % n);

  const onPointerDown = (e) => {
    setAuto(false);
    drag.current = { x: e.clientX, start: idx };
    e.currentTarget.setPointerCapture?.(e.pointerId);
  };
  const onPointerMove = (e) => {
    if (!drag.current) return;
    const w = boxRef.current?.clientWidth || 400;
    // One full drag across the viewer ≈ 1.5 rotations.
    const frameDelta = Math.round(((e.clientX - drag.current.x) / w) * n * 1.5);
    setIdx((((drag.current.start - frameDelta) % n) + n) % n);
  };
  const onPointerUp = () => { drag.current = null; };
  const onKeyDown = (e) => {
    if (e.key === "ArrowLeft") { setAuto(false); step(1); }
    if (e.key === "ArrowRight") { setAuto(false); step(-1); }
  };

  if (!n) return null;

  return (
    <View style={[s.wrap, { height, backgroundColor: background }]}>
      <div
        ref={boxRef}
        tabIndex={0}
        role="img"
        aria-label="Vista 360° de la gema. Arrastra o usa las flechas para girar."
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        onKeyDown={onKeyDown}
        style={{
          width: "100%",
          height: "100%",
          cursor: drag.current ? "grabbing" : "grab",
          touchAction: "pan-y",
          userSelect: "none",
          outline: "none",
          position: "relative",
        }}
      >
        <img
          src={frames[idx]}
          alt=""
          draggable={false}
          style={{ width: "100%", height: "100%", objectFit: "contain", pointerEvents: "none", display: "block" }}
        />
      </div>
      {!ready && (
        <View style={s.loading}>
          <ActivityIndicator color="#C9A961" />
          <Text style={s.loadingText}>Cargando 360° {Math.round((loaded / n) * 100)}%</Text>
        </View>
      )}
      {ready && (
        <View style={s.hint} pointerEvents="none">
          <Text style={s.hintText}>⟷  Arrastra para girar</Text>
        </View>
      )}
      {ready && (
        <TouchableOpacity
          style={s.playBtn}
          onPress={() => setAuto((a) => !a)}
          accessibilityRole="button"
          accessibilityLabel={auto ? "Pausar giro" : "Reproducir giro"}
        >
          <Text style={s.playIcon}>{auto ? "❚❚" : "▶"}</Text>
        </TouchableOpacity>
      )}
    </View>
  );
}

const s = StyleSheet.create({
  wrap: { width: "100%", overflow: "hidden", position: "relative" },
  playBtn: { position: "absolute", bottom: 12, right: 14, width: 42, height: 42, borderRadius: 21, backgroundColor: "rgba(28,28,28,0.82)", alignItems: "center", justifyContent: "center" },
  playIcon: { color: "#fff", fontSize: 13, fontWeight: "800", letterSpacing: 1 },
  loading: { ...StyleSheet.absoluteFillObject, alignItems: "center", justifyContent: "center", backgroundColor: "rgba(244,242,238,0.9)", gap: 10 },
  loadingText: { fontSize: 13, color: "#555", fontWeight: "600" },
  hint: { position: "absolute", bottom: 14, alignSelf: "center", backgroundColor: "rgba(28,28,28,0.78)", paddingHorizontal: 14, paddingVertical: 7, borderRadius: 20 },
  hintText: { color: "#fff", fontSize: 12, fontWeight: "600", letterSpacing: 0.5 },
});
