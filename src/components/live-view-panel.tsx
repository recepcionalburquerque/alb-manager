
'use client';

import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Button } from '@/components/ui/button';
import { Building, Briefcase, User, Search, Users } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { formatHoursAndMinutes } from '@/lib/utils';
import { availableTasks } from '@/lib/constants';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogTrigger } from '@/components/ui/dialog';
import { initialUsers } from '@/lib/mock-data';
import type { CurrentTaskInfo } from '@/app/dashboard/tasks/page';
import { LiveTaskTimer } from '@/components/live-task-timer';

// --- START: MOCK DATA (re-using some logic from other pages for consistency) ---
const users = initialUsers;

// --- END: MOCK DATA ---

const getStatusColor = (status: string) => {
    switch (status) {
        case 'En Proceso': return "bg-blue-500 text-white hover:bg-blue-500";
        case 'Pausada': return "bg-orange-500 text-white hover:bg-orange-500";
        case 'En Almuerzo': return "bg-yellow-400 text-black hover:bg-yellow-400";
        case 'Suspendida': return "bg-purple-500 text-white hover:bg-purple-500";
        case 'Finalizado': return "bg-green-700 text-white hover:bg-green-700";
        case 'Ingresado': return "bg-gray-700 text-white hover:bg-gray-700";
        default: return "bg-gray-400";
    }
};

type LiveViewFilter = 'general' | 'sector' | 'ot' | 'usuario';

const CURRENT_TASKS_KEY = 'current_tasks_map'; 
const SUSPENDED_TASKS_KEY = 'suspended_tasks_data';

type AggregatedTask = CurrentTaskInfo & { 
    userName: string, 
    taskName: string, 
    clientName: string, 
    sector: string 
};


const LiveTaskCard = ({ task }: { task: AggregatedTask }) => {
    return (
        <Card key={task.userId} className="flex flex-col justify-between">
            <CardHeader className="flex flex-row items-center gap-4 pb-2">
                <Avatar>
                    <AvatarImage src={`https://i.pravatar.cc/40?u=${task.userId}`} data-ai-hint="user avatar" />
                    <AvatarFallback>{task.userName.substring(0, 2)}</AvatarFallback>
                </Avatar>
                <div>
                    <p className="font-semibold">{task.userName}</p>
                    <p className="text-xs text-muted-foreground">{task.details.id} - {task.clientName}</p>
                </div>
            </CardHeader>
            <CardContent className="space-y-2">
                    <p className="font-medium">{task.taskName}</p>
                    <div className="flex items-center justify-between text-sm">
                        <Badge variant="default" className={getStatusColor(task.status)}>{task.status}</Badge>
                        <div className="text-right">
                           <LiveTaskTimer startTime={task.startTime} status={task.status}/>
                           <div className="text-xs text-muted-foreground font-mono">
                               Sugerido: {formatHoursAndMinutes(task.suggestedTime)}
                           </div>
                        </div>
                    </div>
            </CardContent>
        </Card>
    )
}

