'use client';

import { useEffect, useRef } from 'react';
import { Html5QrcodeScanner, Html5QrcodeScannerState } from 'html5-qrcode';
import type { QrCodeSuccessCallback, QrCodeErrorCallback } from 'html5-qrcode';

interface QrScannerProps {
  onScanSuccess: QrCodeSuccessCallback;
  onScanError: QrCodeErrorCallback;
}

export function QrScanner({ onScanSuccess, onScanError }: QrScannerProps) {
  const scannerRef = useRef<Html5QrcodeScanner | null>(null);

  useEffect(() => {
    const scanner = new Html5QrcodeScanner(
      'qr-reader',
      {
        fps: 10,
        qrbox: { width: 250, height: 250 },
        rememberLastUsedCamera: true,
      },
      /* verbose= */ false
    );
    scannerRef.current = scanner;

    function success(decodedText: string, result: any) {
        if(scannerRef.current?.getState() === Html5QrcodeScannerState.SCANNING) {
            scanner.pause();
        }
        onScanSuccess(decodedText, result);
    }

    function error(err: any) {
      onScanError(err);
    }

    scanner.render(success, error);

    return () => {
      if (scannerRef.current) {
        scannerRef.current.clear().catch((error) => {
          console.error('Failed to clear html5-qrcode-scanner.', error);
        });
      }
    };
  }, [onScanSuccess, onScanError]);

  return <div id="qr-reader" className="w-full"></div>;
}
