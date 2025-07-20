import type { HTMLAttributes } from 'react';
import Image from 'next/image';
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
      <Image
        src="/logo.png"
        alt="OT Manager Logo"
        width={50}
        height={50}
        priority
      />
    </div>
  );
}
