const mongoose = require("mongoose");

const driverSchema = new mongoose.Schema(
  {
    driverId: { type: String, required: true, unique: true },
    name: { type: String, required: true },
    licenseNumber: String,
    experienceYears: Number
  },
  { timestamps: true }
);

module.exports = mongoose.model("Driver", driverSchema);
