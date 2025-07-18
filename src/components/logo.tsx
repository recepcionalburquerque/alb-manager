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
          d="M62.15,22.13,38.82,77.87a2.5,2.5,0,0,1-4.7,0L25.33,56.54,2.5,97.5a2.5,2.5,0,0,1-4.33-2.5L25.2,2.5A2.5,2.5,0,0,1,29.83.67L97.5,64.17a2.5,2.5,0,0,1-2.17,4.33ZM50,37.5a2.5,2.5,0,0,1,0-5H71.32a2.5,2.5,0,0,1,0,5Z"
          fill="url(#logoGradient)"
        />
      </svg>
    </div>
  );
}
