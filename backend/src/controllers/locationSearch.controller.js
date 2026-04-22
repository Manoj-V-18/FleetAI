const { searchLocations, resolveZones, seedZones } = require("../services/locationSearch.service");
const { isMongoConnected } = require("../config/db");

// GET /api/location-search?q=Bangalore
async function search(req, res) {
  try {
    const { q } = req.query;
    if (!q || q.trim().length < 2) {
      return res.status(400).json({ error: "Query param 'q' must be at least 2 characters" });
    }
    const result = await searchLocations(q.trim());
    res.json(result);
  } catch (err) {
    console.error("Location search error:", err.message);
    res.status(500).json({ error: err.message });
  }
}

// GET /api/location-search/zones
async function listZones(req, res) {
  try {
    if (!isMongoConnected()) {
      const zones = await resolveZones("");   // empty string → returns all BUILT_IN_ZONES
      return res.json(zones);
    }
    await seedZones();
    const LocationZone = require("../models/LocationZone"); // lazy-load
    const zones = await LocationZone.find({ active: true }).sort({ displayName: 1 }).lean();
    res.json(zones);
  } catch (err) {
    // Always fall back to built-in zones so chips still render
    const zones = await resolveZones("");
    res.json(zones);
  }
}

// GET /api/location-search/suggestions?q=Co
async function suggestions(req, res) {
  try {
    const { q } = req.query;
    if (!q || q.trim().length < 1) return res.json([]);
    const zones = await resolveZones(q.trim());
    res.json(zones.map((z) => ({ city: z.city, displayName: z.displayName, aliases: z.aliases || [] })));
  } catch (err) {
    res.json([]);
  }
}

module.exports = { search, listZones, suggestions };
