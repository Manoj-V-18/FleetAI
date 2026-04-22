import { useEffect, useState } from "react";
import { fleetApi } from "../api/fleetApi";
import { useTheme } from "../ThemeContext";
import {
  Chart as ChartJS, CategoryScale, LinearScale, BarElement,
  PointElement, LineElement, ArcElement, RadialLinearScale,
  Tooltip, Legend, Filler
} from "chart.js";
import { Bar, Line, Doughnut, Radar } from "react-chartjs-2";

ChartJS.register(CategoryScale, LinearScale, BarElement, PointElement, LineElement, ArcElement, RadialLinearScale, Tooltip, Legend, Filler);

const TABS = ["Overview", "Risk Trends", "Alert Analysis", "Vehicle Stats"];

export default function Analytics() {
  const { dark } = useTheme();
  const [stats, setStats] = useState({ total: 0, high: 0, medium: 0, low: 0, avgScore: 0, alertTypes: {}, vehicleStats: [], risks: [], alerts: [] });
  const [tab, setTab] = useState("Overview");
  const [filter, setFilter] = useState("All");   // risk label filter
  const [loading, setLoading] = useState(true);

  const bg   = dark ? "#0f1117" : "#f3f6fb";
  const card = dark ? "#1e2535" : "#fff";
  const text = dark ? "#e2e8f0" : "#1e293b";
  const sub  = dark ? "#64748b" : "#888";
  const grid = dark ? "#1e2535" : "#f0f0f0";
  const tickColor = dark ? "#64748b" : "#888";

  useEffect(() => {
    setLoading(true);
    fleetApi.getAnalytics()
      .then(data => {
        console.log("Analytics data:", data);
        setStats(data);
      })
      .catch(err => {
        console.error("Analytics fetch error:", err);
      })
      .finally(() => setLoading(false));

    const interval = setInterval(() => {
      fleetApi.getAnalytics()
        .then(data => setStats(data))
        .catch(err => console.error("Analytics refresh error:", err));
    }, 10000);
    return () => clearInterval(interval);
  }, []);

  const chartOpts = (title = "") => ({
    responsive: true,
    plugins: {
      legend: { labels: { color: tickColor } },
      tooltip: { backgroundColor: dark ? "#1e2535" : "#fff", titleColor: text, bodyColor: sub, borderColor: dark ? "#334155" : "#e2e8f0", borderWidth: 1 },
    },
    scales: {
      x: { ticks: { color: tickColor }, grid: { color: grid } },
      y: { ticks: { color: tickColor }, grid: { color: grid } }
    }
  });

  // Filtered risks
  const filteredRisks = filter === "All" ? stats.risks : stats.risks.filter((r) => r.riskLabel === filter);

  // ── OVERVIEW CHARTS ──────────────────────────────────────────
  const donutData = {
    labels: ["High", "Medium", "Low"],
    datasets: [{ data: [stats.high, stats.medium, stats.low], backgroundColor: ["#ef4444", "#f59e0b", "#22c55e"], borderColor: card, borderWidth: 3 }]
  };

  const alertTypeData = {
    labels: Object.keys(stats.alertTypes),
    datasets: [{ label: "Count", data: Object.values(stats.alertTypes), backgroundColor: ["#ef4444","#f59e0b","#3b82f6","#8b5cf6","#06b6d4"], borderRadius: 6 }]
  };

  // ── RISK TREND CHART ─────────────────────────────────────────
  const trendData = {
    labels: filteredRisks.slice(0, 30).reverse().map((_, i) => `#${i + 1}`),
    datasets: [{
      label: "Risk Score",
      data: filteredRisks.slice(0, 30).reverse().map((r) => r.riskScore),
      borderColor: "#3b82f6",
      backgroundColor: "rgba(59,130,246,0.15)",
      tension: 0.4, fill: true, pointRadius: 4,
      pointBackgroundColor: filteredRisks.slice(0, 30).reverse().map((r) =>
        r.riskLabel === "High" ? "#ef4444" : r.riskLabel === "Medium" ? "#f59e0b" : "#22c55e"
      )
    }]
  };

  // ── SPEED vs RISK SCATTER (as bar) ───────────────────────────
  const speedRiskData = {
    labels: filteredRisks.slice(0, 20).map((r) => r.vehicleId),
    datasets: [
      { label: "Avg Speed", data: filteredRisks.slice(0, 20).map((r) => r.features?.avgSpeed?.toFixed(1) || 0), backgroundColor: "rgba(59,130,246,0.7)", borderRadius: 4 },
      { label: "Risk Score", data: filteredRisks.slice(0, 20).map((r) => r.riskScore?.toFixed(1) || 0), backgroundColor: "rgba(239,68,68,0.7)", borderRadius: 4 }
    ]
  };

  // ── RADAR: avg features ──────────────────────────────────────
  const avgFeature = (key) => {
    const vals = stats.risks.map((r) => r.features?.[key] || 0);
    return vals.length ? (vals.reduce((a, b) => a + b, 0) / vals.length).toFixed(1) : 0;
  };
  const radarData = {
    labels: ["Avg Speed", "Max Speed", "Harsh Braking", "Duration", "Location Risk"],
    datasets: [{
      label: "Fleet Average",
      data: [avgFeature("avgSpeed"), avgFeature("maxSpeed"), Number(avgFeature("harshBrakingCount")) * 10, avgFeature("durationMinutes") / 3, Number(avgFeature("locationRisk")) * 100],
      backgroundColor: "rgba(139,92,246,0.2)",
      borderColor: "#8b5cf6",
      pointBackgroundColor: "#8b5cf6",
    }]
  };

  // ── ALERT SEVERITY TREND ─────────────────────────────────────
  const alertSeverityData = {
    labels: ["High", "Medium", "Low"],
    datasets: [{
      label: "Alerts",
      data: [
        stats.alerts.filter((a) => a.severity === "High").length,
        stats.alerts.filter((a) => a.severity === "Medium").length,
        stats.alerts.filter((a) => a.severity === "Low").length,
      ],
      backgroundColor: ["#ef4444", "#f59e0b", "#22c55e"],
      borderRadius: 8,
    }]
  };

  const statBox = (label, value, color, icon) => (
    <div style={{ background: card, borderRadius: 10, padding: "14px 18px", flex: 1, minWidth: 130, borderLeft: `4px solid ${color}`, boxShadow: dark ? "0 2px 8px rgba(0,0,0,0.4)" : "0 2px 8px rgba(0,0,0,0.07)" }}>
      <div style={{ fontSize: 12, color: sub }}>{icon} {label}</div>
      <div style={{ fontSize: 26, fontWeight: 800, color }}>{value}</div>
    </div>
  );

  const tabBtn = (t) => (
    <button key={t} onClick={() => setTab(t)} style={{
      padding: "8px 18px", borderRadius: 20, border: "none", cursor: "pointer", fontSize: 13, fontWeight: 600,
      background: tab === t ? "#3b82f6" : dark ? "#1e2535" : "#e2e8f0",
      color: tab === t ? "#fff" : text,
      transition: "all 0.2s"
    }}>{t}</button>
  );

  const filterBtn = (f, color) => (
    <button key={f} onClick={() => setFilter(f)} style={{
      padding: "5px 14px", borderRadius: 16, border: `1px solid ${color}`, cursor: "pointer", fontSize: 12, fontWeight: 600,
      background: filter === f ? color : "transparent",
      color: filter === f ? "#fff" : color,
      transition: "all 0.2s"
    }}>{f}</button>
  );

  // Safe empty chart guard
  if (loading) return <div style={{ padding: "2rem", color: "#888", textAlign: "center", fontSize: 16 }}>⏳ Loading analytics...</div>;

  return (
    <div style={{ padding: "1rem 1.4rem", maxWidth: 1200, margin: "0 auto", background: bg, minHeight: "100vh" }}>

      {/* Header */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 20 }}>
        <div>
          <h2 style={{ margin: 0, color: text }}>📊 Analytics Center</h2>
          <div style={{ fontSize: 12, color: sub, marginTop: 2 }}>Auto-refreshes every 10s • {stats.total} records</div>
        </div>
        <div style={{ fontSize: 12, color: sub }}>Last updated: {new Date().toLocaleTimeString()}</div>
      </div>

      {/* Summary Stats */}
      <div style={{ display: "flex", gap: 12, marginBottom: 20, flexWrap: "wrap" }}>
        {statBox("Total Trips",    stats.total,    "#3b82f6", "📋")}
        {statBox("High Risk",      stats.high,     "#ef4444", "🔴")}
        {statBox("Medium Risk",    stats.medium,   "#f59e0b", "🟡")}
        {statBox("Low Risk",       stats.low,      "#22c55e", "🟢")}
        {statBox("Avg Risk Score", stats.avgScore, "#8b5cf6", "🎯")}
        {statBox("Total Alerts",   stats.alerts.length, "#06b6d4", "🔔")}
      </div>

      {/* Tabs */}
      <div style={{ display: "flex", gap: 8, marginBottom: 20, flexWrap: "wrap" }}>
        {TABS.map(tabBtn)}
      </div>

      {/* ── OVERVIEW TAB ── */}
      {tab === "Overview" && (
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
          <div style={{ background: card, borderRadius: 10, padding: 16 }}>
            <h4 style={{ margin: "0 0 12px", color: text }}>🍩 Risk Distribution</h4>
            <div style={{ maxWidth: 280, margin: "0 auto" }}>
              <Doughnut data={donutData} options={{ plugins: { legend: { labels: { color: tickColor } } }, cutout: "65%" }} />
            </div>
          </div>
          <div style={{ background: card, borderRadius: 10, padding: 16 }}>
            <h4 style={{ margin: "0 0 12px", color: text }}>🔔 Alert Type Breakdown</h4>
            <Bar data={alertTypeData} options={chartOpts()} />
          </div>
          <div style={{ background: card, borderRadius: 10, padding: 16 }}>
            <h4 style={{ margin: "0 0 12px", color: text }}>🕸️ Fleet Behavior Radar</h4>
            <Radar data={radarData} options={{ plugins: { legend: { labels: { color: tickColor } } }, scales: { r: { ticks: { color: tickColor, backdropColor: "transparent" }, grid: { color: grid }, pointLabels: { color: tickColor } } } }} />
          </div>
          <div style={{ background: card, borderRadius: 10, padding: 16 }}>
            <h4 style={{ margin: "0 0 12px", color: text }}>📊 Alert Severity</h4>
            <Bar data={alertSeverityData} options={chartOpts()} />
          </div>
        </div>
      )}

      {/* ── RISK TRENDS TAB ── */}
      {tab === "Risk Trends" && (
        <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          {/* Filter buttons */}
          <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
            <span style={{ fontSize: 13, color: sub }}>Filter:</span>
            {filterBtn("All", "#3b82f6")}
            {filterBtn("High", "#ef4444")}
            {filterBtn("Medium", "#f59e0b")}
            {filterBtn("Low", "#22c55e")}
            <span style={{ marginLeft: "auto", fontSize: 12, color: sub }}>{filteredRisks.length} records shown</span>
          </div>

          <div style={{ background: card, borderRadius: 10, padding: 16 }}>
            <h4 style={{ margin: "0 0 12px", color: text }}>📈 Risk Score Trend (last 30)</h4>
            <Line data={trendData} options={{ ...chartOpts(), plugins: { ...chartOpts().plugins, annotation: {} } }} />
          </div>

          <div style={{ background: card, borderRadius: 10, padding: 16 }}>
            <h4 style={{ margin: "0 0 12px", color: text }}>⚡ Speed vs Risk Score</h4>
            <Bar data={speedRiskData} options={chartOpts()} />
          </div>
        </div>
      )}

      {/* ── ALERT ANALYSIS TAB ── */}
      {tab === "Alert Analysis" && (
        <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
            <div style={{ background: card, borderRadius: 10, padding: 16 }}>
              <h4 style={{ margin: "0 0 12px", color: text }}>🔔 Alerts by Type</h4>
              <Bar data={alertTypeData} options={chartOpts()} />
            </div>
            <div style={{ background: card, borderRadius: 10, padding: 16 }}>
              <h4 style={{ margin: "0 0 12px", color: text }}>🎯 Severity Split</h4>
              <Doughnut data={{ labels: ["High","Medium","Low"], datasets: [{ data: [stats.alerts.filter(a=>a.severity==="High").length, stats.alerts.filter(a=>a.severity==="Medium").length, stats.alerts.filter(a=>a.severity==="Low").length], backgroundColor: ["#ef4444","#f59e0b","#22c55e"], borderColor: card, borderWidth: 3 }] }} options={{ plugins: { legend: { labels: { color: tickColor } } }, cutout: "60%" }} />
            </div>
          </div>

          {/* Alert table */}
          <div style={{ background: card, borderRadius: 10, padding: 16 }}>
            <h4 style={{ margin: "0 0 12px", color: text }}>📋 Recent Alerts Log</h4>
            <div style={{ overflowX: "auto" }}>
              <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
                <thead>
                  <tr style={{ background: dark ? "#0f1117" : "#f1f5f9" }}>
                    {["Type","Severity","Vehicle","Message","Time"].map((h) => (
                      <th key={h} style={{ padding: "10px 12px", textAlign: "left", color: sub, fontWeight: 600 }}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {stats.alerts.slice(0, 15).map((a, i) => (
                    <tr key={a._id || i} style={{ borderBottom: `1px solid ${dark ? "#1e2535" : "#f0f0f0"}` }}>
                      <td style={{ padding: "9px 12px", color: text, fontWeight: 600 }}>{a.type}</td>
                      <td style={{ padding: "9px 12px" }}>
                        <span style={{ background: a.severity==="High"?"#fef2f2":a.severity==="Medium"?"#fffbeb":"#f0fdf4", color: a.severity==="High"?"#ef4444":a.severity==="Medium"?"#f59e0b":"#22c55e", padding: "2px 10px", borderRadius: 10, fontSize: 11, fontWeight: 700 }}>{a.severity}</span>
                      </td>
                      <td style={{ padding: "9px 12px", color: sub }}>{a.vehicleId}</td>
                      <td style={{ padding: "9px 12px", color: sub }}>{a.message}</td>
                      <td style={{ padding: "9px 12px", color: sub }}>{new Date(a.createdAt).toLocaleTimeString()}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ── VEHICLE STATS TAB ── */}
      {tab === "Vehicle Stats" && (
        <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          <div style={{ background: card, borderRadius: 10, padding: 16 }}>
            <h4 style={{ margin: "0 0 12px", color: text }}>🚗 Average Risk Score by Vehicle</h4>
            <Bar
              data={{
                labels: stats.vehicleStats.map((v) => v.vehicleId),
                datasets: [{ label: "Avg Risk Score", data: stats.vehicleStats.map((v) => v.avgRisk), backgroundColor: stats.vehicleStats.map((v) => Number(v.avgRisk) >= 65 ? "#ef4444" : Number(v.avgRisk) >= 35 ? "#f59e0b" : "#22c55e"), borderRadius: 6 }]
              }}
              options={chartOpts()}
            />
          </div>

          {/* Vehicle leaderboard */}
          <div style={{ background: card, borderRadius: 10, padding: 16 }}>
            <h4 style={{ margin: "0 0 12px", color: text }}>🏆 Vehicle Risk Leaderboard</h4>
            {stats.vehicleStats.length === 0 ? (
              <div style={{ color: sub, fontSize: 13 }}>No data yet — start the simulator</div>
            ) : (
              stats.vehicleStats.map((v, i) => {
                const score = Number(v.avgRisk);
                const color = score >= 65 ? "#ef4444" : score >= 35 ? "#f59e0b" : "#22c55e";
                const pct = Math.min(score, 100);
                return (
                  <div key={v.vehicleId} style={{ marginBottom: 14 }}>
                    <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 4 }}>
                      <span style={{ fontWeight: 600, color: text, fontSize: 13 }}>#{i + 1} {v.vehicleId}</span>
                      <span style={{ fontSize: 12, color: sub }}>{v.trips} trips • <span style={{ color, fontWeight: 700 }}>{score} avg risk</span></span>
                    </div>
                    <div style={{ background: dark ? "#0f1117" : "#f1f5f9", borderRadius: 6, height: 10, overflow: "hidden" }}>
                      <div style={{ width: `${pct}%`, height: "100%", background: color, borderRadius: 6, transition: "width 0.6s ease" }} />
                    </div>
                  </div>
                );
              })
            )}
          </div>

          {/* Top high risk trips */}
          <div style={{ background: card, borderRadius: 10, padding: 16 }}>
            <h4 style={{ margin: "0 0 12px", color: text }}>🔴 Top High Risk Trips</h4>
            <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
              {stats.risks.filter((r) => r.riskLabel === "High").slice(0, 8).map((r, i) => (
                <div key={r._id || i} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", background: dark ? "#0f1117" : "#fef2f2", borderRadius: 8, padding: "10px 14px", borderLeft: "3px solid #ef4444" }}>
                  <div>
                    <span style={{ fontWeight: 700, color: text, fontSize: 13 }}>{r.tripId}</span>
                    <div style={{ fontSize: 11, color: sub }}>Vehicle: {r.vehicleId} • Driver: {r.driverId}</div>
                  </div>
                  <div style={{ textAlign: "right" }}>
                    <div style={{ fontWeight: 800, color: "#ef4444", fontSize: 18 }}>{r.riskScore?.toFixed(1)}</div>
                    <div style={{ fontSize: 10, color: sub }}>{new Date(r.createdAt).toLocaleTimeString()}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
