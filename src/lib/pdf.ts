// src/lib/pdf.ts
'use server';

import puppeteer from 'puppeteer';

// Determine the base URL based on the environment
const getBaseUrl = () => {
  if (process.env.NEXT_PUBLIC_VERCEL_URL) {
    return `https://${process.env.NEXT_PUBLIC_VERCEL_URL}`;
  }
  // Default to localhost for local development
  return 'http://localhost:3000';
};

export async function generatePdf(orderId: string): Promise<Blob> {
  const baseUrl = getBaseUrl();
  // Using a relative path for Puppeteer to resolve from the root.
  // This is more robust than constructing an absolute URL which can fail in containerized environments.
  const url = `/dashboard/admin/crm/pdf-template/${orderId}`;
  
  console.log(`Attempting to generate PDF from URL: ${baseUrl}${url}`);

  let browser;
  try {
    // Launch Puppeteer.
    // The `headless: 'new'` is the recommended modern option.
    // '--no-sandbox' is often required in server environments.
    browser = await puppeteer.launch({
      headless: 'new',
      args: ['--no-sandbox', '--disable-setuid-sandbox'],
    });

    const page = await browser.newPage();
    
    // Navigate to the special template page using the fully constructed URL.
    await page.goto(`${baseUrl}${url}`, { waitUntil: 'networkidle0' });

    // Generate the PDF from the page content.
    const pdfBuffer = await page.pdf({
      format: 'A4',
      printBackground: true, // Important for including CSS background colors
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
    throw new Error('Failed to generate PDF.');
  } finally {
    if (browser) {
      await browser.close();
    }
  }
}
