
'use client';

import { LiveViewPanel } from '@/components/live-view-panel';

export default function OverviewPage() {
    return (
        <div className="space-y-8 p-4 md:p-6 lg:p-8">
            <div>
                <h1 className="text-3xl font-headline font-bold">Vista General</h1>
                <p className="text-muted-foreground">
                    Supervisión en tiempo real del estado de la planta.
                </p>
            </div>

            <LiveViewPanel />
        </div>
    );
}
