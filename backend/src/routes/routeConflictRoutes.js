const express = require("express");
const { analyzeRoute, getRouteHistory, updateRouteStatus } = require("../controllers/routeConflict.controller");

const router = express.Router();

router.post("/analyze", analyzeRoute);
router.get("/",         getRouteHistory);
router.patch("/:id/status", updateRouteStatus);

module.exports = router;
