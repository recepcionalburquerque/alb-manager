import type { HTMLAttributes } from 'react';

// The component now accepts standard HTML div props.
// The className will be passed to the container div.
export function Logo(props: HTMLAttributes<HTMLDivElement>) {
  return (
    <div {...props}>
      <svg
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 100 100"
        className="h-full w-full"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="logoGradient" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" style={{ stopColor: 'hsl(16, 90%, 55%)', stopOpacity: 1 }} />
            <stop offset="100%" style={{ stopColor: 'hsl(30, 95%, 60%)', stopOpacity: 1 }} />
          </linearGradient>
        </defs>
        <path
          fill="url(#logoGradient)"
          d="M60.4,23.3L36,76.7H25.3l-5.6-17H51v-8.8H15.4L50,23.3H60.4z M80.3,76.7L59.2,23.3h-8.8L28.1,76.7H39L43,65.2h20.6l3.9,11.5 H80.3z M46.4,56.4L53.3,36l6.9,20.4H46.4z"
        />
      </svg>
    </div>
  );
}
