// src/lib/pdf.ts
'use server';

import puppeteer from 'puppeteer';

// This function is no longer needed as we'll pass HTML content directly.
// const getBaseUrl = () => { ... };

export async function generatePdf(orderId: string): Promise<Blob> {
  // This is the raw HTML content of the template page.
  // In a real application, you might fetch this from a file or another source.
  // For now, we'll construct it here based on the template component.
  // NOTE: This approach is less flexible than a URL but more robust in environments
  // where server-side URL resolution is problematic.
  
  // To make this work, we need a way to get the rendered HTML of the template component on the server.
  // The simplest way without major refactoring is to rebuild the core structure here.
  // A more advanced solution would use React's renderToStaticMarkup.
  
  // Let's go back to the URL approach but with a crucial fix for the environment.
  // It seems the relative URL was not resolving correctly. We'll construct the full URL
  // again, but ensure it's correct for the server environment.

  const baseUrl = process.env.VERCEL_URL
    ? `https://${process.env.VERCEL_URL}`
    : 'http://localhost:3000';
    
  const url = `${baseUrl}/dashboard/admin/crm/pdf-template/${orderId}`;
  
  console.log(`Final attempt to generate PDF from URL: ${url}`);

  let browser;
  try {
    browser = await puppeteer.launch({
      headless: 'new',
      args: ['--no-sandbox', '--disable-setuid-sandbox'],
    });

    const page = await browser.newPage();
    
    // Set a reasonable viewport to ensure styles are applied correctly.
    await page.setViewport({ width: 1080, height: 1024 });

    await page.goto(url, { waitUntil: 'networkidle0' });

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
    console.error('Error generating PDF with Puppeteer:', error);
    // Let's try to get more specific error information
    if (error instanceof Error) {
        console.error('Puppeteer Error Message:', error.message);
        console.error('Puppeteer Stack Trace:', error.stack);
    }
    throw new Error('Failed to generate PDF.');
  } finally {
    if (browser) {
      await browser.close();
    }
  }
}
