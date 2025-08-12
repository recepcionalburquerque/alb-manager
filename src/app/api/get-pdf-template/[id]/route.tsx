// src/app/api/get-pdf-template/[id]/route.tsx
import { NextResponse } from 'next/server';
import { headers } from 'next/headers';

// This API route's job is to fetch the fully rendered HTML of the PDF template page.
// It acts as a proxy for Puppeteer, ensuring we get the server-rendered component as HTML.
export async function GET(
  request: Request,
  { params }: { params: { id: string } }
) {
  try {
    const orderId = params.id;
    if (!orderId) {
      return new NextResponse('Order ID is required', { status: 400 });
    }

    // Determine the base URL for the internal fetch.
    const requestHeaders = headers();
    const host = requestHeaders.get('host');
    const protocol = process.env.NODE_ENV === 'production' ? 'https' : 'http';
    const baseUrl = `${protocol}://${host}`;
    
    // The URL of the page we want to render to HTML.
    const pageUrl = `${baseUrl}/dashboard/admin/crm/pdf-template/${orderId}`;
    
    // Fetch the page. This tells Next.js to render it on the server and return the HTML.
    // We pass along the cookie header to ensure authentication context is maintained if needed.
    const response = await fetch(pageUrl, {
      headers: {
        'Cookie': requestHeaders.get('Cookie') || '',
      },
      cache: 'no-store'
    });

    if (!response.ok) {
       const errorText = await response.text();
       // Log the detailed error and throw a new, more informative error.
       console.error(`Failed to fetch PDF template page. Status: ${response.status}. URL: ${pageUrl}. Error: ${errorText}`);
       throw new Error(`Failed to fetch PDF template page. Status: ${response.status}.`);
    }

    const htmlContent = await response.text();
    
    return new NextResponse(htmlContent, {
      status: 200,
      headers: {
        'Content-Type': 'text/html',
      },
    });

  } catch (error) {
    console.error('Error rendering PDF template to HTML:', error);
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    return new NextResponse(`Error rendering template: ${errorMessage}`, { status: 500 });
  }
}
