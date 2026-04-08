// src/components/dashboard-nav.tsx
'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { cn } from '@/lib/utils';
import { 
  ClipboardCheck, 
  LayoutDashboard, 
  FileText, 
  Users, 
  Building2, 
  Eye, 
  PauseCircle, 
  CheckCircle, 
  PlusCircle, 
  Bug, 
  PackageSearch, 
  PenSquare, 
  TestTube2, 
  Calendar, 
  Settings, 
  ChevronDown, 
  Clock, 
  Wrench, 
  Warehouse, 
  Torus, 
  CircleDotDashed, 
  Dice6, 
  LoaderPinwheel, 
  Fan, 
  Shell, 
  Cable, 
  ZapOff, 
  SmartphoneCharging, 
  Activity, 
  FileClock, 
  Newspaper, 
  AudioWaveform, 
  Voicemail, 
  Tablet, 
  Briefcase,
  DollarSign,
  Calculator,
  HandCoins,
  Microscope,
  type LucideProps
} from 'lucide-react';
import { Logo } from '@/components/logo';
import { SidebarMenu, SidebarMenuItem, SidebarMenuButton, SidebarHeader, useSidebar, SidebarMenuBadge, SidebarSeparator, SidebarContent } from './ui/sidebar';
import { useTabSession } from '@/hooks/use-tab-session';
import { useNotificationCounts } from '@/hooks/use-notification-counts';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from './ui/collapsible';
import { useEffect, useState, ForwardRefExoticComponent, RefAttributes, ElementType } from 'react';
import { SpoolIcon } from '@/components/icons/spool-icon';
import type { UserRole } from '@/lib/types';

// Define explicit types for navigation items
type NavIcon = ForwardRefExoticComponent<Omit<LucideProps, "ref"> & RefAttributes<SVGSVGElement>> | ElementType;

interface NavItem {
  href: string;
  label: string;
  icon: NavIcon;
  id?: string;
  disabled?: boolean;
}

interface NavGroup {
  label: string;
  icon: NavIcon;
  subItems: NavItem[];
}

type NavigationItem = NavItem | NavGroup;


