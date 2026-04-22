const express = require("express");
const { createDriver, getDrivers } = require("../controllers/driver.controller");

const router = express.Router();
router.get("/", getDrivers);
router.post("/", createDriver);

module.exports = router;
