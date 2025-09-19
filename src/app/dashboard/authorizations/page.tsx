
'use client';

import { useState, useEffect, useMemo } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { Check, X, History, User, CheckCircle, Users } from 'lucide-react';
import { userDatabase } from '@/lib/mock-data';
import { useToast } from '@/hooks/use-toast';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { useTabSession } from '@/hooks/use-tab-session';
import { 
    approveSuspension, rejectSuspension,
    approveCollaboration, rejectCollaboration,
    type CollaborationRequest, type CollaborationRecord
} from '@/lib/firestore';
import { onSnapshot, collection, query } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import type { CurrentTaskInfo } from '../tasks/current/page';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { cn } from '@/lib/utils';

export interface AuthorizationRequest extends CurrentTaskInfo {
    taskName: string;
    uniqueId: string;
    requestTime: number;
    suspensionReason?: string;
    elapsedTime: number;
}

// FIX: Decoupled AuthorizationRecord from AuthorizationRequest to resolve status type conflict.
export interface AuthorizationRecord {
    id: string; // Unique ID for the history record itself
    status: 'Aprobada' | 'Rechazada';
    processedBy: string; // User ID of the coordinator
    processedAt: number; // Timestamp
    // Copied data from the original request:
    uniqueId: string;
    userId: string;
    otId: string;
    taskName: string;
    requestTime: number;
    suspensionReason?: string;
}


type UnifiedHistoryRecord = (AuthorizationRecord & { type: 'suspension' }) | (CollaborationRecord & { type: 'collaboration' });
const RECORDS_PER_PAGE = 10;

