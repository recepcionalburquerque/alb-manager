import type { HTMLAttributes } from 'react';

// The component now accepts standard HTML div props.
// The className will be passed to the container div.
export function Logo(props: HTMLAttributes<HTMLDivElement>) {
  return (
    <div {...props}>
      <svg
        width="100"
        height="100"
        viewBox="0 0 100 100"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="h-full w-full"
      >
        <defs>
          <linearGradient id="logoGradient" x1="50" y1="0" x2="50" y2="100" gradientUnits="userSpaceOnUse">
            <stop stopColor="#F97316" />
            <stop offset="1" stopColor="#EA580C" />
          </linearGradient>
        </defs>
        <path
          d="M55.74 21.82C55.74 21.82 54.02 44.62 54.02 44.62C54.02 44.62 72.54 44.62 72.54 44.62C72.54 44.62 74.58 35.86 74.58 35.86C74.58 35.86 55.74 21.82 55.74 21.82Z"
          fill="url(#logoGradient)"
        />
        <path
          d="M25.42 56.55L38.82 77.87C38.82 77.87 50 37.5 50 37.5C50 37.5 62.15 22.13 62.15 22.13C62.15 22.13 29.83 0.67 29.83 0.67C29.83 0.67 25.2 2.5 25.2 2.5C25.2 2.5 25.42 56.55 25.42 56.55Z"
          fill="url(#logoGradient)"
        />
      </svg>
    </div>
  );
}
