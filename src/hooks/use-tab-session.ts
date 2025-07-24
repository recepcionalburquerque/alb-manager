// src/hooks/use-tab-session.ts
'use client';

import { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { userDatabase } from '@/lib/mock-data';
import { app, getAuth, setPersistence, browserSessionPersistence, signInWithEmailAndPassword, onAuthStateChanged, signOut } from '@/lib/firebase';


export const SESSIONS_KEY = 'ot_manager_sessions';
const TAB_ID_KEY = 'ot_manager_tab_id';
const CURRENT_TASKS_KEY = 'current_tasks_map';


interface User {
  id: string;
  name: string;
  email: string;
  role: 'Administrador' | 'Operario' | 'Coordinador';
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

const getSessions = (): Record<string, User> => {
  if (typeof window === 'undefined') return {};
  try {
    const sessions = localStorage.getItem(SESSIONS_KEY);
    return sessions ? JSON.parse(sessions) : {};
  } catch {
    return {};
  }
};

const saveSessions = (sessions: Record<string, User>) => {
    if (typeof window === 'undefined') return;
    localStorage.setItem(SESSIONS_KEY, JSON.stringify(sessions));
    window.dispatchEvent(new StorageEvent('storage', { key: SESSIONS_KEY }));
};


export function useTabSession() {
  const [tabId] = useState(getTabId);
  const [user, setUser] = useState<User | null>(null);
  const router = useRouter();
  
  const loadUser = useCallback(() => {
    if (!tabId) return null;
    const sessions = getSessions();
    const currentUser = sessions[tabId] || null;
    setUser(currentUser);
    return currentUser;
  }, [tabId]);


  useEffect(() => {
    loadUser();

    const handleStorageChange = (event: StorageEvent) => {
      if (event.key === SESSIONS_KEY || event.key === null) {
        loadUser();
      }
    };

    window.addEventListener('storage', handleStorageChange);

    const auth = getAuth(app);
    const unsubscribe = onAuthStateChanged(auth, (firebaseUser) => {
        if (!firebaseUser) {
             const sessions = getSessions();
             if (sessions[tabId]) {
                delete sessions[tabId];
                saveSessions(sessions);
             }
        }
    });
    
    return () => {
      window.removeEventListener('storage', handleStorageChange);
      unsubscribe();
    };
  }, [tabId, loadUser]);

  const login = async (email: string, password: string): Promise<User | null> => {
    const auth = getAuth(app);
    try {
        await setPersistence(auth, browserSessionPersistence);
        await signInWithEmailAndPassword(auth, email, password);
        // onAuthStateChanged will handle setting the user state
        const mockUser = userDatabase.users.find(u => u.email.toLowerCase() === email.toLowerCase());
        
        if (mockUser) {
            const sessions = getSessions();
            sessions[tabId] = mockUser;
            saveSessions(sessions);
            setUser(mockUser);
            return mockUser;
        }
        // If user is valid in firebase but not in our mock db, sign them out.
        const authSignOut = getAuth(app);
        await signOut(authSignOut);
        return null;

    } catch (error) {
        console.error("Firebase Auth Error:", error);
        return null;
    }
  };
  
   const checkForActiveTask = useCallback((): boolean => {
    if (!user) return false;
    try {
        const allTasksStr = localStorage.getItem(CURRENT_TASKS_KEY);
        if (!allTasksStr) return false;
        const allTasksMap = JSON.parse(allTasksStr);
        return !!allTasksMap[user.id];
    } catch {
        return false;
    }
  }, [user]);

  const logout = useCallback(async () => {
    const auth = getAuth(app);
    try {
        await signOut(auth);
    } catch (error) {
        console.error("Error signing out from Firebase:", error);
    } finally {
        const sessions = getSessions();
        delete sessions[tabId];
        saveSessions(sessions);
        setUser(null);
        router.push('/');
    }
  }, [router, tabId]);

  return { user, login, logout, loadUser, tabId, checkForActiveTask };
}
