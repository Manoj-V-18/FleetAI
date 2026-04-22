const express = require("express");
const { getAlerts, getAlertStats, acknowledgeAlert } = require("../controllers/alert.controller");

const router = express.Router();

router.get("/",              getAlerts);
router.get("/stats",         getAlertStats);
router.patch("/:id/acknowledge", acknowledgeAlert);

module.exports = router;
