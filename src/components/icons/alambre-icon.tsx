// src/components/icons/alambre-icon.tsx
import type { SVGProps } from 'react';
import { cn } from '@/lib/utils';

export function AlambreIcon(props: SVGProps<SVGSVGElement>) {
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
        <path d="M7.5 12a4.5 4.5 0 1 1 9 0 4.5 4.5 0 1 1-9 0" />
        <path d="M12 7.5A4.5 4.5 0 1 0 7.5 12" />
        <path d="M12 16.5A4.5 4.5 0 1 1 16.5 12" />
    </svg>
  );
}