const navItems: {
  operario: NavigationItem[];
  coordinador: NavigationItem[];
  comprador: NavigationItem[];
  admin: NavigationItem[];
} = {
  operario: [
    { href: '/dashboard/tasks', label: 'Nueva Tarea', icon: PlusCircle },
    { href: '/dashboard/tasks/current', label: 'Tarea en Curso', icon: ClipboardCheck },
    { href: '/dashboard/tasks/suspended', label: 'Tareas Suspendidas', icon: PauseCircle },
    { href: '/dashboard/tasks/assigned', label: 'Tareas Asignadas', icon: CheckCircle, id: 'assigned' },
  ],
  coordinador: [
    { href: '/dashboard/admin/calendar', label: 'Calendario', icon: Calendar },
    { href: '/dashboard/admin/quotations', label: 'Cotizaciones', icon: DollarSign, id: 'quotations' },
    { href: '/dashboard/reports/technical-reports', label: 'Informes Técnicos', icon: Newspaper },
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
    { href: '/dashboard/repuestos', label: 'Repuestos', icon: Wrench, id: 'repuestos' },
    { 
      label: 'Almacén', 
      icon: Warehouse,
      subItems: [
        { href: '/dashboard/almacen', label: 'Dashboard', icon: LayoutDashboard },
        { href: '/dashboard/almacen/rodamientos', label: 'Rodamientos', icon: CircleDotDashed }, 
        { href: '/dashboard/almacen/retenes', label: 'Retenes', icon: Torus }, 
        { href: '/dashboard/almacen/alambres', label: 'Alambres', icon: SpoolIcon }, 
        { href: '/dashboard/almacen/condensadores', label: 'Condensadores', icon: SmartphoneCharging },
        { href: '/dashboard/almacen/aislantes', label: 'Aislantes', icon: ZapOff },
        { href: '/dashboard/almacen/espaguetis', label: 'Espaguetis', icon: AudioWaveform, disabled: false },
        { href: '/dashboard/almacen/terminales', label: 'Terminales', icon: Voicemail },
        { href: '/dashboard/almacen/borneras', label: 'Borneras', icon: Dice6 },
      ]
    },
  ],
  admin: [
    { href: '/dashboard/admin', label: 'Panel Admin', icon: LayoutDashboard },
    { href: '/dashboard/ots', label: 'Órdenes de Trabajo', icon: Briefcase },
    { href: '/dashboard/admin/calendar', label: 'Calendario', icon: Calendar },
    { href: '/dashboard/admin/quotations', label: 'Cotizaciones', icon: DollarSign, id: 'quotations' },
    { href: '/dashboard/reports/technical-reports', label: 'Informes Técnicos', icon: Newspaper },
    { href: '/dashboard/admin/crm', label: 'CRM', icon: FileText },
    { href: '/dashboard/suspended', label: 'Tareas Suspendidas', icon: PauseCircle, id: 'suspended' },
    { href: '/dashboard/authorizations', label: 'Autorizaciones', icon: CheckCircle, id: 'authorizations' },
    { href: '/dashboard/requirements', label: 'Requerimientos', icon: PackageSearch, id: 'requirements' },
    { href: '/dashboard/repuestos', label: 'Repuestos', icon: Wrench, id: 'repuestos' },
    { href: '/dashboard/admin/reports', label: 'Informes de Rendimiento', icon: FileText },
    { 
      label: 'Almacén', 
      icon: Warehouse,
      subItems: [
        { href: '/dashboard/almacen', label: 'Dashboard', icon: LayoutDashboard },
        { href: '/dashboard/almacen/rodamientos', label: 'Rodamientos', icon: CircleDotDashed }, 
        { href: '/dashboard/almacen/retenes', label: 'Retenes', icon: Torus }, 
        { href: '/dashboard/almacen/alambres', label: 'Alambres', icon: SpoolIcon }, 
        { href: '/dashboard/almacen/condensadores', label: 'Condensadores', icon: SmartphoneCharging },
        { href: '/dashboard/almacen/aislantes', label: 'Aislantes', icon: ZapOff },
        { href: '/dashboard/almacen/espaguetis', label: 'Espaguetis', icon: AudioWaveform, disabled: false },
        { href: '/dashboard/almacen/terminales', label: 'Terminales', icon: Voicemail },
        { href: '/dashboard/almacen/borneras', label: 'Borneras', icon: Dice6 },
        { href: '/dashboard/almacen/sellos', label: 'Sellos', icon: Shell },
        { href: '/dashboard/almacen/ventiladores', label: 'Ventiladores', icon: Fan },
        { href: '/dashboard/almacen/impulsores', label: 'Impulsores', icon: LoaderPinwheel },
        { href: '/dashboard/almacen/cables', label: 'Cables', icon: Cable },
      ]
    },
    { 
      label: 'Configuración', 
      icon: Settings,
      subItems: [
        { href: '/dashboard/admin/users', label: 'Usuarios', icon: Users },
        { href: '/dashboard/admin/clients', label: 'Clientes', icon: Building2 },
        { href: '/dashboard/admin/ideal-times', label: 'Tiempos Ideales', icon: Clock },
        { href: '/dashboard/admin/records-editor-ot', label: 'Editor de Registros (OT)', icon: FileClock },
        { href: '/dashboard/admin/records-editor-operator', label: 'Editor de Registros (Operario)', icon: FileClock },
        { href: '/dashboard/admin/debug', label: 'Soporte', icon: Bug },
      ]
    },
    { 
      label: 'Simulaciones', 
      icon: TestTube2,
      subItems: [
        { href: '/dashboard/admin/timeline-mockup', label: 'Línea de Tiempo', icon: Activity },
        { href: '/dashboard/admin/forms-mockup', label: 'Simulador de Documentos', icon: FileText },
        { href: '/dashboard/admin/bench-terminal', label: 'Terminal de Banco', icon: Tablet },
        { href: '/dashboard/admin/sections-mockup', label: 'Calculadora de Secciones', icon: Calculator },
        { href: '/dashboard/admin/costs-mockup', label: 'Simulador de Costos', icon: HandCoins },
        { href: '/dashboard/admin/times-lab-mockup', label: 'Lab de Tiempos', icon: Microscope },
      ]
    },
  ],
};


