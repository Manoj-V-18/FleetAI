const axios = require("axios");

async function predictRisk(features) {
  const mlUrl = process.env.ML_SERVICE_URL || "http://127.0.0.1:8000/predict";

  try {
    const response = await axios.post(mlUrl, features, { timeout: 5000 });
    return {
      riskScore: response.data.riskScore,
      riskLabel: response.data.riskLabel,
      source: "ml"
    };
  } catch (error) {
    const fallbackScore = Math.min(
      100,
      features.avgSpeed * 0.3 +
        features.maxSpeed * 0.3 +
        features.harshBrakingCount * 8 +
        features.durationMinutes * 0.2 +
        features.locationRisk * 20
    );

    let riskLabel = "Low";
    if (fallbackScore >= 65) riskLabel = "High";
    else if (fallbackScore >= 35) riskLabel = "Medium";

    return {
      riskScore: Number(fallbackScore.toFixed(2)),
      riskLabel,
      source: "rules"
    };
  }
}

module.exports = { predictRisk };
