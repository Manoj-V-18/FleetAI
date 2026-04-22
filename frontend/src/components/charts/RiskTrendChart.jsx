import { Bar } from "react-chartjs-2";
import { Chart as ChartJS, CategoryScale, LinearScale, BarElement, Tooltip, Legend } from "chart.js";

ChartJS.register(CategoryScale, LinearScale, BarElement, Tooltip, Legend);

export default function RiskTrendChart({ risks, dark }) {
  const recent = risks.slice(0, 15).reverse();
  const data = {
    labels: recent.map((_, i) => `#${i + 1}`),
    datasets: [{
      label: "Risk Score",
      data: recent.map((r) => r.riskScore),
      backgroundColor: recent.map((r) =>
        r.riskLabel === "High" ? "#ef4444" : r.riskLabel === "Medium" ? "#f59e0b" : "#22c55e"
      ),
      borderRadius: 4,
    }]
  };

  const options = {
    plugins: { legend: { labels: { color: dark ? "#94a3b8" : "#334155" } } },
    scales: {
      x: { ticks: { color: dark ? "#64748b" : "#888" }, grid: { color: dark ? "#1e2535" : "#f0f0f0" } },
      y: { min: 0, max: 100, ticks: { color: dark ? "#64748b" : "#888" }, grid: { color: dark ? "#1e2535" : "#f0f0f0" } }
    }
  };

  return <Bar data={data} options={options} />;
}
