import { Line } from "react-chartjs-2";
import { Chart as ChartJS, CategoryScale, LinearScale, PointElement, LineElement, Tooltip, Legend } from "chart.js";

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, Tooltip, Legend);

export default function SpeedChart({ telemetry, dark }) {
  const data = {
    labels: telemetry.map((t) => new Date(t.timestamp).toLocaleTimeString()),
    datasets: [{
      label: "Speed (km/h)",
      data: telemetry.map((t) => t.speed),
      borderColor: "#3b82f6",
      backgroundColor: "rgba(59,130,246,0.15)",
      tension: 0.4,
      pointRadius: 3,
      fill: true,
    }]
  };

  const options = {
    plugins: { legend: { labels: { color: dark ? "#94a3b8" : "#334155" } } },
    scales: {
      x: { ticks: { color: dark ? "#64748b" : "#888", maxTicksLimit: 6 }, grid: { color: dark ? "#1e2535" : "#f0f0f0" } },
      y: { ticks: { color: dark ? "#64748b" : "#888" }, grid: { color: dark ? "#1e2535" : "#f0f0f0" } }
    }
  };

  return <Line data={data} options={options} />;
}
