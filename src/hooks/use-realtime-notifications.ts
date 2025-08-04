// src/hooks/use-realtime-notifications.ts
import { useState, useEffect, useRef } from 'react';
import { useTabSession } from '@/hooks/use-tab-session';
import { db } from '@/lib/firebase';
import { collection, onSnapshot, query, where, Unsubscribe, DocumentChange } from 'firebase/firestore';
import type { OT } from '@/app/dashboard/ots/page';

const NOTIFICATION_SETTINGS_KEY = 'user_notification_settings';

const useTitleBlinker = (initialTitle: string) => {
    const [isBlinking, setIsBlinking] = useState(false);
    const intervalRef = useRef<NodeJS.Timeout | null>(null);

    const startBlinking = (message: string) => {
        if (intervalRef.current) clearInterval(intervalRef.current);
        setIsBlinking(true);

        let isTitle = true;
        intervalRef.current = setInterval(() => {
            document.title = isTitle ? message : initialTitle;
            isTitle = !isTitle;
        }, 1000);

        // Stop blinking when the user returns to the tab
        const handleVisibilityChange = () => {
            if (!document.hidden) {
                stopBlinking();
            }
        };

        document.addEventListener('visibilitychange', handleVisibilityChange);

        // Also stop on window focus as a fallback
        window.addEventListener('focus', stopBlinking);
        
        // Cleanup function for when blinking is stopped manually
        return () => {
            document.removeEventListener('visibilitychange', handleVisibilityChange);
            window.removeEventListener('focus', stopBlinking);
        };
    };

    const stopBlinking = () => {
        if (intervalRef.current) {
            clearInterval(intervalRef.current);
            intervalRef.current = null;
        }
        document.title = initialTitle;
        setIsBlinking(false);
    };

    useEffect(() => {
        return () => {
            if (intervalRef.current) clearInterval(intervalRef.current);
        };
    }, []);

    return { startBlinking, stopBlinking, isBlinking };
};

