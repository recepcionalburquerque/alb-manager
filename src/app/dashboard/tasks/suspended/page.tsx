
'use client';

import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Play } from "lucide-react";
import type { CurrentTaskInfo } from '../current/page';
import { useRouter } from 'next/navigation';
import { useToast } from '@/hooks/use-toast';
import { useTabSession } from '@/hooks/use-tab-session';
import type { Priority } from '../../ots/page';
import { Badge } from '@/components/ui/badge';
import { getCurrentTaskForUser, updateTask, deleteField } from '@/lib/firestore';
import { onSnapshot, collection, query, where } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { availableTasks } from '@/lib/constants';

interface SuspendedTask extends CurrentTaskInfo {
    suspensionReason: string;
    elapsedTime: number; 
    taskName: string;
    uniqueId: string;
    suspensionTimestamp: number;
}

const getPriorityColor = (priority?: Priority) => {
    switch (priority) {
        case 'Urgente': return "bg-red-500 text-white hover:bg-red-500";
        case 'Alto': return "bg-yellow-500 text-white hover:bg-yellow-500";
        case 'Normal': return "bg-gray-500 text-white hover:bg-gray-500";
        default: return "bg-gray-400";
    }
};

const HEARTBEAT_THRESHOLD = 30000; // 30 seconds


export default function SuspendedTasksPage() {
    const [suspendedTasks, setSuspendedTasks] = useState<SuspendedTask[]>([]);
    const { user, tabId } = useTabSession();
    const router = useRouter();
    const { toast } = useToast();

    useEffect(() => {
        if (!user) return;

        const q = query(collection(db, 'tasks'), where('userId', '==', user.id), where('status', '==', 'Suspendida'));

        const unsubscribe = onSnapshot(q, (snapshot) => {
            const tasks = snapshot.docs.map(doc => doc.data() as SuspendedTask);
            setSuspendedTasks(tasks);
        }, (error) => {
            console.error("Error fetching suspended tasks:", error);
            toast({ title: "Error", description: "No se pudieron cargar las tareas suspendidas.", variant: "destructive" });
        });

        return () => unsubscribe();
    }, [user, toast]);

    const handleResumeTask = async (taskToResume: SuspendedTask) => {
        if (!user || !tabId) return;

        try {
            const activeTask = await getCurrentTaskForUser(user.id);

            if (activeTask) {
                 const isStale = !activeTask.lastHeartbeat || (Date.now() - activeTask.lastHeartbeat > HEARTBEAT_THRESHOLD);

                if (!isStale) {
                    toast({
                        title: "Acción no permitida",
                        description: "No puede reanudar una tarea suspendida mientras otra tarea está en curso. Por favor, finalice o suspenda la tarea actual primero.",
                        variant: "destructive",
                    });
                    return;
                }
            }

            // *** INICIO DE LA CORRECCIÓN ***
            // Lógica condicional para determinar el tiempo base correcto
            const timeToCarryOver = taskToResume.completionStatus === 'Recibida'
                ? taskToResume.elapsedTime || 0
                : taskToResume.accumulatedTime || 0;
            // *** FIN DE LA CORRECCIÓN ***

            const now = Date.now();
            const updates = {
                status: 'En Proceso',
                lastStartTime: now,
                // Se utiliza la nueva variable con el tiempo correcto
                accumulatedTime: timeToCarryOver,
                activeTabId: tabId,
                lastHeartbeat: now,
                suspensionReason: deleteField(), 
                suspensionTimestamp: deleteField(),
            };
            
            await updateTask(taskToResume.uniqueId, updates);

            const taskLabel = availableTasks.find(t => t.id === taskToResume.details.task)?.label || 'desconocida';

            toast({
                title: "Tarea Reanudada",
                description: `La tarea ${taskLabel} ha sido reanudada.`,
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
                <h1 className="text-3xl font-headline font-bold">Tareas Suspendidas</h1>
                <p className="text-muted-foreground">
                    Estas son las tareas que has suspendido. Reanúdalas cuando estés listo.
                </p>
            </div>
            <Card>
                <CardHeader>
                    <CardTitle>Listado de Tareas en Suspensión</CardTitle>
                </CardHeader>
                <CardContent>
                    {/* Desktop Table */}
                    <div className="hidden md:block">
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead>OT / Cliente</TableHead>
                                    <TableHead>Tarea</TableHead>
                                    <TableHead>Prioridad</TableHead>
                                    <TableHead>Motivo de la Suspensión</TableHead>
                                    <TableHead className="text-right">Acción</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {suspendedTasks.length > 0 ? (
                                    suspendedTasks.map((task) => {
                                        const taskLabel = availableTasks.find(t => t.id === task.details.task)?.label || 'Tarea desconocida';
                                        return (
                                            <TableRow key={task.uniqueId}>
                                                <TableCell>
                                                <div className="font-medium">{task.details.id}</div>
                                                <div className="text-xs text-muted-foreground">{task.details.cliente}</div>
                                                </TableCell>
                                                <TableCell>{taskLabel}</TableCell>
                                                <TableCell>
                                                    <Badge className={getPriorityColor(task.details.prioridad)}>{task.details.prioridad || 'Normal'}</Badge>
                                                </TableCell>
                                                <TableCell className="text-muted-foreground capitalize">{task.suspensionReason}</TableCell>
                                                <TableCell className="text-right">
                                                    <Button variant="outline" onClick={() => handleResumeTask(task)}>
                                                        <Play className="mr-2 h-4 w-4"/> Reanudar
                                                    </Button>
                                                </TableCell>
                                            </TableRow>
                                        )
                                    })
                                ) : (
                                    <TableRow>
                                        <TableCell colSpan={5} className="h-24 text-center">
                                            No tienes tareas en suspensión.
                                        </TableCell>
                                    </TableRow>
                                )}
                            </TableBody>
                        </Table>
                    </div>
                     {/* Mobile Card List */}
                    <div className="block md:hidden space-y-4">
                        {suspendedTasks.length > 0 ? (
                            suspendedTasks.map((task) => {
                                const taskLabel = availableTasks.find(t => t.id === task.details.task)?.label || 'Tarea desconocida';
                                return (
                                <Card key={task.uniqueId}>
                                    <CardHeader className="p-4">
                                        <div className="flex justify-between items-start">
                                            <div>
                                                <CardTitle className="text-base">{taskLabel}</CardTitle>
                                                <CardDescription>{task.details.id} - {task.details.cliente}</CardDescription>
                                            </div>
                                            <Badge className={getPriorityColor(task.details.prioridad)}>{task.details.prioridad || 'Normal'}</Badge>
                                        </div>
                                    </CardHeader>
                                    <CardContent className="p-4 pt-0 text-sm">
                                        <p><span className="font-semibold">Motivo:</span> <span className="capitalize">{task.suspensionReason}</span></p>
                                    </CardContent>
                                    <CardFooter className="p-4 pt-0">
                                         <Button variant="outline" className="w-full" onClick={() => handleResumeTask(task)}>
                                            <Play className="mr-2 h-4 w-4"/> Reanudar
                                        </Button>
                                    </CardFooter>
                                </Card>
                                )
                            })
                        ) : (
                            <p className="text-center py-10 text-muted-foreground">No tienes tareas en suspensión.</p>
                        )}
                    </div>
                </CardContent>
            </Card>
        </div>
    );
}
