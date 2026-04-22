import { BrowserRouter, Routes, Route } from "react-router-dom";
import { ThemeProvider } from "./ThemeContext";
import Navbar from "./components/common/Navbar";
import Dashboard from "./pages/Dashboard";
import Tracking from "./pages/Tracking";
import Analytics from "./pages/Analytics";
import Alerts from "./pages/Alerts";
import RouteAdvisor from "./pages/RouteAdvisor";

export default function App() {
  return (
    <ThemeProvider>
      <BrowserRouter>
        <Navbar />
        <Routes>
          <Route path="/" element={<Dashboard />} />
          <Route path="/tracking" element={<Tracking />} />
          <Route path="/analytics" element={<Analytics />} />
          <Route path="/alerts" element={<Alerts />} />
          <Route path="/routes" element={<RouteAdvisor />} />
        </Routes>
      </BrowserRouter>
    </ThemeProvider>
  );
}
