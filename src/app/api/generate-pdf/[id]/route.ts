// src/app/api/generate-pdf/[id]/route.ts
import { NextResponse } from 'next/server';
import { generatePdf } from '@/lib/pdf';
import { headers } from 'next/headers';

export async function GET(
  request: Request,
  { params }: { params: { id: string } }
) {
  try {
    const orderId = params.id;
    if (!orderId) {
      return new NextResponse('Order ID is required', { status: 400 });
    }
    
    // Pass the incoming request headers to the PDF generation function.
    // This is crucial for making internal API calls work correctly in production.
    const requestHeaders = headers();
    const pdfBlob = await generatePdf(orderId, requestHeaders);

    return new NextResponse(pdfBlob, {
      status: 200,
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': `attachment; filename="cotizacion-${orderId}.pdf"`,
      },
    });
  } catch (error) {
    console.error('Error in PDF generation API route:', error);
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    return new NextResponse(`Error generating PDF: ${errorMessage}`, { status: 500 });
  }
}