export function useRealtimeNotifications() {
    const { user } = useTabSession();
    const { startBlinking } = useTitleBlinker('ALB Manager');
    const initialLoadDone = useRef({ ots: false, auths: false });

    useEffect(() => {
        if (!user || (user.role !== 'Administrador' && user.role !== 'Coordinador')) {
            return;
        }

        // Check if user has notifications enabled
        const settings = JSON.parse(localStorage.getItem(NOTIFICATION_SETTINGS_KEY) || '{}');
        const notificationsEnabled = settings[user.id] ?? true; // Enabled by default

        if (!notificationsEnabled) {
            return;
        }

        const unsubscribers: Unsubscribe[] = [];

        // Listener for new authorization requests
        const authsQuery = query(collection(db, 'authorizations'));
        const unsubAuths = onSnapshot(authsQuery, (snapshot) => {
            if (!initialLoadDone.current.auths) {
                initialLoadDone.current.auths = true;
                return;
            }
            snapshot.docChanges().forEach((change: DocumentChange) => {
                if (change.type === 'added') {
                    startBlinking('¡Nueva Solicitud!');
                }
            });
        });
        unsubscribers.push(unsubAuths);

        // Listener for urgent OTs
        const otsQuery = query(collection(db, 'ots'));
        const unsubOts = onSnapshot(otsQuery, (snapshot) => {
             if (!initialLoadDone.current.ots) {
                initialLoadDone.current.ots = true;
                return;
            }
            snapshot.docChanges().forEach((change: DocumentChange<OT>) => {
                const data = change.doc.data();
                if (change.type === 'added' && data?.prioridad === 'Urgente') {
                    startBlinking('¡OT Urgente!');
                }
                if (change.type === 'modified') {
                    const oldData = null; // Firestore's onSnapshot for web doesn't provide old data directly
                    if (data?.prioridad === 'Urgente' && oldData?.prioridad !== 'Urgente') {
                       startBlinking('¡OT Urgente!');
                    }
                }
            });
        });
        unsubscribers.push(unsubOts);

        return () => {
            unsubscribers.forEach(unsub => unsub());
        };
    }, [user, startBlinking]);
}
```
  </change>
  <change>
    <file>/src/components/user-menu.tsx</file>
    <content><![CDATA[
'use client';

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { LogOut, User as UserIcon, Bell, CheckCircle, PauseCircle, Users } from "lucide-react";
import Link from "next/link";
import { SidebarTrigger } from "./ui/sidebar";
import { useTabSession } from "@/hooks/use-tab-session";
import { useEffect, useState } from "react";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "./ui/alert-dialog";
import { userDatabase } from "@/lib/mock-data";
import { Skeleton } from "./ui/skeleton";
import { useNotificationCounts } from "@/hooks/use-notification-counts";
import { Badge } from "./ui/badge";
import { useRealtimeNotifications } from "@/hooks/use-realtime-notifications";


const AVATAR_STORAGE_KEY = 'user_avatars_data';

export function UserMenu() {
    const { user, logout, checkForActiveTask } = useTabSession();
    const { pendingAuthsCount, suspendedTasksCount, pendingCollabsCount } = useNotificationCounts();
    const [avatar, setAvatar] = useState<string | null>(null);
    const [isLogoutAlertOpen, setIsLogoutAlertOpen] = useState(false);
    const [isLoading, setIsLoading] = useState(true);

    // Initialize notification listeners
    useRealtimeNotifications();

    const totalNotifications = pendingAuthsCount + suspendedTasksCount + pendingCollabsCount;

    useEffect(() => {
        const loadAvatar = () => {
             if (user) {
                try {
                    const dbUser = userDatabase.users.find(u => u.id === user.id);
                    if (dbUser?.avatarUrl) {
                        setAvatar(dbUser.avatarUrl);
                        return;
                    }

                    const storedAvatars = localStorage.getItem(AVATAR_STORAGE_KEY);
                    if (storedAvatars) {
                        const avatars = JSON.parse(storedAvatars);
                        setAvatar(avatars[user.id]);
                    } else {
                        setAvatar(null);
                    }
                } catch (e) { console.error(e); setAvatar(null); }
            }
        };

        setIsLoading(false);
        loadAvatar();

        const handleStorageChange = (e: StorageEvent) => {
            if (e.key === AVATAR_STORAGE_KEY) {
                loadAvatar();
            }
        };

        window.addEventListener('storage', handleStorageChange);
        return () => window.removeEventListener('storage', handleStorageChange);

    }, [user]);
    
    const handleLogoutClick = async () => {
        const hasActiveTask = await checkForActiveTask();
        if (hasActiveTask) {
            setIsLogoutAlertOpen(true);
        } else {
            logout();
        }
    };

    const confirmLogout = () => {
        setIsLogoutAlertOpen(false);
        logout();
    };
    
    const fallback = user ? user.name.substring(0, 2).toUpperCase() : 'U';
    const profileLink = user ? `/dashboard/admin/users/${user.id}` : '#';

  if (isLoading) {
    return (
        <div className="flex items-center gap-2">
            <Skeleton className="h-10 w-10 rounded-full" />
        </div>
    );
  }

  if (!user) {
      return null;
  }


  return (
    <>
    <div className="flex items-center gap-2">
       <div className="md:hidden">
         <SidebarTrigger />
       </div>
       { (user.role === 'Administrador' || user.role === 'Coordinador') && (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="icon" className="relative rounded-full h-10 w-10">
                    <Bell className="h-6 w-6" />
                    {totalNotifications > 0 && (
                        <Badge className="absolute top-0 right-0 h-5 w-5 p-0 flex items-center justify-center text-xs bg-red-600 hover:bg-red-600 text-white">
                            {totalNotifications}
                        </Badge>
                    )}
                    <span className="sr-only">Notificaciones</span>
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuLabel>Notificaciones</DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem asChild>
                    <Link href="/dashboard/authorizations" className="flex justify-between items-center w-full">
                        <div className="flex items-center">
                           <Users className="mr-2 h-4 w-4" />
                           <span>Colaboraciones</span>
                        </div>
                        {pendingCollabsCount > 0 && <Badge variant="secondary">{pendingCollabsCount}</Badge>}
                    </Link>
                </DropdownMenuItem>
                <DropdownMenuItem asChild>
                    <Link href="/dashboard/authorizations" className="flex justify-between items-center w-full">
                        <div className="flex items-center">
                           <CheckCircle className="mr-2 h-4 w-4" />
                           <span>Suspensiones</span>
                        </div>
                        {pendingAuthsCount > 0 && <Badge variant="secondary">{pendingAuthsCount}</Badge>}
                    </Link>
                </DropdownMenuItem>
                <DropdownMenuItem asChild>
                    <Link href="/dashboard/suspended" className="flex justify-between items-center w-full">
                       <div className="flex items-center">
                           <PauseCircle className="mr-2 h-4 w-4" />
                           <span>Tareas Suspendidas</span>
                       </div>
                        {suspendedTasksCount > 0 && <Badge variant="secondary">{suspendedTasksCount}</Badge>}
                    </Link>
                </DropdownMenuItem>
                 {totalNotifications === 0 && (
                    <DropdownMenuItem disabled>No hay notificaciones</DropdownMenuItem>
                )}
              </DropdownMenuContent>
            </DropdownMenu>
       )}
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="secondary" size="icon" className="rounded-full">
            <Avatar>
              <AvatarImage src={avatar || `https://placehold.co/150x150/CCCCCC/FFFFFF.png?text=${fallback}`} data-ai-hint="user avatar"/>
              <AvatarFallback>{fallback}</AvatarFallback>
            </Avatar>
            <span className="sr-only">Toggle user menu</span>
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuLabel>{user.name}</DropdownMenuLabel>
          <DropdownMenuSeparator />
          <DropdownMenuItem asChild>
             <Link href={profileLink}>
              <UserIcon className="mr-2 h-4 w-4" />
              <span>Perfil</span>
             </Link>
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem onSelect={(e) => { e.preventDefault(); handleLogoutClick(); }}>
              <LogOut className="mr-2 h-4 w-4" />
              <span>Cerrar Sesión</span>
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
     <AlertDialog open={isLogoutAlertOpen} onOpenChange={setIsLogoutAlertOpen}>
            <AlertDialogContent>
                <AlertDialogHeader>
                    <AlertDialogTitle>¡Atención! Tienes una tarea en curso.</AlertDialogTitle>
                    <AlertDialogDescription>
                        Cerrar la sesión NO detendrá el cronómetro. El tiempo seguirá contando para la tarea actual y no podrás pausarla o suspenderla hasta que vuelvas a iniciar sesión.
                        <br /><br />
                        ¿Estás seguro de que quieres continuar?
                    </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                    <AlertDialogCancel>Cancelar</AlertDialogCancel>
                    <AlertDialogAction onClick={confirmLogout} className="bg-destructive hover:bg-destructive/90">
                        Sí, cerrar sesión
                    </AlertDialogAction>
                </AlertDialogFooter>
            </AlertDialogContent>
        </AlertDialog>
    </>
  );
}
