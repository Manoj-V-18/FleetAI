const mongoose = require("mongoose");

/**
 * LocationZone — registry of known cities/zones with geo bounding boxes.
 * Used to:
 *   1. Resolve a location string → lat/lng bounding box
 *   2. Reverse-geocode telemetry lat/lng → city name (assigned at ingest time)
 *   3. Drive the location search feature
 */
const locationZoneSchema = new mongoose.Schema(
  {
    // Canonical city name — stored uppercase for case-insensitive exact match
    city:        { type: String, required: true, unique: true, uppercase: true, index: true },
    // Display name (original casing)
    displayName: { type: String, required: true },
    // Bounding box: [minLat, maxLat, minLng, maxLng]
    bounds: {
      minLat: { type: Number, required: true },
      maxLat: { type: Number, required: true },
      minLng: { type: Number, required: true },
      maxLng: { type: Number, required: true }
    },
    // Centre point for map display
    centerLat: { type: Number, required: true },
    centerLng: { type: Number, required: true },
    // Optional aliases (e.g. "Bengaluru" → "Bangalore")
    aliases:   [{ type: String, uppercase: true }],
    active:    { type: Boolean, default: true }
  },
  { timestamps: true }
);

// Text index for partial search ("Coim" → "Coimbatore")
locationZoneSchema.index({ displayName: "text", aliases: "text" });
// Alias lookup
locationZoneSchema.index({ aliases: 1 });

module.exports = mongoose.model("LocationZone", locationZoneSchema);
