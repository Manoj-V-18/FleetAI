const express = require("express");
const { search, listZones, suggestions } = require("../controllers/locationSearch.controller");

const router = express.Router();

router.get("/",           search);        // ?q=Bangalore
router.get("/zones",      listZones);     // all registered zones
router.get("/suggestions", suggestions); // ?q=Co  (autocomplete)

module.exports = router;
