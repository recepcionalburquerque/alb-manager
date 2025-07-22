
'use client';

import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { User, Shuffle, BrainCircuit } from "lucide-react";
import type { CurrentTaskInfo, CompletedTask } from '../tasks/current/page';
import { userDatabase } from '@/lib/mock-data';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Label } from '@/components/ui/label';
import { useToast } from '@/hooks/use-toast';
import { Badge } from '@/components/ui/badge';
import type { Priority } from '../ots/page';
import { Alert, AlertTitle, AlertDescription } from '@/components/ui/alert';

interface SuspendedTask extends CurrentTaskInfo {
    suspensionReason: string;
    elapsedTime: number; // Time in seconds when suspended
    taskName: string;
    uniqueId: string;
}

const SUSPENDED_TASKS_KEY = 'suspended_tasks_data';
const ASSIGNED_TASKS_KEY = 'assigned_tasks_data';
const COMPLETED_TASKS_KEY = 'completed_tasks_data';

const allUsers = userDatabase.users;
const operators = allUsers.filter(u => u.role === 'Operario');

const getPriorityColor = (priority?: Priority) => {
    switch (priority) {
        case 'Urgente': return "bg-red-500 text-white hover:bg-red-500";
        case 'Alto': return "bg-yellow-500 text-white hover:bg-yellow-500";
        case 'Normal': return "bg-gray-500 text-white hover:bg-gray-500";
        default: return "bg-gray-400";
    }
};

