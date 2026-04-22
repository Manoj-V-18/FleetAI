const RiskPrediction = require("../models/RiskPrediction");
const Alert = require("../models/Alert");
const { isMongoConnected } = require("../config/db");
const {
  getMockLatestPerVehicle,
  getMockTelemetry,
} = require("../services/mockData.service");

function generateMockAnalytics() {
  const vehicles = getMockLatestPerVehicle();
  const telemetry = getMockTelemetry();

  // Build risks from telemetry history
  const risks = telemetry.map((t, i) => ({
    _id: `mock-risk-${i}`,
    vehicleId: t.vehicleId,
    driverId: t.driverId,
    tripId: t.tripId,
    riskScore: t.riskScore || Math.round(20 + Math.random() * 75),
    riskLabel: t.riskLabel || (t.speed > 90 ? "High" : t.speed > 60 ? "Medium" : "Low"),
    features: {
      avgSpeed: t.speed,
      maxSpeed: t.speed + 10,
      harshBrakingCount: t.brakeEvent ? 1 : 0,
      durationMinutes: i + 1,
      locationRisk: t.locationRisk || 0.5,
    },
    createdAt: t.timestamp || new Date().toISOString(),
  }));

  const total = risks.length;
  if (total === 0) {
    return { total: 0, high: 0, medium: 0, low: 0, avgScore: 0, alertTypes: {}, vehicleStats: [], risks: [], alerts: [] };
  }

  const high   = risks.filter((r) => r.riskLabel === "High").length;
  const medium = risks.filter((r) => r.riskLabel === "Medium").length;
  const low    = risks.filter((r) => r.riskLabel === "Low").length;
  const avgScore = (risks.reduce((s, r) => s + r.riskScore, 0) / total).toFixed(1);

  const alertTypes = risks.reduce((acc, r) => {
    if (r.riskLabel === "High") acc["HIGH_RISK_TRIP"] = (acc["HIGH_RISK_TRIP"] || 0) + 1;
    if (r.features.harshBrakingCount > 0) acc["HARSH_BRAKE"] = (acc["HARSH_BRAKE"] || 0) + 1;
    if (r.features.avgSpeed > 90) acc["OVERSPEED"] = (acc["OVERSPEED"] || 0) + 1;
    return acc;
  }, {});

  const byVehicle = risks.reduce((acc, r) => {
    if (!acc[r.vehicleId]) acc[r.vehicleId] = { total: 0, scoreSum: 0 };
    acc[r.vehicleId].total++;
    acc[r.vehicleId].scoreSum += r.riskScore;
    return acc;
  }, {});
  const vehicleStats = Object.entries(byVehicle).map(([id, v]) => ({
    vehicleId: id, trips: v.total, avgRisk: (v.scoreSum / v.total).toFixed(1)
  })).sort((a, b) => b.avgRisk - a.avgRisk);

  const alerts = risks
    .filter((r) => r.riskLabel === "High" || r.features.harshBrakingCount > 0)
    .map((r, i) => ({
      _id: `mock-alert-${i}`,
      type: r.riskLabel === "High" ? "HIGH_RISK_TRIP" : "HARSH_BRAKE",
      severity: r.riskLabel === "High" ? "High" : "Medium",
      vehicleId: r.vehicleId,
      driverId: r.driverId,
      message: r.riskLabel === "High" ? `High risk score: ${r.riskScore}` : "Harsh braking detected",
      createdAt: r.createdAt,
    }));

  return { total, high, medium, low, avgScore, alertTypes, vehicleStats, risks, alerts };
}

async function getLatestRisks(req, res) {
  try {
    if (!isMongoConnected()) {
      return res.json(getMockLatestPerVehicle());
    }

    const docs = await RiskPrediction.find().sort({ createdAt: -1 }).limit(200);
    res.json(docs);
  } catch {
    res.json(getMockLatestPerVehicle());
  }
}

// Aggregated analytics stats for the Analytics page
async function getAnalyticsStats(req, res) {
  try {
    if (!isMongoConnected()) {
      return res.json(generateMockAnalytics());
    }

    const [risks, alerts] = await Promise.all([
      RiskPrediction.find().sort({ createdAt: -1 }).limit(200),
      Alert.find().sort({ createdAt: -1 }).limit(200),
    ]);

    const total = risks.length;
    const high = risks.filter((r) => r.riskLabel === "High").length;
    const medium = risks.filter((r) => r.riskLabel === "Medium").length;
    const low = risks.filter((r) => r.riskLabel === "Low").length;
    const avgScore = total
      ? (risks.reduce((s, r) => s + r.riskScore, 0) / total).toFixed(1)
      : 0;

    // Alert type breakdown
    const alertTypes = alerts.reduce((acc, a) => {
      acc[a.type] = (acc[a.type] || 0) + 1;
      return acc;
    }, {});

    // Risk by vehicle
    const byVehicle = risks.reduce((acc, r) => {
      if (!acc[r.vehicleId]) acc[r.vehicleId] = { total: 0, scoreSum: 0 };
      acc[r.vehicleId].total++;
      acc[r.vehicleId].scoreSum += r.riskScore;
      return acc;
    }, {});
    const vehicleStats = Object.entries(byVehicle)
      .map(([id, v]) => ({
        vehicleId: id,
        trips: v.total,
        avgRisk: (v.scoreSum / v.total).toFixed(1),
      }))
      .sort((a, b) => b.avgRisk - a.avgRisk);

    res.json({
      total,
      high,
      medium,
      low,
      avgScore,
      alertTypes,
      vehicleStats,
      risks,
      alerts,
    });
  } catch (e) {
    res.json(generateMockAnalytics());
  }
}

module.exports = { getLatestRisks, getAnalyticsStats };
