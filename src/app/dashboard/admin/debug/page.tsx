// src/app/dashboard/admin/debug/page.tsx
'use client';

import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Bug, AlertTriangle, Loader2, Clock, Globe, Hourglass, DatabaseZap, CheckCircle, RefreshCw, History, Calendar as CalendarIcon, Eraser, Settings, Save, Search, Database, Layers, Wrench, DollarSign } from "lucide-react";
import { userDatabase } from '@/lib/mock-data';
import { useToast } from '@/hooks/use-toast';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { cn } from '@/lib/utils';
import { collection, query, where, writeBatch, doc, onSnapshot } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import type { CurrentTaskInfo, AppSettings, User } from '@/lib/types';
import { format, toZonedTime } from 'date-fns-tz';
import { 
    syncSuggestedTimesInTasks, 
    deleteAllIdealTimes, 
    runHistoricalAverageMigration, 
    findAndRemoveAnomalousPauses, 
    getAppSettings, 
    saveAppSettings, 
    generateKeywordsForExistingOts, 
    syncIdealTimesFromCode, 
    runUserSessionsMigration,
    runSparePartsHistoryMigration,
    migrateAlambresToAPR
} from '@/lib/firestore';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Calendar } from '@/components/ui/calendar';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { es } from 'date-fns/locale';
import { Separator } from '@/components/ui/separator';

const AVATAR_STORAGE_KEY = 'user_avatars_data';
const CONFIRMATION_TEXT_CLEAR_TASK = 'CONFIRMAR';
const CONFIRMATION_TEXT_SYNC_TIMES = 'SINCRONIZAR';
const CONFIRMATION_TEXT_SYNC_LAB = 'SINCRONIZAR LABORATORIO';
const CONFIRMATION_TEXT_REINDEX_OTS = 'REINDEXAR';
const CONFIRMATION_TEXT_MIGRATE_SESSIONS = 'MIGRAR SESIONES';
const CONFIRMATION_TEXT_MIGRATE_VALES = 'MIGRAR VALES';
const CONFIRMATION_TEXT_MIGRATE_ALAMBRES = 'MIGRAR ALAMBRES';
const TIME_ZONE = 'America/Argentina/Buenos_Aires';

const operators = userDatabase.users.filter(u => u.role === 'Operario');

