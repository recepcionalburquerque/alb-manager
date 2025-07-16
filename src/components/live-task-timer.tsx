
'use client';

import { useState, useEffect, useRef } from "react";
import type { TaskStatus } from "@/components/task-tracker";

interface LiveTaskTimerProps {
    startTime: number;
    status: TaskStatus;
}

const formatTime = (seconds: number) => {
    const h = Math.floor(seconds / 3600).toString().padStart(2, '0');
    const m = Math.floor((seconds % 3600) / 60).toString().padStart(2, '0');
    const s = (seconds % 60).toString().padStart(2, '0');
    return `${h}:${m}:${s}`;
};

export function LiveTaskTimer({ startTime, status }: LiveTaskTimerProps) {
    const [elapsedTime, setElapsedTime] = useState(Math.floor((Date.now() - startTime) / 1000));
    const intervalRef = useRef<NodeJS.Timeout | null>(null);

    useEffect(() => {
        if (status === 'En Proceso') {
            intervalRef.current = setInterval(() => {
                setElapsedTime(Math.floor((Date.now() - startTime) / 1000));
            }, 1000);
        } else {
            if (intervalRef.current) {
                clearInterval(intervalRef.current);
            }
            // Ensure the time is updated one last time when paused
            setElapsedTime(Math.floor((Date.now() - startTime) / 1000));
        }

        return () => {
            if (intervalRef.current) {
                clearInterval(intervalRef.current);
            }
        };
    }, [status, startTime]);

    return (
        <span className="font-mono text-sm">
            {formatTime(elapsedTime)}
        </span>
    );
}
