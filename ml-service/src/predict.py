import joblib
from pathlib import Path
import numpy as np

MODEL_PATH = Path(__file__).resolve().parents[1] / "models" / "risk_model.pkl"
_model = None


def load_model():
    global _model
    if _model is None:
      _model = joblib.load(MODEL_PATH)
    return _model


def predict_risk(features):
    model = load_model()
    vector = np.array([
        [
            features["avgSpeed"],
            features["maxSpeed"],
            features["harshBrakingCount"],
            features["durationMinutes"],
            features["locationRisk"],
        ]
    ])

    score = float(np.clip(model.predict(vector)[0], 0, 100))

    if score >= 65:
        label = "High"
    elif score >= 35:
        label = "Medium"
    else:
        label = "Low"

    return round(score, 2), label
