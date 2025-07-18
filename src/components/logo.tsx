import type { SVGProps } from 'react';

export function Logo(props: SVGProps<SVGSVGElement>) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      {...props}
    >
      {/* Gear shape */}
      <path d="M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z" />
      <path d="M12 20.5a8.5 8.5 0 1 0 0-17 8.5 8.5 0 0 0 0 17Z" />
      <path d="M12 4V2" />
      <path d="M12 22v-2" />
      <path d="m18.36 5.64-1.41-1.41" />
      <path d="m7.05 18.36-1.41-1.41" />
      <path d="M20 12h2" />
      <path d="M2 12h2" />
      <path d="m18.36 18.36-1.41-1.41" />
      <path d="m7.05 5.64-1.41-1.41" />
      
      {/* 'A' shape */}
      <path d="M12 15.5V14" />
      <path d="m10.5 14 1.5-3 1.5 3" />
      <path d="M9.5 14h5" />
    </svg>
  );
}