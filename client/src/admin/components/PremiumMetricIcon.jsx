import React from "react";
import { GoldGlyph } from "./GoldNavIcon.jsx";

// Uses the exact same stroke style as the sidebar.
// No raster imagery, baked-in ivory panels or extra shadows.
export default function PremiumMetricIcon({ name = "database", size = 36, className = "" }) {
  return (
    <GoldGlyph name={name} size={size}
      className={`ra-premium-metric-icon ra-premium-metric-icon--minimal ${className}`.trim()} />
  );
}
