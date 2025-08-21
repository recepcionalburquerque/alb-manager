// src/components/icons/czerweny-logo.tsx
import type { HTMLAttributes } from 'react';
import { cn } from '@/lib/utils';
import Image from 'next/image';

export function CzerwenyLogo(props: HTMLAttributes<HTMLDivElement>) {
  const czerwenyLogoSrc = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAIAAAABaCAMAAABHRa6wAAAABGdBTUEAALGPC/xhBQAAACBjSFJNAAB6JgAAgIQAAPoAAACA6AAAdTAAAOpgAAA6mAAAF3CculE8AAAAllBMVEUAAAAAZKYAZKYAZKcAgIAAcaoAZpkAgL8AbbYAVaoAVaoAYqgAZKcAZaUAZagAZKcAZaUAZKcAZKYAZKYAZKYAZKYAAP8AZqgAYKoAZqcAZKYAZKYAZKYAZKIAY6cAZKYAZKcAZKYAY6YAZKYAZKYAY6YAY6UAZKYAZaYAZaUAZKcAYaQAZaYAZKYAZKYAZKYAZKb///+gg9ERAAAAMHRSTlMA/vveAgkFBAcGA0aWjknbuWvt7/T6ASMYN+Ok4iFdo5wXfsLY2j66nVuzKiu/ycugCXrBAAAAAWJLR0Qx2dsdcgAAAAd0SU1FB+YHFRAfK6TufSwAAADsSURBVGje7drHDoJAFIVhVLAXUOxi7/39n87VXBZMJhggY+J/lmduyLeamwBO6W03DgAAAADEgLKVxICKYycAAAAAoAG4nkpVupp0rnR1z5CGjDVNY54O0JLbuS1dR7qudD3THe/LWJByFwAAAABAFkBfZWAEhDI3zBkwUtXYCAik8wEAAAAgZ8BEZWoJkHIXAAAAAEBxgFkyczu7QBcAAAAASAtYRCpLOV1JtzYComQ2GsBWTncZvhkV9n4AAAAAfwvYH77MUZ58Mo2dZeyiOQ1jgJ1cAQAAACAG3O428uBHJgAAAPwQ4Pmymw/d1NTQfvhpOAAAACV0RVh0ZGF0ZTpjcmVhdGUAMjAyMi0wNy0yMVQxNjozMTo0MyswMDowMOzOApwAAAAldEVYdGRhdGU6bW9kaWZ5ADIwMjItMDctMjFUMTY6MzE6NDMrMDA6MDCdk7ogAAAAAElFTkSuQmCC";
  
  return (
    <div
      {...props}
      className={cn(
        'relative flex items-center justify-center h-full w-full',
        props.className
      )}
    >
      <Image 
        src={czerwenyLogoSrc} 
        alt="Czerweny Logo"
        layout="fill"
        objectFit="contain"
        data-ai-hint="czerweny logo"
      />
    </div>
  );
}
