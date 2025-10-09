// src/app/dashboard/reports/technical-reports/template/layout.tsx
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
      <body className={cn("font-body antialiased", fontBody.variable, fontHeadline.variable)}>
        {children}
      </body>
    </html>
  );
}
