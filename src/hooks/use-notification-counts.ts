// src/hooks/use-notification-counts.ts
import { useState, useEffect } from 'react';
import { useTabSession } from '@/hooks/use-tab-session';
import { db } from '@/lib/firebase';
import { collection, onSnapshot, query, where, Unsubscribe } from 'firebase/firestore';

export function useNotificationCounts() {
    const { user } = useTabSession();
    const [assignedTasksCount, setAssignedTasksCount] = useState(0);
    const [pendingAuthsCount, setPendingAuthsCount] = useState(0);
    const [suspendedTasksCount, setSuspendedTasksCount] = useState(0);

    const userRole = user?.role;

    useEffect(() => {
        const unsubscribers: Unsubscribe[] = [];

        if (user && userRole) {
            // Listener for Assigned Tasks (Operator)
            if (userRole === 'Operario') {
                const q = query(
                    collection(db, 'tasks'),
                    where('userId', '==', user.id),
                    where('status', '==', 'Pendiente')
                );
                const unsubscribe = onSnapshot(q, (snapshot) => {
                    setAssignedTasksCount(snapshot.size);
                });
                unsubscribers.push(unsubscribe);
            }

            // Listeners for Suspended Tasks and Authorizations (Admin/Coordinator)
            if (userRole === 'Administrador' || userRole === 'Coordinador') {
                // Suspended Tasks
                const suspendedQuery = query(collection(db, 'tasks'), where('status', '==', 'Suspendida'));
                const unsubSuspended = onSnapshot(suspendedQuery, (snapshot) => {
                    setSuspendedTasksCount(snapshot.size);
                });
                unsubscribers.push(unsubSuspended);

                // Pending Authorizations
                const authsQuery = query(collection(db, 'authorizations'));
                const unsubAuths = onSnapshot(authsQuery, (snapshot) => {
                    setPendingAuthsCount(snapshot.size);
                });
                unsubscribers.push(unsubAuths);
            }
        } else {
            // If there's no user, ensure all counts are reset.
            setAssignedTasksCount(0);
            setPendingAuthsCount(0);
            setSuspendedTasksCount(0);
        }

        // Cleanup function to unsubscribe from all listeners when the user changes or component unmounts.
        return () => {
            unsubscribers.forEach(unsub => unsub());
        };
    }, [user, userRole]);

    return { assignedTasksCount, pendingAuthsCount, suspendedTasksCount };
}
