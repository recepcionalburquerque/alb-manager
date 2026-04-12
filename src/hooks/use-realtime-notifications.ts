// src/hooks/use-realtime-notifications.ts
'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import { useTabSession } from '@/hooks/use-tab-session';
import { db } from '@/lib/firebase';
import { collection, onSnapshot, query, Unsubscribe, DocumentChange } from 'firebase/firestore';
import type { OT } from '@/lib/types';

const NOTIFICATION_SETTINGS_KEY = 'user_notification_settings';

const useTitleBlinker = (initialTitle: string) => {
    const [isBlinking, setIsBlinking] = useState(false);
    const intervalRef = useRef<NodeJS.Timeout | null>(null);

    const stopBlinking = useCallback(() => {
        if (intervalRef.current) {
            clearInterval(intervalRef.current);
            intervalRef.current = null;
        }
        if (typeof document !== 'undefined') {
            document.title = initialTitle;
        }
        setIsBlinking(false);
        if (typeof window !== 'undefined') {
            window.removeEventListener('focus', stopBlinking);
            document.removeEventListener('visibilitychange', stopBlinking);
        }
    }, [initialTitle]);

    const startBlinking = useCallback((message: string) => {
        if (typeof document !== 'undefined' && document.hidden) {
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
        if (typeof window !== 'undefined' && 'Notification' in window && Notification.permission === 'granted') {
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

        // Safe access to localStorage inside useEffect
        let settings = {};
        try {
            const stored = localStorage.getItem(NOTIFICATION_SETTINGS_KEY);
            if (stored && typeof stored === 'string' && stored.trim() !== '') {
                settings = JSON.parse(stored);
            }
        } catch (e) {
            console.error("Error parsing notification settings:", e);
        }
        
        const notificationsEnabled = (settings as any)[user.id] ?? false;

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
        const otPriorities = new Map<string, string>();

        const unsubOts = onSnapshot(otsQuery, (snapshot) => {
            if (!initialLoadDone.current.ots) {
                snapshot.forEach(doc => {
                    const data = doc.data() as OT;
                    otPriorities.set(data.id, data.prioridad || 'Normal');
                });
                initialLoadDone.current.ots = true;
                return;
            }

            snapshot.docChanges().forEach((change) => {
                const docId = change.doc.id;
                const dataAfter = change.doc.data() as OT;
                const priorityAfter = dataAfter.prioridad || 'Normal';
                const priorityBefore = otPriorities.get(docId) || 'Normal';

                if (change.type === 'added' && priorityAfter === 'Urgente') {
                     showNotification(`¡OT Urgente Creada! (${dataAfter.id})`, `La OT para ${dataAfter.cliente} se creó como urgente.`);
                } else if (change.type === 'modified') {
                    if (priorityBefore !== 'Urgente' && priorityAfter === 'Urgente') {
                         showNotification(`¡Prioridad Cambiada a Urgente! (${dataAfter.id})`, `La OT para ${dataAfter.cliente} ahora es urgente.`);
                    }
                }
                
                otPriorities.set(docId, priorityAfter);

                 if (change.type === 'removed') {
                    otPriorities.delete(docId);
                }
            });
        });
        unsubscribers.push(unsubOts);


        return () => {
            unsubscribers.forEach(unsub => unsub());
        };
    }, [user, showNotification, startBlinking]);
}
