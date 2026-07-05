// Scalable Publishing Engine Data Model (.bookproj JSON specification)

export type TrimSize = '5x8' | '5.5x8.5' | '6x9' | '7x10' | '7.5x9.75' | '8.5x11';
export type PaperType = 'white' | 'cream' | 'color';
export type MarginType = 'automatic' | 'custom';
export type PageStyle =
  | 'blank'
  | 'ruled'
  | 'college-ruled'
  | 'wide-ruled'
  | 'dot-grid'
  | 'graph'
  | 'engineering-grid'
  | 'checklist'
  | 'cornell'
  | 'hex-grid'
  | 'storyboard'
  | 'ledger'
  | 'music-sheet'
  | 'calligraphy'
  | 'chess'
  | 'sketchbook'
  | 'split';

export type LineThickness = 'light' | 'medium' | 'dark';
export type LineColor = 'black' | 'gray' | 'blue' | 'brown';

export interface BookMetadata {
  title: string;
  subtitle: string;
  author: string;
  publisher: string;
  edition: string;
  language: string;
  publicationYear: string;
  interiorType: string;
}

export interface PrintingConfig {
  trimSize: TrimSize;
  paperType: PaperType;
  bleed: boolean;
  marginType: MarginType;
  mirrorMargins: boolean;
  customMargins: {
    top: number;
    bottom: number;
    inner: number;
    outer: number;
  };
  pageCount: number;
}

// Section structure (Notion-block style)
export interface BookSection {
  id: string;
  name: string;
  type: 'front' | 'body' | 'back';
  template: string; // e.g. "titlePage", "copyright", "ruled", "checklist", "notes"
  repeatCount: number;
  settings: Record<string, unknown>;
  enabled: boolean;
}

// Page Override structure
export interface PageOverride {
  customHeader?: string;
  customFooter?: string;
  headerAlign?: 'left' | 'center' | 'right';
  footerAlign?: 'left' | 'center' | 'right';
  pageStyle?: PageStyle;
  customSpacing?: number;
  isBlank?: boolean;
  components?: VisualElement[];
}

export interface TypographyConfig {
  preset: 'classic' | 'modern' | 'minimal' | 'academic' | 'technical' | 'elegant';
  titleFont: string;
  subtitleFont: string;
  headerFont: string;
  footerFont: string;
  bodyFont: string;
  pageNumberFont: string;
  
  titleSize: number;
  subtitleSize: number;
  headerSize: number;
  footerSize: number;
  bodySize: number;
  pageNumberSize: number;

  letterSpacing: number;
  lineHeight: number;
  textAlignment: 'left' | 'center' | 'right' | 'justify';
  bold: boolean;
  italic: boolean;
  smallCaps: boolean;
  startPageNumberAtBody?: boolean;
}

// Asset registry to reuse logos, fonts, qr, icons, etc.
export interface AssetEntry {
  id: string;
  type: 'image' | 'font' | 'qr' | 'icon' | 'watermark';
  name: string;
  value: string; // url, path, base64 data, or raw specs
}

// Unified Book Project Object Model
export interface BookProject {
  format: 'bookproj';
  version: string;
  generator: {
    name: string;
    version: string;
    createdBy: string;
    website: string;
    copyright: string;
  };
  metadata: BookMetadata;
  printing: PrintingConfig;
  theme: {
    primaryColor: string;
    lineColor: LineColor;
    lineThickness: LineThickness;
    lineSpacing: number;
  };
  typography: TypographyConfig;
  assets: AssetEntry[];
  sections: BookSection[];
  pageOverrides: Record<number, PageOverride>; // Keyed by 1-based page index
  validation: {
    lastChecked: string;
    passed: boolean;
  };
  export: {
    format: 'pdf' | 'docx' | 'html' | 'svg';
    quality: 'high' | 'standard' | 'print';
  };
}

// Reusable Visual Element drawing tokens (Low-level rendering contract)
export interface VisualText {
  type: 'text';
  text: string;
  x: number;
  y: number;
  size: number;
  font: string;
  align: 'left' | 'center' | 'right' | 'justify';
  bold?: boolean;
  italic?: boolean;
  smallCaps?: boolean;
  underline?: boolean;
  strikethrough?: boolean;
  color?: string;
  context?: string;
  linkPageNumber?: number;
}

export interface VisualLine {
  type: 'line';
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  thickness: number;
  color: string;
  context?: string;
}

export interface VisualRect {
  type: 'rect';
  x: number;
  y: number;
  w: number;
  h: number;
  stroke: boolean;
  fill: boolean;
  color: string;
  thickness?: number;
  context?: string;
}

export interface VisualCircle {
  type: 'circle';
  x: number;
  y: number;
  r: number;
  fill: boolean;
  color: string;
  context?: string;
}

export interface VisualPattern {
  type: 'pattern';
  style: PageStyle;
  x: number;
  y: number;
  w: number;
  h: number;
  spacing: number;
  thickness: number;
  color: string;
  dotSize?: number;
  dotOpacity?: number;
  context?: string;
}

export interface VisualQR {
  type: 'qr';
  x: number;
  y: number;
  size: number;
  url: string;
  context?: string;
}

export type VisualElement = VisualText | VisualLine | VisualRect | VisualCircle | VisualPattern | VisualQR;

export interface PageDefinition {
  pageIndex: number;
  isRightPage: boolean;
  isFrontMatter: boolean;
  isBackMatter: boolean;
  isBlank: boolean;
  elements: VisualElement[];
  sectionId?: string;
  sectionRepeatIndex?: number;
}

export interface ValidationError {
  type: 'error' | 'warning';
  step: number;
  message: string;
}

export interface ValidationReport {
  isValid: boolean;
  errors: ValidationError[];
}

// Standard Trim definitions
export interface TrimDetails {
  widthInches: number;
  heightInches: number;
  widthPt: number;
  heightPt: number;
  defaultMargins: {
    top: number;
    bottom: number;
    inner: number;
    outer: number;
  };
}

export const PUBLISHING_TRIM_SIZES: Record<TrimSize, TrimDetails> = {
  '5x8': {
    widthInches: 5,
    heightInches: 8,
    widthPt: 360,
    heightPt: 576,
    defaultMargins: { top: 36, bottom: 36, inner: 40, outer: 25 },
  },
  '5.5x8.5': {
    widthInches: 5.5,
    heightInches: 8.5,
    widthPt: 396,
    heightPt: 612,
    defaultMargins: { top: 36, bottom: 36, inner: 45, outer: 27 },
  },
  '6x9': {
    widthInches: 6,
    heightInches: 9,
    widthPt: 432,
    heightPt: 648,
    defaultMargins: { top: 36, bottom: 36, inner: 45, outer: 27 },
  },
  '7x10': {
    widthInches: 7,
    heightInches: 10,
    widthPt: 504,
    heightPt: 720,
    defaultMargins: { top: 36, bottom: 36, inner: 48, outer: 30 },
  },
  '7.5x9.75': {
    widthInches: 7.5,
    heightInches: 9.75,
    widthPt: 540,
    heightPt: 702,
    defaultMargins: { top: 36, bottom: 36, inner: 54, outer: 36 },
  },
  '8.5x11': {
    widthInches: 8.5,
    heightInches: 11,
    widthPt: 612,
    heightPt: 792,
    defaultMargins: { top: 40, bottom: 40, inner: 54, outer: 36 },
  },
};
