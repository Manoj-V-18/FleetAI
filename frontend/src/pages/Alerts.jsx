import { useEffect, useState } from "react";
import { fleetApi } from "../api/fleetApi";
import { useSocket } from "../hooks/useSocket";
import { useTheme } from "../ThemeContext";

const SEV_COLOR  = { High: "#ef4444", Medium: "#f59e0b", Low: "#22c55e" };
const SEV_BG     = { High: "#fef2f2", Medium: "#fffbeb", Low: "#f0fdf4" };
const TYPE_ICON = {
  OVERSPEED:      "🚀",
  HARSH_BRAKE:    "🛑",
  FATIGUE_RISK:   "😴",
  HIGH_RISK_TRIP: "⚠️",
  FUEL_DROP:      "⛽",
  IDLE_ENGINE:    "💤",
  NO_SIGNAL:      "📡",
};

export default function Alerts() {
  const { dark } = useTheme();
  const events   = useSocket();

  const [alerts,   setAlerts]   = useState([]);
  const [filter,   setFilter]   = useState("All");   // All | High | Medium | Low
  const [search,   setSearch]   = useState("");
  const [loading,  setLoading]  = useState(true);

  const bg   = dark ? "#1e2535" : "#fff";
  const text = dark ? "#e2e8f0" : "#1e293b";
  const sub  = dark ? "#64748b" : "#888";
  const border = dark ? "#1e2535" : "#f1f5f9";

  useEffect(() => {
    fleetApi.getAlerts()
      .then((res) => {
        // API returns { data, total, page } — extract the array
        const list = Array.isArray(res) ? res : (res?.data ?? []);
        setAlerts(list);
      })
      .catch(() => setAlerts([]))
      .finally(() => setLoading(false));
  }, []);

  // Real-time: replace full list from socket (already latest 20)
  useEffect(() => {
    if (events.alerts?.length) {
      setAlerts((prev) => {
        const existingIds = new Set(prev.map((a) => a._id));
        const fresh = events.alerts.filter((a) => !existingIds.has(a._id));
        if (!fresh.length) return prev;
        return [...fresh, ...prev].slice(0, 200);
      });
    }
  }, [events.alerts]);

  const filtered = alerts.filter((a) => {
    const matchSev    = filter === "All" || a.severity === filter;
    const matchSearch = !search ||
      a.type?.toLowerCase().includes(search.toLowerCase()) ||
      a.vehicleId?.toLowerCase().includes(search.toLowerCase()) ||
      a.driverId?.toLowerCase().includes(search.toLowerCase()) ||
      a.message?.toLowerCase().includes(search.toLowerCase());
    return matchSev && matchSearch;
  });

  const counts = {
    All:    alerts.length,
    High:   alerts.filter((a) => a.severity === "High").length,
    Medium: alerts.filter((a) => a.severity === "Medium").length,
    Low:    alerts.filter((a) => a.severity === "Low").length,
  };

  return (
    <div style={{ padding: "1rem 1.4rem", maxWidth: 1200, margin: "0 auto" }}>

      {/* Header */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 20 }}>
        <div>
          <h2 style={{ margin: 0, fontSize: 22, color: dark ? "#e2e8f0" : "#0b2545" }}>🔔 Alerts Center</h2>
          <div style={{ fontSize: 12, color: sub, marginTop: 2 }}>
            Live alerts · Auto-updates via socket · {alerts.length} total
          </div>
        </div>
        {/* Search */}
        <input
          placeholder="Search type, vehicle, driver..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          style={{
            padding: "8px 14px", borderRadius: 20, border: `1px solid ${dark ? "#334155" : "#d1d5db"}`,
            background: dark ? "#0f1117" : "#f9fafb", color: text, fontSize: 13, width: 240,
            outline: "none"
          }}
        />
      </div>

      {/* Severity filter tabs */}
      <div style={{ display: "flex", gap: 8, marginBottom: 16 }}>
        {["All", "High", "Medium", "Low"].map((sev) => (
          <button key={sev} onClick={() => setFilter(sev)} style={{
            padding: "6px 18px", borderRadius: 20, border: "none", cursor: "pointer",
            fontSize: 13, fontWeight: 600,
            background: filter === sev
              ? (sev === "All" ? "#3b82f6" : SEV_COLOR[sev])
              : (dark ? "#1e2535" : "#f1f5f9"),
            color: filter === sev ? "#fff" : (sev === "All" ? text : SEV_COLOR[sev]),
            boxShadow: filter === sev ? "0 2px 8px rgba(0,0,0,0.15)" : "none"
          }}>
            {sev === "All" ? "🔔" : sev === "High" ? "🔴" : sev === "Medium" ? "🟡" : "🟢"} {sev}
            <span style={{
              marginLeft: 6, fontSize: 11, background: "rgba(255,255,255,0.25)",
              borderRadius: 10, padding: "1px 6px"
            }}>{counts[sev]}</span>
          </button>
        ))}
      </div>

      {/* Table */}
      <div style={{ background: bg, borderRadius: 10, boxShadow: dark ? "0 2px 12px rgba(0,0,0,0.4)" : "0 2px 8px rgba(0,0,0,0.07)", overflow: "hidden" }}>
        <table width="100%" cellPadding="0" style={{ borderCollapse: "collapse", fontSize: 13 }}>
          <thead>
            <tr style={{ background: dark ? "#0f1117" : "#0b2545" }}>
              {["Type", "Severity", "Message", "Vehicle", "Driver", "Trip", "Time"].map((h) => (
                <th key={h} style={{
                  textAlign: "left", padding: "12px 14px",
                  color: dark ? "#94a3b8" : "#c2d8ff", fontWeight: 600, fontSize: 12,
                  borderBottom: `1px solid ${border}`
                }}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={7} style={{ textAlign: "center", padding: 40, color: sub }}>
                  ⏳ Loading alerts...
                </td>
              </tr>
            ) : filtered.length === 0 ? (
              <tr>
                <td colSpan={7} style={{ textAlign: "center", padding: 48, color: sub }}>
                  <div style={{ fontSize: 32, marginBottom: 8 }}>🔕</div>
                  <div style={{ fontWeight: 600, color: text, marginBottom: 4 }}>No alerts found</div>
                  <div style={{ fontSize: 12 }}>
                    {search || filter !== "All"
                      ? "Try clearing the search or filter"
                      : "Alerts will appear here as the simulator sends telemetry"}
                  </div>
                </td>
              </tr>
            ) : (
              filtered.map((a, i) => (
                <tr key={a._id || i} style={{
                  background: i % 2 === 0 ? (dark ? "#1e2535" : "#fff") : (dark ? "#161d2b" : "#f9fafb"),
                  borderBottom: `1px solid ${border}`,
                  transition: "background 0.15s"
                }}>
                  {/* Type */}
                  <td style={{ padding: "11px 14px" }}>
                    <span style={{ display: "flex", alignItems: "center", gap: 6 }}>
                      <span style={{ fontSize: 16 }}>{TYPE_ICON[a.type] || "📋"}</span>
                      <span style={{ fontWeight: 600, color: text }}>{a.type}</span>
                    </span>
                  </td>

                  {/* Severity badge */}
                  <td style={{ padding: "11px 14px" }}>
                    <span style={{
                      background: dark ? SEV_COLOR[a.severity] + "22" : SEV_BG[a.severity],
                      color: SEV_COLOR[a.severity],
                      fontWeight: 700, fontSize: 12,
                      padding: "3px 10px", borderRadius: 10,
                      border: `1px solid ${SEV_COLOR[a.severity]}44`
                    }}>
                      {a.severity === "High" ? "🔴" : a.severity === "Medium" ? "🟡" : "🟢"} {a.severity}
                    </span>
                  </td>

                  {/* Message */}
                  <td style={{ padding: "11px 14px", color: sub, maxWidth: 280 }}>
                    {a.message}
                  </td>

                  {/* Vehicle */}
                  <td style={{ padding: "11px 14px" }}>
                    <span style={{
                      background: dark ? "#1e3a5f" : "#eff6ff", color: "#3b82f6",
                      fontWeight: 600, fontSize: 12, padding: "2px 8px", borderRadius: 6
                    }}>
                      🚛 {a.vehicleId}
                    </span>
                  </td>

                  {/* Driver */}
                  <td style={{ padding: "11px 14px", color: text, fontSize: 12 }}>
                    👤 {a.driverId}
                  </td>

                  {/* Trip */}
                  <td style={{ padding: "11px 14px", color: sub, fontSize: 11 }}>
                    {a.tripId}
                  </td>

                  {/* Time */}
                  <td style={{ padding: "11px 14px", color: sub, fontSize: 11, whiteSpace: "nowrap" }}>
                    {a.createdAt ? new Date(a.createdAt).toLocaleString() : "—"}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {filtered.length > 0 && (
        <div style={{ fontSize: 12, color: sub, marginTop: 10, textAlign: "right" }}>
          Showing {filtered.length} of {alerts.length} alerts
        </div>
      )}
    </div>
  );
}
