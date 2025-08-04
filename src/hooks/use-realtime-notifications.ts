// src/hooks/use-realtime-notifications.ts
import { useState, useEffect, useRef } from 'react';
import { useTabSession } from '@/hooks/use-tab-session';
import { db } from '@/lib/firebase';
import { collection, onSnapshot, query, where, Unsubscribe, DocumentChange } from 'firebase/firestore';
import type { OT } from '@/app/dashboard/ots/page';

const NOTIFICATION_SETTINGS_KEY = 'user_notification_settings';

const useTitleBlinker = (initialTitle: string) => {
    const [isBlinking, setIsBlinking] = useState(false);
    const intervalRef = useRef<NodeJS.Timeout | null>(null);

    const startBlinking = (message: string) => {
        if (intervalRef.current) clearInterval(intervalRef.current);
        setIsBlinking(true);

        let isTitle = true;
        intervalRef.current = setInterval(() => {
            document.title = isTitle ? message : initialTitle;
            isTitle = !isTitle;
        }, 1000);

        // Stop blinking when the user returns to the tab
        const handleVisibilityChange = () => {
            if (!document.hidden) {
                stopBlinking();
            }
        };

        document.addEventListener('visibilitychange', handleVisibilityChange);

        // Also stop on window focus as a fallback
        window.addEventListener('focus', stopBlinking);
        
        // Cleanup function for when blinking is stopped manually
        return () => {
            document.removeEventListener('visibilitychange', handleVisibilityChange);
            window.removeEventListener('focus', stopBlinking);
        };
    };

    const stopBlinking = () => {
        if (intervalRef.current) {
            clearInterval(intervalRef.current);
            intervalRef.current = null;
        }
        document.title = initialTitle;
        setIsBlinking(false);
    };

    useEffect(() => {
        return () => {
            if (intervalRef.current) clearInterval(intervalRef.current);
        };
    }, []);

    return { startBlinking, stopBlinking, isBlinking };
};

export function useRealtimeNotifications() {
    const { user } = useTabSession();
    const { startBlinking } = useTitleBlinker('ALB Manager');
    const initialLoadDone = useRef({ ots: false, auths: false });

    useEffect(() => {
        if (!user || (user.role !== 'Administrador' && user.role !== 'Coordinador')) {
            return;
        }

        // Check if user has notifications enabled
        const settings = JSON.parse(localStorage.getItem(NOTIFICATION_SETTINGS_KEY) || '{}');
        const notificationsEnabled = settings[user.id] ?? true; // Enabled by default

        if (!notificationsEnabled) {
            return;
        }

        const unsubscribers: Unsubscribe[] = [];

        // Listener for new authorization requests
        const authsQuery = query(collection(db, 'authorizations'));
        const unsubAuths = onSnapshot(authsQuery, (snapshot) => {
            if (!initialLoadDone.current.auths) {
                initialLoadDone.current.auths = true;
                return;
            }
            snapshot.docChanges().forEach((change: DocumentChange) => {
                if (change.type === 'added') {
                    startBlinking('¡Nueva Solicitud!');
                }
            });
        });
        unsubscribers.push(unsubAuths);

        // Listener for urgent OTs
        const otsQuery = query(collection(db, 'ots'));
        const unsubOts = onSnapshot(otsQuery, (snapshot) => {
             if (!initialLoadDone.current.ots) {
                initialLoadDone.current.ots = true;
                return;
            }
            snapshot.docChanges().forEach((change: DocumentChange<OT>) => {
                const data = change.doc.data();
                if (change.type === 'added' && data?.prioridad === 'Urgente') {
                    startBlinking('¡OT Urgente!');
                }
                if (change.type === 'modified') {
                    const oldData = null; // Firestore's onSnapshot for web doesn't provide old data directly
                    if (data?.prioridad === 'Urgente' && oldData?.prioridad !== 'Urgente') {
                       startBlinking('¡OT Urgente!');
                    }
                }
            });
        });
        unsubscribers.push(unsubOts);

        return () => {
            unsubscribers.forEach(unsub => unsub());
        };
    }, [user, startBlinking]);
}
