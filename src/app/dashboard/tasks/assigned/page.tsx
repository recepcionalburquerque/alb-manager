
'use client';

import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useRouter } from 'next/navigation';
import type { CurrentTaskInfo } from '../current/page';
import { useToast } from '@/hooks/use-toast';
import { useTabSession } from '@/hooks/use-tab-session';
import type { Priority } from '../../ots/page';
import { startTask, getCurrentTaskForUser } from '@/lib/firestore';
import { onSnapshot, query, collection, where, or, and } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { CheckCircle } from 'lucide-react';

interface AssignedTask extends CurrentTaskInfo {}

const getPriorityColor = (priority?: Priority) => {
    switch (priority) {
        case 'Urgente': return "bg-red-500 text-white hover:bg-red-500";
        case 'Alto': return "bg-yellow-500 text-white hover:bg-yellow-500";
        case 'Normal': return "bg-gray-500 text-white hover:bg-gray-500";
        default: return "bg-gray-400";
    }
};

export default function AssignedTasksPage() {
    const [assignedTasks, setAssignedTasks] = useState<AssignedTask[]>([]);
    const { user, tabId } = useTabSession();
    const router = useRouter();
    const { toast } = useToast();

    useEffect(() => {
        if (!user) return;

        // This query now finds tasks explicitly assigned to the user
        // OR tasks that are unassigned (userId is null), making them available for any operator.
        // It uses and() to correctly combine where() and or() filters.
        const q = query(
            collection(db, 'tasks'), 
            and(
                where('status', '==', 'Pendiente'),
                or(
                    where('userId', '==', user.id),
                    where('userId', '==', null)
                )
            )
        );

        const unsubscribe = onSnapshot(q, (snapshot) => {
            const tasks = snapshot.docs.map(doc => doc.data() as AssignedTask);
            setAssignedTasks(tasks);
        }, (error) => {
            console.error("Error fetching assigned tasks:", error);
            toast({ title: "Error", description: "No se pudieron cargar las tareas asignadas.", variant: "destructive" });
        });

        return () => unsubscribe();
    }, [user, toast]);

    const handleStartTask = async (taskToStart: AssignedTask) => {
        if (!user || !tabId) return;

        try {
            const activeTask = await getCurrentTaskForUser(user.id);
            if (activeTask) {
                toast({
                    title: "Acción no permitida",
                    description: "No puede iniciar una nueva tarea mientras otra está en curso. Por favor, finalice o suspenda la tarea actual primero.",
                    variant: "destructive",
                });
                return;
            }

            const now = Date.now();
            const newTaskInfo: Partial<CurrentTaskInfo> = {
                ...taskToStart,
                userId: user.id, // Explicitly assign the user ID
                status: 'En Proceso',
                startTime: now,
                lastStartTime: now,
                accumulatedTime: taskToStart.completionStatus === 'Recibida' ? taskToStart.elapsedTime || 0 : 0,
                activeTabId: tabId,
                lastHeartbeat: now,
            };
            
            await startTask({ ...newTaskInfo, uniqueId: taskToStart.uniqueId });

            toast({
                title: (
                    <div className="flex items-center gap-2">
                      <CheckCircle className="h-5 w-5 text-green-600" />
                      <span className="font-semibold">Tarea Iniciada</span>
                    </div>
                ),
                description: `Has iniciado la tarea ${taskToStart.taskName || taskToStart.otId}.`,
            });
            
            router.push('/dashboard/tasks/current');

        } catch (error) {
            console.error("Failed to start task:", error);
            toast({
                title: "Error",
                description: "No se pudo iniciar la tarea.",
                variant: "destructive"
            });
        }
    };


    return (
        <div className="space-y-8">
            <div>
                <h1 className="text-3xl font-headline font-bold">Tareas Asignadas</h1>
                <p className="text-muted-foreground">
                    Aquí puedes ver todas las tareas que tienes pendientes de iniciar.
                </p>
            </div>
            <Card>
                <CardHeader>
                    <CardTitle>Listado de Tareas Pendientes</CardTitle>
                    <CardDescription>
                        Selecciona una tarea para comenzar a trabajar en ella.
                    </CardDescription>
                </CardHeader>
                <CardContent className="overflow-x-auto">
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>OT / Cliente</TableHead>
                                <TableHead>Tarea</TableHead>
                                <TableHead>Prioridad</TableHead>
                                <TableHead>Estado</TableHead>
                                <TableHead className="text-right">Acción</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {assignedTasks.length > 0 ? (
                                assignedTasks.map((task) => (
                                    <TableRow key={task.uniqueId}>
                                        <TableCell>
                                            <div className="font-medium">{task.otId}</div>
                                            <div className="text-xs text-muted-foreground">{task.details.cliente}</div>
                                        </TableCell>
                                        <TableCell>{task.taskName || 'N/A'}</TableCell>
                                        <TableCell>
                                            <Badge className={getPriorityColor(task.details.prioridad)}>{task.details.prioridad || 'Normal'}</Badge>
                                        </TableCell>
                                        <TableCell>
                                            <Badge variant={task.completionStatus === 'Recibida' ? 'default' : 'outline'} className={task.completionStatus === 'Recibida' ? 'bg-blue-600' : ''}>
                                                {task.completionStatus === 'Recibida' ? 'Recibida' : task.status}
                                            </Badge>
                                        </TableCell>
                                        <TableCell className="text-right">
                                            <Button onClick={() => handleStartTask(task)}>Iniciar Tarea</Button>
                                        </TableCell>
                                    </TableRow>
                                ))
                            ) : (
                                <TableRow>
                                    <TableCell colSpan={5} className="h-24 text-center">
                                        No tienes tareas asignadas.
                                    </TableCell>
                                </TableRow>
                            )}
                        </TableBody>
                    </Table>
                </CardContent>
            </Card>
        </div>
    );
}
