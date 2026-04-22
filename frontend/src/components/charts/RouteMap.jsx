import { useEffect, useRef } from "react";

const CONFLICT_COLOR = { physical: "#ef4444", logistical: "#f59e0b", digital: "#8b5cf6" };

export default function RouteMap({ routeData }) {
  const mapRef         = useRef(null);
  const mapInstanceRef = useRef(null);
  const layersRef      = useRef([]);

  useEffect(() => {
    if (mapInstanceRef.current) return;
    import("leaflet").then((L) => {
      import("leaflet/dist/leaflet.css");
      delete L.Icon.Default.prototype._getIconUrl;
      L.Icon.Default.mergeOptions({
        iconRetinaUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png",
        iconUrl:       "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png",
        shadowUrl:     "https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png"
      });
      const map = L.map(mapRef.current).setView([13.0, 77.6], 12);
      L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
        attribution: "© OpenStreetMap"
      }).addTo(map);
      mapInstanceRef.current = { map, L };
    });
    return () => {
      if (mapInstanceRef.current) {
        mapInstanceRef.current.map.remove();
        mapInstanceRef.current = null;
      }
    };
  }, []);

  useEffect(() => {
    if (!mapInstanceRef.current || !routeData) return;
    const { map, L } = mapInstanceRef.current;

    // Clear previous layers
    layersRef.current.forEach((l) => map.removeLayer(l));
    layersRef.current = [];

    const { suggestedRoute, conflicts = [], origin, destination } = routeData;
    if (!suggestedRoute?.waypoints?.length) return;

    const waypoints = suggestedRoute.waypoints;

    // ── Helper: is this waypoint near any conflict? ──────────────────────────
    function haversineKm(a, b) {
      const R = 6371;
      const dLat = ((b.lat - a.lat) * Math.PI) / 180;
      const dLng = ((b.lng - a.lng) * Math.PI) / 180;
      const h =
        Math.sin(dLat / 2) ** 2 +
        Math.cos((a.lat * Math.PI) / 180) *
          Math.cos((b.lat * Math.PI) / 180) *
          Math.sin(dLng / 2) ** 2;
      return R * 2 * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h));
    }

    function isConflictWaypoint(wp) {
      if (wp.conflictFlags?.length > 0) return true;
      return conflicts.some(
        (c) => c.lat && c.lng && haversineKm(wp, c) < 3.0
      );
    }

    // ── 1. Draw conflict zone red circles ────────────────────────────────────
    conflicts.forEach((c) => {
      if (!c.lat || !c.lng) return;
      const color = CONFLICT_COLOR[c.type] || "#ef4444";

      // Pulsing red circle radius
      const circle = L.circle([c.lat, c.lng], {
        radius: 600,
        color: "#ef4444",
        fillColor: "#ef4444",
        fillOpacity: 0.15,
        weight: 2,
        dashArray: "6 4"
      }).addTo(map);
      layersRef.current.push(circle);

      // Conflict icon marker
      const icon = L.divIcon({
        className: "",
        html: `<div style="
          background:${color};width:26px;height:26px;border-radius:50%;
          border:3px solid #fff;box-shadow:0 0 8px rgba(239,68,68,0.8);
          display:flex;align-items:center;justify-content:center;
          font-size:13px;font-weight:900;color:#fff">⚠</div>`,
        iconSize: [26, 26],
        iconAnchor: [13, 13]
      });
      const m = L.marker([c.lat, c.lng], { icon })
        .addTo(map)
        .bindPopup(`
          <div style="min-width:180px">
            <b style="color:#ef4444">⚠ ${c.type.toUpperCase()} CONFLICT</b><br/>
            <span style="font-size:12px">${c.description}</span><br/>
            <span style="color:${color};font-weight:700;font-size:12px">Severity: ${c.severity}</span>
          </div>`);
      layersRef.current.push(m);
    });

    // ── 2. Split waypoints into safe segments vs conflict segments ────────────
    // Build segment pairs [wpA, wpB] and tag each as conflict or safe
    const segmentGroups = []; // { latlngs: [[lat,lng],...], isConflict: bool }
    let currentGroup = { latlngs: [[waypoints[0].lat, waypoints[0].lng]], isConflict: isConflictWaypoint(waypoints[0]) };

    for (let i = 1; i < waypoints.length; i++) {
      const wp = waypoints[i];
      const conflict = isConflictWaypoint(wp);
      if (conflict === currentGroup.isConflict) {
        currentGroup.latlngs.push([wp.lat, wp.lng]);
      } else {
        // Bridge: repeat last point so lines connect
        currentGroup.latlngs.push([wp.lat, wp.lng]);
        segmentGroups.push(currentGroup);
        currentGroup = { latlngs: [[waypoints[i - 1].lat, waypoints[i - 1].lng], [wp.lat, wp.lng]], isConflict: conflict };
      }
    }
    segmentGroups.push(currentGroup);

    // ── 3. Draw safe route segments — yellow solid line ───────────────────────
    segmentGroups.forEach((seg) => {
      if (!seg.isConflict) {
        const line = L.polyline(seg.latlngs, {
          color: "#eab308",       // yellow
          weight: 6,
          opacity: 0.95,
          lineJoin: "round",
          lineCap: "round"
        }).addTo(map);
        // White outline for contrast
        const outline = L.polyline(seg.latlngs, {
          color: "#fff",
          weight: 10,
          opacity: 0.35,
          lineJoin: "round"
        }).addTo(map);
        layersRef.current.push(outline, line);
      }
    });

    // ── 4. Draw conflict segments — red dashed line ───────────────────────────
    segmentGroups.forEach((seg) => {
      if (seg.isConflict) {
        const outline = L.polyline(seg.latlngs, {
          color: "#fff",
          weight: 10,
          opacity: 0.3,
          lineJoin: "round"
        }).addTo(map);
        const line = L.polyline(seg.latlngs, {
          color: "#ef4444",       // red
          weight: 6,
          opacity: 0.95,
          dashArray: "10 7",
          lineJoin: "round",
          lineCap: "round"
        }).addTo(map);
        layersRef.current.push(outline, line);
      }
    });

    // ── 5. Waypoint markers ───────────────────────────────────────────────────
    waypoints.forEach((wp, i) => {
      const isOrigin = i === 0;
      const isDest   = i === waypoints.length - 1;
      const isEndpoint = isOrigin || isDest;
      const inConflict = isConflictWaypoint(wp);

      let bg, label;
      if (isOrigin)       { bg = "#3b82f6"; label = "A"; }
      else if (isDest)    { bg = "#8b5cf6"; label = "B"; }
      else if (inConflict){ bg = "#ef4444"; label = "!"; }
      else                { bg = "#eab308"; label = ""; }

      const size = isEndpoint ? 22 : 14;
      const icon = L.divIcon({
        className: "",
        html: `<div style="
          background:${bg};width:${size}px;height:${size}px;border-radius:50%;
          border:2px solid #fff;box-shadow:0 0 6px rgba(0,0,0,0.5);
          display:flex;align-items:center;justify-content:center;
          font-size:${isEndpoint ? 10 : 8}px;color:#fff;font-weight:900">${label}</div>`,
        iconSize: [size, size],
        iconAnchor: [size / 2, size / 2]
      });

      const riskPct = (wp.segmentRisk * 100).toFixed(0);
      const flags   = wp.conflictFlags?.length
        ? `<br/><span style="color:#ef4444">⚠ ${wp.conflictFlags.join(", ")}</span>`
        : '<br/><span style="color:#22c55e">✓ Clear</span>';

      L.marker([wp.lat, wp.lng], { icon })
        .addTo(map)
        .bindPopup(`
          <div style="min-width:150px">
            <b>${wp.label}</b><br/>
            Segment Risk: <b style="color:${inConflict ? "#ef4444" : "#eab308"}">${riskPct}%</b>
            ${flags}
          </div>`)
        .addTo(map);
      layersRef.current.push({ remove: () => {} }); // marker auto-added above
    });

    // ── 6. Map legend ─────────────────────────────────────────────────────────
    const legend = L.control({ position: "bottomright" });
    legend.onAdd = () => {
      const div = L.DomUtil.create("div");
      div.innerHTML = `
        <div style="background:#fff;padding:10px 14px;border-radius:8px;box-shadow:0 2px 8px rgba(0,0,0,0.2);font-size:12px;line-height:2">
          <div style="font-weight:700;margin-bottom:4px;color:#1e293b">Map Legend</div>
          <div><span style="display:inline-block;width:28px;height:4px;background:#eab308;border-radius:2px;vertical-align:middle;margin-right:6px"></span>Safe Route</div>
          <div><span style="display:inline-block;width:28px;height:4px;background:#ef4444;border-radius:2px;vertical-align:middle;margin-right:6px;border-top:2px dashed #ef4444"></span>Conflict Route</div>
          <div><span style="display:inline-block;width:12px;height:12px;background:#3b82f6;border-radius:50%;vertical-align:middle;margin-right:6px"></span>Origin (A)</div>
          <div><span style="display:inline-block;width:12px;height:12px;background:#8b5cf6;border-radius:50%;vertical-align:middle;margin-right:6px"></span>Destination (B)</div>
          <div><span style="display:inline-block;width:12px;height:12px;background:#ef4444;border-radius:50%;vertical-align:middle;margin-right:6px"></span>Conflict Zone ⚠</div>
        </div>`;
      return div;
    };
    legend.addTo(map);
    layersRef.current.push(legend);

    // ── 7. Fit bounds ─────────────────────────────────────────────────────────
    const allLatLngs = waypoints.map((wp) => [wp.lat, wp.lng]);
    map.fitBounds(L.latLngBounds(allLatLngs), { padding: [40, 40] });

  }, [routeData]);

  return <div ref={mapRef} style={{ height: 440, width: "100%", borderRadius: 8, zIndex: 0 }} />;
}
