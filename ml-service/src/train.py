import numpy as np
import pandas as pd
from sklearn.ensemble import RandomForestRegressor
from sklearn.model_selection import train_test_split
from sklearn.metrics import mean_absolute_error
import joblib
from pathlib import Path

MODEL_PATH = Path(__file__).resolve().parents[1] / "models" / "risk_model.pkl"


def build_synthetic_dataset(size=3000):
    rng = np.random.default_rng(42)

    avg_speed = rng.uniform(35, 100, size)
    max_speed = np.clip(avg_speed + rng.uniform(5, 45, size), 40, 160)
    harsh_braking_count = rng.integers(0, 12, size)
    duration_minutes = rng.uniform(20, 360, size)
    location_risk = rng.uniform(0, 1, size)

    score = (
        0.28 * avg_speed
        + 0.3 * max_speed
        + 4.8 * harsh_braking_count
        + 0.11 * duration_minutes
        + 21 * location_risk
    )
    score += rng.normal(0, 4, size)
    score = np.clip(score / 2.3, 0, 100)

    return pd.DataFrame(
        {
            "avgSpeed": avg_speed,
            "maxSpeed": max_speed,
            "harshBrakingCount": harsh_braking_count,
            "durationMinutes": duration_minutes,
            "locationRisk": location_risk,
            "riskScore": score,
        }
    )


def train():
    data = build_synthetic_dataset()
    x = data[["avgSpeed", "maxSpeed", "harshBrakingCount", "durationMinutes", "locationRisk"]]
    y = data["riskScore"]

    x_train, x_test, y_train, y_test = train_test_split(x, y, test_size=0.2, random_state=42)
    model = RandomForestRegressor(n_estimators=300, random_state=42)
    model.fit(x_train, y_train)

    predictions = model.predict(x_test)
    mae = mean_absolute_error(y_test, predictions)

    MODEL_PATH.parent.mkdir(parents=True, exist_ok=True)
    joblib.dump(model, MODEL_PATH)
    print(f"Model saved to {MODEL_PATH}")
    print(f"Validation MAE: {mae:.3f}")


if __name__ == "__main__":
    train()
