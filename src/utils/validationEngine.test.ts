import { describe, it, expect } from 'vitest';
import { validateBook } from './validationEngine';
import { compileBook } from './layoutEngine';
import { BookProject } from '../types/publishing';

const BASE_PROJECT: BookProject = {
  format: 'bookproj',
  version: '1.0.0',
  generator: {
    name: 'Publishing Engine',
    version: '1.0.0',
    createdBy: 'Test Agent',
    website: 'test',
    copyright: '© Test',
  },
  metadata: {
    title: 'Test Notebook',
    subtitle: 'Test Subtitle',
    author: 'Test Author',
    publisher: 'Test Publisher',
    edition: '1st',
    language: 'English',
    publicationYear: '2026',
    interiorType: 'notebook',
  },
  printing: {
    trimSize: '6x9',
    paperType: 'white',
    bleed: false,
    marginType: 'automatic',
    mirrorMargins: true,
    customMargins: { top: 36, bottom: 36, inner: 45, outer: 27 },
    pageCount: 28,
  },
  theme: {
    primaryColor: '#000000',
    lineColor: 'black',
    lineThickness: 'light',
    lineSpacing: 22,
  },
  typography: {
    preset: 'classic',
    titleFont: 'EB Garamond',
    subtitleFont: 'EB Garamond',
    headerFont: 'Inter',
    footerFont: 'Inter',
    bodyFont: 'EB Garamond',
    pageNumberFont: 'Inter',
    titleSize: 24,
    subtitleSize: 14,
    headerSize: 8,
    footerSize: 8,
    bodySize: 10,
    pageNumberSize: 8,
    letterSpacing: 0,
    lineHeight: 1.2,
    textAlignment: 'left',
    bold: false,
    italic: false,
    smallCaps: false,
  },
  assets: [],
  sections: [
    { id: 'sec-title', name: 'Title Page', type: 'front', template: 'titlePage', repeatCount: 1, settings: {}, enabled: true },
    { id: 'sec-copy', name: 'Copyright Page', type: 'front', template: 'copyright', repeatCount: 1, settings: {}, enabled: true },
    { id: 'sec-body', name: 'Body', type: 'body', template: 'ruled', repeatCount: 26, settings: {}, enabled: true },
  ],
  pageOverrides: {},
  validation: {
    lastChecked: '2026-07-05',
    passed: true,
  },
  export: {
    format: 'pdf',
    quality: 'print',
  },
};

describe('validationEngine tests', () => {
  it('should pass on standard valid publishing engine configs', () => {
    const pages = compileBook(BASE_PROJECT);
    const report = validateBook(BASE_PROJECT, pages);
    expect(report.isValid).toBe(true);
    expect(report.errors.length).toBe(0);
  });

  it('should flag errors when margins are below KDP minimum requirements', () => {
    const customProject: BookProject = {
      ...BASE_PROJECT,
      printing: {
        ...BASE_PROJECT.printing,
        marginType: 'custom',
        customMargins: { top: 10, bottom: 10, inner: 15, outer: 10 },
      },
    };

    const pages = compileBook(customProject);
    const report = validateBook(customProject, pages);
    expect(report.isValid).toBe(false);
    expect(report.errors.some(err => err.type === 'error' && err.message.includes('too small'))).toBe(true);
  });

  it('should warn when total page count is odd (non-even parity)', () => {
    const oddProject: BookProject = {
      ...BASE_PROJECT,
      sections: [
        { id: 'sec-title', name: 'Title Page', type: 'front', template: 'titlePage', repeatCount: 1, settings: {}, enabled: true },
        // Total compiled pages will be odd (Title Page = 1)
        { id: 'sec-body', name: 'Body', type: 'body', template: 'ruled', repeatCount: 2, settings: {}, enabled: false },
      ],
    };

    const pages = compileBook(oddProject);
    const report = validateBook(oddProject, pages);
    expect(report.errors.some(err => err.message.includes('odd number'))).toBe(true);
  });

  it('should warn when footer overlaps with page number on same coordinates', () => {
    const overlappingProject: BookProject = {
      ...BASE_PROJECT,
      pageOverrides: {
        5: {
          customFooter: 'Overlap Text',
          footerAlign: 'right', // standard right-page footer is also right-aligned
        },
      },
    };

    const pages = compileBook(overlappingProject);
    const report = validateBook(overlappingProject, pages);
    expect(report.errors.some(err => err.message.includes('Footer overlap warning'))).toBe(true);
  });
});
