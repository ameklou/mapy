// frontend/pages/Zones/Index.tsx
import  { useState } from "react";
import { Link, router } from "@inertiajs/react";
import Layout from "../../components/Layout";
import { Zone } from "../../types";
import ZoneMap from "@/components/Zonemap.tsx";

interface Props {
    zones: Zone[];
}

export default function ZonesIndex({ zones }: Props) {
    const [selectedZone, setSelectedZone] = useState<Zone | null>(null);
    const [filter, setFilter] = useState<"all" | "active" | "inactive">("all");

    const filteredZones = zones.filter((z) => {
        if (filter === "active") return z.active;
        if (filter === "inactive") return !z.active;
        return true;
    });

    function handleDelete(zone: Zone) {
        if (confirm(`Delete zone "${zone.name}"? This cannot be undone.`)) {
            router.delete(`/zones/${zone.id}`);
        }
    }

    function handleToggle(zone: Zone) {
        router.patch(`/zones/${zone.id}/toggle_active`);
    }

    return (
        <Layout>
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {/* Left panel: zone list */}
                <div className="lg:col-span-1 flex flex-col gap-4">
                    <div className="flex items-center justify-between">
                        <h1 className="text-xl font-bold text-gray-900">
                            Zones <span className="text-gray-400 font-normal text-base">({zones.length})</span>
                        </h1>
                        <Link
                            href="/zones/new"
                            className="bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium px-3 py-1.5 rounded-lg transition-colors"
                        >
                            + New
                        </Link>
                    </div>

                    {/* Filter tabs */}
                    <div className="flex bg-gray-100 rounded-lg p-1 text-sm">
                        {(["all", "active", "inactive"] as const).map((f) => (
                            <button
                                key={f}
                                onClick={() => setFilter(f)}
                                className={`flex-1 py-1 rounded-md font-medium capitalize transition-colors ${
                                    filter === f ? "bg-white text-gray-900 shadow-sm" : "text-gray-500 hover:text-gray-700"
                                }`}
                            >
                                {f}
                            </button>
                        ))}
                    </div>

                    {/* Zone cards */}
                    <div className="flex flex-col gap-3 max-h-[calc(100vh-280px)] overflow-y-auto pr-1">
                        {filteredZones.length === 0 ? (
                            <div className="text-center text-gray-400 py-12">
                                <div className="text-4xl mb-3">🗺</div>
                                <p>No zones found</p>
                                <Link href="/zones/new" className="text-blue-600 hover:underline text-sm mt-1 inline-block">
                                    Create your first zone
                                </Link>
                            </div>
                        ) : (
                            filteredZones.map((zone) => (
                                <div
                                    key={zone.id}
                                    onClick={() => setSelectedZone(selectedZone?.id === zone.id ? null : zone)}
                                    className={`bg-white rounded-xl border-2 transition-all cursor-pointer p-4 hover:shadow-md ${
                                        selectedZone?.id === zone.id ? "border-blue-400 shadow-md" : "border-gray-100"
                                    }`}
                                >
                                    <div className="flex items-start justify-between gap-2">
                                        <div className="flex items-center gap-3 min-w-0">
                                            <div
                                                className="w-4 h-4 rounded-full flex-shrink-0 ring-2 ring-white shadow"
                                                style={{ backgroundColor: zone.color }}
                                            />
                                            <div className="min-w-0">
                                                <h3 className="font-semibold text-gray-900 text-sm truncate">{zone.name}</h3>
                                                {zone.description && (
                                                    <p className="text-xs text-gray-500 truncate mt-0.5">{zone.description}</p>
                                                )}
                                            </div>
                                        </div>
                                        <span
                                            className={`text-xs font-medium px-2 py-0.5 rounded-full flex-shrink-0 ${
                                                zone.active ? "bg-green-100 text-green-700" : "bg-gray-100 text-gray-500"
                                            }`}
                                        >
                      {zone.active ? "Active" : "Inactive"}
                    </span>
                                    </div>

                                    <div className="mt-3 flex items-center gap-1 text-xs text-gray-500">
                                        <svg xmlns="http://www.w3.org/2000/svg" className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                                        </svg>
                                        {zone.coordinates.length} vertices
                                    </div>

                                    {/* Actions */}
                                    <div
                                        className="mt-3 flex items-center gap-2"
                                        onClick={(e) => e.stopPropagation()}
                                    >
                                        <Link
                                            href={`/zones/${zone.id}/edit`}
                                            className="flex-1 text-center text-xs font-medium text-blue-600 hover:text-blue-700 bg-blue-50 hover:bg-blue-100 py-1.5 rounded-lg transition-colors"
                                        >
                                            Edit
                                        </Link>
                                        <button
                                            onClick={() => handleToggle(zone)}
                                            className="flex-1 text-xs font-medium text-gray-600 hover:text-gray-700 bg-gray-50 hover:bg-gray-100 py-1.5 rounded-lg transition-colors"
                                        >
                                            {zone.active ? "Deactivate" : "Activate"}
                                        </button>
                                        <button
                                            onClick={() => handleDelete(zone)}
                                            className="flex-1 text-xs font-medium text-red-600 hover:text-red-700 bg-red-50 hover:bg-red-100 py-1.5 rounded-lg transition-colors"
                                        >
                                            Delete
                                        </button>
                                    </div>
                                </div>
                            ))
                        )}
                    </div>
                </div>

                {/* Right panel: map */}
                <div className="lg:col-span-2">
                    <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-4">
                        <div className="flex items-center justify-between mb-3">
                            <h2 className="font-semibold text-gray-900">Map Overview</h2>
                            {selectedZone && (
                                <div className="flex items-center gap-2 text-sm">
                                    <div className="w-3 h-3 rounded-full" style={{ backgroundColor: selectedZone.color }} />
                                    <span className="text-gray-600">Viewing: <strong>{selectedZone.name}</strong></span>
                                </div>
                            )}
                        </div>
                        <ZoneMap
                            zones={zones}
                            readOnly
                            height="h-[calc(100vh-220px)]"
                            onZoneClick={(z) => setSelectedZone(selectedZone?.id === z.id ? null : z)}
                        />
                        <p className="text-xs text-gray-400 mt-2 text-center">
                            Click a polygon on the map or a zone card to highlight it
                        </p>
                    </div>
                </div>
            </div>
        </Layout>
    );
}