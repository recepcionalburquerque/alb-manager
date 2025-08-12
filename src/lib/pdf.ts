// src/lib/pdf.ts
'use server';

import puppeteer from 'puppeteer';

export async function generatePdf(orderId: string, apiBaseUrl: string): Promise<Blob> {
  const templateUrl = `${apiBaseUrl}/api/get-pdf-template/${orderId}`;
  
  console.log(`[Puppeteer] Fetching HTML from internal API: ${templateUrl}`);

  let browser;
  try {
    // 1. Fetch the static HTML from our new dedicated API route.
    const response = await fetch(templateUrl, { cache: 'no-store' });
    if (!response.ok) {
      throw new Error(`Failed to fetch HTML template. Status: ${response.status} ${response.statusText}`);
    }
    const htmlContent = await response.text();

    // 2. Launch Puppeteer.
    browser = await puppeteer.launch({
      headless: 'new',
      args: ['--no-sandbox', '--disable-setuid-sandbox'],
    });

    const page = await browser.newPage();
    
    // 3. Set the page content directly from the fetched HTML string.
    // This avoids all network issues between the server and itself.
    await page.setContent(htmlContent, { waitUntil: 'networkidle0' });

    // 4. Generate the PDF from the rendered content.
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

    return new Blob([pdfBuffer], { type: 'application/pdf' });

  } catch (error) {
    console.error('[Puppeteer] Error generating PDF:', error);
    if (error instanceof Error) {
        console.error('[Puppeteer] Error Message:', error.message);
    }
    throw new Error('Failed to generate PDF.');
  } finally {
    if (browser) {
      await browser.close();
    }
  }
}
