
// src/app/dashboard/admin/records-editor-ot/page.tsx
'use client';

import { useState, useMemo, useEffect, useTransition } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { FileClock, Search, Loader2, ServerCrash, User, Clock, MoreVertical, ChevronsUpDown, Edit, Save, X, Trash2, PlusCircle } from 'lucide-react';
import { getOtForEditor, getTasksForOtEditor, getTaskHistoryDetails, updateTimelineEvent, deleteTaskSession, addTaskSession, onUserMetadataChange } from '@/lib/firestore';
import type { OT, CompletedTask, TaskHistoryDetail, TimelineEvent } from '@/lib/types';
import { formatHoursAndMinutes } from '@/lib/utils';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { userDatabase } from '@/lib/mock-data';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { format, parseISO } from 'date-fns';
import { es } from 'date-fns/locale';
import { useToast } from '@/hooks/use-toast';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from '@/components/ui/alert-dialog';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

const operators = userDatabase.users.filter(u => u.role === 'Operario');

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

const formatForInput = (timestamp: number) => {
    const date = new Date(timestamp);
    // Adjust for local timezone offset before formatting
    const offset = date.getTimezoneOffset() * 60000;
    const localDate = new Date(date.getTime() - offset);
    return localDate.toISOString().slice(0, 16);
};


