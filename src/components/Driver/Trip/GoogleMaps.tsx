"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  GoogleMap,
  Marker,
  Polyline,
  DirectionsRenderer,
  useJsApiLoader,
} from "@react-google-maps/api";
import BouncingBall from "@/components/BounceXanimation";
import { useTripTracking, TrackingState } from "@/hooks/useTripTracking";

// Accept every shape the API returns: [lat,lng], {latitude,longitude}, {lat,lng},
// or an ARRAY of those (e.g. departureLatlong / arrivalDestination)
type RawCoord = any;

const toLatLng = (c?: RawCoord): google.maps.LatLngLiteral | null => {
  if (c === null || c === undefined) return null;
  if (Array.isArray(c)) {
    if (c.length && typeof c[0] === "object" && c[0] !== null) return toLatLng(c[0]);
    return { lat: Number(c[0]), lng: Number(c[1]) };
  }
  const lat = c.latitude ?? c.lat;
  const lng = c.longitude ?? c.lng;
  return { lat: Number(lat), lng: Number(lng) };
};

const isValid = (p: google.maps.LatLngLiteral | null): p is google.maps.LatLngLiteral =>
  !!p && Number.isFinite(p.lat) && Number.isFinite(p.lng) && !(p.lat === 0 && p.lng === 0);

interface MapComponentProps {
  busstop_latlong: RawCoord[];
  departure?: RawCoord;
  arrival?: RawCoord;
  arrivalName?: string;
  /** pass these two to turn on real GPS tracking */
  tripId?: string;
  tripStatus?: string; // "active" | "started" => live; anything else => recorded route only
}

