// src/components/icons/mec-logo.tsx
import type { HTMLAttributes } from 'react';
import { cn } from '@/lib/utils';

export function MecLogo(props: HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      {...props}
      className={cn(
        'flex items-center justify-center',
        props.className
      )}
    >
      {/* PEGUE SU CÓDIGO SVG DE MEC AQUÍ */}
      {/* Asegúrese de que el SVG no tenga atributos de ancho (width) o alto (height) fijos para que sea responsive. */}
      {/* Puede mantener el viewBox. */}
    </div>
  );
}
