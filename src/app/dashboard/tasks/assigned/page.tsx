
'use client';

import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useRouter } from 'next/navigation';
import type { CurrentTaskInfo } from '../current/page';
import { useToast } from '@/hooks/use-toast';


const ASSIGNED_TASKS_KEY = 'assigned_tasks_data';
const CURRENT_TASKS_KEY = 'current_tasks_map';
const AUTH_USER_KEY = 'authenticated_user';

interface AssignedTask extends CurrentTaskInfo {
  elapsedTime?: number; // Optional elapsed time in seconds from suspension
}

export default function AssignedTasksPage() {
    const [assignedTasks, setAssignedTasks] = useState<AssignedTask[]>([]);
    const [userId, setUserId] = useState<string | null>(null);
    const router = useRouter();
    const { toast } = useToast();

    useEffect(() => {
        try {
            const storedUser = sessionStorage.getItem(AUTH_USER_KEY);
            if (storedUser) {
                const user = JSON.parse(storedUser);
                setUserId(user.id);

                const storedAssigned = sessionStorage.getItem(ASSIGNED_TASKS_KEY);
                const allAssigned: AssignedTask[] = storedAssigned ? JSON.parse(storedAssigned) : [];
                setAssignedTasks(allAssigned.filter(t => t.userId === user.id));
            }
        } catch (error) {
            console.error("Failed to load assigned tasks from sessionStorage:", error);
        }
    }, []);

    const handleStartTask = (taskToStart: AssignedTask) => {
        if (!userId) return;

         try {
            const currentTasksStr = sessionStorage.getItem(CURRENT_TASKS_KEY);
            const currentTasksMap = currentTasksStr ? JSON.parse(currentTasksStr) : {};

            if (currentTasksMap[userId]) {
                toast({
                    title: "Acción no permitida",
                    description: "No puede iniciar una nueva tarea mientras otra está en curso. Por favor, finalice o suspenda la tarea actual primero.",
                    variant: "destructive",
                });
                return;
            }

            // Remove from assigned list
            const allAssignedTasks: AssignedTask[] = JSON.parse(sessionStorage.getItem(ASSIGNED_TASKS_KEY) || '[]');
            const updatedAssignedTasks = allAssignedTasks.filter(t => t.details.id !== taskToStart.details.id || t.details.task !== taskToStart.details.task);
            sessionStorage.setItem(ASSIGNED_TASKS_KEY, JSON.stringify(updatedAssignedTasks));
            setAssignedTasks(updatedAssignedTasks.filter(t => t.userId === userId));

            // Add to current tasks map
            const newTaskInfo: CurrentTaskInfo = {
                ...taskToStart,
                status: 'En Proceso',
                startTime: Date.now() - ((taskToStart.elapsedTime || 0) * 1000), // Use elapsed time if available from suspension
            };
            
            currentTasksMap[userId] = newTaskInfo;
            sessionStorage.setItem(CURRENT_TASKS_KEY, JSON.stringify(currentTasksMap));

            toast({
                title: "Tarea Iniciada",
                description: `Has iniciado la tarea ${(taskToStart as any).taskName || taskToStart.details.id}.`,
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
                                <TableHead>Especificaciones</TableHead>
                                <TableHead>Estado</TableHead>
                                <TableHead className="text-right">Acción</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {assignedTasks.length > 0 ? (
                                assignedTasks.map((task, index) => (
                                    <TableRow key={`${task.details.id}-${task.details.task}-${index}`}>
                                        <TableCell>
                                            <div className="font-medium">{task.details.id}</div>
                                            <div className="text-xs text-muted-foreground">{task.details.cliente}</div>
                                        </TableCell>
                                        <TableCell>{(task as any).taskName || 'N/A'}</TableCell>
                                        <TableCell>{task.details.power} / {task.details.rpm} RPM</TableCell>
                                        <TableCell>
                                            <Badge variant="outline">{task.status}</Badge>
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
