const { isMongoConnected } = require("../config/db");
const { getMockTelemetry, getMockAlerts } = require("./mockData.service");

// ── Built-in zone registry ────────────────────────────────────────────────────
const BUILT_IN_ZONES = [
  { city: "BANGALORE",  displayName: "Bangalore",  aliases: ["BENGALURU", "BLR"],
    bounds: { minLat: 12.83, maxLat: 13.18, minLng: 77.46, maxLng: 77.78 }, centerLat: 13.0,  centerLng: 77.6  },
  { city: "COIMBATORE", displayName: "Coimbatore", aliases: ["CBE"],
    bounds: { minLat: 10.88, maxLat: 11.12, minLng: 76.88, maxLng: 77.12 }, centerLat: 11.0,  centerLng: 77.0  },
  { city: "CHENNAI",    displayName: "Chennai",    aliases: ["MADRAS", "MAA"],
    bounds: { minLat: 12.82, maxLat: 13.22, minLng: 80.12, maxLng: 80.32 }, centerLat: 13.08, centerLng: 80.27 },
  { city: "MUMBAI",     displayName: "Mumbai",     aliases: ["BOMBAY", "BOM"],
    bounds: { minLat: 18.87, maxLat: 19.27, minLng: 72.77, maxLng: 73.07 }, centerLat: 19.07, centerLng: 72.87 },
  { city: "DELHI",      displayName: "Delhi",      aliases: ["NEW DELHI", "DEL"],
    bounds: { minLat: 28.40, maxLat: 28.88, minLng: 76.84, maxLng: 77.35 }, centerLat: 28.66, centerLng: 77.22 },
  { city: "HYDERABAD",  displayName: "Hyderabad",  aliases: ["HYD"],
    bounds: { minLat: 17.20, maxLat: 17.60, minLng: 78.27, maxLng: 78.67 }, centerLat: 17.38, centerLng: 78.47 },
  { city: "PUNE",       displayName: "Pune",       aliases: ["PNQ"],
    bounds: { minLat: 18.42, maxLat: 18.62, minLng: 73.77, maxLng: 73.97 }, centerLat: 18.52, centerLng: 73.85 },
  { city: "MYSORE",     displayName: "Mysore",     aliases: ["MYSURU"],
    bounds: { minLat: 12.22, maxLat: 12.42, minLng: 76.57, maxLng: 76.77 }, centerLat: 12.30, centerLng: 76.65 },
];

// Lazy-load Mongoose models only when MongoDB is available
function getModels() {
  return {
    Telemetry:    require("../models/Telemetry"),
    Alert:        require("../models/Alert"),
    LocationZone: require("../models/LocationZone"),
  };
}

// ── Offline zone match ────────────────────────────────────────────────────────
function matchOffline(query) {
  const q = query.trim().toUpperCase();
  return BUILT_IN_ZONES.filter(
    (z) =>
      z.city === q ||
      z.city.includes(q) ||
      z.aliases.includes(q) ||
      z.aliases.some((a) => a.includes(q)) ||
      z.displayName.toUpperCase().includes(q)
  );
}

// ── Zone resolution ───────────────────────────────────────────────────────────
async function resolveZones(query) {
  if (!query || query.trim().length < 1) return BUILT_IN_ZONES;

  if (!isMongoConnected()) return matchOffline(query);

  const { LocationZone } = getModels();
  const q = query.trim().toUpperCase();

  // 1. Exact city
  const exact = await LocationZone.findOne({ city: q, active: true }).lean();
  if (exact) return [exact];

  // 2. Alias
  const alias = await LocationZone.findOne({ aliases: q, active: true }).lean();
  if (alias) return [alias];

  // 3. Text search
  try {
    const textResults = await LocationZone.find(
      { $text: { $search: query }, active: true },
      { score: { $meta: "textScore" } }
    ).sort({ score: { $meta: "textScore" } }).limit(5).lean();
    if (textResults.length) return textResults;
  } catch (_) { /* text index may not exist yet */ }

  // 4. Regex fallback
  const regex = new RegExp(query.trim(), "i");
  const regexResults = await LocationZone.find({
    active: true,
    $or: [{ displayName: regex }, { aliases: regex }]
  }).limit(5).lean();

  // 5. Final fallback to built-in
  return regexResults.length ? regexResults : matchOffline(query);
}

// ── Seed built-in zones into MongoDB ─────────────────────────────────────────
async function seedZones() {
  if (!isMongoConnected()) return;
  const { LocationZone } = getModels();
  for (const z of BUILT_IN_ZONES) {
    await LocationZone.updateOne({ city: z.city }, { $setOnInsert: z }, { upsert: true });
  }
}

