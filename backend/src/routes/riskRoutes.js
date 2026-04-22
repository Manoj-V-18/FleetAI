const express = require("express");
const { getLatestRisks, getAnalyticsStats } = require("../controllers/risk.controller");

const router = express.Router();
router.get("/", getLatestRisks);
router.get("/analytics", getAnalyticsStats);

module.exports = router;
