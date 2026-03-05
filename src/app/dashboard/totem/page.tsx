// src/app/dashboard/totem/page.tsx
'use client';

import { useState, useEffect, useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Loader2, LogOut, Clock, User as UserIcon } from 'lucide-react';
import { db } from '@/lib/firebase';
import { collection, query, onSnapshot, where } from 'firebase/firestore';
import { userDatabase } from '@/lib/mock-data';
import { LiveTaskTimer } from '@/components/live-task-timer';
import { PriorityIcon } from '@/components/priority-icon';
import { availableTasks, VARNISH_SESSION_TASK_ID } from '@/lib/constants';
import { cn, formatHoursAndMinutes } from '@/lib/utils';
import { useTabSession } from '@/hooks/use-tab-session';
import type { CurrentTaskInfo, OT, User } from '@/lib/types';
import { Button } from '@/components/ui/button';

const getStatusColor = (status: string) => {
    switch (status) {
        case 'En Proceso': return "bg-blue-500 text-white";
        case 'Pausada': return "bg-orange-500 text-white";
        case 'En Almuerzo': return "bg-yellow-400 text-black";
        case 'Esperando Autorización': return "bg-yellow-600 text-white";
        default: return "bg-gray-400";
    }
};

export default function TotemKioskPage() {
    const { logout } = useTabSession();
    const [liveTasks, setLiveTasks] = useState<CurrentTaskInfo[]>([]);
    const [ots, setOts] = useState<OT[]>([]);
    const [isLoading, setIsLoading] = useState(true);

    // Filter operators visible in totem
    const operators = useMemo(() => {
        return userDatabase.users.filter(u => u.role === 'Operario' && u.visibleEnTotem);
    }, []);

    useEffect(() => {
        // We exclude "Suspendida" because in Stand-by mode at the Totem, 
        // those operators should appear as "Available" to take or resume work.
        const tasksQuery = query(
            collection(db, 'tasks'), 
            where("status", "in", ["En Proceso", "Pausada", "En Almuerzo", "Esperando Autorización"])
        );

        const tasksUnsub = onSnapshot(tasksQuery, (snapshot) => {
            setLiveTasks(snapshot.docs.map(doc => doc.data() as CurrentTaskInfo));
            setIsLoading(false);
        });

        const otsUnsub = onSnapshot(collection(db, 'ots'), (snapshot) => {
            setOts(snapshot.docs.map(doc => doc.data() as OT));
        });

        return () => {
            tasksUnsub();
            otsUnsub();
        };
    }, []);

    const aggregatedData = useMemo(() => {
        const otsMap = new Map(ots.map(ot => [ot.id, ot]));
        
        return operators.map(op => {
            const task = liveTasks.find(t => t.userId === op.id);
            if (!task) return { user: op, task: null };

            const ot = otsMap.get(task.otId);
            const isVarnish = task.details.task === VARNISH_SESSION_TASK_ID;
            const taskLabel = isVarnish 
                ? 'Sesión de Barnizado' 
                : task.taskName || availableTasks.find(t => t.id === task.details.task)?.label || 'Tarea';

            return {
                user: op,
                task: {
                    ...task,
                    displayTaskName: taskLabel,
                    client: ot?.cliente || task.details.cliente || 'N/A',
                    priority: ot?.prioridad || task.details.prioridad,
                    isVarnish
                }
            };
        });
    }, [operators, liveTasks, ots]);

    if (isLoading) {
        return (
            <div className="flex h-screen w-full items-center justify-center">
                <Loader2 className="h-12 w-12 animate-spin text-primary" />
            </div>
        );
    }

    return (
        <div className="p-6 md:p-10 space-y-8 bg-background min-h-screen flex flex-col">
            <header className="flex items-center justify-between">
                <div className="space-y-1">
                    <h1 className="text-4xl font-headline font-bold">Terminal de Taller</h1>
                    <p className="text-xl text-muted-foreground font-medium">Toque su tarjeta para registrar actividad</p>
                </div>
                <Button variant="ghost" size="icon" onClick={() => logout()} className="h-12 w-12">
                    <LogOut className="h-6 w-6" />
                </Button>
            </header>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6 flex-1">
                {aggregatedData.map(({ user, task }) => {
                    const fallback = user.name.substring(0, 2).toUpperCase();
                    return (
                        <Card 
                            key={user.id} 
                            className={cn(
                                "flex flex-col h-full cursor-pointer transition-all hover:ring-4 hover:ring-primary/20 hover:shadow-xl active:scale-95",
                                task ? "border-primary/50 bg-primary/[0.02]" : "border-border"
                            )}
                            onClick={() => console.log('Seleccionado:', user.name)}
                        >
                            <CardHeader className="flex flex-row items-center gap-4 pb-4">
                                <Avatar className="h-16 w-16 border-2 border-background shadow-sm">
                                    <AvatarImage src={user.avatarUrl} alt={user.name} />
                                    <AvatarFallback className="text-xl font-bold">{fallback}</AvatarFallback>
                                </Avatar>
                                <div className="space-y-1 overflow-hidden">
                                    <CardTitle className="text-xl font-bold truncate leading-tight">{user.name}</CardTitle>
                                    <Badge variant={task ? "default" : "outline"} className={cn("text-xs font-bold uppercase tracking-wider", task ? getStatusColor(task.status) : "text-muted-foreground")}>
                                        {task ? task.status : "Disponible"}
                                    </Badge>
                                </div>
                            </CardHeader>
                            
                            <CardContent className="flex-1 flex flex-col justify-center">
                                {task ? (
                                    <div className="space-y-4 animate-in fade-in slide-in-from-bottom-2 duration-300">
                                        <div className="space-y-1">
                                            <p className="text-sm font-semibold text-muted-foreground uppercase tracking-tighter">Orden / Cliente</p>
                                            <p className="text-lg font-bold truncate leading-tight">
                                                {task.isVarnish ? `Lote Barnizado (${task.varnishBatchOtIds?.length})` : `${task.otId} - ${task.client}`}
                                            </p>
                                        </div>
                                        
                                        <div className="flex justify-between items-end border-t pt-4">
                                            <div className="space-y-1">
                                                <p className="text-sm font-semibold text-muted-foreground uppercase tracking-tighter">Tarea Actual</p>
                                                <div className="flex items-center gap-2">
                                                    <p className="text-lg font-bold leading-tight">{task.displayTaskName}</p>
                                                    {!task.isVarnish && <PriorityIcon priority={task.priority} className="h-6 w-6" />}
                                                </div>
                                            </div>
                                            <div className="text-right">
                                                <div className="text-2xl font-mono font-black text-primary">
                                                    <LiveTaskTimer task={task} />
                                                </div>
                                                {task.suggestedTime && (
                                                    <p className="text-[10px] text-muted-foreground font-mono font-bold uppercase">Sug: {formatHoursAndMinutes(task.suggestedTime)}</p>
                                                )}
                                            </div>
                                        </div>
                                    </div>
                                ) : (
                                    <div className="flex flex-col items-center justify-center py-8 opacity-20 grayscale">
                                        <UserIcon className="h-16 w-16 mb-2" />
                                        <p className="text-sm font-bold uppercase tracking-widest">Disponible</p>
                                    </div>
                                )}
                            </CardContent>
                        </Card>
                    );
                })}
            </div>

            <footer className="text-center pt-6">
                <p className="text-sm text-muted-foreground font-bold uppercase tracking-widest opacity-50">ALB Manager v2.0 - Terminal de Piso</p>
            </footer>
        </div>
    );
}
