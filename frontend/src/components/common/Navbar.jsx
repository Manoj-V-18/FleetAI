import { NavLink } from "react-router-dom";
import { useTheme } from "../../ThemeContext";

export default function Navbar() {
  const { dark, toggle } = useTheme();

  const linkStyle = ({ isActive }) => ({
    marginRight: "1.2rem",
    color: isActive ? "#ffffff" : "#c2d8ff",
    textDecoration: "none",
    fontWeight: isActive ? 700 : 500,
    fontSize: 15,
  });

  return (
    <nav style={{
      background: dark ? "#1a1f2e" : "#0b2545",
      padding: "0.9rem 1.4rem",
      marginBottom: "1rem",
      display: "flex",
      alignItems: "center",
      justifyContent: "space-between",
      boxShadow: "0 2px 8px rgba(0,0,0,0.3)"
    }}>
      <div style={{ display: "flex", alignItems: "center", gap: 4 }}>
        <span style={{ color: "#fff", fontWeight: 800, fontSize: 17, marginRight: 24 }}>🚛 SmartFleet</span>
        <NavLink style={linkStyle} to="/">Dashboard</NavLink>
        <NavLink style={linkStyle} to="/tracking">Tracking</NavLink>
        <NavLink style={linkStyle} to="/analytics">Analytics</NavLink>
        <NavLink style={linkStyle} to="/alerts">Alerts</NavLink>
        <NavLink style={linkStyle} to="/routes">Route Advisor</NavLink>
      </div>

      {/* Dark mode toggle */}
      <button onClick={toggle} style={{
        background: dark ? "#334155" : "#1e3a5f",
        color: "#fff",
        border: "none",
        borderRadius: 20,
        padding: "6px 16px",
        cursor: "pointer",
        fontSize: 14,
        display: "flex",
        alignItems: "center",
        gap: 6,
        transition: "background 0.2s"
      }}>
        {dark ? "☀️ Light" : "🌙 Dark"}
      </button>
    </nav>
  );
}
