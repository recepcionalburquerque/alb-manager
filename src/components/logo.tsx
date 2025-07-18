import Image from 'next/image';
import type { HTMLAttributes } from 'react';

// The component now accepts standard HTML div props.
// The className will be passed to the container div.
export function Logo(props: HTMLAttributes<HTMLDivElement>) {
  return (
    <div {...props}>
      <Image
        src="/logo.png"
        alt="OT Manager Logo"
        width={64}
        height={64}
        // These styles ensure the image fits within the container
        // defined by the parent component's className.
        className="h-full w-full object-contain"
      />
    </div>
  );
}
