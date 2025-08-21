// src/components/icons/czerweny-logo.tsx
import type { HTMLAttributes } from 'react';
import { cn } from '@/lib/utils';

export function CzerwenyLogo(props: HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      {...props}
      className={cn(
        'h-8 w-20 bg-gray-200 border border-gray-300 rounded-md',
        props.className
      )}
    />
  );
}
