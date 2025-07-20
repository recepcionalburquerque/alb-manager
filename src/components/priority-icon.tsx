
'use client';

import type { Priority } from '@/app/dashboard/ots/page';
import { cn } from '@/lib/utils';

interface PriorityIconProps {
  priority?: Priority;
  className?: string;
}

export function PriorityIcon({ priority, className }: PriorityIconProps) {
  if (!priority || priority === 'Normal') return null;

  const configs = {
    Alto: {
      color: 'text-yellow-500 fill-yellow-500',
      content: '!!',
      size: 'h-12 w-12',
      fontSize: 'text-[1.75rem]'
    },
    Urgente: {
      color: 'text-red-500 fill-red-500',
      content: '!!!',
      size: 'h-12 w-12',
      fontSize: 'text-[1.75rem]'
    },
  };

  const config = configs[priority];
  if (!config) return null;

  const textShadowStyle = {
    textShadow: 'rgb(0, 0, 0) 1px 0px 0px, rgb(0, 0, 0) 0.540302px 0.841471px 0px, rgb(0, 0, 0) -0.416147px 0.909297px 0px, rgb(0, 0, 0) -0.989992px 0.14112px 0px, rgb(0, 0, 0) -0.653644px -0.756802px 0px, rgb(0, 0, 0) 0.283662px -0.958924px 0px, rgb(0, 0, 0) 0.96017px -0.279415px 0px',
  };

  return (
    <div className={cn('relative flex items-center justify-center', config.size, className)}>
      <svg
        className={cn('absolute', config.color)}
        viewBox="0 0 100 100"
        xmlns="http://www.w3.org/2000/svg"
        fill="currentColor"
      >
        <path 
            d="M 50,5 C 52,5 55,8 55,8 L 95,85 C 96,87 95,90 92,90 L 8,90 C 5,90 4,87 5,85 L 45,8 C 45,8 48,5 50,5 Z"
            stroke="black"
            strokeWidth="3"
            strokeLinejoin="round"
        />
      </svg>
      <span
        className={cn('relative text-white font-bold', config.fontSize)}
        style={textShadowStyle}
      >
        {config.content}
      </span>
    </div>
  );
}
