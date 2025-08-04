// src/hooks/use-realtime-notifications.ts
import { useState, useEffect, useRef, useCallback } from 'react';
import { useTabSession } from '@/hooks/use-tab-session';
import { db } from '@/lib/firebase';
import { collection, onSnapshot, query, where, Unsubscribe, DocumentChange } from 'firebase/firestore';
import type { OT } from '@/app/dashboard/ots/page';

const NOTIFICATION_SETTINGS_KEY = 'user_notification_settings';

const useTitleBlinker = (initialTitle: string) => {
    const [isBlinking, setIsBlinking] = useState(false);
    const intervalRef = useRef<NodeJS.Timeout | null>(null);

    const stopBlinking = useCallback(() => {
        if (intervalRef.current) {
            clearInterval(intervalRef.current);
            intervalRef.current = null;
        }
        document.title = initialTitle;
        setIsBlinking(false);
        window.removeEventListener('focus', stopBlinking);
        document.removeEventListener('visibilitychange', stopBlinking);
    }, [initialTitle]);

    const startBlinking = useCallback((message: string) => {
        if (document.hidden) {
            if (intervalRef.current) clearInterval(intervalRef.current);
            setIsBlinking(true);

            let isTitle = true;
            intervalRef.current = setInterval(() => {
                document.title = isTitle ? message : initialTitle;
                isTitle = !isTitle;
            }, 1000);

            const handleVisibilityChange = () => {
                if (!document.hidden) {
                    stopBlinking();
                }
            };

            document.addEventListener('visibilitychange', handleVisibilityChange);
            window.addEventListener('focus', stopBlinking);
        }
    }, [initialTitle, stopBlinking]);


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
    const initialLoadDone = useRef({ ots: false, auths: false, collabs: false });

    useEffect(() => {
        if (!user || (user.role !== 'Administrador' && user.role !== 'Coordinador')) {
            return;
        }

        const settings = JSON.parse(localStorage.getItem(NOTIFICATION_SETTINGS_KEY) || '{}');
        const notificationsEnabled = settings[user.id] ?? true;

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
        
        // Listener for new collaboration requests
        const collabsQuery = query(collection(db, 'collaborations'));
        const unsubCollabs = onSnapshot(collabsQuery, (snapshot) => {
             if (!initialLoadDone.current.collabs) {
                initialLoadDone.current.collabs = true;
                return;
            }
            snapshot.docChanges().forEach((change: DocumentChange) => {
                if (change.type === 'added') {
                    startBlinking('¡Colaboración!');
                }
            });
        });
        unsubscribers.push(unsubCollabs);

        // Listener for urgent OTs
        const otsQuery = query(collection(db, 'ots'));
        const unsubOts = onSnapshot(otsQuery, (snapshot) => {
            if (!initialLoadDone.current.ots) {
                initialLoadDone.current.ots = true;
                return;
            }
            snapshot.docChanges().forEach((change) => {
                const data = change.doc.data() as OT;
                if (change.type === 'added' && data.prioridad === 'Urgente') {
                    startBlinking('¡OT Urgente!');
                }
                if (change.type === 'modified') {
                    // Firestore doesn't provide old data in web SDK, so we can't reliably check
                    // if the priority *changed* to Urgente. This logic will notify on any modification
                    // to an already-urgent OT, which is an acceptable trade-off.
                    if (data.prioridad === 'Urgente') {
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
