import axios from "axios";

const API_BASE = import.meta.env.VITE_API_BASE || "http://localhost:5000/api";

export const fleetApi = {
  getTelemetry: () => axios.get(`${API_BASE}/telemetry`).then((r) => r.data),
  getSummary: () => axios.get(`${API_BASE}/telemetry/summary`).then((r) => r.data),
  getVehiclesLatest: () => axios.get(`${API_BASE}/telemetry/vehicles/latest`).then((r) => r.data),
  getRisks: () => axios.get(`${API_BASE}/risks`).then((r) => r.data),
  getAnalytics: () => axios.get(`${API_BASE}/risks/analytics`).then((r) => r.data),
  getAlerts: (params = {}) => {
    const q = new URLSearchParams(params).toString();
    return axios.get(`${API_BASE}/alerts${q ? `?${q}` : ""}`).then((r) => r.data);
  },
  getAlertStats: () => axios.get(`${API_BASE}/alerts/stats`).then((r) => r.data),
  acknowledgeAlert: (id) => axios.patch(`${API_BASE}/alerts/${id}/acknowledge`).then((r) => r.data),
  analyzeRoute: (payload) => axios.post(`${API_BASE}/routes/analyze`, payload).then((r) => r.data),
  getRouteHistory: (vehicleId) => axios.get(`${API_BASE}/routes`, { params: vehicleId ? { vehicleId } : {} }).then((r) => r.data),
  updateRouteStatus: (id, status) => axios.patch(`${API_BASE}/routes/${id}/status`, { status }).then((r) => r.data),
  locationSearch: (q) => axios.get(`${API_BASE}/location-search`, { params: { q } }).then((r) => r.data),
  locationSuggestions: (q) => axios.get(`${API_BASE}/location-search/suggestions`, { params: { q } }).then((r) => r.data),
  listZones: () => axios.get(`${API_BASE}/location-search/zones`).then((r) => r.data),
  searchVehiclesByCity: (city) => axios.get(`${API_BASE}/vehicles/search`, { params: { city } }).then((r) => r.data)
};
