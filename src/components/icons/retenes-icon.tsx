// src/components/icons/retenes-icon.tsx
import type { SVGProps } from 'react';
import { cn } from '@/lib/utils';

export function RetenesIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg 
        width="24" 
        height="24" 
        viewBox="0 0 24 24" 
        fill="none" 
        stroke="currentColor" 
        strokeWidth="2" 
        strokeLinecap="round" 
        strokeLinejoin="round" 
        {...props}
        className={cn(props.className)}
    >
        <circle cx="12" cy="12" r="10" />
        <circle cx="12" cy="12" r="4" strokeWidth="2.5" />
    </svg>
  );
}
