import type { HTMLAttributes } from 'react';
import { cn } from '@/lib/utils';

// The component now accepts standard HTML div props.
// The className will be passed to the container div.
export function Logo(props: HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      {...props}
      className={cn(
        'flex h-full w-full items-center justify-center border border-dashed bg-muted/50 text-muted-foreground',
        props.className
      )}
    >
      <span className="text-xs text-center">logo de mi empresa</span>
    </div>
  );
}
