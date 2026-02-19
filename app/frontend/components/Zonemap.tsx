// frontend/components/ZoneMap.tsx
import React, { useEffect, useRef, useState, useCallback } from "react";
import type { Map as LeafletMap, Polygon as LeafletPolygon, Marker as LeafletMarker } from "leaflet";
import { Zone, LatLng } from "../types";

// Leaflet must be loaded client-side
let L: typeof import("leaflet");

// ── Nominatim geocoding (OpenStreetMap, no API key required) ─────────────────
interface NominatimResult {
    place_id: number;
    display_name: string;
    lat: string;
    lon: string;
    boundingbox: [string, string, string, string]; // [minlat, maxlat, minlon, maxlon]
    type: string;
    class: string;
}

async function geocode(query: string): Promise<NominatimResult[]> {
    const url = new URL("https://nominatim.openstreetmap.org/search");
    url.searchParams.set("q", query);
    url.searchParams.set("format", "json");
    url.searchParams.set("limit", "6");
    url.searchParams.set("addressdetails", "1");
    const res = await fetch(url.toString(), {
        headers: { "Accept-Language": "en", "User-Agent": "ContributionZonesApp/1.0" },
    });
    if (!res.ok) throw new Error("Geocoding request failed");
    return res.json();
}

// ── Props ─────────────────────────────────────────────────────────────────────
interface Props {
    zones: Zone[];
    onCoordinatesChange?: (coords: LatLng[]) => void;
    initialCoordinates?: LatLng[];
    height?: string;
    readOnly?: boolean;
    onZoneClick?: (zone: Zone) => void;
}

const DEFAULT_CENTER: LatLng = [48.8566, 2.3522]; // Paris
const DEFAULT_ZOOM = 11;

