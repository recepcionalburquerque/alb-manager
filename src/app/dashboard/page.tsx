'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';

export default function DashboardRedirect() {
  const router = useRouter();

  useEffect(() => {
    router.replace('/dashboard/tasks');
  }, [router]);

  return (
    <div className="flex h-full w-full items-center justify-center">
      <p>Redirigiendo...</p>
    </div>
  );
}
