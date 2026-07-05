import { useState, useEffect, useRef, useCallback } from 'react';
import { useBooker } from '../context/BookerContext';
import { BookProject } from '../types/publishing';

export const useUndoRedo = () => {
  const { config, dispatch } = useBooker();
  const [history, setHistory] = useState<BookProject[]>([]);
  const [redoHistory, setRedoHistory] = useState<BookProject[]>([]);

  const historyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastConfigPushedRef = useRef<string>(JSON.stringify(config));

  // Capture history on config change with debounce
  const saveToHistory = useCallback((nextConfig: BookProject) => {
    const nextStr = JSON.stringify(nextConfig);
    if (nextStr === lastConfigPushedRef.current) return;

    setHistory((prev) => {
      const parsedCurrent = JSON.parse(lastConfigPushedRef.current) as BookProject;
      const updated = [...prev, parsedCurrent];
      if (updated.length > 50) updated.shift();
      return updated;
    });
    setRedoHistory([]);
    lastConfigPushedRef.current = nextStr;
  }, []);

  useEffect(() => {
    if (historyTimerRef.current) {
      clearTimeout(historyTimerRef.current);
    }
    historyTimerRef.current = setTimeout(() => {
      saveToHistory(config);
    }, 600);
    return () => {
      if (historyTimerRef.current) {
        clearTimeout(historyTimerRef.current);
      }
    };
  }, [config, saveToHistory]);

  const handleUndo = useCallback(() => {
    setHistory((prev) => {
      if (prev.length === 0) return prev;
      const previous = prev[prev.length - 1];
      setRedoHistory((r) => [...r, config]);
      lastConfigPushedRef.current = JSON.stringify(previous);
      dispatch({ type: 'SET_CONFIG', payload: previous });
      return prev.slice(0, -1);
    });
  }, [config, dispatch]);

  const handleRedo = useCallback(() => {
    setRedoHistory((prev) => {
      if (prev.length === 0) return prev;
      const next = prev[prev.length - 1];
      setHistory((h) => [...h, config]);
      lastConfigPushedRef.current = JSON.stringify(next);
      dispatch({ type: 'SET_CONFIG', payload: next });
      return prev.slice(0, -1);
    });
  }, [config, dispatch]);

  // Keep handles in refs for event listener to avoid stale closure issues
  const undoRef = useRef(handleUndo);
  const redoRef = useRef(handleRedo);

  useEffect(() => {
    undoRef.current = handleUndo;
    redoRef.current = handleRedo;
  }, [handleUndo, handleRedo]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const isZ = e.key.toLowerCase() === 'z';
      const isY = e.key.toLowerCase() === 'y';
      const isCmdOrCtrl = e.metaKey || e.ctrlKey;

      if (isCmdOrCtrl && isZ) {
        e.preventDefault();
        if (e.shiftKey) {
          redoRef.current();
        } else {
          undoRef.current();
        }
      } else if (isCmdOrCtrl && isY) {
        e.preventDefault();
        redoRef.current();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  return {
    handleUndo,
    handleRedo,
    canUndo: history.length > 0,
    canRedo: redoHistory.length > 0,
  };
};
