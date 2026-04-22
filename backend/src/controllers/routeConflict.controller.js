const RouteConflict = require("../models/RouteConflict");
const { analyzeRouteConflicts } = require("../services/routeConflict.service");
const { getIo } = require("../sockets/socketServer");
const { isMongoConnected } = require("../config/db");

// POST /api/routes/analyze
async function analyzeRoute(req, res) {
  try {
    const {
      vehicleId, driverId, tripId,
      origin, destination,
      weatherRisk, deliveryWindow, vehicleType
    } = req.body;

    if (!vehicleId || !origin?.lat || !origin?.lng || !destination?.lat || !destination?.lng) {
      return res.status(400).json({ error: "vehicleId, origin {lat,lng}, and destination {lat,lng} are required" });
    }

    const result = await analyzeRouteConflicts({
      vehicleId,
      driverId:       driverId || "unknown",
      tripId:         tripId   || `TRIP-${Date.now()}`,
      origin,
      destination,
      weatherRisk:    weatherRisk    ?? 0.2,
      deliveryWindow: deliveryWindow || "normal",
      vehicleType:    vehicleType    || "truck"
    });

    // Persist to DB if connected
    let saved = result;
    if (isMongoConnected()) {
      saved = await RouteConflict.create(result);
    }

    // Broadcast to dashboard via socket
    const io = getIo();
    if (io) io.emit("route:conflict", saved);

    res.status(201).json(saved);
  } catch (err) {
    console.error("Route analysis error:", err.message);
    res.status(500).json({ error: "Route analysis failed", detail: err.message });
  }
}

// GET /api/routes?vehicleId=&limit=
async function getRouteHistory(req, res) {
  try {
    const { vehicleId, limit = 20 } = req.query;

    if (!isMongoConnected()) {
      return res.json([]);
    }

    const query = vehicleId ? { vehicleId } : {};
    const docs = await RouteConflict.find(query)
      .sort({ createdAt: -1 })
      .limit(Number(limit))
      .lean();

    res.json(docs);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

// PATCH /api/routes/:id/status
async function updateRouteStatus(req, res) {
  try {
    const { status } = req.body;
    const allowed = ["active", "resolved", "dismissed"];
    if (!allowed.includes(status)) {
      return res.status(400).json({ error: `status must be one of: ${allowed.join(", ")}` });
    }

    if (!isMongoConnected()) {
      return res.json({ _id: req.params.id, status });
    }

    const doc = await RouteConflict.findByIdAndUpdate(
      req.params.id,
      { status },
      { new: true }
    );
    if (!doc) return res.status(404).json({ error: "Route record not found" });
    res.json(doc);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

module.exports = { analyzeRoute, getRouteHistory, updateRouteStatus };
