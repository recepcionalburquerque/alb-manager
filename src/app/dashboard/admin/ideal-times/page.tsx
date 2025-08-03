// src/app/dashboard/admin/ideal-times/page.tsx
'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from '@/components/ui/button';
import { Edit, FileUp, Search, Loader2, Info, FileDown, CheckCircle, Database } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { formatHoursAndMinutes } from '@/lib/utils';
import { availableTasks } from '@/lib/constants';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogTrigger } from '@/components/ui/dialog';
import { IdealTimeImporter } from '@/components/ideal-time-importer';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { cn } from '@/lib/utils';
import { onSnapshot, collection } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import type { IdealTime, TaskAverage } from '@/lib/firestore';
import { upsertIdealTime } from '@/lib/firestore';
import * as XLSX from 'xlsx';
import { useToast } from '@/hooks/use-toast';

const IDEAL_TIMES_PER_PAGE = 15;

const getPerformanceColor = (performance: string) => {
    switch (performance) {
        case 'Eficiente': return "bg-green-500 hover:bg-green-500 text-white";
        case 'Normal': return "bg-yellow-500 hover:bg-yellow-500 text-white";
        case 'Lento': return "bg-red-500 hover:bg-red-500 text-white";
        default: return "bg-gray-400";
    }
};

const getPerformanceFromTimes = (idealTime: number | null, actualTime: number | null) => {
    if (actualTime === null || idealTime === null || idealTime === 0) return 'N/A';
    
    const ratio = actualTime / idealTime;
    if (ratio < 0.90) return 'Eficiente';
    if (ratio <= 1.10) return 'Normal';
    return 'Lento';
};


