
'use client';

import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { Check, X, History, User, CheckCircle } from 'lucide-react';
import { userDatabase } from '@/lib/mock-data';
import { useToast } from '@/hooks/use-toast';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { useTabSession } from '@/hooks/use-tab-session';
import { approveSuspension, rejectSuspension, getAuthorizationHistory, getPendingAuthorizations } from '@/lib/firestore';
import { onSnapshot, collection, query } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import type { CurrentTaskInfo } from '../tasks/current/page';

export interface AuthorizationRequest extends CurrentTaskInfo {
    taskName: string;
    uniqueId: string;
    requestTime: number;
    suspensionReason?: string;
    elapsedTime: number;
}

export interface AuthorizationRecord extends AuthorizationRequest {
    id: string; // Unique ID for the history record itself
    status: 'Aprobada' | 'Rechazada';
    processedBy: string; // User ID of the coordinator
    processedAt: number; // Timestamp
}

export default function AuthorizationsPage() {
    const [requests, setRequests] = useState<AuthorizationRequest[]>([]);
    const [history, setHistory] = useState<AuthorizationRecord[]>([]);
    const { user: coordinator } = useTabSession();
    const { toast } = useToast();
    
    useEffect(() => {
        // Initial data load
        const fetchInitialData = async () => {
            try {
                const [initialRequests, initialHistory] = await Promise.all([
                    getPendingAuthorizations(),
                    getAuthorizationHistory()
                ]);
                setRequests(initialRequests);
                setHistory(initialHistory);
            } catch (error) {
                console.error("Failed to fetch initial authorization data:", error);
            }
        };
        fetchInitialData();

        // Listener for pending authorizations
        const authCollection = collection(db, 'authorizations');
        const q = query(authCollection);
        const unsubscribePending = onSnapshot(q, (snapshot) => {
            const pending = snapshot.docs.map(doc => doc.data() as AuthorizationRequest);
            setRequests(pending);
        });

        // Listener for history
        const historyCollection = collection(db, 'authorization_history');
        const historyQuery = query(historyCollection);
        const unsubscribeHistory = onSnapshot(historyQuery, (snapshot) => {
             const historyRecs = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as AuthorizationRecord)).sort((a,b) => b.processedAt - a.processedAt);
             setHistory(historyRecs);
        });

        return () => {
            unsubscribePending();
            unsubscribeHistory();
        };
    }, []);

    const getUserName = (userId: string) => {
        return userDatabase.users.find(u => u.id === userId)?.name || 'Desconocido';
    };

    const handleApprove = async (requestToApprove: AuthorizationRequest) => {
        if (!coordinator) {
            toast({ title: "Error", description: "No se pudo identificar al coordinador.", variant: "destructive"});
            return;
        }

        try {
            await approveSuspension(requestToApprove, coordinator.id);
            toast({
                title: (
                    <div className="flex items-center gap-2">
                      <CheckCircle className="h-5 w-5 text-green-600" />
                      <span className="font-semibold">Solicitud Aprobada</span>
                    </div>
                ),
                description: `La tarea de ${getUserName(requestToApprove.userId)} ha sido suspendida.`,
            });
        } catch (error) {
            console.error("Error approving request:", error);
            toast({ title: "Error", description: "No se pudo aprobar la solicitud.", variant: "destructive"});
        }
    };

    const handleReject = async (requestToReject: AuthorizationRequest) => {
       if (!coordinator) {
            toast({ title: "Error", description: "No se pudo identificar al coordinador.", variant: "destructive"});
            return;
        }
       try {
            await rejectSuspension(requestToReject, coordinator.id);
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
                                            <div className="font-medium">{req.otId}</div>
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
                                    <TableRow key={rec.id}>
                                        <TableCell>
                                            <div className="font-medium">{rec.otId}</div>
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
