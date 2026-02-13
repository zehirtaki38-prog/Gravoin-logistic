"use client";

import { useEffect, useState } from "react";
import { db } from "@/lib/db";

export default function DebugPage() {
    const [result, setResult] = useState<any>(null);

    useEffect(() => {
        async function check() {
            const active = await db.loads.toArray();
            const archived = await db.archived_loads.toArray();

            const janActive = active.filter((l) => l.date && l.date.includes("2026-01")).length;
            const janArchived = archived.filter((l) => l.archive_year === 2026 && l.archive_month === 1).length;

            setResult({
                activeCount: janActive,
                archivedCount: janArchived,
            });
        }

        check();
    }, []);

    if (!result) return <div>Checking database...</div>;

    return (
        <div className="p-10 font-mono">
            <h1 className="text-xl font-bold mb-4">Database Check Results</h1>
            <ul className="list-disc pl-5">
                <li>
                    <strong>Active January Loads:</strong> <span id="active-count">{result.activeCount}</span>
                </li>
                <li>
                    <strong>Archived January Loads:</strong> <span id="archived-count">{result.archivedCount}</span>
                </li>
            </ul>
        </div>
    );
}
