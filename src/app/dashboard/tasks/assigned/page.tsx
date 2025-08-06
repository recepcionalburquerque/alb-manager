// src/app/dashboard/tasks/assigned/page.tsx
'use client';

import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useRouter } from 'next/navigation';
import type { CurrentTaskInfo } from '../current/page';
import { useToast } from '@/hooks/use-toast';
import { useTabSession } from '@/hooks/use-tab-session';
import type { Priority } from '../../ots/page';
import { getCurrentTaskForUser, updateTask, deleteField } from '@/lib/firestore';
import { onSnapshot, query, collection, where, and } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { CheckCircle, Play, Users } from 'lucide-react';
import { formatHoursAndMinutes } from '@/lib/utils';

interface AssignedTask extends CurrentTaskInfo {}

const getPriorityColor = (priority?: Priority) => {
    switch (priority) {
        case 'Urgente': return "bg-red-500 text-white hover:bg-red-500";
        case 'Alto': return "bg-yellow-500 text-white hover:bg-yellow-500";
        case 'Normal': return "bg-gray-500 text-white hover:bg-gray-500";
        default: return "bg-gray-400";
    }
};

const HEARTBEAT_THRESHOLD = 30000; // 30 seconds

export default function AssignedTasksPage() {
    const [assignedTasks, setAssignedTasks] = useState<AssignedTask[]>([]);
    const { user, tabId } = useTabSession();
    const router = useRouter();
    const { toast } = useToast();

    useEffect(() => {
        if (!user) return;
        
        const q = query(
            collection(db, 'tasks'), 
            and(
                where('userId', '==', user.id),
                where('status', '==', 'Pendiente')
            )
        );

        const unsubscribe = onSnapshot(q, (snapshot) => {
            const tasks = snapshot.docs.map(doc => doc.data() as AssignedTask);
            setAssignedTasks(tasks);
        }, (error) => {
            console.error("Error fetching reassigned tasks:", error);
            toast({ title: "Error", description: "No se pudieron cargar las tareas reasignadas.", variant: "destructive" });
        });

        return () => unsubscribe();
    }, [user, toast]);
    
    const handleResumeTask = async (taskToResume: AssignedTask) => {
        if (!user || !tabId) return;

        try {
            const activeTask = await getCurrentTaskForUser(user.id);
            if (activeTask) {
                const isStale = !activeTask.lastHeartbeat || (Date.now() - activeTask.lastHeartbeat > HEARTBEAT_THRESHOLD);
                if (!isStale) {
                    toast({
                        title: "Acción no permitida",
                        description: "No puede reanudar una tarea mientras otra está en curso. Por favor, finalice o suspenda la tarea actual primero.",
                        variant: "destructive",
                    });
                    return;
                }
            }
            
            const now = Date.now();
            const updates = {
                status: 'En Proceso',
                lastStartTime: now,
                // Si es una tarea reasignada, empezamos desde el tiempo del operario anterior.
                // Si es una colaboración, empezamos de cero para este operario.
                accumulatedTime: taskToResume.completionStatus === 'Recibida' ? (taskToResume.elapsedTime || 0) : 0,
                activeTabId: tabId,
                lastHeartbeat: now,
                suspensionReason: deleteField(),
                suspensionTimestamp: deleteField(),
            };

            await updateTask(taskToResume.uniqueId, updates);
            
            toast({
                title: (
                    <div className="flex items-center gap-2">
                      <CheckCircle className="h-5 w-5 text-green-600" />
                      <span className="font-semibold">Tarea Iniciada</span>
                    </div>
                ),
                description: `Has iniciado la tarea ${taskToResume.taskName || taskToResume.otId}.`,
            });
            
            router.push('/dashboard/tasks/current');

        } catch (error) {
            console.error("Failed to resume task:", error);
            toast({
                title: "Error",
                description: "No se pudo reanudar la tarea.",
                variant: "destructive"
            });
        }
    };


    return (
        <div className="space-y-8">
            <div>
                <h1 className="text-3xl font-headline font-bold">Tareas Asignadas</h1>
                <p className="text-muted-foreground">
                    Aquí puedes ver las tareas que te han sido asignadas para iniciar o continuar.
                </p>
            </div>
            <Card>
                <CardHeader>
                    <CardTitle>Listado de Tareas Pendientes</CardTitle>
                    <CardDescription>
                        Selecciona una tarea para comenzar a registrar tu tiempo.
                    </CardDescription>
                </CardHeader>
                <CardContent>
                    {/* Desktop Table */}
                    <div className="hidden md:block">
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead>OT / Cliente</TableHead>
                                    <TableHead>Tarea</TableHead>
                                    <TableHead>Tiempos (Real / Sugerido)</TableHead>
                                    <TableHead>Prioridad</TableHead>
                                    <TableHead>Estado</TableHead>
                                    <TableHead className="text-right">Acción</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {assignedTasks.length > 0 ? (
                                    assignedTasks.map((task) => {
                                        const previousTime = task.elapsedTime || 0;
                                        const isCollaboration = task.completionStatus === 'Colaborador';
                                        
                                        return (
                                            <TableRow key={task.uniqueId}>
                                                <TableCell>
                                                    <div className="font-medium">{task.otId}</div>
                                                    <div className="text-xs text-muted-foreground">{task.details.cliente}</div>
                                                </TableCell>
                                                <TableCell>{task.taskName || 'N/A'}</TableCell>
                                                <TableCell>
                                                    <div className="flex flex-col">
                                                        <span className="text-destructive font-semibold">
                                                            {formatHoursAndMinutes(previousTime / 3600)}
                                                        </span>
                                                        <span className="text-xs text-muted-foreground">
                                                            {formatHoursAndMinutes(task.originalSuggestedTime || task.suggestedTime)}
                                                        </span>
                                                    </div>
                                                </TableCell>
                                                <TableCell>
                                                    <Badge className={getPriorityColor(task.details.prioridad)}>{task.details.prioridad || 'Normal'}</Badge>
                                                </TableCell>
                                                <TableCell>
                                                    {isCollaboration ? (
                                                        <Badge variant='outline' className='border-blue-500 text-blue-600 flex items-center gap-1'><Users className="h-3 w-3" /> Invitación</Badge>
                                                    ) : (
                                                        <Badge variant='default' className='bg-blue-600'>Recibida</Badge>
                                                    )}
                                                </TableCell>
                                                <TableCell className="text-right">
                                                    <Button variant="outline" onClick={() => handleResumeTask(task)}>
                                                        <Play className="mr-2 h-4 w-4"/> {isCollaboration ? 'Unirse' : 'Reanudar Tarea'}
                                                    </Button>
                                                </TableCell>
                                            </TableRow>
                                        )
                                    })
                                ) : (
                                    <TableRow>
                                        <TableCell colSpan={6} className="h-24 text-center">
                                            No tienes tareas asignadas pendientes.
                                        </TableCell>
                                    </TableRow>
                                )}
                            </TableBody>
                        </Table>
                    </div>
                     {/* Mobile Card List */}
                    <div className="block md:hidden space-y-4">
                        {assignedTasks.length > 0 ? (
                            assignedTasks.map((task) => {
                                 const previousTime = task.elapsedTime || 0;
                                 const isCollaboration = task.completionStatus === 'Colaborador';
                                return (
                                <Card key={task.uniqueId}>
                                    <CardHeader className="p-4">
                                        <div className="flex justify-between items-start">
                                            <div>
                                                <CardTitle className="text-base">{task.taskName || 'N/A'}</CardTitle>
                                                <CardDescription>{task.otId} - {task.details.cliente}</CardDescription>
                                            </div>
                                            <Badge className={getPriorityColor(task.details.prioridad)}>{task.details.prioridad || 'Normal'}</Badge>
                                        </div>
                                    </CardHeader>
                                    <CardContent className="p-4 pt-0 space-y-3 text-sm">
                                         <div className="flex justify-between items-center">
                                            <div>
                                                <span className="font-semibold text-destructive">{formatHoursAndMinutes(previousTime / 3600)}</span>
                                                <span className="text-xs text-muted-foreground"> / {formatHoursAndMinutes(task.originalSuggestedTime || task.suggestedTime)}</span>
                                            </div>
                                            {isCollaboration ? (
                                                <Badge variant='outline' className='border-blue-500 text-blue-600 flex items-center gap-1'><Users className="h-3 w-3" /> Invitación</Badge>
                                            ) : (
                                                <Badge variant='default' className='bg-blue-600'>Recibida</Badge>
                                            )}
                                         </div>
                                    </CardContent>
                                    <CardFooter className="p-4 pt-0">
                                         <Button variant="outline" className="w-full" onClick={() => handleResumeTask(task)}>
                                            <Play className="mr-2 h-4 w-4"/> {isCollaboration ? 'Unirse' : 'Reanudar Tarea'}
                                        </Button>
                                    </CardFooter>
                                </Card>
                                )
                            })
                        ) : (
                            <p className="text-center py-10 text-muted-foreground">No tienes tareas asignadas pendientes.</p>
                        )}
                    </div>
                </CardContent>
            </Card>
        </div>
    );
}