export default function DebugToolsPage() {
    const { toast } = useToast();
    const [selectedUser, setSelectedUser] = useState<User | null>(null);
    const [isClearTaskAlertOpen, setIsClearTaskAlertOpen] = useState(false);
    const [isSyncTimesAlertOpen, setIsSyncTimesAlertOpen] = useState(false);
    const [isMigrateAvgAlertOpen, setIsMigrateAvgAlertOpen] = useState(false);
    const [isReindexAlertOpen, setIsReindexAlertOpen] = useState(false);
    const [isMigrateSessionsAlertOpen, setIsMigrateSessionsAlertOpen] = useState(false);
    const [isMigrateVouchersAlertOpen, setIsMigrateVouchersAlertOpen] = useState(false);
    const [isMigrateAlambresAlertOpen, setIsMigrateAlambresAlertOpen] = useState(false);

    const [confirmationInput, setConfirmationInput] = useState('');
    const [avatars, setAvatars] = useState<Record<string, string>>({});
    const [liveTasks, setLiveTasks] = useState<Record<string, CurrentTaskInfo>>({});
    const [isLoading, setIsLoading] = useState(true);
    const [isSyncing, setIsSyncing] = useState(false);
    const [isMigrating, setIsMigrating] = useState(false);
    const [isReindexing, setIsReindexing] = useState(false);
    const [isMigratingSessions, setIsMigratingSessions] = useState(false);
    const [isMigratingVouchers, setIsMigratingVouchers] = useState(false);
    const [isMigratingAlambres, setIsMigratingAlambres] = useState(false);
    const [currentTime, setCurrentTime] = useState<Date | null>(null);
    
    const [appSettings, setAppSettings] = useState<AppSettings | null>(null);
    const [isSavingSettings, setIsSavingSettings] = useState(false);


    useEffect(() => {
        setCurrentTime(new Date());
        const timer = setInterval(() => setCurrentTime(new Date()), 1000);
        getAppSettings().then(settings => setAppSettings(settings));
        return () => clearInterval(timer);
    }, []);

    useEffect(() => {
        try {
            const storedAvatars = localStorage.getItem(AVATAR_STORAGE_KEY);
            if (storedAvatars) setAvatars(JSON.parse(storedAvatars));
        } catch (e) { console.error(e); }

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
            setIsLoading(false);
        });
        return () => unsubscribe();
    }, []);

    const handleForceClearState = async () => {
        if (!selectedUser) return;
        try {
            const userTask = liveTasks[selectedUser.id];
            if (!userTask || !userTask.uniqueId) {
                toast({ title: "Sin Tareas Activas" });
                setIsClearTaskAlertOpen(false);
                return;
            }
            const batch = writeBatch(db);
            batch.delete(doc(db, 'tasks', userTask.uniqueId));
            batch.delete(doc(db, 'authorizations', userTask.uniqueId));
            await batch.commit();
            toast({ title: "Estado Limpiado" });
        } catch (error) {
            toast({ title: "Error", variant: "destructive"});
        }
        setIsClearTaskAlertOpen(false);
    };

    const handleReindexOts = async () => {
        setIsReindexing(true);
        try {
            const count = await generateKeywordsForExistingOts();
            toast({ title: "Re-indexación Completa", description: `${count} OTs han sido actualizadas para búsqueda híbrida.` });
        } catch (e) {
            toast({ title: "Error", description: "No se pudo completar la re-indexación.", variant: "destructive" });
        } finally {
            setIsReindexing(false);
            setIsReindexAlertOpen(false);
        }
    };

    const handleSyncTimesFromCode = async () => {
        setIsSyncing(true);
        try {
            const count = await syncIdealTimesFromCode();
            toast({ 
                title: "Sincronización Exitosa", 
                description: `${count} registros de tiempos ideales actualizados desde el código.` 
            });
        } catch (e) {
            toast({ title: "Error", description: "No se pudo completar la sincronización.", variant: "destructive" });
        } finally {
            setIsSyncing(false);
            setIsSyncTimesAlertOpen(false);
        }
    };

    const handleMigrateAverages = async () => {
        setIsMigrating(true);
        try {
            const result = await runHistoricalAverageMigration();
            toast({ 
                title: "Laboratorio Sincronizado", 
                description: `Se procesaron ${result.processed} tareas y se recalcularon ${result.migrated} combinaciones.` 
            });
        } catch (e) {
            console.error(e);
            toast({ title: "Error", description: "No se pudo completar la sincronización.", variant: "destructive" });
        } finally {
            setIsMigrating(false);
            setIsMigrateAvgAlertOpen(false);
        }
    };

    const handleMigrateSessions = async () => {
        setIsMigratingSessions(true);
        try {
            const result = await runUserSessionsMigration();
            toast({ 
                title: "Migración Exitosa", 
                description: `Se procesaron ${result.activityCount} actividades y ${result.sessionCount} sesiones de trabajo.` 
            });
        } catch (e) {
            console.error(e);
            toast({ title: "Error de Migración", description: "Ocurrió un error al aplanar los datos.", variant: "destructive" });
        } finally {
            setIsMigratingSessions(false);
            setIsMigrateSessionsAlertOpen(false);
        }
    };

    const handleMigrateVouchers = async () => {
        setIsMigratingVouchers(true);
        try {
            const result = await runSparePartsHistoryMigration();
            toast({ 
                title: "Sincronización de Vales Completa", 
                description: `Se procesaron ${result.processedVouchers} vales y se crearon ${result.createdRecords} registros de costo.` 
            });
        } catch (e) {
            console.error(e);
            toast({ title: "Error de Sincronización", description: "Ocurrió un error al procesar los vales.", variant: "destructive" });
        } finally {
            setIsMigratingVouchers(false);
            setIsMigrateVouchersAlertOpen(false);
        }
    };

    const handleMigrateAlambres = async () => {
        setIsMigratingAlambres(true);
        try {
            const count = await migrateAlambresToAPR();
            toast({ 
                title: "Migración de Alambres Completa", 
                description: `Se actualizaron ${count} registros de alambre a calidad APR.` 
            });
        } catch (e) {
            console.error(e);
            toast({ title: "Error de Migración", description: "Ocurrió un error al actualizar los alambres.", variant: "destructive" });
        } finally {
            setIsMigratingAlambres(false);
            setIsMigrateAlambresAlertOpen(false);
        }
    };

    const handleSaveSettings = async () => {
        if (!appSettings) return;
        setIsSavingSettings(true);
        try {
            await saveAppSettings(appSettings);
            toast({ title: "Configuración Guardada" });
        } catch (error) {
            toast({ title: "Error al Guardar", variant: "destructive" });
        } finally {
            setIsSavingSettings(false);
        }
    };

    const serverTime = currentTime;
    const localTime = serverTime ? toZonedTime(serverTime, TIME_ZONE) : null;
    
    return (
        <div className="space-y-8 p-4 md:p-8">
            <div>
                <h1 className="text-3xl font-headline font-bold flex items-center gap-2"><Bug className="h-8 w-8"/> Herramientas de Soporte</h1>
                <p className="text-muted-foreground">Resolución de estados inconsistentes y mantenimiento de datos.</p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                <Card>
                    <CardHeader>
                        <CardTitle className="flex items-center gap-2"><Settings /> Configuración Global</CardTitle>
                        <CardDescription>Valores maestros para toda la plataforma.</CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-6">
                        {appSettings === null ? (
                            <div className="flex justify-center h-24"><Loader2 className="h-6 w-6 animate-spin" /></div>
                        ) : (
                            <div className="space-y-6">
                                <div className="grid gap-2">
                                    <Label className="text-xs font-bold uppercase opacity-60">Hora de Suspensión Automática</Label>
                                    <div className="flex gap-4 items-center">
                                        <div className="relative flex-1">
                                            <Clock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                                            <Input 
                                                className="pl-10"
                                                value={appSettings.horaDeSuspensionAutomatica} 
                                                onChange={(e) => setAppSettings(prev => prev ? { ...prev, horaDeSuspensionAutomatica: e.target.value } : null)} 
                                            />
                                        </div>
                                    </div>
                                </div>

                                <Separator />

                                <div className="grid grid-cols-2 gap-4">
                                    <div className="grid gap-2">
                                        <Label className="text-xs font-bold uppercase opacity-60">Costo Revisión (ARS)</Label>
                                        <div className="relative">
                                            <DollarSign className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                                            <Input 
                                                type="number"
                                                className="pl-10"
                                                placeholder="0"
                                                value={appSettings.costoRevision || ''} 
                                                onChange={(e) => setAppSettings(prev => prev ? { ...prev, costoRevision: parseFloat(e.target.value) || 0 } : null)} 
                                            />
                                        </div>
                                    </div>
                                    <div className="grid gap-2">
                                        <Label className="text-xs font-bold uppercase opacity-60">Costo Armado (ARS)</Label>
                                        <div className="relative">
                                            <DollarSign className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                                            <Input 
                                                type="number"
                                                className="pl-10"
                                                placeholder="0"
                                                value={appSettings.costoArmado || ''} 
                                                onChange={(e) => setAppSettings(prev => prev ? { ...prev, costoArmado: parseFloat(e.target.value) || 0 } : null)} 
                                            />
                                        </div>
                                    </div>
                                    <p className="col-span-2 text-[10px] text-muted-foreground italic">
                                        * Valores utilizados para el Comprobante de Ingreso. Dejar en 0 para línea punteada.
                                    </p>
                                </div>

                                <Button onClick={handleSaveSettings} disabled={isSavingSettings} className="w-full">
                                    {isSavingSettings && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                                    <Save className="mr-2 h-4 w-4" /> Guardar Cambios Globales
                                </Button>
                            </div>
                        )}
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader><CardTitle>Time Zone Check</CardTitle></CardHeader>
                    <CardContent className="grid grid-cols-2 gap-4 text-center">
                        <div className="p-3 bg-muted rounded-lg"><p className="text-xs font-bold uppercase">Servidor (UTC)</p><p className="text-xl font-mono">{serverTime ? format(serverTime, 'HH:mm:ss') : '...'}</p></div>
                        <div className="p-3 bg-muted rounded-lg"><p className="text-xs font-bold uppercase">Local (Arg)</p><p className="text-xl font-mono">{localTime ? format(localTime, 'HH:mm:ss', { timeZone: TIME_ZONE }) : '...'}</p></div>
                    </CardContent>
                </Card>
            </div>
            
            <Card>
                <CardHeader>
                    <CardTitle>Mantenimiento de Datos y Tiempos</CardTitle>
                    <CardDescription>Acciones para sincronizar y actualizar la base de datos.</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                    <div className="flex items-center justify-between p-4 bg-blue-500/5 border border-blue-200 rounded-lg">
                        <div className="space-y-1">
                            <h4 className="font-bold flex items-center gap-2 text-blue-700"><Wrench className="h-4 w-4" /> Sincronizar Costos de Vales Históricos</h4>
                            <p className="text-sm text-muted-foreground">Crea registros de auditoría y costos para rodamientos y retenes entregados en OTs antiguas que no aparecen en el simulador.</p>
                        </div>
                        <Button variant="outline" className="border-blue-200 text-blue-700 hover:bg-blue-50" onClick={() => { setConfirmationInput(''); setIsMigrateVouchersAlertOpen(true); }}>Sincronizar</Button>
                    </div>

                    <div className="flex items-center justify-between p-4 bg-orange-500/5 border border-orange-200 rounded-lg">
                        <div className="space-y-1">
                            <h4 className="font-bold flex items-center gap-2 text-orange-700"><Layers className="h-4 w-4" /> Migrar Historial a Sesiones Planas</h4>
                            <p className="text-sm text-muted-foreground">Copia todos los registros de tareas y actividades a la nueva tabla unificada para optimizar reportes.</p>
                        </div>
                        <Button variant="outline" className="border-orange-200 text-orange-700 hover:bg-orange-50" onClick={() => { setConfirmationInput(''); setIsMigrateSessionsAlertOpen(true); }}>Migrar</Button>
                    </div>

                    <div className="flex items-center justify-between p-4 bg-blue-500/5 border rounded-lg">
                        <div className="space-y-1">
                            <h4 className="font-bold flex items-center gap-2"><Database className="h-4 w-4 text-blue-600" /> Sincronizar Tiempos desde Código</h4>
                            <p className="text-sm text-muted-foreground">Lee las potencias y tiempos del archivo de constantes y los sube a Firestore.</p>
                        </div>
                        <Button variant="outline" onClick={() => { setConfirmationInput(''); setIsSyncTimesAlertOpen(true); }}>Sincronizar</Button>
                    </div>

                    <div className="flex items-center justify-between p-4 bg-primary/5 border rounded-lg">
                        <div className="space-y-1">
                            <h4 className="font-bold flex items-center gap-2"><Search className="h-4 w-4" /> Re-indexar Búsqueda de OTs</h4>
                            <p className="text-sm text-muted-foreground">Genera palabras clave para OTs antiguas permitiendo buscarlas por nombre de cliente.</p>
                        </div>
                        <Button variant="outline" onClick={() => { setConfirmationInput(''); setIsReindexAlertOpen(true); }}>Re-indexar</Button>
                    </div>
                    
                    <div className="flex items-center justify-between p-4 bg-purple-500/5 border border-purple-200 rounded-lg">
                        <div className="space-y-1">
                            <h4 className="font-bold flex items-center gap-2 text-purple-700"><History className="h-4 w-4" /> Sincronizar Estadísticas del Laboratorio</h4>
                            <p className="text-sm text-muted-foreground">Recalcula todos los promedios del laboratorio usando el historial de registros corregido (Excluye retrabajos).</p>
                        </div>
                        <Button variant="outline" className="border-purple-200 text-purple-700 hover:bg-purple-50" onClick={() => { setConfirmationInput(''); setIsMigrateAvgAlertOpen(true); }}>Sincronizar</Button>
                    </div>

                    <div className="flex items-center justify-between p-4 bg-amber-500/5 border border-amber-200 rounded-lg">
                        <div className="space-y-1">
                            <h4 className="font-bold flex items-center gap-2 text-amber-700"><DatabaseZap className="h-4 w-4" /> Marcar Alambres como APR</h4>
                            <p className="text-sm text-muted-foreground">Busca todos los alambres que no tienen calidad definida y los marca como APR (Procedimiento de puesta a punto inicial).</p>
                        </div>
                        <Button variant="outline" className="border-amber-200 text-amber-700 hover:bg-amber-50" onClick={() => { setConfirmationInput(''); setIsMigrateAlambresAlertOpen(true); }}>Migrar</Button>
                    </div>
                </CardContent>
            </Card>

            <Card>
                <CardHeader><CardTitle>Limpieza de Tareas Atascadas</CardTitle></CardHeader>
                <CardContent>
                    <Table>
                        <TableHeader><TableRow><TableHead>Operario</TableHead><TableHead>Estado</TableHead><TableHead className="text-right">Acción</TableHead></TableRow></TableHeader>
                        <TableBody>
                            {operators.map((user) => {
                                const isActive = !!liveTasks[user.id];
                                return (
                                    <TableRow key={user.id}>
                                        <TableCell>{user.name}</TableCell>
                                        <TableCell><span className={cn("font-bold", isActive ? "text-destructive" : "text-green-600")}>{isActive ? "OCUPADO" : "LIBRE"}</span></TableCell>
                                        <TableCell className="text-right"><Button variant="destructive" size="sm" disabled={!isActive} onClick={() => { setSelectedUser(user); setIsClearTaskAlertOpen(true); setConfirmationInput(''); }}>Forzar Limpieza</Button></TableCell>
                                    </TableRow>
                                )
                            })}
                        </TableBody>
                    </Table>
                </CardContent>
            </Card>

            {/* Alert Dialogs */}
            <AlertDialog open={isMigrateVouchersAlertOpen} onOpenChange={setIsMigrateVouchersAlertOpen}>
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>Confirmar Sincronización de Vales</AlertDialogTitle>
                        <AlertDialogDescription>
                            Esta acción rescatará los consumos de rodamientos y retenes de vales antiguos y los poblará en el historial de costos. Es un proceso seguro que no duplica datos existentes.
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <div className="py-2"><Label>Escriba <strong>{CONFIRMATION_TEXT_MIGRATE_VALES}</strong> para continuar:</Label><Input value={confirmationInput} onChange={e => setConfirmationInput(e.target.value)} /></div>
                    <AlertDialogFooter>
                        <AlertDialogCancel>Cancelar</AlertDialogCancel>
                        <AlertDialogAction disabled={confirmationInput !== CONFIRMATION_TEXT_MIGRATE_VALES || isMigratingVouchers} onClick={handleMigrateVouchers}>
                            {isMigratingVouchers ? <Loader2 className="animate-spin h-4 w-4" /> : "Empezar Sincronización"}
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>

            <AlertDialog open={isMigrateSessionsAlertOpen} onOpenChange={setIsMigrateSessionsAlertOpen}>
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>Confirmar Migración de Historial</AlertDialogTitle>
                        <AlertDialogDescription>
                            Esta acción copiará todos los datos históricos a la nueva estructura de alta velocidad. Es un proceso seguro y retroactivo que no borra información existente.
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <div className="py-2"><Label>Escriba <strong>{CONFIRMATION_TEXT_MIGRATE_SESSIONS}</strong> para continuar:</Label><Input value={confirmationInput} onChange={e => setConfirmationInput(e.target.value)} /></div>
                    <AlertDialogFooter>
                        <AlertDialogCancel>Cancelar</AlertDialogCancel>
                        <AlertDialogAction disabled={confirmationInput !== CONFIRMATION_TEXT_MIGRATE_SESSIONS || isMigratingSessions} onClick={handleMigrateSessions}>
                            {isMigratingSessions ? <Loader2 className="animate-spin h-4 w-4" /> : "Empezar Migración"}
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>

            <AlertDialog open={isSyncTimesAlertOpen} onOpenChange={setIsSyncTimesAlertOpen}>
                <AlertDialogContent>
                    <AlertDialogHeader><AlertDialogTitle>Confirmar Sincronización</AlertDialogTitle><AlertDialogDescription>Se sobreescribirán los tiempos ideales en Firestore con los valores definidos en el código (constants.ts).</AlertDialogDescription></AlertDialogHeader>
                    <div className="py-2"><Label>Escriba <strong>{CONFIRMATION_TEXT_SYNC_TIMES}</strong> para confirmar:</Label><Input value={confirmationInput} onChange={e => setConfirmationInput(e.target.value)} /></div>
                    <AlertDialogFooter><AlertDialogCancel>Cancelar</AlertDialogCancel><AlertDialogAction disabled={confirmationInput !== CONFIRMATION_TEXT_SYNC_TIMES || isSyncing} onClick={handleSyncTimesFromCode}>{isSyncing ? <Loader2 className="animate-spin h-4 w-4" /> : "Confirmar"}</AlertDialogAction></AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>

            <AlertDialog open={isReindexAlertOpen} onOpenChange={setIsReindexAlertOpen}>
                <AlertDialogContent>
                    <AlertDialogHeader><AlertDialogTitle>Re-indexar OTs</AlertDialogTitle><AlertDialogDescription>Se actualizarán todas las OTs para habilitar la búsqueda por nombre de cliente.</AlertDialogDescription></AlertDialogHeader>
                    <div className="py-2"><Label>Escriba <strong>{CONFIRMATION_TEXT_REINDEX_OTS}</strong> para confirmar:</Label><Input value={confirmationInput} onChange={e => setConfirmationInput(e.target.value)} /></div>
                    <AlertDialogFooter><AlertDialogCancel>Cancelar</AlertDialogCancel><AlertDialogAction disabled={confirmationInput !== CONFIRMATION_TEXT_REINDEX_OTS || isReindexing} onClick={handleReindexOts}>{isReindexing ? <Loader2 className="animate-spin h-4 w-4" /> : "Continuar"}</AlertDialogAction></AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>

            <AlertDialog open={isMigrateAvgAlertOpen} onOpenChange={setIsMigrateAvgAlertOpen}>
                <AlertDialogContent>
                    <AlertDialogHeader><AlertDialogTitle>Confirmar Puesta a 0</AlertDialogTitle><AlertDialogDescription>Se descartarán las estadísticas actuales y se reconstruirán desde cero sumando los tiempos históricos (incluye colaboraciones, excluye retrabajos).</AlertDialogDescription></AlertDialogHeader>
                    <div className="py-2"><Label>Escriba <strong>{CONFIRMATION_TEXT_SYNC_LAB}</strong> para confirmar:</Label><Input value={confirmationInput} onChange={e => setConfirmationInput(e.target.value)} /></div>
                    <AlertDialogFooter><AlertDialogCancel>Cancelar</AlertDialogCancel><AlertDialogAction disabled={confirmationInput !== CONFIRMATION_TEXT_SYNC_LAB || isMigrating} onClick={handleMigrateAverages}>{isMigrating ? <Loader2 className="animate-spin h-4 w-4" /> : "Confirmar"}</AlertDialogAction></AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>

            <AlertDialog open={isClearTaskAlertOpen} onOpenChange={setIsClearTaskAlertOpen}>
                <AlertDialogContent>
                    <AlertDialogHeader><AlertDialogTitle>Confirmar Limpieza</AlertDialogTitle></AlertDialogHeader>
                    <div className="py-2"><Label>Escriba <strong>{CONFIRMATION_TEXT_CLEAR_TASK}</strong> para confirmar:</Label><Input value={confirmationInput} onChange={e => setConfirmationInput(e.target.value)} /></div>
                    <AlertDialogFooter><AlertDialogCancel>Cancelar</AlertDialogCancel><AlertDialogAction disabled={confirmationInput !== CONFIRMATION_TEXT_CLEAR_TASK} onClick={handleForceClearState}>Limpiar</AlertDialogAction></AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
            <AlertDialog open={isMigrateAlambresAlertOpen} onOpenChange={setIsMigrateAlambresAlertOpen}>
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>Confirmar Migración de Alambres</AlertDialogTitle>
                        <AlertDialogDescription>
                            Esta acción marcará todos los alambres actuales como calidad <strong>APR</strong>. Esto es necesario para poder cargar nuevas medidas de tipo EDFLEX sin conflictos.
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <div className="py-2"><Label>Escriba <strong>{CONFIRMATION_TEXT_MIGRATE_ALAMBRES}</strong> para continuar:</Label><Input value={confirmationInput} onChange={e => setConfirmationInput(e.target.value)} /></div>
                    <AlertDialogFooter>
                        <AlertDialogCancel>Cancelar</AlertDialogCancel>
                        <AlertDialogAction disabled={confirmationInput !== CONFIRMATION_TEXT_MIGRATE_ALAMBRES || isMigratingAlambres} onClick={handleMigrateAlambres}>
                            {isMigratingAlambres ? <Loader2 className="animate-spin h-4 w-4" /> : "Empezar Migración"}
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </div>
    );
}
