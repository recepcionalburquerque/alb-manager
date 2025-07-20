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
            {/* Triángulo oscuro (detrás) */}
            <path
                d="M 65,45 L 75,30 L 65,25 Z"
                style={{ fill: '#34495E' }}
            />
            {/* Triángulo naranja (delante) */}
            <path
                d="M 50,15 L 85,80 L 15,80 Z"
                style={{ fill: '#E67E22' }}
            />
        </g>
      </svg>
    </div>
  );
}
