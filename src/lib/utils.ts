import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"
import type { CurrentTaskInfo } from "./types";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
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
 * Calculates the total effective time for a task. This is the single source of truth.
 * It uses the accumulatedTime as the base and adds the active session time if the task is running.
 * @param task - The full CurrentTaskInfo object.
 * @returns The total effective time in seconds.
 */
export function calculateEffectiveTime(task: Partial<CurrentTaskInfo>): number {
  if (!task) return 0;

  const { accumulatedTime = 0, lastStartTime, status } = task;

  // If the task is not 'En Proceso', the total time is simply what's been accumulated.
  if (status !== 'En Proceso' || !lastStartTime) {
    return accumulatedTime;
  }
  
  // If it is 'En Proceso', add the currently running timer to the accumulated time.
  const now = Date.now();
  const activeDuration = Math.floor((now - lastStartTime) / 1000);
  
  return accumulatedTime + activeDuration;
}

/**
 * Creates a thumbnail of an image by scaling and cropping it to fit the desired dimensions,
 * mimicking the "object-cover" CSS behavior.
 * @param imageUrl The URL of the source image.
 * @param options The target width and height for the thumbnail.
 * @returns A Promise that resolves with a data URL (jpeg) of the thumbnail.
 */
export function createImageThumbnail(imageUrl: string, options: { width: number; height: number }): Promise<string> {
    return new Promise(async (resolve, reject) => {
        if (typeof window === 'undefined') {
            return reject(new Error('This function can only run in the browser.'));
        }

        let imageSourceUrl = imageUrl;

        try {
            // If it's a remote URL, fetch it as a blob to bypass CORS issues with canvas.
            if (imageUrl.startsWith('http')) {
                const response = await fetch(imageUrl);
                if (!response.ok) {
                    throw new Error(`Failed to fetch image: ${response.statusText}`);
                }
                const blob = await response.blob();
                imageSourceUrl = URL.createObjectURL(blob);
            }

            const img = new Image();
            // No need for crossOrigin attribute when using a blob URL
            img.src = imageSourceUrl;

            img.onload = () => {
                const canvas = document.createElement('canvas');
                canvas.width = options.width;
                canvas.height = options.height;
                const ctx = canvas.getContext('2d');

                if (!ctx) {
                    if (imageSourceUrl.startsWith('blob:')) URL.revokeObjectURL(imageSourceUrl);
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
                
                // Clean up the object URL if we created one
                if (imageSourceUrl.startsWith('blob:')) {
                    URL.revokeObjectURL(imageSourceUrl);
                }
                
                resolve(canvas.toDataURL('image/jpeg', 0.9));
            };

            img.onerror = () => {
                if (imageSourceUrl.startsWith('blob:')) URL.revokeObjectURL(imageSourceUrl);
                reject(new Error(`Failed to load image from URL: ${imageUrl}`));
            };

        } catch (error) {
            reject(error);
        }
    });
}
