
'use client';

import React, { useState, useEffect } from 'react';
import { SidebarProvider, Sidebar, SidebarInset } from '@/components/ui/sidebar';
import { DashboardNav } from '@/components/dashboard-nav';
import { UserMenu } from '@/components/user-menu';
import { onAppSettingsChange } from '@/lib/firestore';
import type { AppSettings } from '@/lib/types';
import { useTabSession } from '@/hooks/use-tab-session';
import { AppSettingsContext } from '@/hooks/use-app-settings';


// This provider component fetches and provides the global settings.
function AppSettingsProvider({ children }: { children: React.ReactNode }) {
  const [settings, setSettings] = useState<AppSettings | null>(null);
  const { user } = useTabSession();

  useEffect(() => {
    // Only set up the listener if a user is logged in
    if (user) {
      const unsubscribe = onAppSettingsChange((newSettings) => {
        setSettings(newSettings);
      });

      // Cleanup listener on component unmount or user logout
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
  return (
    <AppSettingsProvider>
      <SidebarProvider>
        <Sidebar>
          <DashboardNav />
        </Sidebar>
        <SidebarInset>
          <div className="flex w-full flex-col min-h-screen">
            <header className="sticky top-0 z-30 flex h-14 items-center gap-4 border-b bg-background px-6 sm:static sm:h-auto sm:border-0 sm:bg-transparent">
               <div className="md:hidden">
                  {/* Mobile sidebar trigger can go here if needed in the future */}
               </div>
               <div className="relative flex-1 md:grow-0">
                  {/* Search bar can go here in the future */}
               </div>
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
