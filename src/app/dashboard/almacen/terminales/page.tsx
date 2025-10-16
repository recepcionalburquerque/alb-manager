
// src/app/dashboard/almacen/terminales/page.tsx
'use client';

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Voicemail } from "lucide-react";

export default function TerminalesPage() {
    return (
        <div className="p-4 md:p-8 space-y-8">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                <div>
                    <h1 className="text-3xl font-headline font-bold flex items-center gap-2"><Voicemail /> Gestión de Terminales</h1>
                    <p className="text-muted-foreground">Inventario y control de stock de terminales.</p>
                </div>
            </div>
            <Card>
                <CardHeader>
                    <CardTitle>Inventario de Terminales</CardTitle>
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
