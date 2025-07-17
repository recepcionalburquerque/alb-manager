
'use client';

import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { TaskTracker } from "@/components/task-tracker";
import type { QrCodeSuccessCallback } from 'html5-qrcode';
import { availableTasks } from '@/lib/constants';
import { useToast } from '@/hooks/use-toast';
import { cn, formatHoursAndMinutes } from '@/lib/utils';
import type { TaskStatus } from '@/components/task-tracker';
import type { OT } from '../../ots/page';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { useRouter } from 'next/navigation';
import type { AuthorizationRequest } from '../../authorizations/page';

interface LoggedInUser {
    id: string;
    name: string;
    role: string;
}

export interface OTDetails extends OT {
  task: string;
}

export interface CurrentTaskInfo {
  details: OTDetails;
  suggestedTime: number | null; // in hours
  userId: string;
  startTime: number; // Timestamp of when the task started
  status: TaskStatus;
  elapsedTime?: number;
  uniqueId?: string; // Add uniqueId to track authorization requests
}

export interface CompletedTask extends CurrentTaskInfo {
    actualTime: number; // in seconds
    date: string;
    userId: string;
    taskName: string;
}

const AUTH_USER_KEY = 'authenticated_user';
const CURRENT_TASKS_KEY = 'current_tasks_map'; 
const COMPLETED_TASKS_KEY = 'completed_tasks_data';
const SUSPENDED_TASKS_KEY = 'suspended_tasks_data';
const PENDING_AUTHORIZATIONS_KEY = 'pending_authorizations_data';


