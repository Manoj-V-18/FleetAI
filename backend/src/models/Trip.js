const mongoose = require("mongoose");

const tripSchema = new mongoose.Schema(
  {
    tripId: { type: String, required: true, unique: true },
    vehicleId: { type: String, required: true },
    driverId: { type: String, required: true },
    startTime: { type: Date, required: true },
    endTime: Date,
    distanceKm: { type: Number, default: 0 },
    avgSpeed: { type: Number, default: 0 },
    maxSpeed: { type: Number, default: 0 },
    harshBrakingCount: { type: Number, default: 0 },
    durationMinutes: { type: Number, default: 0 }
  },
  { timestamps: true }
);

module.exports = mongoose.model("Trip", tripSchema);
