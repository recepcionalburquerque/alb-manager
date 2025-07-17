
'use client';

import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { Check, X } from 'lucide-react';
import { initialUsers } from '@/lib/mock-data';
import type { CurrentTaskInfo } from '../tasks/current/page';

export interface AuthorizationRequest extends CurrentTaskInfo {
    taskName: string;
    uniqueId: string;
    requestTime: number;
}

const PENDING_AUTHORIZATIONS_KEY = 'pending_authorizations_data';

export default function AuthorizationsPage() {
    const [requests, setRequests] = useState<AuthorizationRequest[]>([]);

    useEffect(() => {
        try {
            const storedRequests = localStorage.getItem(PENDING_AUTHORIZATIONS_KEY);
            setRequests(storedRequests ? JSON.parse(storedRequests) : []);
        } catch (error) {
            console.error("Failed to load authorization requests from localStorage:", error);
        }

        const interval = setInterval(() => {
             try {
                const storedRequests = localStorage.getItem(PENDING_AUTHORIZATIONS_KEY);
                setRequests(storedRequests ? JSON.parse(storedRequests) : []);
            } catch (error) {
                console.error("Failed to load authorization requests from localStorage:", error);
            }
        }, 2000);

        return () => clearInterval(interval);
    }, []);

    const getUserName = (userId: string) => {
        return initialUsers.find(u => u.id === userId)?.name || 'Desconocido';
    };

    const handleApprove = (requestId: string) => {
        // TODO: Implement approval logic
        console.log("Approving request:", requestId);
    };

    const handleReject = (requestId: string) => {
        // TODO: Implement rejection logic
        console.log("Rejecting request:", requestId);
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
                                            <Button variant="outline" size="sm" onClick={() => handleReject(req.uniqueId)} className="text-red-600 border-red-600 hover:bg-red-50 hover:text-red-700">
                                                <X className="mr-2 h-4 w-4" /> Rechazar
                                            </Button>
                                            <Button variant="outline" size="sm" onClick={() => handleApprove(req.uniqueId)} className="text-green-600 border-green-600 hover:bg-green-50 hover:text-green-700">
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
