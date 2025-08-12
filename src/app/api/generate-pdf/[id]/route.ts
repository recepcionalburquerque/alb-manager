// src/app/api/generate-pdf/[id]/route.ts
import { NextResponse } from 'next/server';
import { generatePdf } from '@/lib/pdf';

// This helper function determines the base URL for API calls made from the server itself.
const getInternalApiBaseUrl = (request: Request) => {
  const host = request.headers.get('host');
  const protocol = process.env.NODE_ENV === 'production' ? 'https' : 'http';
  return `${protocol}://${host}`;
};

export async function GET(
  request: Request,
  { params }: { params: { id: string } }
) {
  try {
    const orderId = params.id;
    if (!orderId) {
      return new NextResponse('Order ID is required', { status: 400 });
    }

    const internalApiBaseUrl = getInternalApiBaseUrl(request);
    const pdfBlob = await generatePdf(orderId, internalApiBaseUrl);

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
