const mongoose = require("mongoose");

const riskPredictionSchema = new mongoose.Schema(
  {
    vehicleId: { type: String, required: true, index: true },
    driverId: { type: String, required: true, index: true },
    tripId: { type: String, required: true, index: true },
    riskScore: { type: Number, required: true },
    riskLabel: { type: String, enum: ["Low", "Medium", "High"], required: true },
    features: {
      avgSpeed: Number,
      maxSpeed: Number,
      harshBrakingCount: Number,
      durationMinutes: Number,
      locationRisk: Number
    },
    source: { type: String, enum: ["rules", "ml"], default: "ml" }
  },
  { timestamps: true }
);

module.exports = mongoose.model("RiskPrediction", riskPredictionSchema);
