import { describe, it, expect } from 'vitest';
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
    pageCount: 20,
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
    { id: 'sec-body', name: 'Body', type: 'body', template: 'ruled', repeatCount: 20, settings: {}, enabled: true },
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

describe('layoutEngine tests', () => {
  it('should compile correct page sequence from sections', () => {
    const pages = compileBook(MOCK_PROJECT);

    // Front matter (Title page + Copyright)
    expect(pages[0].isFrontMatter).toBe(true);
    expect(pages[0].isBlank).toBe(false);
    expect(pages[0].elements.some(el => el.type === 'text' && el.text === 'Test Notebook')).toBe(true);

    // Body pages repeat matches
    const bodyPages = pages.filter(p => !p.isFrontMatter && !p.isBackMatter);
    expect(bodyPages.length).toBe(20);
    expect(bodyPages[0].elements.some(el => el.type === 'pattern' && el.style === 'ruled')).toBe(true);
  });

  it('should apply page overrides successfully', () => {
    const customizedProject: BookProject = {
      ...MOCK_PROJECT,
      pageOverrides: {
        5: {
          isBlank: true,
        },
        6: {
          pageStyle: 'dot-grid',
          customSpacing: 30,
          customHeader: 'Override Header',
          customFooter: 'Override Footer',
        },
      },
    };

    const pages = compileBook(customizedProject);

    // Page 5 override is blank
    const page5 = pages.find(p => p.pageIndex === 5);
    expect(page5).toBeDefined();
    expect(page5?.isBlank).toBe(true);

    // Page 6 style is dot-grid with customized spacing, header and footer overrides
    const page6 = pages.find(p => p.pageIndex === 6);
    expect(page6).toBeDefined();
    expect(page6?.isBlank).toBe(false);
    const patternEl = page6?.elements.find(el => el.type === 'pattern');
    expect(patternEl).toBeDefined();
    expect(patternEl?.type).toBe('pattern');
    if (patternEl?.type === 'pattern') {
      expect(patternEl.style).toBe('dot-grid');
      expect(patternEl.spacing).toBe(30);
    }

    // Verify customHeader and customFooter elements exist in page6
    expect(page6?.elements.some(el => el.type === 'text' && el.text === 'OVERRIDE HEADER')).toBe(true);
    expect(page6?.elements.some(el => el.type === 'text' && el.text === 'Override Footer')).toBe(true);
  });
});
