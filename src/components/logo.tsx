import type { HTMLAttributes } from 'react';
import { cn } from '@/lib/utils';

export function Logo(props: HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      {...props}
      className={cn(
        'flex h-full w-full items-center justify-center',
        props.className
      )}
    >
      <svg
        width="100%"
        height="100%"
        viewBox="0 0 100 100"
        xmlns="http://www.w3.org/2000/svg"
        preserveAspectRatio="xMidYMid meet"
      >
        <g fill="hsl(var(--primary))">
          <path d="M50 15 L85 85 L65 85 L50 55 L35 85 L15 85 Z" />
        </g>
      </svg>
    </div>
  );
}
