import { useEffect, useState } from "react";
import { fleetApi } from "../api/fleetApi";
import StatCard from "../components/common/StatCard";
import SpeedChart from "../components/charts/SpeedChart";
import RiskTrendChart from "../components/charts/RiskTrendChart";
import AlertChart from "../components/charts/AlertChart";
import { useSocket } from "../hooks/useSocket";
import { useTheme } from "../ThemeContext";

export default function Dashboard() {
  const { dark } = useTheme();
  const [summary, setSummary] = useState({ activeAlerts: 0, latestTelemetry: [], latestRisk: null });
  const [risks, setRisks] = useState([]);
  const [alerts, setAlerts] = useState([]);
  const [time, setTime] = useState(new Date());
  const events = useSocket();

  // Live clock
  useEffect(() => {
    const t = setInterval(() => setTime(new Date()), 1000);
    return () => clearInterval(t);
  }, []);

  // Initial data load + poll every 10s
  useEffect(() => {
    function load() {
      Promise.all([fleetApi.getSummary(), fleetApi.getRisks(), fleetApi.getAlerts()])
        .then(([s, r, a]) => {
          setSummary(s);
          setRisks(r);
          // getAlerts returns { data, total, page } — extract array
          const alertList = Array.isArray(a) ? a : (a?.data ?? []);
          setAlerts(alertList);
          setSummary((prev) => ({ ...prev, activeAlerts: alertList.length }));
        })
        .catch(() => {});
    }
    load();
    const interval = setInterval(load, 10000);
    return () => clearInterval(interval);
  }, []);

  // Real-time socket updates
  useEffect(() => {
    if (events.risk) {
      setRisks((prev) => [events.risk, ...prev].slice(0, 100));
      setSummary((prev) => ({ ...prev, latestRisk: events.risk }));
    }
    if (events.alerts?.length) {
      setAlerts((prev) => {
        const existingIds = new Set(prev.map((a) => a._id));
        const fresh = events.alerts.filter((a) => !existingIds.has(a._id));
        const merged = [...fresh, ...prev].slice(0, 200);
        setSummary((s) => ({ ...s, activeAlerts: merged.length }));
        return merged;
      });
    }
  }, [events]);

  const card = (bg) => ({
    background: dark ? "#1e2535" : bg,
    borderRadius: 10,
    padding: 16,
    boxShadow: dark ? "0 2px 12px rgba(0,0,0,0.4)" : "0 2px 8px rgba(0,0,0,0.07)",
    transition: "background 0.3s"
  });

  const latestRiskLabel = summary.latestRisk?.riskLabel;
  const riskColor = latestRiskLabel === "High" ? "#ef4444" : latestRiskLabel === "Medium" ? "#f59e0b" : "#22c55e";

  return (
    <div style={{ padding: "1rem 1.4rem", maxWidth: 1200, margin: "0 auto" }}>

      {/* Header */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 20 }}>
        <div>
          <h2 style={{ margin: 0, fontSize: 22, color: dark ? "#e2e8f0" : "#0b2545" }}>
            🚛 Fleet Dashboard
          </h2>
          <div style={{ fontSize: 12, color: dark ? "#64748b" : "#888", marginTop: 2 }}>
            Real-time monitoring • Auto-refresh every 10s
          </div>
        </div>
        <div style={{ textAlign: "right" }}>
          <div style={{ fontSize: 20, fontWeight: 700, color: dark ? "#38bdf8" : "#0b2545" }}>
            {time.toLocaleTimeString()}
          </div>
          <div style={{ fontSize: 12, color: dark ? "#64748b" : "#888" }}>
            {time.toLocaleDateString(undefined, { weekday: "long", year: "numeric", month: "short", day: "numeric" })}
          </div>
        </div>
      </div>

      {/* Stat Cards */}
      <div style={{ display: "flex", gap: 14, marginBottom: 20, flexWrap: "wrap" }}>
        <StatCard icon="🚨" title="Open Alerts"    value={summary.activeAlerts || 0}                          color="#ef4444" />
        <StatCard icon="⚠️" title="Latest Risk Score" value={summary.latestRisk?.riskScore?.toFixed(1) ?? "N/A"} color={riskColor} />
        <StatCard icon="🚗" title="Vehicles Online"  value={summary.latestTelemetry?.length || 0}               color="#3b82f6" />
        <StatCard icon="📊" title="Total Risk Records" value={risks.length}                                      color="#8b5cf6" />
      </div>

      {/* Risk label badge */}
      {latestRiskLabel && (
        <div style={{ marginBottom: 16 }}>
          <span style={{
            background: riskColor, color: "#fff", borderRadius: 20,
            padding: "4px 14px", fontSize: 13, fontWeight: 700
          }}>
            Latest Trip Risk: {latestRiskLabel}
          </span>
        </div>
      )}

      {/* Charts Grid */}
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16, marginBottom: 16 }}>
        <div style={card("#fff")}>
          <h4 style={{ margin: "0 0 10px", color: dark ? "#94a3b8" : "#334155" }}>📈 Speed Trend</h4>
          <SpeedChart telemetry={summary.latestTelemetry || []} dark={dark} />
        </div>
        <div style={card("#fff")}>
          <h4 style={{ margin: "0 0 10px", color: dark ? "#94a3b8" : "#334155" }}>🎯 Risk Score Trend</h4>
          <RiskTrendChart risks={risks} dark={dark} />
        </div>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "360px 1fr", gap: 16 }}>
        <div style={card("#fff")}>
          <h4 style={{ margin: "0 0 10px", color: dark ? "#94a3b8" : "#334155" }}>🔔 Alerts by Severity</h4>
          <AlertChart alerts={alerts} dark={dark} />
        </div>

        {/* Recent alerts list */}
        <div style={card("#fff")}>
          <h4 style={{ margin: "0 0 10px", color: dark ? "#94a3b8" : "#334155" }}>🕒 Recent Alerts</h4>
          {alerts.length === 0 ? (
            <div style={{ color: dark ? "#475569" : "#aaa", fontSize: 13 }}>No alerts yet</div>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
              {alerts.slice(0, 6).map((a, i) => (
                <div key={a._id || i} style={{
                  display: "flex", justifyContent: "space-between", alignItems: "center",
                  background: dark ? "#0f1117" : "#f8faff",
                  borderRadius: 8, padding: "8px 12px",
                  borderLeft: `3px solid ${a.severity === "High" ? "#ef4444" : a.severity === "Medium" ? "#f59e0b" : "#22c55e"}`
                }}>
                  <div>
                    <span style={{ fontWeight: 600, fontSize: 13, color: dark ? "#e2e8f0" : "#1e293b" }}>{a.type}</span>
                    <div style={{ fontSize: 11, color: dark ? "#64748b" : "#888" }}>{a.message}</div>
                  </div>
                  <span style={{
                    fontSize: 11, fontWeight: 700, padding: "2px 8px", borderRadius: 10,
                    background: a.severity === "High" ? "#fef2f2" : a.severity === "Medium" ? "#fffbeb" : "#f0fdf4",
                    color: a.severity === "High" ? "#ef4444" : a.severity === "Medium" ? "#f59e0b" : "#22c55e"
                  }}>{a.severity}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
