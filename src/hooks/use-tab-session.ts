// src/hooks/use-tab-session.ts
'use client';

import { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { userDatabase } from '@/lib/mock-data';
import { getAuth } from 'firebase/auth';
import { 
  onAuthStateChanged, 
  signInWithEmailAndPassword, 
  signOut,
  setPersistence,
  browserSessionPersistence 
} from 'firebase/auth';
import { app } from '@/lib/firebase';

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
    const auth = getAuth(app);
    const unsubscribe = onAuthStateChanged(auth, (firebaseUser) => {
      const sessions = getSessions();
      if (firebaseUser) {
        // Find the corresponding mock user to get role and other app-specific details
        const mockUser = userDatabase.users.find(u => u.email.toLowerCase() === firebaseUser.email?.toLowerCase());
        if (mockUser) {
          const sessionUser = { ...mockUser, id: mockUser.id };
          sessions[tabId] = sessionUser;
          setUser(sessionUser);
        } else {
            // User authenticated with Firebase but not found in our app's user list
            delete sessions[tabId];
            setUser(null);
        }
      } else {
        delete sessions[tabId];
        setUser(null);
      }
      saveSessions(sessions);
    });

    // Also listen for manual changes in other tabs
     const handleStorageChange = (event: StorageEvent) => {
      if (event.key === SESSIONS_KEY || event.key === null) {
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
        await setPersistence(auth, browserSessionPersistence);
        await signInWithEmailAndPassword(auth, email, password);
        // onAuthStateChanged will handle setting the user state
        const mockUser = userDatabase.users.find(u => u.email.toLowerCase() === email.toLowerCase());
        
        if (mockUser) {
            return mockUser;
        }

    } catch (error) {
        console.error("Firebase Auth Error:", error);
        return null;
    }
    return null;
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
      // No need to manually update state, onAuthStateChanged will fire
      // and trigger a re-render.
      // Force a hard reload to clear all states and listeners.
      window.location.href = '/';
    } catch (error) {
      console.error("Error signing out:", error);
    }
  }, []);

  return { user, login, logout, loadUser, tabId, checkForActiveTask };
}
