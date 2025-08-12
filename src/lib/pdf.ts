// src/lib/pdf.ts
'use server';

import puppeteer from 'puppeteer';

// This helper function determines the base URL for API calls made from the server itself.
const getInternalApiBaseUrl = (requestHeaders: Headers) => {
  const host = requestHeaders.get('host');
  // Use https in production, http otherwise.
  const protocol = process.env.NODE_ENV === 'production' ? 'https' : 'http';
  return `${protocol}://${host}`;
};

export async function generatePdf(orderId: string, requestHeaders: Headers): Promise<Blob> {
  const internalApiBaseUrl = getInternalApiBaseUrl(requestHeaders);
  const templateUrl = `${internalApiBaseUrl}/api/get-pdf-template/${orderId}`;
  
  console.log(`[Puppeteer] Fetching HTML from internal API: ${templateUrl}`);

  let browser;
  try {
    // 1. Fetch the static HTML from our dedicated API route.
    // We pass along the necessary headers for the fetch to work in production.
    const response = await fetch(templateUrl, { 
      cache: 'no-store',
      headers: {
        'host': requestHeaders.get('host') || '',
        'cookie': requestHeaders.get('cookie') || '',
      }
    });

    if (!response.ok) {
      const errorText = await response.text();
      // Log the detailed error from the template API and throw a more specific error.
      console.error(`[Puppeteer] Error fetching HTML template. Status: ${response.status}. Body: ${errorText}`);
      throw new Error(`Failed to fetch HTML template. Status: ${response.status}.`);
    }
    const htmlContent = await response.text();

    // 2. Launch Puppeteer.
    console.log('[Puppeteer] Launching browser...');
    browser = await puppeteer.launch({
      headless: 'new',
      args: ['--no-sandbox', '--disable-setuid-sandbox'],
    });
    console.log('[Puppeteer] Browser launched.');

    const page = await browser.newPage();
    
    // 3. Set the page content directly from the fetched HTML string.
    console.log('[Puppeteer] Setting page content...');
    await page.setContent(htmlContent, { waitUntil: 'networkidle0' });
    console.log('[Puppeteer] Page content set.');

    // 4. Generate the PDF from the rendered content.
    console.log('[Puppeteer] Generating PDF buffer...');
    const pdfBuffer = await page.pdf({
      format: 'A4',
      printBackground: true,
      margin: {
        top: '0px',
        right: '0px',
        bottom: '0px',
        left: '0px',
      },
    });
    console.log('[Puppeteer] PDF buffer generated.');

    return new Blob([pdfBuffer], { type: 'application/pdf' });

  } catch (error) {
    console.error('[Puppeteer] Error generating PDF:', error);
    if (error instanceof Error) {
        console.error('[Puppeteer] Error Stack:', error.stack);
    }
    // Re-throw the original error to be caught by the API route
    throw error;
  } finally {
    if (browser) {
      console.log('[Puppeteer] Closing browser...');
      await browser.close();
      console.log('[Puppeteer] Browser closed.');
    }
  }
}
