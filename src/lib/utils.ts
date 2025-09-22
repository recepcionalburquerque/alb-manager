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
 * Calculates the total effective time for a task, including inherited time from transfers.
 * This is the single source of truth for displaying task time.
 * @param task - The full CurrentTaskInfo object.
 * @returns The total effective time in seconds.
 */
export function calculateEffectiveTime(task: Partial<CurrentTaskInfo>): number {
  if (!task) return 0;

  const { accumulatedTime = 0, lastStartTime, status, elapsedTime = 0, completionStatus } = task;

  // For a received task, the elapsedTime from the previous user is the starting point.
  // This is only added for display purposes as the user's own accumulatedTime starts from 0.
  const baseTime = completionStatus === 'Recibida' ? (elapsedTime || 0) : 0;

  // If the task is not 'En Proceso', the total time is what's been accumulated so far.
  if (status !== 'En Proceso' || !lastStartTime) {
    return baseTime + accumulatedTime;
  }
  
  // If it is 'En Proceso', add the currently running timer to the accumulated time.
  const now = Date.now();
  const activeDuration = Math.floor((now - lastStartTime) / 1000);
  
  return baseTime + accumulatedTime + activeDuration;
}
