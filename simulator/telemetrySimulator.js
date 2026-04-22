const axios = require("axios");

const API_BASE = process.env.API_BASE || "http://localhost:5000/api";

function randomIn(min, max) { return Math.random() * (max - min) + min; }

// City bounds for each vehicle's home zone
const CITY_BOUNDS = {
  COIMBATORE: { minLat: 10.88, maxLat: 11.12, minLng: 76.88, maxLng: 77.12 },
  CHENNAI:    { minLat: 12.82, maxLat: 13.22, minLng: 80.12, maxLng: 80.32 },
  MYSORE:     { minLat: 12.22, maxLat: 12.42, minLng: 76.57, maxLng: 76.77 },
  BANGALORE:  { minLat: 12.90, maxLat: 13.10, minLng: 77.50, maxLng: 77.70 },
};

// Multiple vehicles spread across cities
const vehicles = [
  { vehicleId: "VH-1001", driverId: "DR-2001", fuel: 80, city: "COIMBATORE" },
  { vehicleId: "VH-1002", driverId: "DR-2002", fuel: 65, city: "CHENNAI"    },
  { vehicleId: "VH-1003", driverId: "DR-2003", fuel: 90, city: "MYSORE"     },
  { vehicleId: "VH-1004", driverId: "DR-2004", fuel: 75, city: "COIMBATORE" },
  { vehicleId: "VH-1005", driverId: "DR-2005", fuel: 55, city: "CHENNAI"    },
  { vehicleId: "VH-1006", driverId: "DR-2006", fuel: 85, city: "MYSORE"     },
];

async function pushTelemetry(vehicle) {
  // Simulate fuel consumption (occasional big drop to trigger FUEL_DROP rule)
  const fuelDrop = Math.random() < 0.08 ? randomIn(16, 25) : randomIn(0.1, 1.5);
  vehicle.fuel = Math.max(5, vehicle.fuel - fuelDrop);

  // Occasionally simulate idle (speed < 5, engine on)
  const isIdle = Math.random() < 0.1;

  const bounds = CITY_BOUNDS[vehicle.city];

  const payload = {
    vehicleId:    vehicle.vehicleId,
    driverId:     vehicle.driverId,
    tripId:       `TRIP-${new Date().toISOString().slice(0, 10)}-${vehicle.vehicleId}`,
    timestamp:    new Date().toISOString(),
    lat:          Number(randomIn(bounds.minLat, bounds.maxLat).toFixed(6)),
    lng:          Number(randomIn(bounds.minLng, bounds.maxLng).toFixed(6)),
    speed:        isIdle ? Number(randomIn(0, 3).toFixed(2)) : Number(randomIn(30, 125).toFixed(2)),
    brakeEvent:   Math.random() < 0.18,
    engineStatus: "on",
    locationRisk: Number(randomIn(0.1, 0.95).toFixed(2)),
    fuelLevel:    Number(vehicle.fuel.toFixed(1))
  };

  const { data } = await axios.post(`${API_BASE}/telemetry`, payload);
  const risk = data.risk || data;
  console.log(
    `[${new Date().toLocaleTimeString()}] ${vehicle.vehicleId} | ` +
    `Speed: ${payload.speed} km/h | Fuel: ${payload.fuelLevel}% | ` +
    `Risk: ${risk.riskScore ?? "?"} ${risk.riskLabel ?? ""}`
  );
}

// Stagger vehicles so they don't all fire at once
vehicles.forEach((v, i) => {
  setTimeout(() => {
    setInterval(() => {
      pushTelemetry(v).catch((err) => {
        console.warn(`[${new Date().toLocaleTimeString()}] ${v.vehicleId} failed: ${err.code || err.message}`);
      });
    }, 5000);
  }, i * 1500);
});

console.log(`Simulator started — ${vehicles.length} vehicles sending telemetry every 5s`);