// ── Reverse geocode ───────────────────────────────────────────────────────────
async function reverseGeocode(lat, lng) {
  const zone = BUILT_IN_ZONES.find(
    (z) =>
      lat >= z.bounds.minLat && lat <= z.bounds.maxLat &&
      lng >= z.bounds.minLng && lng <= z.bounds.maxLng
  );
  if (zone) return zone.displayName;

  if (!isMongoConnected()) return "";

  const { LocationZone } = getModels();
  const dbZone = await LocationZone.findOne({
    active: true,
    "bounds.minLat": { $lte: lat }, "bounds.maxLat": { $gte: lat },
    "bounds.minLng": { $lte: lng }, "bounds.maxLng": { $gte: lng }
  }).lean();
  return dbZone ? dbZone.displayName : "";
}

// ── Traffic level ─────────────────────────────────────────────────────────────
function deriveTrafficLevel(avgSpeed, vehicleCount) {
  if (vehicleCount === 0) return "none";
  if (avgSpeed < 20 && vehicleCount > 3) return "heavy";
  if (avgSpeed < 45) return "moderate";
  return "light";
}

// ── Zone activity aggregation ─────────────────────────────────────────────────
async function getZoneActivity(zone) {
  if (!isMongoConnected()) {
    const all      = getMockTelemetry();
    const b        = zone.bounds;
    const inZone   = all.filter(
      (t) => t.lat >= b.minLat && t.lat <= b.maxLat && t.lng >= b.minLng && t.lng <= b.maxLng
    );
    const vehicles  = [...new Set(inZone.map((t) => t.vehicleId))];
    const avgSpeed  = inZone.length ? inZone.reduce((s, t) => s + t.speed, 0) / inZone.length : 0;
    const highRisk  = inZone.filter((t) => (t.locationRisk || 0) > 0.65).length;
    const allAlerts = getMockAlerts().filter((a) => vehicles.includes(a.vehicleId));
    return {
      activeVehicles: vehicles,
      vehicleCount:   vehicles.length,
      avgSpeed:       Number(avgSpeed.toFixed(1)),
      highRiskCount:  highRisk,
      openAlerts:     allAlerts.length,
      trafficLevel:   deriveTrafficLevel(avgSpeed, vehicles.length),
      recentAlerts:   allAlerts.slice(0, 5),
      telemetryCount: inZone.length,
      lastActivity:   inZone[0]?.timestamp || null
    };
  }

  const { Telemetry, Alert } = getModels();
  const since  = new Date(Date.now() - 10 * 60 * 1000);
  const b      = zone.bounds;

  const [inZone, allAlerts] = await Promise.all([
    Telemetry.find({
      timestamp: { $gte: since },
      lat: { $gte: b.minLat, $lte: b.maxLat },
      lng: { $gte: b.minLng, $lte: b.maxLng }
    }).sort({ timestamp: -1 }).limit(200).lean(),
    Alert.find({ status: "open" }).sort({ createdAt: -1 }).limit(200).lean()
  ]);

  const vehicles   = [...new Set(inZone.map((t) => t.vehicleId))];
  const avgSpeed   = inZone.length ? inZone.reduce((s, t) => s + t.speed, 0) / inZone.length : 0;
  const highRisk   = inZone.filter((t) => (t.locationRisk || 0) > 0.65).length;
  const zoneAlerts = allAlerts.filter((a) => vehicles.includes(a.vehicleId));

  return {
    activeVehicles: vehicles,
    vehicleCount:   vehicles.length,
    avgSpeed:       Number(avgSpeed.toFixed(1)),
    highRiskCount:  highRisk,
    openAlerts:     zoneAlerts.length,
    trafficLevel:   deriveTrafficLevel(avgSpeed, vehicles.length),
    recentAlerts:   zoneAlerts.slice(0, 5),
    telemetryCount: inZone.length,
    lastActivity:   inZone[0]?.timestamp || null
  };
}

// ── Main search ───────────────────────────────────────────────────────────────
async function searchLocations(query) {
  if (!query || query.trim().length < 2) {
    return { error: "Query must be at least 2 characters", results: [] };
  }

  const zones = await resolveZones(query);
  if (!zones.length) {
    return { query, results: [], message: "No matching locations found" };
  }

  const results = await Promise.all(
    zones.map(async (zone) => ({
      zone: {
        city:        zone.city,
        displayName: zone.displayName,
        centerLat:   zone.centerLat,
        centerLng:   zone.centerLng,
        bounds:      zone.bounds,
        aliases:     zone.aliases || []
      },
      activity: await getZoneActivity(zone)
    }))
  );

  return { query, results };
}

module.exports = { searchLocations, reverseGeocode, resolveZones, seedZones };
