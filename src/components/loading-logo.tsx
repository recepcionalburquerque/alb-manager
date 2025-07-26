// src/components/loading-logo.tsx
import type { HTMLAttributes } from 'react';
import { cn } from '@/lib/utils';

export function LoadingLogo(props: HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      {...props}
      className={cn(
        'relative h-24 w-24',
        props.className
      )}
    >
      <svg
        width="100%"
        height="100%"
        viewBox="0 0 100 100"
        xmlns="http://www.w3.org/2000/svg"
        className="absolute inset-0 text-muted"
        fill="currentColor"
      >
        <path d="M50 5 L95 95 L75 95 L50 45 L25 95 L5 95 Z" />
      </svg>
      <svg
        width="100%"
        height="100%"
        viewBox="0 0 100 100"
        xmlns="http://www.w3.org/2000/svg"
        className="absolute inset-0 text-accent animate-fill"
        fill="currentColor"
      >
        <path d="M50 5 L95 95 L75 95 L50 45 L25 95 L5 95 Z" />
      </svg>
    </div>
  );
}