/** Glide the marker between GPS pings instead of teleporting it. */
function useSmoothPosition(target: google.maps.LatLngLiteral | null, duration = 1000) {
  const [pos, setPos] = useState<google.maps.LatLngLiteral | null>(target);
  const posRef = useRef<google.maps.LatLngLiteral | null>(target);

  useEffect(() => {
    if (!target) {
      posRef.current = null;
      setPos(null);
      return;
    }
    const from = posRef.current;
    // first fix, or a big jump (reconnect after a long gap): snap, don't glide
    if (!from || Math.abs(from.lat - target.lat) + Math.abs(from.lng - target.lng) > 0.01) {
      posRef.current = target;
      setPos(target);
      return;
    }
    const start = performance.now();
    let raf = 0;
    const step = (t: number) => {
      const k = Math.min(1, (t - start) / duration);
      const p = {
        lat: from.lat + (target.lat - from.lat) * k,
        lng: from.lng + (target.lng - from.lng) * k,
      };
      posRef.current = p;
      setPos(p);
      if (k < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [target?.lat, target?.lng, duration]);

  return pos;
}

const STATE_UI: Record<TrackingState, { dot: string; text: string }> = {
  idle: { dot: "bg-gray-400", text: "Recorded route" },
  connecting: { dot: "bg-amber-500", text: "Connecting…" },
  waiting: { dot: "bg-amber-500", text: "Waiting for the driver's location…" },
  live: { dot: "bg-green-500", text: "Live" },
  stale: { dot: "bg-amber-500", text: "No recent update" },
  offline: { dot: "bg-red-500", text: "Connection lost — reconnecting…" },
};

const MapComponent = ({
  busstop_latlong,
  departure,
  arrival,
  arrivalName,
  tripId,
  tripStatus,
}: MapComponentProps) => {
  const [directionsResponse, setDirectionsResponse] =
    useState<google.maps.DirectionsResult | null>(null);
  const [follow, setFollow] = useState(true);
  const mapRef = useRef<google.maps.Map | null>(null);

  const { isLoaded } = useJsApiLoader({
    googleMapsApiKey: process.env.NEXT_PUBLIC_GOOGLE_MAPS_API || "",
    libraries: ["places"],
  });

  const isLive = tripStatus === "active" || tripStatus === "started";
  const { position, trail, state, secondsSinceUpdate } = useTripTracking(
    tripId,
    isLive
  );

  const target = position ? { lat: position.lat, lng: position.lng } : null;
  const smoothPos = useSmoothPosition(isLive ? target : null);

  // planned route (grey) — fetched once per trip
  useEffect(() => {
    if (!isLoaded) return;

    const originPt = toLatLng(departure);
    if (!isValid(originPt)) return;

    const stops = (busstop_latlong ?? []).map(toLatLng).filter(isValid);

    let destination: string | google.maps.LatLngLiteral | null = null;
    let waypointStops = stops;

    const arrivalCoord = toLatLng(arrival);
    if (isValid(arrivalCoord)) {
      destination = arrivalCoord;
    } else if (arrivalName && arrivalName.trim()) {
      destination = `${arrivalName.trim()}, Nigeria`;
    } else if (stops.length > 0) {
      destination = stops[stops.length - 1];
      waypointStops = stops.slice(0, -1);
    }
    if (!destination) return;

    new window.google.maps.DirectionsService().route(
      {
        origin: originPt,
        destination,
        waypoints: waypointStops.map((location) => ({ location, stopover: true })),
        travelMode: window.google.maps.TravelMode.DRIVING,
      },
      (result, status) => {
        if (status === "OK" && result) setDirectionsResponse(result);
        else console.error("Directions error:", status);
      }
    );
  }, [isLoaded, departure, arrival, arrivalName, busstop_latlong]);

  // keep the vehicle in view while "follow" is on
  useEffect(() => {
    if (follow && isLive && target && mapRef.current) {
      mapRef.current.panTo(target);
    }
  }, [target?.lat, target?.lng, follow, isLive]);

  const onLoad = useCallback((map: google.maps.Map) => {
    mapRef.current = map;
  }, []);

  if (!isLoaded) {
    return (
      <div className="relative h-[500px] w-full border rounded-md flex items-center justify-center gap-x-3 italic">
        Map loading <BouncingBall />
      </div>
    );
  }

  const origin = toLatLng(departure);
  const center = target ?? (isValid(origin) ? origin : null);
  if (!center) {
    return (
      <div className="h-[500px] w-full border rounded-md flex items-center justify-center">
        Loading trip location...
      </div>
    );
  }

  const trailPath = trail.map((p) => ({ lat: p.lat, lng: p.lng }));
  const ui = STATE_UI[state];
  const label =
    state === "live" && secondsSinceUpdate !== null
      ? `Live · updated ${secondsSinceUpdate}s ago`
      : state === "stale" && secondsSinceUpdate !== null
        ? `No update for ${secondsSinceUpdate}s`
        : state === "idle" && trailPath.length === 0
          ? "No GPS data recorded for this trip"
          : ui.text;

  const vehicleIcon: google.maps.Symbol = {
    path: window.google.maps.SymbolPath.FORWARD_CLOSED_ARROW,
    scale: 6,
    rotation: position?.heading ?? 0,
    fillColor: "#2563eb",
    fillOpacity: 1,
    strokeColor: "#ffffff",
    strokeWeight: 2,
  };

  return (
    <div className="relative" style={{ height: "500px", width: "100%" }}>
      <GoogleMap
        center={center}
        zoom={isLive && target ? 14 : 9}
        mapContainerStyle={{ height: "100%", width: "100%" }}
        onLoad={onLoad}
        onDragStart={() => setFollow(false)}
        options={{
          zoomControl: true,
          mapTypeControl: false,
          streetViewControl: false,
          fullscreenControl: true,
        }}
      >
        {/* planned route */}
        {directionsResponse && (
          <DirectionsRenderer
            directions={directionsResponse}
            options={{
              suppressMarkers: false,
              preserveViewport: true,
              polylineOptions: {
                strokeColor: "#9ca3af",
                strokeOpacity: 0.8,
                strokeWeight: 4,
              },
            }}
          />
        )}

        {/* where the vehicle has actually been */}
        {trailPath.length > 1 && (
          <Polyline
            path={trailPath}
            options={{ strokeColor: "#2563eb", strokeOpacity: 0.9, strokeWeight: 5 }}
          />
        )}

        {/* the vehicle */}
        {isLive && smoothPos && (
          <Marker position={smoothPos} icon={vehicleIcon} zIndex={1000} />
        )}

        {(busstop_latlong ?? [])
          .map(toLatLng)
          .filter(isValid)
          .map((pos, i) => (
            <Marker key={i} position={pos} />
          ))}
      </GoogleMap>

      {/* status badge */}
      <div className="absolute top-3 left-3 flex items-center gap-2 rounded-md bg-white/95 px-3 py-1.5 text-xs shadow border">
        <span
          className={`inline-block h-2 w-2 rounded-full ${ui.dot} ${
            state === "live" ? "animate-pulse" : ""
          }`}
        />
        <span>{label}</span>
      </div>

      {/* re-centre after the admin has dragged the map away */}
      {isLive && target && !follow && (
        <button
          type="button"
          onClick={() => {
            setFollow(true);
            mapRef.current?.panTo(target);
          }}
          className="absolute bottom-6 left-3 rounded-md bg-white px-3 py-1.5 text-xs shadow border hover:bg-gray-50"
        >
          Follow vehicle
        </button>
      )}
    </div>
  );
};

export default MapComponent;