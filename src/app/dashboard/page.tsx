
'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';

const AUTH_USER_KEY = 'authenticated_user';

export default function DashboardRedirect() {
  const router = useRouter();

  useEffect(() => {
    try {
        const storedUser = sessionStorage.getItem(AUTH_USER_KEY);
        if (storedUser) {
            const user = JSON.parse(storedUser);
            switch (user.role) {
                case 'Administrador':
                    router.replace('/dashboard/admin');
                    break;
                case 'Coordinador':
                    router.replace('/dashboard/overview');
                    break;
                case 'Operario':
                    router.replace('/dashboard/tasks');
                    break;
                default:
                    // Fallback for any other case or if role is undefined
                    router.replace('/dashboard/tasks');
            }
        } else {
            // If no user is found, redirect to login
            router.replace('/');
        }
    } catch (e) {
        console.error('Failed to parse user from sessionStorage', e);
        // If there's an error parsing, it's safer to redirect to login
        router.replace('/');
    }
  }, [router]);

  return (
    <div className="flex h-full w-full items-center justify-center">
      <p>Redirigiendo...</p>
    </div>
  );
}
