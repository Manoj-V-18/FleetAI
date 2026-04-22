const mongoose = require("mongoose");

const alertSchema = new mongoose.Schema(
  {
    vehicleId:  { type: String, required: true, index: true },
    driverId:   { type: String, required: true, index: true },
    tripId:     { type: String, required: true, index: true },
    type:       { type: String, required: true, index: true },
    severity:   { type: String, enum: ["Low", "Medium", "High"], required: true, index: true },
    message:    { type: String, required: true },
    metadata:   { type: Object, default: {} },
    status:     { type: String, enum: ["open", "acknowledged", "resolved"], default: "open", index: true }
  },
  { timestamps: true }
);

// Compound index for fast filtered queries
alertSchema.index({ severity: 1, createdAt: -1 });
alertSchema.index({ vehicleId: 1, createdAt: -1 });
alertSchema.index({ driverId: 1, createdAt: -1 });

module.exports = mongoose.model("Alert", alertSchema);
