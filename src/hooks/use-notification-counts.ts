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
    const [pendingCollabsCount, setPendingCollabsCount] = useState(0);

    const userRole = user?.role;

    useEffect(() => {
        // Si no hay usuario, nos aseguramos de que no haya listeners activos y reseteamos los contadores.
        if (!user || !userRole) {
            setAssignedTasksCount(0);
            setPendingAuthsCount(0);
            setSuspendedTasksCount(0);
            setPendingCollabsCount(0);
            return; // Salimos temprano para no registrar listeners.
        }

        // Creamos un arreglo para guardar todas las funciones de desuscripción.
        const unsubscribers: Unsubscribe[] = [];

        // Listener for Assigned Tasks (Operator)
        if (userRole === 'Operario') {
            const q = query(
                collection(db, 'tasks'),
                where('userId', '==', user.id),
                where('status', '==', 'Pendiente')
            );
            const unsubscribe = onSnapshot(q, (snapshot) => {
                setAssignedTasksCount(snapshot.size);
            }, (error) => {
                console.error("Error in assigned tasks listener:", error);
                setAssignedTasksCount(0);
            });
            unsubscribers.push(unsubscribe);
        }

        // Listeners for Suspended Tasks and Authorizations (Admin/Coordinator)
        if (userRole === 'Administrador' || userRole === 'Coordinador') {
            // Suspended Tasks
            const suspendedQuery = query(collection(db, 'tasks'), where('status', '==', 'Suspendida'));
            const unsubSuspended = onSnapshot(suspendedQuery, (snapshot) => {
                setSuspendedTasksCount(snapshot.size);
            }, (error) => {
                console.error("Error in suspended tasks listener:", error);
                setSuspendedTasksCount(0);
            });
            unsubscribers.push(unsubSuspended);

            // Pending Suspension Authorizations
            const authsQuery = query(collection(db, 'authorizations'));
            const unsubAuths = onSnapshot(authsQuery, (snapshot) => {
                setPendingAuthsCount(snapshot.size);
            }, (error) => {
                console.error("Error in authorizations listener:", error);
                setPendingAuthsCount(0);
            });
            unsubscribers.push(unsubAuths);

            // Pending Collaboration Authorizations
            const collabsQuery = query(collection(db, 'collaborations'));
            const unsubCollabs = onSnapshot(collabsQuery, (snapshot) => {
                setPendingCollabsCount(snapshot.size);
            }, (error) => {
                console.error("Error in collaborations listener:", error);
                setPendingCollabsCount(0);
            });
            unsubscribers.push(unsubCollabs);
        }

        // Función de limpieza: se ejecuta cuando el usuario cambia o el componente se desmonta.
        return () => {
            unsubscribers.forEach(unsub => unsub());
        };
    }, [user, userRole]); // Se re-ejecuta si el usuario o su rol cambian.

    return { assignedTasksCount, pendingAuthsCount, suspendedTasksCount, pendingCollabsCount };
}
