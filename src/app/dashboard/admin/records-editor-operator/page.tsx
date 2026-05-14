
// src/app/dashboard/admin/records-editor-operator/page.tsx
'use client';

import { useState, useEffect, useTransition, useMemo, Suspense, useCallback } from 'react';
import { useSearchParams } from 'next/navigation';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Calendar as CalendarIcon, User, Search, Loader2, Clock, Pause, Utensils, Bolt, ServerCrash, AlertTriangle, Edit, Save, X, Trash2, PlusCircle } from "lucide-react";
import { Popover, PopoverTrigger, PopoverContent } from '@/components/ui/popover';
import { Calendar } from '@/components/ui/calendar';
import { userDatabase } from '@/lib/mock-data';
import { format, parseISO, startOfMinute } from 'date-fns';
import { es } from 'date-fns/locale';
import { cn } from '@/lib/utils';
import { formatHoursAndMinutes } from '@/lib/utils';
import { getOperatorDailyTimeline, updateTimelineEvent, deleteTimelineEvent, addTaskSession, getTasksForOtEditor, onUserMetadataChange } from '@/lib/firestore';
import type { TimelineEvent, OT, CompletedTask, User as AppUser } from '@/lib/types';
import { DateRange } from 'react-day-picker';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { groupBy } from 'lodash';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { useToast } from '@/hooks/use-toast';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog';
import { collection, getDocs, query, where } from 'firebase/firestore';
import { db } from '@/lib/firebase';


const operators = userDatabase.users.filter(u => u.role === 'Operario');

const EventIcon = ({ type }: { type: TimelineEvent['type'] }) => {
    switch (type) {
        case 'task': return <Bolt className="h-5 w-5 text-blue-600" />;
        case 'pause': return <Pause className="h-5 w-5 text-orange-500" />;
        case 'lunch': return <Utensils className="h-5 w-5 text-yellow-600" />;
        case 'suspension': return <AlertTriangle className="h-5 w-5 text-purple-600" />;
        default: return null;
    }
}

const getEquipmentDetails = (event: TimelineEvent): string => {
    if (event.type !== 'task' && event.type !== 'suspension') return '';
    if (event.otId && event.otCliente && event.otEquipo) {
        return `${event.otId} - ${event.otCliente} (${event.otEquipo})`;
    }
    const details = (event as any).details as OT;
    if (!details) return event.otId || '';
    const rpmDisplay = details.rpm === 'Otras' && details.customRpm ? details.customRpm : details.rpm;
    return `${details.id} - ${details.cliente} (${details.type} ${details.power} ${rpmDisplay} RPM)`;
};

const formatForInput = (timestamp: number) => {
    const date = new Date(timestamp);
    const offset = date.getTimezoneOffset() * 60000;
    const localDate = new Date(date.getTime() - offset);
    return localDate.toISOString().slice(0, 16);
};