export default function IdealTimesPage() {
    const [idealTimes, setIdealTimes] = useState<IdealTime[]>([]);
    const [taskAverages, setTaskAverages] = useState<TaskAverage[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [importDialogOpen, setImportDialogOpen] = useState(false);
    const { toast } = useToast();

    // Filters and pagination for Ideal Times
    const [idealTimeTaskSearch, setIdealTimeTaskSearch] = useState('');
    const [idealTimeHpFilter, setIdealTimeHpFilter] = useState('all');
    const [performanceFilter, setPerformanceFilter] = useState('all');
    const [idealTimeCurrentPage, setIdealTimeCurrentPage] = useState(1);
    const [editedTimes, setEditedTimes] = useState<Record<string, string>>({});

     const handleIdealTimeChange = (id: string, value: string) => {
        setEditedTimes(prev => {
            const newEdited = { ...prev };
            if (value.trim() === '') {
                delete newEdited[id];
            } else {
                newEdited[id] = value;
            }
            return newEdited;
        });
    };

    const handleSaveIdealTime = async (id: string) => {
        const newTimeStr = editedTimes[id];
        if (typeof newTimeStr === 'undefined') return;

        const newTime = parseFloat(newTimeStr.replace(',', '.'));
        if (isNaN(newTime) || newTime < 0) {
            toast({ title: "Error", description: "Por favor, ingrese un número válido para el tiempo.", variant: "destructive" });
            return;
        }

        const [power, ...taskParts] = id.split('-');
        const taskId = taskParts.join('-'); 
        
        const taskLabel = availableTasks.find(t => t.id === taskId)?.label || taskId;
        
        const idealTimeDoc: IdealTime = { id, power, task: taskLabel, time: newTime };
        
        try {
            await upsertIdealTime(idealTimeDoc);
            setEditedTimes(prev => {
                const newEdited = { ...prev };
                delete newEdited[id];
                return newEdited;
            });
            toast({
                title: <div className="flex items-center gap-2"><CheckCircle className="h-5 w-5 text-green-600" /><span>Tiempo Guardado</span></div>,
                description: `El tiempo para ${taskLabel} en ${power} fue actualizado.`
            });
        } catch (error) {
            console.error("Error saving ideal time:", error);
            toast({ title: "Error", description: "No se pudo guardar el tiempo ideal.", variant: "destructive" });
        }
    };

     const handleSaveAllIdealTimes = async () => {
        const promises = Object.entries(editedTimes).map(([id, timeStr]) => {
            const newTime = parseFloat(timeStr.replace(',', '.'));
            if (isNaN(newTime) || newTime < 0) return Promise.resolve();
            const [power, ...taskParts] = id.split('-');
            const taskId = taskParts.join('-');
            const taskLabel = availableTasks.find(t => t.id === taskId)?.label || taskId;
            const idealTimeDoc: IdealTime = { id, power, task: taskLabel, time: newTime };
            return upsertIdealTime(idealTimeDoc);
        });
        
        try {
            await Promise.all(promises);
            setEditedTimes({});
            toast({
                title: <div className="flex items-center gap-2"><CheckCircle className="h-5 w-5 text-green-600" /><span>Guardado Masivo Exitoso</span></div>,
                description: `${promises.length} tiempos han sido actualizados.`
            });
        } catch (error) {
             toast({ title: "Error", description: "Algunos tiempos no se pudieron guardar.", variant: "destructive" });
        }
    };

    useEffect(() => {
        setIsLoading(true);

        const idealTimesUnsubscribe = onSnapshot(collection(db, 'idealTimes'), (snapshot) => {
            setIdealTimes(snapshot.docs.map(doc => doc.data() as IdealTime));
            if (isLoading) setIsLoading(false);
        });

        const taskAveragesUnsubscribe = onSnapshot(collection(db, 'taskAverages'), (snapshot) => {
            setTaskAverages(snapshot.docs.map(doc => doc.data() as TaskAverage));
        });

        return () => {
            idealTimesUnsubscribe();
            taskAveragesUnsubscribe();
        };
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    const idealTimesMap = useMemo(() => {
        const map = new Map<string, IdealTime>();
        idealTimes.forEach(it => map.set(it.id, it));
        return map;
    }, [idealTimes]);

    const averagesMap = useMemo(() => {
        const map = new Map<string, TaskAverage>();
        taskAverages.forEach(avg => map.set(avg.id, avg));
        return map;
    }, [taskAverages]);
    
    const hpOptions = useMemo(() => {
        const allHps = [...new Set(idealTimes.map(it => it.power))];
        allHps.sort((a, b) => {
            const numA = parseFloat(a.replace(' HP', ''));
            const numB = parseFloat(b.replace(' HP', ''));
            if (isNaN(numA)) return 1;
            if (isNaN(numB)) return -1;
            return numA - numB;
        });
        return allHps;
    }, [idealTimes]);

    const filteredIdealTimes = useMemo(() => {
        const allCombinations = hpOptions.flatMap(hp => 
            availableTasks.map(task => {
                const id = `${hp}-${task.id}`;
                const idealTime = idealTimesMap.get(id);
                const averageData = averagesMap.get(id);

                return {
                    id,
                    hp,
                    task: task.label,
                    taskId: task.id,
                    time: idealTime?.time ?? null,
                    averageTime: averageData ? averageData.averageTime / 3600 : null, // Convert seconds to hours
                    taskCount: averageData?.taskCount ?? 0,
                };
            })
        );
        
        return allCombinations.filter(item => {
            const searchMatch = idealTimeTaskSearch === '' || item.task.toLowerCase().includes(idealTimeTaskSearch.toLowerCase());
            const hpMatch = idealTimeHpFilter === 'all' || item.hp === idealTimeHpFilter;
            const performance = getPerformanceFromTimes(item.time, item.averageTime);
            const performanceMatch = performanceFilter === 'all' || performance === performanceFilter;

            return searchMatch && hpMatch && performanceMatch;
        });

    }, [idealTimeTaskSearch, idealTimeHpFilter, performanceFilter, idealTimesMap, averagesMap, hpOptions]);
    
    const paginatedIdealTimes = useMemo(() => {
        const startIndex = (idealTimeCurrentPage - 1) * IDEAL_TIMES_PER_PAGE;
        return filteredIdealTimes.slice(startIndex, startIndex + IDEAL_TIMES_PER_PAGE);
    }, [filteredIdealTimes, idealTimeCurrentPage]);
    
    const totalIdealTimePages = Math.ceil(filteredIdealTimes.length / IDEAL_TIMES_PER_PAGE);

    const isAnyTimeEdited = Object.keys(editedTimes).length > 0;

    const handleExportIdealTimes = () => {
        if (filteredIdealTimes.length === 0) {
            toast({
                title: "No hay datos para exportar",
                description: "Ajuste los filtros si es necesario.",
                variant: "default",
            });
            return;
        }

        const dataToExport = filteredIdealTimes.map(item => ({
            'Potencia': item.hp,
            'Tarea': item.task,
            'Tiempo Ideal (horas)': item.time !== null ? String(item.time).replace('.', ',') : '',
            'Promedio Real (horas)': item.averageTime !== null ? String(item.averageTime).replace('.', ',') : '',
            'Cantidad de Tareas': item.taskCount,
        }));

        const ws = XLSX.utils.json_to_sheet(dataToExport);
        const wb = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(wb, ws, "Tiempos Ideales");
        XLSX.writeFile(wb, "tiempos_ideales_export.xlsx");
    };

    return (
        <div className="space-y-8 p-4 md:p-6 lg:p-8">
            <Card>
                <CardHeader className="flex flex-col md:flex-row md:items-start md:justify-between gap-4">
                    <div>
                        <CardTitle className="flex items-center gap-2"><Database /> Gestión de Tiempos Ideales</CardTitle>
                        <CardDescription>Modificar los tiempos de trabajo sugeridos y comparar con promedios reales.</CardDescription>
                    </div>
                     <div className="flex flex-col sm:flex-row items-center gap-2 w-full sm:w-auto">
                        <Button variant="outline" onClick={handleExportIdealTimes}><FileDown className="mr-2 h-4 w-4" /> Exportar</Button>
                        <Dialog open={importDialogOpen} onOpenChange={setImportDialogOpen}>
                            <DialogTrigger asChild>
                                <Button variant="outline"><FileUp className="mr-2 h-4 w-4" /> Importar</Button>
                            </DialogTrigger>
                            <DialogContent>
                                <DialogHeader>
                                    <DialogTitle>Importar Tiempos Ideales desde Excel</DialogTitle>
                                    <DialogDescription>
                                        Suba un archivo .xlsx para cargar o actualizar los tiempos ideales en lote.
                                    </DialogDescription>
                                </DialogHeader>
                                <IdealTimeImporter onImport={() => {
                                    setImportDialogOpen(false);
                                }}/>
                            </DialogContent>
                        </Dialog>
                         {isAnyTimeEdited && <Button onClick={handleSaveAllIdealTimes}>Guardar Cambios</Button>}
                    </div>
                </CardHeader>
                <CardContent>
                    <div className="flex flex-col sm:flex-row gap-2 mb-4">
                        <div className="relative">
                            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                            <Input
                                type="search"
                                placeholder="Buscar por tarea..."
                                className="pl-8 sm:w-[250px]"
                                value={idealTimeTaskSearch}
                                onChange={(e) => {
                                    setIdealTimeTaskSearch(e.target.value);
                                    setIdealTimeCurrentPage(1);
                                }}
                            />
                        </div>
                        <Select value={idealTimeHpFilter} onValueChange={(value) => {
                            setIdealTimeHpFilter(value);
                            setIdealTimeCurrentPage(1);
                        }}>
                            <SelectTrigger className="w-full sm:w-[180px]">
                                <SelectValue placeholder="Filtrar por potencia" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="all">Todas las potencias</SelectItem>
                                {hpOptions.map(hp => <SelectItem key={hp} value={hp}>{hp}</SelectItem>)}
                            </SelectContent>
                        </Select>
                        <Select value={performanceFilter} onValueChange={(value) => {
                            setPerformanceFilter(value);
                            setIdealTimeCurrentPage(1);
                        }}>
                            <SelectTrigger className="w-full sm:w-[180px]">
                                <SelectValue placeholder="Filtrar por calificación" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="all">Todas las calificaciones</SelectItem>
                                <SelectItem value="Eficiente">Eficiente</SelectItem>
                                <SelectItem value="Normal">Normal</SelectItem>
                                <SelectItem value="Lento">Lento</SelectItem>
                            </SelectContent>
                        </Select>
                    </div>
                     {isLoading ? (
                        <div className="flex justify-center items-center h-40">
                            <Loader2 className="h-8 w-8 animate-spin" />
                        </div>
                     ) : (
                    <div className="rounded-md border">
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead>Potencia</TableHead>
                                    <TableHead>Tarea</TableHead>
                                    <TableHead>T. Esperado (Ideal)</TableHead>
                                    <TableHead>Nuevo Tiempo (hs)</TableHead>
                                    <TableHead>Promedio Real</TableHead>
                                    <TableHead className="text-right">Acción</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                               {paginatedIdealTimes.length > 0 ? paginatedIdealTimes.map((item) => {
                                   const avgPerformance = getPerformanceFromTimes(item.time, item.averageTime);
                                   const isEdited = typeof editedTimes[item.id] !== 'undefined';
                                   return (
                                    <TableRow key={item.id} className={isEdited ? 'bg-primary/5' : ''}>
                                       <TableCell>{item.hp}</TableCell>
                                       <TableCell>{item.task}</TableCell>
                                       <TableCell>
                                           <div className="h-10 flex items-center px-3 rounded-md border border-input bg-muted/50 text-sm">
                                               {formatHoursAndMinutes(item.time)}
                                           </div>
                                       </TableCell>
                                       <TableCell>
                                            <Input 
                                                className={cn("max-w-[120px]", isEdited && "border-primary ring-1 ring-primary")} 
                                                value={editedTimes[item.id] || ''}
                                                onChange={(e) => handleIdealTimeChange(item.id, e.target.value)}
                                                placeholder="Ej: 2,5"
                                            />
                                        </TableCell>
                                       <TableCell>
                                            {item.averageTime !== null ? (
                                                 <div className="flex items-center gap-2">
                                                    <span>{formatHoursAndMinutes(item.averageTime)}</span>
                                                    <Badge variant="default" className={getPerformanceColor(avgPerformance)}>{avgPerformance}</Badge>
                                                 </div>
                                            ) : (
                                                <span className="text-muted-foreground">Sin datos</span>
                                            )}
                                       </TableCell>
                                       <TableCell className="text-right">
                                           <Button 
                                            variant={isEdited ? "default" : "ghost"} 
                                            size="sm"
                                            onClick={() => handleSaveIdealTime(item.id)}
                                            disabled={!isEdited}
                                            >
                                            <Edit className="h-4 w-4 mr-2" />Guardar
                                           </Button>
                                       </TableCell>
                                   </TableRow>
                               );
                            }) : (
                                <TableRow>
                                    <TableCell colSpan={6} className="h-24 text-center">
                                        No se encontraron resultados para los filtros seleccionados.
                                    </TableCell>
                                </TableRow>
                            )}
                            </TableBody>
                        </Table>
                    </div>
                     )}
                     <div className="flex items-center justify-end space-x-2 p-4">
                        <Button
                            variant="outline"
                            size="sm"
                            onClick={() => setIdealTimeCurrentPage(prev => Math.max(prev - 1, 1))}
                            disabled={idealTimeCurrentPage === 1}
                        >
                            Anterior
                        </Button>
                        <span className="text-sm text-muted-foreground">
                            Página {idealTimeCurrentPage} de {totalIdealTimePages > 0 ? totalIdealTimePages : 1}
                        </span>
                        <Button
                            variant="outline"
                            size="sm"
                            onClick={() => setIdealTimeCurrentPage(prev => Math.min(prev + 1, totalIdealTimePages))}
                            disabled={idealTimeCurrentPage === totalIdealTimePages || totalIdealTimePages === 0}
                        >
                            Siguiente
                        </Button>
                    </div>
                </CardContent>
            </Card>
        </div>
    );
}