// src/hooks/use-tab-session.ts
'use client';

import { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { userDatabase } from '@/lib/mock-data';
import type { CurrentTaskInfo } from '@/app/dashboard/tasks/current/page';
import { auth } from '@/lib/firebase';
import { signInWithEmailAndPassword, signOut, onAuthStateChanged, User as FirebaseUser } from 'firebase/auth';


export const SESSIONS_KEY = 'ot_manager_sessions';
const TAB_ID_KEY = 'ot_manager_tab_id';
const CURRENT_TASKS_KEY = 'current_tasks_map';
const SUSPENDED_TASKS_KEY = 'suspended_tasks_data';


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
  const [firebaseUser, setFirebaseUser] = useState<FirebaseUser | null>(null);
  const router = useRouter();
  
  const loadUser = useCallback(() => {
    if (!tabId) return null;
    const sessions = getSessions();
    const currentUser = sessions[tabId] || null;
    setUser(currentUser);
    return currentUser;
  }, [tabId]);


  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (fbUser) => {
      setFirebaseUser(fbUser);
      if (fbUser) {
        // User is signed in with Firebase, now load the role info from mock db
        const mockUser = userDatabase.users.find(u => u.email.toLowerCase() === fbUser.email?.toLowerCase());
        if (mockUser) {
          const sessions = getSessions();
          sessions[tabId] = { ...mockUser, id: fbUser.uid };
          saveSessions(sessions);
          setUser({ ...mockUser, id: fbUser.uid });
        } else {
            // User authenticated with Firebase but not in our mock DB, handle as needed
            // For now, treat as logged out from our app's perspective
            logout();
        }
      } else {
        // User is signed out from Firebase
        const sessions = getSessions();
        delete sessions[tabId];
        saveSessions(sessions);
        setUser(null);
      }
    });

    return () => unsubscribe();
  }, [tabId]);


  useEffect(() => {
    loadUser();

    const handleStorageChange = (event: StorageEvent) => {
      if (event.key === SESSIONS_KEY || event.key === null) {
        loadUser();
      }
    };

    window.addEventListener('storage', handleStorageChange);
    
    return () => {
      window.removeEventListener('storage', handleStorageChange);
    };
  }, [tabId, loadUser]);

  const login = async (email: string, password: string): Promise<User | null> => {
    try {
        await signInWithEmailAndPassword(auth, email, password);
        // onAuthStateChanged will handle setting the user state
        const mockUser = userDatabase.users.find(u => u.email.toLowerCase() === email.toLowerCase());
        return mockUser || null;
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
    try {
        await signOut(auth);
        // onAuthStateChanged will handle cleaning up state
        router.push('/');
    } catch (error) {
        console.error("Error signing out:", error);
    }
  }, [router]);

  return { user, login, logout, loadUser, tabId, checkForActiveTask };
}
