const Vehicle = require("../models/Vehicle");
const { isMongoConnected } = require("../config/db");
const { getMockVehiclesByCity, getMockAllVehicles } = require("../services/mockData.service");

async function createVehicle(req, res) {
  try {
    const doc = await Vehicle.create(req.body);
    res.status(201).json(doc);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
}

async function getVehicles(req, res) {
  try {
    if (!isMongoConnected()) return res.json(getMockAllVehicles());
    const docs = await Vehicle.find().sort({ createdAt: -1 });
    res.json(docs);
  } catch (err) {
    res.json(getMockAllVehicles());
  }
}

// GET /api/vehicles/search?city=Coimbatore  (case-insensitive, partial match)
async function searchByCity(req, res) {
  try {
    const { city } = req.query;
    if (!city || city.trim().length < 1) {
      return res.status(400).json({ error: "Query param 'city' is required" });
    }

    if (!isMongoConnected()) {
      return res.json(getMockVehiclesByCity(city.trim()));
    }

    // Case-insensitive regex — matches "cbe", "CBE", "Coimbatore", "coim" etc.
    const regex = new RegExp(city.trim(), "i");
    const docs  = await Vehicle.find({ city: regex, status: "active" })
      .sort({ updatedAt: -1 })
      .lean();

    res.json(docs);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

module.exports = { createVehicle, getVehicles, searchByCity };
