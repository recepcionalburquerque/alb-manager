// src/components/priority-icon.tsx
'use client';

import type { Priority } from '@/app/dashboard/ots/page';
import { cn } from '@/lib/utils';
import React from 'react';

// Icon entirely drawn with SVG paths. Text is not selectable.
const HighPriorityIcon = () => (
    <svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
        <g stroke="black" strokeWidth="3" strokeLinejoin="round" fill="currentColor">
            <path d="M 50,5 L 95,85 L 5,85 Z" />
        </g>
        <g fill="white" stroke="black" strokeWidth="2.5" strokeLinejoin="round" paintOrder="stroke">
            {/* ! #1 */}
            <path d="M 42 62 V 42 H 36 V 62 Z" />
            <path d="M 42 72 V 66 H 36 V 72 Z" />
            {/* ! #2 */}
            <path d="M 64 62 V 42 H 58 V 62 Z" />
            <path d="M 64 72 V 66 H 58 V 72 Z" />
        </g>
    </svg>
);

// Icon entirely drawn with SVG paths. Text is not selectable.
const UrgentPriorityIcon = () => (
    <svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
        <g stroke="black" strokeWidth="3" strokeLinejoin="round" fill="currentColor">
            <path d="M 50,5 L 95,85 L 5,85 Z" />
        </g>
        <g fill="white" stroke="black" strokeWidth="2.5" strokeLinejoin="round" paintOrder="stroke">
            {/* ! #1 */}
            <path d="M 32 62 V 42 H 26 V 62 Z" />
            <path d="M 32 72 V 66 H 26 V 72 Z" />
            {/* ! #2 */}
            <path d="M 53 62 V 42 H 47 V 62 Z" />
            <path d="M 53 72 V 66 H 47 V 72 Z" />
            {/* ! #3 */}
            <path d="M 74 62 V 42 H 68 V 62 Z" />
            <path d="M 74 72 V 66 H 68 V 72 Z" />
        </g>
    </svg>
);


export function PriorityIcon({ priority, className }: PriorityIconProps) {
  if (!priority || priority === 'Normal') return null;

  const configs = {
    Alto: {
      color: 'text-yellow-500',
      icon: <HighPriorityIcon />,
      size: 'h-9 w-9',
    },
    Urgente: {
      color: 'text-red-500',
      icon: <UrgentPriorityIcon />,
      size: 'h-9 w-9',
    },
  };

  const config = configs[priority];
  if (!config) return null;

  return (
    <div className={cn('relative flex items-center justify-center', config.size, config.color, className)}>
      {config.icon}
    </div>
  );
}
