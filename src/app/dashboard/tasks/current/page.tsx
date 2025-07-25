
'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { TaskTracker } from "@/components/task-tracker";
import { availableTasks, VARNISH_SESSION_TASK_ID } from '@/lib/constants';
import { useToast } from '@/hooks/use-toast';
import type { TaskStatus } from '@/components/task-tracker';
import type { OT, Priority } from '../../ots/page';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { useRouter } from 'next/navigation';
import type { AuthorizationRequest } from '../../authorizations/page';
import { useTabSession } from '@/hooks/use-tab-session';
import { AlertCircle, Timer } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { formatHoursAndMinutes } from '@/lib/utils';
import { userDatabase } from '@/lib/mock-data';


interface LoggedInUser {
    id: string;
    name: string;
    role: string;
}

export interface OTDetails extends OT {
  task: string;
}

export type CompletedTaskStatus = 'Finalizada' | 'Transferida' | 'Recibida';

export interface CurrentTaskInfo {
  details: OTDetails;
  suggestedTime: number | null; // in hours
  userId: string;
  status: TaskStatus;
  
  // New timestamp-based fields
  startTime: number; // The very first time the task was started
  lastStartTime: number | null; // Timestamp of the last resume action
  accumulatedTime: number; // Total time in seconds accrued during 'En Proceso' states

  uniqueId?: string; 
  requestTime?: number; 
  completionStatus?: CompletedTaskStatus;
  transferId?: string;
  transferInfo?: {
    fromUserId?: string;
    toUserId?: string;
  }
  elapsedTime?: number; 
  originalSuggestedTime?: number | null; 
  notes?: string;

  // Sync fields
  lastHeartbeat?: number;
  activeTabId?: string;
}

export interface CompletedTask extends CurrentTaskInfo {
    actualTime: number; // in seconds
    date: string;
    userId: string;
    taskName: string;
    completionTimestamp: number;
}

const OT_STORAGE_KEY = 'ots_data';
const CURRENT_TASKS_KEY = 'current_tasks_map'; 
const COMPLETED_TASKS_KEY = 'completed_tasks_data';
const SUSPENDED_TASKS_KEY = 'suspended_tasks_data';
const PENDING_AUTHORIZATIONS_KEY = 'pending_authorizations_data';

const getPriorityColor = (priority?: Priority) => {
    switch (priority) {
        case 'Urgente': return "bg-red-500 text-white hover:bg-red-500";
        case 'Alto': return "bg-yellow-500 text-white hover:bg-yellow-500";
        case 'Normal': return "bg-gray-500 text-white hover:bg-gray-500";
        default: return "bg-gray-400";
    }
};


