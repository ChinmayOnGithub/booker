import { useEffect, useRef } from 'react';
import { useBooker } from '../context/BookerContext';

const AUTOSAVE_KEY = 'booker_project_autosave';
const AUTOSAVE_DEBOUNCE_MS = 1000;

export const useAutosave = () => {
  const { config } = useBooker();
  const autosaveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (autosaveTimerRef.current) {
      clearTimeout(autosaveTimerRef.current);
    }
    autosaveTimerRef.current = setTimeout(() => {
      if (typeof window !== 'undefined') {
        try {
          localStorage.setItem(AUTOSAVE_KEY, JSON.stringify(config));
        } catch {
          // localStorage full or unavailable
        }
      }
    }, AUTOSAVE_DEBOUNCE_MS);

    return () => {
      if (autosaveTimerRef.current) {
        clearTimeout(autosaveTimerRef.current);
      }
    };
  }, [config]);
};
