import React, { useMemo } from "react";
import { Image } from "react-native";
import { shade } from "./FacetedGem";
import BrilliantGem from "./BrilliantGem";

/**
 * Icon for a gem type. Uses the type's image when it has one; otherwise draws an original icon:
 *  - kind "pearl" → a lustrous pearl
 *  - kind "cab"   → a polished cabochon (jade)
 *  - anything else → a round-brilliant starburst in the type's color (same look as the image icons)
 */

function PearlIcon({ size }) {
  const id = useMemo(() => `pl${Math.random().toString(36).slice(2, 8)}`, []);
  return (
    <svg width={size} height={size} viewBox="0 0 100 100" role="img" aria-hidden="true">
      <defs>
        <radialGradient id={`${id}-b`} cx="36%" cy="30%" r="75%">
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="45%" stopColor="#f3ebe3" />
          <stop offset="80%" stopColor="#d8c9bb" />
          <stop offset="100%" stopColor="#bfaea1" />
        </radialGradient>
        <radialGradient id={`${id}-t`} cx="70%" cy="75%" r="60%">
          <stop offset="0%" stopColor="#f4c9d6" stopOpacity="0.55" />
          <stop offset="100%" stopColor="#f4c9d6" stopOpacity="0" />
        </radialGradient>
      </defs>
      <circle cx="50" cy="50" r="42" fill={`url(#${id}-b)`} />
      <circle cx="50" cy="50" r="42" fill={`url(#${id}-t)`} />
      <ellipse cx="38" cy="33" rx="12" ry="7" fill="#fff" opacity="0.85" transform="rotate(-30 38 33)" />
      <circle cx="50" cy="50" r="42" fill="none" stroke="rgba(0,0,0,0.18)" strokeWidth="1.2" />
    </svg>
  );
}

function CabochonIcon({ hex, size }) {
  const id = useMemo(() => `cb${Math.random().toString(36).slice(2, 8)}`, []);
  return (
    <svg width={size} height={size} viewBox="0 0 100 100" role="img" aria-hidden="true">
      <defs>
        <radialGradient id={`${id}-b`} cx="38%" cy="32%" r="78%">
          <stop offset="0%" stopColor={shade(hex, 1.55)} />
          <stop offset="45%" stopColor={hex} />
          <stop offset="100%" stopColor={shade(hex, 0.5)} />
        </radialGradient>
      </defs>
      <ellipse cx="50" cy="50" rx="43" ry="38" fill={`url(#${id}-b)`} />
      <ellipse cx="50" cy="50" rx="31" ry="26" fill="none" stroke="rgba(255,255,255,0.22)" strokeWidth="1" />
      <ellipse cx="37" cy="36" rx="13" ry="6" fill="#fff" opacity="0.55" transform="rotate(-28 37 36)" />
      <ellipse cx="50" cy="50" rx="43" ry="38" fill="none" stroke="rgba(0,0,0,0.25)" strokeWidth="1.2" />
    </svg>
  );
}

export default function GemTypeIcon({ type, size = 44 }) {
  if (!type) return null;
  if (type.image) return <Image source={type.image} style={{ width: size, height: size }} resizeMode="contain" />;
  if (type.kind === "pearl") return <PearlIcon size={size} />;
  if (type.kind === "cab") return <CabochonIcon hex={type.hex} size={size} />;
  return <BrilliantGem hex={type.hex} size={size} />;
}
