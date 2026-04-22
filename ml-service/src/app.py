from fastapi import FastAPI
from pydantic import BaseModel, Field
from .predict import predict_risk

app = FastAPI(
    title="Smart Fleet ML Service",
    description="AI-powered risk prediction for fleet management",
    version="1.0.0"
)


class RiskInput(BaseModel):
    avgSpeed: float = Field(..., ge=0, description="Average speed in km/h")
    maxSpeed: float = Field(..., ge=0, description="Maximum speed in km/h")
    harshBrakingCount: int = Field(..., ge=0, description="Number of harsh braking events")
    durationMinutes: float = Field(..., ge=0, description="Trip duration in minutes")
    locationRisk: float = Field(..., ge=0, le=1, description="Location risk factor (0-1)")


@app.get("/")
def root():
    """Welcome endpoint with available services"""
    return {
        "service": "Smart Fleet ML Service",
        "status": "✅ Running",
        "version": "1.0.0",
        "endpoints": {
            "health": "GET /health - Health check",
            "predict": "POST /predict - Get risk prediction",
            "docs": "GET /docs - Interactive API documentation (Swagger UI)",
            "openapi": "GET /openapi.json - OpenAPI schema"
        },
        "usage": "POST /predict with JSON body containing: avgSpeed, maxSpeed, harshBrakingCount, durationMinutes, locationRisk"
    }


@app.get("/health")
def health():
    """Health check endpoint"""
    return {"ok": True, "service": "ml-risk-service", "status": "running"}


@app.post("/predict", summary="Predict risk score")
def predict(payload: RiskInput):
    """
    Predict risk score based on driving telemetry data.
    
    Returns a risk score (0-100) and risk label (Low/Medium/High).
    """
    score, label = predict_risk(payload.dict())
    return {
        "riskScore": score,
        "riskLabel": label,
        "status": "success"
    }
