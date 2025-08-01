'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { cn } from '@/lib/utils';
import { ClipboardCheck, LayoutDashboard, FileText, Users, Briefcase, Eye, PauseCircle, CheckCircle, PlusCircle, Bug, Building2, Smartphone, Group, PackageSearch, PenSquare, TestTube2, Calendar } from 'lucide-react';
import { Logo } from '@/components/logo';
import { SidebarMenu, SidebarMenuItem, SidebarMenuButton, SidebarHeader, useSidebar, SidebarMenuBadge, SidebarSeparator } from './ui/sidebar';
import { useTabSession } from '@/hooks/use-tab-session';
import { useNotificationCounts } from '@/hooks/use-notification-counts';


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
    { href: '/dashboard/requirements', label: 'Requerimientos', icon: PackageSearch, id: 'requirements' },
    { href: '/dashboard/admin/clients', label: 'Clientes', icon: Building2 },
    { href: '/dashboard/suspended', label: 'Tareas Suspendidas', icon: PauseCircle, id: 'suspended' },
    { href: '/dashboard/authorizations', label: 'Autorizaciones', icon: CheckCircle, id: 'authorizations' },
  ],
  comprador: [
    { href: '/dashboard/overview', label: 'Vista General', icon: Eye },
    { href: '/dashboard/ots', label: 'Órdenes de Trabajo', icon: Briefcase },
    { href: '/dashboard/requirements', label: 'Requerimientos', icon: PackageSearch, id: 'requirements' },
    { href: '/dashboard/requirements-mockup', label: 'Sim: Tabla Req.', icon: TestTube2 },
    { href: '/dashboard/admin/requirements-forms-mockup-2', label: 'Sim: Formularios Req. (V2)', icon: TestTube2 },
  ],
  admin: [
    { href: '/dashboard/admin', label: 'Panel Admin', icon: LayoutDashboard },
    { href: '/dashboard/admin/reports', label: 'Informes', icon: FileText },
    { href: '/dashboard/admin/users', label: 'Usuarios', icon: Users },
    { href: '/dashboard/admin/clients', label: 'Clientes', icon: Building2 },
    { href: '/dashboard/ots', label: 'Órdenes de Trabajo', icon: Briefcase },
    { href: '/dashboard/requirements', label: 'Requerimientos', icon: PackageSearch, id: 'requirements' },
    { href: '/dashboard/suspended', label: 'Tareas Suspendidas', icon: PauseCircle, id: 'suspended' },
    { href: '/dashboard/authorizations', label: 'Autorizaciones', icon: CheckCircle, id: 'authorizations' },
    { href: '/dashboard/admin/debug', label: 'Soporte', icon: Bug },
    { href: '/dashboard/requirements-mockup', label: 'Sim: Tabla Req.', icon: TestTube2 },
    { href: '/dashboard/admin/requirements-forms-mockup-2', label: 'Sim: Formularios Req. (V2)', icon: TestTube2 },
    { href: '/dashboard/admin/calendar-mockup', label: 'Sim: Calendario de Entregas', icon: Calendar },
  ],
};


type UserRole = 'Administrador' | 'Operario' | 'Coordinador' | 'Comprador';
type NavRole = keyof typeof navItems;


const mapUserRoleToNavRole = (userRole: UserRole): NavRole => {
    switch(userRole) {
        case 'Administrador': return 'admin';
        case 'Coordinador': return 'coordinador';
        case 'Comprador': return 'comprador';
        case 'Operario': return 'operario';
        default: return 'operario';
    }
}


export function DashboardNav() {
  const pathname = usePathname();
  const { isMobile, setOpenMobile } = useSidebar();
  const { user } = useTabSession();
  const { assignedTasksCount, pendingAuthsCount, suspendedTasksCount, pendingCollabsCount, pendingRequirementsCount } = useNotificationCounts();
  
  const activeRole = user ? mapUserRoleToNavRole(user.role) : null;
  
  const items = activeRole ? navItems[activeRole] : [];
  
  const handleLinkClick = () => {
    if (isMobile) {
      setOpenMobile(false);
    }
  };
  
  const getBadgeCount = (id?: string) => {
      if (activeRole === 'operario' && id === 'assigned') return assignedTasksCount;
      if (activeRole === 'coordinador' || activeRole === 'admin') {
        if(id === 'authorizations') return pendingAuthsCount + pendingCollabsCount;
        if(id === 'suspended') return suspendedTasksCount;
      }
      if (activeRole === 'comprador' || activeRole === 'admin' || activeRole === 'coordinador') {
        if (id === 'requirements') return pendingRequirementsCount;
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
          <Logo className="w-[45px] h-[45px] text-sidebar-primary" />
          <h1 className="text-xl font-headline font-semibold text-sidebar-foreground">ALB Manager</h1>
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