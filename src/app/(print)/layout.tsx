
// src/app/(print)/layout.tsx
import '@/app/globals.css';
import { Inter, Montserrat } from 'next/font/google';
import { cn } from '@/lib/utils';

const fontBody = Inter({ 
  subsets: ['latin'],
  variable: '--font-body',
});

const fontHeadline = Montserrat({
  subsets: ['latin'],
  variable: '--font-headline',
  weight: ['400', '700', '900'],
});

export default function PrintLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="es" suppressHydrationWarning>
      <body className={cn("font-body antialiased bg-white text-black", fontBody.variable, fontHeadline.variable)}>
        {children}
      </body>
    </html>
  );
}
