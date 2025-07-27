// src/components/priority-icon.tsx
'use client';

import type { Priority } from '@/app/dashboard/ots/page';
import { cn } from '@/lib/utils';
import React from 'react';

interface PriorityIconProps {
  priority?: Priority;
  className?: string;
}

const textStyle: React.CSSProperties = {
  fontFamily: 'Arial, sans-serif',
  fontWeight: 'bold',
  fill: 'white',
  stroke: 'black',
  strokeWidth: '2.5px',
  paintOrder: 'stroke',
  textAnchor: 'middle',
};

const HighPriorityIcon = () => (
    <svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
      <path
        d="M 50,5 C 52,5 55,8 55,8 L 95,85 C 96,87 95,90 92,90 L 8,90 C 5,90 4,87 5,85 L 45,8 C 45,8 48,5 50,5 Z"
        fill="currentColor"
        stroke="black"
        strokeWidth="3"
        strokeLinejoin="round"
      />
      <text x="50" y="72" style={{...textStyle, fontSize: '48px'}}>!!</text>
    </svg>
);

const UrgentPriorityIcon = () => {
    // By forcing the textLength to be shorter, we prevent the wider "!!!" text
    // from shrinking the parent SVG container, thus keeping the triangle the same size.
    return (
        <svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
          <path
            d="M 50,5 C 52,5 55,8 55,8 L 95,85 C 96,87 95,90 92,90 L 8,90 C 5,90 4,87 5,85 L 45,8 C 45,8 48,5 50,5 Z"
            fill="currentColor"
            stroke="black"
            strokeWidth="3"
            strokeLinejoin="round"
          />
          <text x="50" y="72" textLength="55" lengthAdjust="spacingAndGlyphs" style={{...textStyle, fontSize: '48px'}}>!!!</text>
        </svg>
    );
};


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
