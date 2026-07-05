import React, { createContext, useContext, useReducer, ReactNode } from 'react';
import { BookProject, PageOverride, VisualElement } from '../types/publishing';
import { DEFAULT_PROJECT, TYPOGRAPHY_PRESETS } from '../data/defaults';
import { migratePageOverrides } from '../utils/layoutEngine';
import { BOOK_PRESETS } from '../data/templates';

export interface ActiveEdit {
  context: string;
  pageIndex: number;
  value: string;
  rect: { top: number; left: number; width: number; height: number };
  fontFamily?: string;
  fontSize?: number;
  align?: string;
  bold?: boolean;
  italic?: boolean;
  color?: string;
}

  export interface BookerState {
  config: BookProject;
  step: number;
  previewPageIndex: number;
  selectedOverridePageIndex: number;
  zoom: number;
  showBleedGuides: boolean;
  activeMobileView: 'settings' | 'preview';
  exportFilename: string;
  activeEdit: ActiveEdit | null;
  draggedIndex: number | null;
}

export type BookerAction =
  | { type: 'SET_CONFIG'; payload: BookProject }
  | { type: 'SET_STEP'; payload: number }
  | { type: 'SET_PREVIEW_PAGE_INDEX'; payload: number }
  | { type: 'SET_SELECTED_OVERRIDE_PAGE_INDEX'; payload: number }
  | { type: 'SET_ZOOM'; payload: number }
  | { type: 'SET_SHOW_BLEED_GUIDES'; payload: boolean }
  | { type: 'SET_ACTIVE_MOBILE_VIEW'; payload: 'settings' | 'preview' }
  | { type: 'SET_EXPORT_FILENAME'; payload: string }
  | { type: 'SET_ACTIVE_EDIT'; payload: ActiveEdit | null }
  | { type: 'SET_DRAGGED_INDEX'; payload: number | null }
  | { type: 'UPDATE_NESTED'; section: keyof BookProject; updates: any }
  | { type: 'TOGGLE_SECTION'; template: string; enabled: boolean }
  | { type: 'UPDATE_SECTION_REPEAT'; typeOrTemplate: string; repeatCount: number }
  | { type: 'MOVE_SECTION'; index: number; direction: 'up' | 'down' }
  | { type: 'DROP_SECTION'; index: number }
  | { type: 'UPDATE_PAGE_OVERRIDE'; pageIndex: number; updates: Partial<PageOverride> }
  | { type: 'APPLY_PRESET'; preset: 'chess' | 'sys-design' | 'notebook' | 'planner' | 'composition' }
  | { type: 'APPLY_TYPOGRAPHY_PRESET'; preset: keyof typeof TYPOGRAPHY_PRESETS }
  | { type: 'RESET_PROJECT' };

const initialState: BookerState = {
  config: { ...DEFAULT_PROJECT },
  step: 1,
  previewPageIndex: 0,
  selectedOverridePageIndex: 1,
  zoom: 1,
  showBleedGuides: true,
  activeMobileView: 'settings',
  exportFilename: '',
  activeEdit: null,
  draggedIndex: null,
};

