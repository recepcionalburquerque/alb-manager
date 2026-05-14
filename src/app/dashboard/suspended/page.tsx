
'use client';

import { useState, useEffect, useMemo } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { User, Shuffle, BrainCircuit, CheckCircle } from "lucide-react";
import type { CurrentTaskInfo, Priority } from '@/lib/types';
import { userDatabase } from '@/lib/mock-data';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Label } from '@/components/ui/label';
import { useToast } from '@/hooks/use-toast';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertTitle, AlertDescription } from '@/components/ui/alert';
import { getSuspendedTasks, reassignTask, onUserMetadataChange } from '@/lib/firestore';
import { onSnapshot, collection, query, where } from 'firebase/firestore';
import { db } from '@/lib/firebase';

interface SuspendedTask extends CurrentTaskInfo {
    suspensionReason: string;
    elapsedTime: number; 
    taskName: string;
    uniqueId: string;
}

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
    const [userMetadata, setUserMetadata] = useState<Record<string, any>>({});
    const [isReassignDialogOpen, setIsReassignDialogOpen] = useState(false);
    const { toast } = useToast();

    const filteredOperators = useMemo(() => {
        return operators.filter(op => {
            // Priority 1: Metadata from Firestore
            if (userMetadata[op.id]?.visibleEnTotem !== undefined) {
                return userMetadata[op.id].visibleEnTotem;
            }
            // Priority 2: Fallback to mock data field
            return op.visibleEnTotem ?? false;
        });
    }, [userMetadata]);
    
    useEffect(() => {
        const q = query(collection(db, 'tasks'), where('status', '==', 'Suspendida'));
        
        const unsubscribe = onSnapshot(q, (snapshot) => {
            const tasks = snapshot.docs.map(doc => doc.data() as SuspendedTask);
            setSuspendedTasks(tasks);
        });

        const metadataUnsub = onUserMetadataChange((metadata) => {
            setUserMetadata(metadata);
        });

        return () => {
            unsubscribe();
            metadataUnsub();
        };
    }, []);

    const getUserName = (userId: string) => {
        return allUsers.find(u => u.id === userId)?.name || 'Desconocido';
    };

    const handleOpenReassignDialog = (task: SuspendedTask) => {
        setSelectedTask(task);
        setSelectedOperator('');
        setIsReassignDialogOpen(true);
    };
    
    const handleReassignTask = async () => {
        if (!selectedTask || !selectedOperator) {
            toast({ title: "Error", description: "Debe seleccionar una tarea y un operario.", variant: "destructive" });
            return;
        }

        try {
            await reassignTask(selectedTask, selectedOperator);

            const originalUser = getUserName(selectedTask.userId);
            const newUser = getUserName(selectedOperator);

            toast({
                title: "Tarea Reasignada",
                description: `La tarea de ${originalUser} ha sido transferida a ${newUser}.`,
            });
            
            setIsReassignDialogOpen(false);
            setSelectedTask(null);
        } catch (error) {
            console.error("Error reassigning task:", error);
            toast({ title: "Error", description: "No se pudo reasignar la tarea.", variant: "destructive" });
        }
    };

    return (
        <div className="space-y-8 p-4 md:p-6 lg:p-8">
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
                <CardContent>
                    {/* Desktop Table */}
                    <div className="hidden md:block">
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
                                            <div className="font-medium">{task.otId}</div>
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
                    </div>
                     {/* Mobile Card List */}
                    <div className="md:hidden space-y-4">
                        {suspendedTasks.length > 0 ? (
                            suspendedTasks.map((task) => (
                                <Card key={task.uniqueId}>
                                    <CardHeader className="pb-4">
                                        <div className="flex justify-between items-start">
                                            <div>
                                                <CardTitle className="text-base">{task.taskName}</CardTitle>
                                                <CardDescription>OT: {task.otId} - {task.details.cliente}</CardDescription>
                                            </div>
                                            <Badge className={getPriorityColor(task.details.prioridad)}>{task.details.prioridad || 'Normal'}</Badge>
                                        </div>
                                    </CardHeader>
                                    <CardContent className="text-sm space-y-2">
                                        <p><span className="font-semibold">Operario:</span> {getUserName(task.userId)}</p>
                                        <p><span className="font-semibold">Motivo:</span> <span className="capitalize">{task.suspensionReason}</span></p>
                                    </CardContent>
                                    <CardFooter>
                                        <Button variant="outline" className="w-full" onClick={() => handleOpenReassignDialog(task)}>
                                            <Shuffle className="mr-2 h-4 w-4"/> Reasignar
                                        </Button>
                                    </CardFooter>
                                </Card>
                            ))
                        ) : (
                            <p className="text-center text-muted-foreground py-10">No hay tareas en suspensión.</p>
                        )}
                    </div>
                </CardContent>
            </Card>

            <Dialog open={isReassignDialogOpen} onOpenChange={setIsReassignDialogOpen}>
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>Reasignar Tarea</DialogTitle>
                        <DialogDescription>
                            Seleccione un nuevo operario para la tarea "{selectedTask?.taskName}" de la OT {selectedTask?.otId}. El tiempo trabajado por el operario actual será guardado.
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
                                    {filteredOperators.map(op => (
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
