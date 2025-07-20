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
      >
        <defs>
          <linearGradient id="logoGradient" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" style={{ stopColor: '#E67E22', stopOpacity: 1 }} />
            <stop offset="100%" style={{ stopColor: '#F39C12', stopOpacity: 1 }} />
          </linearGradient>
        </defs>
        <path
          d="M10 90 L50 15 L70 50 L90 90 Z"
          fill="url(#logoGradient)"
        />
        <path
          d="M70 50 L70 30 L80 35 Z"
          fill="currentColor"
        />
      </svg>
    </div>
  );
}