function RecordsEditorInner() {
    const searchParams = useSearchParams();
    const operatorIdParam = searchParams.get('operatorId');
    const dateParam = searchParams.get('date');

    const [selectedOperatorId, setSelectedOperatorId] = useState<string>('');
    const [selectedDateRange, setSelectedDateRange] = useState<DateRange | undefined>(undefined);
    const [timelineData, setTimelineData] = useState<TimelineEvent[]>([]);
    const [userMetadata, setUserMetadata] = useState<Record<string, any>>({});
    const [isPending, startTransition] = useTransition();
    const [error, setError] = useState<string | null>(null);
    const { toast } = useToast();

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

    const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
    const [editingEvent, setEditingEvent] = useState<TimelineEvent | null>(null);
    const [editedTimes, setEditedTimes] = useState<{ startTime: string, endTime: string }>({ startTime: '', endTime: '' });
    const [isConfirmAlertOpen, setIsConfirmAlertOpen] = useState(false);
    const [isDeleteAlertOpen, setIsDeleteAlertOpen] = useState(false);
    const [eventToDelete, setEventToDelete] = useState<TimelineEvent | null>(null);
    const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
    const [dateForNewSession, setDateForNewSession] = useState<Date | null>(null);

    useEffect(() => {
        if (operatorIdParam && dateParam) {
            setSelectedOperatorId(operatorIdParam);
            const d = new Date(dateParam + 'T12:00:00');
            setSelectedDateRange({ from: d, to: d });
        } else {
            const today = new Date();
            setSelectedDateRange({ from: today, to: today });
        }
    }, [operatorIdParam, dateParam]);

    useEffect(() => {
        const metadataUnsub = onUserMetadataChange((metadata) => {
            setUserMetadata(metadata);
        });
        return () => metadataUnsub();
    }, []);

    const handleSearch = useCallback(() => {
        if (!selectedOperatorId || !selectedDateRange?.from) {
            setTimelineData([]);
            return;
        }
        startTransition(async () => {
            setError(null);
            try {
                const range = {
                    from: selectedDateRange.from!,
                    to: selectedDateRange.to || selectedDateRange.from!
                };
                const data = await getOperatorDailyTimeline(selectedOperatorId, range);
                // FILTRO DE SEGURIDAD: Solo mostrar eventos reales (trabajo, pausa, almuerzo) con duración
                const filteredData = data.filter(event =>
                    ['task', 'pause', 'lunch', 'suspension'].includes(event.type) &&
                    (event.duration === null || (event.duration && event.duration > 0))
                );
                setTimelineData(filteredData);
            } catch (err) {
                console.error("Failed to fetch timeline:", err);
                setError("No se pudo cargar la línea de tiempo. Intente de nuevo.");
                setTimelineData([]);
            }
        });
    }, [selectedOperatorId, selectedDateRange]);

    useEffect(() => {
        if (operatorIdParam && dateParam && selectedOperatorId === operatorIdParam) {
            handleSearch();
        }
    }, [operatorIdParam, dateParam, selectedOperatorId, handleSearch]);

    const handleEditClick = (event: TimelineEvent) => {
        setEditingEvent(event);
        setEditedTimes({
            startTime: formatForInput(event.startTime),
            endTime: event.endTime ? formatForInput(event.endTime) : '',
        });
        setIsEditDialogOpen(true);
    };

    const handleSaveChanges = () => {
        if (!editingEvent || !selectedOperatorId) return;
        startTransition(async () => {
            try {
                const newStartTime = new Date(editedTimes.startTime).getTime();
                const newEndTime = new Date(editedTimes.endTime).getTime();
                await updateTimelineEvent(selectedOperatorId, editingEvent, newStartTime, newEndTime);
                toast({ title: "Sesión Actualizada", description: "El registro de tiempo ha sido modificado." });
                handleSearch();
            } catch (error) {
                const errorMessage = error instanceof Error ? error.message : "No se pudo guardar la sesión.";
                toast({ title: "Error al Guardar", description: errorMessage, variant: "destructive" });
            } finally {
                setIsConfirmAlertOpen(false);
                setIsEditDialogOpen(false);
            }
        });
    };

    const handleConfirmDelete = () => {
        if (!eventToDelete) return;
        startTransition(async () => {
            try {
                await deleteTimelineEvent(eventToDelete);
                toast({ title: "Sesión Eliminada", description: "El registro de tiempo ha sido eliminado." });
                handleSearch();
            } catch (error) {
                const errorMessage = error instanceof Error ? error.message : "No se pudo eliminar la sesión.";
                toast({ title: "Error al Eliminar", description: errorMessage, variant: "destructive" });
            } finally {
                setIsDeleteAlertOpen(false);
                setEventToDelete(null);
                setIsEditDialogOpen(false);
            }
        });
    };

    const groupedTimelineData = useMemo(() => {
        const grouped = groupBy(timelineData, (event) => format(new Date(event.startTime), 'yyyy-MM-dd'));
        return Object.entries(grouped).sort(([dateA], [dateB]) => new Date(dateA).getTime() - new Date(dateB).getTime());
    }, [timelineData]);

    const getEventLabel = (event: TimelineEvent | null): string => {
        if (!event) return '';
        if (event.type === 'task') return event.taskName || 'Tarea';
        if (event.type === 'suspension') return 'Tarea Suspendida';
        if (event.type === 'lunch') return 'Almuerzo';
        return event.type.charAt(0).toUpperCase() + event.type.slice(1);
    }

    return (
        <div className="p-4 md:p-8 space-y-8">
            <div>
                <h1 className="text-3xl font-headline font-bold flex items-center gap-2">
                    <User /> Editor de Registros (por Operario)
                </h1>
                <p className="text-muted-foreground mt-1">
                    Herramienta para visualizar y corregir la línea de tiempo completa de un operario.
                </p>
            </div>

            <Card>
                <CardHeader>
                    <CardTitle>Filtros de Búsqueda</CardTitle>
                    <CardDescription>Seleccione un operario y un rango de fechas para ver su actividad.</CardDescription>
                </CardHeader>
                <CardContent className="flex flex-col sm:flex-row items-end gap-4">
                    <div className="grid gap-2 w-full sm:w-auto">
                        <Label>Operario</Label>
                        <Select value={selectedOperatorId} onValueChange={setSelectedOperatorId}>
                            <SelectTrigger className="w-full sm:w-[250px]"><SelectValue placeholder="Seleccione un operario" /></SelectTrigger>
                            <SelectContent>
                                {filteredOperators.map(op => <SelectItem key={op.id} value={op.id}>{op.name}</SelectItem>)}
                            </SelectContent>
                        </Select>
                    </div>
                    <div className="grid gap-2 w-full sm:w-auto">
                        <Label>Rango de Fechas</Label>
                        <Popover>
                            <PopoverTrigger asChild>
                                <Button variant={"outline"} className={cn("w-full sm:w-[280px] justify-start text-left font-normal")}>
                                    <CalendarIcon className="mr-2 h-4 w-4" />
                                    {selectedDateRange?.from ? (
                                        selectedDateRange.to ? (
                                            <>{format(selectedDateRange.from, "dd 'de' LLL, y", { locale: es })} - {format(selectedDateRange.to, "dd 'de' LLL, y", { locale: es })}</>
                                        ) : (
                                            format(selectedDateRange.from, "dd 'de' LLL, y", { locale: es })
                                        )
                                    ) : (
                                        <span>Seleccione un rango</span>
                                    )}
                                </Button>
                            </PopoverTrigger>
                            <PopoverContent className="w-auto p-0" align="start">
                                <Calendar mode="range" selected={selectedDateRange} onSelect={setSelectedDateRange} initialFocus locale={es} numberOfMonths={2} />
                            </PopoverContent>
                        </Popover>
                    </div>
                    <Button onClick={handleSearch} disabled={!selectedOperatorId || !selectedDateRange?.from || isPending}>
                        {isPending ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Search className="mr-2 h-4 w-4" />}
                        Buscar Registros
                    </Button>
                </CardContent>
            </Card>

            <Card>
                <CardHeader>
                    <CardTitle>Línea de Tiempo del Período</CardTitle>
                    <CardDescription>
                        {selectedDateRange?.from ? `Mostrando actividad para el período seleccionado.` : "Seleccione un operario y un rango de fechas para comenzar."}
                    </CardDescription>
                </CardHeader>
                <CardContent>
                    {isPending ? (
                        <div className="h-48 flex items-center justify-center">
                            <Loader2 className="h-8 w-8 animate-spin text-primary" />
                        </div>
                    ) : error ? (
                        <div className="h-48 flex flex-col items-center justify-center text-destructive bg-destructive/10 rounded-md">
                            <ServerCrash className="h-8 w-8 mb-2" />
                            <p className="font-semibold">{error}</p>
                        </div>
                    ) : timelineData.length > 0 ? (
                        <Accordion type="single" collapsible className="w-full" defaultValue={groupedTimelineData[0]?.[0]}>
                            {groupedTimelineData.map(([date, events]) => (
                                <AccordionItem value={date} key={date}>
                                    <AccordionTrigger className="text-lg font-semibold capitalize flex justify-between w-full">
                                        <span>{format(new Date(`${date}T00:00:00`), "EEEE, dd 'de' MMMM", { locale: es })}</span>
                                    </AccordionTrigger>
                                    <AccordionContent>
                                        <div className="space-y-2 pt-2">
                                            {events.map((event) => (
                                                <div key={event.id} className="flex items-center gap-4 p-3 rounded-md border bg-card hover:bg-muted/50">
                                                    <EventIcon type={event.type} />
                                                    <div className="flex-1 grid grid-cols-2 md:grid-cols-4 gap-4 items-center text-sm">
                                                        <div>
                                                            <p className="font-semibold capitalize">{getEventLabel(event)}</p>
                                                            <p className="text-xs text-muted-foreground">{getEquipmentDetails(event)}</p>
                                                            {(event.type === 'pause' || event.type === 'suspension') && event.reason && <p className="text-xs text-muted-foreground capitalize">{event.reason}</p>}
                                                        </div>
                                                        <div className="flex items-center gap-2 text-muted-foreground">
                                                            <Clock className="h-4 w-4" />
                                                            <span>{format(new Date(event.startTime), 'HH:mm')} - {event.endTime ? format(new Date(event.endTime), 'HH:mm') : 'En curso'}</span>
                                                        </div>
                                                        <div className="font-mono font-semibold">{formatHoursAndMinutes((event.duration || 0) / 3600)}</div>
                                                    </div>
                                                    <Button variant="outline" size="sm" onClick={() => handleEditClick(event)}><Edit className="mr-2 h-4 w-4" /> Editar</Button>
                                                </div>
                                            ))}
                                            <div className="pt-4">
                                                <Button variant="outline" size="sm" onClick={() => { setDateForNewSession(new Date(`${date}T12:00:00`)); setIsAddDialogOpen(true); }}><PlusCircle className="mr-2 h-4 w-4" /> Añadir Sesión a este día</Button>
                                            </div>
                                        </div>
                                    </AccordionContent>
                                </AccordionItem>
                            ))}
                        </Accordion>
                    ) : (
                        <div className="h-48 flex items-center justify-center text-muted-foreground">
                            <p>No se encontró actividad para el período seleccionado.</p>
                        </div>
                    )}
                </CardContent>
            </Card>

            <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>Editar Sesión de Tiempo</DialogTitle>
                    </DialogHeader>
                    <div className="space-y-4 py-4">
                        <div className="grid gap-2"><Label htmlFor="start-time">Inicio</Label><Input id="start-time" type="datetime-local" value={editedTimes.startTime} onChange={e => setEditedTimes(prev => ({ ...prev, startTime: e.target.value }))} /></div>
                        <div className="grid gap-2"><Label htmlFor="end-time">Fin</Label><Input id="end-time" type="datetime-local" value={editedTimes.endTime} onChange={e => setEditedTimes(prev => ({ ...prev, endTime: e.target.value }))} disabled={!editingEvent?.endTime} /></div>
                    </div>
                    <DialogFooter className="justify-between">
                        <Button variant="destructive" onClick={() => { setEventToDelete(editingEvent); setIsDeleteAlertOpen(true); }} disabled={isPending}><Trash2 className="mr-2 h-4 w-4" /> Eliminar</Button>
                        <div className="flex gap-2">
                            <Button variant="outline" onClick={() => setIsEditDialogOpen(false)}>Cancelar</Button>
                            <Button onClick={() => setIsConfirmAlertOpen(true)} disabled={isPending}>{isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />} Guardar</Button>
                        </div>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            <AlertDialog open={isConfirmAlertOpen} onOpenChange={setIsConfirmAlertOpen}>
                <AlertDialogContent>
                    <AlertDialogHeader><AlertDialogTitle>Confirmar Cambios</AlertDialogTitle></AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel>Cancelar</AlertDialogCancel>
                        <AlertDialogAction onClick={handleSaveChanges} disabled={isPending}>{isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />} Sí, guardar</AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>

            <AlertDialog open={isDeleteAlertOpen} onOpenChange={setIsDeleteAlertOpen}>
                <AlertDialogContent>
                    <AlertDialogHeader><AlertDialogTitle>¿Eliminar sesión?</AlertDialogTitle><AlertDialogDescription>Esta acción no se puede deshacer.</AlertDialogDescription></AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel>Cancelar</AlertDialogCancel>
                        <AlertDialogAction onClick={handleConfirmDelete} disabled={isPending} className="bg-destructive hover:bg-destructive/90">Sí, eliminar</AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>

            <AddSessionDialog
                isOpen={isAddDialogOpen}
                onOpenChange={setIsAddDialogOpen}
                userId={selectedOperatorId}
                selectedDate={dateForNewSession}
                onSessionAdded={() => {
                    setIsAddDialogOpen(false);
                    handleSearch();
                }}
            />
        </div>
    );
}

