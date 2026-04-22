import { useState, useEffect, useRef } from "react";
import { fleetApi } from "../api/fleetApi";
import RouteMap from "../components/charts/RouteMap";
import { useTheme } from "../ThemeContext";
import { useSocket } from "../hooks/useSocket";

const RISK_COLOR  = { Low: "#22c55e", Medium: "#f59e0b", High: "#ef4444" };
const CONF_COLOR  = (c) => c >= 0.75 ? "#22c55e" : c >= 0.5 ? "#f59e0b" : "#ef4444";
const CONFLICT_ICON = { physical: "🚧", logistical: "📦", digital: "📡" };

const DEFAULT_FORM = {
  vehicleId:      "VH-1001",
  driverId:       "DR-2001",
  tripId:         "",
  originLat:      "11.00",
  originLng:      "77.00",
  originLabel:    "Coimbatore Depot",
  destLat:        "11.08",
  destLng:        "77.06",
  destLabel:      "Coimbatore Delivery Zone",
  weatherRisk:    "0.2",
  deliveryWindow: "normal",
  vehicleType:    "truck"
};

export default function RouteAdvisor() {
  const { dark } = useTheme();
  const events   = useSocket();

  const [form,      setForm]      = useState(DEFAULT_FORM);
  const [result,    setResult]    = useState(null);
  const [history,   setHistory]   = useState([]);
  const [loading,   setLoading]   = useState(false);
  const [error,     setError]     = useState(null);
  const [activeTab, setActiveTab] = useState("analyze"); // "analyze" | "history"
  const [liveUpdate, setLiveUpdate] = useState(null); // timestamp of last live update
  const liveFlashRef = useRef(null);

  const bg   = dark ? "#1e2535" : "#fff";
  const text = dark ? "#e2e8f0" : "#1e293b";
  const sub  = dark ? "#64748b" : "#888";
  const card = { background: bg, borderRadius: 10, padding: 16, boxShadow: dark ? "0 2px 12px rgba(0,0,0,0.4)" : "0 2px 8px rgba(0,0,0,0.07)", marginBottom: 16 };

  // Live socket: route:conflict — update result if same vehicle, always update history
  useEffect(() => {
    if (!events.routeConflict) return;
    const rc = events.routeConflict;
    setHistory((prev) => {
      const exists = prev.find((r) => r._id && r._id === rc._id);
      return exists ? prev.map((r) => r._id === rc._id ? rc : r) : [rc, ...prev].slice(0, 50);
    });
    // Auto-update result panel if vehicleId matches current form
    if (rc.vehicleId === form.vehicleId) {
      setResult(rc);
      setLiveUpdate(new Date());
      clearTimeout(liveFlashRef.current);
      liveFlashRef.current = setTimeout(() => setLiveUpdate(null), 3000);
    }
  }, [events.routeConflict]); // eslint-disable-line

  // Live socket: telemetry:new — auto-populate form fields from live vehicle data
  useEffect(() => {
    if (!events.telemetry) return;
    const t = events.telemetry;
    setForm((prev) => ({
      ...prev,
      vehicleId: t.vehicleId || prev.vehicleId,
      driverId:  t.driverId  || prev.driverId,
      originLat: t.lat != null ? String(t.lat) : prev.originLat,
      originLng: t.lng != null ? String(t.lng) : prev.originLng,
    }));
  }, [events.telemetry]);

  // Load history on mount
  useEffect(() => {
    fleetApi.getRouteHistory().then(setHistory).catch(() => {});
  }, []);

  function handleChange(e) {
    setForm((f) => ({ ...f, [e.target.name]: e.target.value }));
  }

  async function handleAnalyze(e) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const payload = {
        vehicleId:      form.vehicleId,
        driverId:       form.driverId,
        tripId:         form.tripId || `TRIP-${Date.now()}`,
        origin:         { lat: parseFloat(form.originLat), lng: parseFloat(form.originLng), label: form.originLabel },
        destination:    { lat: parseFloat(form.destLat),   lng: parseFloat(form.destLng),   label: form.destLabel },
        weatherRisk:    parseFloat(form.weatherRisk),
        deliveryWindow: form.deliveryWindow,
        vehicleType:    form.vehicleType
      };
      const data = await fleetApi.analyzeRoute(payload);
      setResult(data);
      setHistory((prev) => [data, ...prev].slice(0, 50));
      setActiveTab("analyze");
    } catch (err) {
      setError(err.response?.data?.error || err.message);
    } finally {
      setLoading(false);
    }
  }

  async function dismissRoute(id) {
    try {
      await fleetApi.updateRouteStatus(id, "dismissed");
      setHistory((prev) => prev.map((r) => r._id === id ? { ...r, status: "dismissed" } : r));
    } catch {}
  }

  async function resolveRoute(id) {
    try {
      await fleetApi.updateRouteStatus(id, "resolved");
      setHistory((prev) => prev.map((r) => r._id === id ? { ...r, status: "resolved" } : r));
    } catch {}
  }

  const inputStyle = {
    width: "100%", padding: "7px 10px", borderRadius: 6, fontSize: 13,
    border: `1px solid ${dark ? "#334155" : "#d1d5db"}`,
    background: dark ? "#0f1117" : "#f9fafb", color: text, boxSizing: "border-box"
  };
  const labelStyle = { fontSize: 12, color: sub, marginBottom: 3, display: "block" };

  return (
    <div style={{ padding: "1rem 1.4rem", maxWidth: 1200, margin: "0 auto" }}>

      {/* Header */}
      <div style={{ marginBottom: 20 }}>
        <h2 style={{ margin: 0, fontSize: 22, color: dark ? "#e2e8f0" : "#0b2545" }}>
          🗺️ Conflict-Aware Route Advisor
        </h2>
        <div style={{ fontSize: 12, color: sub, marginTop: 2 }}>
          Detects physical, logistical & digital conflicts · Suggests optimal safe routes · Advisory only
        </div>
      </div>

      {/* Tabs */}
      <div style={{ display: "flex", gap: 8, marginBottom: 16 }}>
        {["analyze", "history"].map((tab) => (
          <button key={tab} onClick={() => setActiveTab(tab)} style={{
            padding: "7px 20px", borderRadius: 20, border: "none", cursor: "pointer", fontSize: 13, fontWeight: 600,
            background: activeTab === tab ? "#3b82f6" : dark ? "#1e2535" : "#f1f5f9",
            color: activeTab === tab ? "#fff" : text
          }}>
            {tab === "analyze" ? "🔍 Analyze Route" : `📋 History (${history.length})`}
          </button>
        ))}
      </div>

      {activeTab === "analyze" && (
        <div style={{ display: "grid", gridTemplateColumns: "300px 1fr", gap: 16, alignItems: "start" }}>

          {/* Form Panel */}
          <div>
            <div style={card}>
              <h4 style={{ margin: "0 0 14px", color: text, fontSize: 15 }}>Route Parameters</h4>
              <form onSubmit={handleAnalyze}>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10, marginBottom: 10 }}>
                  <div>
                    <label style={labelStyle}>Vehicle ID</label>
                    <input style={inputStyle} name="vehicleId" value={form.vehicleId} onChange={handleChange} required />
                  </div>
                  <div>
                    <label style={labelStyle}>Driver ID</label>
                    <input style={inputStyle} name="driverId" value={form.driverId} onChange={handleChange} />
                  </div>
                </div>

                <div style={{ marginBottom: 10 }}>
                  <label style={labelStyle}>Origin Label</label>
                  <input style={inputStyle} name="originLabel" value={form.originLabel} onChange={handleChange} />
                </div>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10, marginBottom: 10 }}>
                  <div>
                    <label style={labelStyle}>Origin Lat</label>
                    <input style={inputStyle} name="originLat" type="number" step="0.0001" value={form.originLat} onChange={handleChange} required />
                  </div>
                  <div>
                    <label style={labelStyle}>Origin Lng</label>
                    <input style={inputStyle} name="originLng" type="number" step="0.0001" value={form.originLng} onChange={handleChange} required />
                  </div>
                </div>

                <div style={{ marginBottom: 10 }}>
                  <label style={labelStyle}>Destination Label</label>
                  <input style={inputStyle} name="destLabel" value={form.destLabel} onChange={handleChange} />
                </div>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10, marginBottom: 10 }}>
                  <div>
                    <label style={labelStyle}>Dest Lat</label>
                    <input style={inputStyle} name="destLat" type="number" step="0.0001" value={form.destLat} onChange={handleChange} required />
                  </div>
                  <div>
                    <label style={labelStyle}>Dest Lng</label>
                    <input style={inputStyle} name="destLng" type="number" step="0.0001" value={form.destLng} onChange={handleChange} required />
                  </div>
                </div>

                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10, marginBottom: 10 }}>
                  <div>
                    <label style={labelStyle}>Weather Risk (0–1)</label>
                    <input style={inputStyle} name="weatherRisk" type="number" step="0.05" min="0" max="1" value={form.weatherRisk} onChange={handleChange} />
                  </div>
                  <div>
                    <label style={labelStyle}>Vehicle Type</label>
                    <select style={inputStyle} name="vehicleType" value={form.vehicleType} onChange={handleChange}>
                      <option value="truck">Truck</option>
                      <option value="van">Van</option>
                      <option value="bike">Bike</option>
                    </select>
                  </div>
                </div>

                <div style={{ marginBottom: 14 }}>
                  <label style={labelStyle}>Delivery Window</label>
                  <select style={inputStyle} name="deliveryWindow" value={form.deliveryWindow} onChange={handleChange}>
                    <option value="normal">Normal</option>
                    <option value="tight">Tight</option>
                    <option value="flexible">Flexible</option>
                  </select>
                </div>

                {error && (
                  <div style={{ background: "#fef2f2", color: "#ef4444", borderRadius: 6, padding: "8px 12px", fontSize: 12, marginBottom: 10 }}>
                    ⚠️ {error}
                  </div>
                )}

                <button type="submit" disabled={loading} style={{
                  width: "100%", padding: "10px", borderRadius: 8, border: "none",
                  background: loading ? "#94a3b8" : "#3b82f6", color: "#fff",
                  fontWeight: 700, fontSize: 14, cursor: loading ? "not-allowed" : "pointer"
                }}>
                  {loading ? "⏳ Analyzing..." : "🔍 Analyze & Suggest Route"}
                </button>
              </form>
            </div>

            {/* Guardrails notice */}
            <div style={{ ...card, background: dark ? "#1a1f2e" : "#f0f9ff", border: `1px solid ${dark ? "#1e3a5f" : "#bae6fd"}` }}>
              <div style={{ fontSize: 12, color: dark ? "#7dd3fc" : "#0369a1", lineHeight: 1.6 }}>
                <strong>⚠️ Advisory Notice</strong><br />
                Route suggestions are AI-assisted and advisory only. Dispatcher confirmation is required before rerouting.
                Confidence below 50% indicates limited data — human review is mandatory.
              </div>
            </div>
          </div>

          {/* Results Panel */}
          <div>
            {result ? (
              <>
                {/* Route Map */}
                <div style={card}>
                  <div style={{ fontSize: 13, fontWeight: 700, color: text, marginBottom: 8 }}>
                    🗺️ Suggested Safe Route —{" "}
                    <span style={{ color: RISK_COLOR[result.suggestedRoute?.riskLabel] }}>
                      {result.suggestedRoute?.riskLabel} Risk
                    </span>
                    {" "}· {result.suggestedRoute?.estimatedKm} km
                    {" "}· Confidence:{" "}
                    <span style={{ color: CONF_COLOR(result.suggestedRoute?.confidence) }}>
                      {(result.suggestedRoute?.confidence * 100).toFixed(0)}%
                    </span>
                    {liveUpdate && (
                      <span style={{ marginLeft: 10, fontSize: 11, background: "#22c55e", color: "#fff", borderRadius: 10, padding: "2px 8px", fontWeight: 700 }}>
                        ⚡ Live Updated {liveUpdate.toLocaleTimeString()}
                      </span>
                    )}
                  </div>
                  <RouteMap routeData={result} />
                </div>

                {/* Risk stat pills */}
                <div style={{ display: "flex", gap: 10, marginBottom: 16, flexWrap: "wrap" }}>
                  {[
                    { label: "Route Risk",   value: result.suggestedRoute?.riskLabel,                              color: RISK_COLOR[result.suggestedRoute?.riskLabel] },
                    { label: "Risk Score",   value: `${result.suggestedRoute?.totalRiskScore} / 100`,              color: RISK_COLOR[result.suggestedRoute?.riskLabel] },
                    { label: "Confidence",   value: `${(result.suggestedRoute?.confidence * 100).toFixed(0)}%`,    color: CONF_COLOR(result.suggestedRoute?.confidence) },
                    { label: "Distance",     value: `${result.suggestedRoute?.estimatedKm} km`,                    color: dark ? "#38bdf8" : "#3b82f6" },
                    { label: "Conflicts",    value: `${result.conflicts?.length || 0} found`,                      color: result.conflicts?.length ? "#ef4444" : "#22c55e" },
                  ].map((s) => (
                    <div key={s.label} style={{
                      background: dark ? "#0f1117" : "#f8faff", borderRadius: 8,
                      padding: "8px 14px", border: `1px solid ${s.color}44`
                    }}>
                      <div style={{ fontSize: 16, fontWeight: 800, color: s.color }}>{s.value}</div>
                      <div style={{ fontSize: 11, color: sub }}>{s.label}</div>
                    </div>
                  ))}
                </div>

                {/* Fallback warning */}
                {result.suggestedRoute?.fallback && (
                  <div style={{ ...card, background: dark ? "#2d1b00" : "#fffbeb", border: "1px solid #f59e0b", marginBottom: 16 }}>
                    <div style={{ fontSize: 12, color: "#f59e0b" }}>
                      ⚠️ <strong>Fallback mode:</strong> Insufficient telemetry history. Route is heuristic-based. Human dispatcher review is mandatory.
                    </div>
                  </div>
                )}

                {/* Conflicts + AI Reasoning side by side */}
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16, marginBottom: 16 }}>

                  {/* Conflicts */}
                  <div style={card}>
                    <h4 style={{ margin: "0 0 12px", color: text, fontSize: 14 }}>
                      🚨 Detected Conflicts ({result.conflicts?.length || 0})
                    </h4>
                    {result.conflicts?.length === 0 ? (
                      <div style={{ color: "#22c55e", fontSize: 13, padding: "8px 0" }}>✅ No conflicts detected on this route</div>
                    ) : (
                      <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                        {result.conflicts.map((c, i) => (
                          <div key={i} style={{
                            display: "flex", gap: 10, alignItems: "flex-start",
                            background: dark ? "#0f1117" : "#f8faff", borderRadius: 8, padding: "10px 12px",
                            borderLeft: `3px solid ${RISK_COLOR[c.severity]}`
                          }}>
                            <span style={{ fontSize: 18 }}>{CONFLICT_ICON[c.type]}</span>
                            <div style={{ flex: 1 }}>
                              <div style={{ fontWeight: 700, fontSize: 13, color: text }}>
                                {c.type.toUpperCase()} —{" "}
                                <span style={{ color: RISK_COLOR[c.severity] }}>{c.severity}</span>
                              </div>
                              <div style={{ fontSize: 12, color: sub, marginTop: 2 }}>{c.description}</div>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* AI Reasoning */}
                  <div style={{ ...card, background: dark ? "#1a1f2e" : "#f0f9ff", border: `1px solid ${dark ? "#1e3a5f" : "#bae6fd"}` }}>
                    <h4 style={{ margin: "0 0 10px", color: text, fontSize: 14 }}>🤖 AI Route Suggestion</h4>
                    <div style={{ fontSize: 13, color: dark ? "#7dd3fc" : "#0369a1", lineHeight: 1.8, marginBottom: 12 }}>
                      {result.suggestedRoute?.reasoning}
                    </div>
                    <div style={{ borderTop: `1px solid ${dark ? "#1e3a5f" : "#bae6fd"}`, paddingTop: 10 }}>
                      <div style={{ fontSize: 12, color: sub, marginBottom: 4 }}>Route: <strong style={{ color: text }}>{result.origin?.label} → {result.destination?.label}</strong></div>
                      <div style={{ fontSize: 12, color: sub, marginBottom: 4 }}>Vehicle: <strong style={{ color: text }}>{result.vehicleId}</strong> · Driver: <strong style={{ color: text }}>{result.driverId}</strong></div>
                      <div style={{ fontSize: 12, color: sub }}>Context: <strong style={{ color: text }}>{result.context?.vehicleType}</strong> · Window: <strong style={{ color: text }}>{result.context?.deliveryWindow}</strong> · Time: <strong style={{ color: text }}>{result.context?.timeOfDay}</strong></div>
                    </div>
                  </div>
                </div>

                {/* Waypoints table */}
                <div style={card}>
                  <h4 style={{ margin: "0 0 12px", color: text, fontSize: 14 }}>📍 Suggested Route Waypoints</h4>
                  <div style={{ overflowX: "auto" }}>
                    <table width="100%" cellPadding="7" style={{ borderCollapse: "collapse", fontSize: 12 }}>
                      <thead>
                        <tr style={{ background: dark ? "#0f1117" : "#f1f5f9" }}>
                          {["#", "Label", "Latitude", "Longitude", "Segment Risk", "Conflict Flags"].map((h) => (
                            <th key={h} style={{ textAlign: "left", color: sub, fontWeight: 600, padding: "8px 7px" }}>{h}</th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {result.suggestedRoute?.waypoints?.map((wp, i) => {
                          const rLabel = wp.segmentRisk > 0.65 ? "High" : wp.segmentRisk > 0.35 ? "Medium" : "Low";
                          return (
                            <tr key={i} style={{ borderBottom: `1px solid ${dark ? "#1e2535" : "#f1f5f9"}`, background: i % 2 === 0 ? (dark ? "#0f1117" : "#fafafa") : "transparent" }}>
                              <td style={{ color: sub }}>{i + 1}</td>
                              <td style={{ color: text, fontWeight: 600 }}>{wp.label}</td>
                              <td style={{ color: sub }}>{wp.lat?.toFixed(5)}</td>
                              <td style={{ color: sub }}>{wp.lng?.toFixed(5)}</td>
                              <td>
                                <span style={{
                                  background: RISK_COLOR[rLabel] + "22",
                                  color: RISK_COLOR[rLabel],
                                  fontWeight: 700, padding: "2px 8px", borderRadius: 8, fontSize: 11
                                }}>
                                  {(wp.segmentRisk * 100).toFixed(0)}% {rLabel}
                                </span>
                              </td>
                              <td style={{ color: sub, fontSize: 11 }}>
                                {wp.conflictFlags?.length ? wp.conflictFlags.map((f) => (
                                  <span key={f} style={{ background: "#fef2f2", color: "#ef4444", borderRadius: 4, padding: "1px 5px", marginRight: 3, fontSize: 10 }}>{f}</span>
                                )) : <span style={{ color: "#22c55e" }}>✓ clear</span>}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>
              </>
            ) : (
              <div style={{ ...card, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", height: 400, color: sub, fontSize: 14, gap: 10 }}>
                <span style={{ fontSize: 40 }}>🗺️</span>
                <div>Fill in the route parameters and click <strong style={{ color: text }}>"Analyze & Suggest Route"</strong> to begin.</div>
                <div style={{ fontSize: 12 }}>The AI will detect conflicts and suggest the safest route.</div>
              </div>
            )}
          </div>
        </div>
      )}

      {activeTab === "history" && (
        <div>
          {history.length === 0 ? (
            <div style={{ ...card, color: sub, fontSize: 14, textAlign: "center", padding: 40 }}>
              No route analysis history yet. Run an analysis first.
            </div>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
              {history.map((r, i) => (
                <div key={r._id || i} style={{ ...card, display: "grid", gridTemplateColumns: "1fr auto", gap: 12, alignItems: "start" }}>
                  <div>
                    <div style={{ display: "flex", gap: 10, alignItems: "center", marginBottom: 6 }}>
                      <span style={{ fontWeight: 700, color: text, fontSize: 14 }}>{r.vehicleId}</span>
                      <span style={{
                        fontSize: 11, fontWeight: 700, padding: "2px 8px", borderRadius: 10,
                        background: RISK_COLOR[r.suggestedRoute?.riskLabel] + "22",
                        color: RISK_COLOR[r.suggestedRoute?.riskLabel]
                      }}>
                        {r.suggestedRoute?.riskLabel || "N/A"}
                      </span>
                      <span style={{
                        fontSize: 11, padding: "2px 8px", borderRadius: 10,
                        background: r.status === "resolved" ? "#f0fdf4" : r.status === "dismissed" ? "#f8fafc" : "#eff6ff",
                        color: r.status === "resolved" ? "#22c55e" : r.status === "dismissed" ? "#94a3b8" : "#3b82f6"
                      }}>
                        {r.status || "active"}
                      </span>
                    </div>
                    <div style={{ fontSize: 12, color: sub }}>
                      {r.origin?.label} → {r.destination?.label} &nbsp;·&nbsp;
                      {r.conflicts?.length || 0} conflict(s) &nbsp;·&nbsp;
                      Score: {r.suggestedRoute?.totalRiskScore} &nbsp;·&nbsp;
                      Confidence: {((r.suggestedRoute?.confidence || 0) * 100).toFixed(0)}% &nbsp;·&nbsp;
                      {r.suggestedRoute?.estimatedKm} km
                    </div>
                    <div style={{ fontSize: 11, color: sub, marginTop: 4 }}>
                      {r.createdAt ? new Date(r.createdAt).toLocaleString() : "Just now"}
                    </div>
                  </div>
                  {r._id && r.status === "active" && (
                    <div style={{ display: "flex", gap: 6 }}>
                      <button onClick={() => resolveRoute(r._id)} style={{
                        padding: "5px 12px", borderRadius: 6, border: "none", cursor: "pointer",
                        background: "#22c55e", color: "#fff", fontSize: 12, fontWeight: 600
                      }}>✓ Resolve</button>
                      <button onClick={() => dismissRoute(r._id)} style={{
                        padding: "5px 12px", borderRadius: 6, border: "none", cursor: "pointer",
                        background: dark ? "#334155" : "#f1f5f9", color: sub, fontSize: 12
                      }}>✕ Dismiss</button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
