// src/components/icons/mec-logo.tsx
import type { HTMLAttributes } from 'react';
import { cn } from '@/lib/utils';

export function MecLogo(props: HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      {...props}
      className={cn(
        'flex items-center justify-center text-sm bg-gray-200 text-gray-800 border border-gray-300 rounded-md h-full',
        props.className
      )}
    >
      <span>MEC</span>
    </div>
  );
}

    
