// src/app/dashboard/admin/crm/pdf-template/layout.tsx
// Este layout simple se asegura de que solo el contenido de la plantilla se renderice,
// sin la cabecera, sidebar, o cualquier otro elemento de la interfaz de la aplicación.
import '@/app/globals.css';
import { Inter, Montserrat } from 'next/font/google';
import { cn } from '@/lib/utils';

// Replicamos la configuración de fuentes del layout principal para consistencia visual
const fontBody = Inter({ 
  subsets: ['latin'],
  variable: '--font-body',
});

const fontHeadline = Montserrat({
  subsets: ['latin'],
  variable: '--font-headline',
  weight: ['400', '700'],
});

export default function PdfTemplateLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="es" suppressHydrationWarning>
      <body className={cn("font-body antialiased bg-muted", fontBody.variable, fontHeadline.variable)}>
        {children}
      </body>
    </html>
  );
}
