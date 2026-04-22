const mongoose = require("mongoose");

const vehicleSchema = new mongoose.Schema(
  {
    vehicleId:   { type: String, required: true, unique: true },
    plateNumber: { type: String, required: true },
    model:       String,
    status:      { type: String, default: "active" },
    city:        { type: String, default: "", index: true },   // e.g. "Bangalore", "Coimbatore"
    driverId:    { type: String, default: "" },
    lat:         { type: Number, default: null },
    lng:         { type: Number, default: null },
    speed:       { type: Number, default: 0 },
    riskLabel:   { type: String, default: "Low" }
  },
  { timestamps: true }
);

// Case-insensitive city search index
vehicleSchema.index({ city: 1 });

module.exports = mongoose.model("Vehicle", vehicleSchema);