export default function AuthorizationsPage() {
    const [suspensionRequests, setSuspensionRequests] = useState<AuthorizationRequest[]>([]);
    const [collaborationRequests, setCollaborationRequests] = useState<CollaborationRequest[]>([]);
    const [authHistory, setAuthHistory] = useState<AuthorizationRecord[]>([]);
    const [collabHistory, setCollabHistory] = useState<CollaborationRecord[]>([]);
    const { user: coordinator } = useTabSession();
    const { toast } = useToast();

    // State for filtering and pagination
    const [filterType, setFilterType] = useState<'all' | 'suspension' | 'collaboration'>('all');
    const [filterStatus, setFilterStatus] = useState<'all' | 'Aprobada' | 'Rechazada'>('all');
    const [currentPage, setCurrentPage] = useState(1);
    
    useEffect(() => {
        // Listener for pending suspension authorizations
        const authCollection = collection(db, 'authorizations');
        const unsubSuspensions = onSnapshot(query(authCollection), (snapshot) => {
            setSuspensionRequests(snapshot.docs.map(doc => doc.data() as AuthorizationRequest));
        });

        // Listener for pending collaboration authorizations
        const collabCollection = collection(db, 'collaborations');
        const unsubCollaborations = onSnapshot(query(collabCollection), (snapshot) => {
            setCollaborationRequests(snapshot.docs.map(doc => doc.data() as CollaborationRequest));
        });

        // Listener for suspension history
        const authHistoryCollection = collection(db, 'authorization_history');
        const unsubAuthHistory = onSnapshot(query(authHistoryCollection), (snapshot) => {
             setAuthHistory(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as AuthorizationRecord)));
        });

         // Listener for collaboration history
        const collabHistoryCollection = collection(db, 'collaboration_history');
        const unsubCollabHistory = onSnapshot(query(collabHistoryCollection), (snapshot) => {
             setCollabHistory(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as CollaborationRecord)));
        });

        return () => {
            unsubSuspensions();
            unsubCollaborations();
            unsubAuthHistory();
            unsubCollabHistory();
        };
    }, []);

    const filteredHistory = useMemo(() => {
        const combined: UnifiedHistoryRecord[] = [
            ...authHistory.map(h => ({ ...h, type: 'suspension' as const })),
            ...collabHistory.map(h => ({ ...h, type: 'collaboration' as const })),
        ];
        
        const sorted = combined.sort((a, b) => b.processedAt - a.processedAt);

        return sorted.filter(rec => {
            const typeMatch = filterType === 'all' || rec.type === filterType;
            const statusMatch = filterStatus === 'all' || rec.status === filterStatus;
            return typeMatch && statusMatch;
        });

    }, [authHistory, collabHistory, filterType, filterStatus]);

    const paginatedHistory = useMemo(() => {
        const startIndex = (currentPage - 1) * RECORDS_PER_PAGE;
        return filteredHistory.slice(startIndex, startIndex + RECORDS_PER_PAGE);
    }, [filteredHistory, currentPage]);

    const totalPages = Math.ceil(filteredHistory.length / RECORDS_PER_PAGE);

    const getUserName = (userId: string) => {
        return userDatabase.users.find(u => u.id === userId)?.name || 'Desconocido';
    };

    const handleApproveSuspension = async (requestToApprove: AuthorizationRequest) => {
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

    const handleRejectSuspension = async (requestToReject: AuthorizationRequest) => {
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

     const handleApproveCollaboration = async (request: CollaborationRequest) => {
        if (!coordinator) return;
        try {
            await approveCollaboration(request, coordinator.id);
            toast({
                title: (
                    <div className="flex items-center gap-2">
                      <CheckCircle className="h-5 w-5 text-green-600" />
                      <span className="font-semibold">Colaboración Aprobada</span>
                    </div>
                ),
                description: `${getUserName(request.collaboratorUserId)} ahora puede unirse a la tarea de ${getUserName(request.leaderUserId)}.`,
            });
        } catch (error) {
            toast({ title: "Error", description: "No se pudo aprobar la colaboración.", variant: "destructive" });
        }
    };

    const handleRejectCollaboration = async (request: CollaborationRequest) => {
        if (!coordinator) return;
        try {
            await rejectCollaboration(request, coordinator.id);
            toast({
                title: "Colaboración Rechazada",
                description: `Se ha notificado a ${getUserName(request.leaderUserId)}.`,
                variant: "destructive",
            });
        } catch (error) {
            toast({ title: "Error", description: "No se pudo rechazar la colaboración.", variant: "destructive" });
        }
    };

    return (
        <div className="space-y-8 p-4 md:p-6 lg:p-8">
            <div>
                <h1 className="text-3xl font-headline font-bold">Gestión de Autorizaciones</h1>
                <p className="text-muted-foreground">
                    Apruebe o rechace las solicitudes pendientes de los operarios.
                </p>
            </div>
            <Card>
                <CardHeader>
                    <CardTitle>Solicitudes Pendientes</CardTitle>
                    <CardDescription>
                        Las siguientes tareas y colaboraciones requieren su aprobación.
                    </CardDescription>
                </CardHeader>
                <CardContent>
                    <h3 className="text-md font-semibold mb-2 text-muted-foreground">Solicitudes de Colaboración</h3>
                    {/* Desktop Table */}
                    <div className="hidden md:block">
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead>Líder</TableHead>
                                    <TableHead>Colaborador</TableHead>
                                    <TableHead>OT / Tarea</TableHead>
                                    <TableHead className="text-right">Acciones</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {collaborationRequests.length > 0 ? (
                                    collaborationRequests.map((req) => (
                                        <TableRow key={req.uniqueId}>
                                            <TableCell>{getUserName(req.leaderUserId)}</TableCell>
                                            <TableCell>{getUserName(req.collaboratorUserId)}</TableCell>
                                            <TableCell>
                                                <div className="font-medium font-mono">{req.otId}</div>
                                                <div className="text-xs text-muted-foreground">{req.cliente}</div>
                                                <div className="text-sm">{req.taskName}</div>
                                                <div className="text-xs text-muted-foreground">{req.equipo}</div>
                                            </TableCell>
                                            <TableCell className="text-right space-x-2">
                                                <Button variant="outline" size="sm" onClick={() => handleRejectCollaboration(req)} className="text-red-600 border-red-600 hover:bg-red-50 hover:text-red-700">
                                                    <X className="mr-2 h-4 w-4" /> Rechazar
                                                </Button>
                                                <Button variant="outline" size="sm" onClick={() => handleApproveCollaboration(req)} className="text-green-600 border-green-600 hover:bg-green-50 hover:text-green-700">
                                                    <Check className="mr-2 h-4 w-4" /> Aprobar
                                                </Button>
                                            </TableCell>
                                        </TableRow>
                                    ))
                                ) : (
                                    <TableRow>
                                        <TableCell colSpan={4} className="h-24 text-center">
                                            No hay solicitudes de colaboración pendientes.
                                        </TableCell>
                                    </TableRow>
                                )}
                            </TableBody>
                        </Table>
                    </div>
                    {/* Mobile Card List */}
                    <div className="md:hidden space-y-4">
                         {collaborationRequests.length > 0 ? (
                            collaborationRequests.map((req) => (
                                <Card key={req.uniqueId}>
                                    <CardHeader className="pb-4">
                                        <CardTitle className="text-base">Solicitud de Colaboración</CardTitle>
                                        <CardDescription>OT: {req.otId} - {req.taskName}</CardDescription>
                                    </CardHeader>
                                    <CardContent className="space-y-2 text-sm">
                                        <p><span className="font-semibold">Líder:</span> {getUserName(req.leaderUserId)}</p>
                                        <p><span className="font-semibold">Colaborador:</span> {getUserName(req.collaboratorUserId)}</p>
                                    </CardContent>
                                    <CardFooter className="flex gap-2">
                                        <Button variant="outline" size="sm" onClick={() => handleRejectCollaboration(req)} className="w-full text-red-600 border-red-600 hover:bg-red-50 hover:text-red-700">
                                            <X className="mr-2 h-4 w-4" /> Rechazar
                                        </Button>
                                        <Button variant="outline" size="sm" onClick={() => handleApproveCollaboration(req)} className="w-full text-green-600 border-green-600 hover:bg-green-50 hover:text-green-700">
                                            <Check className="mr-2 h-4 w-4" /> Aprobar
                                        </Button>
                                    </CardFooter>
                                </Card>
                            ))
                         ) : <p className="text-sm text-muted-foreground text-center py-4">No hay solicitudes de colaboración pendientes.</p>}
                    </div>

                    <Separator className="my-6" />

                    <h3 className="text-md font-semibold mb-2 text-muted-foreground">Solicitudes de Suspensión</h3>
                     {/* Desktop Table */}
                    <div className="hidden md:block">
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
                                {suspensionRequests.length > 0 ? (
                                    suspensionRequests.map((req) => (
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
                                                <Button variant="outline" size="sm" onClick={() => handleRejectSuspension(req)} className="text-red-600 border-red-600 hover:bg-red-50 hover:text-red-700">
                                                    <X className="mr-2 h-4 w-4" /> Rechazar
                                                </Button>
                                                <Button variant="outline" size="sm" onClick={() => handleApproveSuspension(req)} className="text-green-600 border-green-600 hover:bg-green-50 hover:text-green-700">
                                                    <Check className="mr-2 h-4 w-4" /> Aprobar
                                                </Button>
                                            </TableCell>
                                        </TableRow>
                                    ))
                                ) : (
                                    <TableRow>
                                        <TableCell colSpan={4} className="h-24 text-center">
                                            No hay solicitudes de suspensión pendientes.
                                        </TableCell>
                                    </TableRow>
                                )}
                            </TableBody>
                        </Table>
                    </div>
                     {/* Mobile Card List */}
                    <div className="md:hidden space-y-4">
                         {suspensionRequests.length > 0 ? (
                            suspensionRequests.map((req) => (
                                <Card key={req.uniqueId}>
                                    <CardHeader className="pb-4">
                                        <CardTitle className="text-base">Solicitud de Suspensión</CardTitle>
                                        <CardDescription>OT: {req.otId} - {req.taskName}</CardDescription>
                                    </CardHeader>
                                    <CardContent className="space-y-2 text-sm">
                                        <p><span className="font-semibold">Operario:</span> {getUserName(req.userId)}</p>
                                        <p><span className="font-semibold">Hora:</span> {new Date(req.requestTime).toLocaleTimeString('es-AR')}</p>
                                    </CardContent>
                                    <CardFooter className="flex gap-2">
                                        <Button variant="outline" size="sm" onClick={() => handleRejectSuspension(req)} className="w-full text-red-600 border-red-600 hover:bg-red-50 hover:text-red-700">
                                            <X className="mr-2 h-4 w-4" /> Rechazar
                                        </Button>
                                        <Button variant="outline" size="sm" onClick={() => handleApproveSuspension(req)} className="w-full text-green-600 border-green-600 hover:bg-green-50 hover:text-green-700">
                                            <Check className="mr-2 h-4 w-4" /> Aprobar
                                        </Button>
                                    </CardFooter>
                                </Card>
                            ))
                         ) : <p className="text-sm text-muted-foreground text-center py-4">No hay solicitudes de suspensión pendientes.</p>}
                    </div>
                </CardContent>
            </Card>

            <Separator />
            
            <Card>
                <CardHeader>
                    <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
                        <div>
                            <CardTitle className="flex items-center gap-2"><History /> Historial de Autorizaciones</CardTitle>
                            <CardDescription>
                                Registro de todas las solicitudes procesadas.
                            </CardDescription>
                        </div>
                         <div className="flex flex-col sm:flex-row gap-2 w-full sm:w-auto">
                            <Select value={filterType} onValueChange={(v) => { setFilterType(v as any); setCurrentPage(1); }}>
                                <SelectTrigger className="w-full sm:w-[180px]">
                                    <SelectValue placeholder="Filtrar por tipo" />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="all">Todos los Tipos</SelectItem>
                                    <SelectItem value="suspension">Suspensión</SelectItem>
                                    <SelectItem value="collaboration">Colaboración</SelectItem>
                                </SelectContent>
                            </Select>
                            <Select value={filterStatus} onValueChange={(v) => { setFilterStatus(v as any); setCurrentPage(1); }}>
                                <SelectTrigger className="w-full sm:w-[180px]">
                                    <SelectValue placeholder="Filtrar por estado" />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="all">Todos los Estados</SelectItem>
                                    <SelectItem value="Aprobada">Aprobada</SelectItem>
                                    <SelectItem value="Rechazada">Rechazada</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>
                    </div>
                </CardHeader>
                <CardContent>
                    {/* Desktop Table */}
                    <div className="hidden md:block">
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead>Fecha y Hora</TableHead>
                                    <TableHead>Tipo</TableHead>
                                    <TableHead>Detalle</TableHead>
                                    <TableHead>Estado</TableHead>
                                    <TableHead>Gestionado por</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {paginatedHistory.length === 0 ? (
                                    <TableRow>
                                        <TableCell colSpan={5} className="h-24 text-center">
                                            No hay registros que coincidan con los filtros seleccionados.
                                        </TableCell>
                                    </TableRow>
                                ) : (
                                    paginatedHistory.map((rec) => (
                                        <TableRow key={rec.id}>
                                            <TableCell>{new Date(rec.processedAt).toLocaleString('es-AR')}</TableCell>
                                            {rec.type === 'collaboration' ? (
                                                <>
                                                    <TableCell><Badge variant="outline" className="border-blue-500 text-blue-600 flex items-center gap-1 w-fit"><Users className="h-3 w-3" /> Colaboración</Badge></TableCell>
                                                    <TableCell>
                                                        Líder: {getUserName(rec.leaderUserId)}<br/>
                                                        Colab: {getUserName(rec.collaboratorUserId)}<br/>
                                                        <span className="text-xs text-muted-foreground">{rec.otId} - {rec.taskName}</span>
                                                    </TableCell>
                                                </>
                                            ) : (
                                                <>
                                                    <TableCell><Badge variant="outline">Suspensión</Badge></TableCell>
                                                    <TableCell>
                                                        Operario: {getUserName(rec.userId)}<br/>
                                                        <span className="text-xs text-muted-foreground">{rec.otId} - {rec.taskName}</span>
                                                    </TableCell>
                                                </>
                                            )}
                                            <TableCell><Badge variant={rec.status === 'Aprobada' ? 'default' : 'destructive'} className={cn('text-white', rec.status === 'Aprobada' ? 'bg-green-600 hover:bg-green-600' : 'bg-red-600 hover:bg-red-600')}>{rec.status}</Badge></TableCell>
                                            <TableCell>{getUserName(rec.processedBy)}</TableCell>
                                        </TableRow>
                                    ))
                                )}
                            </TableBody>
                        </Table>
                    </div>
                    {/* Mobile Card List */}
                     <div className="md:hidden space-y-4">
                        {paginatedHistory.length === 0 ? (
                            <p className="text-sm text-muted-foreground text-center py-4">No hay registros que coincidan con los filtros.</p>
                        ) : (
                            paginatedHistory.map((rec) => (
                                <Card key={rec.id}>
                                    <CardHeader className="flex flex-row items-center justify-between pb-2">
                                        {rec.type === 'collaboration' ? (
                                            <CardTitle className="text-base flex items-center gap-2"><Users className="h-4 w-4 text-blue-600" /> Colaboración</CardTitle>
                                        ) : (
                                            <CardTitle className="text-base">Suspensión</CardTitle>
                                        )}
                                        <Badge variant={rec.status === 'Aprobada' ? 'default' : 'destructive'} className={cn('text-white', rec.status === 'Aprobada' ? 'bg-green-600 hover:bg-green-600' : 'bg-red-600 hover:bg-red-600')}>{rec.status}</Badge>
                                    </CardHeader>
                                    <CardContent className="space-y-2 text-sm">
                                        {rec.type === 'collaboration' ? (
                                            <div>
                                                <p><span className="font-semibold">Líder:</span> {getUserName(rec.leaderUserId)}</p>
                                                <p><span className="font-semibold">Colab:</span> {getUserName(rec.collaboratorUserId)}</p>
                                                <p className="text-xs text-muted-foreground">{rec.otId} - {rec.taskName}</p>
                                            </div>
                                        ) : (
                                            <div>
                                                <p><span className="font-semibold">Operario:</span> {getUserName(rec.userId)}</p>
                                                <p className="text-xs text-muted-foreground">{rec.otId} - {rec.taskName}</p>
                                            </div>
                                        )}
                                        <Separator/>
                                        <p><span className="font-semibold">Gestionado por:</span> {getUserName(rec.processedBy)}</p>
                                        <p className="text-xs text-muted-foreground">{new Date(rec.processedAt).toLocaleString('es-AR')}</p>
                                    </CardContent>
                                </Card>
                            ))
                        )}
                     </div>
                </CardContent>
                {totalPages > 1 && (
                    <CardFooter className="flex items-center justify-end space-x-2 py-4 border-t">
                        <Button
                            variant="outline"
                            size="sm"
                            onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
                            disabled={currentPage === 1}
                        >
                            Anterior
                        </Button>
                        <span className="text-sm text-muted-foreground">
                            Página {currentPage} de {totalPages}
                        </span>
                        <Button
                            variant="outline"
                            size="sm"
                            onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))}
                            disabled={currentPage === totalPages}
                        >
                            Siguiente
                        </Button>
                    </CardFooter>
                )}
            </Card>
        </div>
    );
}
