import { io } from "socket.io-client";
import { useEffect, useState } from "react";

export function useSocket() {
  const [events, setEvents] = useState({ telemetry: null, risk: null, alerts: [], routeConflict: null });

  useEffect(() => {
    const socket = io(import.meta.env.VITE_SOCKET_URL || "http://localhost:5000");

    socket.on("telemetry:new", (data) => setEvents((prev) => ({ ...prev, telemetry: data })));
    socket.on("risk:new", (data) => setEvents((prev) => ({ ...prev, risk: data })));
    socket.on("alerts:update", (data) => setEvents((prev) => ({ ...prev, alerts: data })));
    socket.on("route:conflict", (data) => setEvents((prev) => ({ ...prev, routeConflict: data })));

    return () => socket.disconnect();
  }, []);

  return events;
}
