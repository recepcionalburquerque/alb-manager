
import type { HTMLAttributes } from 'react';
import { cn } from '@/lib/utils';

export function WegLogo(props: HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      {...props}
      className={cn(
        'flex items-center justify-center',
        props.className
      )}
    >
        <svg 
            xmlns="http://www.w3.org/2000/svg" 
            viewBox="0 0 240 50" 
            fill="currentColor"
            preserveAspectRatio="xMidYMid meet"
            className="h-full w-full"
        >
            <path d="M22.18,17.28l-6.8,15.44H8.58l6.8-15.44H2.45V14h22.93v3.28H22.18z M3.08,42.5h7.2l3.4-7.79l3.4,7.79h7.2l-7-15.82l-3.6,8.12l-3.6-8.12L3.08,42.5z M37,17.28l-6.8,15.44H23.4l6.8-15.44H17.28V14H40.2v3.28H37z M52.5,14h20.6v3.3H55.8v9.4h15.9v3.3H55.8v9.2h17.3v3.3H52.5V14z M81.1,14h23.7v3.3h-9.9v25.2h-3.9V17.3h-9.9V14z M116.3,14h3.9v28.5h-3.9V14z M131.2,14h20.5c6.3,0,9.9,3.7,9.9,8.9c0,5.3-3.6,8.9-9.9,8.9h-16.7v10.7h-3.9V14zm16.7,14.6c4.1,0,6.2-2.6,6.2-5.6s-2.1-5.6-6.2-5.6h-12.8v11.2h12.8z M171.2,14h22.9l-4.1,9.4l4.1,9.4h-4.4l-2.9-6.7h-9.4l-2.9,6.7h-4.4l4.1-9.4l-4.1-9.4h4.4l2.9,6.7h9.4L171.2,14z M204.9,23.3c0-5.3,3.8-9.3,10-9.3s10,4,10,9.3c0,5.3-3.8,9.3-10,9.3S204.9,28.6,204.9,23.3zm20,0c0-3.4-2.3-6-6.1-6s-6.1,2.6-6.1,6s2.3,6,6.1,6S224.9,26.7,224.9,23.3z"></path>
        </svg>
    </div>
  );
}
