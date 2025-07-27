
'use client';

import { useState, useEffect, useCallback } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Bug, AlertTriangle, Loader2, Clock, Globe, Hourglass } from "lucide-react";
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
import { VARNISH_SESSION_TASK_ID } from '@/lib/constants';

interface User {
  id: string;
  name: string;
  role: 'Administrador' | 'Operario' | 'Coordinador';
  avatarUrl?: string;
}

const AVATAR_STORAGE_KEY = 'user_avatars_data';
const CONFIRMATION_TEXT = 'CONFIRMAR';
const TIME_ZONE = 'America/Argentina/Buenos_Aires';

const operators = userDatabase.users.filter(u => u.role === 'Operario');

export default function DebugToolsPage() {
    const { toast } = useToast();
    const [selectedUser, setSelectedUser] = useState<User | null>(null);
    const [isAlertOpen, setIsAlertOpen] = useState(false);
    const [confirmationInput, setConfirmationInput] = useState('');
    const [avatars, setAvatars] = useState<Record<string, string>>({});
    const [liveTasks, setLiveTasks] = useState<Record<string, CurrentTaskInfo>>({});
    const [isLoading, setIsLoading] = useState(true);
    const [currentTime, setCurrentTime] = useState<Date | null>(null);

    useEffect(() => {
        // Set the initial time on the client-side to avoid hydration mismatch
        setCurrentTime(new Date());
        const timer = setInterval(() => setCurrentTime(new Date()), 1000);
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
                // For Varnish sessions, the uniqueId might be different from the doc id if we change logic later.
                // It's safer to use the document's own ID for deletion.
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

    const handleOpenAlert = (user: User) => {
        setSelectedUser(user);
        setIsAlertOpen(true);
        setConfirmationInput('');
    };
    
    const handleForceClearState = async () => {
        if (!selectedUser) return;
        
        try {
            const userTask = liveTasks[selectedUser.id];
            if (!userTask || !userTask.uniqueId) {
                toast({ title: "Sin Tareas Activas", description: `${selectedUser.name} no tenía una tarea activa para limpiar.`, variant: "default" });
                setIsAlertOpen(false);
                return;
            }

            const batch = writeBatch(db);

            // Delete the active task document using its actual document ID
            const taskRef = doc(db, 'tasks', userTask.uniqueId);
            batch.delete(taskRef);
            
            // If it was an authorization request, delete that too (safe to do even if it doesn't exist)
            const authRef = doc(db, 'authorizations', userTask.uniqueId);
            batch.delete(authRef);

            await batch.commit();
            
            toast({ title: "Estado Limpiado", description: `Se ha forzado la limpieza de la tarea activa de ${selectedUser.name}.` });
            
            // Data will refresh automatically due to the onSnapshot listener

        } catch (error) {
            console.error("Error forcing task clear:", error);
            toast({ title: "Error", description: "No se pudo limpiar la tarea.", variant: "destructive"});
        }
        
        setIsAlertOpen(false);
        setSelectedUser(null);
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

            <Card>
                <CardHeader>
                    <CardTitle>Verificador de Zona Horaria</CardTitle>
                    <CardDescription>
                        Confirma que la hora del servidor (UTC) se está convirtiendo correctamente a la hora local de Argentina para los cálculos de jornada.
                    </CardDescription>
                </CardHeader>
                <CardContent className="grid grid-cols-1 md:grid-cols-3 gap-4 text-center">
                    <div className="p-4 bg-muted/50 rounded-lg">
                        <Globe className="mx-auto h-8 w-8 text-blue-500 mb-2" />
                        <p className="font-semibold">Hora del Servidor (UTC)</p>
                        <p className="text-2xl font-mono">{serverTime ? format(serverTime, 'HH:mm:ss') : '...'}</p>
                    </div>
                    <div className="p-4 bg-muted/50 rounded-lg">
                        <Clock className="mx-auto h-8 w-8 text-green-600 mb-2" />
                        <p className="font-semibold">Hora Local (Argentina)</p>
                        <p className="text-2xl font-mono">{localTime ? format(localTime, 'HH:mm:ss', { timeZone: TIME_ZONE }) : '...'}</p>
                    </div>
                    <div className="p-4 bg-muted/50 rounded-lg">
                        <Hourglass className="mx-auto h-8 w-8 text-orange-500 mb-2" />
                        <p className="font-semibold">Diferencia Horaria</p>
                        <p className="text-2xl font-mono">{timeDiffDisplay !== '...' ? `${timeDiffDisplay} horas` : '...'}</p>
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
                                                onClick={() => handleOpenAlert(user)}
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

            <AlertDialog open={isAlertOpen} onOpenChange={setIsAlertOpen}>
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
                        <Label htmlFor="confirmation-input" className="font-semibold">
                            Para confirmar, escriba <strong className="text-destructive">{CONFIRMATION_TEXT}</strong> a continuación:
                        </Label>
                        <Input 
                            id="confirmation-input"
                            value={confirmationInput}
                            onChange={(e) => setConfirmationInput(e.target.value)}
                            className="mt-2"
                        />
                    </div>
                    <AlertDialogFooter>
                        <AlertDialogCancel>Cancelar</AlertDialogCancel>
                        <AlertDialogAction 
                            onClick={handleForceClearState} 
                            disabled={confirmationInput !== CONFIRMATION_TEXT}
                            className="bg-destructive hover:bg-destructive/90"
                        >
                            Sí, limpiar estado
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </div>
    );
}

    