import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import {
  AdvancedMarker,
  APIProvider,
  Map as GoogleMap,
  Pin,
  useMap,
  useMapsLibrary,
  type MapMouseEvent,
} from '@vis.gl/react-google-maps';
import { LocateFixed, MapPin, RotateCcw, Save, Trash2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useSystem } from '../context/SystemContext';
import type { OutdoorActivityType } from '../types/system';
import { ACTIVITY_LABELS } from '../utils/format';

export interface LatLngPoint {
  lat: number;
  lng: number;
}

export interface SavedOutdoorRoute {
  id: number | string;
  title: string;
  activity: string;
  distanceKm: number;
  waypoints: LatLngPoint[];
  createdAt: string;
}

const LOCAL_ROUTES_KEY = 'system9904_saved_routes_v1';
const DEFAULT_CENTER: LatLngPoint = { lat: 37.7749, lng: -122.4194 };

function haversineKm(a: LatLngPoint, b: LatLngPoint): number {
  const R = 6371;
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const lat1 = toRad(a.lat);
  const lat2 = toRad(b.lat);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

function totalRouteDistanceKm(points: LatLngPoint[]): number {
  if (points.length < 2) return 0;
  let total = 0;
  for (let i = 1; i < points.length; i += 1) {
    total += haversineKm(points[i - 1], points[i]);
  }
  return Number(total.toFixed(2));
}

function RoutePolylineOverlay({ waypoints }: { waypoints: LatLngPoint[] }) {
  const map = useMap();
  const mapsLib = useMapsLibrary('maps');

  useEffect(() => {
    if (!map || !mapsLib || waypoints.length < 2) return;

    const polyline = new mapsLib.Polyline({
      path: waypoints,
      geodesic: true,
      strokeColor: '#38bdf8',
      strokeOpacity: 0.9,
      strokeWeight: 4,
      map,
    });

    return () => {
      polyline.setMap(null);
    };
  }, [map, mapsLib, waypoints]);

  return null;
}

function MapCameraController({ target }: { target: LatLngPoint | null }) {
  const map = useMap();

  useEffect(() => {
    if (!map || !target) return;
    map.panTo(target);
    map.setZoom(14);
  }, [map, target]);

  return null;
}

interface OutdoorRouteMapProps {
  selectedActivity: OutdoorActivityType;
  onApplyDistanceKm: (distanceKm: number) => void;
}

export function OutdoorRouteMap({
  selectedActivity,
  onApplyDistanceKm,
}: OutdoorRouteMapProps) {
  const { user, getAuthHeaders } = useAuth();
  const { addToast } = useSystem();
  const apiKey = import.meta.env.VITE_GOOGLE_MAPS_API_KEY as string | undefined;

  const [waypoints, setWaypoints] = useState<LatLngPoint[]>([]);
  const [cameraTarget, setCameraTarget] = useState<LatLngPoint | null>(null);
  const [locating, setLocating] = useState(false);
  const [locationError, setLocationError] = useState<string | null>(null);
  const [routeTitle, setRouteTitle] = useState('');
  const [savingRoute, setSavingRoute] = useState(false);
  const [savedRoutes, setSavedRoutes] = useState<SavedOutdoorRoute[]>(() => {
    try {
      const raw = window.localStorage.getItem(LOCAL_ROUTES_KEY);
      return raw ? (JSON.parse(raw) as SavedOutdoorRoute[]) : [];
    } catch {
      return [];
    }
  });

  const routeDistanceKm = useMemo(() => totalRouteDistanceKm(waypoints), [waypoints]);

  // Load saved routes for signed-in users
  useEffect(() => {
    if (!user) return;
    let cancelled = false;
    (async () => {
      try {
        const headers = await getAuthHeaders();
        const res = await fetch('/api/outdoor/routes', { headers });
        if (!res.ok) return;
        const data = (await res.json()) as { routes?: SavedOutdoorRoute[] };
        if (!cancelled && Array.isArray(data.routes)) {
          setSavedRoutes(data.routes);
        }
      } catch {
        // Keep local routes fallback
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [user, getAuthHeaders]);

  const persistLocalRoutes = useCallback((next: SavedOutdoorRoute[]) => {
    setSavedRoutes(next);
    try {
      window.localStorage.setItem(LOCAL_ROUTES_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage error
    }
  }, []);

  const handleMapClick = useCallback((ev: MapMouseEvent) => {
    const latLng = ev.detail.latLng;
    if (!latLng) return;
    setWaypoints((prev) => [...prev, { lat: latLng.lat, lng: latLng.lng }]);
  }, []);

  const handleUseMyLocation = () => {
    if (!navigator.geolocation) {
      setLocationError('Geolocation is not supported in this browser.');
      return;
    }
    setLocating(true);
    setLocationError(null);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const pt = { lat: pos.coords.latitude, lng: pos.coords.longitude };
        setCameraTarget(pt);
        setLocating(false);
      },
      () => {
        setLocationError('Location permission denied or unavailable.');
        setLocating(false);
      },
      { enableHighAccuracy: true, timeout: 8000 }
    );
  };

  const handleSaveRoute = async (e: FormEvent) => {
    e.preventDefault();
    const trimmed = routeTitle.trim();
    if (!trimmed || waypoints.length < 2) return;

    setSavingRoute(true);
    try {
      if (user) {
        const headers = await getAuthHeaders();
        const res = await fetch('/api/outdoor/routes', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', ...headers },
          body: JSON.stringify({
            title: trimmed,
            activity: selectedActivity,
            distanceKm: routeDistanceKm,
            waypoints,
          }),
        });
        if (res.ok) {
          const data = (await res.json()) as { route: SavedOutdoorRoute };
          setSavedRoutes((prev) => [data.route, ...prev]);
          setRouteTitle('');
          addToast('Route saved', `${trimmed} (${routeDistanceKm.toFixed(2)} km)`, 'success');
          return;
        }
      }

      const localRoute: SavedOutdoorRoute = {
        id: `local-${Date.now()}`,
        title: trimmed,
        activity: selectedActivity,
        distanceKm: routeDistanceKm,
        waypoints,
        createdAt: new Date().toISOString(),
      };
      persistLocalRoutes([localRoute, ...savedRoutes]);
      setRouteTitle('');
      addToast('Route saved', `${trimmed} (${routeDistanceKm.toFixed(2)} km)`, 'success');
    } finally {
      setSavingRoute(false);
    }
  };

  const handleDeleteRoute = async (route: SavedOutdoorRoute) => {
    if (user && typeof route.id === 'number') {
      try {
        const headers = await getAuthHeaders();
        await fetch(`/api/outdoor/routes/${route.id}`, {
          method: 'DELETE',
          headers,
        });
      } catch {
        // Ignore network failure and remove from UI
      }
    }
    persistLocalRoutes(savedRoutes.filter((r) => r.id !== route.id));
  };

  const handleLoadRoute = (route: SavedOutdoorRoute) => {
    setWaypoints(route.waypoints);
    if (route.waypoints[0]) {
      setCameraTarget(route.waypoints[0]);
    }
    onApplyDistanceKm(route.distanceKm);
  };

  return (
    <section className="rounded-xl border border-[#1a2742] bg-[#0b1220] p-6 space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h3 className="text-base font-semibold text-slate-100">Outdoor Route Map</h3>
          <p className="text-xs text-slate-400 mt-0.5">
            Click points on the map to plot a {ACTIVITY_LABELS[selectedActivity].toLowerCase()} route and measure distance in km.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleUseMyLocation}
            disabled={locating}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#223456] bg-[#0f1a2f] px-3 py-2 text-xs font-medium text-slate-200 hover:border-sky-500/40 hover:text-sky-300 disabled:opacity-60 transition-colors whitespace-nowrap"
          >
            <LocateFixed className="w-3.5 h-3.5 text-sky-400" />
            {locating ? 'Locating...' : 'Center on Me'}
          </button>

          <button
            type="button"
            disabled={waypoints.length === 0}
            onClick={() => setWaypoints((prev) => prev.slice(0, -1))}
            className="rounded-lg border border-[#223456] px-3 py-2 text-xs font-medium text-slate-300 hover:bg-slate-800/70 disabled:opacity-40 transition-colors whitespace-nowrap"
          >
            Undo Point
          </button>

          <button
            type="button"
            disabled={waypoints.length === 0}
            onClick={() => setWaypoints([])}
            className="inline-flex items-center gap-1 rounded-lg border border-[#223456] px-3 py-2 text-xs font-medium text-slate-300 hover:bg-slate-800/70 disabled:opacity-40 transition-colors whitespace-nowrap"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Clear
          </button>
        </div>
      </div>

      {locationError && (
        <p className="text-xs text-amber-300">{locationError}</p>
      )}

      {/* Explicit sized container (CF2) */}
      <div className="h-[380px] w-full rounded-xl overflow-hidden border border-[#1a2742] bg-[#070c17]">
        {!apiKey ? (
          <div className="h-full w-full flex flex-col items-center justify-center p-6 text-center text-sm text-slate-400">
            <MapPin className="w-6 h-6 text-sky-400 mb-2" />
            <p className="font-medium text-slate-200">Google Maps API key not detected</p>
            <p className="text-xs text-slate-500 mt-1 max-w-md">
              Configure VITE_GOOGLE_MAPS_API_KEY in your environment to render interactive maps.
            </p>
          </div>
        ) : (
          <APIProvider apiKey={apiKey} libraries={['marker']} language="en" region="US">
            <GoogleMap
              mapId="DEMO_MAP_ID"
              defaultCenter={DEFAULT_CENTER}
              defaultZoom={13}
              gestureHandling="greedy"
              onClick={handleMapClick}
              internalUsageAttributionIds={['gmp_mcp_codeassist_v1_aistudio']}
              style={{ width: '100%', height: '100%' }}
            >
              <MapCameraController target={cameraTarget} />
              <RoutePolylineOverlay waypoints={waypoints} />
              {waypoints.map((pt, idx) => (
                <AdvancedMarker
                  key={`${pt.lat}-${pt.lng}-${idx}`}
                  position={pt}
                  title={`Waypoint ${idx + 1}`}
                >
                  <Pin
                    background={idx === 0 ? '#10b981' : idx === waypoints.length - 1 ? '#38bdf8' : '#0ea5e9'}
                    borderColor="#082f49"
                    glyphColor="#060911"
                    glyphText={String(idx + 1)}
                  />
                </AdvancedMarker>
              ))}
            </GoogleMap>
          </APIProvider>
        )}
      </div>

      {/* Route distance bar & Save Route form */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pt-1">
        <div className="flex flex-wrap items-center gap-4 text-xs">
          <span className="text-slate-400">
            Waypoints:{' '}
            <strong className="font-mono text-slate-100 tabular-nums">{waypoints.length}</strong>
          </span>
          <span className="text-slate-400">
            Plotted Distance:{' '}
            <strong className="font-mono text-sky-400 tabular-nums">
              {routeDistanceKm.toFixed(2)} km
            </strong>
          </span>
          {routeDistanceKm > 0 && (
            <button
              type="button"
              onClick={() => {
                onApplyDistanceKm(routeDistanceKm);
                addToast(
                  'Distance applied',
                  `${routeDistanceKm.toFixed(2)} km copied to your outdoor log.`,
                  'system'
                );
              }}
              className="text-sky-400 hover:text-sky-300 font-medium underline underline-offset-4 whitespace-nowrap"
            >
              Apply to Outdoor Log
            </button>
          )}
        </div>

        <form onSubmit={handleSaveRoute} className="flex items-center gap-2">
          <input
            type="text"
            value={routeTitle}
            onChange={(e) => setRouteTitle(e.target.value)}
            placeholder="Name this route..."
            className="min-w-0 flex-1 sm:w-52 rounded-lg border border-[#1e2d4a] bg-[#070c17] px-3 py-2 text-xs text-slate-100 placeholder:text-slate-500 focus:border-sky-400 focus:outline-none"
          />
          <button
            type="submit"
            disabled={savingRoute || waypoints.length < 2 || !routeTitle.trim()}
            className="inline-flex items-center gap-1.5 rounded-lg bg-sky-500 px-3.5 py-2 text-xs font-semibold text-slate-950 hover:bg-sky-400 disabled:opacity-40 transition-colors whitespace-nowrap shrink-0"
          >
            <Save className="w-3.5 h-3.5" />
            Save Route
          </button>
        </form>
      </div>

      {/* Saved Routes list */}
      {savedRoutes.length > 0 && (
        <div className="border-t border-[#16223a] pt-4 space-y-2">
          <p className="text-xs font-medium text-slate-300">Saved Routes</p>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
            {savedRoutes.map((route) => (
              <div
                key={String(route.id)}
                className="flex items-center justify-between gap-2 rounded-lg border border-[#16223a] bg-[#070c17] px-3 py-2.5"
              >
                <button
                  type="button"
                  onClick={() => handleLoadRoute(route)}
                  className="min-w-0 flex-1 text-left"
                >
                  <p className="text-xs font-medium text-slate-100 truncate">{route.title}</p>
                  <p className="text-[11px] font-mono text-slate-400 tabular-nums mt-0.5">
                    {route.distanceKm.toFixed(2)} km · {route.waypoints.length} pts
                  </p>
                </button>
                <button
                  type="button"
                  onClick={() => handleDeleteRoute(route)}
                  aria-label="Delete saved route"
                  className="rounded p-1 text-slate-500 hover:bg-slate-800 hover:text-rose-400 shrink-0"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
