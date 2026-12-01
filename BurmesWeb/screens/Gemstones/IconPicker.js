import React from "react";
import { View, Text, TouchableOpacity } from "react-native";

/** Same icons as the filters on /gemas, so what you pick here is exactly what shoppers filter by. */
export default function IconPicker({ options, value, onChange, multi = false, disabled, renderIcon }) {
  const isOn = (k) => (multi ? (value || []).includes(k) : value === k);
  return (
    <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
      {options.map((o) => {
        const on = isOn(o.key);
        return (
          <TouchableOpacity
            key={o.key}
            disabled={disabled}
            activeOpacity={0.8}
            style={{
              width: 88,
              alignItems: "center",
              paddingVertical: 10,
              paddingHorizontal: 4,
              borderWidth: 1.5,
              borderColor: on ? "#1a1a1a" : "#e3ddcd",
              backgroundColor: on ? "#f3eee0" : "#fff",
              borderRadius: 6,
              opacity: disabled ? 0.6 : 1,
            }}
            onPress={() => {
              if (multi) {
                const cur = value || [];
                onChange(cur.includes(o.key) ? cur.filter((x) => x !== o.key) : [...cur, o.key]);
              } else {
                onChange(value === o.key ? null : o.key);
              }
            }}
          >
            {renderIcon(o)}
            <Text style={{ marginTop: 6, fontSize: 11, lineHeight: 14, textAlign: "center", color: "#333", fontWeight: on ? "700" : "400" }}>
              {o.label}
            </Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );
}
