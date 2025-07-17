
'use client';

import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Play } from "lucide-react";
import type { CurrentTaskInfo } from '../current/page';
import { useRouter } from 'next/navigation';
import { useToast } from '@/hooks/use-toast';

interface SuspendedTask extends CurrentTaskInfo {
    suspensionReason: string;
    elapsedTime: number; // Time in seconds when suspended
    taskName: string;
    uniqueId: string;
}

const AUTH_USER_KEY = 'authenticated_user';
const SUSPENDED_TASKS_KEY = 'suspended_tasks_data';
const CURRENT_TASKS_KEY = 'current_tasks_map';

export default function SuspendedTasksPage() {
    const [suspendedTasks, setSuspendedTasks] = useState<SuspendedTask[]>([]);
    const [userId, setUserId] = useState<string | null>(null);
    const router = useRouter();
    const { toast } = useToast();

    useEffect(() => {
        try {
            const storedUser = sessionStorage.getItem(AUTH_USER_KEY);
            if (storedUser) {
                const user = JSON.parse(storedUser);
                setUserId(user.id);
                
                const storedSuspended = sessionStorage.getItem(SUSPENDED_TASKS_KEY);
                const allSuspendedTasks: SuspendedTask[] = storedSuspended ? JSON.parse(storedSuspended) : [];
                setSuspendedTasks(allSuspendedTasks.filter(t => t.userId === user.id));
            }
        } catch (error) {
            console.error("Failed to load suspended tasks from sessionStorage:", error);
        }
    }, []);

    const handleResumeTask = (taskToResume: SuspendedTask) => {
        if (!userId) return;

        try {
            const currentTasksStr = sessionStorage.getItem(CURRENT_TASKS_KEY);
            const currentTasksMap = currentTasksStr ? JSON.parse(currentTasksStr) : {};

            if (currentTasksMap[userId]) {
                toast({
                    title: "Acción no permitida",
                    description: "No puede reanudar una tarea suspendida mientras otra tarea está en curso. Por favor, finalice o suspenda la tarea actual primero.",
                    variant: "destructive",
                });
                return;
            }

            // Remove from suspended list
            const allSuspendedTasks: SuspendedTask[] = JSON.parse(sessionStorage.getItem(SUSPENDED_TASKS_KEY) || '[]');
            const updatedSuspendedTasks = allSuspendedTasks.filter(t => t.uniqueId !== taskToResume.uniqueId);
            sessionStorage.setItem(SUSPENDED_TASKS_KEY, JSON.stringify(updatedSuspendedTasks));
            setSuspendedTasks(updatedSuspendedTasks.filter(t => t.userId === userId));

            // Add back to current tasks map, adjusting start time for continuity
            const newTaskInfo = {
                details: taskToResume.details,
                suggestedTime: taskToResume.suggestedTime,
                userId: taskToResume.userId,
                status: 'En Proceso',
                startTime: Date.now() - (taskToResume.elapsedTime * 1000), 
            };
            
            currentTasksMap[userId] = newTaskInfo;
            sessionStorage.setItem(CURRENT_TASKS_KEY, JSON.stringify(currentTasksMap));

            toast({
                title: "Tarea Reanudada",
                description: `La tarea ${taskToResume.taskName} ha sido reanudada.`,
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
                <CardContent className="overflow-x-auto">
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>OT / Cliente</TableHead>
                                <TableHead>Tarea</TableHead>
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
                                    <TableCell colSpan={4} className="h-24 text-center">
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
