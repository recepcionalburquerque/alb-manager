// src/hooks/use-app-settings.ts
'use client';

import { createContext, useContext } from 'react';
import type { AppSettings } from '@/lib/types';

// 1. Create a context for the app settings
export const AppSettingsContext = createContext<AppSettings | null>(null);

// 2. Create a custom hook to easily access the context
export const useAppSettings = () => {
  return useContext(AppSettingsContext);
};
