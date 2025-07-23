
'use client';

import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Play } from "lucide-react";
import type { CurrentTaskInfo } from '../current/page';
import { useRouter } from 'next/navigation';
import { useToast } from '@/hooks/use-toast';
import { useTabSession } from '@/hooks/use-tab-session';
import type { Priority } from '../../ots/page';
import { Badge } from '@/components/ui/badge';

interface SuspendedTask extends CurrentTaskInfo {
    suspensionReason: string;
    elapsedTime: number; // Time in seconds when suspended
    taskName: string;
    uniqueId: string;
    suspensionTimestamp: number;
}

const SUSPENDED_TASKS_KEY = 'suspended_tasks_data';
const CURRENT_TASKS_KEY = 'current_tasks_map';

const getPriorityColor = (priority?: Priority) => {
    switch (priority) {
        case 'Urgente': return "bg-red-500 text-white hover:bg-red-500";
        case 'Alto': return "bg-yellow-500 text-white hover:bg-yellow-500";
        case 'Normal': return "bg-gray-500 text-white hover:bg-gray-500";
        default: return "bg-gray-400";
    }
};


export default function SuspendedTasksPage() {
    const [suspendedTasks, setSuspendedTasks] = useState<SuspendedTask[]>([]);
    const { user, tabId } = useTabSession();
    const router = useRouter();
    const { toast } = useToast();

    useEffect(() => {
        const loadData = () => {
            if (user) {
                const storedSuspended = localStorage.getItem(SUSPENDED_TASKS_KEY);
                const allSuspendedTasks: SuspendedTask[] = storedSuspended ? JSON.parse(storedSuspended) : [];
                setSuspendedTasks(allSuspendedTasks.filter(t => t.userId === user.id));
            }
        };

        loadData();

        window.addEventListener('storage', loadData);
        return () => window.removeEventListener('storage', loadData);

    }, [user]);

    const handleResumeTask = (taskToResume: SuspendedTask) => {
        if (!user) return;

        try {
            const currentTasksStr = localStorage.getItem(CURRENT_TASKS_KEY);
            const currentTasksMap = currentTasksStr ? JSON.parse(currentTasksStr) : {};

            if (currentTasksMap[user.id]) {
                toast({
                    title: "Acción no permitida",
                    description: "No puede reanudar una tarea suspendida mientras otra tarea está en curso. Por favor, finalice o suspenda la tarea actual primero.",
                    variant: "destructive",
                });
                return;
            }

            const allSuspendedTasks: SuspendedTask[] = JSON.parse(localStorage.getItem(SUSPENDED_TASKS_KEY) || '[]');
            const updatedSuspendedTasks = allSuspendedTasks.filter(t => t.uniqueId !== taskToResume.uniqueId);
            localStorage.setItem(SUSPENDED_TASKS_KEY, JSON.stringify(updatedSuspendedTasks));
            setSuspendedTasks(updatedSuspendedTasks.filter(t => t.userId === user.id));

            const now = Date.now();
            const newTaskInfo: CurrentTaskInfo = {
                ...taskToResume,
                status: 'En Proceso',
                lastStartTime: now,
                accumulatedTime: taskToResume.elapsedTime, // Use elapsedTime as the new accumulatedTime
                activeTabId: tabId,
                lastHeartbeat: now,
            };
            
            delete (newTaskInfo as any).suspensionReason;
            delete (newTaskInfo as any).suspensionTimestamp;
            
            currentTasksMap[user.id] = newTaskInfo;
            localStorage.setItem(CURRENT_TASKS_KEY, JSON.stringify(currentTasksMap));

            toast({
                title: "Tarea Reanudada",
                description: `La tarea ${taskToResume.taskName} ha sido reanudada.`,
            });
            
            window.dispatchEvent(new StorageEvent('storage', { key: SUSPENDED_TASKS_KEY }));
            window.dispatchEvent(new StorageEvent('storage', { key: CURRENT_TASKS_KEY }));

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
                <CardContent className="overflow-x-auto">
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
                                suspendedTasks.map((task) => (
                                    <TableRow key={task.uniqueId}>
                                        <TableCell>
                                          <div className="font-medium">{task.details.id}</div>
                                          <div className="text-xs text-muted-foreground">{task.details.cliente}</div>
                                        </TableCell>
                                        <TableCell>{task.taskName}</TableCell>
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
                                ))
                            ) : (
                                <TableRow>
                                    <TableCell colSpan={5} className="h-24 text-center">
                                        No tienes tareas en suspensión.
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
