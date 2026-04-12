import type {Metadata} from 'next';
import './globals.css';
import { Toaster } from "@/components/ui/toaster"
import { Inter, Montserrat } from 'next/font/google';
import { cn } from '@/lib/utils';

export const metadata: Metadata = {
  title: 'ALB Manager - Sistema de Gestión',
  description: 'Gestión de Órdenes de Trabajo para Taller Electromecánico.',
  openGraph: {
    title: 'ALB Manager',
    description: 'Sistema de Gestión de Órdenes de Trabajo para Taller Electromecánico.',
    url: 'https://alb-manager.web.app',
    siteName: 'ALB Manager',
    images: [
      {
        url: 'https://alb-manager.web.app/og-image.png',
        width: 1200,
        height: 630,
        alt: 'Logo de ALB Manager',
      },
    ],
    locale: 'es_AR',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'ALB Manager',
    description: 'Sistema de Gestión de Órdenes de Trabajo para Taller Electromecánico.',
    images: ['https://alb-manager.web.app/og-image.png'],
  },
};

const fontBody = Inter({ 
  subsets: ['latin'],
  variable: '--font-body',
  display: 'swap',
});

const fontHeadline = Montserrat({
  subsets: ['latin'],
  variable: '--font-headline',
  weight: ['400', '700'],
  display: 'swap',
});


export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="es" suppressHydrationWarning>
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `
              window.addEventListener('error', (event) => {
                const isChunkError = 
                  event.message && (
                    event.message.includes('ChunkLoadError') || 
                    event.message.includes('Cannot find module') ||
                    event.message.includes('Unexpected end of JSON input')
                  );
                
                if (isChunkError) {
                  console.warn('Network or session error detected, cleaning and reloading...', event.message);
                  window.location.reload();
                }
              }, true);
            `,
          }}
        />
      </head>
      <body className={cn("font-body antialiased min-h-screen bg-background", fontBody.variable, fontHeadline.variable)}>
        {children}
        <Toaster />
      </body>
    </html>
  );
}
