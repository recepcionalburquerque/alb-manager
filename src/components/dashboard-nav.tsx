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
  SquareActivity, 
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
  MonitorCog,
  ShieldCheck,
  LibraryBig,
  Combine,
  type LucideProps
} from 'lucide-react';
import { Logo } from '@/components/logo';
import { SidebarMenu, SidebarMenuItem, SidebarMenuButton, SidebarHeader, useSidebar, SidebarMenuBadge, SidebarSeparator, SidebarContent, SidebarMenuSub, SidebarMenuSubItem, SidebarMenuSubButton } from './ui/sidebar';
import { useTabSession } from '@/hooks/use-tab-session';
import { useNotificationCounts } from '@/hooks/use-notification-counts';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from './ui/collapsible';
import { useEffect, useState, ForwardRefExoticComponent, RefAttributes, ElementType } from 'react';
import { SpoolIcon } from '@/components/icons/spool-icon';
import type { UserRole } from '@/lib/types';

// Define explicit types for navigation items
type NavIcon = ForwardRefExoticComponent<Omit<LucideProps, "ref"> & RefAttributes<SVGSVGElement>> | ElementType;

interface NavItem {
  href?: string;
  label: string;
  icon: NavIcon;
  id?: string;
  disabled?: boolean;
  subItems?: NavItem[];
}

interface NavCategory {
  label: string;
  icon: NavIcon;
  items: NavItem[];
  roles: UserRole[];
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
  
  if (!isClient || !user) return null;

  // 1. GESTION OPERATIVA
  const operativa: NavCategory = {
    label: "GESTIÓN OPERATIVA",
    icon: MonitorCog,
    roles: ['Administrador', 'Coordinador'],
    items: [
      { href: '/dashboard/admin', label: 'Panel Admin', icon: LayoutDashboard },
      { href: '/dashboard/ots', label: 'Ordenes de Trabajo', icon: Briefcase },
      { href: '/dashboard/suspended', label: 'Tareas Suspendidas', icon: PauseCircle, id: 'suspended' },
      { href: '/dashboard/authorizations', label: 'Autorizaciones', icon: CheckCircle, id: 'authorizations' },
      { href: '/dashboard/requirements', label: 'Requerimientos', icon: PackageSearch, id: 'requirements' },
      { href: '/dashboard/admin/reports', label: 'Informes de Rendimiento', icon: SquareActivity },
    ]
  };

  // 2. GESTION ADMINISTRATIVA
  const administrativa: NavCategory = {
    label: "GESTIÓN ADMINISTRATIVA",
    icon: FileText,
    roles: ['Administrador'],
    items: [
      { href: '/dashboard/admin/quotations', label: 'Cotizaciones', icon: DollarSign, id: 'quotations' },
      { href: '/dashboard/reports/technical-reports', label: 'Informes Técnicos', icon: Newspaper },
      { href: '/dashboard/admin/reports', label: 'Informes de Rendimiento', icon: SquareActivity },
      { href: '/dashboard/admin/crm', label: 'CRM', icon: FileText },
    ]
  };

  // 3. GESTION DE ALMACEN
  const almacen: NavCategory = {
    label: "GESTIÓN DE ALMACÉN",
    icon: Warehouse,
    roles: ['Administrador', 'Comprador'],
    items: [
      { href: '/dashboard/requirements', label: 'Requerimientos', icon: PackageSearch, id: 'requirements' },
      { href: '/dashboard/repuestos', label: 'Repuestos', icon: Wrench, id: 'repuestos' },
      { 
        label: "Inventario Almacén", 
        icon: Warehouse,
        subItems: [
          { href: '/dashboard/almacen', label: 'Dashboard Almacén', icon: LayoutDashboard },
          { href: '/dashboard/almacen/rodamientos', label: 'Rodamientos', icon: CircleDotDashed }, 
          { href: '/dashboard/almacen/retenes', label: 'Retenes', icon: Torus }, 
          { href: '/dashboard/almacen/alambres', label: 'Alambres', icon: SpoolIcon }, 
          { href: '/dashboard/almacen/condensadores', label: 'Condensadores', icon: SmartphoneCharging },
          { href: '/dashboard/almacen/aislantes', label: 'Aislantes', icon: ZapOff },
          { href: '/dashboard/almacen/espaguetis', label: 'Espaguetis', icon: AudioWaveform },
          { href: '/dashboard/almacen/terminales', label: 'Terminales', icon: Voicemail },
          { href: '/dashboard/almacen/borneras', label: 'Borneras', icon: Dice6 },
          { href: '/dashboard/almacen/sellos', label: 'Sellos', icon: Shell },
          { href: '/dashboard/almacen/ventiladores', label: 'Ventiladores', icon: Fan },
          { href: '/dashboard/almacen/impulsores', label: 'Impulsores', icon: LoaderPinwheel },
          { href: '/dashboard/almacen/cables', label: 'Cables', icon: Cable },
          { href: '/dashboard/almacen/varios', label: 'Varios', icon: LibraryBig },
          { href: '/dashboard/almacen/complementos', label: 'Complementos', icon: Combine },
        ]
      }
    ]
  };

