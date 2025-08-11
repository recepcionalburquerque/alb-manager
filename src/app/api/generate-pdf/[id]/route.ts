// src/app/api/generate-pdf/[id]/route.ts
import { NextResponse } from 'next/server';
import { generatePdf } from '@/lib/pdf';
import ReactDOMServer from 'react-dom/server';
import CrmPdfTemplate from '@/app/dashboard/admin/crm/pdf-template/[id]/page';
import React from 'react';

export async function GET(
  request: Request,
  { params }: { params: { id: string } }
) {
  try {
    const orderId = params.id;
    if (!orderId) {
      return new NextResponse('Order ID is required', { status: 400 });
    }

    // Render the React component to an HTML string on the server
    const htmlContent = ReactDOMServer.renderToString(
      React.createElement(CrmPdfTemplate, { params: { id: orderId } })
    );

    // Pass the HTML string to the PDF generation function
    const pdfBlob = await generatePdf(htmlContent);

    return new NextResponse(pdfBlob, {
      status: 200,
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': `attachment; filename="cotizacion-${orderId}.pdf"`,
      },
    });
  } catch (error) {
    console.error('Error in PDF generation API route:', error);
    return new NextResponse('Error generating PDF', { status: 500 });
  }
}
