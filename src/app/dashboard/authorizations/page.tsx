
'use client';

import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { Check, X, History, User } from 'lucide-react';
import { userDatabase } from '@/lib/mock-data';
import type { CurrentTaskInfo } from '../tasks/current/page';
import { useToast } from '@/hooks/use-toast';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { useTabSession } from '@/hooks/use-tab-session';

export interface AuthorizationRequest extends CurrentTaskInfo {
    taskName: string;
    uniqueId: string;
    requestTime: number;
    suspensionReason?: string;
    elapsedTime: number;
}

export interface AuthorizationRecord extends AuthorizationRequest {
    status: 'Aprobada' | 'Rechazada';
    processedBy: string; // User ID of the coordinator
    processedAt: number; // Timestamp
}


const PENDING_AUTHORIZATIONS_KEY = 'pending_authorizations_data';
const SUSPENDED_TASKS_KEY = 'suspended_tasks_data';
const CURRENT_TASKS_KEY = 'current_tasks_map'; 

const APPROVED_AUTHORIZATIONS_KEY = 'approved_authorizations_data';
const REJECTED_AUTHORIZATIONS_KEY = 'rejected_authorizations_data';


export default function AuthorizationsPage() {
    const [requests, setRequests] = useState<AuthorizationRequest[]>([]);
    const [history, setHistory] = useState<AuthorizationRecord[]>([]);
    const { user: coordinator } = useTabSession();
    const { toast } = useToast();

    const loadData = () => {
        try {
            const storedRequests = localStorage.getItem(PENDING_AUTHORIZATIONS_KEY);
            setRequests(storedRequests ? JSON.parse(storedRequests) : []);
            
            const storedApproved = localStorage.getItem(APPROVED_AUTHORIZATIONS_KEY);
            const approved: AuthorizationRecord[] = storedApproved ? JSON.parse(storedApproved) : [];

            const storedRejected = localStorage.getItem(REJECTED_AUTHORIZATIONS_KEY);
            const rejected: AuthorizationRecord[] = storedRejected ? JSON.parse(storedRejected) : [];
            
            const combinedHistory = [...approved, ...rejected].sort((a,b) => b.processedAt - a.processedAt);
            setHistory(combinedHistory);

        } catch (error) {
            console.error("Failed to load data from localStorage:", error);
        }
    };
    
    useEffect(() => {
        loadData();
        const handleStorageChange = (e: StorageEvent) => {
            if (e.key === PENDING_AUTHORIZATIONS_KEY || e.key === APPROVED_AUTHORIZATIONS_KEY || e.key === REJECTED_AUTHORIZATIONS_KEY) {
                loadData();
            }
        };

        window.addEventListener('storage', handleStorageChange);
        return () => window.removeEventListener('storage', handleStorageChange);
    }, []);

    const getUserName = (userId: string) => {
        return userDatabase.users.find(u => u.id === userId)?.name || 'Desconocido';
    };

    const handleApprove = (requestToApprove: AuthorizationRequest) => {
        if (!coordinator) {
            toast({ title: "Error", description: "No se pudo identificar al coordinador.", variant: "destructive"});
            return;
        }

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
            if (Object.keys(allCurrentTasks).length > 0) {
                localStorage.setItem(CURRENT_TASKS_KEY, JSON.stringify(allCurrentTasks));
            } else {
                localStorage.removeItem(CURRENT_TASKS_KEY);
            }
            
            // 4. Add to history
            const record: AuthorizationRecord = { ...requestToApprove, status: 'Aprobada', processedBy: coordinator.id, processedAt: Date.now() };
            const allApproved: AuthorizationRecord[] = JSON.parse(localStorage.getItem(APPROVED_AUTHORIZATIONS_KEY) || '[]');
            localStorage.setItem(APPROVED_AUTHORIZATIONS_KEY, JSON.stringify([...allApproved, record]));

            // 5. Update local state and notify
            loadData();
            toast({
                title: "Solicitud Aprobada",
                description: `La tarea de ${getUserName(requestToApprove.userId)} ha sido suspendida.`,
            });
            window.dispatchEvent(new StorageEvent('storage', { key: PENDING_AUTHORIZATIONS_KEY }));
            window.dispatchEvent(new StorageEvent('storage', { key: SUSPENDED_TASKS_KEY }));
            window.dispatchEvent(new StorageEvent('storage', { key: CURRENT_TASKS_KEY, newValue: null }));


        } catch (error) {
            console.error("Error approving request:", error);
            toast({ title: "Error", description: "No se pudo aprobar la solicitud.", variant: "destructive"});
        }
    };

    const handleReject = (requestToReject: AuthorizationRequest) => {
       if (!coordinator) {
            toast({ title: "Error", description: "No se pudo identificar al coordinador.", variant: "destructive"});
            return;
        }
       try {
            // 1. Remove from pending authorizations
            const allRequests: AuthorizationRequest[] = JSON.parse(localStorage.getItem(PENDING_AUTHORIZATIONS_KEY) || '[]');
            const updatedRequests = allRequests.filter(req => req.uniqueId !== requestToReject.uniqueId);
            localStorage.setItem(PENDING_AUTHORIZATIONS_KEY, JSON.stringify(updatedRequests));

            // 2. Set operator's task back to "En Proceso"
            const allCurrentTasks: Record<string, CurrentTaskInfo> = JSON.parse(localStorage.getItem(CURRENT_TASKS_KEY) || '{}');
            if (allCurrentTasks[requestToReject.userId]) {
                allCurrentTasks[requestToReject.userId].status = 'En Proceso';
                // To resume correctly, we recalculate the start time based on the elapsed time.
                // This prevents the timer from jumping ahead by the paused duration.
                allCurrentTasks[requestToReject.userId].startTime = Date.now() - (requestToReject.elapsedTime * 1000);
                localStorage.setItem(CURRENT_TASKS_KEY, JSON.stringify(allCurrentTasks));
            }
            
            // 3. Add to history
            const record: AuthorizationRecord = { ...requestToReject, status: 'Rechazada', processedBy: coordinator.id, processedAt: Date.now() };
            const allRejected: AuthorizationRecord[] = JSON.parse(localStorage.getItem(REJECTED_AUTHORIZATIONS_KEY) || '[]');
            localStorage.setItem(REJECTED_AUTHORIZATIONS_KEY, JSON.stringify([...allRejected, record]));
            
            // 4. Update local state and notify
            loadData();
            toast({
                title: "Solicitud Rechazada",
                description: `El operario ${getUserName(requestToReject.userId)} ha sido notificado para continuar su tarea.`,
                variant: "destructive"
            });
            window.dispatchEvent(new StorageEvent('storage', { key: PENDING_AUTHORIZATIONS_KEY }));
            window.dispatchEvent(new StorageEvent('storage', { key: CURRENT_TASKS_KEY }));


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

            <Separator />
            
            <Card>
                <CardHeader>
                    <CardTitle className="flex items-center gap-2"><History /> Historial de Autorizaciones</CardTitle>
                    <CardDescription>
                        Registro de todas las solicitudes de suspensión aprobadas y rechazadas.
                    </CardDescription>
                </CardHeader>
                <CardContent>
                     <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>OT / Tarea</TableHead>
                                <TableHead>Operario</TableHead>
                                <TableHead>Estado</TableHead>
                                <TableHead>Gestionado por</TableHead>
                                <TableHead>Fecha y Hora</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {history.length > 0 ? (
                                history.map((rec) => (
                                    <TableRow key={rec.uniqueId}>
                                        <TableCell>
                                            <div className="font-medium">{rec.details.id}</div>
                                            <div className="text-sm text-muted-foreground">{rec.taskName}</div>
                                        </TableCell>
                                         <TableCell>
                                            <div className="flex items-center gap-2">
                                                <User className="h-4 w-4 text-muted-foreground" />
                                                {getUserName(rec.userId)}
                                            </div>
                                        </TableCell>
                                        <TableCell>
                                            <Badge variant={rec.status === 'Aprobada' ? 'default' : 'destructive'} className={rec.status === 'Aprobada' ? 'bg-green-600 hover:bg-green-600' : ''}>
                                                {rec.status}
                                            </Badge>
                                        </TableCell>
                                        <TableCell>{getUserName(rec.processedBy)}</TableCell>
                                        <TableCell>
                                            {new Date(rec.processedAt).toLocaleString('es-AR')}
                                        </TableCell>
                                    </TableRow>
                                ))
                            ) : (
                                <TableRow>
                                    <TableCell colSpan={5} className="h-24 text-center">
                                        No hay registros en el historial.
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
