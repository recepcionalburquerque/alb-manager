// src/lib/pdf.ts
'use server';

import puppeteer from 'puppeteer';

export async function generatePdfFromHtml(htmlContent: string): Promise<Buffer> {
  console.log('Attempting to generate PDF from direct HTML content.');

  let browser;
  try {
    browser = await puppeteer.launch({
      headless: 'new',
      args: ['--no-sandbox', '--disable-setuid-sandbox'],
    });

    const page = await browser.newPage();
    
    // Set the page content directly from the HTML string
    // 'domcontentloaded' is crucial here as there's no network activity to wait for.
    await page.setContent(htmlContent, { waitUntil: 'domcontentloaded' });

    // Generate the PDF from the page content.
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

    return pdfBuffer;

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
