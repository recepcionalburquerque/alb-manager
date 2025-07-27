// src/components/priority-icon.tsx
'use client';

import type { Priority } from '@/app/dashboard/ots/page';
import { cn } from '@/lib/utils';
import React from 'react';

const HighPriorityIcon = ({ ...props }) => (
    <svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg" {...props}>
      <path 
        d="M 50,5 C 52,5 55,8 55,8 L 95,85 C 96,87 95,90 92,90 L 8,90 C 5,90 4,87 5,85 L 45,8 C 45,8 48,5 50,5 Z" 
        fill="currentColor"
        stroke="black"
        strokeWidth="5"
        strokeLinejoin="round"
      />
      <g fill="white" stroke="black" strokeWidth="5" strokeLinejoin="round" paintOrder="stroke">
        {/* First ! */}
        <path d="M 48 66 V 35 H 39 V 66 Z" />
        <path d="M 48 80 V 71 H 39 V 80 Z" />
        {/* Second ! */}
        <path d="M 61 66 V 35 H 52 V 66 Z" />
        <path d="M 61 80 V 71 H 52 V 80 Z" />
      </g>
    </svg>
);

const UrgentPriorityIcon = ({ ...props }) => (
    <svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg" {...props}>
      {/* EXACT SAME ROUNDED TRIANGLE PATH AS THE OTHER ICON */}
      <path 
        d="M 50,5 C 52,5 55,8 55,8 L 95,85 C 96,87 95,90 92,90 L 8,90 C 5,90 4,87 5,85 L 45,8 C 45,8 48,5 50,5 Z" 
        fill="currentColor"
        stroke="black"
        strokeWidth="5"
        strokeLinejoin="round"
      />
      <g fill="white" stroke="black" strokeWidth="5" strokeLinejoin="round" paintOrder="stroke">
        {/* The three exclamation marks with adjusted horizontal spacing */}
        {/* First ! */}
        <path d="M 42 66 V 35 H 33 V 66 Z" />
        <path d="M 42 80 V 71 H 33 V 80 Z" />
        {/* Second ! */}
        <path d="M 54 66 V 35 H 45 V 66 Z" />
        <path d="M 54 80 V 71 H 45 V 80 Z" />
        {/* Third ! */}
        <path d="M 66 66 V 35 H 57 V 66 Z" />
        <path d="M 66 80 V 71 H 57 V 80 Z" />
      </g>
    </svg>
);


interface PriorityIconProps {
  priority?: Priority;
  className?: string;
}

export function PriorityIcon({ priority, className }: PriorityIconProps) {
  if (!priority || priority === 'Normal') return null;

  const configs = {
    Alto: {
      color: 'text-yellow-500 fill-yellow-500',
      icon: <HighPriorityIcon />,
      size: 'h-9 w-9',
    },
    Urgente: {
      color: 'text-red-500 fill-red-500',
      icon: <UrgentPriorityIcon />,
      size: 'h-9 w-9',
    },
  };

  const config = configs[priority];
  if (!config) return null;

  return (
    <div className={cn('relative flex items-center justify-center flex-shrink-0', config.size, config.color, className)}>
      {config.icon}
    </div>
  );
}
