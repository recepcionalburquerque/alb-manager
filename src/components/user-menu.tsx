// src/components/user-menu.tsx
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
import { LogOut, User as UserIcon, Bell, CheckCircle, PauseCircle, Users, ClipboardCheck } from "lucide-react";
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
    const { pendingAuthsCount, suspendedTasksCount, pendingCollabsCount, assignedTasksCount } = useNotificationCounts();
    const [avatar, setAvatar] = useState<string | null>(null);
    const [isLogoutAlertOpen, setIsLogoutAlertOpen] = useState(false);
    const [isClient, setIsClient] = useState(false);

    // This ensures the component only renders on the client side, avoiding hydration mismatches.
    useEffect(() => {
        setIsClient(true);
    }, []);

    // Initialize notification listeners
    useRealtimeNotifications();

    const coordinatorNotifications = pendingAuthsCount + pendingCollabsCount + suspendedTasksCount;
    const operatorNotifications = assignedTasksCount + suspendedTasksCount;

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
                    if (storedAvatars && typeof storedAvatars === 'string' && storedAvatars.trim() !== '') {
                        const avatars = JSON.parse(storedAvatars);
                        setAvatar(avatars[user.id] || null);
                    } else {
                        setAvatar(null);
                    }
                } catch (e) { 
                    console.error("Error loading avatar from storage:", e); 
                    setAvatar(null); 
                }
            }
        };

        if (isClient) {
            loadAvatar();
        }

        const handleStorageChange = (e: StorageEvent) => {
            if (e.key === AVATAR_STORAGE_KEY) {
                loadAvatar();
            }
        };

        window.addEventListener('storage', handleStorageChange);
        return () => window.removeEventListener('storage', handleStorageChange);

    }, [user, isClient]);
    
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
    
    if (!isClient) {
        return (
            <div className="flex items-center gap-2">
                <Skeleton className="h-10 w-10 rounded-full" />
            </div>
        );
    }

    if (!user) {
      return null;
    }
    
    const fallback = user.name.substring(0, 2).toUpperCase();
    const profileLink = `/dashboard/admin/users/${user.id}`;


  return (
    <>
    <div className="flex items-center gap-2">
       <div className="md:hidden">
         <SidebarTrigger />
       </div>
       {user.role === 'Operario' && (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="icon" className="relative rounded-full h-10 w-10">
                    <Bell className="h-6 w-6" />
                    {operatorNotifications > 0 && (
                        <Badge className="absolute top-0 right-0 h-5 w-5 p-0 flex items-center justify-center text-xs bg-red-600 hover:bg-red-600 text-white">
                            {operatorNotifications}
                        </Badge>
                    )}
                    <span className="sr-only">Notificaciones</span>
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuLabel>Notificaciones de Operario</DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem asChild>
                    <Link href="/dashboard/tasks/assigned" className="flex justify-between items-center w-full">
                        <div className="flex items-center">
                           <ClipboardCheck className="mr-2 h-4 w-4" />
                           <span>Tareas Asignadas</span>
                        </div>
                        {assignedTasksCount > 0 && <Badge variant="secondary">{assignedTasksCount}</Badge>}
                    </Link>
                </DropdownMenuItem>
                 <DropdownMenuItem asChild>
                    <Link href="/dashboard/tasks/suspended" className="flex justify-between items-center w-full">
                       <div className="flex items-center">
                           <PauseCircle className="mr-2 h-4 w-4" />
                           <span>Tareas Suspendidas</span>
                       </div>
                        {suspendedTasksCount > 0 && <Badge variant="secondary">{suspendedTasksCount}</Badge>}
                    </Link>
                </DropdownMenuItem>
                {operatorNotifications === 0 && (
                    <DropdownMenuItem disabled>No hay notificaciones</DropdownMenuItem>
                )}
              </DropdownMenuContent>
            </DropdownMenu>
       )}
       { (user.role === 'Administrador' || user.role === 'Coordinador') && (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="icon" className="relative rounded-full h-10 w-10">
                    <Bell className="h-6 w-6" />
                    {coordinatorNotifications > 0 && (
                        <Badge className="absolute top-0 right-0 h-5 w-5 p-0 flex items-center justify-center text-xs bg-red-600 hover:bg-red-600 text-white">
                            {coordinatorNotifications}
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
                 {coordinatorNotifications === 0 && (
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
