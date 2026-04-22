# Custom Risk Prediction API

## Overview
The Smart Fleet Platform includes a custom prediction endpoint that allows you to send custom telemetry data and get risk predictions from the ML model.

## API Endpoint

**URL:** `http://localhost:5000/api/predictions`
**Method:** `POST`
**Content-Type:** `application/json`

## Request Format

```json
{
  "avgSpeed": 65.5,
  "maxSpeed": 120.0,
  "harshBrakingCount": 2,
  "durationMinutes": 45.5,
  "locationRisk": 0.6
}
```

### Parameters

| Parameter | Type | Range | Description |
|-----------|------|-------|-------------|
| `avgSpeed` | float | 0-200 | Average speed in km/h during the trip |
| `maxSpeed` | float | 0-200 | Maximum speed reached during the trip in km/h |
| `harshBrakingCount` | integer | 0-50+ | Number of harsh braking events detected |
| `durationMinutes` | float | 0-1440 | Total trip duration in minutes |
| `locationRisk` | float | 0.0-1.0 | Risk factor based on location (0=safe, 1=high-risk area) |

## Response Format

```json
{
  "input": {
    "avgSpeed": 65.5,
    "maxSpeed": 120,
    "harshBrakingCount": 2,
    "durationMinutes": 45.5,
    "locationRisk": 0.6
  },
  "prediction": {
    "riskScore": 36.13,
    "riskLabel": "Medium"
  },
  "timestamp": "2026-03-26T17:44:13.892Z"
}
```

### Response Fields

| Field | Type | Description |
|-------|------|-------------|
| `input` | object | Echo of the input data provided |
| `prediction.riskScore` | float | Risk score from 0-100 |
| `prediction.riskLabel` | string | Risk category: "Low", "Medium", or "High" |
| `timestamp` | string | ISO 8601 timestamp of the prediction |

## Risk Categories

- **Low:** Risk Score < 35 - Safe driving patterns
- **Medium:** Risk Score 35-65 - Moderate risk, monitor driving behavior
- **High:** Risk Score > 65 - High risk, intervention recommended

## Usage Examples

### JavaScript/Node.js

```javascript
const axios = require('axios');

const predictionData = {
  avgSpeed: 65.5,
  maxSpeed: 120.0,
  harshBrakingCount: 2,
  durationMinutes: 45.5,
  locationRisk: 0.6
};

axios.post('http://localhost:5000/api/predictions', predictionData)
  .then(response => {
    console.log('Risk Score:', response.data.prediction.riskScore);
    console.log('Risk Label:', response.data.prediction.riskLabel);
  })
  .catch(error => console.error('Error:', error.message));
```

### Python/Requests

```python
import requests

prediction_data = {
    'avgSpeed': 65.5,
    'maxSpeed': 120.0,
    'harshBrakingCount': 2,
    'durationMinutes': 45.5,
    'locationRisk': 0.6
}

response = requests.post(
    'http://localhost:5000/api/predictions',
    json=prediction_data
)

result = response.json()
print(f"Risk Score: {result['prediction']['riskScore']}")
print(f"Risk Label: {result['prediction']['riskLabel']}")
```

### cURL

```bash
curl -X POST http://localhost:5000/api/predictions \
  -H "Content-Type: application/json" \
  -d '{
    "avgSpeed": 65.5,
    "maxSpeed": 120.0,
    "harshBrakingCount": 2,
    "durationMinutes": 45.5,
    "locationRisk": 0.6
  }'
```

## Preset Scenarios

### 1. Safe Driving
```json
{
  "avgSpeed": 40,
  "maxSpeed": 60,
  "harshBrakingCount": 0,
  "durationMinutes": 30,
  "locationRisk": 0.2
}
```
Expected: **Low** Risk (Score < 35)

### 2. Aggressive Driving
```json
{
  "avgSpeed": 95,
  "maxSpeed": 150,
  "harshBrakingCount": 5,
  "durationMinutes": 60,
  "locationRisk": 0.7
}
```
Expected: **High** Risk (Score > 65)

### 3. High Risk
```json
{
  "avgSpeed": 110,
  "maxSpeed": 160,
  "harshBrakingCount": 8,
  "durationMinutes": 45,
  "locationRisk": 0.9
}
```
Expected: **High** Risk (Score > 65)

### 4. Driver Fatigue
```json
{
  "avgSpeed": 70,
  "maxSpeed": 110,
  "harshBrakingCount": 12,
  "durationMinutes": 480,
  "locationRisk": 0.5
}
```
Expected: **High** Risk (Long duration with excessive braking)

### 5. Urban Driving
```json
{
  "avgSpeed": 50,
  "maxSpeed": 80,
  "harshBrakingCount": 15,
  "durationMinutes": 90,
  "locationRisk": 0.6
}
```
Expected: **Medium-High** Risk (Frequent braking, moderate speeds)

### 6. Highway Driving
```json
{
  "avgSpeed": 100,
  "maxSpeed": 130,
  "harshBrakingCount": 1,
  "durationMinutes": 120,
  "locationRisk": 0.3
}
```
Expected: **Low-Medium** Risk (High speeds but consistent, minimal braking)

## Interactive Web UI

A complete web-based interface is available at:
`file:///d:/Multi-Disciplinary/Smart_Fleet_Prediction/backend/custom-prediction.html`

Features:
- ✅ Input custom data with sliders
- ✅ Load preset scenarios
- ✅ Real-time predictions
- ✅ Visual risk indicators (color-coded)
- ✅ Full result details

## Error Handling

### Missing Parameters
```json
{
  "error": "Missing required fields",
  "required": [
    "avgSpeed",
    "maxSpeed",
    "harshBrakingCount",
    "durationMinutes",
    "locationRisk"
  ]
}
```

### Invalid Data
Validation errors will return a 400 status code with descriptive error message.

## Features

1. **ML-Based Prediction** - Uses trained scikit-learn model for accurate risk scoring
2. **Development Mode** - Gracefully handles missing MongoDB with mock predictions
3. **Real-time Processing** - Instant risk prediction from input data
4. **Edge Cases** - Handles various driving patterns and scenarios
5. **Scalable** - Can process high volume of prediction requests

## Integration Tips

1. **Batch Processing**: Send multiple predictions in a loop
2. **Real-time Dashboard**: Integrate with frontend for live updates
3. **Threshold Alerts**: Trigger alerts when risk score exceeds 65
4. **Historical Analysis**: Store predictions for trend analysis
5. **Driver Coaching**: Use risk labels to provide feedback

## Testing

### Quick Test Command
```bash
node -e "
const http = require('http');
const data = JSON.stringify({
  avgSpeed: 65.5,
  maxSpeed: 120,
  harshBrakingCount: 2,
  durationMinutes: 45.5,
  locationRisk: 0.6
});
const options = {
  hostname: 'localhost',
  port: 5000,
  path: '/api/predictions',
  method: 'POST',
  headers: { 'Content-Type': 'application/json' }
};
const req = http.request(options, res => {
  let body = '';
  res.on('data', chunk => body += chunk);
  res.on('end', () => console.log(JSON.parse(body)));
});
req.write(data);
req.end();
"
```

## Support

- **Frontend URL**: http://localhost:5173
- **Backend URL**: http://localhost:5000
- **ML Service URL**: http://localhost:8000
- **ML Service Docs**: http://localhost:8000/docs

---

Last Updated: March 26, 2026
