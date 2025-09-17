'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useTabSession } from '@/hooks/use-tab-session';


export default function DashboardRedirect() {
  const router = useRouter();
  const { user, loadUser } = useTabSession();

  useEffect(() => {
    // We call loadUser explicitly here to get the most up-to-date user
    // for this specific tab session on initial load.
    const currentUser = loadUser();
    
    if (currentUser) {
        switch (currentUser.role) {
            case 'Administrador':
                router.replace('/dashboard/admin');
                break;
            case 'Coordinador':
                router.replace('/dashboard/admin/calendar');
                break;
            case 'Comprador':
                router.replace('/dashboard/ots');
                break;
            case 'Operario':
                router.replace('/dashboard/tasks');
                break;
            default:
                router.replace('/dashboard/tasks');
        }
    } else {
        // If no user is found for this tab, redirect to login
        router.replace('/');
    }
  }, [router, loadUser]);

  return (
    <div className="flex h-full w-full items-center justify-center">
      <p>Redirigiendo...</p>
    </div>
  );
}
