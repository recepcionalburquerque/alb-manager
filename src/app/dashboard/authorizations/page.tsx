
'use client';

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export default function AuthorizationsPage() {
    return (
        <div className="space-y-8">
            <div>
                <h1 className="text-3xl font-headline font-bold">Gestión de Autorizaciones</h1>
                <p className="text-muted-foreground">
                    Aquí se gestionarán las solicitudes y autorizaciones pendientes.
                </p>
            </div>
            <Card>
                <CardHeader>
                    <CardTitle>Autorizaciones Pendientes</CardTitle>
                    <CardDescription>
                        Funcionalidad en construcción.
                    </CardDescription>
                </CardHeader>
                <CardContent>
                    <div className="flex items-center justify-center h-48 border-2 border-dashed rounded-lg">
                        <p className="text-muted-foreground">Próximamente: listado de autorizaciones.</p>
                    </div>
                </CardContent>
            </Card>
        </div>
    );
}
