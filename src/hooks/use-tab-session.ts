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
    const sessions = sessionStorage.getItem(SESSIONS_KEY);
    return sessions ? JSON.parse(sessions) : {};
  } catch {
    return {};
  }
};

const saveSessions = (sessions: Record<string, User>) => {
    if (typeof window === 'undefined') return;
    sessionStorage.setItem(SESSIONS_KEY, JSON.stringify(sessions));
    // When using sessionStorage, storage event is not fired.
    // We don't need to dispatch it as sessions are tab-specific now.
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

    // When using sessionStorage, we need a way to listen to changes within the same tab,
    // for example when the login function updates it. A custom event could be used,
    // but for this app's logic, just calling loadUser is sufficient.
    loadUser();

    // No need for storage event listener with sessionStorage as it's tab-specific.

    return () => {
        unsubscribe();
    };
  }, [tabId, loadUser]);
  
  const login = async (email: string, password: string): Promise<User | null> => {
    const auth = getAuth(app);
    try {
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
      // Manually clear session for this tab after sign out
      const sessions = getSessions();
      delete sessions[tabId];
      saveSessions(sessions);
      setUser(null);
      
      // Force a hard reload to clear all states and listeners.
      window.location.href = '/';
    } catch (error) {
      console.error("Error signing out:", error);
    }
  }, [tabId]);

  return { user, login, logout, loadUser, tabId, checkForActiveTask };
}