export default function CoordinatorSuspendedTasksPage() {
    const [suspendedTasks, setSuspendedTasks] = useState<SuspendedTask[]>([]);
    const [selectedTask, setSelectedTask] = useState<SuspendedTask | null>(null);
    const [selectedOperator, setSelectedOperator] = useState<string>('');
    const [isReassignDialogOpen, setIsReassignDialogOpen] = useState(false);
    const { toast } = useToast();
    
    const loadData = () => {
        try {
            const storedSuspended = localStorage.getItem(SUSPENDED_TASKS_KEY);
            const allSuspendedTasks: SuspendedTask[] = storedSuspended ? JSON.parse(storedSuspended) : [];
            setSuspendedTasks(allSuspendedTasks);
        } catch (error) {
            console.error("Failed to load suspended tasks from localStorage:", error);
        }
    };
    
    useEffect(() => {
        loadData();
        window.addEventListener('storage', loadData);
        return () => window.removeEventListener('storage', loadData);
    }, []);

    const getUserName = (userId: string) => {
        return allUsers.find(u => u.id === userId)?.name || 'Desconocido';
    };

    const handleOpenReassignDialog = (task: SuspendedTask) => {
        setSelectedTask(task);
        setSelectedOperator('');
        setIsReassignDialogOpen(true);
    };
    
    const handleReassignTask = () => {
        if (!selectedTask || !selectedOperator) {
            toast({ title: "Error", description: "Debe seleccionar una tarea y un operario.", variant: "destructive" });
            return;
        }

        const transferId = `transfer-${Date.now()}`;
        const originalUserId = selectedTask.userId;
        const newUserId = selectedOperator;
        const originalUser = getUserName(originalUserId);
        const newUser = getUserName(newUserId);

        // 1. Finalize and log the first operator's task part
        const transferredTask: CompletedTask = {
            ...selectedTask,
            actualTime: selectedTask.elapsedTime,
            date: new Date().toLocaleDateString('es-AR'),
            completionStatus: 'Transferida',
            transferId: transferId,
            transferInfo: { toUserId: newUserId }
        };

        const storedCompleted = localStorage.getItem(COMPLETED_TASKS_KEY);
        const completedTasks: CompletedTask[] = storedCompleted ? JSON.parse(storedCompleted) : [];
        localStorage.setItem(COMPLETED_TASKS_KEY, JSON.stringify([transferredTask, ...completedTasks]));

        // 2. Remove from suspended tasks
        const updatedSuspendedTasks = suspendedTasks.filter(t => t.uniqueId !== selectedTask.uniqueId);
        localStorage.setItem(SUSPENDED_TASKS_KEY, JSON.stringify(updatedSuspendedTasks));
        setSuspendedTasks(updatedSuspendedTasks);

        // 3. Add to assigned tasks for the new operator
        const originalSuggestedTime = selectedTask.suggestedTime;
        const elapsedTimeInHours = selectedTask.elapsedTime / 3600;
        const newSuggestedTime = originalSuggestedTime ? Math.max(0, originalSuggestedTime - elapsedTimeInHours) : null;

        const assignedTask = {
            ...selectedTask,
            userId: newUserId, // Update to the new operator's ID
            status: 'Pendiente', 
            completionStatus: 'Recibida', // New status for the receiving user
            transferId: transferId,
            transferInfo: { fromUserId: originalUserId },
            startTime: 0, // Reset start time for the new user
            elapsedTime: selectedTask.elapsedTime, // Keep elapsed time for context
            originalSuggestedTime: originalSuggestedTime, // Store original time
            suggestedTime: newSuggestedTime, // Set the new adjusted time
        };
        
        const storedAssigned = localStorage.getItem(ASSIGNED_TASKS_KEY);
        const assignedTasks = storedAssigned ? JSON.parse(storedAssigned) : [];
        localStorage.setItem(ASSIGNED_TASKS_KEY, JSON.stringify([assignedTask, ...assignedTasks]));

        toast({
            title: "Tarea Reasignada",
            description: `La tarea de ${originalUser} ha sido transferida a ${newUser}.`,
        });

        // Manually dispatch storage events to notify other components
        window.dispatchEvent(new StorageEvent('storage', { key: SUSPENDED_TASKS_KEY }));
        window.dispatchEvent(new StorageEvent('storage', { key: COMPLETED_TASKS_KEY }));
        window.dispatchEvent(new StorageEvent('storage', { key: ASSIGNED_TASKS_KEY }));


        setIsReassignDialogOpen(false);
        setSelectedTask(null);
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
                                <TableHead>Prioridad</TableHead>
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
                                            <Badge className={getPriorityColor(task.details.prioridad)}>{task.details.prioridad || 'Normal'}</Badge>
                                        </TableCell>
                                        <TableCell>
                                            <div className="flex items-center gap-2">
                                                <User className="h-4 w-4 text-muted-foreground" />
                                                {getUserName(task.userId)}
                                            </div>
                                        </TableCell>
                                        <TableCell className="text-muted-foreground capitalize">{task.suspensionReason}</TableCell>
                                        <TableCell className="text-right">
                                            <Button variant="outline" onClick={() => handleOpenReassignDialog(task)}>
                                                <Shuffle className="mr-2 h-4 w-4"/> Reasignar
                                            </Button>
                                        </TableCell>
                                    </TableRow>
                                ))
                            ) : (
                                <TableRow>
                                    <TableCell colSpan={6} className="h-24 text-center">
                                        No hay tareas en suspensión.
                                    </TableCell>
                                </TableRow>
                            )}
                        </TableBody>
                    </Table>
                </CardContent>
            </Card>

            <Dialog open={isReassignDialogOpen} onOpenChange={setIsReassignDialogOpen}>
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>Reasignar Tarea</DialogTitle>
                        <DialogDescription>
                            Seleccione un nuevo operario para la tarea "{selectedTask?.taskName}" de la OT {selectedTask?.details.id}. El tiempo trabajado por el operario actual será guardado.
                        </DialogDescription>
                    </DialogHeader>
                    <div className="py-4 space-y-4">
                        <Alert>
                            <BrainCircuit className="h-4 w-4" />
                            <AlertTitle>Sugerencia del Agente IA</AlertTitle>
                            <AlertDescription>
                                Recomendación de asignación aparecerá aquí en futuras versiones.
                            </AlertDescription>
                        </Alert>
                        <div className="grid gap-2">
                            <Label htmlFor="operator-select">Seleccionar Operario</Label>
                             <Select onValueChange={setSelectedOperator} value={selectedOperator}>
                                <SelectTrigger id="operator-select">
                                    <SelectValue placeholder="Elija un operario de destino" />
                                </SelectTrigger>
                                <SelectContent>
                                    {operators.map(op => (
                                        <SelectItem key={op.id} value={op.id} disabled={op.id === selectedTask?.userId}>
                                            {op.name}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>
                        <Button onClick={handleReassignTask} className="w-full" disabled={!selectedOperator}>Confirmar Reasignación</Button>
                    </div>
                </DialogContent>
            </Dialog>

        </div>
    );
}
