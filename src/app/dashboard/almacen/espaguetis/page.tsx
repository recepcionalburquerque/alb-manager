
// src/app/dashboard/almacen/espaguetis/page.tsx
'use client';

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { AudioWaveform } from "lucide-react";

export default function EspaguetisPage() {
    return (
        <div className="p-4 md:p-8 space-y-8">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                <div>
                    <h1 className="text-3xl font-headline font-bold flex items-center gap-2"><AudioWaveform /> Gestión de Espaguetis Aislantes</h1>
                    <p className="text-muted-foreground">Inventario y control de stock de espaguetis aislantes.</p>
                </div>
            </div>
            <Card>
                <CardHeader>
                    <CardTitle>Inventario de Espaguetis</CardTitle>
                </CardHeader>
                <CardContent>
                    <div className="text-center py-20 text-muted-foreground">
                        <p className="font-semibold">Sección en construcción</p>
                        <p className="text-sm">Esta funcionalidad estará disponible próximamente.</p>
                    </div>
                </CardContent>
            </Card>
        </div>
    );
}
