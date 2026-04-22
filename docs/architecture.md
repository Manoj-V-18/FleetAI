# System Architecture

## Components
1. Telemetry Source (GPS/OBD or simulator)
2. Backend API (Express)
3. Risk Engine (rules + ML)
4. ML service (FastAPI + scikit-learn)
5. MongoDB (operational + analytics data)
6. React dashboard (tracking, analytics, alerts)

## Data Flow
1. Vehicle sends telemetry to `POST /api/telemetry`.
2. Backend saves telemetry in MongoDB.
3. Backend computes aggregate trip features and calls ML `/predict`.
4. Backend stores risk score and creates alerts based on thresholds.
5. Backend emits websocket events (`telemetry:new`, `risk:new`, `alerts:update`).
6. Frontend receives events and updates graphs in real time.

## Innovation Modules
- Fatigue detection from continuous duration + nighttime driving.
- Route heatmap based on geo-segment risk index.
- Accident probability head model for next 5-10 minutes.
- Driver safety gamification score and leaderboard.
- AI smart alert priority (rank by severity x confidence x context).
