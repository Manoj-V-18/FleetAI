import { Doughnut } from "react-chartjs-2";
import { Chart as ChartJS, ArcElement, Tooltip, Legend } from "chart.js";

ChartJS.register(ArcElement, Tooltip, Legend);

export default function AlertChart({ alerts, dark }) {
  const high   = alerts.filter((a) => a.severity === "High").length;
  const medium = alerts.filter((a) => a.severity === "Medium").length;
  const low    = alerts.filter((a) => a.severity === "Low").length;

  const data = {
    labels: ["High", "Medium", "Low"],
    datasets: [{
      data: [high, medium, low],
      backgroundColor: ["#ef4444", "#f59e0b", "#22c55e"],
      borderColor: dark ? "#1e2535" : "#fff",
      borderWidth: 3,
    }]
  };

  const options = {
    plugins: {
      legend: { labels: { color: dark ? "#94a3b8" : "#334155", padding: 16 } }
    },
    cutout: "65%"
  };

  return <Doughnut data={data} options={options} />;
}