  // 4. CONFIGURACION Y SOPORTE
  const configuracion: NavCategory = {
    label: "CONFIGURACIÓN Y SOPORTE",
    icon: Settings,
    roles: ['Administrador'],
    items: [
      { href: '/dashboard/admin/users', label: 'Usuarios', icon: Users },
      { href: '/dashboard/admin/clients', label: 'Clientes', icon: Building2 },
      { href: '/dashboard/admin/ideal-times', label: 'Tiempos Ideales (V1)', icon: Clock },
      { href: '/dashboard/admin/ideal-times-lab', label: 'Laboratorio de Tiempos (V2)', icon: Microscope },
      { href: '/dashboard/admin/records-editor-ot', label: 'Editor Registros (OT)', icon: FileClock },
      { href: '/dashboard/admin/records-editor-operator', label: 'Editor Registros (Personal)', icon: FileClock },
      { href: '/dashboard/admin/debug', label: 'Soporte Técnico', icon: Bug },
      { 
        label: "Simulaciones y Lab",
        icon: TestTube2,
        subItems: [
          { href: '/dashboard/admin/forms-mockup', label: 'Simulador Documentos', icon: FileText },
          { href: '/dashboard/admin/bench-terminal', label: 'Terminal de Banco', icon: Tablet },
          { href: '/dashboard/admin/sections-mockup', label: 'Calculadora Secciones', icon: Calculator },
          { href: '/dashboard/admin/costs-mockup', label: 'Simulador de Costos', icon: HandCoins },
        ]
      }
    ]
  };

  // VISTA OPERARIO (Mantiene su estilo simplificado)
  const operarioItems = [
    { href: '/dashboard/tasks', label: 'Nueva Tarea', icon: PlusCircle },
    { href: '/dashboard/tasks/current', label: 'Tarea en Curso', icon: ClipboardCheck },
    { href: '/dashboard/tasks/suspended', label: 'Tareas Suspendidas', icon: PauseCircle },
    { href: '/dashboard/tasks/assigned', label: 'Tareas Asignadas', icon: CheckCircle, id: 'assigned' },
  ];

  const categories = [operativa, administrativa, almacen, configuracion].filter(cat => cat.roles.includes(user.role));

  const handleLinkClick = () => {
    if (isMobile) {
      setOpenMobile(false);
    }
  };
  
  const getBadgeCount = (id?: string) => {
      if (user.role === 'Operario' && id === 'assigned') return assignedTasksCount;
      if (user.role === 'Administrador' || user.role === 'Coordinador') {
        if(id === 'authorizations') return pendingAuthsCount + pendingCollabsCount;
        if(id === 'suspended') return suspendedTasksCount;
        if(id === 'quotations') return pendingQuotationsCount;
      }
      if (id === 'requirements') return pendingRequirementsCount;
      if (id === 'repuestos') return incompleteVouchersCount;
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
          {user.role === 'Operario' ? (
            operarioItems.map(item => (
              <SidebarMenuItem key={item.href}>
                <Link href={item.href} onClick={handleLinkClick}>
                  <SidebarMenuButton isActive={pathname === item.href}>
                    <item.icon className="h-5 w-5 mr-3" />
                    <span>{item.label}</span>
                    {getBadgeCount(item.id) > 0 && <SidebarMenuBadge>{getBadgeCount(item.id)}</SidebarMenuBadge>}
                  </SidebarMenuButton>
                </Link>
              </SidebarMenuItem>
            ))
          ) : (
            categories.map((category) => (
              <Collapsible key={category.label} className="w-full mb-2">
                <CollapsibleTrigger asChild>
                  <SidebarMenuButton className="w-full justify-between group hover:bg-muted/50">
                    <div className="flex items-center gap-2">
                      <category.icon className="h-5 w-5 text-accent" />
                      <span className="text-[11px] font-black uppercase tracking-wider">{category.label}</span>
                    </div>
                    <ChevronDown className="h-4 w-4 transition-transform group-data-[state=open]:rotate-180" />
                  </SidebarMenuButton>
                </CollapsibleTrigger>
                <CollapsibleContent>
                  <div className="pl-4 pt-1 space-y-1 border-l ml-4 border-accent/40">
                    {category.items.map(item => (
                      <div key={item.label}>
                        {item.subItems ? (
                          <Collapsible className="w-full">
                            <CollapsibleTrigger asChild>
                              <SidebarMenuButton className="h-9 w-full justify-between group/sub">
                                <div className="flex items-center">
                                  <item.icon className="h-4 w-4 mr-2" />
                                  <span className="text-sm">{item.label}</span>
                                </div>
                                <ChevronDown className="h-3 w-3 transition-transform group-data-[state=open]/sub:rotate-180" />
                              </SidebarMenuButton>
                            </CollapsibleTrigger>
                            <CollapsibleContent>
                              <SidebarMenuSub className="ml-4 border-l border-muted">
                                {item.subItems.map(sub => (
                                  <SidebarMenuSubItem key={sub.href}>
                                    <Link href={sub.href!} onClick={handleLinkClick}>
                                      <SidebarMenuSubButton isActive={pathname === sub.href} className="h-8">
                                        <sub.icon className="h-3.5 w-3.5 mr-2 opacity-70" />
                                        <span className="text-[11px] truncate">{sub.label}</span>
                                      </SidebarMenuSubButton>
                                    </Link>
                                  </SidebarMenuSubItem>
                                ))}
                              </SidebarMenuSub>
                            </CollapsibleContent>
                          </Collapsible>
                        ) : (
                          <SidebarMenuItem>
                            <Link href={item.href!} onClick={handleLinkClick}>
                              <SidebarMenuButton isActive={pathname === item.href} className="h-9">
                                <item.icon className="h-4 w-4 mr-2" />
                                <span className="text-sm">{item.label}</span>
                                {getBadgeCount(item.id) > 0 && <SidebarMenuBadge>{getBadgeCount(item.id)}</SidebarMenuBadge>}
                              </SidebarMenuButton>
                            </Link>
                          </SidebarMenuItem>
                        )}
                      </div>
                    ))}
                  </div>
                </CollapsibleContent>
              </Collapsible>
            ))
          )}
        </SidebarMenu>
      </SidebarContent>
    </>
  );
}
