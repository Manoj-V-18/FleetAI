// In-memory mock data storage for offline mode
const mockVehicles = {};
const mockTelemetryHistory = [];

// ── Seed guaranteed telemetry so alerts are never 0 on startup ────────────────
const TODAY = new Date().toISOString().slice(0, 10);
const SEED_VEHICLES = [
  { vehicleId: "VH-1001", driverId: "DR-2001", city: "Coimbatore", baseLat: 11.00, baseLng: 77.00 },
  { vehicleId: "VH-1002", driverId: "DR-2002", city: "Chennai",    baseLat: 13.08, baseLng: 80.27 },
  { vehicleId: "VH-1003", driverId: "DR-2003", city: "Mysore",     baseLat: 12.30, baseLng: 76.65 },
  { vehicleId: "VH-1004", driverId: "DR-2004", city: "Coimbatore", baseLat: 11.02, baseLng: 76.98 },
  { vehicleId: "VH-1005", driverId: "DR-2005", city: "Chennai",    baseLat: 13.05, baseLng: 80.25 },
  { vehicleId: "VH-1006", driverId: "DR-2006", city: "Mysore",     baseLat: 12.32, baseLng: 76.67 },
];
SEED_VEHICLES.forEach(({ vehicleId, driverId, city, baseLat, baseLng }, vi) => {
  const tripId = `TRIP-${TODAY}-${vehicleId}`;
  const seeds = [
    { speed: 115, brakeEvent: false, fuelLevel: 72, riskScore: 78, locationRisk: 0.8 },
    { speed: 95,  brakeEvent: true,  fuelLevel: 68, riskScore: 55, locationRisk: 0.5 },
    { speed: 60,  brakeEvent: false, fuelLevel: 25, riskScore: 40, locationRisk: 0.4 },
    { speed: 2,   brakeEvent: false, fuelLevel: 22, riskScore: 20, locationRisk: 0.2 },
    { speed: 80,  brakeEvent: true,  fuelLevel: 18, riskScore: 72, locationRisk: 0.7 },
    { speed: 45,  brakeEvent: false, fuelLevel: 15, riskScore: 30, locationRisk: 0.3 },
  ];
  seeds.forEach((s, i) => {
    const t = {
      vehicleId, driverId, tripId,
      _id: `seed-${vehicleId}-${i}`,
      timestamp: new Date(Date.now() - (seeds.length - i) * 60000).toISOString(),
      lat: baseLat + i * 0.005,
      lng: baseLng + i * 0.003,
      engineStatus: "on",
      locationName: city,
      locationCity: city.toUpperCase(),
      riskLabel: s.riskScore >= 70 ? "High" : s.riskScore >= 35 ? "Medium" : "Low",
      ...s,
    };
    mockTelemetryHistory.push(t);
    mockVehicles[vehicleId] = t;
  });
});

// Built-in zones for offline reverse geocode
const MOCK_ZONES = [
  { city: "BANGALORE",  displayName: "Bangalore",  minLat: 12.83, maxLat: 13.18, minLng: 77.46, maxLng: 77.78 },
  { city: "COIMBATORE", displayName: "Coimbatore", minLat: 10.88, maxLat: 11.12, minLng: 76.88, maxLng: 77.12 },
  { city: "CHENNAI",    displayName: "Chennai",    minLat: 12.82, maxLat: 13.22, minLng: 80.12, maxLng: 80.32 },
  { city: "MYSORE",     displayName: "Mysore",     minLat: 12.22, maxLat: 12.42, minLng: 76.57, maxLng: 76.77 },
];

function mockReverseGeocode(lat, lng) {
  const zone = MOCK_ZONES.find(
    (z) => lat >= z.minLat && lat <= z.maxLat && lng >= z.minLng && lng <= z.maxLng
  );
  return zone ? zone.displayName : "Coimbatore"; // default to Coimbatore
}

const MOCK_CITY_POOL = [
  { city: "Coimbatore", baseLat: 11.00, baseLng: 77.00 },
  { city: "Chennai",    baseLat: 13.08, baseLng: 80.27 },
  { city: "Mysore",     baseLat: 12.30, baseLng: 76.65 },
];

function generateMockVehicleData(vehicleId, driverId) {
  const zone = MOCK_CITY_POOL[Math.floor(Math.random() * MOCK_CITY_POOL.length)];
  return {
    vehicleId,
    driverId,
    tripId: `TRIP-${new Date().toISOString().slice(0, 10)}`,
    timestamp: new Date(),
    lat: zone.baseLat + (Math.random() - 0.5) * 0.2,
    lng: zone.baseLng + (Math.random() - 0.5) * 0.2,
    speed: Math.floor(Math.random() * 120) + 20,
    brakeEvent: Math.random() < 0.2,
    engineStatus: "on",
    locationRisk: Math.random() * 0.9 + 0.1,
    locationName: zone.city,
    locationCity: zone.city.toUpperCase(),
    _id: `${vehicleId}-${Date.now()}`,
  };
}

function calculateRiskLabel(speed) {
  if (speed < 50) return "Low";
  if (speed < 80) return "Medium";
  return "High";
}

