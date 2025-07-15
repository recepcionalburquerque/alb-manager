'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { cn } from '@/lib/utils';
import { ClipboardCheck, LayoutDashboard, FileText, Users } from 'lucide-react';
import { Logo } from '@/components/logo';
import { Sidebar, SidebarMenu, SidebarMenuItem, SidebarMenuButton, SidebarHeader } from './ui/sidebar';

const navItems = [
  { href: '/dashboard/tasks', label: 'Mis Tareas', icon: ClipboardCheck },
];

const adminNavItems = [
    { href: '/dashboard/admin', label: 'Panel Admin', icon: LayoutDashboard },
    { href: '/dashboard/admin/reports', label: 'Informes', icon: FileText },
    { href: '/dashboard/admin/users', label: 'Usuarios', icon: Users },
];

export function DashboardNav() {
  const pathname = usePathname();
  const isAdminPath = pathname.startsWith('/dashboard/admin');

  // To highlight the main admin link as well when on sub-routes
  const isAdminRootActive = pathname === '/dashboard/admin';

  const items = isAdminPath ? adminNavItems : navItems;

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
            <Link href={item.href}>
              <SidebarMenuButton
                isActive={pathname.startsWith(item.href) && (item.href !== '/dashboard/admin' || isAdminRootActive)}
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
    </>
  );
}
