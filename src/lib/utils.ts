import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"
import type { CurrentTaskInfo } from "./types";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

/**
 * Normaliza una cadena de texto: a minúsculas, elimina acentos y normaliza caracteres especiales como la ñ.
 */
export function normalizeText(text: string): string {
  if (!text) return "";
  return text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
}

/**
 * Normaliza cualquier valor de tiempo (número, Timestamp de Firestore o Date) a milisegundos.
 */
export function toMillis(value: any): number {
  if (!value) return 0;
  if (typeof value === 'number') return value;
  // Manejo de objeto Timestamp de Firestore
  if (typeof value === 'object' && 'seconds' in value) {
    return value.seconds * 1000 + (value.nanoseconds || 0) / 1000000;
  }
  if (value instanceof Date) return value.getTime();
  const parsed = Number(value);
  return isNaN(parsed) ? 0 : parsed;
}

/**
 * Formats a decimal number of hours into a string like "Xh Ymin".
 * @param hours - The total hours in decimal format (e.g., 4.75).
 * @returns A formatted string (e.g., "4h 45min").
 */
export function formatHoursAndMinutes(hours: number | null | undefined): string {
  if (hours === null || typeof hours === 'undefined' || isNaN(hours)) {
    return 'N/A';
  }

  const totalMinutes = Math.round(hours * 60);
  const h = Math.floor(totalMinutes / 60);
  const m = totalMinutes % 60;

  return `${h}h ${m}min`;
}

/**
 * Formatea un número como moneda argentina (ARS).
 */
export function formatCurrencyARS(amount: number | null | undefined): string {
  if (amount === null || amount === undefined || isNaN(amount)) return "$ 0,00";
  return amount.toLocaleString('es-AR', {
    style: 'currency',
    currency: 'ARS',
    minimumFractionDigits: 2,
  });
}

/**
 * Formatea un número como moneda estadounidense (USD).
 */
export function formatCurrencyUSD(amount: number | null | undefined): string {
  if (amount === null || amount === undefined || isNaN(amount)) return "US$ 0,00";
  return amount.toLocaleString('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 2,
  }).replace('$', 'US$ ');
}

/**
 * Calculates the total effective time for a task. This is the single source of truth.
 * It uses the accumulatedTime as the base and adds the active session time if the task is running.
 * Includes inherited time (elapsedTime) for correct UI progress visualization.
 * @param task - The full CurrentTaskInfo object.
 * @returns The total effective time in seconds.
 */
export function calculateEffectiveTime(task: Partial<CurrentTaskInfo>): number {
  if (!task) return 0;

  const { accumulatedTime = 0, lastStartTime, status, elapsedTime = 0 } = task;

  // Calculate current segment (since last start)
  let currentSegmentDuration = 0;
  if (status === 'En Proceso' && lastStartTime) {
    const startTimeMillis = toMillis(lastStartTime);
    const now = Date.now();
    currentSegmentDuration = Math.floor((now - startTimeMillis) / 1000);
  }
  
  // Total = Current session + previously accumulated by this user + inherited time
  return currentSegmentDuration + accumulatedTime + elapsedTime;
}

/**
 * Creates a thumbnail of an image by scaling and cropping it to fit the desired dimensions,
 * mimicking the "object-cover" CSS behavior.
 * @param imageUrl The URL of the source image.
 * @param options The target width and height for the thumbnail.
 * @returns A Promise that resolves with a data URL (jpeg) of the thumbnail.
 */
export function createImageThumbnail(imageUrl: string, options: { width: number; height: number }): Promise<string> {
    return new Promise((resolve, reject) => {
        if (typeof window === 'undefined') {
            return reject(new Error('This function can only run in the browser.'));
        }

        const img = new Image();
        img.crossOrigin = 'Anonymous'; 

        img.onload = () => {
            const canvas = document.createElement('canvas');
            canvas.width = options.width;
            canvas.height = options.height;
            const ctx = canvas.getContext('2d');

            if (!ctx) {
                return reject(new Error('Failed to get canvas context.'));
            }

            const imgAspectRatio = img.width / img.height;
            const canvasAspectRatio = options.width / options.height;

            let renderableWidth, renderableHeight, xStart, yStart;

            if (imgAspectRatio < canvasAspectRatio) {
                renderableWidth = options.width;
                renderableHeight = renderableWidth / imgAspectRatio;
                xStart = 0;
                yStart = (options.height - renderableHeight) / 2;
            } else {
                renderableHeight = options.height;
                renderableWidth = renderableHeight * imgAspectRatio;
                yStart = 0;
                xStart = (options.width - renderableWidth) / 2;
            }

            ctx.drawImage(img, xStart, yStart, renderableWidth, renderableHeight);
            resolve(canvas.toDataURL('image/jpeg', 0.9));
        };

        img.onerror = () => {
            reject(new Error(`Failed to load image from URL: ${imageUrl}`));
        };
        
        img.src = imageUrl;
    });
}
