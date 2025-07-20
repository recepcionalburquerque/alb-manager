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
        <g>
          <polygon points="65,45 75,30 65,25" style={{ fill: '#34495E' }} />
          <polygon points="50,15 85,80 15,80" style={{ fill: '#E67E22' }} />
        </g>
      </svg>
    </div>
  );
}
