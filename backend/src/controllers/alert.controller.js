const Alert = require("../models/Alert");
const { isMongoConnected } = require("../config/db");
const { getMockAlerts } = require("../services/mockData.service");

// GET /api/alerts?severity=High&vehicleId=VH-1001&driverId=DR-2001&search=overspeed&page=1&limit=50
async function getAlerts(req, res) {
  try {
    const { severity, vehicleId, driverId, search, status, page = 1, limit = 100 } = req.query;

    if (!isMongoConnected()) {
      let results = getMockAlerts();
      if (severity)  results = results.filter((a) => a.severity === severity);
      if (vehicleId) results = results.filter((a) => a.vehicleId === vehicleId);
      if (driverId)  results = results.filter((a) => a.driverId === driverId);
      if (search) {
        const q = search.toLowerCase();
        results = results.filter((a) =>
          a.type?.toLowerCase().includes(q) ||
          a.message?.toLowerCase().includes(q) ||
          a.vehicleId?.toLowerCase().includes(q) ||
          a.driverId?.toLowerCase().includes(q)
        );
      }
      return res.json({
        data:  results.slice(0, Number(limit)),
        total: results.length,
        page:  Number(page)
      });
    }

    const query = {};
    if (severity)  query.severity  = severity;
    if (vehicleId) query.vehicleId = vehicleId;
    if (driverId)  query.driverId  = driverId;
    if (status)    query.status    = status;
    if (search) {
      const regex = new RegExp(search, "i");
      query.$or = [
        { type: regex }, { message: regex },
        { vehicleId: regex }, { driverId: regex }
      ];
    }

    const skip  = (Number(page) - 1) * Number(limit);
    const [data, total] = await Promise.all([
      Alert.find(query).sort({ createdAt: -1 }).skip(skip).limit(Number(limit)).lean(),
      Alert.countDocuments(query)
    ]);

    res.json({ data, total, page: Number(page) });
  } catch (err) {
    const results = getMockAlerts();
    res.json({ data: results, total: results.length, page: 1 });
  }
}

// GET /api/alerts/stats
async function getAlertStats(req, res) {
  try {
    if (!isMongoConnected()) {
      const all = getMockAlerts();
      return res.json(buildStats(all));
    }
    const all = await Alert.find().lean();
    res.json(buildStats(all));
  } catch (err) {
    res.json(buildStats(getMockAlerts()));
  }
}

function buildStats(alerts) {
  const total  = alerts.length;
  const high   = alerts.filter((a) => a.severity === "High").length;
  const medium = alerts.filter((a) => a.severity === "Medium").length;
  const low    = alerts.filter((a) => a.severity === "Low").length;
  const byType = alerts.reduce((acc, a) => {
    acc[a.type] = (acc[a.type] || 0) + 1;
    return acc;
  }, {});
  return { total, high, medium, low, byType };
}

// PATCH /api/alerts/:id/acknowledge
async function acknowledgeAlert(req, res) {
  try {
    if (!isMongoConnected()) return res.json({ _id: req.params.id, status: "acknowledged" });
    const doc = await Alert.findByIdAndUpdate(
      req.params.id,
      { status: "acknowledged" },
      { new: true }
    );
    if (!doc) return res.status(404).json({ error: "Alert not found" });
    res.json(doc);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

module.exports = { getAlerts, getAlertStats, acknowledgeAlert };
