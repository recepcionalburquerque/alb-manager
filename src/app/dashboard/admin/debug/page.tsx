
'use client';

import { useState, useEffect, useCallback } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Bug, AlertTriangle, Loader2, Clock, Globe, Hourglass, DatabaseZap, CheckCircle, RefreshCw, History, Calendar as CalendarIcon, Eraser, Settings, Save } from "lucide-react";
import { userDatabase } from '@/lib/mock-data';
import { useToast } from '@/hooks/use-toast';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { cn } from '@/lib/utils';
import { collection, query, where, writeBatch, doc, onSnapshot } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import type { CurrentTaskInfo } from '../../tasks/current/page';
import { format, toZonedTime } from 'date-fns-tz';
import { syncSuggestedTimesInTasks, deleteAllIdealTimes, runHistoricalAverageMigration, findAndRemoveAnomalousPauses, getAppSettings, saveAppSettings, AppSettings } from '@/lib/firestore';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Calendar } from '@/components/ui/calendar';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { es } from 'date-fns/locale';

interface User {
  id: string;
  name: string;
  role: 'Administrador' | 'Operario' | 'Coordinador';
  avatarUrl?: string;
}

const AVATAR_STORAGE_KEY = 'user_avatars_data';
const CONFIRMATION_TEXT_CLEAR_TASK = 'CONFIRMAR';
const CONFIRMATION_TEXT_SYNC_TIMES = 'SINCRONIZAR TIEMPOS';
const CONFIRMATION_TEXT_RESET_TIMES = 'REINICIAR TIEMPOS';
const CONFIRMATION_TEXT_MIGRATE_AVG = 'MIGRAR PROMEDIOS';
const CONFIRMATION_TEXT_CORRECT_PAUSE = 'CORREGIR PAUSA';
const TIME_ZONE = 'America/Argentina/Buenos_Aires';

const operators = userDatabase.users.filter(u => u.role === 'Operario');

