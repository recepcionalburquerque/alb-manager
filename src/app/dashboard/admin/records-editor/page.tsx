// src/app/dashboard/admin/records-editor/page.tsx
'use client';

import { useState, useMemo } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { FileClock, Search, Loader2, ServerCrash, Wrench, User, Clock } from 'lucide-react';
import { getOtForEditor, getTasksForOtEditor } from '@/lib/firestore';
import type { OT } from '@/app/dashboard/ots/page';
import type { CompletedTask } from '@/app/dashboard/tasks/current/page';
import { formatHoursAndMinutes } from '@/lib/utils';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { userDatabase } from '@/lib/mock-data';

const getStatusColor = (status: string) => {
    switch (status) {
        case 'En Proceso': return "bg-blue-500 text-white hover:bg-blue-500";
        case 'Finalizado': return "bg-green-700 text-white hover:bg-green-700";
        default: return "bg-gray-400";
    }
};

const getTaskStatusColor = (status: string) => {
    switch (status) {
        case 'Finalizada': return "bg-green-600";
        case 'Transferida': return "bg-blue-500";
        case 'En Proceso': return "bg-yellow-500 text-black";
        case 'Pendiente': return "bg-gray-400";
        default: return "bg-gray-700";
    }
}

const getPerformance = (ideal: number | null, real: number) => {
    if (ideal === null || ideal === 0) return 'N/A';
    const ratio = real / ideal;
    if (ratio < 0.9) return 'Eficiente';
    if (ratio <= 1.1) return 'Normal';
    return 'Lento';
};

const getPerformanceColor = (performance: string) => {
    switch (performance) {
        case 'Eficiente': return "bg-green-500 hover:bg-green-500 text-white";
        case 'Normal': return "bg-yellow-500 hover:bg-yellow-500 text-white";
        case 'Lento': return "bg-red-500 hover:bg-red-500 text-white";
        default: return "bg-gray-400";
    }
};

