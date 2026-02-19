// frontend/components/Layout.tsx
import React, { useEffect, useState } from "react";
import { usePage, Link } from "@inertiajs/react";
import { FlashMessages } from "@/types";

interface Props {
    children: React.ReactNode;
    title?: string;
}

export default function Layout({ children, title }: Props) {
    const { flash } = usePage<{ flash: FlashMessages }>().props;
    const [visible, setVisible] = useState(!!flash?.notice || !!flash?.alert);

    useEffect(() => {
        if (flash?.notice || flash?.alert) {
            setVisible(true);
            const t = setTimeout(() => setVisible(false), 4000);
            return () => clearTimeout(t);
        }
    }, [flash]);

    return (
        <div className="min-h-screen bg-gray-50">
            {/* Navbar */}
            <nav className="bg-white border-b border-gray-200 shadow-sm">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex items-center justify-between h-16">
                    <Link href="/" className="flex items-center gap-2 text-blue-600 font-bold text-xl hover:text-blue-700">
                        <svg xmlns="http://www.w3.org/2000/svg" className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 20l-5.447-4.724A1 1 0 013 14.382V5a1 1 0 011-1h4m0 16v-5a1 1 0 011-1h4a1 1 0 011 1v5m0 0h4a1 1 0 001-1V5a1 1 0 00-1-1h-4m-4 0V3" />
                        </svg>
                        Contribution Zones
                    </Link>
                    <div className="flex items-center gap-4">
                        <Link href="/" className="text-gray-600 hover:text-blue-600 font-medium text-sm transition-colors">
                            All Zones
                        </Link>
                        <Link
                            href="/zones/new"
                            className="bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium px-4 py-2 rounded-lg transition-colors flex items-center gap-1"
                        >
                            <span className="text-lg leading-none">+</span> New Zone
                        </Link>
                    </div>
                </div>
            </nav>

            {/* Flash */}
            {visible && (flash?.notice || flash?.alert) && (
                <div className={`max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-4`}>
                    <div
                        className={`flex items-center justify-between px-4 py-3 rounded-lg text-sm font-medium ${
                            flash.notice
                                ? "bg-green-50 text-green-800 border border-green-200"
                                : "bg-red-50 text-red-800 border border-red-200"
                        }`}
                    >
                        <span>{flash.notice || flash.alert}</span>
                        <button onClick={() => setVisible(false)} className="ml-4 text-current opacity-60 hover:opacity-100">✕</button>
                    </div>
                </div>
            )}

            {/* Page title */}
            {title && (
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-6">
                    <h1 className="text-2xl font-bold text-gray-900">{title}</h1>
                </div>
            )}

            {/* Content */}
            <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
                {children}
            </main>
        </div>
    );
}