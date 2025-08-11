// src/lib/pdf.ts
'use server';

import puppeteer from 'puppeteer';

// Determine the base URL based on the environment
const getBaseUrl = () => {
  if (process.env.NEXT_PUBLIC_VERCEL_URL) {
    return `https://${process.env.NEXT_PUBLIC_VERCEL_URL}`;
  }
  // Default to 127.0.0.1 for local development, which is more robust than localhost in some containerized environments
  return 'http://127.0.0.1:3000';
};

export async function generatePdf(orderId: string): Promise<Blob> {
  const baseUrl = getBaseUrl();
  const url = `${baseUrl}/dashboard/admin/crm/pdf-template/${orderId}`;
  
  console.log(`Attempting to generate PDF from URL: ${url}`);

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
    
    // Navigate to the special template page.
    // 'waitUntil: 'networkidle0'' waits until the network is quiet, ensuring all styles are loaded.
    await page.goto(url, { waitUntil: 'networkidle0' });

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
