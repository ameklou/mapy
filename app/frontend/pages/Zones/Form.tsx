// frontend/pages/Zones/Form.tsx
import React, { useState } from "react";
import { useForm, Link } from "@inertiajs/react";
import Layout from "../../components/Layout";
import { Zone, LatLng } from "@/types";
import ZoneMap from "@/components/Zonemap.tsx";

interface Props {
    zone: Zone | null;
    mode: "new" | "edit";
}

const PRESET_COLORS = [
    "#3B82F6", "#10B981", "#F59E0B", "#EF4444",
    "#8B5CF6", "#EC4899", "#06B6D4", "#84CC16",
    "#F97316", "#6B7280",
];

export default function ZoneForm({ zone, mode }: Props) {
    const isEdit = mode === "edit";
    const initialCoords: LatLng[] = zone?.coordinates ?? [];

    const { data, setData, post, put, processing, errors } = useForm({
        name: zone?.name ?? "",
        color: zone?.color ?? "#3B82F6",
        opacity: zone?.opacity ?? 0.4,
        description: zone?.description ?? "",
        active: zone?.active ?? true,
        coordinates: initialCoords as LatLng[],
    });

    const [previewColor, setPreviewColor] = useState(data.color);

    function handleColorChange(color: string) {
        setPreviewColor(color);
        setData("color", color);
    }

    function handleCoordinatesChange(coords: LatLng[]) {
        setData("coordinates", coords);
    }

    function handleSubmit(e: React.FormEvent) {
        e.preventDefault();
        if (isEdit && zone) {
            put(`/zones/${zone.id}`);
        } else {
            post("/zones");
        }
    }

    // Build fake zone for preview
    const previewZone: Zone = {
        id: -1,
        name: data.name || "Preview",
        color: previewColor,
        opacity: Number(data.opacity),
        description: data.description,
        coordinates: data.coordinates,
        active: true,
        created_at: "",
        updated_at: "",
    };

    const otherZones: Zone[] = zone ? [] : []; // don't show other zones in form to keep it clean

    return (
        <Layout title={isEdit ? `Edit: ${zone?.name}` : "New Contribution Zone"}>
            <form onSubmit={handleSubmit}>
                <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
                    {/* Left: fields */}
                    <div className="lg:col-span-2 flex flex-col gap-5">
                        <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-5 flex flex-col gap-5">
                            {/* Name */}
                            <div>
                                <label className="block text-sm font-semibold text-gray-700 mb-1">
                                    Zone Name <span className="text-red-500">*</span>
                                </label>
                                <input
                                    type="text"
                                    value={data.name}
                                    onChange={(e) => setData("name", e.target.value)}
                                    placeholder="e.g. Downtown District"
                                    className={`w-full border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                                        errors.name ? "border-red-400 bg-red-50" : "border-gray-300"
                                    }`}
                                />
                                {errors.name && <p className="text-red-500 text-xs mt-1">{errors.name}</p>}
                            </div>

                            {/* Description */}
                            <div>
                                <label className="block text-sm font-semibold text-gray-700 mb-1">Description</label>
                                <textarea
                                    value={data.description}
                                    onChange={(e) => setData("description", e.target.value)}
                                    placeholder="Optional description of this zone..."
                                    rows={3}
                                    className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
                                />
                            </div>

                            {/* Color */}
                            <div>
                                <label className="block text-sm font-semibold text-gray-700 mb-2">Color</label>
                                <div className="flex flex-wrap gap-2 mb-2">
                                    {PRESET_COLORS.map((c) => (
                                        <button
                                            key={c}
                                            type="button"
                                            onClick={() => handleColorChange(c)}
                                            className={`w-7 h-7 rounded-full transition-transform hover:scale-110 ${
                                                data.color === c ? "ring-2 ring-offset-2 ring-gray-400 scale-110" : ""
                                            }`}
                                            style={{ backgroundColor: c }}
                                            title={c}
                                        />
                                    ))}
                                </div>
                                <div className="flex items-center gap-3">
                                    <input
                                        type="color"
                                        value={data.color}
                                        onChange={(e) => handleColorChange(e.target.value)}
                                        className="w-10 h-9 border border-gray-300 rounded-lg cursor-pointer"
                                    />
                                    <input
                                        type="text"
                                        value={data.color}
                                        onChange={(e) => handleColorChange(e.target.value)}
                                        className="flex-1 border border-gray-300 rounded-lg px-3 py-2 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-blue-500"
                                        pattern="#[0-9A-Fa-f]{6}"
                                        placeholder="#3B82F6"
                                    />
                                </div>
                                {errors.color && <p className="text-red-500 text-xs mt-1">{errors.color}</p>}
                            </div>

                            {/* Opacity */}
                            <div>
                                <label className="block text-sm font-semibold text-gray-700 mb-1">
                                    Fill Opacity — <span className="text-blue-600">{Math.round(Number(data.opacity) * 100)}%</span>
                                </label>
                                <input
                                    type="range"
                                    min={0}
                                    max={1}
                                    step={0.05}
                                    value={data.opacity}
                                    onChange={(e) => setData("opacity", parseFloat(e.target.value))}
                                    className="w-full accent-blue-600"
                                />
                                <div className="flex justify-between text-xs text-gray-400 mt-1">
                                    <span>0%</span><span>50%</span><span>100%</span>
                                </div>
                            </div>

                            {/* Active toggle */}
                            <div className="flex items-center justify-between">
                                <div>
                                    <p className="text-sm font-semibold text-gray-700">Active</p>
                                    <p className="text-xs text-gray-400">Inactive zones are hidden on the map</p>
                                </div>
                                <button
                                    type="button"
                                    onClick={() => setData("active", !data.active)}
                                    className={`relative w-11 h-6 rounded-full transition-colors ${
                                        data.active ? "bg-blue-600" : "bg-gray-300"
                                    }`}
                                >
                  <span
                      className={`absolute top-1 w-4 h-4 bg-white rounded-full shadow transition-transform ${
                          data.active ? "translate-x-6" : "translate-x-1"
                      }`}
                  />
                                </button>
                            </div>
                        </div>

                        {/* Coordinates info */}
                        <div className={`rounded-xl border p-4 text-sm ${
                            data.coordinates.length >= 3
                                ? "bg-green-50 border-green-200 text-green-800"
                                : "bg-yellow-50 border-yellow-200 text-yellow-800"
                        }`}>
                            <p className="font-semibold mb-1">
                                {data.coordinates.length >= 3
                                    ? `✅ Polygon ready (${data.coordinates.length} vertices)`
                                    : `⚠️ Draw a polygon on the map (${data.coordinates.length}/3 points)`}
                            </p>
                            {errors.coordinates && (
                                <p className="text-red-500 text-xs">{errors.coordinates}</p>
                            )}
                            {data.coordinates.length > 0 && (
                                <div className="mt-2 max-h-28 overflow-y-auto text-xs font-mono space-y-0.5 opacity-70">
                                    {data.coordinates.map(([lat, lng], i) => (
                                        <div key={i}>{i + 1}. [{lat.toFixed(5)}, {lng.toFixed(5)}]</div>
                                    ))}
                                </div>
                            )}
                        </div>

                        {/* Submit */}
                        <div className="flex gap-3">
                            <button
                                type="submit"
                                disabled={processing || data.coordinates.length < 3}
                                className="flex-1 bg-blue-600 hover:bg-blue-700 disabled:bg-gray-300 disabled:cursor-not-allowed text-white font-semibold py-2.5 px-6 rounded-lg transition-colors text-sm"
                            >
                                {processing ? "Saving..." : isEdit ? "Update Zone" : "Create Zone"}
                            </button>
                            <Link
                                href="/zones"
                                className="px-4 py-2.5 rounded-lg border border-gray-300 text-gray-600 hover:bg-gray-50 text-sm font-medium transition-colors"
                            >
                                Cancel
                            </Link>
                        </div>
                    </div>

                    {/* Right: map */}
                    <div className="lg:col-span-3">
                        <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-4">
                            <div className="flex items-center justify-between mb-3 flex-wrap gap-2">
                                <div>
                                    <h2 className="font-semibold text-gray-900">Draw Zone on Map</h2>
                                    <p className="text-xs text-gray-400 mt-0.5">Search an address to navigate there, then draw your polygon</p>
                                </div>
                                <div className="flex items-center gap-2 text-sm text-gray-500">
                                    <span>Preview:</span>
                                    <div
                                        className="w-4 h-4 rounded-sm border border-gray-200"
                                        style={{ backgroundColor: previewColor, opacity: Number(data.opacity) + 0.4 }}
                                    />
                                    <span className="font-medium text-gray-700">{data.name || "Unnamed"}</span>
                                </div>
                            </div>
                            <ZoneMap
                                zones={previewZone.coordinates.length >= 3 ? [previewZone] : otherZones}
                                onCoordinatesChange={handleCoordinatesChange}
                                initialCoordinates={initialCoords}
                                height="h-[calc(100vh-240px)]"
                            />
                        </div>
                    </div>
                </div>
            </form>
        </Layout>
    );
}