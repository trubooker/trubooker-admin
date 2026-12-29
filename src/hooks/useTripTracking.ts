"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { io, Socket } from "socket.io-client";
import fetchToken from "@/lib/auth";

export interface TrackPoint {
  lat: number;
  lng: number;
  heading?: number | null;
  speed?: number | null;
  at: string;
}

export type TrackingState =
  | "idle" // tracking disabled (trip not in progress)
  | "connecting"
  | "waiting" // connected, no location received yet
  | "live" // receiving pings
  | "stale" // connected, but no ping for STALE_AFTER_MS
  | "offline"; // socket disconnected / cannot connect

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "";
const STALE_AFTER_MS = 30_000;
const MAX_TRAIL_POINTS = 1_000;

// socket.io needs the ORIGIN only; the namespace is added separately
const wsOrigin = (() => {
  try {
    return new URL(API_URL).origin;
  } catch {
    return API_URL;
  }
})();

const getToken = async (): Promise<string | null> => {
  try {
    const res = await fetchToken();
    return res?.data?.token ?? null;
  } catch {
    return null;
  }
};

async function apiGet<T>(path: string): Promise<T | null> {
  const token = await getToken();
  if (!token) return null;
  const res = await fetch(`${API_URL}${path}`, {
    headers: { Authorization: `Bearer ${token}`, Accept: "application/json" },
  });
  if (!res.ok) return null;
  const body = await res.json();
  return (body?.result ?? null) as T | null;
}

const toPoint = (p: any): TrackPoint | null => {
  const lat = Number(p?.lat);
  const lng = Number(p?.lng);
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;
  return { lat, lng, heading: p?.heading ?? null, speed: p?.speed ?? null, at: p?.at };
};

/**
 * Live GPS tracking for one trip (admin side).
 *  1. loads the last known position + history over REST (so the map isn't empty)
 *  2. joins the trip room on the /rides socket namespace for live pings
 *  3. re-joins automatically after reconnects / token refresh
 *
 * @param live  true while the trip is in progress (active/started). When false,
 *              only the recorded track is loaded (route replay for finished trips).
 */
export function useTripTracking(tripId?: string, live = false) {
  const [position, setPosition] = useState<TrackPoint | null>(null);
  const [trail, setTrail] = useState<TrackPoint[]>([]);
  const [state, setState] = useState<TrackingState>("idle");
  const [now, setNow] = useState(() => Date.now());
  const lastPingAt = useRef<number>(0);
  const socketRef = useRef<Socket | null>(null);

  const pushPoint = useCallback((pt: TrackPoint) => {
    lastPingAt.current = Date.now();
    setPosition(pt);
    setTrail((prev) => {
      const last = prev[prev.length - 1];
      if (last && last.lat === pt.lat && last.lng === pt.lng) return prev;
      const next = [...prev, pt];
      return next.length > MAX_TRAIL_POINTS ? next.slice(-MAX_TRAIL_POINTS) : next;
    });
    setState("live");
  }, []);

  // 1) initial snapshot + history over REST
  useEffect(() => {
    if (!tripId) return;
    let cancelled = false;
    setPosition(null);
    setTrail([]);

    (async () => {
      const [current, track] = await Promise.all([
        apiGet<any>(`/v1/admin/trips/${tripId}/location`),
        apiGet<any[]>(`/v1/admin/trips/${tripId}/track`),
      ]);
      if (cancelled) return;

      const history = (track ?? []).map(toPoint).filter(Boolean) as TrackPoint[];
      // merge with any live pings that arrived while the history was loading
      setTrail((prev) => {
        const lastHist = history[history.length - 1];
        const lastHistAt = lastHist?.at ? new Date(lastHist.at).getTime() : 0;
        const newer = prev.filter((p) => p.at && new Date(p.at).getTime() > lastHistAt);
        return [...history, ...newer].slice(-MAX_TRAIL_POINTS);
      });

      const last = toPoint(current) ?? history[history.length - 1] ?? null;
      if (last) {
        setPosition(last);
        const t = last.at ? new Date(last.at).getTime() : 0;
        lastPingAt.current = t || 0;
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [tripId]);

  // 2) live socket
  useEffect(() => {
    if (!tripId || !live) {
      setState("idle");
      return;
    }

    let disposed = false;
    setState("connecting");

    const socket: Socket = io(`${wsOrigin}/rides`, {
      transports: ["websocket"],
      autoConnect: false,
      reconnection: true,
      reconnectionDelay: 1_000,
      reconnectionDelayMax: 10_000,
      // callback form => a FRESH token on every (re)connect attempt
      auth: (cb) => {
        getToken().then((token) => cb({ token }));
      },
    });
    socketRef.current = socket;

    const join = () => socket.emit("admin:track_trip", { tripId });

    socket.on("connect", () => {
      if (disposed) return;
      setState(lastPingAt.current ? "stale" : "waiting");
      join(); // runs again after every reconnect
    });

    socket.on("location:update", (raw: any) => {
      if (raw?.tripId && raw.tripId !== tripId) return;
      const pt = toPoint(raw);
      if (pt) pushPoint(pt);
    });

    socket.on("disconnect", () => !disposed && setState("offline"));
    socket.on("connect_error", () => !disposed && setState("offline"));

    socket.connect();

    return () => {
      disposed = true;
      if (socket.connected) socket.emit("admin:untrack_trip", { tripId });
      socket.removeAllListeners();
      socket.disconnect();
      socketRef.current = null;
    };
  }, [tripId, live, pushPoint]);

  // 3) tick so "last updated Xs ago" and stale detection stay accurate
  useEffect(() => {
    if (!live) return;
    const t = setInterval(() => setNow(Date.now()), 1_000);
    return () => clearInterval(t);
  }, [live]);

  const secondsSinceUpdate = lastPingAt.current
    ? Math.max(0, Math.round((now - lastPingAt.current) / 1000))
    : null;

  const effectiveState: TrackingState =
    state === "live" && secondsSinceUpdate !== null && secondsSinceUpdate * 1000 > STALE_AFTER_MS
      ? "stale"
      : state;

  return { position, trail, state: effectiveState, secondsSinceUpdate };
}