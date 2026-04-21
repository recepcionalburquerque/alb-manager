// src/app/dashboard/layout.tsx
'use client';

import React, { useState, useEffect } from 'react';
import { usePathname } from 'next/navigation';
import { SidebarProvider, Sidebar, SidebarInset } from '@/components/ui/sidebar';
import { DashboardNav } from '@/components/dashboard-nav';
import { UserMenu } from '@/components/user-menu';
import { onAppSettingsChange } from '@/lib/firestore';
import type { AppSettings } from '@/lib/types';
import { useTabSession } from '@/hooks/use-tab-session';
import { AppSettingsContext } from '@/hooks/use-app-settings';

// Forzamos el renderizado dinámico para todo el dashboard. 
// Esto evita que Next.js intente ejecutar el código de Firebase durante la compilación estática.
export const dynamic = 'force-dynamic';

function AppSettingsProvider({ children }: { children: React.ReactNode }) {
  const [settings, setSettings] = useState<AppSettings | null>(null);
  const { user } = useTabSession();

  useEffect(() => {
    if (user) {
      const unsubscribe = onAppSettingsChange((newSettings) => {
        setSettings(newSettings);
      });
      return () => unsubscribe();
    }
  }, [user]);

  return (
    <AppSettingsContext.Provider value={settings}>
      {children}
    </AppSettingsContext.Provider>
  );
}


export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { user } = useTabSession();
  const pathname = usePathname();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);
  
  const isTotem = user?.role === 'Totem';
  const isBenchTerminal = pathname === '/dashboard/admin/bench-terminal';

  // Si aún no hemos montado en el cliente, renderizamos un layout con los providers 
  // pero sin elementos dinámicos pesados para asegurar una hidratación limpia.
  if (!mounted) {
    return (
      <AppSettingsProvider>
        <SidebarProvider defaultOpen={true}>
          <div className="flex w-full flex-col min-h-screen bg-background">
            <main className="flex-1 overflow-auto">
              {children}
            </main>
          </div>
        </SidebarProvider>
      </AppSettingsProvider>
    );
  }

  // Si es el modo Tótem o el Terminal de Banco, usamos un layout simplificado sin barra lateral
  if (isTotem || isBenchTerminal) {
    return (
      <AppSettingsProvider>
        <div className="flex w-full flex-col min-h-screen bg-background">
          <main className="flex-1 overflow-auto">
            {children}
          </main>
        </div>
      </AppSettingsProvider>
    );
  }

  return (
    <AppSettingsProvider>
      <SidebarProvider>
        <Sidebar>
          <DashboardNav />
        </Sidebar>
        <SidebarInset>
          <div className="flex w-full flex-col min-h-screen">
            <header className="sticky top-0 z-30 flex h-14 items-center gap-4 border-b bg-background px-6 sm:static sm:h-auto sm:border-0 sm:bg-transparent">
               <div className="md:hidden"></div>
               <div className="relative flex-1 md:grow-0"></div>
               <div className="flex flex-1 items-center justify-end gap-2">
                   <UserMenu />
               </div>
            </header>
            <main className="flex flex-1 flex-col overflow-auto">
               <div className="flex-1">
                  {children}
               </div>
            </main>
          </div>
        </SidebarInset>
      </SidebarProvider>
    </AppSettingsProvider>
  );
}