// New component for session details
const SessionDetails = ({ task, onDataChange }: { task: CompletedTask, onDataChange: () => void }) => {
    const { toast } = useToast();
    const [sessions, setSessions] = useState<TaskHistoryDetail[]>([]);
    const [isLoading, setIsLoading] = useState(false);
    const [isProcessing, startTransition] = useTransition();

    // State for editing
    const [editingSessionId, setEditingSessionId] = useState<string | null>(null);
    const [editedSession, setEditedSession] = useState<{ startTime: string, endTime: string } | null>(null);
    const [originalSessionForConfirm, setOriginalSessionForConfirm] = useState<TaskHistoryDetail | null>(null);
    const [sessionToDelete, setSessionToDelete] = useState<TaskHistoryDetail | null>(null);
    const [isConfirmAlertOpen, setIsConfirmAlertOpen] = useState(false);
    const [isDeleteAlertOpen, setIsDeleteAlertOpen] = useState(false);


    useEffect(() => {
        setIsLoading(true);
        getTaskHistoryDetails(task.uniqueId)
            .then(data => {
                // Sort sessions by start time before setting them
                const sortedData = data.sort((a, b) => a.startTime - b.startTime);
                setSessions(sortedData);
            })
            .catch(console.error)
            .finally(() => setIsLoading(false));
    }, [task.uniqueId]);
    
    const handleEditClick = (session: TaskHistoryDetail) => {
        setEditingSessionId(session.id);
        setEditedSession({
            startTime: formatForInput(session.startTime),
            endTime: formatForInput(session.endTime),
        });
    };

    const handleCancelEdit = () => {
        setEditingSessionId(null);
        setEditedSession(null);
    };

    const handleOpenConfirmDialog = () => {
        if (!editedSession || !editingSessionId) return;
        setOriginalSessionForConfirm(sessions.find(s => s.id === editingSessionId) || null);
        setIsConfirmAlertOpen(true);
    };

    const handleConfirmSave = () => {
        if (!editedSession || !editingSessionId || !task.uniqueId || !originalSessionForConfirm) return;

        startTransition(async () => {
            try {
                const newStartTime = new Date(editedSession.startTime).getTime();
                const newEndTime = new Date(editedSession.endTime).getTime();
                
                const eventToUpdate: TimelineEvent = {
                    ...originalSessionForConfirm,
                    type: 'task',
                    taskId: task.uniqueId,
                    taskName: task.taskName,
                    otId: task.otId,
                    details: task.details,
                };

                await updateTimelineEvent(task.userId, eventToUpdate, newStartTime, newEndTime);
                
                toast({
                    title: "Sesión Actualizada",
                    description: "El registro de tiempo ha sido modificado y los totales recalculados.",
                });
                onDataChange(); // Notify parent to refresh data
            } catch (error) {
                const errorMessage = error instanceof Error ? error.message : "No se pudo guardar la sesión.";
                toast({ title: "Error al Guardar", description: errorMessage, variant: "destructive" });
            } finally {
                setIsConfirmAlertOpen(false);
                setEditingSessionId(null);
                setEditedSession(null);
                setOriginalSessionForConfirm(null);
            }
        });
    };
    
    const handleDeleteSession = (session: TaskHistoryDetail) => {
        setSessionToDelete(session);
        setIsDeleteAlertOpen(true);
    };

    const handleConfirmDelete = () => {
        if (!sessionToDelete || !task.uniqueId) return;

        startTransition(async () => {
            try {
                await deleteTaskSession(task.uniqueId, sessionToDelete.id);
                toast({
                    title: "Sesión Eliminada",
                    description: "El registro de tiempo ha sido eliminado permanentemente.",
                });
                onDataChange();
            } catch (error) {
                 const errorMessage = error instanceof Error ? error.message : "No se pudo eliminar la sesión.";
                toast({ title: "Error al Eliminar", description: errorMessage, variant: "destructive" });
            } finally {
                setIsDeleteAlertOpen(false);
                setSessionToDelete(null);
                 setEditingSessionId(null);
                setEditedSession(null);
            }
        });
    };

    return (
        <div className="p-4 bg-muted/50">
            {isLoading ? (
                <div className="flex items-center justify-center p-4">
                    <Loader2 className="h-5 w-5 animate-spin" />
                </div>
            ) : sessions.length > 0 ? (
                <Table>
                    <TableHeader>
                        <TableRow>
                            <TableHead>Inicio</TableHead>
                            <TableHead>Fin</TableHead>
                            <TableHead>Duración</TableHead>
                            <TableHead className="text-right">Acciones</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {sessions.map((session, index) => (
                             editingSessionId === session.id ? (
                                <TableRow key={session.id} className="bg-card">
                                    <TableCell>
                                        <Input type="datetime-local" value={editedSession?.startTime} onChange={(e) => setEditedSession(prev => ({...prev!, startTime: e.target.value}))} />
                                    </TableCell>
                                    <TableCell>
                                        <Input type="datetime-local" value={editedSession?.endTime} onChange={(e) => setEditedSession(prev => ({...prev!, endTime: e.target.value}))} />
                                    </TableCell>
                                    <TableCell>—</TableCell>
                                    <TableCell className="text-right space-x-1">
                                         <Button size="icon" variant="destructive" onClick={() => handleDeleteSession(session)}><Trash2 className="h-4 w-4" /></Button>
                                         <Button size="icon" variant="ghost" onClick={handleCancelEdit}><X className="h-4 w-4" /></Button>
                                         <Button size="icon" variant="default" onClick={handleOpenConfirmDialog}><Save className="h-4 w-4" /></Button>
                                    </TableCell>
                                </TableRow>
                            ) : (
                            <TableRow key={session.id}>
                                <TableCell>{format(new Date(session.startTime), 'EEE dd/MM/yy, HH:mm', { locale: es })}</TableCell>
                                <TableCell>{format(new Date(session.endTime), 'EEE dd/MM/yy, HH:mm', { locale: es })}</TableCell>
                                <TableCell>{formatHoursAndMinutes(session.duration / 3600)}</TableCell>
                                <TableCell className="text-right">
                                    <Button size="sm" variant="outline" onClick={() => handleEditClick(session)}>
                                        <Edit className="mr-2 h-4 w-4" /> Editar
                                    </Button>
                                </TableCell>
                            </TableRow>
                            )
                        ))}
                    </TableBody>
                </Table>
            ) : (
                <p className="text-center text-sm text-muted-foreground p-4">
                    No hay desglose de sesiones disponible. Puede añadir una manualmente.
                </p>
            )}
            
            <AlertDialog open={isConfirmAlertOpen} onOpenChange={setIsConfirmAlertOpen}>
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>Confirmar Cambios</AlertDialogTitle>
                        <AlertDialogDescription>
                            Está a punto de modificar esta sesión de trabajo. Esta acción recalculará el tiempo total de la tarea.
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    {originalSessionForConfirm && editedSession && (
                        <div className="my-4 text-sm space-y-2">
                            <div>
                                <p className="font-semibold">Inicio:</p>
                                <p>Anterior: <span className="font-mono">{format(new Date(originalSessionForConfirm.startTime), 'dd/MM/yy HH:mm', { locale: es })}</span></p>
                                <p>Nuevo: <span className="font-mono">{format(parseISO(editedSession.startTime), 'dd/MM/yy HH:mm', { locale: es })}</span></p>
                            </div>
                            <div>
                                <p className="font-semibold">Fin:</p>
                                <p>Anterior: <span className="font-mono">{format(new Date(originalSessionForConfirm.endTime), 'dd/MM/yy HH:mm', { locale: es })}</span></p>
                                <p>Nuevo: <span className="font-mono">{format(parseISO(editedSession.endTime), 'dd/MM/yy HH:mm', { locale: es })}</span></p>
                            </div>
                        </div>
                    )}
                    <AlertDialogFooter>
                        <AlertDialogCancel>Cancelar</AlertDialogCancel>
                        <AlertDialogAction onClick={handleConfirmSave} disabled={isProcessing}>
                            {isProcessing && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                            Sí, guardar cambios
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
            
             <AlertDialog open={isDeleteAlertOpen} onOpenChange={setIsDeleteAlertOpen}>
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>¿Está seguro de eliminar esta sesión?</AlertDialogTitle>
                        <AlertDialogDescription>
                           Esta acción no se puede deshacer. Se eliminará permanentemente la sesión de trabajo de <strong>{formatHoursAndMinutes((sessionToDelete?.duration || 0) / 3600)}</strong>. Esto afectará el tiempo total de la tarea.
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel>Cancelar</AlertDialogCancel>
                        <AlertDialogAction onClick={handleConfirmDelete} disabled={isProcessing} className="bg-destructive hover:bg-destructive/90">
                            {isProcessing && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                            Sí, eliminar
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </div>
    );
};

// New Component for Adding a Session
const AddSessionDialog = ({ task, operators, onSessionAdded }: { task: CompletedTask, operators: any[], onSessionAdded: () => void }) => {
    const [isOpen, setIsOpen] = useState(false);
    const [startTime, setStartTime] = useState('');
    const [endTime, setEndTime] = useState('');
    const [selectedUserId, setSelectedUserId] = useState<string>(task.userId || '');
    const [isProcessing, startTransition] = useTransition();
    const { toast } = useToast();

    const isFormValid = startTime && endTime && new Date(endTime) > new Date(startTime) && (task.status === 'Finalizada' || selectedUserId);

    const handleSubmit = () => {
        startTransition(async () => {
            try {
                await addTaskSession({
                    userId: selectedUserId,
                    type: 'task',
                    startTime: new Date(startTime).getTime(),
                    endTime: new Date(endTime).getTime(),
                    otId: task.otId,
                    taskId: task.uniqueId,
                });
                toast({
                    title: "Sesión Añadida",
                    description: "Se ha registrado la nueva sesión y recalculado los totales.",
                });
                onSessionAdded();
                setIsOpen(false);
            } catch (error) {
                const errorMessage = error instanceof Error ? error.message : "No se pudo añadir la sesión.";
                toast({ title: "Error", description: errorMessage, variant: "destructive" });
            }
        });
    };
    
    return (
        <Dialog open={isOpen} onOpenChange={setIsOpen}>
            <DialogTrigger asChild>
                <Button size="sm" variant="outline"><PlusCircle className="mr-2 h-4 w-4" /> Añadir Sesión</Button>
            </DialogTrigger>
            <DialogContent>
                <DialogHeader>
                    <DialogTitle>Añadir Sesión Manual a: {task.taskName}</DialogTitle>
                    <DialogDescription>
                        Esta herramienta es para registrar trabajo que no fue cronometrado. Asegúrese de que el horario no se solape con otros registros.
                    </DialogDescription>
                </DialogHeader>
                <div className="space-y-4 py-4">
                    {task.status === 'Pendiente' ? (
                        <div className="grid gap-2">
                            <Label htmlFor="session-operator">Operario</Label>
                            <Select value={selectedUserId} onValueChange={setSelectedUserId}>
                                <SelectTrigger id="session-operator"><SelectValue placeholder="Seleccione un operario" /></SelectTrigger>
                                <SelectContent>
                                    {operators.map(op => <SelectItem key={op.id} value={op.id}>{op.name}</SelectItem>)}
                                </SelectContent>
                            </Select>
                        </div>
                    ) : (
                        <div className="grid gap-2">
                            <Label>Operario</Label>
                            <Input value={userDatabase.users.find(u => u.id === task.userId)?.name || 'N/A'} readOnly disabled />
                        </div>
                    )}
                    <div className="grid gap-2">
                        <Label htmlFor="start-time">Fecha y Hora de Inicio</Label>
                        <Input id="start-time" type="datetime-local" value={startTime} onChange={e => setStartTime(e.target.value)} />
                    </div>
                     <div className="grid gap-2">
                        <Label htmlFor="end-time">Fecha y Hora de Fin</Label>
                        <Input id="end-time" type="datetime-local" value={endTime} onChange={e => setEndTime(e.target.value)} />
                    </div>
                </div>
                <DialogFooter>
                    <Button onClick={handleSubmit} disabled={!isFormValid || isProcessing}>
                        {isProcessing && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                        Guardar Sesión
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
};


export default function RecordsEditorByOTPage() {
    const [otId, setOtId] = useState('');
    const [foundOt, setFoundOt] = useState<OT | null>(null);
    const [otTasks, setOtTasks] = useState<CompletedTask[]>([]);
    const [userMetadata, setUserMetadata] = useState<Record<string, any>>({});
    const [isLoading, setIsLoading] = useState(false);
    const [searchError, setSearchError] = useState<string | null>(null);

    const filteredOperators = useMemo(() => {
        return operators.filter(op => {
            // Priority 1: Metadata from Firestore
            if (userMetadata[op.id]?.visibleEnTotem !== undefined) {
                return userMetadata[op.id].visibleEnTotem;
            }
            // Priority 2: Fallback to mock data field
            return op.visibleEnTotem ?? false;
        });
    }, [userMetadata]);

    useEffect(() => {
        const metadataUnsub = onUserMetadataChange((metadata) => {
            setUserMetadata(metadata);
        });
        return () => metadataUnsub();
    }, []);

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
                // Sort tasks by taskName and then by completionTimestamp
                tasks.sort((a, b) => {
                    const nameA = a.taskName || '';
                    const nameB = b.taskName || '';
                    if (nameA < nameB) return -1;
                    if (nameA > nameB) return 1;
                    return (a.completionTimestamp || 0) - (b.completionTimestamp || 0);
                });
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

        const uniqueTasks = new Map<string, number>();
        otTasks.forEach(task => {
            uniqueTasks.set(task.details.task, task.suggestedTime || 0);
        });

        const ideal = Array.from(uniqueTasks.values()).reduce((sum, time) => sum + time, 0);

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
                    <FileClock /> Editor de Registros (por OT)
                </h1>
                <p className="text-muted-foreground mt-1">
                    Herramienta administrativa para la corrección de tiempos y estados de las tareas, centrada en la OT.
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
                             <h4 className="text-lg font-semibold my-4">Desglose de Tareas y Sesiones</h4>
                              <Accordion type="multiple" className="w-full">
                                {otTasks.length > 0 ? (
                                    otTasks.map(task => (
                                        <AccordionItem value={task.uniqueId} key={task.uniqueId} className="border-b">
                                            <div className="grid grid-cols-[1fr_auto] items-center">
                                                <AccordionTrigger className="hover:no-underline p-2">
                                                    <div className="grid grid-cols-3 sm:grid-cols-4 w-full text-left items-center gap-2">
                                                        <span className="font-medium col-span-2 sm:col-span-1">{task.taskName}</span>
                                                        <span className="hidden sm:inline">{getUserName(task.userId)}</span>
                                                        <span className="hidden sm:inline">{formatHoursAndMinutes((task.actualTime || 0) / 3600)}</span>
                                                        <div className="flex items-center justify-end sm:justify-start">
                                                            <Badge className={`${getTaskStatusColor(task.completionStatus || task.status)} text-white`}>
                                                                {task.completionStatus || task.status}
                                                            </Badge>
                                                        </div>
                                                    </div>
                                                </AccordionTrigger>
                                                <div className="pr-4">
                                                    {(task.status === 'Finalizada' || task.status === 'Pendiente') && (
                                                        <AddSessionDialog task={task} operators={filteredOperators} onSessionAdded={handleSearch} />
                                                    )}
                                                </div>
                                            </div>
                                            <AccordionContent>
                                                <SessionDetails task={task} onDataChange={handleSearch} />
                                            </AccordionContent>
                                        </AccordionItem>
                                    ))
                                ) : (
                                    <div className="h-24 text-center text-muted-foreground flex items-center justify-center">
                                        No se encontraron registros de tareas para esta OT.
                                    </div>
                                )}
                            </Accordion>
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
