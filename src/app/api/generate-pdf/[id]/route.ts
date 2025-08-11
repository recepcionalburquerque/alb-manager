// src/app/api/generate-pdf/[id]/route.ts
import { NextResponse } from 'next/server';
import { generatePdf } from '@/lib/pdf';

export async function GET(
  request: Request,
  { params }: { params: { id: string } }
) {
  try {
    const orderId = params.id;
    if (!orderId) {
      return new NextResponse('Order ID is required', { status: 400 });
    }

    // The generatePdf function now handles the entire Puppeteer process
    const pdfBlob = await generatePdf(orderId);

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
