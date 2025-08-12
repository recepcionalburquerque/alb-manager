// src/app/api/get-pdf-template/[id]/route.tsx
import { NextResponse } from 'next/server';
import { renderToStaticMarkup } from 'react-dom/server';
import CrmPdfTemplate from '@/app/dashboard/admin/crm/pdf-template/[id]/page';
import React from 'react';

// This new API route's only job is to render the React component to an HTML string.
export async function GET(
  request: Request,
  { params }: { params: { id: string } }
) {
  try {
    const orderId = params.id;
    if (!orderId) {
      return new NextResponse('Order ID is required', { status: 400 });
    }

    // Use renderToStaticMarkup to get the pure HTML of the component.
    const htmlContent = renderToStaticMarkup(
      React.createElement(CrmPdfTemplate, { params: { id: orderId } })
    );

    // We need to manually add the DOCTYPE and html/body tags as renderToStaticMarkup
    // only renders the component itself. We also need to link to the global stylesheet.
    const fullHtml = `
      <!DOCTYPE html>
      <html lang="es">
      <head>
          <meta charset="UTF-8">
          <meta name="viewport" content="width=device-width, initial-scale=1.0">
          <title>Cotizacion ${orderId}</title>
          <link rel="stylesheet" href="${new URL('/globals.css', request.url).href}">
          <style>
            body { font-family: Inter, sans-serif; }
          </style>
      </head>
      <body>
          ${htmlContent}
      </body>
      </html>
    `;
    
    return new NextResponse(fullHtml, {
      status: 200,
      headers: {
        'Content-Type': 'text/html',
      },
    });

  } catch (error) {
    console.error('Error rendering PDF template to HTML:', error);
    return new NextResponse('Error rendering template', { status: 500 });
  }
}
