// src/components/task-tracker.tsx
'use client';

import { useState, useEffect, useCallback, useRef, useMemo } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Play, CircleCheckBig, Clock, Save, Pause, SkipForward, Utensils, AlertTriangle, Loader2, Users, Send, Camera, PlusCircle, CheckCircle, X, Terminal } from "lucide-react";
import { Textarea } from "@/components/ui/textarea";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { formatHoursAndMinutes, cn, toMillis, calculateEffectiveTime } from "@/lib/utils";
import type { CurrentTaskInfo, TaskStatus, TaskWithImages, User } from "@/lib/types";
import { useTabSession } from "@/hooks/use-tab-session";
import { requestCollaborator, getLiveTasks, endCollaboration, updateTask, deleteField, uploadImageToOtTask } from "@/lib/firestore";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { userDatabase } from "@/lib/mock-data";
import { useToast } from "@/hooks/use-toast";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Input } from "@/components/ui/input";
import { availableTasks } from "@/lib/constants";
import dynamic from 'next/dynamic';
import { PhotoUploader } from '@/components/photo-uploader';
import imageCompression from "browser-image-compression";
import Link from "next/link";


const DAILY_LUNCH_KEY = 'daily_lunch_breaks_data';
const MAX_COLLABORATORS = 4;


interface TaskTrackerProps {
    taskInfo: CurrentTaskInfo;
    taskName: string;
    suggestedTime: number | null; // in hours
    onAction: (action: 'pause' | 'resume' | 'lunch' | 'finish' | 'suspend' | 'request_suspend', payload?: any) => void;
    finishButtonText?: string;
    isBatchTask?: boolean;
    batchTaskCount?: number;
    currentTime: number; // Controlled time from parent
    suspensionCountdown?: number | null;
    onImageChange?: () => void;
    actingUser?: User | null; // New prop for Totem acting as mode
    isProcessing?: boolean;
}

const LUNCH_DURATION_SECONDS = 3600; // 1 hour in seconds
const operators = userDatabase.users.filter(u => u.role === 'Operario');

const pauseReasons = [
    { id: 'pausa_personal', label: 'Pausa Personal (Baño, agua, etc.)' },
    { id: 'falta_herramienta', label: 'Falta de Herramienta' },
    { id: 'ayuda_companero', label: 'Ayuda a Compañero' },
    { id: 'espera_coordinador', label: 'Espera de Coordinador' },
    { id: 'otro', label: 'Otro (especificar)' },
];

