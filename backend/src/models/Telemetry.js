const mongoose = require("mongoose");

const telemetrySchema = new mongoose.Schema(
  {
    vehicleId:    { type: String, required: true, index: true },
    driverId:     { type: String, required: true, index: true },
    tripId:       { type: String, required: true, index: true },
    timestamp:    { type: Date, required: true, index: true },
    lat:          { type: Number, required: true },
    lng:          { type: Number, required: true },
    speed:        { type: Number, required: true },
    brakeEvent:   { type: Boolean, default: false },
    engineStatus: { type: String, default: "on" },
    locationRisk: { type: Number, default: 0.3 },
    // Location search fields
    locationName: { type: String, default: "", index: true },  // e.g. "Bangalore", "Coimbatore"
    locationCity: { type: String, default: "", index: true },  // normalised city name (uppercase)
  },
  { timestamps: true }
);

// Text index for partial/full-text search across location fields
telemetrySchema.index({ locationName: "text", locationCity: "text" });
// Compound index for geo + time queries
telemetrySchema.index({ locationCity: 1, timestamp: -1 });

module.exports = mongoose.model("Telemetry", telemetrySchema);
