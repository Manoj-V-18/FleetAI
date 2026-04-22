import { useState, useEffect, useRef, useCallback } from "react";
import { fleetApi } from "../api/fleetApi";
import { useTheme } from "../ThemeContext";

const TRAFFIC_COLOR = { heavy: "#ef4444", moderate: "#f59e0b", light: "#22c55e", none: "#94a3b8" };
const TRAFFIC_LABEL = { heavy: "🔴 Heavy", moderate: "🟡 Moderate", light: "🟢 Light", none: "⚫ No Activity" };
const SEV_COLOR     = { High: "#ef4444", Medium: "#f59e0b", Low: "#22c55e" };
const TYPE_ICON     = { OVERSPEED: "🚀", HARSH_BRAKE: "🛑", FUEL_DROP: "⛽", IDLE_ENGINE: "💤", HIGH_RISK_TRIP: "⚠️", FATIGUE_RISK: "😴" };

export default function LocationSearch() {
  const { dark } = useTheme();
  const [query,       setQuery]       = useState("");
  const [suggestions, setSuggestions] = useState([]);
  const [results,     setResults]     = useState(null);
  const [loading,     setLoading]     = useState(false);
  const [error,       setError]       = useState(null);
  const [showSug,     setShowSug]     = useState(false);
  const [zones,       setZones]       = useState([]);
  const debounceRef = useRef(null);
  const inputRef    = useRef(null);

  const bg     = dark ? "#1e2535" : "#fff";
  const text   = dark ? "#e2e8f0" : "#1e293b";
  const sub    = dark ? "#64748b" : "#888";
  const border = dark ? "#334155" : "#e2e8f0";
  const card   = { background: bg, borderRadius: 10, padding: 16, boxShadow: dark ? "0 2px 12px rgba(0,0,0,0.4)" : "0 2px 8px rgba(0,0,0,0.07)", marginBottom: 16 };

  // Load all zones on mount for the quick-select chips
  useEffect(() => {
    fleetApi.listZones().then(setZones).catch(() => {});
  }, []);

  // Debounced autocomplete
  useEffect(() => {
    clearTimeout(debounceRef.current);
    if (query.trim().length < 2) { setSuggestions([]); return; }
    debounceRef.current = setTimeout(() => {
      fleetApi.locationSuggestions(query.trim())
        .then(setSuggestions)
        .catch(() => setSuggestions([]));
    }, 250);
  }, [query]);

  const doSearch = useCallback(async (q) => {
    const term = (q || query).trim();
    if (term.length < 2) return;
    setLoading(true);
    setError(null);
    setShowSug(false);
    setSuggestions([]);
    try {
      const data = await fleetApi.locationSearch(term);
      setResults(data);
    } catch (err) {
      setError(err.response?.data?.error || err.message);
    } finally {
      setLoading(false);
    }
  }, [query]);

  function handleKey(e) {
    if (e.key === "Enter") doSearch();
    if (e.key === "Escape") setShowSug(false);
  }

  function pickSuggestion(name) {
    setQuery(name);
    setShowSug(false);
    doSearch(name);
  }

  return (
    <div style={{ padding: "1rem 1.4rem", maxWidth: 1100, margin: "0 auto" }}>

      {/* Header */}
      <div style={{ marginBottom: 20 }}>
        <h2 style={{ margin: 0, fontSize: 22, color: dark ? "#e2e8f0" : "#0b2545" }}>
          📍 Location Search
        </h2>
        <div style={{ fontSize: 12, color: sub, marginTop: 2 }}>
          Search by city name · See fleet activity & traffic · Exact and partial match supported
        </div>
      </div>

      {/* Search bar */}
      <div style={{ position: "relative", marginBottom: 16 }}>
        <div style={{ display: "flex", gap: 8 }}>
          <div style={{ position: "relative", flex: 1 }}>
            <span style={{ position: "absolute", left: 14, top: "50%", transform: "translateY(-50%)", fontSize: 16 }}>🔍</span>
            <input
              ref={inputRef}
              value={query}
              onChange={(e) => { setQuery(e.target.value); setShowSug(true); }}
              onKeyDown={handleKey}
              onFocus={() => query.length >= 2 && setShowSug(true)}
              onBlur={() => setTimeout(() => setShowSug(false), 150)}
              placeholder='Search location — e.g. "Bangalore", "Coimbatore", "CBE"...'
              style={{
                width: "100%", padding: "12px 14px 12px 40px", borderRadius: 10, fontSize: 14,
                border: `2px solid ${dark ? "#334155" : "#d1d5db"}`,
                background: dark ? "#0f1117" : "#f9fafb", color: text,
                outline: "none", boxSizing: "border-box",
                transition: "border-color 0.2s"
              }}
            />
            {/* Autocomplete dropdown */}
            {showSug && suggestions.length > 0 && (
              <div style={{
                position: "absolute", top: "calc(100% + 4px)", left: 0, right: 0, zIndex: 100,
                background: bg, borderRadius: 8, boxShadow: "0 8px 24px rgba(0,0,0,0.15)",
                border: `1px solid ${border}`, overflow: "hidden"
              }}>
                {suggestions.map((s) => (
                  <div key={s.city} onMouseDown={() => pickSuggestion(s.displayName)}
                    style={{
                      padding: "10px 16px", cursor: "pointer", fontSize: 13,
                      borderBottom: `1px solid ${border}`,
                      display: "flex", justifyContent: "space-between", alignItems: "center"
                    }}
                    onMouseEnter={(e) => e.currentTarget.style.background = dark ? "#1a2030" : "#f0f9ff"}
                    onMouseLeave={(e) => e.currentTarget.style.background = "transparent"}
                  >
                    <span style={{ color: text, fontWeight: 600 }}>📍 {s.displayName}</span>
                    {s.aliases?.length > 0 && (
                      <span style={{ fontSize: 11, color: sub }}>{s.aliases.slice(0, 2).join(", ")}</span>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
          <button onClick={() => doSearch()} disabled={loading || query.trim().length < 2} style={{
            padding: "12px 24px", borderRadius: 10, border: "none", cursor: "pointer",
            background: loading || query.trim().length < 2 ? "#94a3b8" : "#3b82f6",
            color: "#fff", fontWeight: 700, fontSize: 14, whiteSpace: "nowrap"
          }}>
            {loading ? "⏳ Searching..." : "Search"}
          </button>
        </div>
      </div>

      {/* Quick-select zone chips */}
      {zones.length > 0 && !results && (
        <div style={{ marginBottom: 20 }}>
          <div style={{ fontSize: 12, color: sub, marginBottom: 8 }}>Quick search:</div>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            {zones.slice(0, 8).map((z) => (
              <button key={z.city || z.displayName} onClick={() => { setQuery(z.displayName); doSearch(z.displayName); }}
                style={{
                  padding: "5px 14px", borderRadius: 20, border: `1px solid ${border}`,
                  background: dark ? "#1a2030" : "#f0f9ff", color: dark ? "#7dd3fc" : "#3b82f6",
                  fontSize: 12, fontWeight: 600, cursor: "pointer"
                }}>
                📍 {z.displayName}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Error */}
      {error && (
        <div style={{ ...card, background: "#fef2f2", border: "1px solid #fecaca", color: "#ef4444", fontSize: 13 }}>
          ⚠️ {error}
        </div>
      )}

      {/* No results */}
      {results && results.results?.length === 0 && (
        <div style={{ ...card, textAlign: "center", padding: 40, color: sub }}>
          <div style={{ fontSize: 32, marginBottom: 8 }}>🗺️</div>
          <div style={{ fontWeight: 600, color: text, marginBottom: 4 }}>No locations found for "{results.query}"</div>
          <div style={{ fontSize: 12 }}>Try "Bangalore", "Chennai", "Coimbatore", or an alias like "BLR"</div>
        </div>
      )}

      {/* Results */}
      {results?.results?.map((r, i) => (
        <div key={r.zone.city || i}>

          {/* Zone header */}
          <div style={{ ...card, background: dark ? "#1a2030" : "#f0f9ff", border: `1px solid ${dark ? "#1e3a5f" : "#bae6fd"}` }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", flexWrap: "wrap", gap: 12 }}>
              <div>
                <div style={{ fontSize: 20, fontWeight: 800, color: dark ? "#38bdf8" : "#0369a1" }}>
                  📍 {r.zone.displayName}
                </div>
                <div style={{ fontSize: 12, color: sub, marginTop: 3 }}>
                  Centre: {r.zone.centerLat}°N, {r.zone.centerLng}°E
                  {r.zone.aliases?.length > 0 && ` · Also known as: ${r.zone.aliases.join(", ")}`}
                </div>
                <div style={{ fontSize: 11, color: sub, marginTop: 2 }}>
                  Bounds: [{r.zone.bounds?.minLat}, {r.zone.bounds?.maxLat}] lat · [{r.zone.bounds?.minLng}, {r.zone.bounds?.maxLng}] lng
                </div>
              </div>
              {/* Traffic badge */}
              <div style={{
                background: TRAFFIC_COLOR[r.activity.trafficLevel] + "22",
                border: `1px solid ${TRAFFIC_COLOR[r.activity.trafficLevel]}`,
                borderRadius: 20, padding: "6px 16px", fontSize: 13, fontWeight: 700,
                color: TRAFFIC_COLOR[r.activity.trafficLevel]
              }}>
                {TRAFFIC_LABEL[r.activity.trafficLevel]}
              </div>
            </div>
          </div>

          {/* Activity stat widgets */}
          <div style={{ display: "grid", gridTemplateColumns: "repeat(5, 1fr)", gap: 12, marginBottom: 16 }}>
            {[
              { icon: "🚛", label: "Active Vehicles", value: r.activity.vehicleCount, color: "#3b82f6" },
              { icon: "⚡", label: "Avg Speed",       value: `${r.activity.avgSpeed} km/h`, color: r.activity.avgSpeed > 80 ? "#ef4444" : r.activity.avgSpeed > 50 ? "#f59e0b" : "#22c55e" },
              { icon: "⚠️", label: "High Risk Zones", value: r.activity.highRiskCount, color: r.activity.highRiskCount > 0 ? "#ef4444" : "#22c55e" },
              { icon: "🔔", label: "Open Alerts",     value: r.activity.openAlerts,    color: r.activity.openAlerts > 0 ? "#f59e0b" : "#22c55e" },
              { icon: "📡", label: "Telemetry Pts",   value: r.activity.telemetryCount, color: "#8b5cf6" },
            ].map((s) => (
              <div key={s.label} style={{ ...card, marginBottom: 0, textAlign: "center", padding: "14px 8px" }}>
                <div style={{ fontSize: 22, marginBottom: 4 }}>{s.icon}</div>
                <div style={{ fontSize: 20, fontWeight: 800, color: s.color }}>{s.value}</div>
                <div style={{ fontSize: 11, color: sub, marginTop: 2 }}>{s.label}</div>
              </div>
            ))}
          </div>

          {/* Active vehicles list + recent alerts side by side */}
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16, marginBottom: 16 }}>

            {/* Active vehicles */}
            <div style={card}>
              <h4 style={{ margin: "0 0 12px", color: text, fontSize: 14 }}>🚛 Active Vehicles in Zone</h4>
              {r.activity.activeVehicles.length === 0 ? (
                <div style={{ color: sub, fontSize: 13 }}>No vehicles detected in last 10 minutes</div>
              ) : (
                <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
                  {r.activity.activeVehicles.map((v) => (
                    <span key={v} style={{
                      background: dark ? "#1e3a5f" : "#eff6ff", color: "#3b82f6",
                      fontWeight: 600, fontSize: 12, padding: "4px 12px", borderRadius: 20,
                      border: "1px solid #3b82f644"
                    }}>🚛 {v}</span>
                  ))}
                </div>
              )}
              {r.activity.lastActivity && (
                <div style={{ fontSize: 11, color: sub, marginTop: 10 }}>
                  Last activity: {new Date(r.activity.lastActivity).toLocaleString()}
                </div>
              )}
            </div>

            {/* Recent alerts */}
            <div style={card}>
              <h4 style={{ margin: "0 0 12px", color: text, fontSize: 14 }}>🔔 Recent Alerts in Zone</h4>
              {r.activity.recentAlerts.length === 0 ? (
                <div style={{ color: "#22c55e", fontSize: 13 }}>✅ No open alerts for vehicles in this zone</div>
              ) : (
                <div style={{ display: "flex", flexDirection: "column", gap: 7 }}>
                  {r.activity.recentAlerts.map((a, ai) => (
                    <div key={a._id || ai} style={{
                      display: "flex", gap: 8, alignItems: "center",
                      background: dark ? "#0f1117" : "#f8faff", borderRadius: 7, padding: "8px 10px",
                      borderLeft: `3px solid ${SEV_COLOR[a.severity] || "#94a3b8"}`
                    }}>
                      <span style={{ fontSize: 15 }}>{TYPE_ICON[a.type] || "📋"}</span>
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div style={{ fontWeight: 600, fontSize: 12, color: text }}>{a.type}</div>
                        <div style={{ fontSize: 11, color: sub, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{a.message}</div>
                      </div>
                      <span style={{
                        fontSize: 10, fontWeight: 700, padding: "2px 7px", borderRadius: 8,
                        background: (SEV_COLOR[a.severity] || "#94a3b8") + "22",
                        color: SEV_COLOR[a.severity] || "#94a3b8", whiteSpace: "nowrap"
                      }}>{a.severity}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Divider between multiple results */}
          {i < results.results.length - 1 && (
            <hr style={{ border: "none", borderTop: `1px solid ${border}`, margin: "8px 0 20px" }} />
          )}
        </div>
      ))}

      {/* Empty state */}
      {!results && !loading && !error && (
        <div style={{ ...card, textAlign: "center", padding: 60, color: sub }}>
          <div style={{ fontSize: 48, marginBottom: 12 }}>🗺️</div>
          <div style={{ fontWeight: 700, fontSize: 16, color: text, marginBottom: 6 }}>Search any city or location</div>
          <div style={{ fontSize: 13, maxWidth: 400, margin: "0 auto", lineHeight: 1.7 }}>
            Type a city name like <strong style={{ color: dark ? "#38bdf8" : "#3b82f6" }}>Bangalore</strong> or <strong style={{ color: dark ? "#38bdf8" : "#3b82f6" }}>Coimbatore</strong> to see fleet activity, traffic levels, active vehicles, and open alerts for that location.
          </div>
        </div>
      )}
    </div>
  );
}
