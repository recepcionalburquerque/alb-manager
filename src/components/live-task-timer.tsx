
'use client';

import { useState, useEffect, useRef, useCallback } from "react";
import type { CurrentTaskInfo } from "@/lib/types";
import { calculateEffectiveTime } from "@/lib/utils";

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

    const updateTimer = useCallback(() => {
        setTime(calculateEffectiveTime(task));
    }, [task]);

    useEffect(() => {
        if (task.status === 'En Proceso') {
            // Set initial time immediately
            updateTimer();

            // Then update every second
            intervalRef.current = setInterval(updateTimer, 1000);
        } else {
            if (intervalRef.current) {
                clearInterval(intervalRef.current);
            }
            // Use the same logic to calculate the final, static time
            updateTimer();
        }

        return () => {
            if (intervalRef.current) {
                clearInterval(intervalRef.current);
            }
        };
    }, [task, updateTimer]);


    return (
        <span className="font-mono text-sm">
            {formatTime(time)}
        </span>
    );
}
