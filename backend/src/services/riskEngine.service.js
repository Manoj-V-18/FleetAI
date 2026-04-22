/**
 * Rule Engine — evaluates telemetry against all alert rules.
 *
 * Rules:
 *   R1  speed > 90 km/h          → OVERSPEED      HIGH   (>110 → HIGH, 90-110 → MEDIUM)
 *   R2  harsh brake event         → HARSH_BRAKE    MEDIUM
 *   R3  fuel drop > 15%           → FUEL_DROP      MEDIUM
 *   R4  no signal > 5 min         → NO_SIGNAL      HIGH
 *   R5  idle > 15 min             → IDLE_ENGINE    LOW
 *   R6  fatigue (duration > 180m) → FATIGUE_RISK   HIGH
 *   R7  AI risk score >= 70       → HIGH_RISK_TRIP HIGH
 */

const RiskPrediction = require("../models/RiskPrediction");
const { createAlert } = require("./alert.service");
const { predictRisk } = require("./mlClient.service");

// Track per-vehicle state for stateful rules (no-signal, idle, fuel baseline)
const vehicleState = {};

function getState(vehicleId) {
  if (!vehicleState[vehicleId]) {
    vehicleState[vehicleId] = { lastSeenAt: null, fuelLevel: null, idleSince: null };
  }
  return vehicleState[vehicleId];
}

function minutesSince(date) {
  if (!date) return 0;
  return (Date.now() - new Date(date).getTime()) / 60000;
}

async function evaluateRiskAndAlerts(input) {
  const {
    vehicleId, driverId, tripId,
    speed, brakeEvent, locationRisk,
    telemetryCount, avgSpeed, maxSpeed, harshBrakingCount,
    fuelLevel, engineStatus, timestamp
  } = input;

  const durationMinutes = telemetryCount;
  const state = getState(vehicleId);
  const now = timestamp ? new Date(timestamp) : new Date();
  const alertsCreated = [];

  // ── R1: Overspeed ──────────────────────────────────────────────────────────
  if (speed > 90) {
    const severity = speed > 110 ? "High" : "Medium";
    const alert = await createAlert({
      vehicleId, driverId, tripId,
      type: "OVERSPEED", severity,
      message: `Overspeed detected: ${speed} km/h (limit: 90 km/h)`,
      metadata: { speed, limit: 90 }
    });
    alertsCreated.push(alert);
  }

  // ── R2: Harsh brake ────────────────────────────────────────────────────────
  if (brakeEvent) {
    const alert = await createAlert({
      vehicleId, driverId, tripId,
      type: "HARSH_BRAKE", severity: "Medium",
      message: `Sudden braking event detected at ${speed} km/h`,
      metadata: { speed }
    });
    alertsCreated.push(alert);
  }

  // ── R3: Fuel drop > 15% ────────────────────────────────────────────────────
  if (fuelLevel != null) {
    if (state.fuelLevel != null) {
      const drop = state.fuelLevel - fuelLevel;
      if (drop > 15) {
        const alert = await createAlert({
          vehicleId, driverId, tripId,
          type: "FUEL_DROP", severity: "Medium",
          message: `Fuel drop of ${drop.toFixed(1)}% detected (${state.fuelLevel.toFixed(1)}% → ${fuelLevel.toFixed(1)}%)`,
          metadata: { previousFuel: state.fuelLevel, currentFuel: fuelLevel, drop }
        });
        alertsCreated.push(alert);
      }
    }
    state.fuelLevel = fuelLevel;
  }

  // ── R4: No signal > 5 min ──────────────────────────────────────────────────
  if (state.lastSeenAt) {
    const gapMinutes = minutesSince(state.lastSeenAt);
    if (gapMinutes > 5) {
      const alert = await createAlert({
        vehicleId, driverId, tripId,
        type: "NO_SIGNAL", severity: "High",
        message: `No signal for ${gapMinutes.toFixed(1)} minutes`,
        metadata: { lastSeenAt: state.lastSeenAt, gapMinutes }
      });
      alertsCreated.push(alert);
    }
  }
  state.lastSeenAt = now;

  // ── R5: Idle engine > 15 min ───────────────────────────────────────────────
  if (engineStatus === "on" && speed < 5) {
    if (!state.idleSince) state.idleSince = now;
    const idleMinutes = minutesSince(state.idleSince);
    if (idleMinutes > 15) {
      const alert = await createAlert({
        vehicleId, driverId, tripId,
        type: "IDLE_ENGINE", severity: "Low",
        message: `Engine idle for ${idleMinutes.toFixed(1)} minutes`,
        metadata: { idleSince: state.idleSince, idleMinutes }
      });
      alertsCreated.push(alert);
      state.idleSince = null; // reset after alert
    }
  } else {
    state.idleSince = null; // moving — reset idle timer
  }

  // ── R6: Fatigue risk ───────────────────────────────────────────────────────
  if (durationMinutes > 180) {
    const alert = await createAlert({
      vehicleId, driverId, tripId,
      type: "FATIGUE_RISK", severity: "High",
      message: `Driver fatigue risk — driving for ${durationMinutes} minutes`,
      metadata: { durationMinutes }
    });
    alertsCreated.push(alert);
  }

  // ── R7: AI risk score ──────────────────────────────────────────────────────
  const features = { avgSpeed, maxSpeed, harshBrakingCount, durationMinutes, locationRisk };
  const predicted = await predictRisk(features);

  const riskDoc = await RiskPrediction.create({
    vehicleId, driverId, tripId,
    riskScore: predicted.riskScore,
    riskLabel: predicted.riskLabel,
    features,
    source: predicted.source
  });

  if (predicted.riskScore >= 70) {
    const alert = await createAlert({
      vehicleId, driverId, tripId,
      type: "HIGH_RISK_TRIP", severity: "High",
      message: `High AI risk score: ${predicted.riskScore} (${predicted.riskLabel})`,
      metadata: { features, riskScore: predicted.riskScore }
    });
    alertsCreated.push(alert);
  }

  return { riskDoc, alertsCreated };
}

module.exports = { evaluateRiskAndAlerts };