type NavRole = keyof typeof navItems;


const mapUserRoleToNavRole = (userRole: UserRole): NavRole => {
    switch(userRole) {
        case 'Administrador': return 'admin';
        case 'Coordinador': return 'coordinador';
        case 'Comprador': return 'comprador';
        case 'Operario': return 'operario';
        case 'Totem': return 'operario'; // Default fallback, though totem doesn't use sidebar
        default: return 'operario';
    }
}


export function DashboardNav() {
  const pathname = usePathname();
  const { isMobile, setOpenMobile } = useSidebar();
  const { user } = useTabSession();
  const { assignedTasksCount, pendingAuthsCount, suspendedTasksCount, pendingCollabsCount, pendingRequirementsCount, incompleteVouchersCount, pendingQuotationsCount } = useNotificationCounts();
  const [isClient, setIsClient] = useState(false);

  useEffect(() => {
    setIsClient(true);
  }, []);
  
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
        if(id === 'quotations') return pendingQuotationsCount;
      }
      if (activeRole === 'comprador' || activeRole === 'admin' || activeRole === 'coordinador') {
        if (id === 'requirements') return pendingRequirementsCount;
      }
      if ((activeRole === 'comprador' || activeRole === 'admin') && id === 'repuestos') {
        return incompleteVouchersCount;
      }
      return 0;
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
      
      <SidebarContent>
        <SidebarMenu className="p-2">
          {isClient && items.map((item: NavigationItem) => {
            if (!item || !item.icon) return null;
            const Icon = item.icon; 

            if ('subItems' in item) {
              return (
                <Collapsible key={item.label} className="w-full">
                  <CollapsibleTrigger asChild>
                    <div className="w-full">
                        <SidebarMenuButton className="w-full justify-between group">
                            <div className="flex items-center gap-2">
                              <Icon className="h-5 w-5 mr-1" />
                              <span>{item.label}</span>
                            </div>
                            <ChevronDown className="h-4 w-4 transition-transform group-data-[state=open]:rotate-180" />
                        </SidebarMenuButton>
                    </div>
                  </CollapsibleTrigger>
                  <CollapsibleContent>
                    <div className="pl-6 pt-1 space-y-1">
                      {item.subItems.map(subItem => {
                        const SubIcon = subItem.icon;
                        return (
                        <SidebarMenuItem key={subItem.label}>
                            <Link href={subItem.href || '#'} onClick={handleLinkClick}>
                              <SidebarMenuButton
                                  isActive={pathname === subItem.href}
                                  className={cn("w-full justify-start", subItem.disabled && "text-muted-foreground/70 cursor-not-allowed")}
                                  disabled={subItem.disabled}
                                >
                                  {SubIcon && <SubIcon className="h-5 w-5 mr-3" />}
                                  <span>{subItem.label}</span>
                              </SidebarMenuButton>
                            </Link>
                        </SidebarMenuItem>
                      )})}
                    </div>
                  </CollapsibleContent>
                </Collapsible>
              )
            }

            const badgeCount = getBadgeCount(item.id);

            return (
              <SidebarMenuItem key={item.href}>
                <Link href={item.href || '#'} onClick={handleLinkClick}>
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
      </SidebarContent>
    </>
  );
}
