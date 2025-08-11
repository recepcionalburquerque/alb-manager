// src/lib/pdf.ts
'use server';

import puppeteer from 'puppeteer';

// Determine the base URL based on the environment
const getBaseUrl = () => {
  if (process.env.NEXT_PUBLIC_VERCEL_URL) {
    return `https://${process.env.NEXT_PUBLIC_VERCEL_URL}`;
  }
  // Default to localhost for local development, using 127.0.0.1 for robustness
  return process.env.NEXT_PUBLIC_BASE_URL || 'http://127.0.0.1:3000';
};

export async function generatePdf(orderId: string): Promise<Blob> {
  const baseUrl = getBaseUrl();
  const url = `${baseUrl}/dashboard/admin/crm/pdf-template/${orderId}`;
  
  console.log(`Attempting to generate PDF from URL: ${url}`);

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
    console.error('Error generating PDF with Puppeteer:', error);
    if (error instanceof Error) {
        console.error('Puppeteer Error Message:', error.message);
    }
    throw new Error('Failed to generate PDF.');
  } finally {
    if (browser) {
      await browser.close();
    }
  }
}
