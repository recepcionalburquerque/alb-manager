
'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { cn } from '@/lib/utils';
import { ClipboardCheck, LayoutDashboard, FileText, Users, Briefcase, Eye, PauseCircle, ClipboardList, PlusCircle, CheckCircle } from 'lucide-react';
import { Logo } from '@/components/logo';
import { SidebarMenu, SidebarMenuItem, SidebarMenuButton, SidebarHeader, useSidebar, SidebarMenuBadge } from './ui/sidebar';
import { useEffect, useState } from 'react';
import type { CurrentTaskInfo } from '@/app/dashboard/tasks/page';
import type { AuthorizationRequest } from '@/app/dashboard/authorizations/page';

const navItems = {
  operario: [
    { href: '/dashboard/tasks', label: 'Nueva Tarea', icon: PlusCircle },
    { href: '/dashboard/tasks/current', label: 'Tarea en Curso', icon: ClipboardCheck },
    { href: '/dashboard/tasks/suspended', label: 'Tareas Suspendidas', icon: PauseCircle },
    { href: '/dashboard/tasks/assigned', label: 'Tareas Asignadas', id: 'assigned' },
  ],
  coordinador: [
    { href: '/dashboard/overview', label: 'Vista General', icon: Eye },
    { href: '/dashboard/ots', label: 'Órdenes de Trabajo', icon: Briefcase },
    { href: '/dashboard/suspended', label: 'Tareas Suspendidas', id: 'suspended' },
    { href: '/dashboard/authorizations', label: 'Autorizaciones', icon: CheckCircle, id: 'authorizations' },
  ],
  admin: [
    { href: '/dashboard/admin', label: 'Panel Admin', icon: LayoutDashboard },
    { href: '/dashboard/admin/reports', label: 'Informes', icon: FileText },
    { href: '/dashboard/admin/users', label: 'Usuarios', icon: Users },
  ],
};

const AUTH_USER_KEY = 'authenticated_user';
const ASSIGNED_TASKS_KEY = 'assigned_tasks_data';
const PENDING_AUTHORIZATIONS_KEY = 'pending_authorizations_data';
const SUSPENDED_TASKS_KEY = 'suspended_tasks_data';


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
  const [activeRole, setActiveRole] = useState<NavRole | null>(null);
  const [assignedTasksCount, setAssignedTasksCount] = useState(0);
  const [pendingAuthsCount, setPendingAuthsCount] = useState(0);
  const [suspendedTasksCount, setSuspendedTasksCount] = useState(0);
  
  const loadData = () => {
    try {
        const storedUser = localStorage.getItem(AUTH_USER_KEY);
        if (storedUser) {
            const user = JSON.parse(storedUser);
            if (user && user.role) {
                const navRole = mapUserRoleToNavRole(user.role);
                if (activeRole === null) {
                    setActiveRole(navRole);
                }

                 if (navRole === 'operario') {
                    const storedAssigned = localStorage.getItem(ASSIGNED_TASKS_KEY);
                    const allAssigned: AssignedTask[] = storedAssigned ? JSON.parse(storedAssigned) : [];
                    const userTasks = allAssigned.filter(t => t.userId === user.id);
                    setAssignedTasksCount(userTasks.length);
                }
                
                if (navRole === 'coordinador') {
                    const storedAuths = localStorage.getItem(PENDING_AUTHORIZATIONS_KEY);
                    const auths: AuthorizationRequest[] = storedAuths ? JSON.parse(storedAuths) : [];
                    setPendingAuthsCount(auths.length);
                    
                    const storedSuspended = localStorage.getItem(SUSPENDED_TASKS_KEY);
                    const suspended = storedSuspended ? JSON.parse(storedSuspended) : [];
                    setSuspendedTasksCount(suspended.length);
                }
                return navRole;
            }
        } else {
           if (activeRole !== null) setActiveRole(null);
        }
    } catch(e) {
        console.error("Could not parse user from local storage", e)
        if (activeRole !== 'operario') setActiveRole('operario');
    }
    return activeRole;
  };

  useEffect(() => {
    // Initial load
    const initialRole = loadData();
    if (activeRole === null && initialRole) {
        setActiveRole(initialRole);
    }

    const handleStorageChange = (e: StorageEvent) => {
        // If AUTH_USER_KEY changes, it's a login/logout event.
        // The most robust way to handle this is to reload the page
        // to prevent inconsistent states between tabs.
        if (e.key === AUTH_USER_KEY) {
            const currentRole = activeRole;
            const newRole = loadData();
            if (currentRole !== newRole) {
              window.location.reload();
            }
            return;
        }

        // For other keys, just reload the data for badges.
        if ([ASSIGNED_TASKS_KEY, PENDING_AUTHORIZATIONS_KEY, SUSPENDED_TASKS_KEY].includes(e.key || '')) {
            loadData();
        }
    };

    window.addEventListener('storage', handleStorageChange);

    return () => {
        window.removeEventListener('storage', handleStorageChange);
    };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeRole]);


  const items = activeRole ? navItems[activeRole] : [];
  
  const handleLinkClick = () => {
    if (isMobile) {
      setOpenMobile(false);
    }
  };
  
  const getBadgeCount = (id?: string) => {
      if (activeRole === 'operario' && id === 'assigned') return assignedTasksCount;
      if (activeRole === 'coordinador') {
        if(id === 'authorizations') return pendingAuthsCount;
        if(id === 'suspended') return suspendedTasksCount;
      }
      return 0;
  }

  if (!activeRole) {
      return null; // Or a loading skeleton
  }

  return (
    <>
      <SidebarHeader className="border-b border-sidebar-border">
        <div className="flex items-center gap-2 p-2">
          <Logo className="w-8 h-8 text-sidebar-primary" />
          <h1 className="text-xl font-headline font-semibold text-sidebar-foreground">OT Manager</h1>
        </div>
      </SidebarHeader>
      
      <SidebarMenu className="flex-1 p-2">
        {items.map((item) => {
          const badgeCount = getBadgeCount(item.id);
          return (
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
                   {badgeCount > 0 && (
                      <SidebarMenuBadge>{badgeCount}</SidebarMenuBadge>
                  )}
                </SidebarMenuButton>
              </Link>
            </SidebarMenuItem>
          )
        })}
      </SidebarMenu>
    </>
  );
}
