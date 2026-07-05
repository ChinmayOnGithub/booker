import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { renderPDF } from './pdfEngine';
import { compileBook } from './layoutEngine';
import { BookProject } from '../types/publishing';

const MOCK_PROJECT: BookProject = {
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
    title: 'Test Title',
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
    bleed: true,
    marginType: 'automatic',
    mirrorMargins: true,
    customMargins: { top: 36, bottom: 36, inner: 45, outer: 27 },
    pageCount: 6,
  },
  theme: {
    primaryColor: '#000000',
    lineColor: 'black',
    lineThickness: 'light',
    lineSpacing: 22,
  },
  typography: {
    preset: 'classic',
    titleFont: 'Helvetica',
    subtitleFont: 'Helvetica',
    headerFont: 'Helvetica',
    footerFont: 'Helvetica',
    bodyFont: 'Helvetica',
    pageNumberFont: 'Helvetica',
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
    startPageNumberAtBody: true,
  },
  assets: [],
  sections: [
    { id: 'sec-title', name: 'Title Page', type: 'front', template: 'titlePage', repeatCount: 1, settings: {}, enabled: true },
    { id: 'sec-body', name: 'Body', type: 'body', template: 'ruled', repeatCount: 4, settings: {}, enabled: true },
  ],
  pageOverrides: {},
  validation: { lastChecked: '', passed: true },
  export: { format: 'pdf', quality: 'print' },
};

describe('pdfEngine', () => {
  beforeEach(() => {
    vi.stubGlobal('fetch', vi.fn());
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('should compile layout elements and render to a jsPDF instance successfully', async () => {
    const pages = compileBook(MOCK_PROJECT);
    const doc = await renderPDF(pages, '6x9', MOCK_PROJECT);

    expect(doc).toBeDefined();
    expect(doc.getNumberOfPages()).toBe(6);
  });

  it('should handle font fetch network failure gracefully without throwing', async () => {
    vi.mocked(fetch).mockRejectedValue(new Error('Network offline'));

    // Create a project that requests a custom Google Font (EB Garamond)
    const customFontProject: BookProject = {
      ...MOCK_PROJECT,
      typography: {
        ...MOCK_PROJECT.typography,
        titleFont: 'EB Garamond',
        bodyFont: 'EB Garamond',
      }
    };

    const pages = compileBook(customFontProject);
    
    // Should run to completion and fallback to core PDF fonts
    const doc = await renderPDF(pages, '6x9', customFontProject);
    expect(doc).toBeDefined();
    expect(doc.getNumberOfPages()).toBe(6);
  });
});
