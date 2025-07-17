
'use client';

import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { Check, X } from 'lucide-react';
import { initialUsers } from '@/lib/mock-data';
import type { CurrentTaskInfo, CompletedTask } from '../tasks/current/page';
import { useToast } from '@/hooks/use-toast';

export interface AuthorizationRequest extends CurrentTaskInfo {
    taskName: string;
    uniqueId: string;
    requestTime: number;
    suspensionReason?: string;
    elapsedTime: number;
}

const PENDING_AUTHORIZATIONS_KEY = 'pending_authorizations_data';
const SUSPENDED_TASKS_KEY = 'suspended_tasks_data';
const CURRENT_TASKS_KEY = 'current_tasks_map'; 

export default function AuthorizationsPage() {
    const [requests, setRequests] = useState<AuthorizationRequest[]>([]);
    const { toast } = useToast();

    const loadRequests = () => {
        try {
            const storedRequests = localStorage.getItem(PENDING_AUTHORIZATIONS_KEY);
            setRequests(storedRequests ? JSON.parse(storedRequests) : []);
        } catch (error) {
            console.error("Failed to load authorization requests from localStorage:", error);
        }
    };

    useEffect(() => {
        loadRequests();

        const interval = setInterval(() => {
             loadRequests();
        }, 2000);

        return () => clearInterval(interval);
    }, []);

    const getUserName = (userId: string) => {
        return initialUsers.find(u => u.id === userId)?.name || 'Desconocido';
    };

    const handleApprove = (requestToApprove: AuthorizationRequest) => {
        try {
            // 1. Remove from pending authorizations
            const allRequests: AuthorizationRequest[] = JSON.parse(localStorage.getItem(PENDING_AUTHORIZATIONS_KEY) || '[]');
            const updatedRequests = allRequests.filter(req => req.uniqueId !== requestToApprove.uniqueId);
            localStorage.setItem(PENDING_AUTHORIZATIONS_KEY, JSON.stringify(updatedRequests));

            // 2. Add to suspended tasks
            const suspendedTask = {
                ...requestToApprove,
                status: 'Suspendida',
                suspensionReason: requestToApprove.suspensionReason || 'reasignacion de tarea'
            };
            const allSuspended: AuthorizationRequest[] = JSON.parse(localStorage.getItem(SUSPENDED_TASKS_KEY) || '[]');
            localStorage.setItem(SUSPENDED_TASKS_KEY, JSON.stringify([suspendedTask, ...allSuspended]));

            // 3. Remove from operator's current tasks
            const allCurrentTasks: Record<string, CurrentTaskInfo> = JSON.parse(localStorage.getItem(CURRENT_TASKS_KEY) || '{}');
            delete allCurrentTasks[requestToApprove.userId];
            localStorage.setItem(CURRENT_TASKS_KEY, JSON.stringify(allCurrentTasks));

            // 4. Update local state and notify
            setRequests(updatedRequests);
            toast({
                title: "Solicitud Aprobada",
                description: `La tarea de ${getUserName(requestToApprove.userId)} ha sido suspendida.`,
            });

        } catch (error) {
            console.error("Error approving request:", error);
            toast({ title: "Error", description: "No se pudo aprobar la solicitud.", variant: "destructive"});
        }
    };

    const handleReject = (requestToReject: AuthorizationRequest) => {
       try {
            // 1. Remove from pending authorizations
            const allRequests: AuthorizationRequest[] = JSON.parse(localStorage.getItem(PENDING_AUTHORIZATIONS_KEY) || '[]');
            const updatedRequests = allRequests.filter(req => req.uniqueId !== requestToReject.uniqueId);
            localStorage.setItem(PENDING_AUTHORIZATIONS_KEY, JSON.stringify(updatedRequests));

            // 2. Set operator's task back to "En Proceso"
            const allCurrentTasks: Record<string, CurrentTaskInfo> = JSON.parse(localStorage.getItem(CURRENT_TASKS_KEY) || '{}');
            if (allCurrentTasks[requestToReject.userId]) {
                allCurrentTasks[requestToReject.userId].status = 'En Proceso';
                 // Adjust start time to account for the pause
                const pauseDuration = Date.now() - requestToReject.requestTime;
                allCurrentTasks[requestToReject.userId].startTime = allCurrentTasks[requestToReject.userId].startTime + pauseDuration;
                localStorage.setItem(CURRENT_TASKS_KEY, JSON.stringify(allCurrentTasks));
            }
            
            // 4. Update local state and notify
            setRequests(updatedRequests);
            toast({
                title: "Solicitud Rechazada",
                description: `El operario ${getUserName(requestToReject.userId)} ha sido notificado para continuar su tarea.`,
                variant: "destructive"
            });

       } catch (error) {
           console.error("Error rejecting request:", error);
           toast({ title: "Error", description: "No se pudo rechazar la solicitud.", variant: "destructive"});
       }
    };

    return (
        <div className="space-y-8">
            <div>
                <h1 className="text-3xl font-headline font-bold">Gestión de Autorizaciones</h1>
                <p className="text-muted-foreground">
                    Apruebe o rechace las solicitudes pendientes de los operarios.
                </p>
            </div>
            <Card>
                <CardHeader>
                    <CardTitle>Solicitudes de Suspensión Pendientes</CardTitle>
                    <CardDescription>
                        Las siguientes tareas requieren su aprobación para ser suspendidas y reasignadas.
                    </CardDescription>
                </CardHeader>
                <CardContent>
                     <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>Operario</TableHead>
                                <TableHead>OT / Tarea</TableHead>
                                <TableHead>Hora de Solicitud</TableHead>
                                <TableHead className="text-right">Acciones</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {requests.length > 0 ? (
                                requests.map((req) => (
                                    <TableRow key={req.uniqueId}>
                                        <TableCell>{getUserName(req.userId)}</TableCell>
                                        <TableCell>
                                            <div className="font-medium">{req.details.id}</div>
                                            <div className="text-sm text-muted-foreground">{req.taskName}</div>
                                        </TableCell>
                                        <TableCell>
                                            {new Date(req.requestTime).toLocaleTimeString('es-AR')}
                                        </TableCell>
                                        <TableCell className="text-right space-x-2">
                                            <Button variant="outline" size="sm" onClick={() => handleReject(req)} className="text-red-600 border-red-600 hover:bg-red-50 hover:text-red-700">
                                                <X className="mr-2 h-4 w-4" /> Rechazar
                                            </Button>
                                            <Button variant="outline" size="sm" onClick={() => handleApprove(req)} className="text-green-600 border-green-600 hover:bg-green-50 hover:text-green-700">
                                                <Check className="mr-2 h-4 w-4" /> Aprobar
                                            </Button>
                                        </TableCell>
                                    </TableRow>
                                ))
                            ) : (
                                <TableRow>
                                    <TableCell colSpan={4} className="h-24 text-center">
                                        No hay solicitudes de autorización pendientes.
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