export function LiveViewPanel() {
    const [liveTasks, setLiveTasks] = useState<AggregatedTask[]>([]);
    const [filter, setFilter] = useState<LiveViewFilter>('general');
    const [liveSearchQuery, setLiveSearchQuery] = useState('');

    useEffect(() => {
        function loadData() {
            try {
                // Combine current and suspended tasks for a complete live view
                const allLiveTasks: AggregatedTask[] = [];

                // Load Current (active) Tasks
                const storedLiveTasksMap = localStorage.getItem(CURRENT_TASKS_KEY);
                if (storedLiveTasksMap) {
                    const liveTasksMap: Record<string, CurrentTaskInfo> = JSON.parse(storedLiveTasksMap);
                    Object.values(liveTasksMap).forEach(taskInfo => {
                        const user = users.find(u => u.id === taskInfo.userId) || users[1];
                        const taskDef = availableTasks.find(t => t.id === taskInfo.details.task);
                        const taskLabel = taskDef?.label || 'Tarea no definida';
                        const sector = taskLabel.includes('Bobinado') || taskLabel.includes('Cortado') ? 'Bobinado' : 'Mecánica';
                        
                        allLiveTasks.push({
                            ...taskInfo,
                            userName: user.name,
                            clientName: taskInfo.details.cliente || 'N/A',
                            taskName: taskLabel,
                            sector: sector,
                        });
                    });
                }
                
                // Load Suspended Tasks
                const storedSuspendedTasks = localStorage.getItem(SUSPENDED_TASKS_KEY);
                 if (storedSuspendedTasks) {
                     const suspendedTasks: (CurrentTaskInfo & {taskName: string})[] = JSON.parse(storedSuspendedTasks);
                     suspendedTasks.forEach(taskInfo => {
                        const user = users.find(u => u.id === taskInfo.userId) || users[1];
                        const sector = taskInfo.taskName.includes('Bobinado') || taskInfo.taskName.includes('Cortado') ? 'Bobinado' : 'Mecánica';

                         allLiveTasks.push({
                            ...taskInfo,
                            status: 'Suspendida', // Override status
                            userName: user.name,
                            clientName: taskInfo.details.cliente || 'N/A',
                            taskName: taskInfo.taskName,
                            sector: sector,
                         });
                     });
                }

                setLiveTasks(allLiveTasks);

            } catch (error) {
                console.error("Failed to access localStorage:", error);
                setLiveTasks([]);
            }
        }

        loadData();
        const interval = setInterval(loadData, 2000); 

        return () => clearInterval(interval);

    }, []);

    const filteredLiveTasks = liveTasks.filter(task => {
        if (!liveSearchQuery) return true;
        const query = liveSearchQuery.toLowerCase();
        return (
            task.details.id.toLowerCase().includes(query) ||
            task.userName.toLowerCase().includes(query) ||
            task.clientName?.toLowerCase().includes(query)
        );
    });

    const renderLiveView = () => {
        const currentLiveTasks = filteredLiveTasks;
        switch (filter) {
            case 'sector': {
                const tasksBySector: Record<string, typeof currentLiveTasks> = currentLiveTasks.reduce((acc, task) => {
                    (acc[task.sector] = acc[task.sector] || []).push(task);
                    return acc;
                }, {});
                return (
                     <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                        {Object.entries(tasksBySector).map(([sector, tasks]) => (
                            <Dialog key={sector}>
                                <DialogTrigger asChild>
                                    <div className="cursor-pointer">
                                        <h3 className="text-lg font-semibold mb-3 hover:text-primary">{sector}</h3>
                                        <div className="space-y-4 pointer-events-none">
                                            {tasks.slice(0, 3).map(task => <LiveTaskCard key={`${task.userId}-${task.details.id}`} task={task} />)}
                                            {tasks.length > 3 && <Card className="p-4 text-center text-sm text-muted-foreground">Y {tasks.length - 3} más...</Card>}
                                        </div>
                                    </div>
                                </DialogTrigger>
                                <DialogContent>
                                    <DialogHeader>
                                        <DialogTitle>Tareas Activas en {sector}</DialogTitle>
                                    </DialogHeader>
                                    <div className="space-y-4 max-h-[60vh] overflow-y-auto">
                                        {tasks.map(task => (
                                            <LiveTaskCard key={`${task.userId}-${task.details.id}-modal`} task={task} />
                                        ))}
                                    </div>
                                </DialogContent>
                            </Dialog>
                        ))}
                    </div>
                );
            }
            case 'ot': {
                const tasksByOt: Record<string, typeof currentLiveTasks> = currentLiveTasks.reduce((acc, task) => {
                    (acc[task.details.id] = acc[task.details.id] || []).push(task);
                    return acc;
                }, {});
                return (
                     <div className="space-y-6">
                        {Object.entries(tasksByOt).map(([otNumber, tasks]) => {
                            const clientName = tasks[0]?.clientName || '';
                            return (
                                <Dialog key={otNumber}>
                                    <DialogTrigger asChild>
                                        <div className="cursor-pointer">
                                            <h3 className="text-lg font-semibold mb-3 font-mono hover:text-primary">{otNumber} <span className="text-sm font-sans font-normal text-muted-foreground">({clientName})</span></h3>
                                             <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 pointer-events-none">
                                                {tasks.map(task => <LiveTaskCard key={`${task.userId}-${task.details.id}-${task.taskName}`} task={task} />)}
                                            </div>
                                        </div>
                                    </DialogTrigger>
                                    <DialogContent>
                                         <DialogHeader>
                                            <DialogTitle>Tareas Activas en {otNumber}</DialogTitle>
                                            <DialogDescription>{clientName}</DialogDescription>
                                        </DialogHeader>
                                        <div className="space-y-4 max-h-[60vh] overflow-y-auto">
                                            {tasks.map(task => (
                                                 <LiveTaskCard key={`${task.userId}-${task.details.id}-${task.taskName}-modal`} task={task} />
                                            ))}
                                        </div>
                                    </DialogContent>
                                </Dialog>
                            )
                        })}
                    </div>
                );
            }
            case 'usuario': {
                 const tasksByUser: Record<string, typeof currentLiveTasks> = currentLiveTasks.reduce((acc, task) => {
                    (acc[task.userName] = acc[task.userName] || []).push(task);
                    return acc;
                }, {});
                 return (
                     <div className="space-y-6">
                        {Object.entries(tasksByUser).map(([userName, tasks]) => (
                            <div key={userName}>
                                <h3 className="text-lg font-semibold mb-3">{userName}</h3>
                                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                                    {tasks.map(task => <LiveTaskCard key={`${task.userId}-${task.details.id}`} task={task} />)}
                                </div>
                            </div>
                        ))}
                    </div>
                );
            }
            case 'general':
            default:
                if (currentLiveTasks.length === 0 && liveSearchQuery === '') {
                    return (
                        <div className="text-center text-muted-foreground py-10">
                            <p>No hay tareas activas o suspendidas.</p>
                        </div>
                    );
                }
                 if (currentLiveTasks.length === 0 && liveSearchQuery !== '') {
                    return (
                        <div className="text-center text-muted-foreground py-10">
                            <p>No se encontraron tareas con el criterio de búsqueda.</p>
                        </div>
                    );
                }

                const operatorCount = users.filter(u => u.role === 'Operario').length;
                const activeOperatorIds = new Set(currentLiveTasks.map(t => t.userId));
                const inactiveOperators = operatorCount - activeOperatorIds.size;
                
                return (
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                        {currentLiveTasks.map(task => <LiveTaskCard key={`${task.userId}-${task.details.id}`} task={task} />)}
                        
                        {inactiveOperators > 0 && (
                             <Card className="border-dashed flex items-center justify-center">
                                <div className="text-center text-muted-foreground">
                                    <Users className="mx-auto h-8 w-8 mb-2" />
                                    <p>{inactiveOperators} operarios inactivos.</p>
                                </div>
                            </Card>
                        )}
                    </div>
                );
        }
    };

    return (
        <Card>
            <CardHeader>
                <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
                    <div>
                        <CardTitle>Plano en Vivo de la Empresa</CardTitle>
                        <CardDescription>Estado actual de los operarios y tareas en curso.</CardDescription>
                    </div>
                    <div className="flex flex-col sm:flex-row gap-2">
                        <div className="relative">
                            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                            <Input
                                type="search"
                                placeholder="Buscar OT, operario, cliente..."
                                className="pl-8 sm:w-[300px]"
                                value={liveSearchQuery}
                                onChange={(e) => setLiveSearchQuery(e.target.value)}
                            />
                        </div>
                        <Select onValueChange={(value) => setFilter(value as LiveViewFilter)} defaultValue="general">
                            <SelectTrigger className="w-full md:w-[200px]">
                                <SelectValue placeholder="Filtrar vista..." />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="general"><Building className="inline h-4 w-4 mr-2"/>Vista General</SelectItem>
                                <SelectItem value="sector"><Briefcase className="inline h-4 w-4 mr-2"/>Por Sector</SelectItem>
                                <SelectItem value="ot"><Briefcase className="inline h-4 w-4 mr-2"/>Por OT</SelectItem>
                                <SelectItem value="usuario"><User className="inline h-4 w-4 mr-2"/>Por Usuario</SelectItem>
                            </SelectContent>
                        </Select>
                    </div>
                </div>
            </CardHeader>
            <CardContent>
                {renderLiveView()}
            </CardContent>
        </Card>
    );
}
