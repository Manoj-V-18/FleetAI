# API Spec

## Health
- `GET /api/health`

## Vehicles
- `GET /api/vehicles`
- `POST /api/vehicles`

## Drivers
- `GET /api/drivers`
- `POST /api/drivers`

## Telemetry
- `GET /api/telemetry`
- `GET /api/telemetry/summary`
- `POST /api/telemetry`

## Risks
- `GET /api/risks`

## Alerts
- `GET /api/alerts`

## Sample Telemetry Payload
```json
{
  "vehicleId": "VH-1001",
  "driverId": "DR-2001",
  "tripId": "TRIP-2026-03-26",
  "timestamp": "2026-03-26T10:00:00.000Z",
  "lat": 12.97,
  "lng": 77.59,
  "speed": 88,
  "brakeEvent": false,
  "engineStatus": "on",
  "locationRisk": 0.4
}
```
