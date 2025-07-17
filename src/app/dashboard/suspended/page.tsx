
'use client';

import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { User, Shuffle } from "lucide-react";
import type { CurrentTaskInfo } from '../tasks/current/page';
import { initialUsers } from '@/lib/mock-data';

interface SuspendedTask extends CurrentTaskInfo {
    suspensionReason: string;
    elapsedTime: number; // Time in seconds when suspended
    taskName: string;
    uniqueId: string;
}

const SUSPENDED_TASKS_KEY = 'suspended_tasks_data';
const allUsers = initialUsers;

export default function CoordinatorSuspendedTasksPage() {
    const [suspendedTasks, setSuspendedTasks] = useState<SuspendedTask[]>([]);
    
    useEffect(() => {
        try {
            const storedSuspended = localStorage.getItem(SUSPENDED_TASKS_KEY);
            const allSuspendedTasks: SuspendedTask[] = storedSuspended ? JSON.parse(storedSuspended) : [];
            setSuspendedTasks(allSuspendedTasks);
        } catch (error) {
            console.error("Failed to load suspended tasks from localStorage:", error);
        }
    }, []);

    const getUserName = (userId: string) => {
        return allUsers.find(u => u.id === userId)?.name || 'Desconocido';
    };

    return (
        <div className="space-y-8">
            <div>
                <h1 className="text-3xl font-headline font-bold">Tareas Suspendidas</h1>
                <p className="text-muted-foreground">
                    Supervise y gestione todas las tareas que se encuentran actualmente en estado de suspensión.
                </p>
            </div>
            <Card>
                <CardHeader>
                    <CardTitle>Listado General de Tareas Suspendidas</CardTitle>
                    <CardDescription>
                        Desde aquí puede reasignar tareas para optimizar el flujo de trabajo.
                    </CardDescription>
                </CardHeader>
                <CardContent className="overflow-x-auto">
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>OT / Cliente</TableHead>
                                <TableHead>Tarea</TableHead>
                                <TableHead>Operario</TableHead>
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
                                            <div className="flex items-center gap-2">
                                                <User className="h-4 w-4 text-muted-foreground" />
                                                {getUserName(task.userId)}
                                            </div>
                                        </TableCell>
                                        <TableCell className="text-muted-foreground capitalize">{task.suspensionReason}</TableCell>
                                        <TableCell className="text-right">
                                            <Button variant="outline">
                                                <Shuffle className="mr-2 h-4 w-4"/> Reasignar
                                            </Button>
                                        </TableCell>
                                    </TableRow>
                                ))
                            ) : (
                                <TableRow>
                                    <TableCell colSpan={5} className="h-24 text-center">
                                        No hay tareas en suspensión.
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