const AddSessionDialog = ({ isOpen, onOpenChange, userId, selectedDate, onSessionAdded }: {
    isOpen: boolean,
    onOpenChange: (open: boolean) => void;
    userId: string;
    selectedDate: Date | null;
    onSessionAdded: () => void;
}) => {
    const { toast } = useToast();
    const [isProcessing, startTransition] = useTransition();
    const [sessionType, setSessionType] = useState<'task' | 'pause' | 'lunch'>('task');
    const [startTime, setStartTime] = useState('');
    const [endTime, setEndTime] = useState('');
    const [otSearch, setOtSearch] = useState('');
    const [otSearchResults, setOtSearchResults] = useState<OT[]>([]);
    const [selectedOt, setSelectedOt] = useState<OT | null>(null);
    const [tasksForOt, setTasksForOt] = useState<CompletedTask[]>([]);
    const [selectedTaskId, setSelectedTaskId] = useState('');

    useEffect(() => {
        if (selectedDate) {
            const dateStr = format(selectedDate, 'yyyy-MM-dd');
            setStartTime(`${dateStr}T08:00`);
            setEndTime(`${dateStr}T09:00`);
        }
    }, [selectedDate]);

    useEffect(() => {
        const fetchOts = async () => {
            if (otSearch.length > 2) {
                const q = query(collection(db, 'ots'), where('id', '>=', otSearch.toUpperCase()), where('id', '<=', otSearch.toUpperCase() + '\uf8ff'));
                const snapshot = await getDocs(q);
                setOtSearchResults(snapshot.docs.map(doc => doc.data() as OT));
            } else { setOtSearchResults([]); }
        };
        fetchOts();
    }, [otSearch]);

    useEffect(() => {
        const fetchTasks = async () => {
            if (selectedOt) {
                const tasks = await getTasksForOtEditor(selectedOt.id);
                setTasksForOt(tasks);
            } else { setTasksForOt([]); }
        };
        fetchTasks();
    }, [selectedOt]);

    const handleSubmit = () => {
        startTransition(async () => {
            try {
                if (sessionType === 'task' && (!selectedOt || !selectedTaskId)) throw new Error("Faltan datos de OT/Tarea.");
                await addTaskSession({ userId, type: sessionType, startTime: new Date(startTime).getTime(), endTime: new Date(endTime).getTime(), otId: selectedOt?.id || null, taskId: selectedTaskId || null });
                toast({ title: "Sesión Añadida" });
                onSessionAdded();
            } catch (error) {
                const errorMessage = error instanceof Error ? error.message : "No se pudo añadir.";
                toast({ title: "Error", description: errorMessage, variant: "destructive" });
            }
        });
    };

    return (
        <Dialog open={isOpen} onOpenChange={onOpenChange}>
            <DialogContent>
                <DialogHeader><DialogTitle>Añadir Sesión</DialogTitle></DialogHeader>
                <div className="space-y-4 py-4">
                    <div className="grid gap-2">
                        <Label>Tipo</Label>
                        <Select value={sessionType} onValueChange={(v) => setSessionType(v as any)}>
                            <SelectTrigger><SelectValue /></SelectTrigger>
                            <SelectContent><SelectItem value="task">Tarea</SelectItem><SelectItem value="pause">Pausa</SelectItem><SelectItem value="lunch">Almuerzo</SelectItem></SelectContent>
                        </Select>
                    </div>
                    {sessionType === 'task' && (
                        <div className="space-y-4 p-3 border rounded-md">
                            <div className="grid gap-2">
                                <Label>Buscar OT</Label>
                                <Input value={otSearch} onChange={e => setOtSearch(e.target.value)} placeholder="Ej: 25-0123" />
                                {otSearchResults.length > 0 && (
                                    <div className="rounded-md border max-h-32 overflow-y-auto">
                                        {otSearchResults.map(ot => <div key={ot.id} className="p-2 text-sm hover:bg-muted cursor-pointer" onClick={() => { setSelectedOt(ot); setOtSearch(ot.id); setOtSearchResults([]); }}>{ot.id} - {ot.cliente}</div>)}
                                    </div>
                                )}
                            </div>
                            {selectedOt && (
                                <div className="grid gap-2">
                                    <Label>Tarea</Label>
                                    <Select value={selectedTaskId} onValueChange={setSelectedTaskId}>
                                        <SelectTrigger><SelectValue placeholder="Seleccione..." /></SelectTrigger>
                                        <SelectContent>{tasksForOt.map(task => <SelectItem key={task.uniqueId} value={task.uniqueId}>{task.taskName}</SelectItem>)}</SelectContent>
                                    </Select>
                                </div>
                            )}
                        </div>
                    )}
                    <div className="grid grid-cols-2 gap-4">
                        <div className="grid gap-2"><Label>Inicio</Label><Input type="datetime-local" value={startTime} onChange={e => setStartTime(e.target.value)} /></div>
                        <div className="grid gap-2"><Label>Fin</Label><Input type="datetime-local" value={endTime} onChange={e => setEndTime(e.target.value)} /></div>
                    </div>
                </div>
                <DialogFooter><Button onClick={handleSubmit} disabled={isProcessing}>Guardar</Button></DialogFooter>
            </DialogContent>
        </Dialog>
    );
};

export default function RecordsEditorByOperatorPage() {
    return (
        <Suspense fallback={<div className="flex h-screen w-full items-center justify-center"><Loader2 className="h-10 w-10 animate-spin text-primary" /></div>}>
            <RecordsEditorInner />
        </Suspense>
    );
}
