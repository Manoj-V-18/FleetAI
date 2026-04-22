import { useEffect, useRef } from "react";

// Pure Leaflet (no react-leaflet) — avoids all Vite/SSR compatibility issues
export default function VehicleMap({ vehicles = [] }) {
  const mapRef = useRef(null);
  const mapInstanceRef = useRef(null);
  const markersRef = useRef({});

  // Initialize map once
  useEffect(() => {
    if (mapInstanceRef.current) return;

    // Dynamically import leaflet to avoid SSR issues
    import("leaflet").then((L) => {
      import("leaflet/dist/leaflet.css");

      // Fix marker icons
      delete L.Icon.Default.prototype._getIconUrl;
      L.Icon.Default.mergeOptions({
        iconRetinaUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png",
        iconUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png",
        shadowUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png",
      });

      const map = L.map(mapRef.current).setView([13.0, 77.6], 12);
      L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
        attribution: "© OpenStreetMap",
      }).addTo(map);

      mapInstanceRef.current = { map, L };
    });

    return () => {
      if (mapInstanceRef.current) {
        mapInstanceRef.current.map.remove();
        mapInstanceRef.current = null;
        markersRef.current = {};
      }
    };
  }, []);

  // Update markers when vehicles change
  useEffect(() => {
    if (!mapInstanceRef.current || vehicles.length === 0) return;
    const { map, L } = mapInstanceRef.current;

    vehicles.forEach((v) => {
      if (!v.lat || !v.lng) return;
      const color = v.riskLabel === "High" ? "red" : v.riskLabel === "Medium" ? "orange" : "green";
      const icon = L.divIcon({
        className: "",
        html: `<div style="background:${color};width:16px;height:16px;border-radius:50%;border:2px solid #fff;box-shadow:0 0 6px rgba(0,0,0,0.4)"></div>`,
        iconSize: [16, 16],
        iconAnchor: [8, 8],
      });

      const popupHtml = `
        <b>${v.vehicleId}</b><br/>
        Driver: ${v.driverId}<br/>
        Speed: ${v.speed} km/h<br/>
        Risk: <span style="color:${color};font-weight:700">${v.riskLabel || "N/A"}</span><br/>
        ${v.lat?.toFixed(5)}, ${v.lng?.toFixed(5)}<br/>
        <small>${new Date(v.timestamp).toLocaleTimeString()}</small>
      `;

      if (markersRef.current[v.vehicleId]) {
        // Move existing marker
        markersRef.current[v.vehicleId].setLatLng([v.lat, v.lng]).setIcon(icon).setPopupContent(popupHtml);
      } else {
        // Create new marker
        const marker = L.marker([v.lat, v.lng], { icon }).addTo(map).bindPopup(popupHtml);
        markersRef.current[v.vehicleId] = marker;
      }
    });

    // Recenter on first vehicle
    map.setView([vehicles[0].lat, vehicles[0].lng], map.getZoom());
  }, [vehicles]);

  return <div ref={mapRef} style={{ height: "420px", width: "100%", borderRadius: "8px", zIndex: 0 }} />;
}
