'use client';

import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { FileText, Printer, FileDown } from "lucide-react";

export default function FormsMockupPage() {
    const [activeForm, setActiveForm] = useState('inspeccion');

    return (
        <div className="p-4 md:p-8 space-y-8 bg-gray-100 min-h-screen">
            <div className="max-w-5xl mx-auto flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                    <h1 className="text-3xl font-headline font-bold flex items-center gap-2">
                        <FileText className="text-primary" /> Simulador de Documentos
                    </h1>
                    <p className="text-muted-foreground mt-1">
                        Laboratorio de diseño para planillas y vales imprimibles.
                    </p>
                </div>
                <div className="flex items-center gap-2">
                    <Button variant="outline"><Printer className="mr-2 h-4 w-4" /> Imprimir Prueba</Button>
                    <Button variant="outline"><FileDown className="mr-2 h-4 w-4" /> Exportar PDF</Button>
                </div>
            </div>

            <Card className="max-w-5xl mx-auto border-none shadow-none bg-transparent">
                <CardHeader className="border bg-white rounded-t-lg shadow-sm mb-4">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                        <CardTitle className="text-lg">Configuración de la Simulación</CardTitle>
                        <div className="flex items-center gap-2 w-full sm:w-auto">
                            <span className="text-sm font-medium whitespace-nowrap">Documento:</span>
                            <Select value={activeForm} onValueChange={setActiveForm}>
                                <SelectTrigger className="w-full sm:w-[250px] bg-white">
                                    <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="inspeccion">Planilla de Inspección General</SelectItem>
                                    <SelectItem value="bobinado">Vale de Autorización de Bobinado</SelectItem>
                                    <SelectItem value="mecanizado">Vale de Autorización de Mecanizado</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>
                    </div>
                </CardHeader>
                <CardContent className="p-0 bg-gray-200 min-h-[800px] flex justify-center py-12 rounded-lg border shadow-inner">
                    {/* Contenedor Hoja A4 */}
                    <div className="bg-white w-[210mm] min-h-[297mm] shadow-2xl p-12 relative overflow-hidden flex flex-col">
                        {/* Area de Trabajo para el Diseño */}
                        <div className="flex-1 w-full border-2 border-dashed border-gray-200 rounded-lg flex items-center justify-center text-center">
                            <div className="space-y-4">
                                <div className="h-20 w-20 bg-muted rounded-full flex items-center justify-center mx-auto">
                                    <FileText className="h-10 w-10 text-muted-foreground" />
                                </div>
                                <div className="space-y-2">
                                    <h3 className="text-xl font-bold text-gray-400">Espacio de Diseño: {
                                        activeForm === 'inspeccion' ? 'Planilla de Inspección' :
                                        activeForm === 'bobinado' ? 'Vale de Bobinado' :
                                        'Vale de Mecanizado'
                                    }</h3>
                                    <p className="text-gray-400 max-w-sm mx-auto text-sm">
                                        Esta área representa una hoja A4 real (210mm x 297mm).<br/>
                                        Aquí dibujaremos la planilla exactamente como la usas hoy en papel.
                                    </p>
                                    <p className="text-primary font-medium mt-4">
                                        Esperando tus diseños para comenzar el maquetado...
                                    </p>
                                </div>
                            </div>
                        </div>
                    </div>
                </CardContent>
            </Card>
        </div>
    );
}
