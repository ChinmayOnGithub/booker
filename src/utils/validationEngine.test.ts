import { describe, it, expect } from 'vitest';
import { validateBook } from './validationEngine';
import { compileBook } from './layoutEngine';
import { BookProject, PaperType } from '../types/publishing';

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
    pageCount: 80,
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
    { id: 'sec-body', name: 'Body', type: 'body', template: 'ruled', repeatCount: 78, settings: {}, enabled: true },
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

  it('should warn when embedded image asset is below 300 DPI threshold', () => {
    // 1x1 PNG base64 string
    const lowResBase64 = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';
    const lowResProject: BookProject = {
      ...BASE_PROJECT,
      assets: [
        {
          id: 'test-image',
          type: 'image',
          name: 'Test Thumbnail',
          value: lowResBase64,
        },
      ],
    };

    const pages = compileBook(lowResProject);
    const report = validateBook(lowResProject, pages);
    expect(report.errors.some(err => err.message.includes('Low resolution asset'))).toBe(true);
  });

  it('should flag an error when more than 4 consecutive blank pages exist', () => {
    const blankProject: BookProject = {
      ...BASE_PROJECT,
      sections: [
        { id: 'sec-title', name: 'Title Page', type: 'front', template: 'titlePage', repeatCount: 1, settings: {}, enabled: true },
        // Create 5 blank body pages
        { id: 'sec-body', name: 'Body', type: 'body', template: 'blank', repeatCount: 5, settings: {}, enabled: true },
      ],
    };

    const pages = compileBook(blankProject);
    const report = validateBook(blankProject, pages);
    expect(report.isValid).toBe(false);
    expect(report.errors.some(err => err.type === 'error' && err.message.includes('consecutive blank pages'))).toBe(true);
  });

  it('should warn when text elements have low contrast against background', () => {
    const lowContrastProject: BookProject = {
      ...BASE_PROJECT,
      pageOverrides: {
        5: {
          components: [
            {
              type: 'text',
              text: 'Low Contrast Text Warning',
              x: 100,
              y: 100,
              size: 10,
              font: 'Inter',
              align: 'left',
              color: '#e0e0e0', // very light grey
            },
          ],
        },
      },
    };

    const pages = compileBook(lowContrastProject);
    const report = validateBook(lowContrastProject, pages);
    expect(report.errors.some(err => err.type === 'warning' && err.message.includes('low contrast'))).toBe(true);
  });

  it('should estimate spine width and flag warnings for spine text page limits', () => {
    // 1. Under 80 pages: should have spine calculation warning about spine text limits
    const thinProject = {
      ...BASE_PROJECT,
      printing: { ...BASE_PROJECT.printing, pageCount: 50 },
      sections: BASE_PROJECT.sections.map((s) => s.type === 'body' ? { ...s, repeatCount: 48 } : s),
    };
    const thinPages = compileBook(thinProject);
    const thinReport = validateBook(thinProject, thinPages);
    expect(thinReport.errors.some(err => err.message.includes('Spine calculation:') && err.message.includes('cannot print text on the spine'))).toBe(true);

    // 2. 80+ pages: should NOT have the spine text warning
    const thickProject = {
      ...BASE_PROJECT,
      printing: { ...BASE_PROJECT.printing, pageCount: 120 },
      sections: BASE_PROJECT.sections.map((s) => s.type === 'body' ? { ...s, repeatCount: 118 } : s),
    };
    const thickPages = compileBook(thickProject);
    const thickReport = validateBook(thickProject, thickPages);
    expect(thickReport.errors.some(err => err.message.includes('cannot print text on the spine'))).toBe(false);
  });

  it('should flag errors when cream paper page count exceeds 776 pages', () => {
    const creamProject = {
      ...BASE_PROJECT,
      printing: { ...BASE_PROJECT.printing, paperType: 'cream' as PaperType },
      sections: BASE_PROJECT.sections.map((s) => s.type === 'body' ? { ...s, repeatCount: 780 } : s),
    };
    const pages = compileBook(creamProject);
    const report = validateBook(creamProject, pages);
    expect(report.isValid).toBe(false);
    expect(report.errors.some(err => err.type === 'error' && err.message.includes('exceeds the KDP maximum limit of 776'))).toBe(true);
  });

  it('should flag errors when color paper page count is below 72 pages', () => {
    const colorProject = {
      ...BASE_PROJECT,
      printing: { ...BASE_PROJECT.printing, paperType: 'color' as PaperType },
      sections: BASE_PROJECT.sections.map((s) => s.type === 'body' ? { ...s, repeatCount: 10 } : s),
    };
    const pages = compileBook(colorProject);
    const report = validateBook(colorProject, pages);
    expect(report.isValid).toBe(false);
    expect(report.errors.some(err => err.type === 'error' && err.message.includes('is below the KDP minimum of 72'))).toBe(true);
  });

  it('should flag warning when standard front matter or body sections start on left pages', () => {
    // Construct a project where sections start on left pages
    // Note: page index starts at 0 (page 1 is Right/Recto, page 2 is Left/Verso).
    // If we disable Title Page and Belongs-To, but Dedication Page is enabled:
    // Page 1: Copyright (front-matter, starts on recto, which is fine)
    // Page 2: Dedication (front-matter, starts on verso -> should warn!)
    const project: BookProject = {
      ...BASE_PROJECT,
      sections: [
        { id: 'sec-title', name: 'Title Page', type: 'front', template: 'titlePage', repeatCount: 1, settings: {}, enabled: false },
        { id: 'sec-belong', name: 'Belongs To Page', type: 'front', template: 'belongsTo', repeatCount: 1, settings: {}, enabled: false },
        { id: 'sec-copy', name: 'Copyright Page', type: 'front', template: 'copyright', repeatCount: 1, settings: {}, enabled: true },
        { id: 'sec-ded', name: 'Dedication Page', type: 'front', template: 'dedication', repeatCount: 1, settings: {}, enabled: true },
        { id: 'sec-body', name: 'Core Notebook Body', type: 'body', template: 'ruled', repeatCount: 80, settings: {}, enabled: true },
      ],
    };
    const pages = compileBook(project);
    const report = validateBook(project, pages);
    
    // The Dedication Page is on Page 2 (even/left page) -> should raise warning
    expect(report.errors.some(err => err.type === 'warning' && err.message.includes('Dedication Page') && err.message.includes('starts on a left-hand page'))).toBe(true);
  });

  it('should flag warning when text elements with deep descenders bleed into safe zone bounds', () => {
    const project: BookProject = {
      ...BASE_PROJECT,
      printing: {
        ...BASE_PROJECT.printing,
        pageCount: 80,
      },
    };
    const pages = compileBook(project);
    
    // Add text element very close to bottom edge of first page, such that its descender goes outside yMax
    const yMax = 648 - 18; // 630 pt
    // Let's place a text element with size 16 at y = 625 (baseline).
    // Its bottomEdge = 625 + 16 * 0.25 = 629 pt. Since 629 > 630 - 2, this is fine.
    // If we place it at y = 629, its bottomEdge = 629 + 16 * 0.25 = 633 pt > 630 + 2 -> should raise warning!
    pages[0].elements.push({
      type: 'text',
      text: 'g j p q y',
      x: 100,
      y: 629,
      size: 16,
      font: 'Helvetica',
      align: 'left',
    });

    const report = validateBook(project, pages);
    expect(report.errors.some(err => err.type === 'warning' && err.message.includes('fall outside the designated KDP margins'))).toBe(true);
  });
});
