// src/app/api/generate-pdf/[id]/route.ts
import { generatePdfBlob } from '@/lib/pdf';
import { NextResponse } from 'next/server';

export async function GET(
  request: Request,
  { params }: { params: { id: string } }
) {
  try {
    const orderId = params.id;
    if (!orderId) {
      return new NextResponse('Order ID is required', { status: 400 });
    }

    const pdfBlob = await generatePdfBlob(orderId);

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