export default function DebugToolsPage() {
    const { toast } = useToast();
    const [selectedUser, setSelectedUser] = useState<User | null>(null);
    const [isClearTaskAlertOpen, setIsClearTaskAlertOpen] = useState(false);
    const [isSyncTimesAlertOpen, setIsSyncTimesAlertOpen] = useState(false);
    const [isResetTimesAlertOpen, setIsResetTimesAlertOpen] = useState(false);
    const [isMigrateAvgAlertOpen, setIsMigrateAvgAlertOpen] = useState(false);
    const [isCorrectPauseAlertOpen, setIsCorrectPauseAlertOpen] = useState(false);

    const [confirmationInput, setConfirmationInput] = useState('');
    const [avatars, setAvatars] = useState<Record<string, string>>({});
    const [liveTasks, setLiveTasks] = useState<Record<string, CurrentTaskInfo>>({});
    const [isLoading, setIsLoading] = useState(true);
    const [isSyncing, setIsSyncing] = useState(false);
    const [isResetting, setIsResetting] = useState(false);
    const [isMigrating, setIsMigrating] = useState(false);
    const [isCorrecting, setIsCorrecting] = useState(false);
    const [currentTime, setCurrentTime] = useState<Date | null>(null);
    
    // State for the new correction tool
    const [correctionUserId, setCorrectionUserId] = useState<string>(''); 
    const [correctionDate, setCorrectionDate] = useState<Date | undefined>(undefined);
    
    // State for app settings
    const [appSettings, setAppSettings] = useState<AppSettings | null>(null);
    const [isSavingSettings, setIsSavingSettings] = useState(false);


    useEffect(() => {
        // Set the initial time on the client-side to avoid hydration mismatch
        setCurrentTime(new Date());
        // Set initial date for correction tool on client to avoid hydration mismatch
        setCorrectionDate(new Date());
        
        const timer = setInterval(() => setCurrentTime(new Date()), 1000);
        
        getAppSettings().then(settings => {
            setAppSettings(settings);
        });

        return () => clearInterval(timer);
    }, []);

    useEffect(() => {
        // Load non-Firestore data initially
        try {
            const storedAvatars = localStorage.getItem(AVATAR_STORAGE_KEY);
            if (storedAvatars) setAvatars(JSON.parse(storedAvatars));
        } catch (e) { console.error("Failed to load avatars:", e); }

        // Set up the real-time listener for tasks
        const tasksQuery = query(collection(db, 'tasks'), where("status", "in", ["En Proceso", "Pausada", "En Almuerzo", "Esperando Autorización"]));
        
        const unsubscribe = onSnapshot(tasksQuery, (querySnapshot) => {
            const tasksMap: Record<string, CurrentTaskInfo> = {};
            querySnapshot.forEach(doc => {
                const task = doc.data() as CurrentTaskInfo;
                task.uniqueId = doc.id;
                tasksMap[task.userId] = task;
            });
            setLiveTasks(tasksMap);
            setIsLoading(false);
        }, (error) => {
            console.error("Error listening to live tasks:", error);
            toast({ title: "Error de Conexión", description: "No se pudieron cargar las tareas activas en tiempo real.", variant: "destructive" });
            setIsLoading(false);
        });

        // Cleanup listener on component unmount
        return () => unsubscribe();
    }, [toast]);

    const handleOpenClearTaskAlert = (user: User) => {
        setSelectedUser(user);
        setIsClearTaskAlertOpen(true);
        setConfirmationInput('');
    };
    
    const handleForceClearState = async () => {
        if (!selectedUser) return;
        
        try {
            const userTask = liveTasks[selectedUser.id];
            if (!userTask || !userTask.uniqueId) {
                toast({ title: "Sin Tareas Activas", description: `${selectedUser.name} no tenía una tarea activa para limpiar.`, variant: "default" });
                setIsClearTaskAlertOpen(false);
                return;
            }

            const batch = writeBatch(db);
            const taskRef = doc(db, 'tasks', userTask.uniqueId);
            batch.delete(taskRef);
            
            const authRef = doc(db, 'authorizations', userTask.uniqueId);
            batch.delete(authRef);

            await batch.commit();
            
            toast({ title: "Estado Limpiado", description: `Se ha forzado la limpieza de la tarea activa de ${selectedUser.name}.` });
            
        } catch (error) {
            console.error("Error forcing task clear:", error);
            toast({ title: "Error", description: "No se pudo limpiar la tarea.", variant: "destructive"});
        }
        
        setIsClearTaskAlertOpen(false);
        setSelectedUser(null);
    };

    const handleSyncSuggestedTimes = async () => {
        setIsSyncing(true);
        setConfirmationInput('');
        try {
            const result = await syncSuggestedTimesInTasks();
            toast({
                title: (
                    <div className="flex items-center gap-2">
                      <CheckCircle className="h-5 w-5 text-green-600" />
                      <span className="font-semibold">Sincronización Completa</span>
                    </div>
                ),
                description: `${result.updatedCount} de ${result.scannedCount} tareas fueron actualizadas al nuevo tiempo sugerido.`,
            });
        } catch (error) {
            console.error("Error syncing suggested times:", error);
            toast({ title: "Error de Sincronización", description: "No se pudieron actualizar los tiempos de las tareas.", variant: "destructive" });
        } finally {
            setIsSyncing(false);
            setIsSyncTimesAlertOpen(false);
        }
    };
    
     const handleResetIdealTimes = async () => {
        setIsResetting(true);
        setConfirmationInput('');
        try {
            await deleteAllIdealTimes();
            toast({
                title: (
                    <div className="flex items-center gap-2">
                      <CheckCircle className="h-5 w-5 text-green-600" />
                      <span className="font-semibold">Tiempos Reiniciados</span>
                    </div>
                ),
                description: `Se han borrado todos los Tiempos Ideales. Puede importarlos nuevamente.`,
            });
        } catch (error) {
            console.error("Error resetting ideal times:", error);
            toast({ title: "Error al Reiniciar", description: "No se pudieron borrar los tiempos ideales.", variant: "destructive" });
        } finally {
            setIsResetting(false);
            setIsResetTimesAlertOpen(false);
        }
    };

     const handleMigrateAverages = async () => {
        setIsMigrating(true);
        setConfirmationInput('');
        try {
            const result = await runHistoricalAverageMigration();
            toast({
                title: (
                    <div className="flex items-center gap-2">
                      <CheckCircle className="h-5 w-5 text-green-600" />
                      <span className="font-semibold">Migración Completa</span>
                    </div>
                ),
                description: `Se procesaron ${result.processed} tareas y se migraron los promedios de ${result.migrated} tareas válidas (OTs "25-").`,
            });
        } catch (error) {
            console.error("Error migrating averages:", error);
            toast({ title: "Error de Migración", description: "No se pudieron calcular los promedios históricos.", variant: "destructive" });
        } finally {
            setIsMigrating(false);
            setIsMigrateAvgAlertOpen(false);
        }
    };

    const handleCorrectPause = async () => {
        if (!correctionUserId || !correctionDate) {
            toast({ title: "Datos incompletos", description: "Por favor, seleccione un operario y una fecha.", variant: "destructive" });
            return;
        }
        setIsCorrecting(true);
        setConfirmationInput('');
        try {
            const removedCount = await findAndRemoveAnomalousPauses(correctionUserId, correctionDate);
            if (removedCount > 0) {
                 toast({
                    title: (
                        <div className="flex items-center gap-2">
                          <CheckCircle className="h-5 w-5 text-green-600" />
                          <span className="font-semibold">Corrección Aplicada</span>
                        </div>
                    ),
                    description: `Se encontraron y eliminaron ${removedCount} registro(s) de pausa anómalos para el día seleccionado.`,
                });
            } else {
                 toast({
                    title: "Sin Cambios",
                    description: `No se encontraron pausas anómalas (mayores a 30 min) para ${operators.find(o => o.id === correctionUserId)?.name} en la fecha seleccionada.`,
                });
            }
        } catch (error) {
            console.error("Error correcting pause data:", error);
            toast({ title: "Error de Corrección", description: "No se pudo realizar la operación.", variant: "destructive" });
        } finally {
            setIsCorrecting(false);
            setIsCorrectPauseAlertOpen(false);
        }
    };

    const handleSaveSettings = async () => {
        if (!appSettings) return;
        const timeRegex = /^([01]\d|2[0-3]):([0-5]\d)$/;
        if (!timeRegex.test(appSettings.horaDeSuspensionAutomatica)) {
            toast({
                title: "Formato de Hora Inválido",
                description: "Por favor, ingrese la hora en formato HH:MM (ej: 18:05).",
                variant: "destructive",
            });
            return;
        }

        setIsSavingSettings(true);
        try {
            await saveAppSettings(appSettings);
            toast({
                title: "Configuración Guardada",
                description: "La hora de suspensión automática ha sido actualizada para toda la planta.",
            });
        } catch (error) {
            toast({
                title: "Error al Guardar",
                description: "No se pudo guardar la configuración.",
                variant: "destructive",
            });
        } finally {
            setIsSavingSettings(false);
        }
    };

    const serverTime = currentTime;
    const localTime = serverTime ? toZonedTime(serverTime, TIME_ZONE) : null;
    
    let timeDiffDisplay = '...';
    if (localTime && serverTime) {
        const timeDiffHours = (localTime.getTime() - serverTime.getTime()) / (1000 * 60 * 60);
        const timeDiffSign = timeDiffHours > 0 ? '+' : '';
        timeDiffDisplay = `${timeDiffSign}${Math.round(timeDiffHours)}`;
    }
    
    return (
        <div className="space-y-8">
            <div>
                <h1 className="text-3xl font-headline font-bold flex items-center gap-2">
                    <Bug className="h-8 w-8"/> Herramientas de Soporte
                </h1>
                <p className="text-muted-foreground">
                    Utilice estas herramientas para resolver problemas o estados inconsistentes en la aplicación.
                </p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                <Card>
                    <CardHeader>
                        <CardTitle className="flex items-center gap-2"><Settings /> Configuración Global</CardTitle>
                        <CardDescription>
                            Ajustes que aplican a toda la planta. Los cambios se propagan en tiempo real.
                        </CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        {appSettings === null ? (
                            <div className="flex justify-center items-center h-24"><Loader2 className="h-6 w-6 animate-spin" /></div>
                        ) : (
                            <div className="flex flex-col sm:flex-row items-center gap-4">
                                <div className="grid gap-2 w-full sm:flex-1">
                                    <Label htmlFor="suspension-time">Hora de Suspensión Automática</Label>
                                    <Input
                                        id="suspension-time"
                                        placeholder="HH:MM"
                                        value={appSettings.horaDeSuspensionAutomatica}
                                        onChange={(e) => setAppSettings(prev => prev ? { ...prev, horaDeSuspensionAutomatica: e.target.value } : null)}
                                    />
                                </div>
                                <div className="w-full sm:w-auto self-end">
                                    <Button onClick={handleSaveSettings} disabled={isSavingSettings} className="w-full">
                                        {isSavingSettings ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Save className="mr-2 h-4 w-4" />}
                                        Guardar
                                    </Button>
                                </div>
                            </div>
                        )}
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader>
                        <CardTitle>Verificador de Zona Horaria</CardTitle>
                        <CardDescription>
                            Confirma la conversión de hora del servidor (UTC) a hora local (Argentina).
                        </CardDescription>
                    </CardHeader>
                    <CardContent className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-center text-sm">
                        <div className="p-2 bg-muted/50 rounded-lg">
                            <Globe className="mx-auto h-6 w-6 text-blue-500 mb-1" />
                            <p className="font-semibold">Servidor (UTC)</p>
                            <p className="text-lg font-mono">{serverTime ? format(serverTime, 'HH:mm:ss') : '...'}</p>
                        </div>
                        <div className="p-2 bg-muted/50 rounded-lg">
                            <Clock className="mx-auto h-6 w-6 text-green-600 mb-1" />
                            <p className="font-semibold">Local (Arg)</p>
                            <p className="text-lg font-mono">{localTime ? format(localTime, 'HH:mm:ss', { timeZone: TIME_ZONE }) : '...'}</p>
                        </div>
                        <div className="p-2 bg-muted/50 rounded-lg">
                            <Hourglass className="mx-auto h-6 w-6 text-orange-500 mb-1" />
                            <p className="font-semibold">Diferencia</p>
                            <p className="text-lg font-mono">{timeDiffDisplay !== '...' ? `${timeDiffDisplay} hs` : '...'}</p>
                        </div>
                    </CardContent>
                </Card>
            </div>
            
            <Card>
                <CardHeader>
                    <CardTitle>Corrección Manual de Actividad</CardTitle>
                    <CardDescription>
                        Esta herramienta permite eliminar registros de pausas anómalas (mayores a 30 minutos) de un día específico para un operario. Use esto para corregir los KPIs si un error ha causado un tiempo de pausa incorrecto.
                    </CardDescription>
                </CardHeader>
                <CardContent className="flex flex-col sm:flex-row items-center gap-4">
                    <div className="grid gap-2 w-full sm:w-auto">
                        <Label>Operario</Label>
                        <Select value={correctionUserId} onValueChange={setCorrectionUserId}>
                            <SelectTrigger className="w-full sm:w-[250px]"><SelectValue placeholder="Seleccione un operario" /></SelectTrigger>
                            <SelectContent>
                                {operators.map(op => <SelectItem key={op.id} value={op.id}>{op.name}</SelectItem>)}
                            </SelectContent>
                        </Select>
                    </div>
                     <div className="grid gap-2 w-full sm:w-auto">
                        <Label>Fecha del Error</Label>
                        <Popover>
                            <PopoverTrigger asChild>
                                <Button variant="outline" className={cn("w-full sm:w-[240px] justify-start text-left font-normal", !correctionDate && "text-muted-foreground")}>
                                    <CalendarIcon className="mr-2 h-4 w-4" />
                                    {correctionDate ? format(correctionDate, "PPP", { locale: es }) : <span>Seleccione fecha</span>}
                                </Button>
                            </PopoverTrigger>
                            <PopoverContent className="w-auto p-0">
                                <Calendar mode="single" selected={correctionDate} onSelect={setCorrectionDate} initialFocus />
                            </PopoverContent>
                        </Popover>
                    </div>
                    <div className="self-end">
                        <Button variant="secondary" onClick={() => { setConfirmationInput(''); setIsCorrectPauseAlertOpen(true); }} disabled={!correctionUserId || !correctionDate}>
                            <Eraser className="mr-2 h-4 w-4" />
                            Buscar y Eliminar Pausas
                        </Button>
                    </div>
                </CardContent>
            </Card>

            <Card>
                <CardHeader>
                    <CardTitle>Sincronización y Migración de Datos</CardTitle>
                    <CardDescription>
                        Herramientas para actualizar o procesar datos en lote a través de todo el sistema.
                    </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                     <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between p-4 bg-green-500/10 border border-green-500/20 rounded-lg">
                        <div>
                             <h4 className="font-bold flex items-center gap-2"><History className="text-green-600"/> Migrar Promedios Históricos</h4>
                             <p className="text-sm text-muted-foreground mt-1">
                                **(Paso 1 de la Transición)**. Esta acción se ejecuta UNA SOLA VEZ para calcular los promedios de todas las tareas históricas válidas (OTs que empiezan con "25-") y guardarlos en la nueva tabla de promedios. Es el primer paso para habilitar la nueva página de Tiempos Ideales.
                             </p>
                        </div>
                        <Button variant="outline" onClick={() => { setConfirmationInput(''); setIsMigrateAvgAlertOpen(true); }}>
                            <History className="mr-2 h-4 w-4" />
                            Migrar Promedios
                        </Button>
                    </div>
                    <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between p-4 bg-blue-500/10 border border-blue-500/20 rounded-lg">
                        <div>
                             <h4 className="font-bold flex items-center gap-2"><RefreshCw className="text-blue-500"/> Sincronizar Tiempos Sugeridos en Tareas</h4>
                             <p className="text-sm text-muted-foreground mt-1">
                                Esta acción recalcula el 'Tiempo Sugerido' para TODAS las tareas (pasadas y presentes) basándose en la tabla actual de Tiempos Ideales. Úsela con precaución y principalmente para corregir errores de carga masivos. Modificar el objetivo de tareas ya completadas puede impactar la consistencia de los informes de rendimiento históricos.
                             </p>
                        </div>
                        <Button variant="outline" onClick={() => { setConfirmationInput(''); setIsSyncTimesAlertOpen(true); }}>
                            <RefreshCw className="mr-2 h-4 w-4" />
                            Sincronizar Tiempos
                        </Button>
                    </div>
                     <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between p-4 bg-destructive/10 border border-destructive/20 rounded-lg">
                        <div>
                             <h4 className="font-bold flex items-center gap-2"><DatabaseZap className="text-destructive"/> Acción Irreversible: Reiniciar Tiempos Ideales</h4>
                             <p className="text-sm text-muted-foreground mt-1">
                                Esta acción **borrará permanentemente TODOS** los registros de la tabla de Tiempos Ideales. Úselo solo si necesita limpiar la base de datos para una nueva importación masiva desde cero para corregir errores estructurales (ej. duplicados por mal formato).
                             </p>
                        </div>
                        <Button variant="destructive" onClick={() => { setConfirmationInput(''); setIsResetTimesAlertOpen(true); }}>
                            <DatabaseZap className="mr-2 h-4 w-4" />
                            Reiniciar Tiempos
                        </Button>
                    </div>
                </CardContent>
            </Card>

            <Card>
                <CardHeader>
                    <CardTitle>Limpieza de Tareas Atascadas</CardTitle>
                    <CardDescription>
                        Si un operario se queda "atascado" con una tarea que no puede finalizar, puede forzar la limpieza de su estado aquí. Esta acción lo liberará para comenzar una nueva tarea.
                    </CardDescription>
                </CardHeader>
                <CardContent className="overflow-x-auto">
                    {isLoading ? (
                         <div className="flex justify-center items-center h-40">
                            <Loader2 className="h-8 w-8 animate-spin" />
                         </div>
                    ) : (
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>Operario</TableHead>
                                <TableHead>Estado Actual</TableHead>
                                <TableHead className="text-right">Acción</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {operators.map((user) => {
                                const isActive = !!liveTasks[user.id];
                                const fallback = user.name.substring(0, 2).toUpperCase();
                                return (
                                    <TableRow key={user.id}>
                                        <TableCell>
                                            <div className='flex items-center gap-3'>
                                                <Avatar>
                                                     <AvatarImage src={avatars[user.id] || user.avatarUrl || `https://placehold.co/150x150/CCCCCC/FFFFFF.png?text=${fallback}`} data-ai-hint="user avatar" />
                                                     <AvatarFallback>{fallback}</AvatarFallback>
                                                </Avatar>
                                                <span className="font-medium">{user.name}</span>
                                            </div>
                                        </TableCell>
                                        <TableCell>
                                            <span className={cn("text-sm font-semibold", isActive ? 'text-destructive' : 'text-green-600')}>
                                                {isActive ? 'Tarea Activa (Posiblemente Atascado)' : 'Libre'}
                                            </span>
                                        </TableCell>
                                        <TableCell className="text-right">
                                            <Button 
                                                variant="destructive" 
                                                onClick={() => handleOpenClearTaskAlert(user)}
                                                disabled={!isActive}
                                            >
                                                Forzar Limpieza de Estado
                                            </Button>
                                        </TableCell>
                                    </TableRow>
                                );
                            })}
                        </TableBody>
                    </Table>
                    )}
                </CardContent>
            </Card>

            <AlertDialog open={isClearTaskAlertOpen} onOpenChange={setIsClearTaskAlertOpen}>
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle className="flex items-center gap-2">
                            <AlertTriangle className="text-destructive"/> ¿Está absolutamente seguro?
                        </AlertDialogTitle>
                        <AlertDialogDescription>
                            Esta acción es irreversible. Se eliminará la tarea en curso de <strong>{selectedUser?.name}</strong>, y cualquier tiempo no guardado se perderá. Esta acción solo debe usarse si el operario está realmente bloqueado y no puede finalizar su tarea de forma normal.
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <div className="py-2">
                        <Label htmlFor="confirmation-input-task" className="font-semibold">
                            Para confirmar, escriba <strong className="text-destructive">{CONFIRMATION_TEXT_CLEAR_TASK}</strong> a continuación:
                        </Label>
                        <Input 
                            id="confirmation-input-task"
                            value={confirmationInput}
                            onChange={(e) => setConfirmationInput(e.target.value)}
                            className="mt-2"
                        />
                    </div>
                    <AlertDialogFooter>
                        <AlertDialogCancel>Cancelar</AlertDialogCancel>
                        <AlertDialogAction 
                            onClick={handleForceClearState} 
                            disabled={confirmationInput !== CONFIRMATION_TEXT_CLEAR_TASK}
                            className="bg-destructive hover:bg-destructive/90"
                        >
                            Sí, limpiar estado
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
            
            <AlertDialog open={isSyncTimesAlertOpen} onOpenChange={setIsSyncTimesAlertOpen}>
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle className="flex items-center gap-2">
                            <AlertTriangle className="text-blue-500"/> ¿Sincronizar Tiempos Sugeridos?
                        </AlertDialogTitle>
                        <AlertDialogDescription>
                            Esta acción es irreversible y actualizará el tiempo sugerido en TODAS las tareas existentes para que coincida con la tabla de Tiempos Ideales actual. Los informes históricos cambiarán.
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <div className="py-2">
                        <Label htmlFor="confirmation-input-times" className="font-semibold">
                            Para confirmar, escriba <strong className="text-blue-600">{CONFIRMATION_TEXT_SYNC_TIMES}</strong> a continuación:
                        </Label>
                        <Input 
                            id="confirmation-input-times"
                            value={confirmationInput}
                            onChange={(e) => setConfirmationInput(e.target.value)}
                            className="mt-2"
                        />
                    </div>
                    <AlertDialogFooter>
                        <AlertDialogCancel>Cancelar</AlertDialogCancel>
                        <AlertDialogAction 
                            onClick={handleSyncSuggestedTimes} 
                            disabled={confirmationInput !== CONFIRMATION_TEXT_SYNC_TIMES || isSyncing}
                        >
                            {isSyncing && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                            Sí, sincronizar tareas
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>

            <AlertDialog open={isResetTimesAlertOpen} onOpenChange={setIsResetTimesAlertOpen}>
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle className="flex items-center gap-2">
                            <AlertTriangle className="text-destructive"/> ¿Reiniciar TODOS los Tiempos Ideales?
                        </AlertDialogTitle>
                        <AlertDialogDescription>
                            Esta acción **borrará permanentemente** todos los registros de Tiempos Ideales. Es irreversible. Use esto solo para limpiar la base de datos antes de una nueva importación masiva.
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <div className="py-2">
                        <Label htmlFor="confirmation-input-reset-times" className="font-semibold">
                            Para confirmar, escriba <strong className="text-destructive">{CONFIRMATION_TEXT_RESET_TIMES}</strong> a continuación:
                        </Label>
                        <Input 
                            id="confirmation-input-reset-times"
                            value={confirmationInput}
                            onChange={(e) => setConfirmationInput(e.target.value)}
                            className="mt-2"
                        />
                    </div>
                    <AlertDialogFooter>
                        <AlertDialogCancel>Cancelar</AlertDialogCancel>
                        <AlertDialogAction 
                            onClick={handleResetIdealTimes} 
                            disabled={confirmationInput !== CONFIRMATION_TEXT_RESET_TIMES || isResetting}
                            className="bg-destructive hover:bg-destructive/90"
                        >
                            {isResetting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                            Sí, borrar todo
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>

             <AlertDialog open={isMigrateAvgAlertOpen} onOpenChange={setIsMigrateAvgAlertOpen}>
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle className="flex items-center gap-2">
                            <AlertTriangle className="text-green-600"/> ¿Confirmar Migración de Promedios?
                        </AlertDialogTitle>
                        <AlertDialogDescription>
                            Esta acción leerá todas las tareas completadas de la historia y calculará los promedios de tiempo real, guardándolos en una nueva tabla optimizada. Solo se incluirán OTs que comiencen con "25-".
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <div className="py-2">
                        <Label htmlFor="confirmation-input-migrate-avg" className="font-semibold">
                            Para confirmar, escriba <strong className="text-green-700">{CONFIRMATION_TEXT_MIGRATE_AVG}</strong> a continuación:
                        </Label>
                        <Input 
                            id="confirmation-input-migrate-avg"
                            value={confirmationInput}
                            onChange={(e) => setConfirmationInput(e.target.value)}
                            className="mt-2"
                        />
                    </div>
                    <AlertDialogFooter>
                        <AlertDialogCancel>Cancelar</AlertDialogCancel>
                        <AlertDialogAction 
                            onClick={handleMigrateAverages} 
                            disabled={confirmationInput !== CONFIRMATION_TEXT_MIGRATE_AVG || isMigrating}
                            className="bg-green-600 hover:bg-green-700 text-white"
                        >
                            {isMigrating && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                            Sí, migrar datos
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
            
            <AlertDialog open={isCorrectPauseAlertOpen} onOpenChange={setIsCorrectPauseAlertOpen}>
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle className="flex items-center gap-2">
                           <AlertTriangle className="text-orange-500"/> ¿Confirmar Corrección de Pausas?
                        </AlertDialogTitle>
                        <AlertDialogDescription>
                            Esta acción buscará y eliminará permanentemente cualquier registro de pausa **mayor a 30 minutos** para <strong>{operators.find(o => o.id === correctionUserId)?.name}</strong> en la fecha <strong>{correctionDate ? format(correctionDate, "PPP", { locale: es }) : ''}</strong>. Use esto para corregir errores de datos.
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                     <div className="py-2">
                        <Label htmlFor="confirmation-input-correct-pause" className="font-semibold">
                            Para confirmar, escriba <strong className="text-orange-600">{CONFIRMATION_TEXT_CORRECT_PAUSE}</strong> a continuación:
                        </Label>
                        <Input 
                            id="confirmation-input-correct-pause"
                            value={confirmationInput}
                            onChange={(e) => setConfirmationInput(e.target.value)}
                            className="mt-2"
                        />
                    </div>
                    <AlertDialogFooter>
                        <AlertDialogCancel>Cancelar</AlertDialogCancel>
                        <AlertDialogAction 
                            onClick={handleCorrectPause} 
                            disabled={confirmationInput !== CONFIRMATION_TEXT_CORRECT_PAUSE || isCorrecting}
                        >
                            {isCorrecting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                            Sí, corregir
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </div>
    );
}
