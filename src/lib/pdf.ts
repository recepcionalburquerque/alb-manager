// src/lib/pdf.ts
import puppeteer from 'puppeteer';
import ReactDOMServer from 'react-dom/server';
import CrmPdfTemplate from '@/app/dashboard/admin/crm/pdf-template/[id]/page';
import React from 'react';

// This function must be called from a server environment (e.g., an API route), not a Server Action.
export async function generatePdfBlob(orderId: string): Promise<Blob> {
  let browser;
  try {
    // 1. Render React component to static HTML
    const htmlContent = ReactDOMServer.renderToStaticMarkup(
      React.createElement(CrmPdfTemplate, { params: { id: orderId } })
    );

    // 2. Launch Puppeteer
    browser = await puppeteer.launch({
      headless: 'new',
      args: ['--no-sandbox', '--disable-setuid-sandbox'],
    });

    const page = await browser.newPage();
    
    // 3. Set page content directly from the HTML string
    // Use 'domcontentloaded' as we are not waiting for network requests
    await page.setContent(htmlContent, { waitUntil: 'domcontentloaded' });

    // 4. Generate PDF from the loaded HTML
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
