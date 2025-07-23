
// src/hooks/use-tab-session.ts
'use client';

import { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { userDatabase } from '@/lib/mock-data';
import type { CurrentTaskInfo } from '@/app/dashboard/tasks/current/page';
import { availableTasks } from '@/lib/constants';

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
    // Dispatch a storage event to notify other tabs.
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
    if (!tabId) return;

    loadUser();

    const handleStorageChange = (event: StorageEvent) => {
      if (event.key === SESSIONS_KEY || event.key === null) { // key is null for localStorage.clear()
        loadUser();
      }
    };

    window.addEventListener('storage', handleStorageChange);
    
    return () => {
      window.removeEventListener('storage', handleStorageChange);
    };
  }, [tabId, loadUser]);

  const login = (email: string, password: string): User | null => {
    const foundUser = userDatabase.users.find(
      (u) => u.email.toLowerCase() === email.toLowerCase() && u.password === password
    );

    if (foundUser) {
      const sessions = getSessions();
      sessions[tabId] = foundUser;
      saveSessions(sessions);
      // Manually update state for the current tab
      setUser(foundUser);
      return foundUser;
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

  const logout = useCallback(() => {
    if (!tabId) return;

    const sessions = getSessions();
    delete sessions[tabId];
    saveSessions(sessions);
    // Manually update state for the current tab
    setUser(null);
    router.push('/');
  }, [tabId, router]);

  return { user, login, logout, loadUser, tabId, checkForActiveTask };
}