export default function ZoneMap({
                                    zones,
                                    onCoordinatesChange,
                                    initialCoordinates = [],
                                    height = "h-[500px]",
                                    readOnly = false,
                                    onZoneClick,
                                }: Props) {
    // ── Map refs ────────────────────────────────────────────────────────────────
    const containerRef       = useRef<HTMLDivElement>(null);
    const mapRef             = useRef<LeafletMap | null>(null);
    const polygonLayersRef   = useRef<Map<number, LeafletPolygon>>(new Map());
    const drawingPolygonRef  = useRef<LeafletPolygon | null>(null);
    const drawingMarkersRef  = useRef<LeafletMarker[]>([]);
    const drawingCoordsRef   = useRef<LatLng[]>(initialCoordinates);
    const searchPinRef       = useRef<LeafletMarker | null>(null);

    // ── UI state ────────────────────────────────────────────────────────────────
    const [isDrawing, setIsDrawing]           = useState(false);
    const [coordCount, setCoordCount]         = useState(initialCoordinates.length);

    // Address search state
    const [addressQuery, setAddressQuery]     = useState("");
    const [suggestions, setSuggestions]       = useState<NominatimResult[]>([]);
    const [searchStatus, setSearchStatus]     = useState<"idle" | "loading" | "error" | "notfound">("idle");
    const [resolvedAddress, setResolvedAddress] = useState<string | null>(null);
    const [showSuggestions, setShowSuggestions] = useState(false);
    const debounceRef                         = useRef<ReturnType<typeof setTimeout> | null>(null);
    const searchBoxRef                        = useRef<HTMLDivElement>(null);

    // ── Bootstrap Leaflet ───────────────────────────────────────────────────────
    useEffect(() => {
        let mounted = true;

        async function init() {
            L = (await import("leaflet")).default;
            delete (L.Icon.Default.prototype as any)._getIconUrl;
            L.Icon.Default.mergeOptions({
                iconRetinaUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png",
                iconUrl:       "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png",
                shadowUrl:     "https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png",
            });

            if (!mounted || !containerRef.current || mapRef.current) return;

            const map = L.map(containerRef.current, {
                center: DEFAULT_CENTER,
                zoom:   DEFAULT_ZOOM,
                zoomControl: true,
            });

            L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
                attribution: '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
                maxZoom: 19,
            }).addTo(map);

            mapRef.current = map;
            renderZones(map, zones);

            if (initialCoordinates.length >= 2) {
                renderDrawingPolygon(map, initialCoordinates);
                drawingCoordsRef.current = initialCoordinates;
                setCoordCount(initialCoordinates.length);
            }
        }

        init();
        return () => {
            mounted = false;
            if (mapRef.current) { mapRef.current.remove(); mapRef.current = null; }
        };
    }, []); // eslint-disable-line react-hooks/exhaustive-deps

    // ── Sync zones ──────────────────────────────────────────────────────────────
    useEffect(() => {
        if (!mapRef.current || !L) return;
        renderZones(mapRef.current, zones);
    }, [zones]);

    // ── Drawing mode ────────────────────────────────────────────────────────────
    useEffect(() => {
        if (!mapRef.current || !L || readOnly) return;
        const map = mapRef.current;
        if (isDrawing) {
            map.getContainer().classList.add("drawing-mode");
            map.on("click", handleMapClick);
        } else {
            map.getContainer().classList.remove("drawing-mode");
            map.off("click", handleMapClick);
        }
        return () => {
            map.off("click", handleMapClick);
            map.getContainer().classList.remove("drawing-mode");
        };
    }, [isDrawing]); // eslint-disable-line react-hooks/exhaustive-deps

    // ── Close suggestions on outside click ─────────────────────────────────────
    useEffect(() => {
        function handleOutside(e: MouseEvent) {
            if (searchBoxRef.current && !searchBoxRef.current.contains(e.target as Node)) {
                setShowSuggestions(false);
            }
        }
        document.addEventListener("mousedown", handleOutside);
        return () => document.removeEventListener("mousedown", handleOutside);
    }, []);

    // ── Map helpers ─────────────────────────────────────────────────────────────
    function renderZones(map: LeafletMap, zoneList: Zone[]) {
        polygonLayersRef.current.forEach((l) => map.removeLayer(l));
        polygonLayersRef.current.clear();

        zoneList.forEach((zone) => {
            if (!zone.active || !zone.coordinates || zone.coordinates.length < 3) return;

            const poly = L.polygon(zone.coordinates as any, {
                color: zone.color, fillColor: zone.color, fillOpacity: zone.opacity, weight: 2,
            }).addTo(map);

            poly.bindTooltip(zone.name, { permanent: true, direction: "center", className: "zone-tooltip" });

            if (onZoneClick) {
                poly.on("click", () => onZoneClick(zone));
                poly.on("mouseover", () => poly.setStyle({ weight: 4, fillOpacity: Math.min(zone.opacity + 0.2, 1) }));
                poly.on("mouseout",  () => poly.setStyle({ weight: 2, fillOpacity: zone.opacity }));
            }

            polygonLayersRef.current.set(zone.id, poly);
        });

        const active = zoneList.filter((z) => z.active && z.coordinates.length >= 3);
        if (active.length > 0) {
            const all = active.flatMap((z) => z.coordinates);
            map.fitBounds(L.latLngBounds(all as any), { padding: [40, 40] });
        }
    }

    function renderDrawingPolygon(map: LeafletMap, coords: LatLng[]) {
        if (drawingPolygonRef.current) map.removeLayer(drawingPolygonRef.current);
        if (coords.length < 2) return;
        drawingPolygonRef.current = L.polygon(coords as any, {
            color: "#f97316", fillColor: "#f97316", fillOpacity: 0.25, weight: 2, dashArray: "6, 4",
        }).addTo(map);
    }

    const handleMapClick = useCallback((e: any) => {
        if (!mapRef.current || !L) return;
        const latlng: LatLng = [e.latlng.lat, e.latlng.lng];
        const newCoords = [...drawingCoordsRef.current, latlng];
        drawingCoordsRef.current = newCoords;
        setCoordCount(newCoords.length);

        const marker = L.circleMarker(latlng, {
            radius: 5, color: "#f97316", fillColor: "#f97316", fillOpacity: 1, weight: 2,
        } as any).addTo(mapRef.current);
        drawingMarkersRef.current.push(marker as any);

        renderDrawingPolygon(mapRef.current, newCoords);
        onCoordinatesChange?.(newCoords);
    }, [onCoordinatesChange]);

    function undoLastPoint() {
        if (!mapRef.current || drawingCoordsRef.current.length === 0) return;
        const newCoords = drawingCoordsRef.current.slice(0, -1);
        drawingCoordsRef.current = newCoords;
        setCoordCount(newCoords.length);
        const last = drawingMarkersRef.current.pop();
        if (last) mapRef.current.removeLayer(last);
        renderDrawingPolygon(mapRef.current, newCoords);
        onCoordinatesChange?.(newCoords);
    }

    function clearAllPoints() {
        if (!mapRef.current) return;
        drawingMarkersRef.current.forEach((m) => mapRef.current!.removeLayer(m));
        drawingMarkersRef.current = [];
        if (drawingPolygonRef.current) { mapRef.current.removeLayer(drawingPolygonRef.current); drawingPolygonRef.current = null; }
        drawingCoordsRef.current = [];
        setCoordCount(0);
        onCoordinatesChange?.([]);
    }

    // ── Address search helpers ──────────────────────────────────────────────────
    function placePinAndFly(result: NominatimResult) {
        if (!mapRef.current || !L) return;
        const lat = parseFloat(result.lat);
        const lon = parseFloat(result.lon);
        const [minLat, maxLat, minLon, maxLon] = result.boundingbox.map(parseFloat);

        // Remove old search pin
        if (searchPinRef.current) mapRef.current.removeLayer(searchPinRef.current);

        // Place a subtle pulsing pin
        const pinIcon = L.divIcon({
            className: "",
            html: `
        <div style="position:relative;width:24px;height:24px;">
          <div style="
            position:absolute;inset:0;border-radius:50%;
            background:rgba(59,130,246,0.25);
            animation:ping 1.2s cubic-bezier(0,0,0.2,1) infinite;
          "></div>
          <div style="
            position:absolute;top:4px;left:4px;width:16px;height:16px;
            border-radius:50%;background:#3b82f6;border:2px solid white;
            box-shadow:0 2px 6px rgba(0,0,0,0.3);
          "></div>
        </div>
      `,
            iconSize: [24, 24],
            iconAnchor: [12, 12],
        });

        searchPinRef.current = L.marker([lat, lon], { icon: pinIcon })
            .addTo(mapRef.current)
            .bindPopup(`<strong>${result.display_name}</strong>`, { maxWidth: 260 })
            .openPopup();

        // Fly: use bounding box if available and sensible, else flyTo
        const boundsSpan = (maxLat - minLat) + (maxLon - minLon);
        if (boundsSpan > 0 && boundsSpan < 10) {
            mapRef.current.flyToBounds([[minLat, minLon], [maxLat, maxLon]], { padding: [60, 60], maxZoom: 16, duration: 1.2 });
        } else {
            mapRef.current.flyTo([lat, lon], 15, { duration: 1.2 });
        }
    }

    function handleAddressInput(value: string) {
        setAddressQuery(value);
        setResolvedAddress(null);
        setSearchStatus("idle");

        if (debounceRef.current) clearTimeout(debounceRef.current);
        if (value.trim().length < 3) { setSuggestions([]); setShowSuggestions(false); return; }

        debounceRef.current = setTimeout(async () => {
            setSearchStatus("loading");
            try {
                const results = await geocode(value.trim());
                setSuggestions(results);
                setShowSuggestions(results.length > 0);
                setSearchStatus(results.length === 0 ? "notfound" : "idle");
            } catch {
                setSearchStatus("error");
                setSuggestions([]);
                setShowSuggestions(false);
            }
        }, 380);
    }

    function handleSelectSuggestion(result: NominatimResult) {
        setAddressQuery(result.display_name);
        setResolvedAddress(result.display_name);
        setSuggestions([]);
        setShowSuggestions(false);
        setSearchStatus("idle");
        placePinAndFly(result);
    }

    async function handleSearchSubmit(e: React.FormEvent) {
        e.preventDefault();
        if (!addressQuery.trim()) return;
        if (debounceRef.current) clearTimeout(debounceRef.current);
        setSearchStatus("loading");
        setShowSuggestions(false);
        try {
            const results = await geocode(addressQuery.trim());
            if (results.length === 0) { setSearchStatus("notfound"); return; }
            handleSelectSuggestion(results[0]);
        } catch {
            setSearchStatus("error");
        }
    }

    function clearSearch() {
        setAddressQuery("");
        setSuggestions([]);
        setShowSuggestions(false);
        setResolvedAddress(null);
        setSearchStatus("idle");
        if (mapRef.current && searchPinRef.current) {
            mapRef.current.removeLayer(searchPinRef.current);
            searchPinRef.current = null;
        }
    }

    // ── Render ──────────────────────────────────────────────────────────────────
    return (
        <div className="flex flex-col gap-3">

            {/* ── Address search bar (only in edit/new mode) ── */}
            {!readOnly && (
                <div ref={searchBoxRef} className="relative">
                    <form onSubmit={handleSearchSubmit} className="flex gap-2">
                        <div className="relative flex-1">
                            {/* Pin icon */}
                            <span className="absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none text-gray-400">
                <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                        d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                </svg>
              </span>

                            <input
                                type="text"
                                value={addressQuery}
                                onChange={(e) => handleAddressInput(e.target.value)}
                                onFocus={() => suggestions.length > 0 && setShowSuggestions(true)}
                                placeholder="Search address or place to navigate the map…"
                                className="w-full pl-9 pr-8 py-2.5 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 bg-white shadow-sm"
                                autoComplete="off"
                            />

                            {/* Spinner / clear */}
                            <span className="absolute right-3 top-1/2 -translate-y-1/2">
                {searchStatus === "loading" ? (
                    <svg className="w-4 h-4 text-blue-500 animate-spin" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/>
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z"/>
                    </svg>
                ) : addressQuery ? (
                    <button type="button" onClick={clearSearch} className="text-gray-400 hover:text-gray-600 transition-colors">
                        <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12"/>
                        </svg>
                    </button>
                ) : null}
              </span>
                        </div>

                        <button
                            type="submit"
                            disabled={searchStatus === "loading" || !addressQuery.trim()}
                            className="px-4 py-2.5 bg-blue-600 hover:bg-blue-700 disabled:bg-gray-200 disabled:cursor-not-allowed text-white text-sm font-medium rounded-lg transition-colors shadow-sm whitespace-nowrap"
                        >
                            Go
                        </button>
                    </form>

                    {/* Status messages */}
                    {searchStatus === "notfound" && (
                        <p className="text-xs text-amber-600 mt-1 flex items-center gap-1">
                            <span>⚠️</span> No results found. Try a more specific address.
                        </p>
                    )}
                    {searchStatus === "error" && (
                        <p className="text-xs text-red-500 mt-1 flex items-center gap-1">
                            <span>✕</span> Geocoding failed. Check your connection and try again.
                        </p>
                    )}
                    {resolvedAddress && searchStatus === "idle" && (
                        <p className="text-xs text-green-600 mt-1 flex items-center gap-1 truncate">
                            <span>📍</span>
                            <span className="truncate">{resolvedAddress}</span>
                        </p>
                    )}

                    {/* Autocomplete dropdown */}
                    {showSuggestions && suggestions.length > 0 && (
                        <ul className="absolute z-[9999] left-0 right-0 mt-1 bg-white border border-gray-200 rounded-xl shadow-xl overflow-hidden max-h-72 overflow-y-auto">
                            {suggestions.map((s) => (
                                <li key={s.place_id}>
                                    <button
                                        type="button"
                                        onMouseDown={(e) => { e.preventDefault(); handleSelectSuggestion(s); }}
                                        className="w-full text-left px-4 py-2.5 hover:bg-blue-50 transition-colors flex items-start gap-3 group"
                                    >
                                        <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4 mt-0.5 flex-shrink-0 text-gray-400 group-hover:text-blue-500 transition-colors" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                                                  d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                                        </svg>
                                        <div className="min-w-0">
                                            <p className="text-sm text-gray-900 font-medium leading-snug line-clamp-1">
                                                {s.display_name.split(",")[0]}
                                            </p>
                                            <p className="text-xs text-gray-400 truncate mt-0.5">
                                                {s.display_name.split(",").slice(1).join(",").trim()}
                                            </p>
                                        </div>
                                    </button>
                                </li>
                            ))}
                        </ul>
                    )}
                </div>
            )}

            {/* ── Drawing toolbar ── */}
            {!readOnly && (
                <div className="flex items-center gap-3 flex-wrap">
                    <button
                        type="button"
                        onClick={() => setIsDrawing((d) => !d)}
                        className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                            isDrawing
                                ? "bg-orange-500 hover:bg-orange-600 text-white"
                                : "bg-blue-600 hover:bg-blue-700 text-white"
                        }`}
                    >
                        <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                                  d="M15.232 5.232l3.536 3.536M9 13l6.586-6.586a2 2 0 012.828 2.828L11.828 15.828a4 4 0 01-2.828 1.172H7v-2a4 4 0 011.172-2.828z" />
                        </svg>
                        {isDrawing ? "Stop Drawing" : "Draw Polygon"}
                    </button>

                    {coordCount > 0 && (
                        <>
                            <button type="button" onClick={undoLastPoint}
                                    className="flex items-center gap-1 px-3 py-2 rounded-lg text-sm font-medium bg-gray-100 hover:bg-gray-200 text-gray-700 transition-colors">
                                ↩ Undo
                            </button>
                            <button type="button" onClick={clearAllPoints}
                                    className="flex items-center gap-1 px-3 py-2 rounded-lg text-sm font-medium bg-red-50 hover:bg-red-100 text-red-600 transition-colors">
                                ✕ Clear
                            </button>
                            <span className={`text-sm font-medium px-3 py-1 rounded-full ${
                                coordCount >= 3 ? "bg-green-100 text-green-700" : "bg-yellow-100 text-yellow-700"
                            }`}>
                {coordCount} point{coordCount !== 1 ? "s" : ""}
                                {coordCount < 3 ? ` (need ${3 - coordCount} more)` : " ✓"}
              </span>
                        </>
                    )}

                    {isDrawing && (
                        <span className="text-sm text-orange-600 font-medium animate-pulse">
              🖊 Click on the map to add polygon vertices
            </span>
                    )}
                </div>
            )}

            {/* ── Map canvas ── */}
            <div
                ref={containerRef}
                className={`w-full ${height} rounded-xl border border-gray-200 shadow-sm overflow-hidden`}
            />

            {/* Ping animation for search pin */}
            <style>{`
        @keyframes ping {
          75%, 100% { transform: scale(2); opacity: 0; }
        }
      `}</style>
        </div>
    );
}