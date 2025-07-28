// src/components/loading-logo.tsx
import type { HTMLAttributes } from 'react';
import { cn } from '@/lib/utils';

export function LoadingLogo(props: HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      {...props}
      className={cn(
        'relative h-32 w-32',
        props.className
      )}
    >
      <svg
        width="100%"
        height="100%"
        viewBox="0 0 147 110"
        xmlns="http://www.w3.org/2000/svg"
        className="absolute inset-0 text-muted"
        fill="currentColor"
        preserveAspectRatio="xMidYMid meet"
      >
        <g transform="translate(0, -10)">
          <path d="M 74 19 L 75 20.5 L 117 110 Q 77.3 79.9 31 61.5 L 26.5 60 L 54.5 60 L 55 58.5 L 73 21 Z M 72 46 L 67 61 L 82 61 L 73 41 L 74 41 Z M 85 69 L 76 71 L 87 76 L 88 76,5 L 76 71 L 85 68 Z" />
          <path d="M 47.5 75 C 40 74, 57 76, 58 78.5 L 43.5 104 C 40 108, 35 110, 31 110 L 47.5 75 Z" />
        </g>
      </svg>
      <svg
        width="100%"
        height="100%"
        viewBox="0 0 147 110"
        xmlns="http://www.w3.org/2000/svg"
        className="absolute inset-0 text-accent animate-fill"
        fill="currentColor"
        preserveAspectRatio="xMidYMid meet"
      >
        <g transform="translate(0, -10)">
          <path d="M 74 19 L 75 20.5 L 117 110 Q 77.3 79.9 31 61.5 L 26.5 60 L 54.5 60 L 55 58.5 L 73 21 Z M 72 46 L 67 61 L 82 61 L 73 41 L 74 41 Z M 85 69 L 76 71 L 87 76 L 88 76,5 L 76 71 L 85 68 Z" />
          <path d="M 47.5 75 C 40 74, 57 76, 58 78.5 L 43.5 104 C 40 108, 35 110, 31 110 L 47.5 75 Z" />
        </g>
      </svg>
    </div>
  );
}
