export type PageStyle = 'blank' | 'ruled' | 'dotted' | 'grid' | 'checklist' | 'chess' | 'split';

export type TrimSize = '6x9' | '7x10' | '8.5x11';

export interface TrimDetails {
  widthInches: number;
  heightInches: number;
  widthPt: number;
  heightPt: number;
  margins: {
    top: number;
    bottom: number;
    inner: number; // Gutter margin (larger for spine binding)
    outer: number; // Left/Right edge margin
  };
}

export const TRIM_SIZES: Record<TrimSize, TrimDetails> = {
  '6x9': {
    widthInches: 6,
    heightInches: 9,
    widthPt: 432, // 6 * 72
    heightPt: 648, // 9 * 72
    margins: { top: 36, bottom: 36, inner: 45, outer: 27 }, // 0.5" top/bottom, ~0.6" inner, ~0.375" outer
  },
  '7x10': {
    widthInches: 7,
    heightInches: 10,
    widthPt: 504, // 7 * 72
    heightPt: 720, // 10 * 72
    margins: { top: 36, bottom: 36, inner: 48, outer: 30 },
  },
  '8.5x11': {
    widthInches: 8.5,
    heightInches: 11,
    widthPt: 612, // 8.5 * 72
    heightPt: 792, // 11 * 72
    margins: { top: 40, bottom: 40, inner: 54, outer: 36 },
  },
};

export interface TemplateConfig {
  id: string;
  name: string;
  description: string;
  category: 'notebook' | 'planner' | 'logbook' | 'workbook';
  pageStyle: PageStyle;
  lineSpacing: number; // distance in points/pixels between grid elements
  features: {
    titlePage: boolean;
    subtitle: boolean;
    authorName: boolean;
    header: boolean;
    footer: boolean;
    pageNumbers: boolean;
    notesArea: boolean;
    signatureLine: boolean;
    checkboxSection: boolean;
    qrCode: boolean;
  };
  content: {
    title: string;
    subtitle: string;
    author: string;
    headerText: string;
    footerText: string;
    repeatedLabel: string;
    qrCodeUrl: string;
    instructionsText: string;
  };
  pageCount: number;
  trimSize: TrimSize;
}