export default function CurrentTaskPage() {
    const [currentTaskInfo, setCurrentTaskInfo] = useState<CurrentTaskInfo | null>(null);
    const [currentUser, setCurrentUser] = useState<LoggedInUser | null>(null);
    const { toast } = useToast();
    const router = useRouter();

    const updateCurrentTaskStatus = (status: TaskStatus) => {
        if (currentTaskInfo && currentUser) {
          const updatedTaskInfo = { ...currentTaskInfo, status };
          setCurrentTaskInfo(updatedTaskInfo);
          // Also save it to local storage to persist state changes like pause/resume
           try {
                const allTasksStr = localStorage.getItem(CURRENT_TASKS_KEY);
                const allTasksMap = allTasksStr ? JSON.parse(allTasksStr) : {};
                allTasksMap[currentUser.id] = updatedTaskInfo;
                localStorage.setItem(CURRENT_TASKS_KEY, JSON.stringify(allTasksMap));
            } catch (error) {
                console.error("Failed to update task status in localStorage:", error);
            }
        }
    };

    useEffect(() => {
        const loadTask = () => {
            try {
                const storedUser = localStorage.getItem(AUTH_USER_KEY);
                if (!storedUser) {
                    toast({ title: "No autenticado", description: "Por favor, inicie sesión.", variant: 'destructive' });
                    return;
                }
                
                const parsedUser = JSON.parse(storedUser);
                setCurrentUser(parsedUser);
                
                const allTasksStr = localStorage.getItem(CURRENT_TASKS_KEY);
                const allTasksMap = allTasksStr ? JSON.parse(allTasksStr) : {};
                const taskFromStorage = allTasksMap[parsedUser.id];

                if (taskFromStorage) {
                     // AUTOCORRECTION MECHANISM
                    if (taskFromStorage.status === 'Esperando Autorización') {
                        const pendingAuthsStr = localStorage.getItem(PENDING_AUTHORIZATIONS_KEY);
                        const pendingAuths: AuthorizationRequest[] = pendingAuthsStr ? JSON.parse(pendingAuthsStr) : [];
                        const requestStillPending = pendingAuths.some(req => req.uniqueId === taskFromStorage.uniqueId);

                        if (!requestStillPending) {
                            // The request is no longer pending, but the task is still waiting.
                            // This means it was likely rejected but the state didn't update. Force it.
                            const pauseDuration = Date.now() - (taskFromStorage.requestTime || Date.now());
                            const correctedTask = {
                                ...taskFromStorage,
                                status: 'En Proceso' as TaskStatus,
                                startTime: taskFromStorage.startTime + pauseDuration
                            };
                            allTasksMap[parsedUser.id] = correctedTask;
                            localStorage.setItem(CURRENT_TASKS_KEY, JSON.stringify(allTasksMap));
                            setCurrentTaskInfo(correctedTask);
                            toast({ title: "Solicitud Procesada", description: "Tu solicitud de suspensión fue rechazada. La tarea se ha reanudado." });
                            return; 
                        }
                    }
                    setCurrentTaskInfo(taskFromStorage);
                } else {
                    setCurrentTaskInfo(null);
                }

            } catch (error) {
                console.error("Failed to load data from localStorage:", error);
            }
        };

        loadTask(); // Initial load
        const interval = setInterval(loadTask, 2000); // Poll for changes
        return () => clearInterval(interval); // Cleanup

    }, [toast]);


    const handleFinishTask = (finalTime: number) => {
        if (currentTaskInfo && currentUser) {
          const newCompletedTask: CompletedTask = {
            ...currentTaskInfo,
            actualTime: finalTime,
            date: new Date().toLocaleDateString('es-AR'),
            userId: currentUser.id,
            taskName: availableTasks.find(t => t.id === currentTaskInfo.details.task)?.label || 'N/A'
          };
          
          try {
                const storedCompleted = localStorage.getItem(COMPLETED_TASKS_KEY);
                const completedTasks = storedCompleted ? JSON.parse(storedCompleted) : [];
                localStorage.setItem(COMPLETED_TASKS_KEY, JSON.stringify([newCompletedTask, ...completedTasks]));
                
                const allTasksStr = localStorage.getItem(CURRENT_TASKS_KEY);
                const allTasksMap = allTasksStr ? JSON.parse(allTasksStr) : {};
                delete allTasksMap[currentUser.id];
                 if (Object.keys(allTasksMap).length > 0) {
                    localStorage.setItem(CURRENT_TASKS_KEY, JSON.stringify(allTasksMap));
                } else {
                    localStorage.removeItem(CURRENT_TASKS_KEY);
                }
          } catch(e) {
              console.error(e)
          }

        }
        setCurrentTaskInfo(null);
    };

    const handleSuspendTask = (reason: string, elapsedTime: number) => {
        if (!currentTaskInfo || !currentUser) return;

        const suspendedTask = {
            ...currentTaskInfo,
            suspensionReason: reason,
            elapsedTime: elapsedTime,
            status: 'Suspendida' as TaskStatus,
            taskName: availableTasks.find(t => t.id === currentTaskInfo.details.task)?.label || 'N/A',
            uniqueId: `${currentTaskInfo.details.id}-${currentTaskInfo.details.task}-${Date.now()}`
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
        } catch(e) {
            console.error(e)
        }
        
        setCurrentTaskInfo(null); 
        
        toast({
            title: "Tarea Suspendida",
            description: "La tarea ha sido movida a la lista de tareas suspendidas."
        });
    };

     const handleRequestSuspension = (reason: string, elapsedTime: number) => {
        if (!currentTaskInfo || !currentUser) return;

        const uniqueId = `${currentTaskInfo.details.id}-${currentTaskInfo.details.task}-${Date.now()}`;
        const requestTime = Date.now();

        const authRequest: AuthorizationRequest = {
            ...currentTaskInfo,
            status: 'Esperando Autorización',
            elapsedTime: elapsedTime,
            taskName: availableTasks.find(t => t.id === currentTaskInfo.details.task)?.label || 'N/A',
            uniqueId: uniqueId,
            requestTime: requestTime
        };

        try {
            // Update the current task to "waiting" state, including uniqueId and requestTime
            const updatedTaskInfo = { 
                ...currentTaskInfo, 
                status: 'Esperando Autorización' as TaskStatus, 
                uniqueId: uniqueId,
                requestTime: requestTime 
            };
            
            const allTasksStr = localStorage.getItem(CURRENT_TASKS_KEY);
            const allTasksMap = allTasksStr ? JSON.parse(allTasksStr) : {};
            allTasksMap[currentUser.id] = updatedTaskInfo;
            localStorage.setItem(CURRENT_TASKS_KEY, JSON.stringify(allTasksMap));
            setCurrentTaskInfo(updatedTaskInfo); // Update local state immediately

            
            // Add to pending authorizations list for coordinator
            const storedAuths = localStorage.getItem(PENDING_AUTHORIZATIONS_KEY);
            const auths = storedAuths ? JSON.parse(storedAuths) : [];
            localStorage.setItem(PENDING_AUTHORIZATIONS_KEY, JSON.stringify([...auths, authRequest]));

            toast({
                title: "Solicitud Enviada",
                description: "Se ha enviado la solicitud de suspensión al coordinador."
            });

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


    if (!currentTaskInfo) {
        return (
            <div className="flex flex-col items-center justify-center h-full text-center">
                <h1 className="text-2xl font-bold mb-2">No hay tareas en curso</h1>
                <p className="text-muted-foreground mb-4">
                    Cuando inicies una tarea, aparecerá aquí para que puedas seguir su progreso.
                </p>
                <Button asChild>
                    <Link href="/dashboard/tasks">Iniciar una Nueva Tarea</Link>
                </Button>
            </div>
        )
    }

    const initialElapsedTime = Math.floor((Date.now() - currentTaskInfo.startTime) / 1000);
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
                    <CardTitle>Detalles de la OT: {currentTaskInfo.details.id} - {currentTaskInfo.details.cliente}</CardTitle>
                    <CardDescription>{currentTaskInfo.details.power} / {getDisplayRpm(currentTaskInfo.details)} / {currentTaskInfo.details.tension}</CardDescription>
                </CardHeader>
            </Card>
            <TaskTracker
                key={`${currentTaskInfo.details.id}-${currentTaskInfo.details.task}`}
                taskName={selectedTaskLabel}
                suggestedTime={currentTaskInfo.suggestedTime}
                onFinishTask={handleFinishTask}
                onSuspendTask={handleSuspendTask}
                onRequestSuspension={handleRequestSuspension}
                startTime={currentTaskInfo.startTime}
                initialElapsedTime={initialElapsedTime}
                initialStatus={currentTaskInfo.status}
                onStatusChange={updateCurrentTaskStatus}
            />
        </div>
    );
}