function bookerReducer(state: BookerState, action: BookerAction): BookerState {
  switch (action.type) {
    case 'SET_CONFIG':
      return { ...state, config: action.payload };
    case 'SET_STEP':
      return { ...state, step: action.payload };
    case 'SET_PREVIEW_PAGE_INDEX':
      return { ...state, previewPageIndex: action.payload };
    case 'SET_SELECTED_OVERRIDE_PAGE_INDEX':
      return { ...state, selectedOverridePageIndex: action.payload };
    case 'SET_ZOOM':
      return { ...state, zoom: action.payload };
    case 'SET_SHOW_BLEED_GUIDES':
      return { ...state, showBleedGuides: action.payload };
    case 'SET_ACTIVE_MOBILE_VIEW':
      return { ...state, activeMobileView: action.payload };
    case 'SET_EXPORT_FILENAME':
      return { ...state, exportFilename: action.payload };
    case 'SET_ACTIVE_EDIT':
      return { ...state, activeEdit: action.payload };
    case 'SET_DRAGGED_INDEX':
      return { ...state, draggedIndex: action.payload };
    
    case 'UPDATE_NESTED': {
      const { section, updates } = action;
      const prevSection = state.config[section];
      const updatedVal = typeof prevSection === 'object' && !Array.isArray(prevSection)
        ? { ...(prevSection as object), ...updates }
        : updates;
      return {
        ...state,
        config: {
          ...state.config,
          [section]: updatedVal,
        },
      };
    }

    case 'TOGGLE_SECTION': {
      const { template, enabled } = action;
      const newSections = state.config.sections.map((s) => (s.template === template ? { ...s, enabled } : s));
      const migratedOverrides = migratePageOverrides(state.config, newSections);
      return {
        ...state,
        config: {
          ...state.config,
          sections: newSections,
          pageOverrides: migratedOverrides,
        },
      };
    }

    case 'UPDATE_SECTION_REPEAT': {
      const { typeOrTemplate, repeatCount } = action;
      const newSections = state.config.sections.map((s) =>
        s.type === typeOrTemplate || s.template === typeOrTemplate ? { ...s, repeatCount } : s
      );
      const migratedOverrides = migratePageOverrides(state.config, newSections);
      return {
        ...state,
        config: {
          ...state.config,
          sections: newSections,
          pageOverrides: migratedOverrides,
        },
      };
    }

    case 'MOVE_SECTION': {
      const { index, direction } = action;
      const nextIndex = direction === 'up' ? index - 1 : index + 1;
      if (nextIndex < 0 || nextIndex >= state.config.sections.length) return state;

      const updatedSections = [...state.config.sections];
      const temp = updatedSections[index];
      updatedSections[index] = updatedSections[nextIndex];
      updatedSections[nextIndex] = temp;

      const migratedOverrides = migratePageOverrides(state.config, updatedSections);
      return {
        ...state,
        config: {
          ...state.config,
          sections: updatedSections,
          pageOverrides: migratedOverrides,
        },
      };
    }

    case 'DROP_SECTION': {
      const { index } = action;
      if (state.draggedIndex === null) return state;
      const updatedSections = [...state.config.sections];
      const [draggedItem] = updatedSections.splice(state.draggedIndex, 1);
      updatedSections.splice(index, 0, draggedItem);

      const migratedOverrides = migratePageOverrides(state.config, updatedSections);
      return {
        ...state,
        draggedIndex: null,
        config: {
          ...state.config,
          sections: updatedSections,
          pageOverrides: migratedOverrides,
        },
      };
    }

    case 'UPDATE_PAGE_OVERRIDE': {
      const { pageIndex, updates } = action;
      const existing = state.config.pageOverrides[pageIndex] || {};
      const updatedOverride = { ...existing, ...updates };

      const cleanedOverride: PageOverride = {};
      if (updatedOverride.isBlank !== undefined) cleanedOverride.isBlank = updatedOverride.isBlank;
      if (updatedOverride.pageStyle !== undefined) cleanedOverride.pageStyle = updatedOverride.pageStyle;
      if (updatedOverride.customSpacing !== undefined) cleanedOverride.customSpacing = updatedOverride.customSpacing;
      if (updatedOverride.customHeader !== undefined) cleanedOverride.customHeader = updatedOverride.customHeader;
      if (updatedOverride.customFooter !== undefined) cleanedOverride.customFooter = updatedOverride.customFooter;

      const copy = { ...state.config.pageOverrides };
      if (Object.keys(cleanedOverride).length === 0) {
        delete copy[pageIndex];
      } else {
        copy[pageIndex] = cleanedOverride;
      }

      return {
        ...state,
        config: {
          ...state.config,
          pageOverrides: copy,
        },
      };
    }

    case 'APPLY_PRESET': {
      const templateData = BOOK_PRESETS[action.preset];
      if (templateData) {
        return {
          ...state,
          previewPageIndex: 0,
          config: {
            ...state.config,
            ...templateData,
            metadata: {
              ...state.config.metadata,
              ...templateData.metadata,
            },
            printing: {
              ...state.config.printing,
              ...templateData.printing,
            },
            theme: {
              ...state.config.theme,
              ...templateData.theme,
            },
            sections: templateData.sections || state.config.sections,
            pageOverrides: {},
          } as unknown as BookProject,
        };
      }
      return {
        ...state,
        previewPageIndex: 0,
        config: { ...DEFAULT_PROJECT },
      };
    }

    case 'APPLY_TYPOGRAPHY_PRESET': {
      const details = TYPOGRAPHY_PRESETS[action.preset];
      if (!details) return state;
      return {
        ...state,
        config: {
          ...state.config,
          typography: {
            ...state.config.typography,
            preset: action.preset,
            titleFont: details.titleFont,
            subtitleFont: details.titleFont,
            bodyFont: details.bodyFont,
            headerFont: details.headerFont,
            footerFont: details.headerFont,
            pageNumberFont: details.pageNumberFont,
          },
        },
      };
    }

    case 'RESET_PROJECT':
      return {
        ...state,
        step: 1,
        previewPageIndex: 0,
        config: { ...DEFAULT_PROJECT },
      };

    default:
      return state;
  }
}

interface BookerContextType extends BookerState {
  dispatch: React.Dispatch<BookerAction>;
}

const BookerContext = createContext<BookerContextType | undefined>(undefined);

export const BookerProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [state, dispatch] = useReducer(bookerReducer, initialState);

  return (
    <BookerContext.Provider value={{ ...state, dispatch }}>
      {children}
    </BookerContext.Provider>
  );
};

export const useBooker = () => {
  const context = useContext(BookerContext);
  if (!context) {
    throw new Error('useBooker must be used within a BookerProvider');
  }
  return context;
};
