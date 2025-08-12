// src/lib/pdf.ts
'use server';

import puppeteer from 'puppeteer';

// Determine the base URL based on the environment
const getBaseUrl = () => {
  // When in production, use the environment variable set in apphosting.yaml
  if (process.env.NODE_ENV === 'production') {
    if (process.env.NEXT_PUBLIC_BASE_URL) {
      return process.env.NEXT_PUBLIC_BASE_URL;
    }
    // Fallback in case the production env var is not set, though it should be.
    console.warn('Production environment detected, but NEXT_PUBLIC_BASE_URL is not set.');
    // Attempt to use a Vercel-like variable if available, otherwise fail loudly.
    return `https://${process.env.NEXT_PUBLIC_VERCEL_URL}`;
  }
  
  // For local development (including Firebase Studio's test environment), use the local server address.
  return 'http://127.0.0.1:3000';
};

export async function generatePdf(orderId: string): Promise<Blob> {
  const baseUrl = getBaseUrl();
  const url = `${baseUrl}/dashboard/admin/crm/pdf-template/${orderId}`;
  
  console.log(`[Puppeteer] Attempting to generate PDF from URL: ${url}`);

  let browser;
  try {
    browser = await puppeteer.launch({
      headless: 'new',
      args: ['--no-sandbox', '--disable-setuid-sandbox'],
    });

    const page = await browser.newPage();
    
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
