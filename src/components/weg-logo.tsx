// src/components/weg-logo.tsx
import type { HTMLAttributes } from 'react';
import { cn } from '@/lib/utils';
import Image from 'next/image';

export function WegLogo(props: HTMLAttributes<HTMLDivElement>) {
  const wegLogoSrc = "data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCAyNDAgNTAiIGZpbGw9ImN1cnJlbnRDb2xvciIgcHJlc2VydmVBc3BlY3RSYXRpbz0ieE1pZFlNaWQgbWVldCIgY2xhc3M9ImggZnVsbCB3IGZ1bGwiPjxwYXRoIGQ9Ik0yMi4xOCwxNy4yOGwtNi44LDE1LjQ0SDguNThsNi44LTE1LjQ0SDIuNDVWMTRoMjIuOTN2My4yOEgyMi4xOHogTTMuMDgsNDIuNWg3LjJsMy40LTcuNzl MjAuNDgsNDIuNWg3LjJsLTctMTUuODJsLTMuNiw4LjEybC0zLjYtOC4xMkwzLjA4LDQyLjV6IE0zNywxNy4yOGwtNi44LDE1LjQ0SDIzLjRsNi44LTE1LjQ0SDE3LjI4VjE0SDQwLjJ2My4yOEgzN3ogTTUyLjUsMTRoMjAuNnYzLjNINTUuOHY5LjRoMTUuOXYzLjNINTUuOHY5LjJoMTcuM3YzLjNINTIuNVYxNHogTTgxLjEsMTRoMjMuN3YzLjNoLTkuOXYyNS4yaC0zLjlWMTcuM2gtOS45VjE0eiBNMTE2LjMsMTRoMy45djI4LjVoLTMuOVYxNHogTTEzMS4yLDE0aDIwLjVjNi4zLDAsOS45LDMuNyw5LjksOC45YzAsNS4zLTMuNiw4LjktOS45LDguOWgtMTYuN3YxMC43aC0zLjlWMTZ6bTE2LjcsMTQuNmM0LjEsMCw2LjItMi42LDYuMi01LjZzLTIuMS01LjYtNi4yLTUuNmgtMTIuOHYxMS4yaDEyLjh6IE0xNzEuMiwxNGgyMi45bC00LjEsOS40bDQuMSw5LjRoLTQuNGwtMi45LTYuN2gtOS40bC0yLjksNi43aC00LjRsNC4xLTkuNGwtNC4xLTkuNGg0LjRsMi45LDYuN2g5LjRMMTcxLjIsMTR6IE0yMDQuOSwyMy4zYzAtNS4zLDMuOC05LjMsMTAtOS4zczEwLDQsMTAsOS4zYzAsNS4zLTMuOCw5LjMtMTAsOS4zUzIwNC45LDI4LjYsMjA0LjksMjMuM3ptMjAsMGMwLTMuNC0yLjMtNi02LjEtNnM LTYuMSwyLjYtNi4xLDZzMi4zLDYsNi4xLDZTMjI0LjksMjYuNywyMjQuOSwyMy4zej0iPjwvcGF0aD48L3N2Zz4=";

  return (
    <div
      {...props}
      className={cn(
        'relative h-8 w-20',
        props.className
      )}
    >
      <Image 
          src={wegLogoSrc} 
          alt="WEG Logo"
          layout="fill"
          objectFit="contain"
          data-ai-hint="WEG logo"
      />
    </div>
  );
}
