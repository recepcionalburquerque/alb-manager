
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
import { LogOut, User as UserIcon } from "lucide-react";
import Link from "next/link";
import { SidebarTrigger } from "./ui/sidebar";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";


interface User {
    id: string;
    name: string;
    role: string;
}

const AUTH_USER_KEY = 'authenticated_user';

export function UserMenu() {
    const [user, setUser] = useState<User | null>(null);
    const router = useRouter();

    useEffect(() => {
        try {
            const storedUser = sessionStorage.getItem(AUTH_USER_KEY);
            if (storedUser) {
                setUser(JSON.parse(storedUser));
            }
        } catch (error) {
            console.error("Failed to parse user from sessionStorage", error);
        }
    }, []);

    const handleLogout = () => {
        sessionStorage.removeItem(AUTH_USER_KEY);
        router.push('/');
    }
    
    const fallback = user ? user.name.substring(0, 2).toUpperCase() : 'U';
    const profileLink = user?.role === 'Operario' && user.id ? `/dashboard/admin/users/${user.id}` : '#';


  return (
    <div className="flex items-center gap-4">
       <div className="md:hidden">
         <SidebarTrigger />
       </div>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="secondary" size="icon" className="rounded-full">
            <Avatar>
              <AvatarImage src={`https://i.pravatar.cc/40?u=${user?.id}`} data-ai-hint="user avatar"/>
              <AvatarFallback>{fallback}</AvatarFallback>
            </Avatar>
            <span className="sr-only">Toggle user menu</span>
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuLabel>{user ? user.name : "Mi Cuenta"}</DropdownMenuLabel>
          <DropdownMenuSeparator />
          <DropdownMenuItem asChild>
             <Link href={profileLink} className={user?.role !== 'Operario' ? 'pointer-events-none text-muted-foreground' : ''}>
              <UserIcon className="mr-2 h-4 w-4" />
              <span>Perfil</span>
             </Link>
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem onClick={handleLogout}>
              <LogOut className="mr-2 h-4 w-4" />
              <span>Cerrar Sesión</span>
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
}