export default function RecordsEditorPage() {
    const [otId, setOtId] = useState('');
    const [foundOt, setFoundOt] = useState<OT | null>(null);
    const [otTasks, setOtTasks] = useState<CompletedTask[]>([]);
    const [isLoading, setIsLoading] = useState(false);
    const [searchError, setSearchError] = useState<string | null>(null);

    const handleSearch = async () => {
        if (!otId.trim()) {
            setSearchError("Por favor, ingrese un número de OT.");
            return;
        }
        setIsLoading(true);
        setSearchError(null);
        setFoundOt(null);
        setOtTasks([]);

        try {
            const resultOt = await getOtForEditor(otId.trim().toUpperCase());
            if (resultOt) {
                setFoundOt(resultOt);
                const tasks = await getTasksForOtEditor(resultOt.id);
                setOtTasks(tasks);
            } else {
                setSearchError("OT no encontrada o su estado no es 'En Proceso' o 'Finalizado'.");
            }
        } catch (error) {
            console.error("Error searching for OT:", error);
            setSearchError("Ocurrió un error al buscar la OT.");
        } finally {
            setIsLoading(false);
        }
    };
    
    const getDisplayRpm = (ot: OT) => {
        if (ot.rpm === 'Otras' && ot.customRpm) return `${ot.customRpm} RPM`;
        if (ot.rpm === 'N/A') return 'N/A';
        return `${ot.rpm} RPM`;
    };

    const timeSummary = useMemo(() => {
        if (!foundOt || otTasks.length === 0) return { real: 0, ideal: 0, performance: 'N/A' };
        
        const real = otTasks
            .filter(t => t.status === 'Finalizada')
            .reduce((sum, task) => sum + (task.actualTime || 0), 0) / 3600;

        const ideal = otTasks
            .filter(t => t.status === 'Finalizada' || t.status === 'Pendiente')
            .reduce((sum, task) => sum + (task.suggestedTime || 0), 0);

        return {
            real,
            ideal,
            performance: getPerformance(ideal, real),
        };
    }, [foundOt, otTasks]);
    
    const getUserName = (userId: string) => userDatabase.users.find(u => u.id === userId)?.name || 'N/A';

    return (
        <div className="p-4 md:p-8 space-y-8">
            <div>
                <h1 className="text-3xl font-headline font-bold flex items-center gap-2">
                    <FileClock /> Editor de Registros de Tiempos
                </h1>
                <p className="text-muted-foreground mt-1">
                    Herramienta administrativa para la corrección de tiempos y estados de las tareas.
                </p>
            </div>

            <Card>
                <CardHeader>
                    <CardTitle>Buscar Orden de Trabajo</CardTitle>
                    <CardDescription>
                        Ingrese el número exacto de la OT que desea editar. La búsqueda se activa al presionar el botón "Buscar".
                    </CardDescription>
                </CardHeader>
                <CardContent>
                    <div className="flex flex-col sm:flex-row items-start gap-4">
                        <div className="grid gap-2 w-full sm:flex-1">
                            <Label htmlFor="ot-search-input">Número de OT</Label>
                            <Input
                                id="ot-search-input"
                                placeholder="Ej: 25-0123"
                                value={otId}
                                onChange={(e) => setOtId(e.target.value)}
                                onKeyDown={(e) => { if (e.key === 'Enter') handleSearch(); }}
                            />
                        </div>
                        <div className="w-full sm:w-auto self-end">
                            <Button onClick={handleSearch} disabled={isLoading} className="w-full">
                                {isLoading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Search className="mr-2 h-4 w-4" />}
                                Buscar
                            </Button>
                        </div>
                    </div>
                </CardContent>
            </Card>

            {foundOt && (
                <Card className="animate-in fade-in-50">
                    <CardHeader>
                        <div className="flex justify-between items-start">
                             <div>
                                <CardTitle>Resumen de la OT: {foundOt.id}</CardTitle>
                                <CardDescription>Cliente: {foundOt.cliente}</CardDescription>
                             </div>
                             <Badge className={getStatusColor(foundOt.status)}>{foundOt.status}</Badge>
                        </div>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm p-4 border rounded-lg bg-muted/50">
                            <div><strong className="block text-muted-foreground">Equipo:</strong> {foundOt.type}</div>
                            <div><strong className="block text-muted-foreground">Potencia:</strong> {foundOt.power}</div>
                            <div><strong className="block text-muted-foreground">Velocidad:</strong> {getDisplayRpm(foundOt)}</div>
                            <div><strong className="block text-muted-foreground">Tensión:</strong> {foundOt.tension}</div>
                        </div>
                         <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-center">
                            <div className="p-3 border rounded-lg">
                                <p className="text-sm text-muted-foreground">Tiempo Real</p>
                                <p className="text-xl font-bold font-mono">{formatHoursAndMinutes(timeSummary.real)}</p>
                            </div>
                             <div className="p-3 border rounded-lg">
                                <p className="text-sm text-muted-foreground">Tiempo Ideal</p>
                                <p className="text-xl font-bold font-mono">{formatHoursAndMinutes(timeSummary.ideal)}</p>
                            </div>
                             <div className="p-3 border rounded-lg">
                                <p className="text-sm text-muted-foreground">Calificación</p>
                                <Badge className={`${getPerformanceColor(timeSummary.performance)} text-base`}>{timeSummary.performance}</Badge>
                            </div>
                        </div>
                        <div>
                             <h4 className="text-lg font-semibold my-4">Desglose de Tareas</h4>
                             <Table>
                                <TableHeader>
                                    <TableRow>
                                        <TableHead>Tarea</TableHead>
                                        <TableHead>Operario</TableHead>
                                        <TableHead>Tiempo Real</TableHead>
                                        <TableHead>Estado</TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {otTasks.length > 0 ? (
                                        otTasks.map(task => (
                                            <TableRow key={task.uniqueId}>
                                                <TableCell className="font-medium">{task.taskName}</TableCell>
                                                <TableCell>{getUserName(task.userId)}</TableCell>
                                                <TableCell>{formatHoursAndMinutes((task.actualTime || 0) / 3600)}</TableCell>
                                                <TableCell>
                                                    <Badge className={`${getTaskStatusColor(task.completionStatus || task.status)} text-white`}>
                                                        {task.completionStatus || task.status}
                                                    </Badge>
                                                </TableCell>
                                            </TableRow>
                                        ))
                                    ) : (
                                        <TableRow>
                                            <TableCell colSpan={4} className="h-24 text-center text-muted-foreground">
                                                No se encontraron registros de tareas para esta OT.
                                            </TableCell>
                                        </TableRow>
                                    )}
                                </TableBody>
                            </Table>
                        </div>
                    </CardContent>
                </Card>
            )}

            {searchError && (
                 <Card className="border-destructive bg-destructive/10 animate-in fade-in-50">
                    <CardContent className="p-6 flex items-center gap-4">
                        <ServerCrash className="h-8 w-8 text-destructive" />
                        <div>
                            <h3 className="font-semibold text-destructive">Búsqueda sin Resultados</h3>
                            <p className="text-sm text-destructive/80">{searchError}</p>
                        </div>
                    </CardContent>
                </Card>
            )}

        </div>
    );
}
