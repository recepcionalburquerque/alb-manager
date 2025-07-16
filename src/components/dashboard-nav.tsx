
'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { cn } from '@/lib/utils';
import { ClipboardCheck, LayoutDashboard, FileText, Users, Briefcase, LogOut } from 'lucide-react';
import { Logo } from '@/components/logo';
import { Sidebar, SidebarMenu, SidebarMenuItem, SidebarMenuButton, SidebarHeader, SidebarFooter, SidebarSeparator } from './ui/sidebar';

const navItems = {
  operario: [
    { href: '/dashboard/tasks', label: 'Mis Tareas', icon: ClipboardCheck },
  ],
  coordinador: [
    { href: '/dashboard/ots', label: 'Órdenes de Trabajo', icon: Briefcase },
  ],
  admin: [
    { href: '/dashboard/admin', label: 'Panel Admin', icon: LayoutDashboard },
    { href: '/dashboard/admin/reports', label: 'Informes', icon: FileText },
    { href: '/dashboard/admin/users', label: 'Usuarios', icon: Users },
  ],
};

const getRoleFromPath = (path: string): keyof typeof navItems => {
  if (path.startsWith('/dashboard/admin')) return 'admin';
  if (path.startsWith('/dashboard/ots')) return 'coordinador';
  return 'operario';
}

export function DashboardNav() {
  const pathname = usePathname();
  const role = getRoleFromPath(pathname);
  const items = navItems[role];

  // Logic to prevent showing the wrong menu during route transition
  const isTransitioningToDifferentRole = (href: string) => {
    const nextRole = getRoleFromPath(href);
    return role !== nextRole;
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
        {items.map((item) => (
          <SidebarMenuItem key={item.href}>
            <Link href={item.href} onClick={(e) => {
                // This is a bit of a hack to ensure the right menu is shown on navigation
                if (isTransitioningToDifferentRole(item.href)) {
                  setTimeout(() => window.location.assign(item.href), 10);
                  e.preventDefault();
                }
            }}>
              <SidebarMenuButton
                isActive={pathname === item.href || (pathname.startsWith(item.href) && item.href !== '/dashboard/admin' && item.href !== '/dashboard/tasks')}
                className={cn(
                  'w-full justify-start',
                )}
              >
                <item.icon className="h-5 w-5 mr-3" />
                <span>{item.label}</span>
              </SidebarMenuButton>
            </Link>
          </SidebarMenuItem>
        ))}
      </SidebarMenu>

      <SidebarFooter className='p-2'>
        <SidebarSeparator />
        <SidebarMenuItem>
            <Link href="/" legacyBehavior passHref>
                <SidebarMenuButton
                    className={cn(
                    'w-full justify-start',
                    )}
                >
                    <LogOut className="h-5 w-5 mr-3" />
                    <span>Cerrar Sesión</span>
                </SidebarMenuButton>
            </Link>
        </SidebarMenuItem>
      </SidebarFooter>
    </>
  );
}
