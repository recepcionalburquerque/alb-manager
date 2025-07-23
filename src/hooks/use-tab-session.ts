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

  const logout = useCallback(() => {
    if (!tabId || !user) return;

    // --- START: LOGIC TO SUSPEND ACTIVE TASK ---
    try {
        const allTasksStr = localStorage.getItem(CURRENT_TASKS_KEY);
        const allTasksMap = allTasksStr ? JSON.parse(allTasksStr) : {};
        const activeTask: CurrentTaskInfo | undefined = allTasksMap[user.id];

        if (activeTask) {
            const elapsedTime = Math.floor((Date.now() - activeTask.startTime) / 1000);
            const suspendedTask = {
                ...activeTask,
                suspensionReason: 'Cierre de sesión',
                elapsedTime: elapsedTime,
                status: 'Suspendida' as const,
                taskName: availableTasks.find(t => t.id === activeTask.details.task)?.label || 'N/A',
                uniqueId: `${activeTask.details.id}-${activeTask.details.task}-${Date.now()}`
            };

            const storedSuspended = localStorage.getItem(SUSPENDED_TASKS_KEY);
            const suspendedTasks = storedSuspended ? JSON.parse(storedSuspended) : [];
            localStorage.setItem(SUSPENDED_TASKS_KEY, JSON.stringify([suspendedTask, ...suspendedTasks]));

            delete allTasksMap[user.id];
            
            if (Object.keys(allTasksMap).length > 0) {
                localStorage.setItem(CURRENT_TASKS_KEY, JSON.stringify(allTasksMap));
            } else {
                localStorage.removeItem(CURRENT_TASKS_KEY);
            }
             window.dispatchEvent(new StorageEvent('storage', { key: CURRENT_TASKS_KEY }));
             window.dispatchEvent(new StorageEvent('storage', { key: SUSPENDED_TASKS_KEY }));
        }
    } catch (e) {
        console.error("Error trying to suspend task on logout:", e);
    }
    // --- END: LOGIC TO SUSPEND ACTIVE TASK ---

    const sessions = getSessions();
    delete sessions[tabId];
    saveSessions(sessions);
    // Manually update state for the current tab
    setUser(null);
    router.push('/');
  }, [tabId, user, router]);

  return { user, login, logout, loadUser, tabId };
}
