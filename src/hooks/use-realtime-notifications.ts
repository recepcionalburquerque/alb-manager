// src/hooks/use-realtime-notifications.ts
import { useState, useEffect, useRef, useCallback } from 'react';
import { useTabSession } from '@/hooks/use-tab-session';
import { db } from '@/lib/firebase';
import { collection, onSnapshot, query, Unsubscribe, DocumentChange } from 'firebase/firestore';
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

    const showNotification = useCallback((title: string, body: string) => {
        if ('Notification' in window && Notification.permission === 'granted') {
            new Notification(title, { body });
        } else {
            // Fallback to title blinking if notifications are not granted or available
            startBlinking(title);
        }
    }, [startBlinking]);

    useEffect(() => {
        if (!user || (user.role !== 'Administrador' && user.role !== 'Coordinador')) {
            return;
        }

        const settings = JSON.parse(localStorage.getItem(NOTIFICATION_SETTINGS_KEY) || '{}');
        const notificationsEnabled = settings[user.id] ?? false; // Default to false now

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
                    showNotification('¡Nueva Solicitud!', 'Un operario requiere aprobación para suspender una tarea.');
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
                    showNotification('¡Colaboración!', 'Se ha solicitado añadir un operario a una tarea.');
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
                if ((change.type === 'added' || change.type === 'modified') && data.prioridad === 'Urgente') {
                    showNotification(`¡OT Urgente! (${data.id})`, `La OT para ${data.cliente} ha sido marcada como urgente.`);
                }
            });
        });
        unsubscribers.push(unsubOts);

        return () => {
            unsubscribers.forEach(unsub => unsub());
        };
    }, [user, showNotification, startBlinking]);
}
