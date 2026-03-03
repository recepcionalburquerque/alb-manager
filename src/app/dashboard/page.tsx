// src/app/dashboard/page.tsx
'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useTabSession } from '@/hooks/use-tab-session';


export default function DashboardRedirect() {
  const router = useRouter();
  const { loadUser } = useTabSession();

  useEffect(() => {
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
                router.replace('/dashboard/repuestos');
                break;
            case 'Operario':
                router.replace('/dashboard/tasks');
                break;
            case 'Totem':
                router.replace('/dashboard/totem');
                break;
            default:
                router.replace('/dashboard/tasks');
        }
    } else {
        router.replace('/');
    }
  }, [router, loadUser]);

  return (
    <div className="flex h-full w-full items-center justify-center">
      <p>Redirigiendo...</p>
    </div>
  );
}
