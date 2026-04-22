# Smart Fleet Monitoring and Risk Prediction Platform

Final year project: real-time fleet monitoring, AI-based risk prediction, and unsafe driving alerts.

## Project Modules

- `frontend`: React dashboard with tracking, analytics, and alerts.
- `backend`: Node.js + Express APIs, risk engine, and real-time socket updates.
- `ml-service`: Python FastAPI service with scikit-learn risk model.
- `simulator`: Sends synthetic GPS/driver telemetry every 5 seconds.
- `docs`: Architecture, API spec, PPT content, and viva Q&A.

## Quick Start

### 1) Start MongoDB
- Run local MongoDB at `mongodb://127.0.0.1:27017`.

### 2) Start ML service
```bash
cd ml-service
pip install -r requirements.txt
python src/train.py
uvicorn src.app:app --reload --port 8000
```

### 3) Start Backend
```bash
cd backend
npm install
npm run dev
```

### 4) Start Frontend
```bash
cd frontend
npm install
npm run dev
```

### 5) Start Simulator
```bash
cd simulator
npm init -y
npm install axios
node telemetrySimulator.js
```

## Core Features

- Live telemetry ingestion and vehicle tracking data.
- Rule-based unsafe event detection (overspeed, harsh braking, fatigue risk).
- AI/ML risk scoring with `Low/Medium/High` labels.
- Real-time dashboard updates via Socket.IO.
- Alerts center and risk trend charts.

## Innovation Roadmap

- Driver fatigue detection from duration + time window + behavior drift.
- Route risk heatmap from geo-segment historical risk.
- Accident probability prediction for near-future risk horizon.
- Driver gamification score and reward points.
- AI smart alert ranking by criticality and confidence.
