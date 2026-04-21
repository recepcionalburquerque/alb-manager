// src/hooks/use-tab-session.ts
'use client';

import { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { userDatabase } from '@/lib/mock-data';
import { onAuthStateChanged, signInWithEmailAndPassword, signOut } from 'firebase/auth';
import { auth } from '@/lib/firebase';
import { getCurrentTaskForUser } from '@/lib/firestore';
import type { User } from '@/lib/types';

export const SESSIONS_KEY = 'ot_manager_sessions';
const TAB_ID_KEY = 'ot_manager_tab_id';

const getTabId = (): string => {
  if (typeof window === 'undefined') return '';
  let tabId = sessionStorage.getItem(TAB_ID_KEY);
  if (!tabId) {
    tabId = crypto.randomUUID();
    sessionStorage.setItem(TAB_ID_KEY, tabId);
  }
  return tabId;
};

const getSession = (tabId: string): User | null => {
  if (typeof window === 'undefined' || !tabId) return null;
  try {
    const sessions = sessionStorage.getItem(SESSIONS_KEY);
    if (!sessions || sessions.trim() === '') return null;
    const parsed = JSON.parse(sessions);
    return (parsed && typeof parsed === 'object') ? (parsed[tabId] || null) : null;
  } catch (e) {
    console.error("Error parsing sessions from storage:", e);
    // Cleanup potentially corrupt data
    try {
      sessionStorage.removeItem(SESSIONS_KEY);
    } catch (err) {}
    return null;
  }
};

const saveSession = (tabId: string, user: User | null) => {
    if (typeof window === 'undefined' || !tabId) return;
    try {
        const sessionsRaw = sessionStorage.getItem(SESSIONS_KEY);
        let parsed = {};
        if (sessionsRaw && sessionsRaw.trim() !== '') {
          try {
            parsed = JSON.parse(sessionsRaw);
          } catch (e) {
            parsed = {};
          }
        }
        
        if (user) {
            (parsed as any)[tabId] = user;
        } else {
            delete (parsed as any)[tabId];
        }
        sessionStorage.setItem(SESSIONS_KEY, JSON.stringify(parsed));
        window.dispatchEvent(new StorageEvent('storage', { key: SESSIONS_KEY }));
    } catch (e) {
        console.error("Error saving session to storage:", e);
    }
};


export function useTabSession() {
  const [tabId] = useState(getTabId);
  const [user, setUser] = useState<User | null>(null);
  const router = useRouter();

  const loadUser = useCallback(() => {
    if (!tabId || typeof window === 'undefined') return null;
    const currentUser = getSession(tabId);
    setUser(currentUser);
    return currentUser;
  }, [tabId]);
  
  useEffect(() => {
    loadUser();
    
    // Si auth no está inicializado (ej: durante el build), no hacemos nada
    if (!auth) return;
    
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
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
    if (!auth) return null;
    try {
        await signInWithEmailAndPassword(auth, email, password);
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
    if (!auth) return;
    try {
      await signOut(auth);
      router.push('/');
    } catch (error) {
      console.error("Error signing out:", error);
    }
  }, [router]);

  return { user, login, logout, loadUser, tabId, checkForActiveTask };
}