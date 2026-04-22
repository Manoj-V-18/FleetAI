const express = require("express");
const axios = require("axios");

const router = express.Router();

// Custom prediction endpoint - accepts manual data for risk prediction
router.post("/", async (req, res) => {
  try {
    const {
      avgSpeed,
      maxSpeed,
      harshBrakingCount,
      durationMinutes,
      locationRisk
    } = req.body;

    // Validate input
    if (
      avgSpeed === undefined ||
      maxSpeed === undefined ||
      harshBrakingCount === undefined ||
      durationMinutes === undefined ||
      locationRisk === undefined
    ) {
      return res.status(400).json({
        error: "Missing required fields",
        required: [
          "avgSpeed",
          "maxSpeed",
          "harshBrakingCount",
          "durationMinutes",
          "locationRisk"
        ]
      });
    }

    // Call ML service
    const mlResponse = await axios.post(
      process.env.ML_SERVICE_URL,
      {
        avgSpeed: parseFloat(avgSpeed),
        maxSpeed: parseFloat(maxSpeed),
        harshBrakingCount: parseInt(harshBrakingCount),
        durationMinutes: parseFloat(durationMinutes),
        locationRisk: parseFloat(locationRisk)
      }
    );

    res.json({
      input: {
        avgSpeed: parseFloat(avgSpeed),
        maxSpeed: parseFloat(maxSpeed),
        harshBrakingCount: parseInt(harshBrakingCount),
        durationMinutes: parseFloat(durationMinutes),
        locationRisk: parseFloat(locationRisk)
      },
      prediction: mlResponse.data,
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    console.error("Custom prediction error:", error.message);
    
    // Mock response for development
    const { avgSpeed, maxSpeed, harshBrakingCount, durationMinutes, locationRisk } = req.body;
    const mockScore = (
      avgSpeed * 0.3 +
      maxSpeed * 0.25 +
      harshBrakingCount * 8 +
      durationMinutes * 0.5 +
      locationRisk * 20
    ) % 100;

    res.status(200).json({
      input: {
        avgSpeed: parseFloat(avgSpeed),
        maxSpeed: parseFloat(maxSpeed),
        harshBrakingCount: parseInt(harshBrakingCount),
        durationMinutes: parseFloat(durationMinutes),
        locationRisk: parseFloat(locationRisk)
      },
      prediction: {
        riskScore: parseFloat(mockScore.toFixed(2)),
        riskLabel: mockScore >= 65 ? "High" : mockScore >= 35 ? "Medium" : "Low"
      },
      timestamp: new Date().toISOString(),
      mode: "mock"
    });
  }
});

// Test data endpoint - get example data
router.get("/example", (req, res) => {
  res.json({
    description: "Example data for custom prediction",
    example: {
      avgSpeed: 65.5,
      maxSpeed: 120.0,
      harshBrakingCount: 2,
      durationMinutes: 45.5,
      locationRisk: 0.6
    },
    usage: "POST /api/predictions with above data structure"
  });
});

module.exports = router;
