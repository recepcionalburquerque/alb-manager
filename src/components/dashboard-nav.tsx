
'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { cn } from '@/lib/utils';
import { ClipboardCheck, LayoutDashboard, FileText, Users, Briefcase, Eye, PauseCircle, CheckCircle, PlusCircle, Bug } from 'lucide-react';
import { Logo } from '@/components/logo';
import { SidebarMenu, SidebarMenuItem, SidebarMenuButton, SidebarHeader, useSidebar, SidebarMenuBadge, SidebarSeparator } from './ui/sidebar';
import { useEffect, useState } from 'react';
import { useTabSession } from '@/hooks/use-tab-session';
import { db } from '@/lib/firebase';
import { collection, onSnapshot, query, where } from 'firebase/firestore';


const navItems = {
  operario: [
    { href: '/dashboard/tasks', label: 'Nueva Tarea', icon: PlusCircle },
    { href: '/dashboard/tasks/current', label: 'Tarea en Curso', icon: ClipboardCheck },
    { href: '/dashboard/tasks/suspended', label: 'Tareas Suspendidas', icon: PauseCircle },
    { href: '/dashboard/tasks/assigned', label: 'Tareas Asignadas', icon: CheckCircle, id: 'assigned' },
  ],
  coordinador: [
    { href: '/dashboard/overview', label: 'Vista General', icon: Eye },
    { href: '/dashboard/ots', label: 'Órdenes de Trabajo', icon: Briefcase },
    { href: '/dashboard/suspended', label: 'Tareas Suspendidas', icon: PauseCircle, id: 'suspended' },
    { href: '/dashboard/authorizations', label: 'Autorizaciones', icon: CheckCircle, id: 'authorizations' },
  ],
  admin: [
    { href: '/dashboard/admin', label: 'Panel Admin', icon: LayoutDashboard },
    { href: '/dashboard/admin/reports', label: 'Informes', icon: FileText },
    { href: '/dashboard/admin/users', label: 'Usuarios', icon: Users },
    { href: '/dashboard/ots', label: 'Órdenes de Trabajo', icon: Briefcase },
    { href: '/dashboard/suspended', label: 'Tareas Suspendidas', icon: PauseCircle, id: 'suspended' },
    { href: '/dashboard/authorizations', label: 'Autorizaciones', icon: CheckCircle, id: 'authorizations' },
    { href: '/dashboard/admin/debug', label: 'Soporte', icon: Bug },
  ],
};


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


export function DashboardNav() {
  const pathname = usePathname();
  const { isMobile, setOpenMobile } = useSidebar();
  const { user } = useTabSession();
  
  const [assignedTasksCount, setAssignedTasksCount] = useState(0);
  const [pendingAuthsCount, setPendingAuthsCount] = useState(0);
  const [suspendedTasksCount, setSuspendedTasksCount] = useState(0);
  
  const activeRole = user ? mapUserRoleToNavRole(user.role) : null;
  

  useEffect(() => {
    if (!user || !activeRole) return;

    let unsubscribers: (() => void)[] = [];

    // Listener for Assigned Tasks (Operator)
    if (activeRole === 'operario') {
      const q = query(
        collection(db, 'tasks'),
        where('userId', '==', user.id),
        where('status', '==', 'Pendiente')
      );
      const unsubscribe = onSnapshot(q, (snapshot) => {
        setAssignedTasksCount(snapshot.size);
      });
      unsubscribers.push(unsubscribe);
    }

    // Listeners for Suspended Tasks and Authorizations (Admin/Coordinator)
    if (activeRole === 'admin' || activeRole === 'coordinador') {
      // Suspended Tasks
      const suspendedQuery = query(collection(db, 'tasks'), where('status', '==', 'Suspendida'));
      const unsubSuspended = onSnapshot(suspendedQuery, (snapshot) => {
        setSuspendedTasksCount(snapshot.size);
      });
      unsubscribers.push(unsubSuspended);

      // Pending Authorizations
      const authsQuery = query(collection(db, 'authorizations'));
      const unsubAuths = onSnapshot(authsQuery, (snapshot) => {
        setPendingAuthsCount(snapshot.size);
      });
      unsubscribers.push(unsubAuths);
    }

    // Cleanup function to unsubscribe from all listeners
    return () => {
      unsubscribers.forEach(unsub => unsub());
    };
  }, [user, activeRole]);


  const items = activeRole ? navItems[activeRole] : [];
  
  const handleLinkClick = () => {
    if (isMobile) {
      setOpenMobile(false);
    }
  };
  
  const getBadgeCount = (id?: string) => {
      if (activeRole === 'operario' && id === 'assigned') return assignedTasksCount;
      if (activeRole === 'coordinador' || activeRole === 'admin') {
        if(id === 'authorizations') return pendingAuthsCount;
        if(id === 'suspended') return suspendedTasksCount;
      }
      return 0;
  }

  if (!activeRole) {
      return null;
  }

  return (
    <>
      <SidebarHeader>
        <div className="flex items-center gap-2 p-2">
          <Logo className="w-8 h-8 text-sidebar-primary" />
          <h1 className="text-xl font-headline font-semibold text-sidebar-foreground">OT Manager</h1>
        </div>
      </SidebarHeader>

      <SidebarSeparator />
      
      <SidebarMenu className="flex-1 p-2">
        {items.map((item) => {
          if (!item || !item.icon) return null;
          const badgeCount = getBadgeCount(item.id);
          const Icon = item.icon; 
          return (
            <SidebarMenuItem key={item.href}>
              <Link href={item.href} onClick={handleLinkClick}>
                <SidebarMenuButton
                  isActive={pathname === item.href}
                  className={cn(
                    'w-full justify-start',
                  )}
                >
                  <Icon className="h-5 w-5 mr-3" />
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