function storeMockTelemetry(telemetry) {
  const riskLabel    = calculateRiskLabel(telemetry.speed);
  const riskScore    = Number((20 + Math.random() * 75).toFixed(1));
  const locationName = telemetry.locationName || mockReverseGeocode(telemetry.lat, telemetry.lng);

  const enriched = { ...telemetry, riskLabel, riskScore, locationName, locationCity: locationName.toUpperCase() };

  mockTelemetryHistory.push(enriched);
  if (mockTelemetryHistory.length > 500) mockTelemetryHistory.shift();

  mockVehicles[telemetry.vehicleId] = enriched;

  return { telemetry: enriched, risk: { riskLabel, riskScore } };
}

function getMockLatestPerVehicle() {
  return Object.values(mockVehicles);
}

function getMockTelemetry() {
  return mockTelemetryHistory.slice(-100).reverse();
}

function getMockAlerts() {
  const alerts = [];
  const history = mockTelemetryHistory.slice(-100).reverse();

  history.forEach((t, i) => {
    // R1: Overspeed
    if (t.speed > 90) alerts.push({
      _id: `alert-spd-${t.vehicleId}-${i}`,
      type: "OVERSPEED",
      severity: t.speed > 110 ? "High" : "Medium",
      message: `Overspeed detected: ${Number(t.speed).toFixed(1)} km/h (limit: 90 km/h)`,
      vehicleId: t.vehicleId, driverId: t.driverId, tripId: t.tripId,
      status: "open",
      metadata: { speed: t.speed, limit: 90 },
      createdAt: t.timestamp || new Date().toISOString()
    });
    // R2: Harsh brake
    if (t.brakeEvent) alerts.push({
      _id: `alert-brk-${t.vehicleId}-${i}`,
      type: "HARSH_BRAKE",
      severity: "Medium",
      message: `Sudden braking event detected at ${Number(t.speed).toFixed(1)} km/h`,
      vehicleId: t.vehicleId, driverId: t.driverId, tripId: t.tripId,
      status: "open",
      metadata: { speed: t.speed },
      createdAt: t.timestamp || new Date().toISOString()
    });
    // R3: Fuel drop — deterministic: trigger when fuelLevel present and low
    if (t.fuelLevel != null && t.fuelLevel < 30) alerts.push({
      _id: `alert-fuel-${t.vehicleId}-${i}`,
      type: "FUEL_DROP",
      severity: "Medium",
      message: `Low fuel level: ${Number(t.fuelLevel).toFixed(1)}% remaining`,
      vehicleId: t.vehicleId, driverId: t.driverId, tripId: t.tripId,
      status: "open",
      metadata: { fuelLevel: t.fuelLevel },
      createdAt: t.timestamp || new Date().toISOString()
    });
    // R5: Idle engine — deterministic: speed < 5
    if (t.speed < 5 && t.engineStatus === "on") alerts.push({
      _id: `alert-idle-${t.vehicleId}-${i}`,
      type: "IDLE_ENGINE",
      severity: "Low",
      message: `Engine idle detected — speed: ${Number(t.speed).toFixed(1)} km/h`,
      vehicleId: t.vehicleId, driverId: t.driverId, tripId: t.tripId,
      status: "open",
      metadata: { speed: t.speed },
      createdAt: t.timestamp || new Date().toISOString()
    });
    // R7: High risk score
    if (t.riskScore >= 70) alerts.push({
      _id: `alert-risk-${t.vehicleId}-${i}`,
      type: "HIGH_RISK_TRIP",
      severity: "High",
      message: `High AI risk score: ${t.riskScore}`,
      vehicleId: t.vehicleId, driverId: t.driverId, tripId: t.tripId,
      status: "open",
      metadata: { riskScore: t.riskScore },
      createdAt: t.timestamp || new Date().toISOString()
    });
  });

  return alerts.slice(0, 200);
}

// City → alias map for mock vehicle search
const CITY_ALIASES = {
  BANGALORE: ["BLR", "BENGALURU"],
  COIMBATORE: ["CBE"],
  CHENNAI: ["MAA", "MADRAS"],
  MUMBAI: ["BOM", "BOMBAY"],
  DELHI: ["DEL", "NEW DELHI"],
  HYDERABAD: ["HYD"],
  PUNE: ["PNQ"],
  MYSORE: ["MYSURU"],
};

function getMockAllVehicles() {
  return Object.values(mockVehicles).map((t) => ({
    vehicleId:   t.vehicleId,
    plateNumber: t.vehicleId.replace("VH-", "KA-") + "-TN",
    model:       "Fleet Truck",
    status:      "active",
    city:        t.locationName || "Bangalore",
    driverId:    t.driverId,
    lat:         t.lat,
    lng:         t.lng,
    speed:       t.speed,
    riskLabel:   t.riskLabel || "Low",
  }));
}

function getMockVehiclesByCity(cityQuery) {
  const q = cityQuery.trim().toUpperCase();
  const all = getMockAllVehicles();

  return all.filter((v) => {
    const vCity = (v.city || "").toUpperCase();
    // Direct partial match
    if (vCity.includes(q)) return true;
    // Alias match — e.g. "CBE" → Coimbatore
    for (const [canonical, aliases] of Object.entries(CITY_ALIASES)) {
      if (aliases.includes(q) && vCity.includes(canonical)) return true;
      if (canonical.includes(q) && vCity.includes(canonical)) return true;
    }
    return false;
  });
}

module.exports = {
  generateMockVehicleData,
  storeMockTelemetry,
  getMockLatestPerVehicle,
  getMockTelemetry,
  getMockAlerts,
  calculateRiskLabel,
  getMockAllVehicles,
  getMockVehiclesByCity,
};
