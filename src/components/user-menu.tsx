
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
import { LogOut, User as UserIcon, Bell } from "lucide-react";
import Link from "next/link";
import { SidebarTrigger } from "./ui/sidebar";
import { useTabSession } from "@/hooks/use-tab-session";
import { useEffect, useState } from "react";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "./ui/alert-dialog";
import { userDatabase } from "@/lib/mock-data";
import { Skeleton } from "./ui/skeleton";


const AVATAR_STORAGE_KEY = 'user_avatars_data';

export function UserMenu() {
    const { user, logout, checkForActiveTask } = useTabSession();
    const [avatar, setAvatar] = useState<string | null>(null);
    const [isLogoutAlertOpen, setIsLogoutAlertOpen] = useState(false);
    const [isLoading, setIsLoading] = useState(true);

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

        // This effect runs when the user object is available or changes.
        // We set loading to false once we have a definitive user state (either logged in or null).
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
    
    const handleLogoutClick = () => {
        if (checkForActiveTask()) {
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
      // User is definitively logged out, don't show the menu.
      // You might want a login button here in a real-world scenario.
      return null;
  }


  return (
    <>
    <div className="flex items-center gap-2">
       <div className="md:hidden">
         <SidebarTrigger />
       </div>
       { (user.role === 'Administrador' || user.role === 'Coordinador') && (
            <Button variant="ghost" size="icon" className="rounded-full">
                <Bell className="h-5 w-5" />
                <span className="sr-only">Notificaciones</span>
            </Button>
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
