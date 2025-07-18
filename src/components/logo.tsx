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
          d="M50 0L95.5 27.25V81.75L50 100L4.5 81.75V27.25L50 0Z"
          fill="url(#logoGradient)"
        />
        <path
          d="M71 74H62.375L50 45.4375L37.625 74H29L50 35L71 74Z"
          fill="white"
        />
        <path
          d="M50 56.875L40.75 74H59.25L50 56.875Z"
          fill="white"
        />
      </svg>
    </div>
  );
}
