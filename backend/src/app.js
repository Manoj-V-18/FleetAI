const express = require("express");
const cors = require("cors");
const vehicleRoutes = require("./routes/vehicleRoutes");
const driverRoutes = require("./routes/driverRoutes");
const telemetryRoutes = require("./routes/telemetryRoutes");
const riskRoutes = require("./routes/riskRoutes");
const alertRoutes = require("./routes/alertRoutes");
const customPredictionRoutes = require("./routes/customPredictionRoutes");
const routeConflictRoutes = require("./routes/routeConflictRoutes");
const locationSearchRoutes = require("./routes/locationSearchRoutes");

const app = express();

app.use(cors());
app.use(express.json());

app.get("/api/health", (req, res) => {
  res.json({ ok: true, service: "smart-fleet-backend" });
});

app.use("/api/vehicles", vehicleRoutes);
app.use("/api/drivers", driverRoutes);
app.use("/api/telemetry", telemetryRoutes);
app.use("/api/risks", riskRoutes);
app.use("/api/alerts", alertRoutes);
app.use("/api/predictions", customPredictionRoutes);
app.use("/api/routes", routeConflictRoutes);
app.use("/api/location-search", locationSearchRoutes);

module.exports = { app };
