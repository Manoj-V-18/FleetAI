const express = require("express");
const { createVehicle, getVehicles, searchByCity } = require("../controllers/vehicle.controller");

const router = express.Router();

router.get("/search", searchByCity);   // GET /api/vehicles/search?city=CBE
router.get("/",       getVehicles);
router.post("/",      createVehicle);

module.exports = router;
