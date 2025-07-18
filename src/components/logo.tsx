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
        <path
          fill="currentColor"
          d="M82,3H18C9.7,3,3,9.7,3,18v64c0,8.3,6.7,15,15,15h64c8.3,0,15-6.7,15-15V18C97,9.7,90.3,3,82,3z M82,85H18c-1.7,0-3-1.3-3-3V18c0-1.7,1.3-3,3-3h64c1.7,0,3,1.3,3,3v64C85,83.7,83.7,85,82,85z"
        />
        <path
          fill="currentColor"
          d="M26.2,55.4l15.5-19.8c0.8-1,2.2-1.1,3.1-0.2l12.7,11.5l11.1-13.4c0.8-1,2.3-0.9,3.1,0.1l7.8,10.2V73c0,1.1-0.9,2-2,2H23V64.6L26.2,55.4z"
        />
        <circle fill="currentColor" cx="37.5" cy="32.5" r="5.5" />
        <text
          x="50"
          y="93"
          textAnchor="middle"
          fontSize="24"
          fill="hsl(var(--accent))"
          fontFamily="monospace"
          fontWeight="bold"
        >
          OT
        </text>
      </svg>
    </div>
  );
}
