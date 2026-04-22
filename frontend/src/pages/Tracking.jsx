import { useEffect, useState, useRef, useCallback } from "react";
import { fleetApi } from "../api/fleetApi";
import VehicleMap from "../components/charts/VehicleMap";
import { useSocket } from "../hooks/useSocket";
import { useTheme } from "../ThemeContext";

const TRAFFIC_COLOR = { heavy: "#ef4444", moderate: "#f59e0b", light: "#22c55e", none: "#94a3b8" };
const TRAFFIC_LABEL = { heavy: "🔴 Heavy", moderate: "🟡 Moderate", light: "🟢 Light", none: "⚫ No Activity" };
const SEV_COLOR     = { High: "#ef4444", Medium: "#f59e0b", Low: "#22c55e" };
const TYPE_ICON     = { OVERSPEED: "🚀", HARSH_BRAKE: "🛑", FUEL_DROP: "⛽", IDLE_ENGINE: "💤", HIGH_RISK_TRIP: "⚠️", FATIGUE_RISK: "😴" };

export default function Tracking() {
  const { dark } = useTheme();
  const events = useSocket();

  // ── Existing tracking state ──────────────────────────────────────────────
  const [vehicles,  setVehicles]  = useState([]);
  const [telemetry, setTelemetry] = useState([]);

  // ── Location search state ────────────────────────────────────────────────
  const [locQuery,      setLocQuery]      = useState("");
  const [suggestions,   setSuggestions]   = useState([]);
  const [showSug,       setShowSug]       = useState(false);
  const [locResult,     setLocResult]     = useState(null);
  const [locLoading,    setLocLoading]    = useState(false);
  const [locError,      setLocError]      = useState(null);
  const [zones,         setZones]         = useState([]);
  const [cityVehicles,  setCityVehicles]  = useState(null); // null = no search yet
  const debounceRef  = useRef(null);
  const cityPollRef  = useRef(null);

  const sub    = dark ? "#64748b" : "#888";
  const text   = dark ? "#e2e8f0" : "#1e293b";
  const bg     = dark ? "#1e2535" : "#fff";
  const border = dark ? "#334155" : "#e2e8f0";
  const card   = { background: bg, borderRadius: 10, padding: 14, boxShadow: dark ? "0 2px 12px rgba(0,0,0,0.4)" : "0 2px 8px rgba(0,0,0,0.07)" };

  // ── Existing: load vehicles + telemetry ──────────────────────────────────
  useEffect(() => {
    function fetchData() {
      fleetApi.getVehiclesLatest().then(setVehicles).catch(() => {});
      fleetApi.getTelemetry().then(setTelemetry).catch(() => {});
    }
    fetchData();
    const interval = setInterval(fetchData, 5000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    if (!events.telemetry) return;
    const t = events.telemetry;
    setVehicles((prev) => {
      const exists = prev.find((v) => v.vehicleId === t.vehicleId);
      if (exists) return prev.map((v) => (v.vehicleId === t.vehicleId ? { ...v, ...t } : v));
      return [t, ...prev];
    });
    setTelemetry((prev) => [t, ...prev].slice(0, 50));
  }, [events.telemetry]);

  // ── Location search: load zone chips on mount ────────────────────────────
  useEffect(() => {
    fleetApi.listZones().then(setZones).catch(() => {});
  }, []);

  // ── Location search: debounced autocomplete ──────────────────────────────
  useEffect(() => {
    clearTimeout(debounceRef.current);
    if (locQuery.trim().length < 2) { setSuggestions([]); return; }
    debounceRef.current = setTimeout(() => {
      fleetApi.locationSuggestions(locQuery.trim())
        .then(setSuggestions).catch(() => setSuggestions([]));
    }, 250);
  }, [locQuery]);

  const doSearch = useCallback(async (q) => {
    const term = (q || locQuery).trim();
    if (term.length < 2) return;
    setLocLoading(true);
    setLocError(null);
    setShowSug(false);
    setSuggestions([]);

    // Clear any existing city poll
    clearInterval(cityPollRef.current);

    try {
      // Run both searches in parallel
      const [locationData, vehicleData] = await Promise.all([
        fleetApi.locationSearch(term),
        fleetApi.searchVehiclesByCity(term).catch(() => [])
      ]);
      setLocResult(locationData);
      setCityVehicles(vehicleData);

      // Auto-refresh city vehicles every 5s while search is active
      cityPollRef.current = setInterval(async () => {
        try {
          const fresh = await fleetApi.searchVehiclesByCity(term);
          setCityVehicles(fresh);
        } catch (_) {}
      }, 5000);
    } catch (err) {
      setLocError(err.response?.data?.error || err.message);
      setLocResult(null);
      setCityVehicles(null);
    } finally {
      setLocLoading(false);
    }
  }, [locQuery]);

  function clearSearch() {
    setLocQuery("");
    setLocResult(null);
    setLocError(null);
    setSuggestions([]);
    setCityVehicles(null);
    clearInterval(cityPollRef.current);
  }

  // Cleanup city poll on unmount
  useEffect(() => () => clearInterval(cityPollRef.current), []);

  return (
    <div style={{ padding: "1rem 1.4rem", maxWidth: 1200, margin: "0 auto" }}>

      {/* ── Page header ── */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
        <div>
          <h2 style={{ margin: 0, fontSize: 22, color: dark ? "#e2e8f0" : "#0b2545" }}>🗺️ Live Vehicle Tracking</h2>
          <div style={{ fontSize: 12, color: sub, marginTop: 2 }}>Auto-updates every 5s · Search any city to see fleet activity</div>
        </div>
        <div style={{ display: "flex", gap: 16, fontSize: 13 }}>
          <span><span style={{ color: "#22c55e", fontWeight: 700 }}>●</span> Low Risk</span>
          <span><span style={{ color: "#f59e0b", fontWeight: 700 }}>●</span> Medium Risk</span>
          <span><span style={{ color: "#ef4444", fontWeight: 700 }}>●</span> High Risk</span>
        </div>
      </div>

      {/* ── Location Search Bar ── */}
      <div style={{ ...card, marginBottom: 16 }}>
        <div style={{ fontSize: 13, fontWeight: 600, color: text, marginBottom: 10 }}>
          📍 Location Search — Filter fleet activity by city
        </div>

        {/* Search input + button */}
        <div style={{ display: "flex", gap: 8, marginBottom: 10 }}>
          <div style={{ position: "relative", flex: 1 }}>
            <span style={{ position: "absolute", left: 12, top: "50%", transform: "translateY(-50%)" }}>🔍</span>
            <input
              value={locQuery}
              onChange={(e) => { setLocQuery(e.target.value); setShowSug(true); }}
              onKeyDown={(e) => { if (e.key === "Enter") doSearch(); if (e.key === "Escape") setShowSug(false); }}
              onFocus={() => locQuery.length >= 2 && setShowSug(true)}
              onBlur={() => setTimeout(() => setShowSug(false), 150)}
              placeholder='e.g. "Bangalore", "Coimbatore", "CBE", "BLR"...'
              style={{
                width: "100%", padding: "9px 12px 9px 36px", borderRadius: 8, fontSize: 13,
                border: `1px solid ${border}`, background: dark ? "#0f1117" : "#f9fafb",
                color: text, outline: "none", boxSizing: "border-box"
              }}
            />
            {/* Autocomplete dropdown */}
            {showSug && suggestions.length > 0 && (
              <div style={{
                position: "absolute", top: "calc(100% + 4px)", left: 0, right: 0, zIndex: 200,
                background: bg, borderRadius: 8, boxShadow: "0 8px 24px rgba(0,0,0,0.15)",
                border: `1px solid ${border}`, overflow: "hidden"
              }}>
                {suggestions.map((s) => (
                  <div key={s.city}
                    onMouseDown={() => { setLocQuery(s.displayName); doSearch(s.displayName); }}
                    style={{ padding: "9px 14px", cursor: "pointer", fontSize: 13, display: "flex", justifyContent: "space-between", borderBottom: `1px solid ${border}` }}
                    onMouseEnter={(e) => e.currentTarget.style.background = dark ? "#1a2030" : "#f0f9ff"}
                    onMouseLeave={(e) => e.currentTarget.style.background = "transparent"}
                  >
                    <span style={{ color: text, fontWeight: 600 }}>📍 {s.displayName}</span>
                    {s.aliases?.length > 0 && <span style={{ fontSize: 11, color: sub }}>{s.aliases.slice(0, 2).join(", ")}</span>}
                  </div>
                ))}
              </div>
            )}
          </div>
          <button onClick={() => doSearch()} disabled={locLoading || locQuery.trim().length < 2} style={{
            padding: "9px 20px", borderRadius: 8, border: "none", cursor: "pointer",
            background: locLoading || locQuery.trim().length < 2 ? "#94a3b8" : "#3b82f6",
            color: "#fff", fontWeight: 700, fontSize: 13
          }}>
            {locLoading ? "⏳" : "Search"}
          </button>
          {locResult && (
            <button onClick={clearSearch} style={{
              padding: "9px 14px", borderRadius: 8, border: `1px solid ${border}`,
              background: "transparent", color: sub, cursor: "pointer", fontSize: 13
            }}>✕ Clear</button>
          )}
        </div>

        {/* Quick-select city chips */}
        {zones.length > 0 && (
          <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
            {zones.slice(0, 8).map((z) => (
              <button key={z.city || z.displayName}
                onClick={() => { setLocQuery(z.displayName); doSearch(z.displayName); }}
                style={{
                  padding: "3px 12px", borderRadius: 20, border: `1px solid ${dark ? "#1e3a5f" : "#bae6fd"}`,
                  background: dark ? "#1a2030" : "#f0f9ff", color: dark ? "#7dd3fc" : "#0369a1",
                  fontSize: 11, fontWeight: 600, cursor: "pointer"
                }}>
                📍 {z.displayName}
              </button>
            ))}
          </div>
        )}

        {/* Error */}
        {locError && (
          <div style={{ marginTop: 10, padding: "8px 12px", borderRadius: 6, background: "#fef2f2", color: "#ef4444", fontSize: 12 }}>
            ⚠️ {locError}
          </div>
        )}
      </div>

      {/* ── Location Search Results ── */}
      {locResult?.results?.length === 0 && (
        <div style={{ ...card, marginBottom: 16, textAlign: "center", padding: 24, color: sub, fontSize: 13 }}>
          🗺️ No locations found for "<strong>{locResult.query}</strong>" — try "Bangalore", "Chennai", or "CBE"
        </div>
      )}

      {locResult?.results?.map((r, i) => (
        <div key={r.zone.city || i} style={{ ...card, marginBottom: 16 }}>
          {/* Zone header + traffic badge */}
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12, flexWrap: "wrap", gap: 8 }}>
            <div>
              <span style={{ fontSize: 17, fontWeight: 800, color: dark ? "#38bdf8" : "#0369a1" }}>
                📍 {r.zone.displayName}
              </span>
              {r.zone.aliases?.length > 0 && (
                <span style={{ fontSize: 11, color: sub, marginLeft: 8 }}>({r.zone.aliases.join(", ")})</span>
              )}
            </div>
            <span style={{
              background: TRAFFIC_COLOR[r.activity.trafficLevel] + "22",
              border: `1px solid ${TRAFFIC_COLOR[r.activity.trafficLevel]}`,
              borderRadius: 20, padding: "4px 14px", fontSize: 12, fontWeight: 700,
              color: TRAFFIC_COLOR[r.activity.trafficLevel]
            }}>
              {TRAFFIC_LABEL[r.activity.trafficLevel]}
            </span>
          </div>

          {/* Activity stat pills */}
          <div style={{ display: "flex", gap: 10, flexWrap: "wrap", marginBottom: 12 }}>
            {[
              { icon: "🚛", label: "Vehicles",    value: r.activity.vehicleCount,   color: "#3b82f6" },
              { icon: "⚡", label: "Avg Speed",   value: `${r.activity.avgSpeed} km/h`, color: r.activity.avgSpeed > 80 ? "#ef4444" : r.activity.avgSpeed > 50 ? "#f59e0b" : "#22c55e" },
              { icon: "⚠️", label: "High Risk",   value: r.activity.highRiskCount,  color: r.activity.highRiskCount > 0 ? "#ef4444" : "#22c55e" },
              { icon: "🔔", label: "Open Alerts", value: r.activity.openAlerts,     color: r.activity.openAlerts > 0 ? "#f59e0b" : "#22c55e" },
              { icon: "📡", label: "Data Points", value: r.activity.telemetryCount, color: "#8b5cf6" },
            ].map((s) => (
              <div key={s.label} style={{
                background: dark ? "#0f1117" : "#f8faff", borderRadius: 8,
                padding: "8px 14px", border: `1px solid ${s.color}33`,
                display: "flex", alignItems: "center", gap: 8
              }}>
                <span style={{ fontSize: 16 }}>{s.icon}</span>
                <div>
                  <div style={{ fontSize: 16, fontWeight: 800, color: s.color, lineHeight: 1 }}>{s.value}</div>
                  <div style={{ fontSize: 10, color: sub }}>{s.label}</div>
                </div>
              </div>
            ))}
          </div>

          {/* Active vehicles + recent alerts side by side */}
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
            {/* Active vehicles */}
            <div style={{ background: dark ? "#0f1117" : "#f8faff", borderRadius: 8, padding: 12 }}>
              <div style={{ fontSize: 12, fontWeight: 700, color: text, marginBottom: 8 }}>🚛 Active Vehicles</div>
              {r.activity.activeVehicles.length === 0 ? (
                <div style={{ fontSize: 12, color: sub }}>No vehicles in last 10 min</div>
              ) : (
                <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
                  {r.activity.activeVehicles.map((v) => (
                    <span key={v} style={{
                      background: dark ? "#1e3a5f" : "#eff6ff", color: "#3b82f6",
                      fontWeight: 600, fontSize: 11, padding: "3px 10px", borderRadius: 20
                    }}>🚛 {v}</span>
                  ))}
                </div>
              )}
              {r.activity.lastActivity && (
                <div style={{ fontSize: 10, color: sub, marginTop: 8 }}>
                  Last seen: {new Date(r.activity.lastActivity).toLocaleTimeString()}
                </div>
              )}
            </div>

            {/* Recent alerts */}
            <div style={{ background: dark ? "#0f1117" : "#f8faff", borderRadius: 8, padding: 12 }}>
              <div style={{ fontSize: 12, fontWeight: 700, color: text, marginBottom: 8 }}>🔔 Recent Alerts</div>
              {r.activity.recentAlerts.length === 0 ? (
                <div style={{ fontSize: 12, color: "#22c55e" }}>✅ No open alerts in this zone</div>
              ) : (
                <div style={{ display: "flex", flexDirection: "column", gap: 5 }}>
                  {r.activity.recentAlerts.map((a, ai) => (
                    <div key={a._id || ai} style={{
                      display: "flex", gap: 6, alignItems: "center",
                      borderLeft: `3px solid ${SEV_COLOR[a.severity] || "#94a3b8"}`,
                      paddingLeft: 8
                    }}>
                      <span style={{ fontSize: 13 }}>{TYPE_ICON[a.type] || "📋"}</span>
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div style={{ fontSize: 11, fontWeight: 600, color: text }}>{a.type}</div>
                        <div style={{ fontSize: 10, color: sub, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{a.message}</div>
                      </div>
                      <span style={{ fontSize: 10, fontWeight: 700, color: SEV_COLOR[a.severity] }}>{a.severity}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      ))}

      {/* ── City Vehicle Search Results ── */}
      {cityVehicles !== null && (
        <div style={{ ...card, marginBottom: 16 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
            <div style={{ fontSize: 13, fontWeight: 700, color: text }}>
              🚛 Vehicles in "{locQuery}" — {cityVehicles.length} found
              <span style={{ fontSize: 11, color: sub, fontWeight: 400, marginLeft: 8 }}>Auto-refreshes every 5s</span>
            </div>
            {cityVehicles.length > 0 && (
              <span style={{ fontSize: 11, color: sub }}>
                Last updated: {new Date().toLocaleTimeString()}
              </span>
            )}
          </div>

          {cityVehicles.length === 0 ? (
            <div style={{ textAlign: "center", padding: "20px 0", color: sub, fontSize: 13 }}>
              🔍 No active vehicles found in "{locQuery}" — try "Bangalore" or "BLR"
            </div>
          ) : (
            <div style={{ overflowX: "auto" }}>
              <table width="100%" cellPadding="0" style={{ borderCollapse: "collapse", fontSize: 12 }}>
                <thead>
                  <tr style={{ background: dark ? "#0f1117" : "#f1f5f9" }}>
                    {["Vehicle ID", "Driver", "City", "Speed", "Risk", "Lat", "Lng", "Status"].map((h) => (
                      <th key={h} style={{ textAlign: "left", padding: "8px 10px", color: sub, fontWeight: 600, borderBottom: `1px solid ${border}` }}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {cityVehicles.map((v, i) => (
                    <tr key={v.vehicleId || i} style={{
                      background: i % 2 === 0 ? (dark ? "#1e2535" : "#fff") : (dark ? "#161d2b" : "#f9fafb"),
                      borderBottom: `1px solid ${border}`
                    }}>
                      <td style={{ padding: "8px 10px", fontWeight: 700, color: text }}>{v.vehicleId}</td>
                      <td style={{ padding: "8px 10px", color: sub }}>{v.driverId || "—"}</td>
                      <td style={{ padding: "8px 10px" }}>
                        <span style={{ background: dark ? "#1e3a5f" : "#eff6ff", color: "#3b82f6", fontSize: 11, fontWeight: 600, padding: "2px 8px", borderRadius: 10 }}>
                          📍 {v.city || "—"}
                        </span>
                      </td>
                      <td style={{ padding: "8px 10px", color: (v.speed || 0) > 90 ? "#ef4444" : text, fontWeight: (v.speed || 0) > 90 ? 700 : 400 }}>
                        {v.speed != null ? `${v.speed} km/h` : "—"}
                      </td>
                      <td style={{ padding: "8px 10px" }}>
                        <span style={{
                          fontSize: 11, fontWeight: 700, padding: "2px 8px", borderRadius: 8,
                          background: (SEV_COLOR[v.riskLabel] || "#94a3b8") + "22",
                          color: SEV_COLOR[v.riskLabel] || "#94a3b8"
                        }}>
                          {v.riskLabel || "Low"}
                        </span>
                      </td>
                      <td style={{ padding: "8px 10px", color: sub }}>{v.lat != null ? Number(v.lat).toFixed(4) : "—"}</td>
                      <td style={{ padding: "8px 10px", color: sub }}>{v.lng != null ? Number(v.lng).toFixed(4) : "—"}</td>
                      <td style={{ padding: "8px 10px" }}>
                        <span style={{
                          fontSize: 11, padding: "2px 8px", borderRadius: 8,
                          background: v.status === "active" ? "#f0fdf4" : "#f8fafc",
                          color: v.status === "active" ? "#22c55e" : "#94a3b8"
                        }}>
                          {v.status || "active"}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* ── Leaflet Map ── */}
      <VehicleMap vehicles={vehicles} />

      {/* ── GPS Info Cards ── */}
      {vehicles.length > 0 && (
        <div style={{ display: "flex", gap: 12, margin: "16px 0", flexWrap: "wrap" }}>
          {vehicles.map((v) => (
            <div key={v.vehicleId} style={{ background: dark ? "#1e2535" : "#fff", padding: "10px 16px", borderRadius: 8, boxShadow: "0 1px 4px rgba(0,0,0,0.1)", minWidth: 180 }}>
              <div style={{ fontWeight: 700, marginBottom: 4, color: text }}>{v.vehicleId}</div>
              <div style={{ fontSize: 12, color: sub }}>📍 {v.lat?.toFixed(5)}, {v.lng?.toFixed(5)}</div>
              <div style={{ fontSize: 12, color: sub }}>🚗 {v.speed} km/h</div>
              <div style={{ fontSize: 12 }}>
                ⚠️ Risk:{" "}
                <span style={{ color: v.riskLabel === "High" ? "#ef4444" : v.riskLabel === "Medium" ? "#f59e0b" : "#22c55e", fontWeight: 600 }}>
                  {v.riskLabel || "N/A"}
                </span>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* ── Telemetry Table ── */}
      <h3 style={{ marginTop: 16, color: dark ? "#e2e8f0" : "#0b2545", fontSize: 16 }}>Recent Telemetry</h3>
      <div style={{ overflowX: "auto", borderRadius: 8, overflow: "hidden", boxShadow: dark ? "0 2px 12px rgba(0,0,0,0.4)" : "0 2px 8px rgba(0,0,0,0.07)" }}>
        <table width="100%" cellPadding="8" style={{ background: dark ? "#1e2535" : "#fff", borderCollapse: "collapse", fontSize: 13 }}>
          <thead style={{ background: dark ? "#0f1117" : "#0b2545", color: "#c2d8ff" }}>
            <tr>
              <th style={{ textAlign: "left", padding: "10px 12px" }}>Vehicle</th>
              <th style={{ textAlign: "left", padding: "10px 12px" }}>Driver</th>
              <th style={{ textAlign: "left", padding: "10px 12px" }}>Speed</th>
              <th style={{ textAlign: "left", padding: "10px 12px" }}>Latitude</th>
              <th style={{ textAlign: "left", padding: "10px 12px" }}>Longitude</th>
              <th style={{ textAlign: "left", padding: "10px 12px" }}>Brake</th>
              <th style={{ textAlign: "left", padding: "10px 12px" }}>Time</th>
            </tr>
          </thead>
          <tbody>
            {telemetry.slice(0, 20).map((item, i) => (
              <tr key={item._id || i} style={{ background: i % 2 === 0 ? (dark ? "#1e2535" : "#f9f9f9") : (dark ? "#161d2b" : "#fff"), borderBottom: `1px solid ${border}` }}>
                <td style={{ padding: "9px 12px", color: text, fontWeight: 600 }}>{item.vehicleId}</td>
                <td style={{ padding: "9px 12px", color: sub }}>{item.driverId}</td>
                <td style={{ padding: "9px 12px", color: item.speed > 90 ? "#ef4444" : text, fontWeight: item.speed > 90 ? 700 : 400 }}>{item.speed} km/h</td>
                <td style={{ padding: "9px 12px", color: sub }}>{item.lat?.toFixed(4)}</td>
                <td style={{ padding: "9px 12px", color: sub }}>{item.lng?.toFixed(4)}</td>
                <td style={{ padding: "9px 12px" }}>{item.brakeEvent ? "🔴 Yes" : "✅ No"}</td>
                <td style={{ padding: "9px 12px", color: sub }}>{new Date(item.timestamp).toLocaleTimeString()}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
