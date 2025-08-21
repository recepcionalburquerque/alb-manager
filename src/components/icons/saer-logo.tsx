// src/components/icons/saer-logo.tsx
import type { HTMLAttributes } from 'react';
import { cn } from '@/lib/utils';

export function SaerLogo(props: HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      {...props}
      className={cn(
        'flex items-center justify-center text-sm bg-gray-200 text-gray-800 border border-gray-300 rounded-md h-full',
        props.className
      )}
    >
      <span>SAER</span>
    </div>
  );
}

    
