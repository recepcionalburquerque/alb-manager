// src/hooks/use-tab-session.ts
'use client';

import { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { userDatabase } from '@/lib/mock-data';
import { getAuth } from 'firebase/auth';
import { 
  onAuthStateChanged, 
  signInWithEmailAndPassword, 
  signOut
} from 'firebase/auth';
import { app } from '@/lib/firebase';
import { getCurrentTaskForUser } from '@/lib/firestore';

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
    // Dispatch a storage event to notify other tabs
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
        const mockUser = userDatabase.users.find(u => u.email.toLowerCase() === firebaseUser.email?.toLowerCase());
        if (mockUser) {
          const sessionUser = { ...mockUser, id: mockUser.id };
          // Set user for all tabs
          Object.keys(sessions).forEach(key => {
              sessions[key] = sessionUser;
          });
          sessions[tabId] = sessionUser; // Ensure current tab is set
          setUser(sessionUser);
        } else {
            // User not in our mock DB, clear sessions
            Object.keys(sessions).forEach(key => {
                delete sessions[key];
            });
            setUser(null);
        }
      } else {
        // No firebase user, clear sessions
         Object.keys(sessions).forEach(key => {
            delete sessions[key];
        });
        setUser(null);
      }
      saveSessions(sessions);
    });

    loadUser();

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
        const mockUser = userDatabase.users.find(u => u.email.toLowerCase() === email.toLowerCase());
        
        if (mockUser) {
            const sessionUser = { ...mockUser, id: mockUser.id };
            const sessions = getSessions();
            // This will trigger onAuthStateChanged which handles setting the user for all tabs
            return sessionUser;
        }

    } catch (error) {
        console.error("Firebase Auth Error:", error);
        return null;
    }
    return null;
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
      // onAuthStateChanged will handle clearing sessions and user state
      router.push('/');
    } catch (error) {
      console.error("Error signing out:", error);
    }
  }, [router]);

  return { user, login, logout, loadUser, tabId, checkForActiveTask };
}
