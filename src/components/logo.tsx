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
          <path
            d="M 50,15 L 90,90 L 10,90 Z"
            style={{ fill: '#E67E22' }}
          />
          <path
            d="M 70,50 L 80,35 L 70,30 Z"
            style={{ fill: '#34495E' }}
          />
        </g>
      </svg>
    </div>
  );
}