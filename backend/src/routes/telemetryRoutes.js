const express = require("express");
const {
  ingestTelemetry,
  getLatestTelemetry,
  getLatestPerVehicle,
  getDashboardSummary
} = require("../controllers/telemetry.controller");

const router = express.Router();
router.get("/", getLatestTelemetry);
router.get("/summary", getDashboardSummary);
router.get("/vehicles/latest", getLatestPerVehicle); // latest GPS per vehicle
router.post("/", ingestTelemetry);

module.exports = router;