export default function CurrentTaskPage() {
    const [currentTaskInfo, setCurrentTaskInfo] = useState<CurrentTaskInfo | null>(null);
    const { user: currentUser } = useTabSession();
    const { toast } = useToast();
    const router = useRouter();
    const [rejectionCountdown, setRejectionCountdown] = useState<number | null>(null);
    const countdownIntervalRef = useRef<NodeJS.Timeout | null>(null);
    const prevStatusRef = useRef<TaskStatus | undefined>();

    useEffect(() => {
        if (currentTaskInfo) {
            prevStatusRef.current = currentTaskInfo.status;
        }
    }, [currentTaskInfo]);


    const loadTask = useCallback(() => {
        if (!currentUser) {
            setCurrentTaskInfo(null);
            return;
        }
        try {
            const allTasksStr = localStorage.getItem(CURRENT_TASKS_KEY);
            const allTasksMap = allTasksStr ? JSON.parse(allTasksStr) : {};
            const taskFromStorage = allTasksMap[currentUser.id];
            
            if (taskFromStorage && taskFromStorage.details.task === VARNISH_SESSION_TASK_ID) {
                router.replace('/dashboard/tasks/current/varnish-session');
                return;
            }

            if (taskFromStorage) {
                if(prevStatusRef.current === 'Esperando Autorización' && taskFromStorage.status !== 'Esperando Autorización') {
                    setRejectionCountdown(10);
                } else {
                    setCurrentTaskInfo(taskFromStorage);
                }
            } else {
                if(prevStatusRef.current === 'Esperando Autorización') {
                     toast({ title: "Solicitud Aprobada", description: "Su tarea ha sido suspendida por el coordinador." });
                     setCurrentTaskInfo(null);
                } else {
                    setCurrentTaskInfo(null);
                }
            }

        } catch (error) {
            console.error("Failed to load data from localStorage:", error);
        }
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [currentUser, router]);

    useEffect(() => {
        if (rejectionCountdown !== null && rejectionCountdown > 0) {
            countdownIntervalRef.current = setInterval(() => {
                setRejectionCountdown(prev => (prev !== null ? prev - 1 : null));
            }, 1000);
        } else if (rejectionCountdown === 0) {
            if (countdownIntervalRef.current) clearInterval(countdownIntervalRef.current);
            setRejectionCountdown(null);

            const allTasksStr = localStorage.getItem(CURRENT_TASKS_KEY);
            const allTasksMap = allTasksStr ? JSON.parse(allTasksStr) : {};
            if(currentUser) {
                const taskFromStorage = allTasksMap[currentUser.id];
                 if (taskFromStorage) {
                    // Force a resume by setting lastStartTime
                    const updatedTask = {
                        ...taskFromStorage,
                        lastStartTime: Date.now(),
                        status: 'En Proceso' as TaskStatus,
                    };
                    allTasksMap[currentUser.id] = updatedTask;
                    localStorage.setItem(CURRENT_TASKS_KEY, JSON.stringify(allTasksMap));
                    
                    // Reset prevStatusRef to prevent re-triggering the countdown logic
                    prevStatusRef.current = 'En Proceso'; 
                    
                    setCurrentTaskInfo(updatedTask);
                    window.dispatchEvent(new StorageEvent('storage', { key: CURRENT_TASKS_KEY }));
                }
            }
        }

        return () => {
            if (countdownIntervalRef.current) clearInterval(countdownIntervalRef.current);
        };
    }, [rejectionCountdown, currentUser]);
    
    useEffect(() => {
        loadTask();

        const handleStorageChange = (e: StorageEvent) => {
            if (e.key === CURRENT_TASKS_KEY || e.key === PENDING_AUTHORIZATIONS_KEY || !e.key) {
                loadTask();
            }
        };

        window.addEventListener('storage', handleStorageChange);

        return () => {
            window.removeEventListener('storage', handleStorageChange);
        };
    }, [loadTask]);


    const updateCurrentTaskStatus = (updatedTask: CurrentTaskInfo) => {
        if (currentUser) {
          setCurrentTaskInfo(updatedTask);
          try {
                const allTasksStr = localStorage.getItem(CURRENT_TASKS_KEY);
                const allTasksMap = allTasksStr ? JSON.parse(allTasksStr) : {};
                allTasksMap[currentUser.id] = updatedTask;
                localStorage.setItem(CURRENT_TASKS_KEY, JSON.stringify(allTasksMap));
                window.dispatchEvent(new StorageEvent('storage', { key: CURRENT_TASKS_KEY }));
            } catch (error) {
                console.error("Failed to update task status in localStorage:", error);
            }
        }
    };


    const handleFinishTask = (finalTime: number, notes: string) => {
        if (currentTaskInfo && currentUser) {
          const newCompletedTask: CompletedTask = {
            ...currentTaskInfo,
            actualTime: finalTime,
            date: new Date().toLocaleDateString('es-AR'),
            userId: currentUser.id,
            taskName: availableTasks.find(t => t.id === currentTaskInfo.details.task)?.label || 'N/A',
            completionStatus: currentTaskInfo.completionStatus || 'Finalizada',
            completionTimestamp: Date.now(),
            notes,
          };
          
          try {
                const storedCompleted = localStorage.getItem(COMPLETED_TASKS_KEY);
                const completedTasks: CompletedTask[] = storedCompleted ? JSON.parse(storedCompleted) : [];
                localStorage.setItem(COMPLETED_TASKS_KEY, JSON.stringify([newCompletedTask, ...completedTasks]));
                
                const allTasksStr = localStorage.getItem(CURRENT_TASKS_KEY);
                const allTasksMap = allTasksStr ? JSON.parse(allTasksStr) : {};
                delete allTasksMap[currentUser.id];

                 if (Object.keys(allTasksMap).length > 0) {
                    localStorage.setItem(CURRENT_TASKS_KEY, JSON.stringify(allTasksMap));
                } else {
                    localStorage.removeItem(CURRENT_TASKS_KEY);
                }

                // Update OT status
                const storedOts = localStorage.getItem(OT_STORAGE_KEY);
                const ots: OT[] = storedOts ? JSON.parse(storedOts) : [];
                const otIndex = ots.findIndex(ot => ot.id === newCompletedTask.details.id);
                if (otIndex !== -1) {
                    const ot = ots[otIndex];
                    const tasksForOt = [newCompletedTask, ...completedTasks].filter(t => t.details.id === ot.id);
                    if (ot.tasks && tasksForOt.length === ot.tasks.length) {
                        ots[otIndex].status = 'Finalizado';
                        localStorage.setItem(OT_STORAGE_KEY, JSON.stringify(ots));
                        window.dispatchEvent(new StorageEvent('storage', { key: OT_STORAGE_KEY }));
                    }
                }
                
                setCurrentTaskInfo(null);
                window.dispatchEvent(new StorageEvent('storage', { key: CURRENT_TASKS_KEY, newValue: null }));
                window.dispatchEvent(new StorageEvent('storage', { key: COMPLETED_TASKS_KEY }));
          } catch(e) {
              console.error(e)
          }
        }
    };

    const handleSuspendTask = (reason: string, finalTime: number) => {
        if (!currentTaskInfo || !currentUser) return;

        const suspendedTask = {
            ...currentTaskInfo,
            suspensionReason: reason,
            elapsedTime: finalTime,
            status: 'Suspendida' as TaskStatus,
            taskName: availableTasks.find(t => t.id === currentTaskInfo.details.task)?.label || 'N/A',
            uniqueId: `${currentTaskInfo.details.id}-${currentTaskInfo.details.task}-${Date.now()}`,
            suspensionTimestamp: Date.now(),
        };

        try {
            const storedSuspended = localStorage.getItem(SUSPENDED_TASKS_KEY);
            const suspendedTasks = storedSuspended ? JSON.parse(storedSuspended) : [];
            localStorage.setItem(SUSPENDED_TASKS_KEY, JSON.stringify([suspendedTask, ...suspendedTasks]));

            const allTasksStr = localStorage.getItem(CURRENT_TASKS_KEY);
            const allTasksMap = allTasksStr ? JSON.parse(allTasksStr) : {};
            delete allTasksMap[currentUser.id];
            if (Object.keys(allTasksMap).length > 0) {
                localStorage.setItem(CURRENT_TASKS_KEY, JSON.stringify(allTasksMap));
            } else {
                localStorage.removeItem(CURRENT_TASKS_KEY);
            }
            setCurrentTaskInfo(null);
            window.dispatchEvent(new StorageEvent('storage', { key: CURRENT_TASKS_KEY, newValue: null }));
            window.dispatchEvent(new StorageEvent('storage', { key: SUSPENDED_TASKS_KEY }));
        } catch(e) {
            console.error(e)
        }
        
        toast({
            title: "Tarea Suspendida",
            description: "La tarea ha sido movida a la lista de tareas suspendidas."
        });
    };

     const handleRequestSuspension = (reason: string, finalTime: number) => {
        if (!currentTaskInfo || !currentUser) return;

        const uniqueId = `${currentTaskInfo.details.id}-${currentTaskInfo.details.task}-${Date.now()}`;
        const requestTime = Date.now();

        const authRequest: AuthorizationRequest = {
            ...currentTaskInfo,
            status: 'Esperando Autorización',
            elapsedTime: finalTime,
            taskName: availableTasks.find(t => t.id === currentTaskInfo.details.task)?.label || 'N/A',
            uniqueId: uniqueId,
            requestTime: requestTime,
            suspensionReason: reason,
        };
        
        try {
            const storedAuths = localStorage.getItem(PENDING_AUTHORIZATIONS_KEY);
            const auths = storedAuths ? JSON.parse(storedAuths) : [];
            localStorage.setItem(PENDING_AUTHORIZATIONS_KEY, JSON.stringify([...auths, authRequest]));
            
            toast({
                title: "Solicitud Enviada",
                description: "Se ha enviado la solicitud de suspensión al coordinador."
            });
            window.dispatchEvent(new StorageEvent('storage', { key: PENDING_AUTHORIZATIONS_KEY }));

        } catch (e) {
            console.error(e)
        }
    }


    const getDisplayRpm = (details: Partial<OTDetails>) => {
        if (details.rpm === 'Otras' && details.customRpm) {
          return `${details.customRpm} RPM`;
        }
        return details.rpm ? `${details.rpm} RPM` : '';
    }

    const selectedTaskLabel = availableTasks.find(t => t.id === currentTaskInfo?.details.task)?.label || '';

    const fromUserName = currentTaskInfo?.transferInfo?.fromUserId 
        ? userDatabase.users.find(u => u.id === currentTaskInfo.transferInfo.fromUserId)?.name || 'N/A'
        : 'N/A';

    if (!currentTaskInfo) {
        return (
            <div className="flex flex-col items-center justify-center h-full text-center">
                <h1 className="text-2xl font-bold mb-2">No hay tareas en curso</h1>
                <p className="text-muted-foreground mb-4">
                    Cuando inicies una tarea, aparecerá aquí para que puedas seguir su progreso.
                </p>
                 <div className="flex gap-4">
                    <Button asChild>
                        <Link href="/dashboard/tasks">Iniciar una Nueva Tarea</Link>
                    </Button>
                    <Button asChild variant="outline">
                        <Link href="/dashboard/tasks/assigned">Ver Tareas Asignadas</Link>
                    </Button>
                </div>
            </div>
        )
    }

    if (rejectionCountdown !== null) {
        return (
            <div className="relative h-full flex items-center justify-center">
                <div className="absolute inset-0 bg-background/80 backdrop-blur-sm z-10" />
                 <Card className="z-20 w-full max-w-md text-center border-destructive">
                    <CardHeader>
                        <AlertCircle className="mx-auto h-16 w-16 text-destructive" />
                        <CardTitle className="text-destructive">Solicitud Rechazada</CardTitle>
                        <CardDescription>
                            Su solicitud de suspensión ha sido rechazada por el coordinador.
                        </CardDescription>
                    </CardHeader>
                    <CardContent>
                        <p className="text-muted-foreground">La tarea se reanudará automáticamente en:</p>
                        <div className="text-6xl font-bold font-mono text-destructive my-4">
                            {rejectionCountdown}
                        </div>
                        <Timer className="mx-auto h-8 w-8 animate-spin" />
                    </CardContent>
                </Card>
            </div>
        );
    }
    
    return (
        <div className="space-y-8">
            <div>
                <h1 className="text-3xl font-headline font-bold">Tarea en Curso</h1>
                <p className="text-muted-foreground">
                    Actualmente trabajando en {selectedTaskLabel}.
                </p>
            </div>
            <Card className='mb-4'>
                <CardHeader>
                    <div className="flex justify-between items-start">
                        <div>
                            <CardTitle>Detalles de la OT: {currentTaskInfo.details.id} - {currentTaskInfo.details.cliente}</CardTitle>
                            <CardDescription>{currentTaskInfo.details.power} / {getDisplayRpm(currentTaskInfo.details)} / {currentTaskInfo.details.tension}</CardDescription>
                             {currentTaskInfo.completionStatus === 'Recibida' && currentTaskInfo.elapsedTime && (
                                <p className="text-sm text-blue-600 mt-2">
                                    (-{formatHoursAndMinutes(currentTaskInfo.elapsedTime / 3600)} de {fromUserName})
                                </p>
                            )}
                        </div>
                        <Badge className={getPriorityColor(currentTaskInfo.details.prioridad)}>{currentTaskInfo.details.prioridad || 'Normal'}</Badge>
                    </div>
                </CardHeader>
            </Card>
            <TaskTracker
                key={`${currentTaskInfo.details.id}-${currentTaskInfo.details.task}-${currentTaskInfo.startTime}`}
                taskInfo={currentTaskInfo}
                taskName={selectedTaskLabel}
                suggestedTime={currentTaskInfo.suggestedTime}
                onFinishTask={handleFinishTask}
                onSuspendTask={handleSuspendTask}
                onRequestSuspension={handleRequestSuspension}
                onStatusChange={updateCurrentTaskStatus}
            />
        </div>
    );
}
