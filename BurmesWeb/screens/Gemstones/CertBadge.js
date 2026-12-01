import React, { useState } from "react";
import { View, Text, Image, TouchableOpacity, Platform } from "react-native";
import { certVerify } from "./gemUtils";

const LOGOS = {
  gia: { source: require("../../assets/gems/labs/gia.png"), ratio: 1000 / 329 },
};

const open = (url) => {
  if (Platform.OS === "web" && typeof window !== "undefined") window.open(url, "_blank", "noopener,noreferrer");
};

/**
 * Certificate mark: the lab's emblem when we have it (GIA), otherwise the lab name in bold.
 * With `showNumber`, the number is a link to the lab's report check when we know one
 * (labs without a per-number link get the number copied to the clipboard on click).
 */
export default function CertBadge({ cert, height = 24, textSize = 14, showNumber = false, align = "flex-start" }) {
  const [copied, setCopied] = useState(false);
  if (!cert) return null;
  const logo = cert.key && LOGOS[cert.key];
  const verify = showNumber ? certVerify(cert) : null;

  const onVerify = () => {
    if (!verify) return;
    if (verify.copy && cert.number) {
      try {
        navigator.clipboard && navigator.clipboard.writeText(cert.number);
        setCopied(true);
        setTimeout(() => setCopied(false), 6000);
      } catch (_) { /* copying is a convenience only */ }
    }
    open(verify.url);
  };

  const linkText = cert.number ? `N.º ${cert.number}` : `Verificar en ${cert.label}`;

  return (
    <View style={{ alignItems: align }}>
      {logo ? (
        <Image
          source={logo.source}
          accessibilityLabel={cert.label}
          style={{ height, width: Math.round(height * logo.ratio) }}
          resizeMode="contain"
        />
      ) : (
        <Text style={{ fontSize: textSize, fontWeight: "700", color: "#1a1a1a" }}>{cert.label}</Text>
      )}
      {showNumber && (cert.number || verify) && (
        verify ? (
          <TouchableOpacity onPress={onVerify} accessibilityRole="link" accessibilityLabel={`Verificar certificado en ${cert.label}`}>
            <Text style={{ fontSize: 12, color: "#2a5db0", marginTop: 4, textDecorationLine: "underline", letterSpacing: 0.3 }}>
              {linkText} ↗
            </Text>
          </TouchableOpacity>
        ) : (
          <Text style={{ fontSize: 12, color: "#666", marginTop: 4, letterSpacing: 0.3 }}>{linkText}</Text>
        )
      )}
      {copied && (
        <Text style={{ fontSize: 11, color: "#2d7a4a", marginTop: 4, maxWidth: 220, textAlign: align === "flex-end" ? "right" : "left" }}>
          Número copiado: pégalo en la página del laboratorio.
        </Text>
      )}
    </View>
  );
}
