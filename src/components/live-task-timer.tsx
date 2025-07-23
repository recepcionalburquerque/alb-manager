
'use client';

import { useState, useEffect, useRef, useCallback } from "react";
import type { TaskStatus } from "@/components/task-tracker";

interface LiveTaskTimerProps {
    task: {
      accumulatedTime: number;
      lastStartTime: number | null;
      status: TaskStatus;
    };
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
        const { accumulatedTime, lastStartTime, status } = task;
        if (status !== 'En Proceso' || !lastStartTime) {
            return accumulatedTime;
        }
        const now = Date.now();
        const activeDuration = Math.floor((now - lastStartTime) / 1000);
        return accumulatedTime + activeDuration;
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
            setTime(task.accumulatedTime || 0);
        }

        return () => {
            if (intervalRef.current) {
                clearInterval(intervalRef.current);
            }
        };
    }, [task.status, task.accumulatedTime, task.lastStartTime, calculateElapsedTime]);


    return (
        <span className="font-mono text-sm">
            {formatTime(time)}
        </span>
    );
}
