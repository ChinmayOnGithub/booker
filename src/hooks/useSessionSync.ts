import { useEffect } from 'react';
import { useBooker } from '../context/BookerContext';

const AUTOSAVE_KEY = 'booker_project_autosave';

export const useSessionSync = () => {
  const {
    step,
    zoom,
    previewPageIndex,
    selectedOverridePageIndex,
    dispatch,
  } = useBooker();

  // Load state on mount to prevent hydration mismatch
  useEffect(() => {
    if (typeof window !== 'undefined') {
      try {
        const savedStep = sessionStorage.getItem('booker_step');
        if (savedStep) dispatch({ type: 'SET_STEP', payload: Number(savedStep) });

        const savedPage = sessionStorage.getItem('booker_previewPageIndex');
        if (savedPage) dispatch({ type: 'SET_PREVIEW_PAGE_INDEX', payload: Number(savedPage) });

        const savedOverridePage = sessionStorage.getItem('booker_selectedOverridePageIndex');
        if (savedOverridePage) dispatch({ type: 'SET_SELECTED_OVERRIDE_PAGE_INDEX', payload: Number(savedOverridePage) });

        const savedZoom = sessionStorage.getItem('booker_zoom');
        if (savedZoom) dispatch({ type: 'SET_ZOOM', payload: Number(savedZoom) });

        const savedConfig = localStorage.getItem(AUTOSAVE_KEY);
        if (savedConfig) {
          const parsed = JSON.parse(savedConfig);
          if (parsed.format === 'bookproj') {
            dispatch({ type: 'SET_CONFIG', payload: parsed });
          }
        }
      } catch (e) {
        console.warn('Failed to restore wizard state from storage:', e);
      }
    }
  }, [dispatch]);

  // Sync back to sessionStorage on changes
  useEffect(() => {
    if (typeof window !== 'undefined') {
      sessionStorage.setItem('booker_step', String(step));
    }
  }, [step]);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      sessionStorage.setItem('booker_previewPageIndex', String(previewPageIndex));
    }
  }, [previewPageIndex]);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      sessionStorage.setItem('booker_selectedOverridePageIndex', String(selectedOverridePageIndex));
    }
  }, [selectedOverridePageIndex]);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      sessionStorage.setItem('booker_zoom', String(zoom));
    }
  }, [zoom]);
};
