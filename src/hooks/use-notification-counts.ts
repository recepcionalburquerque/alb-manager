// src/hooks/use-notification-counts.ts
'use client';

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
    const [pendingRequirementsCount, setPendingRequirementsCount] = useState(0);
    const [incompleteVouchersCount, setIncompleteVouchersCount] = useState(0);
    const [pendingQuotationsCount, setPendingQuotationsCount] = useState(0);   

    const userRole = user?.role;

    useEffect(() => {
        if (!user || !userRole) {
            setAssignedTasksCount(0);
            setPendingAuthsCount(0);
            setSuspendedTasksCount(0);
            setPendingCollabsCount(0);
            setPendingRequirementsCount(0);
            setIncompleteVouchersCount(0);
            setPendingQuotationsCount(0);
            return;
        }

        const unsubscribers: Unsubscribe[] = [];

        if (userRole === 'Operario') {
            const assignedQuery = query(
                collection(db, 'tasks'),
                where('userId', '==', user.id),
                where('status', '==', 'Pendiente')
            );
            const unsubAssigned = onSnapshot(assignedQuery, (snapshot) => {
                setAssignedTasksCount(snapshot.size);
            }, (error) => {
                console.error("Error in assigned tasks listener:", error);
                setAssignedTasksCount(0);
            });
            unsubscribers.push(unsubAssigned);

            const suspendedQuery = query(
                collection(db, 'tasks'),
                where('userId', '==', user.id),
                where('status', '==', 'Suspendida')
            );
            const unsubSuspended = onSnapshot(suspendedQuery, (snapshot) => {
                setSuspendedTasksCount(snapshot.size);
            }, (error) => {
                console.error("Error in operator suspended tasks listener:", error);
                setSuspendedTasksCount(0);
            });
            unsubscribers.push(unsubSuspended);
        }

        if (userRole === 'Administrador' || userRole === 'Coordinador') {
            const suspendedQuery = query(collection(db, 'tasks'), where('status', '==', 'Suspendida'));
            const unsubSuspended = onSnapshot(suspendedQuery, (snapshot) => {
                setSuspendedTasksCount(snapshot.size);
            }, (error) => {
                console.error("Error in suspended tasks listener:", error);
                setSuspendedTasksCount(0);
            });
            unsubscribers.push(unsubSuspended);

            const authsQuery = query(collection(db, 'authorizations'));
            const unsubAuths = onSnapshot(authsQuery, (snapshot) => {
                setPendingAuthsCount(snapshot.size);
            }, (error) => {
                console.error("Error in authorizations listener:", error);
                setPendingAuthsCount(0);
            });
            unsubscribers.push(unsubAuths);

            const collabsQuery = query(collection(db, 'collaborations'));
            const unsubCollabs = onSnapshot(collabsQuery, (snapshot) => {
                setPendingCollabsCount(snapshot.size);
            }, (error) => {
                console.error("Error in collaborations listener:", error);
                setPendingCollabsCount(0);
            });
            unsubscribers.push(unsubCollabs);

            // Listener for OTs ready for quotation
            const quotesQuery = query(
                collection(db, 'ots'), 
                where('readyForQuotation', '==', true)
            );
            const unsubQuotes = onSnapshot(quotesQuery, (snapshot) => {
                setPendingQuotationsCount(snapshot.size);
            }, (error) => {
                console.error("Error in quotations listener:", error);
                setPendingQuotationsCount(0);
            });
            unsubscribers.push(unsubQuotes);
        }
        
        if (userRole === 'Comprador' || userRole === 'Administrador' || userRole === 'Coordinador') {
            const reqsQuery = query(collection(db, 'requirements'), where('status', '==', 'Solicitado'));
            const unsubReqs = onSnapshot(reqsQuery, (snapshot) => {
                setPendingRequirementsCount(snapshot.size);
            }, (error) => {
                console.error("Error in requirements listener:", error);
                setPendingRequirementsCount(0);
            });
            unsubscribers.push(unsubReqs);
        } else {
            setPendingRequirementsCount(0);
        }
        
        if (userRole === 'Comprador' || userRole === 'Administrador') {
            const vouchersQuery = query(collection(db, 'valesRepuestos'), where('status', '!=', 'Completo'));
            const unsubVouchers = onSnapshot(vouchersQuery, (snapshot) => {
                setIncompleteVouchersCount(snapshot.size);
            }, (error) => {
                console.error("Error in vouchers listener:", error);
                setIncompleteVouchersCount(0);
            });
            unsubscribers.push(unsubVouchers);
        } else {
            setIncompleteVouchersCount(0);
        }


        return () => {
            unsubscribers.forEach(unsub => unsub());
        };
    }, [user, userRole]);

    return { 
        assignedTasksCount, 
        pendingAuthsCount, 
        suspendedTasksCount, 
        pendingCollabsCount, 
        pendingRequirementsCount, 
        incompleteVouchersCount,
        pendingQuotationsCount
    };
}
