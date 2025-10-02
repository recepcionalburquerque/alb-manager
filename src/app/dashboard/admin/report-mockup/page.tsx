// src/app/dashboard/admin/report-mockup/page.tsx
'use client';

import { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Search, FileText } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";

export default function ReportMockupPage() {
    const [searchQuery, setSearchQuery] = useState('');

    return (
        <div className="p-4 md:p-8 space-y-8 bg-gray-50 min-h-screen">
            <div className="text-center max-w-4xl mx-auto mb-4">
                <h1 className="text-3xl font-headline font-bold flex items-center justify-center gap-3">
                    <FileText className="h-8 w-8" />
                    Simulación: Generador de Informes Técnicos
                </h1>
                <p className="text-muted-foreground mt-2">
                    Esta es una simulación visual para la nueva herramienta de creación de informes finales para clientes.
                    Nada aquí es funcional, su propósito es validar el flujo de trabajo y el diseño.
                </p>
            </div>

            <Card className="w-full max-w-4xl mx-auto">
                <CardHeader>
                    <CardTitle>Buscador de Orden de Trabajo</CardTitle>
                    <CardDescription>
                        Ingrese el número de la OT para la cual desea generar un informe técnico.
                    </CardDescription>
                </CardHeader>
                <CardContent>
                    <div className="flex flex-col sm:flex-row items-end gap-4">
                        <div className="grid gap-2 w-full sm:flex-1">
                            <Label htmlFor="ot-search-input">Número de OT</Label>
                            <Input
                                id="ot-search-input"
                                placeholder="Ej: 25-0123"
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                            />
                        </div>
                        <div className="w-full sm:w-auto">
                            <Button className="w-full">
                                <Search className="mr-2 h-4 w-4" />
                                Cargar Datos de OT
                            </Button>
                        </div>
                    </div>
                </CardContent>
            </Card>

            <Alert variant="default" className="max-w-4xl mx-auto bg-blue-50 border-blue-200 text-blue-800 [&>svg]:text-blue-600">
                <Search className="h-4 w-4" />
                <AlertTitle>Paso Siguiente</AlertTitle>
                <AlertDescription>
                    Una vez que se carguen los datos, aquí se mostrará el formulario completo para editar y seleccionar las secciones del informe final, incluyendo descripciones de tareas, imágenes y datos de ensayos.
                </AlertDescription>
            </Alert>
        </div>
    );
}
