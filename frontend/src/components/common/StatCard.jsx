import { useTheme } from "../../ThemeContext";

export default function StatCard({ title, value, color = "#0b2545", icon = "" }) {
  const { dark } = useTheme();
  return (
    <div style={{
      background: dark ? "#1e2535" : "#fff",
      border: `1px solid ${color}`,
      borderLeft: `4px solid ${color}`,
      borderRadius: 10,
      padding: "1rem 1.2rem",
      minWidth: 160,
      flex: 1,
      boxShadow: dark ? "0 2px 8px rgba(0,0,0,0.4)" : "0 2px 8px rgba(0,0,0,0.07)",
      transition: "background 0.3s"
    }}>
      <div style={{ color: dark ? "#94a3b8" : "#556", fontSize: 13, marginBottom: 4 }}>{icon} {title}</div>
      <div style={{ color, fontSize: 28, fontWeight: 800 }}>{value}</div>
    </div>
  );
}
