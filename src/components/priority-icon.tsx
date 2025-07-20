
'use client';

import type { Priority } from '@/app/dashboard/ots/page';
import { cn } from '@/lib/utils';
import { AlertTriangle } from 'lucide-react';

interface PriorityIconProps {
  priority?: Priority;
  className?: string;
}

export function PriorityIcon({ priority, className }: PriorityIconProps) {
  if (!priority || priority === 'Normal') return null;

  const config = {
    Alto: { iconCount: 2, color: 'text-yellow-500' },
    Urgente: { iconCount: 3, color: 'text-red-500' },
  };

  const { iconCount, color } = config[priority] || { iconCount: 0, color: '' };

  return (
    <div className={cn('flex items-center gap-0.5', className, color)}>
      {Array.from({ length: iconCount }).map((_, i) => (
        <AlertTriangle key={i} className="h-4 w-4 fill-current" />
      ))}
    </div>
  );
}
