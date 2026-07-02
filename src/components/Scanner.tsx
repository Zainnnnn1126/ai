"use client";

import { useEffect, useRef, useState, useCallback } from "react";
import { Html5Qrcode } from "html5-qrcode";
import { Camera, X } from "lucide-react";

interface ScannerProps {
  onScan: (barcode: string) => void;
}

export default function Scanner({ onScan }: ScannerProps) {
  const [isScanning, setIsScanning] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const scannerRef = useRef<Html5Qrcode | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);

  const stopScanner = useCallback(async () => {
    if (scannerRef.current) {
      try {
        await scannerRef.current.stop();
      } catch {
        // Ignore stop errors
      }
      scannerRef.current = null;
    }
    setIsScanning(false);
  }, []);

  useEffect(() => {
    return () => {
      // Cleanup on unmount
      if (scannerRef.current) {
        scannerRef.current
          .stop()
          .catch(() => {
            /* ignore */
          });
      }
    };
  }, []);

  const startScanning = useCallback(async () => {
    setError(null);

    if (!containerRef.current) return;

    const scanner = new Html5Qrcode("scanner-preview");
    scannerRef.current = scanner;

    try {
      await scanner.start(
        { facingMode: "environment" },
        {
          fps: 10,
          qrbox: { width: 250, height: 150 },
        },
        (decodedText) => {
          onScan(decodedText);
          stopScanner();
        },
        () => {
          // Ignore intermediate errors
        }
      );
      setIsScanning(true);
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Failed to start camera";
      setError(message);
      setIsScanning(false);
      scannerRef.current = null;
    }
  }, [onScan, stopScanner]);

  const handleCancel = useCallback(() => {
    stopScanner();
  }, [stopScanner]);

  return (
    <div className="rounded-xl border-2 border-gray-900 bg-white p-4 shadow-[4px_4px_0px_0px_rgba(0,0,0,1)]">
      {!isScanning ? (
        <button
          onClick={startScanning}
          className="flex w-full items-center justify-center gap-2 rounded-lg bg-blue-500 px-4 py-3 font-bold text-white transition hover:bg-blue-600 active:translate-y-0.5"
        >
          <Camera className="h-5 w-5" />
          Scan Barcode
        </button>
      ) : (
        <div className="relative">
          <div
            id="scanner-preview"
            ref={containerRef}
            className="w-full overflow-hidden rounded-lg bg-black"
            style={{ minHeight: 240 }}
          />
          <button
            onClick={handleCancel}
            className="absolute right-2 top-2 rounded-full bg-red-500 p-1.5 text-white transition hover:bg-red-600"
            aria-label="Cancel scanning"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {error && (
        <p className="mt-2 text-sm text-red-600">
          Camera error: {error}
          <br />
          <button
            onClick={() => setError(null)}
            className="underline hover:text-red-800"
          >
            Try again
          </button>
        </p>
      )}
    </div>
  );
}