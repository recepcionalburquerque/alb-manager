
'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { cn } from '@/lib/utils';
import { ClipboardCheck, LayoutDashboard, FileText, Users, Briefcase, Eye, PauseCircle, ClipboardList, PlusCircle, CheckCircle } from 'lucide-react';
import { Logo } from '@/components/logo';
import { SidebarMenu, SidebarMenuItem, SidebarMenuButton, SidebarHeader, useSidebar, SidebarMenuBadge } from './ui/sidebar';
import { useEffect, useState } from 'react';
import type { CurrentTaskInfo } from '@/app/dashboard/tasks/page';

const navItems = {
  operario: [
    { href: '/dashboard/tasks', label: 'Nueva Tarea', icon: PlusCircle },
    { href: '/dashboard/tasks/current', label: 'Tarea en Curso', icon: ClipboardCheck },
    { href: '/dashboard/tasks/suspended', label: 'Tareas Suspendidas', icon: PauseCircle },
    { href: '/dashboard/tasks/assigned', label: 'Tareas Asignadas', icon: ClipboardList, id: 'assigned' },
  ],
  coordinador: [
    { href: '/dashboard/overview', label: 'Vista General', icon: Eye },
    { href: '/dashboard/ots', label: 'Órdenes de Trabajo', icon: Briefcase },
    { href: '/dashboard/suspended', label: 'Tareas Suspendidas', icon: PauseCircle },
    { href: '/dashboard/authorizations', label: 'Autorizaciones', icon: CheckCircle },
  ],
  admin: [
    { href: '/dashboard/admin', label: 'Panel Admin', icon: LayoutDashboard },
    { href: '/dashboard/admin/reports', label: 'Informes', icon: FileText },
    { href: '/dashboard/admin/users', label: 'Usuarios', icon: Users },
  ],
};

const AUTH_USER_KEY = 'authenticated_user';
const ASSIGNED_TASKS_KEY = 'assigned_tasks_data';

type UserRole = 'Administrador' | 'Operario' | 'Coordinador';
type NavRole = keyof typeof navItems;


const mapUserRoleToNavRole = (userRole: UserRole): NavRole => {
    switch(userRole) {
        case 'Administrador': return 'admin';
        case 'Coordinador': return 'coordinador';
        case 'Operario': return 'operario';
        default: return 'operario';
    }
}

interface AssignedTask extends CurrentTaskInfo {
  elapsedTime?: number; // Optional elapsed time in seconds from suspension
}


export function DashboardNav() {
  const pathname = usePathname();
  const { isMobile, setOpenMobile } = useSidebar();
  const [activeRole, setActiveRole] = useState<NavRole>('operario');
  const [assignedTasksCount, setAssignedTasksCount] = useState(0);
  
  const loadData = () => {
    try {
        const storedUser = localStorage.getItem(AUTH_USER_KEY);
        if (storedUser) {
            const user = JSON.parse(storedUser);
            if (user && user.role) {
                setActiveRole(mapUserRoleToNavRole(user.role));

                 if (user.role === 'Operario') {
                    const storedAssigned = localStorage.getItem(ASSIGNED_TASKS_KEY);
                    const allAssigned: AssignedTask[] = storedAssigned ? JSON.parse(storedAssigned) : [];
                    const userTasks = allAssigned.filter(t => t.userId === user.id);
                    setAssignedTasksCount(userTasks.length);
                }
            }
        }
    } catch(e) {
        console.error("Could not parse user from local storage", e)
        setActiveRole('operario');
    }
  };

  useEffect(() => {
    loadData();

    const handleStorageChange = (e: StorageEvent) => {
        if (e.key === AUTH_USER_KEY || e.key === ASSIGNED_TASKS_KEY) {
            loadData();
        }
    };

    window.addEventListener('storage', handleStorageChange);

    return () => {
        window.removeEventListener('storage', handleStorageChange);
    };
  }, []);


  const items = navItems[activeRole] || navItems.operario;
  
  const handleLinkClick = () => {
    if (isMobile) {
      setOpenMobile(false);
    }
  };

  return (
    <>
      <SidebarHeader className="border-b border-sidebar-border">
        <div className="flex items-center gap-2 p-2">
          <Logo className="w-8 h-8 text-sidebar-primary" />
          <h1 className="text-xl font-headline font-semibold text-sidebar-foreground">OT Manager</h1>
        </div>
      </SidebarHeader>
      
      <SidebarMenu className="flex-1 p-2">
        {items.map((item) => (
          <SidebarMenuItem key={item.href}>
            <Link href={item.href} onClick={handleLinkClick}>
              <SidebarMenuButton
                isActive={pathname === item.href}
                className={cn(
                  'w-full justify-start',
                )}
              >
                <item.icon className="h-5 w-5 mr-3" />
                <span>{item.label}</span>
                 {item.id === 'assigned' && assignedTasksCount > 0 && (
                    <SidebarMenuBadge>{assignedTasksCount}</SidebarMenuBadge>
                )}
              </SidebarMenuButton>
            </Link>
          </SidebarMenuItem>
        ))}
      </SidebarMenu>
    </>
  );
}
