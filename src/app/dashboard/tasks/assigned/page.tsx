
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


const ASSIGNED_TASKS_KEY = 'assigned_tasks_data';
const CURRENT_TASKS_KEY = 'current_tasks_map';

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
        const loadData = () => {
             if (user) {
                try {
                    const storedAssigned = localStorage.getItem(ASSIGNED_TASKS_KEY);
                    const allAssigned: AssignedTask[] = storedAssigned ? JSON.parse(storedAssigned) : [];
                    setAssignedTasks(allAssigned.filter(t => t.userId === user.id));
                } catch (e) {
                    console.error("Failed to parse assigned tasks from localStorage", e);
                    setAssignedTasks([]);
                }
            }
        };
        
        loadData();

        window.addEventListener('storage', loadData);
        return () => window.removeEventListener('storage', loadData);

    }, [user]);

    const handleStartTask = (taskToStart: AssignedTask) => {
        if (!user) return;

         try {
            const currentTasksStr = localStorage.getItem(CURRENT_TASKS_KEY);
            const currentTasksMap = currentTasksStr ? JSON.parse(currentTasksStr) : {};

            if (currentTasksMap[user.id]) {
                toast({
                    title: "Acción no permitida",
                    description: "No puede iniciar una nueva tarea mientras otra está en curso. Por favor, finalice o suspenda la tarea actual primero.",
                    variant: "destructive",
                });
                return;
            }

            const allAssignedTasks: AssignedTask[] = JSON.parse(localStorage.getItem(ASSIGNED_TASKS_KEY) || '[]');
            const updatedAssignedTasks = allAssignedTasks.filter(t => t.details.id !== taskToStart.details.id || t.details.task !== taskToStart.details.task);
            localStorage.setItem(ASSIGNED_TASKS_KEY, JSON.stringify(updatedAssignedTasks));
            setAssignedTasks(updatedAssignedTasks.filter(t => t.userId === user.id));

            const now = Date.now();
            const newTaskInfo: CurrentTaskInfo = {
                ...taskToStart,
                status: 'En Proceso',
                startTime: now,
                lastStartTime: now,
                // If it's a received task, keep accumulated time, otherwise start from 0
                accumulatedTime: taskToStart.completionStatus === 'Recibida' ? taskToStart.elapsedTime || 0 : 0,
                activeTabId: tabId,
                lastHeartbeat: now,
            };
            
            currentTasksMap[user.id] = newTaskInfo;
            localStorage.setItem(CURRENT_TASKS_KEY, JSON.stringify(currentTasksMap));

            toast({
                title: "Tarea Iniciada",
                description: `Has iniciado la tarea ${(taskToStart as any).taskName || taskToStart.details.id}.`,
            });
            
            window.dispatchEvent(new StorageEvent('storage', { key: ASSIGNED_TASKS_KEY }));
            window.dispatchEvent(new StorageEvent('storage', { key: CURRENT_TASKS_KEY }));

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
                                assignedTasks.map((task, index) => (
                                    <TableRow key={`${task.details.id}-${task.details.task}-${index}`}>
                                        <TableCell>
                                            <div className="font-medium">{task.details.id}</div>
                                            <div className="text-xs text-muted-foreground">{task.details.cliente}</div>
                                        </TableCell>
                                        <TableCell>{(task as any).taskName || 'N/A'}</TableCell>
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

    