export function TaskTracker({
    taskInfo,
    taskName,
    suggestedTime,
    onAction,
    finishButtonText = 'Finalizar Tarea',
    isBatchTask = false,
    batchTaskCount = 0,
    currentTime,
    suspensionCountdown = null,
    onImageChange = () => { },
    actingUser = null,
    isProcessing = false
}: TaskTrackerProps) {
    const [suspensionReason, setSuspensionReason] = useState('');
    const [selectedPauseReason, setSelectedPauseReason] = useState('');
    const [otherPauseReason, setOtherPauseReason] = useState('');
    const [notes, setNotes] = useState(taskInfo.notas || '');
    const { user: sessionUser, tabId } = useTabSession();
    const [isSyncPaused, setIsSyncPaused] = useState(false);
    const [lunchCountdown, setLunchCountdown] = useState<number | null>(null);
    const [hasTakenLunch, setHasTakenLunch] = useState(false);
    const [isCollabDialogOpen, setIsCollabDialogOpen] = useState(false);
    const [selectedCollaborator, setSelectedCollaborator] = useState('');
    const [busyOperators, setBusyOperators] = useState<string[]>([]);
    const { toast } = useToast();

    // Use actingUser if provided (Totem mode), otherwise fall back to session user
    const user = actingUser || sessionUser;

    const [currentPauseTime, setCurrentPauseTime] = useState(0);
    const pauseIntervalRef = useRef<NodeJS.Timeout | null>(null);

    const [isUploading, setIsUploading] = useState(false);

    const taskDefinition = availableTasks.find(t => t.id === taskInfo.details.task);
    const isCollaborationEnabled = taskDefinition?.allowsCollaboration || false;
    const showImageUploader = ['desarmado_presupuesto', 'armado_ensayos'].includes(taskInfo.details.task);

    const collaborationStatus = taskInfo.collaborationInfo?.status;
    const isCollaborator = taskInfo.collaborationInfo?.isCollaborator;
    const activeCollaboratorsCount = taskInfo.collaborationInfo?.collaborators?.filter(c => c.status !== 'Finalizada').length || 0;
    const canRequestMoreCollaborators = activeCollaboratorsCount < MAX_COLLABORATORS;

    const calculateCurrentPause = useCallback(() => {
        if (taskInfo.status !== 'Pausada' || !taskInfo.lastPauseStartTime) {
            return 0;
        }
        const now = Date.now();
        const pauseStartMillis = toMillis(taskInfo.lastPauseStartTime);
        const activePauseDuration = Math.floor((now - pauseStartMillis) / 1000);
        return activePauseDuration;
    }, [taskInfo.status, taskInfo.lastPauseStartTime]);

    useEffect(() => {
        if (taskInfo.status === 'Pausada') {
            setCurrentPauseTime(calculateCurrentPause());
            pauseIntervalRef.current = setInterval(() => setCurrentPauseTime(calculateCurrentPause()), 1000);
        } else {
            if (pauseIntervalRef.current) clearInterval(pauseIntervalRef.current);
            setCurrentPauseTime(0);
        }
        return () => {
            if (pauseIntervalRef.current) clearInterval(pauseIntervalRef.current);
        };
    }, [taskInfo.status, calculateCurrentPause]);


    useEffect(() => {
        if (collaborationStatus === 'rejected') {
            toast({
                title: "Solicitud Rechazada",
                description: "El coordinador ha rechazado la solicitud de colaboración.",
                variant: "destructive"
            });
            updateTask(taskInfo.uniqueId, { 'collaborationInfo.status': deleteField() });
        }
    }, [collaborationStatus, toast, taskInfo.uniqueId]);


    useEffect(() => {
        if (isCollabDialogOpen) {
            getLiveTasks().then(liveTasks => {
                setBusyOperators(Object.keys(liveTasks));
            });
        }
    }, [isCollabDialogOpen]);

    useEffect(() => {
        if (!user) return;
        try {
            const today = new Date().toISOString().split('T')[0];
            const key = `${DAILY_LUNCH_KEY}_${today}`;
            const lunchData = localStorage.getItem(key);
            if (lunchData) {
                const users: string[] = JSON.parse(lunchData);
                setHasTakenLunch(users.includes(user.id));
            } else {
                setHasTakenLunch(false);
            }
        } catch (e) { console.error(e) }
    }, [user]);

    useEffect(() => {
        if (taskInfo.activeTabId && taskInfo.activeTabId !== tabId && taskInfo.status === 'En Proceso') {
            setIsSyncPaused(true);
        } else {
            setIsSyncPaused(false);
        }
    }, [taskInfo.activeTabId, tabId, taskInfo.status]);


    const handleResume = useCallback((fromLunch = false, reason?: string) => {
        onAction('resume', { fromLunch, reason });
    }, [onAction]);


    useEffect(() => {
        let lunchInterval: NodeJS.Timeout | null = null;
        if (taskInfo.status === 'En Almuerzo') {
            let remainingTime = LUNCH_DURATION_SECONDS;
            if (taskInfo.lastStartTime) {
                const startTimeMillis = toMillis(taskInfo.lastStartTime);
                const elapsed = Math.floor((Date.now() - startTimeMillis) / 1000);
                remainingTime -= elapsed;
            }
            setLunchCountdown(remainingTime > 0 ? remainingTime : 0);

            lunchInterval = setInterval(() => {
                setLunchCountdown(prev => {
                    if (prev !== null && prev > 1) {
                        return prev - 1;
                    }
                    if (lunchInterval) clearInterval(lunchInterval);
                    if (taskInfo.status === 'En Almuerzo') {
                        handleResume(true);
                    }
                    return 0;
                });
            }, 1000);
        } else {
            setLunchCountdown(null);
        }
        return () => {
            if (lunchInterval) clearInterval(lunchInterval);
        };
    }, [taskInfo.status, taskInfo.lastStartTime, handleResume]);


    const handlePause = () => {
        onAction('pause');
    };

    const handleStartLunch = async () => {
        if (!user) return;
        try {
            const today = new Date().toISOString().split('T')[0];
            const key = `${DAILY_LUNCH_KEY}_${today}`;
            const lunchData = localStorage.getItem(key);
            const users: string[] = lunchData ? JSON.parse(lunchData) : [];
            if (!users.includes(user.id)) {
                users.push(user.id);
                localStorage.setItem(key, JSON.stringify(users));
                setHasTakenLunch(true);
            }
        } catch (e) { console.error(e); }
        onAction('lunch');
    }

    const handleFinish = async () => {
        if (isCollaborator) {
            await endCollaboration(taskInfo);
            toast({ title: "Colaboración Finalizada", description: "Has dejado la tarea y estás disponible." });
            return;
        }
        onAction('finish', { notes });
    };

    const handleSuspend = async () => {
        if (suspensionReason && user) {
            if (suspensionReason === 'reasignacion de tarea') {
                onAction('request_suspend', { reason: suspensionReason });
            } else {
                onAction('suspend', { reason: suspensionReason });
            }
        }
    }

    const handleRequestCollaborator = async () => {
        if (!selectedCollaborator) {
            toast({ title: "Error", description: "Debe seleccionar un operario.", variant: "destructive" });
            return;
        }
        try {
            await requestCollaborator(taskInfo, selectedCollaborator);
            toast({ title: "Solicitud Enviada", description: "Se ha solicitado la colaboración al coordinador." });
            setIsCollabDialogOpen(false);
            setSelectedCollaborator('');
        } catch (error) {
            console.error("Error requesting collaborator:", error);
            toast({ title: "Error", description: "No se pudo enviar la solicitud.", variant: "destructive" });
        }
    };

    const handleImmediateUpload = async (file: File) => {
        if (!taskInfo.uniqueId || !user) return;

        setIsUploading(true);
        try {
            const options = { maxSizeMB: 1.5, maxWidthOrHeight: 1920, useWebWorker: true };
            const compressedFile = await imageCompression(file, options);

            await uploadImageToOtTask(
                taskInfo.otId,
                user.id,
                taskInfo.uniqueId,
                compressedFile,
                () => { } // onProgress (can be implemented if needed)
            );

            toast({ title: "Imagen Subida", description: "La foto se ha guardado correctamente." });
            onImageChange(); // Notify parent to refresh data

        } catch (error) {
            console.error("Upload failed:", error);
            toast({ title: "Error de Subida", description: "No se pudo subir la imagen.", variant: "destructive" });
        } finally {
            setIsUploading(false);
        }
    };


    const formatTime = (seconds: number) => {
        if (seconds < 0) return '00:00:00';
        const h = Math.floor(seconds / 3600).toString().padStart(2, '0');
        const m = Math.floor((seconds % 3600) / 60).toString().padStart(2, '0');
        const s = Math.floor(seconds % 60).toString().padStart(2, '0');
        return `${h}:${m}:${s}`;
    };

    const getStatusBadgeVariant = () => {
        switch (taskInfo.status) {
            case 'En Proceso': return 'default';
            case 'En Almuerzo': return 'destructive';
            case 'Pausada': return 'destructive';
            case 'Esperando Autorización': return 'secondary';
            case 'Finalizada': return 'secondary';
            default: return 'outline';
        }
    }

    const getStatusBadgeClass = () => {
        if (taskInfo.otId === 'TAREA-INTERNA' && taskInfo.status === 'En Proceso') {
            return "bg-purple-600 text-white hover:bg-purple-600";
        }
        return "";
    }

    if (isSyncPaused) {
        return (
            <Card className="border-yellow-500 bg-yellow-50">
                <CardHeader className="text-center">
                    <AlertTriangle className="mx-auto h-12 w-12 text-yellow-600" />
                    <CardTitle className="text-yellow-800">Tarea abierta en otra pestaña</CardTitle>
                    <CardContent className="text-yellow-700 pt-4">
                        Esta tarea se está gestionando en otra pestaña o ventana del navegador para evitar conflictos. Cierre la otra pestaña para continuar aquí.
                    </CardContent>
                </CardHeader>
            </Card>
        );
    }

    const renderWaitingForAuth = () => {
        return (
            <Card>
                <CardHeader>
                    <div className="flex justify-between items-center">
                        <div>
                            <CardTitle className="font-headline text-xl">{taskName}</CardTitle>
                            <div className="flex items-center gap-2 text-sm text-muted-foreground mt-1">
                                <Clock className="h-4 w-4" />
                                <span>Tiempo Registrado: {formatTime(currentTime)}</span>
                            </div>
                        </div>
                        <Badge variant={getStatusBadgeVariant()}>{taskInfo.status}</Badge>
                    </div>
                </CardHeader>
                <CardContent>
                    <div className="text-center py-10">
                        <Loader2 className="mx-auto h-12 w-12 animate-spin text-primary" />
                        <h3 className="mt-4 text-lg font-medium">Esperando Autorización del Coordinador</h3>
                        <p className="mt-2 text-sm text-muted-foreground">El cronómetro está pausado. No cierre esta ventana.</p>
                    </div>
                </CardContent>
            </Card>
        )
    }

    const renderSuspensionCountdown = () => {
        const isInternal = taskInfo.otId === 'TAREA-INTERNA';
        const actionText = isInternal ? 'finalizará' : 'suspenderá';

        return (
            <div className="relative h-full flex items-center justify-center">
                <div className="absolute inset-0 bg-background/80 backdrop-blur-sm z-10" />
                <Card className="z-20 w-full max-w-md text-center border-yellow-500 bg-yellow-50">
                    <CardHeader>
                        <AlertTriangle className="mx-auto h-16 w-16 text-yellow-600" />
                        <CardTitle className="text-yellow-800">Aviso de Fin de Jornada</CardTitle>
                        <CardDescription className="text-yellow-700">
                            La jornada laboral ha finalizado. Tu tarea actual se {actionText} automáticamente.
                        </CardDescription>
                    </CardHeader>
                    <CardContent>
                        <p className="text-muted-foreground">La acción se ejecutará en:</p>
                        <div className="text-6xl font-bold font-mono text-yellow-700 my-4">
                            {suspensionCountdown}
                        </div>
                        <Loader2 className="mx-auto h-8 w-8 animate-spin text-yellow-600" />
                    </CardContent>
                </Card>
            </div>
        );
    };


    if (taskInfo.status === 'Esperando Autorización') {
        return renderWaitingForAuth();
    }

    if (typeof suspensionCountdown === 'number' && suspensionCountdown >= 0) {
        return renderSuspensionCountdown();
    }


    return (
        <div className="space-y-6">
            <Card>
                <CardHeader>
                    <div className="flex justify-between items-start">
                        <div className="flex-1">
                            <div className="flex items-center gap-4">
                                <CardTitle className="font-headline text-xl">{taskName}</CardTitle>
                                {isCollaborationEnabled && !isCollaborator && (
                                    <Dialog open={isCollabDialogOpen} onOpenChange={setIsCollabDialogOpen}>
                                        <DialogTrigger asChild>
                                            <Button variant="outline" size="sm" disabled={collaborationStatus === 'pending' || !canRequestMoreCollaborators}>
                                                <Users className="mr-2 h-4 w-4" />
                                                {collaborationStatus === 'pending' ? 'Solicitud Pendiente...' : (activeCollaboratorsCount > 0) ? `Colaborando (${activeCollaboratorsCount})` : 'Añadir Colaborador'}
                                            </Button>
                                        </DialogTrigger>
                                        <DialogContent>
                                            <DialogHeader>
                                                <DialogTitle>Solicitar Colaborador</DialogTitle>
                                                <DialogDescription>
                                                    Seleccione un operario disponible para que se una a esta tarea. La solicitud requiere la aprobación de un coordinador.
                                                </DialogDescription>
                                            </DialogHeader>
                                            <div className="py-4 space-y-4">
                                                <Label htmlFor="collaborator-select">Seleccionar Operario</Label>
                                                <Select onValueChange={setSelectedCollaborator} value={selectedCollaborator}>
                                                    <SelectTrigger id="collaborator-select">
                                                        <SelectValue placeholder="Elija un operario..." />
                                                    </SelectTrigger>
                                                    <SelectContent>
                                                        <ScrollArea className="h-[200px]">
                                                            {operators.map(op => {
                                                                const isAlreadyCollaborator = taskInfo.collaborationInfo?.collaborators?.some(c => c.userId === op.id && c.status !== 'Finalizada');
                                                                return (
                                                                    <SelectItem key={op.id} value={op.id} disabled={op.id === user?.id || isAlreadyCollaborator}>
                                                                        <div className="flex items-center justify-between w-full">
                                                                            <span>{op.name}</span>
                                                                            {busyOperators.includes(op.id) && <Badge variant="destructive">Ocupado</Badge>}
                                                                        </div>
                                                                    </SelectItem>
                                                                )
                                                            })}
                                                        </ScrollArea>
                                                    </SelectContent>
                                                </Select>
                                                <Button onClick={handleRequestCollaborator} className="w-full" disabled={!selectedCollaborator}>
                                                    <Send className="mr-2 h-4 w-4" /> Enviar Solicitud
                                                </Button>
                                            </div>
                                        </DialogContent>
                                    </Dialog>
                                )}
                                {isCollaborator && (
                                    <Badge variant='outline' className='border-blue-500 text-blue-600'><Users className="mr-2 h-4 w-4" /> Colaborando</Badge>
                                )}
                            </div>
                            {suggestedTime !== null && (
                                <div className="flex items-center gap-2 text-sm text-muted-foreground mt-1">
                                    <Clock className="h-4 w-4" />
                                    <span>Tiempo Sugerido: {formatHoursAndMinutes(suggestedTime)}</span>
                                </div>
                            )}
                        </div>
                        <div className="flex flex-col items-end gap-2">
                            <Badge variant={getStatusBadgeVariant()} className={getStatusBadgeClass()}>{taskInfo.status}</Badge>
                        </div>
                    </div>
                </CardHeader>
                <CardContent className="space-y-4">
                    <div className="border bg-background rounded-lg p-4 flex flex-col items-center justify-center gap-4">
                        <div className="text-center">
                            <span className={cn(
                                "text-5xl font-mono font-semibold transition-colors",
                                taskInfo.status === 'Pausada' || taskInfo.status === 'En Almuerzo' ? 'text-destructive' : 'text-primary'
                            )}>
                                {taskInfo.status === 'En Almuerzo' ? formatTime(lunchCountdown || 0) : formatTime(currentTime)}
                            </span>
                            <p className="text-sm font-medium text-muted-foreground">
                                {taskInfo.status === 'En Almuerzo' ? 'Tiempo de Almuerzo Restante' : 'Tiempo de Ejecución'}
                            </p>
                        </div>
                        <div className="flex flex-wrap items-center justify-center gap-2">
                            {taskInfo.status === 'Pendiente' && (
                                <Button onClick={() => onAction('resume')} size="lg" disabled={isProcessing}><Play className="mr-2" /> Iniciar Tarea</Button>
                            )}
                            {taskInfo.status === 'En Proceso' && (
                                <>
                                    <Button variant="outline" onClick={handlePause} disabled={isProcessing}><Pause className="mr-2" />Pausar Tarea</Button>
                                    <Button onClick={handleStartLunch} variant="secondary" disabled={hasTakenLunch || isProcessing}><Utensils className="mr-2" />Almuerzo</Button>
                                </>
                            )}
                            {taskInfo.status === 'Pausada' && (
                                <AlertDialog>
                                    <AlertDialogTrigger asChild>
                                        <Button disabled={isProcessing}><Play className="mr-2" /> Reanudar Tarea</Button>
                                    </AlertDialogTrigger>
                                    <AlertDialogContent>
                                        <AlertDialogHeader>
                                            <AlertDialogTitle>Motivo de la Pausa</AlertDialogTitle>
                                            <AlertDialogDescription>
                                                Por favor seleccione el motivo para un mejor registro. El tiempo de pausa fue: {formatTime(currentPauseTime)}
                                            </AlertDialogDescription>
                                        </AlertDialogHeader>
                                        <div className="py-2">
                                            <RadioGroup onValueChange={setSelectedPauseReason} value={selectedPauseReason} className="grid gap-2">
                                                {pauseReasons.map(reason => (
                                                    <div key={reason.id} className="flex items-center space-x-2">
                                                        <RadioGroupItem value={reason.id} id={reason.id} />
                                                        <Label htmlFor={reason.id}>{reason.label}</Label>
                                                    </div>
                                                ))}
                                            </RadioGroup>
                                            {selectedPauseReason === 'otro' && (
                                                <Input
                                                    className="mt-4"
                                                    placeholder="Por favor, especifique el motivo..."
                                                    value={otherPauseReason}
                                                    onChange={(e) => setOtherPauseReason(e.target.value)}
                                                />
                                            )}
                                        </div>
                                        <AlertDialogFooter>
                                            <AlertDialogAction onClick={() => {
                                                const reason = selectedPauseReason === 'otro' ? otherPauseReason : pauseReasons.find(r => r.id === selectedPauseReason)?.label;
                                                handleResume(false, reason);
                                                setSelectedPauseReason('');
                                                setOtherPauseReason('');
                                            }}>
                                                Confirmar y Reanudar
                                            </AlertDialogAction>
                                        </AlertDialogFooter>
                                    </AlertDialogContent>
                                </AlertDialog>
                            )}
                            {taskInfo.status === 'En Almuerzo' && (
                                <Button onClick={() => handleResume(true)} disabled={isProcessing}><Play className="mr-2" /> Volver del Almuerzo</Button>
                            )}
                            {(taskInfo.status === 'En Proceso' || taskInfo.status === 'Pausada') && (
                                <AlertDialog>
                                    <AlertDialogTrigger asChild>
                                        <Button
                                            variant="destructive"
                                            disabled={(isBatchTask && batchTaskCount === 0) || isUploading || isProcessing}
                                        >
                                            {isUploading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <CircleCheckBig className="mr-2 h-4 w-4" />}
                                            {isUploading ? 'Subiendo imágenes...' : (isCollaborator ? 'Finalizar Colaboración' : finishButtonText)}
                                        </Button>
                                    </AlertDialogTrigger>
                                    <AlertDialogContent>
                                        <AlertDialogHeader>
                                            <AlertDialogTitle>¿Está seguro que desea finalizar la tarea?</AlertDialogTitle>
                                            <AlertDialogDescription>
                                                Esta acción no se puede deshacer. Se registrará la hora de finalización y el tiempo total.
                                                {isBatchTask && batchTaskCount && batchTaskCount > 0 ? ` Se distribuirá el tiempo entre las ${batchTaskCount} OTs del lote.` : ''}
                                            </AlertDialogDescription>
                                        </AlertDialogHeader>
                                        {!isCollaborator && (
                                            <div className="py-2">
                                                <Label htmlFor="final-notes">Notas Finales (Opcional)</Label>
                                                <Textarea id="final-notes" value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Agregue notas sobre el proceso, materiales, etc." className="mt-2" />
                                            </div>
                                        )}
                                        <AlertDialogFooter>
                                            <AlertDialogCancel>Cancelar</AlertDialogCancel>
                                            <AlertDialogAction onClick={handleFinish}>Sí, Finalizar</AlertDialogAction>
                                        </AlertDialogFooter>
                                    </AlertDialogContent>
                                </AlertDialog>
                            )}
                        </div>
                    </div>

                    <div className="mt-4">
                        <AlertDialog onOpenChange={(open) => !open && setSuspensionReason('')}>
                            <AlertDialogTrigger asChild>
                                <Button variant="outline" className="w-full bg-yellow-400/20 hover:bg-yellow-400/30 text-yellow-800 border-yellow-500/50" disabled={taskInfo.status === 'En Almuerzo' || taskInfo.status === 'Pausada' || isProcessing}>
                                    <AlertTriangle className="mr-2" /> Suspender Tarea
                                </Button>
                            </AlertDialogTrigger>
                            <AlertDialogContent>
                                <AlertDialogHeader>
                                    <AlertDialogTitle>Suspender Tarea</AlertDialogTitle>
                                    <AlertDialogDescription>
                                        Seleccione el motivo de la suspensión. Si es por reasignación, se requerirá autorización del coordinador.
                                    </AlertDialogDescription>
                                </AlertDialogHeader>
                                <RadioGroup onValueChange={setSuspensionReason} className="my-4">
                                    <div className="flex items-center space-x-2">
                                        <RadioGroupItem value="reasignacion de tarea" id="r1" />
                                        <Label htmlFor="r1">Reasignación de tarea (requiere autorización)</Label>
                                    </div>
                                    <div className="flex items-center space-x-2">
                                        <RadioGroupItem value="final de jornada" id="r2" />
                                        <Label htmlFor="r2">Final de jornada</Label>
                                    </div>
                                    <div className="flex items-center space-x-2">
                                        <RadioGroupItem value="autorizado por administracion" id="r3" />
                                        <Label htmlFor="r3">Autorizado por administración</Label>
                                    </div>
                                    <div className="flex items-center space-x-2">
                                        <RadioGroupItem value="falta de material/repuesto" id="r4" />
                                        <Label htmlFor="r4">Falta de material/repuesto</Label>
                                    </div>
                                    <div className="flex items-center space-x-2">
                                        <RadioGroupItem value="servicio/retiro de equipos y/o materiales" id="r5" />
                                        <Label htmlFor="r5">Servicio/Retiro de equipos y/o materiales</Label>
                                    </div>
                                </RadioGroup>
                                <AlertDialogFooter>
                                    <AlertDialogCancel>Cancelar</AlertDialogCancel>
                                    <AlertDialogAction onClick={handleSuspend} disabled={!suspensionReason}>Confirmar Suspensión</AlertDialogAction>
                                </AlertDialogFooter>
                            </AlertDialogContent>
                        </AlertDialog>
                    </div>
                </CardContent>
            </Card>
            {showImageUploader &&
                <PhotoUploader
                    documentId={taskInfo.uniqueId}
                    collectionName="tasks"
                    storagePath={`ots/${taskInfo.otId}/${taskInfo.uniqueId}`}
                    existingImageUrls={taskInfo.imageUrls || []}
                    onFileSelectForImmediateUpload={handleImmediateUpload}
                    onDeleteComplete={onImageChange}
                />
            }
        </div>
    );
}
