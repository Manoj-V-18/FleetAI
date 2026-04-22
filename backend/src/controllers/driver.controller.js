const Driver = require("../models/Driver");

async function createDriver(req, res) {
  const doc = await Driver.create(req.body);
  res.status(201).json(doc);
}

async function getDrivers(req, res) {
  const docs = await Driver.find().sort({ createdAt: -1 });
  res.json(docs);
}

module.exports = { createDriver, getDrivers };
