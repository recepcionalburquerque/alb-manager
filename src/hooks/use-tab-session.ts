// src/hooks/use-tab-session.ts
'use client';

import { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { userDatabase } from '@/lib/mock-data';
import { getAuth, onAuthStateChanged, signInWithEmailAndPassword, signOut } from 'firebase/auth';
import { app, db as firestoreDb } from '@/lib/firebase'; // Renamed to avoid conflict
import { getCurrentTaskForUser } from '@/lib/firestore';
import { getFirestore, terminate, initializeFirestore } from 'firebase/firestore';

export const SESSIONS_KEY = 'ot_manager_sessions';
const TAB_ID_KEY = 'ot_manager_tab_id';

interface User {
  id: string;
  name: string;
  email: string;
  role: 'Administrador' | 'Operario' | 'Coordinador' | 'Comprador';
  password?: string;
}

const getTabId = (): string => {
  if (typeof window === 'undefined') return '';
  let tabId = sessionStorage.getItem(TAB_ID_KEY);
  if (!tabId) {
    tabId = crypto.randomUUID();
    sessionStorage.setItem(TAB_ID_KEY, tabId);
  }
  return tabId;
};

// This custom session management is now simplified as Firebase handles persistence.
const getSession = (tabId: string): User | null => {
  if (typeof window === 'undefined') return null;
  try {
    const sessions = sessionStorage.getItem(SESSIONS_KEY);
    const parsed = sessions ? JSON.parse(sessions) : {};
    return parsed[tabId] || null;
  } catch {
    return null;
  }
};

const saveSession = (tabId: string, user: User | null) => {
    if (typeof window === 'undefined') return;
    const sessions = sessionStorage.getItem(SESSIONS_KEY);
    const parsed = sessions ? JSON.parse(sessions) : {};
    if (user) {
        parsed[tabId] = user;
    } else {
        delete parsed[tabId];
    }
    sessionStorage.setItem(SESSIONS_KEY, JSON.stringify(parsed));
    window.dispatchEvent(new StorageEvent('storage', { key: SESSIONS_KEY }));
};


export function useTabSession() {
  const [tabId] = useState(getTabId);
  const [user, setUser] = useState<User | null>(() => getSession(tabId));
  const router = useRouter();

  const loadUser = useCallback(() => {
    if (!tabId) return null;
    const currentUser = getSession(tabId);
    setUser(currentUser);
    return currentUser;
  }, [tabId]);
  
  useEffect(() => {
    const auth = getAuth(app);
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      // Terminate existing Firestore connection to clear old credentials
      await terminate(firestoreDb); 
      // Re-initialize Firestore to establish a new connection with the new auth state
      initializeFirestore(app, {});

      if (firebaseUser) {
        const mockUser = userDatabase.users.find(u => u.email.toLowerCase() === firebaseUser.email?.toLowerCase());
        if (mockUser) {
          const sessionUser = { ...mockUser, id: mockUser.id };
          saveSession(tabId, sessionUser);
          setUser(sessionUser);
        } else {
          saveSession(tabId, null);
          setUser(null);
        }
      } else {
        saveSession(tabId, null);
        setUser(null);
      }
    });

    const handleStorageChange = (e: StorageEvent) => {
        if (e.key === SESSIONS_KEY) {
            loadUser();
        }
    };
    window.addEventListener('storage', handleStorageChange);

    return () => {
        unsubscribe();
        window.removeEventListener('storage', handleStorageChange);
    };
  }, [tabId, loadUser]);
  
  const login = async (email: string, password: string): Promise<User | null> => {
    const auth = getAuth(app);
    try {
        await signInWithEmailAndPassword(auth, email, password);
        // onAuthStateChanged will handle setting the user state and saving the session
        const mockUser = userDatabase.users.find(u => u.email.toLowerCase() === email.toLowerCase());
        return mockUser || null;

    } catch (error) {
        console.error("Firebase Auth Error:", error);
        return null;
    }
  };

  const checkForActiveTask = useCallback(async (): Promise<boolean> => {
    if (!user) return false;
    try {
        const activeTask = await getCurrentTaskForUser(user.id);
        return !!activeTask;
    } catch {
        return false;
    }
  }, [user]);

  const logout = useCallback(async () => {
    const auth = getAuth(app);
    try {
      await signOut(auth);
      // onAuthStateChanged will handle clearing the session and user state
      router.push('/');
    } catch (error) {
      console.error("Error signing out:", error);
    }
  }, [router]);

  return { user, login, logout, loadUser, tabId, checkForActiveTask };
}
