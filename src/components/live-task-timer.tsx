
'use client';

import { useState, useEffect, useRef, useCallback } from "react";
import type { CurrentTaskInfo } from "@/lib/types";

interface LiveTaskTimerProps {
    task: CurrentTaskInfo;
}

const formatTime = (seconds: number) => {
    if (seconds < 0) return '00:00:00';
    const h = Math.floor(seconds / 3600).toString().padStart(2, '0');
    const m = Math.floor((seconds % 3600) / 60).toString().padStart(2, '0');
    const s = Math.floor(seconds % 60).toString().padStart(2, '0');
    return `${h}:${m}:${s}`;
};

export function LiveTaskTimer({ task }: LiveTaskTimerProps) {
    const [time, setTime] = useState(0);
    const intervalRef = useRef<NodeJS.Timeout | null>(null);

    const calculateElapsedTime = useCallback(() => {
        const { accumulatedTime = 0, lastStartTime, status, elapsedTime = 0, completionStatus } = task;

        // For a received task, add the previous operator's time for display purposes.
        const baseTime = completionStatus === 'Recibida' ? elapsedTime : 0;
        
        if (status !== 'En Proceso' || !lastStartTime) {
            // If not running, the total is the base time plus what this user has already accumulated.
            return baseTime + accumulatedTime;
        }
        
        const now = Date.now();
        const activeDuration = Math.floor((now - lastStartTime) / 1000);
        
        // The total is the base time, plus this user's accumulated time, plus the current active session.
        return baseTime + accumulatedTime + activeDuration;
    }, [task]);

    useEffect(() => {
        if (task.status === 'En Proceso') {
            // Set initial time immediately
            setTime(calculateElapsedTime());

            // Then update every second
            intervalRef.current = setInterval(() => {
                setTime(calculateElapsedTime());
            }, 1000);
        } else {
            if (intervalRef.current) {
                clearInterval(intervalRef.current);
            }
            // Use the same logic to calculate the final, static time
            setTime(calculateElapsedTime());
        }

        return () => {
            if (intervalRef.current) {
                clearInterval(intervalRef.current);
            }
        };
    }, [task.status, task.accumulatedTime, task.lastStartTime, task.elapsedTime, task.completionStatus, calculateElapsedTime]);


    return (
        <span className="font-mono text-sm">
            {formatTime(time)}
        </span>
    );
}
