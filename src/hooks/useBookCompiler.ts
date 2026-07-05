import { useMemo } from 'react';
import { useBooker } from '../context/BookerContext';
import { compileBook } from '../utils/layoutEngine';
import { validateBook } from '../utils/validationEngine';

export const useBookCompiler = () => {
  const { config } = useBooker();

  const pages = useMemo(() => {
    return compileBook(config);
  }, [config]);

  const validationReport = useMemo(() => {
    return validateBook(config, pages);
  }, [config, pages]);

  return { pages, validationReport };
};
