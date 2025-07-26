import React from 'react';
import { SidebarProvider, Sidebar, SidebarInset } from '@/components/ui/sidebar';
import { DashboardNav } from '@/components/dashboard-nav';
import { UserMenu } from '@/components/user-menu';

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <SidebarProvider>
      <Sidebar>
        <DashboardNav />
      </Sidebar>
      <SidebarInset>
        <div className="flex h-screen w-full flex-col">
          <header className="sticky top-0 z-30 flex h-14 items-center gap-4 border-b bg-background px-4 sm:static sm:h-auto sm:border-0 sm:bg-transparent sm:px-6">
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
             <div className="flex-1 p-4 md:p-6 lg:p-8">
                {children}
             </div>
          </main>
        </div>
      </SidebarInset>
    </SidebarProvider>
  );
}
