const mongoose = require("mongoose");

const waypointSchema = new mongoose.Schema({
  lat: Number,
  lng: Number,
  label: String,
  segmentRisk: { type: Number, default: 0 },
  conflictFlags: [String]
}, { _id: false });

const routeConflictSchema = new mongoose.Schema({
  vehicleId:   { type: String, required: true, index: true },
  driverId:    { type: String, required: true },
  tripId:      { type: String, required: true, index: true },
  origin:      { lat: Number, lng: Number, label: String },
  destination: { lat: Number, lng: Number, label: String },

  // Detected conflicts on the original/current path
  conflicts: [{
    type:        { type: String, enum: ["physical", "logistical", "digital"] },
    severity:    { type: String, enum: ["Low", "Medium", "High"] },
    description: String,
    lat:         Number,
    lng:         Number
  }],

  // Suggested safe route
  suggestedRoute: {
    waypoints:       [waypointSchema],
    totalRiskScore:  Number,
    confidence:      Number,          // 0-1
    riskLabel:       { type: String, enum: ["Low", "Medium", "High"] },
    estimatedKm:     Number,
    reasoning:       String,
    fallback:        { type: Boolean, default: false }
  },

  // Input context snapshot
  context: {
    currentSpeed:    Number,
    currentRisk:     Number,
    weatherRisk:     Number,
    timeOfDay:       String,
    vehicleType:     String,
    deliveryWindow:  String
  },

  status: { type: String, enum: ["active", "resolved", "dismissed"], default: "active" }
}, { timestamps: true });

module.exports = mongoose.model("RouteConflict", routeConflictSchema);
