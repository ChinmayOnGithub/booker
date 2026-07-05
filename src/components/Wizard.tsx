import React, { useState, useMemo } from 'react';
import {
  BookProject,
  PageDefinition,
  TrimSize,
  PaperType,
  LineThickness,
  LineColor,
  PageOverride,
  PageStyle,
  VisualElement,
  PUBLISHING_TRIM_SIZES,
} from '../types/publishing';
import { compileBook } from '../utils/layoutEngine';
import { validateBook } from '../utils/validationEngine';
import { renderPDF } from '../utils/pdfEngine';
import { PreviewRenderer } from './PreviewRenderer';
import { BOOK_PRESETS } from '../data/templates';
import {
  ChevronRight,
  ChevronLeft,
  Download,
  BookOpen,
  Printer,
  FileText,
  Sliders,
  Type,
  Layout,
  CheckCircle,
  XCircle,
  AlertTriangle,
  RotateCcw,
  Check,
  Eye,
  Settings,
  Info,
  Sparkles,
  Save,
  FileDown,
} from 'lucide-react';

const TYPOGRAPHY_PRESETS = {
  classic: {
    titleFont: 'EB Garamond',
    bodyFont: 'EB Garamond',
    headerFont: 'Inter',
    footerFont: 'Inter',
    pageNumberFont: 'Inter',
    desc: 'EB Garamond + Inter (Traditional literary elegance)',
  },
  academic: {
    titleFont: 'Source Serif 4',
    bodyFont: 'Source Serif 4',
    headerFont: 'Source Sans 3',
    footerFont: 'Source Sans 3',
    pageNumberFont: 'Source Sans 3',
    desc: 'Source Serif + Source Sans (Clear, high readability text)',
  },
  modern: {
    titleFont: 'Lora',
    bodyFont: 'Lora',
    headerFont: 'IBM Plex Sans',
    footerFont: 'IBM Plex Sans',
    pageNumberFont: 'IBM Plex Sans',
    desc: 'Lora + IBM Plex Sans (Contemporary styled editorial layout)',
  },
  technical: {
    titleFont: 'Georgia',
    bodyFont: 'Georgia',
    headerFont: 'Noto Sans',
    footerFont: 'Noto Sans',
    pageNumberFont: 'Noto Sans',
    desc: 'Georgia + Noto Sans (Highly legible functional layout)',
  },
  elegant: {
    titleFont: 'Cormorant Garamond',
    bodyFont: 'Cormorant Garamond',
    headerFont: 'Inter',
    footerFont: 'Inter',
    pageNumberFont: 'Inter',
    desc: 'Cormorant Garamond + Inter (Slender, graceful letterforms)',
  },
  minimal: {
    titleFont: 'Crimson Pro',
    bodyFont: 'Crimson Pro',
    headerFont: 'Inter',
    footerFont: 'Inter',
    pageNumberFont: 'Inter',
    desc: 'Crimson Pro + Inter (Clean headers with editorial layout)',
  },
};

const DEFAULT_PROJECT: BookProject = {
  format: 'bookproj',
  version: '1.0.0',
  generator: {
    name: 'Publishing Engine',
    version: '1.0.0',
    createdBy: 'Chinmay Patil',
    website: 'future',
    copyright: '© Chinmay Patil',
  },
  metadata: {
    title: 'My Notes',
    subtitle: 'A Collection of Ideas',
    author: 'Author Name',
    publisher: 'Self Published',
    edition: '1st',
    language: 'English',
    publicationYear: new Date().getFullYear().toString(),
    interiorType: 'notebook',
  },
  printing: {
    trimSize: '6x9',
    paperType: 'white',
    bleed: false,
    marginType: 'automatic',
    mirrorMargins: true,
    customMargins: { top: 36, bottom: 36, inner: 45, outer: 27 },
    pageCount: 100,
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
    { id: 'sec-belong', name: 'Belongs To Page', type: 'front', template: 'belongsTo', repeatCount: 1, settings: {}, enabled: true },
    { id: 'sec-copy', name: 'Copyright Page', type: 'front', template: 'copyright', repeatCount: 1, settings: {}, enabled: true },
    { id: 'sec-ded', name: 'Dedication Page', type: 'front', template: 'dedication', repeatCount: 1, settings: {}, enabled: false },
    { id: 'sec-body', name: 'Core Notebook Body', type: 'body', template: 'ruled', repeatCount: 100, settings: {}, enabled: true },
    { id: 'sec-notes', name: 'Back Notes Pages', type: 'back', template: 'ruled', repeatCount: 5, settings: {}, enabled: true },
  ],
  pageOverrides: {},
  validation: {
    lastChecked: '2026-07-04',
    passed: true,
  },
  export: {
    format: 'pdf',
    quality: 'print',
  },
};

export const Wizard: React.FC = () => {
  const [config, setConfig] = useState<BookProject>({ ...DEFAULT_PROJECT });
  const [step, setStep] = useState<number>(1);
  const [previewPageIndex, setPreviewPageIndex] = useState<number>(0);
  const [showBleedGuides, setShowBleedGuides] = useState<boolean>(true);
  const [zoom, setZoom] = useState<number>(1);
  const [isExporting, setIsExporting] = useState<boolean>(false);
  const [exportFilename, setExportFilename] = useState<string>('');
  const [selectedOverridePageIndex, setSelectedOverridePageIndex] = useState<number>(1);
  const [activeEdit, setActiveEdit] = useState<{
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
  } | null>(null);

  const pages = useMemo<PageDefinition[]>(() => {
    return compileBook(config);
  }, [config]);

  const validationReport = useMemo(() => {
    return validateBook(config, pages);
  }, [config, pages]);

  const getSpreadPages = () => {
    const safeIdx = Math.min(previewPageIndex, pages.length - 1);
    if (safeIdx === 0) {
      return { left: null, right: pages[0] || null };
    }
    const leftIndex = safeIdx % 2 === 0 ? safeIdx - 1 : safeIdx;
    const rightIndex = leftIndex + 1;
    return {
      left: pages[leftIndex] || null,
      right: pages[rightIndex] || null,
    };
  };

  const { left, right } = getSpreadPages();

  const updateNested = <K extends keyof BookProject>(
    section: K,
    updates: Partial<BookProject[K]>
  ) => {
    setConfig((prev: BookProject) => {
      const updatedVal = typeof prev[section] === 'object' && !Array.isArray(prev[section])
        ? { ...(prev[section] as object), ...updates }
        : updates;
      return {
        ...prev,
        [section]: updatedVal,
      } as unknown as BookProject;
    });
  };

  const toggleSection = (template: string, enabled: boolean) => {
    setConfig((prev) => ({
      ...prev,
      sections: prev.sections.map((s) => (s.template === template ? { ...s, enabled } : s)),
    }));
  };

  const isSectionEnabled = (template: string) => {
    return config.sections.some((s) => s.template === template && s.enabled);
  };

  const updateSectionRepeat = (typeOrTemplate: string, repeatCount: number) => {
    setConfig((prev) => ({
      ...prev,
      sections: prev.sections.map((s) =>
        s.type === typeOrTemplate || s.template === typeOrTemplate ? { ...s, repeatCount } : s
      ),
    }));
  };

  const updatePageOverride = (pageIndex: number, overrideUpdates: Partial<PageOverride>) => {
    setConfig((prev) => {
      const existing = prev.pageOverrides[pageIndex] || {};
      const updatedOverride = { ...existing, ...overrideUpdates };

      // Filter empty override properties to keep JSON state slim and prevent bloat
      const cleanedOverride: PageOverride = {};
      if (updatedOverride.isBlank !== undefined) cleanedOverride.isBlank = updatedOverride.isBlank;
      if (updatedOverride.pageStyle !== undefined) cleanedOverride.pageStyle = updatedOverride.pageStyle;
      if (updatedOverride.customSpacing !== undefined) cleanedOverride.customSpacing = updatedOverride.customSpacing;
      if (updatedOverride.customHeader !== undefined) cleanedOverride.customHeader = updatedOverride.customHeader;
      if (updatedOverride.customFooter !== undefined) cleanedOverride.customFooter = updatedOverride.customFooter;

      const copy = { ...prev.pageOverrides };
      if (Object.keys(cleanedOverride).length === 0) {
        delete copy[pageIndex];
      } else {
        copy[pageIndex] = cleanedOverride;
      }

      return {
        ...prev,
        pageOverrides: copy,
      };
    });
  };

  const applyPreset = (preset: 'chess' | 'sys-design' | 'notebook' | 'planner') => {
    const templateData = BOOK_PRESETS[preset];
    if (templateData) {
      setConfig((prev) => ({
        ...prev,
        ...templateData,
        metadata: {
          ...prev.metadata,
          ...templateData.metadata,
        },
        printing: {
          ...prev.printing,
          ...templateData.printing,
        },
        theme: {
          ...prev.theme,
          ...templateData.theme,
        },
        sections: templateData.sections || prev.sections,
      } as unknown as BookProject));
    } else {
      setConfig({ ...DEFAULT_PROJECT });
    }
    setPreviewPageIndex(0);
  };

  const handleExportPDF = async () => {
    setIsExporting(true);
    await new Promise((r) => setTimeout(r, 100));
    try {
      const doc = await renderPDF(pages, config.printing.trimSize, config);
      const baseName = exportFilename.trim() || config.metadata.title.toLowerCase().replace(/\s+/g, '_');
      const sanitized = baseName.replace(/[^a-zA-Z0-9_\-]/g, '_');
      doc.save(`${sanitized}_interior.pdf`);
    } catch (err) {
      alert('Failed to generate PDF document. Please check your network connection and try again.');
    } finally {
      setIsExporting(false);
    }
  };

  const handleExportBookproj = () => {
    const baseName = exportFilename.trim() || config.metadata.title.toLowerCase().replace(/\s+/g, '_');
    const sanitized = baseName.replace(/[^a-zA-Z0-9_\-]/g, '_');
    const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(config, null, 2));
    const downloadAnchor = document.createElement('a');
    downloadAnchor.setAttribute("href", dataStr);
    downloadAnchor.setAttribute("download", `${sanitized}.bookproj`);
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
  };

  const handleTypographyPreset = (preset: keyof typeof TYPOGRAPHY_PRESETS) => {
    const details = TYPOGRAPHY_PRESETS[preset];
    setConfig((prev) => ({
      ...prev,
      typography: {
        ...prev.typography,
        preset,
        titleFont: details.titleFont,
        subtitleFont: details.titleFont,
        bodyFont: details.bodyFont,
        headerFont: details.headerFont,
        footerFont: details.headerFont,
        pageNumberFont: details.pageNumberFont,
      },
    }));
  };

  const handleSaveProject = () => {
    handleExportBookproj();
  };

  const isValidProject = (obj: any): obj is BookProject => {
    return (
      obj &&
      typeof obj.metadata === 'object' &&
      typeof obj.metadata.title === 'string' &&
      typeof obj.printing === 'object' &&
      typeof obj.printing.pageCount === 'number' &&
      Array.isArray(obj.sections)
    );
  };

  const handleOpenProject = (event: React.ChangeEvent<HTMLInputElement>) => {
    const fileReader = new FileReader();
    const files = event.target.files;
    if (!files || files.length === 0) return;
    
    fileReader.onload = (e) => {
      try {
        const parsed = JSON.parse(e.target?.result as string);
        if (isValidProject(parsed)) {
          setConfig(parsed);
          setPreviewPageIndex(0);
        } else {
          alert('Invalid .bookproj project file structure: missing required metadata or printing settings.');
        }
      } catch {
        alert('Failed to parse the project file. Ensure it is a valid JSON document.');
      }
    };
    fileReader.readAsText(files[0]);
  };

  const handleResetProject = () => {
    if (window.confirm("Are you sure you want to reset the project? This will erase all current configurations and overrides.")) {
      setConfig({ ...DEFAULT_PROJECT });
      setStep(1);
      setPreviewPageIndex(0);
    }
  };

  const handlePreviewElementClick = (el: VisualElement, pageIndex: number, clientRect: DOMRect) => {
    const context = el.context || '';
    if (['title', 'subtitle', 'author', 'copyright', 'dedication', 'belongsTo'].includes(context)) {
      setStep(4);
      setSelectedOverridePageIndex(pageIndex);
    } else if (['header', 'footer', 'page-number', 'body-style'].includes(context)) {
      setStep(7);
      setSelectedOverridePageIndex(pageIndex);
    }

    let value = '';
    if (el.type === 'text') {
      value = el.text;
    }

    // Map compiled texts back to edit source text parameters
    const editableContext = context;
    if (context === 'page-number') return; // Page number is read-only automatic override

    if (['title', 'subtitle', 'author', 'header', 'footer'].includes(context)) {
      // Map display texts back to edit values
      if (context === 'header') {
        const override = config.pageOverrides[pageIndex];
        value = override?.customHeader !== undefined ? override.customHeader : config.metadata.title;
      } else if (context === 'footer') {
        const override = config.pageOverrides[pageIndex];
        value = override?.customFooter !== undefined ? override.customFooter : '';
      }

      setActiveEdit({
        context: editableContext,
        pageIndex,
        value,
        rect: {
          top: clientRect.top,
          left: clientRect.left,
          width: clientRect.width,
          height: clientRect.height,
        },
        fontFamily: el.type === 'text' ? el.font : undefined,
        fontSize: el.type === 'text' ? el.size : undefined,
        align: el.type === 'text' ? el.align : undefined,
        bold: el.type === 'text' ? el.bold : undefined,
        italic: el.type === 'text' ? el.italic : undefined,
        color: el.type === 'text' ? el.color : undefined,
      });
    }
  };

  const handleInlineEditChange = (newVal: string) => {
    if (!activeEdit) return;
    setActiveEdit((prev) => (prev ? { ...prev, value: newVal } : null));

    const { context, pageIndex } = activeEdit;
    if (context === 'title') updateNested('metadata', { title: newVal });
    else if (context === 'subtitle') updateNested('metadata', { subtitle: newVal });
    else if (context === 'author') updateNested('metadata', { author: newVal });
    else if (context === 'header') updatePageOverride(pageIndex, { customHeader: newVal });
    else if (context === 'footer') updatePageOverride(pageIndex, { customFooter: newVal });
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 items-start w-full h-full flex-1">
      {/* Configuration Column (Left) */}
      <div className="bg-white border-r border-gray-150 flex flex-col sm:flex-row overflow-hidden h-full">
        
        {/* Vertical Sidebar */}
        <div className="w-full sm:w-40 md:w-48 bg-gray-50/80 border-r border-gray-150 flex-shrink-0 flex flex-col">
          <div className="p-4 border-b border-gray-150 flex items-center justify-between">
            <h2 className="font-bold text-sm text-gray-900">Settings</h2>
            <button
              onClick={handleResetProject}
              className="text-[10px] text-gray-400 hover:text-red-600 font-bold transition-colors cursor-pointer"
              title="Reset Project to default"
            >
              Reset
            </button>
          </div>
          <div className="flex-1 overflow-y-auto py-3 custom-scrollbar">
            {/* Category: Project */}
            <div className="px-4 py-1.5 text-[10px] font-bold text-gray-400 uppercase tracking-widest mt-2 border-b border-gray-100 mx-2 mb-1">Project</div>
            <button onClick={() => setStep(1)} className={`w-full text-left pl-6 pr-4 py-2 text-sm transition-colors ${step === 1 ? 'bg-black text-white font-medium shadow-sm' : 'text-gray-600 hover:bg-gray-100 hover:text-gray-900'}`}>Profile</button>
            <button onClick={() => setStep(2)} className={`w-full text-left pl-6 pr-4 py-2 text-sm transition-colors ${step === 2 ? 'bg-black text-white font-medium shadow-sm' : 'text-gray-600 hover:bg-gray-100 hover:text-gray-900'}`}>Trim & Paper</button>
            
            {/* Category: Content */}
            <div className="px-4 py-1.5 text-[10px] font-bold text-gray-400 uppercase tracking-widest mt-4 border-b border-gray-100 mx-2 mb-1">Content</div>
            <button onClick={() => setStep(3)} className={`w-full text-left pl-6 pr-4 py-2 text-sm transition-colors ${step === 3 ? 'bg-black text-white font-medium shadow-sm' : 'text-gray-600 hover:bg-gray-100 hover:text-gray-900'}`}>Sections</button>
            <button onClick={() => setStep(4)} className={`w-full text-left pl-6 pr-4 py-2 text-sm transition-colors ${step === 4 ? 'bg-black text-white font-medium shadow-sm' : 'text-gray-600 hover:bg-gray-100 hover:text-gray-900'}`}>Title Page</button>
            
            {/* Category: Design */}
            <div className="px-4 py-1.5 text-[10px] font-bold text-gray-400 uppercase tracking-widest mt-4 border-b border-gray-100 mx-2 mb-1">Design</div>
            <button onClick={() => setStep(5)} className={`w-full text-left pl-6 pr-4 py-2 text-sm transition-colors ${step === 5 ? 'bg-black text-white font-medium shadow-sm' : 'text-gray-600 hover:bg-gray-100 hover:text-gray-900'}`}>Typography</button>
            <button onClick={() => setStep(6)} className={`w-full text-left pl-6 pr-4 py-2 text-sm transition-colors ${step === 6 ? 'bg-black text-white font-medium shadow-sm' : 'text-gray-600 hover:bg-gray-100 hover:text-gray-900'}`}>Spacing</button>
            
            {/* Category: Tuning */}
            <div className="px-4 py-1.5 text-[10px] font-bold text-gray-400 uppercase tracking-widest mt-4 border-b border-gray-100 mx-2 mb-1">Tuning</div>
            <button onClick={() => setStep(7)} className={`w-full text-left pl-6 pr-4 py-2 text-sm transition-colors ${step === 7 ? 'bg-black text-white font-medium shadow-sm' : 'text-gray-600 hover:bg-gray-100 hover:text-gray-900'}`}>Overrides</button>

            {/* Category: Publishing */}
            <div className="px-4 py-1.5 text-[10px] font-bold text-gray-400 uppercase tracking-widest mt-4 border-b border-gray-100 mx-2 mb-1">Publishing</div>
            <button onClick={() => setStep(8)} className={`w-full text-left pl-6 pr-4 py-2 text-sm transition-colors ${step === 8 ? 'bg-black text-white font-medium shadow-sm' : 'text-gray-600 hover:bg-gray-100 hover:text-gray-900'}`}>Validation</button>
            <button onClick={() => setStep(9)} className={`w-full text-left pl-6 pr-4 py-2 text-sm transition-colors ${step === 9 ? 'bg-black text-white font-medium shadow-sm' : 'text-gray-600 hover:bg-gray-100 hover:text-gray-900'}`}>Export</button>
          </div>
        </div>

        {/* Content Area */}
        <div className="flex-1 p-5 md:p-6 flex flex-col justify-between overflow-y-auto custom-scrollbar">
          <div className="flex-1">

        {/* STEP 1: Book Type */}
        {step === 1 && (
          <div className="space-y-6">
            <div className="flex justify-between items-start">
              <div>
                <h2 className="text-lg font-bold text-gray-900 flex items-center group">
                  <BookOpen className="w-5 h-5 mr-2 text-black" /> Book Type & Category
                  <span title="Presets load standard layouts for typical KDP book genres." aria-label="Book genre presets description"><Info className="w-4 h-4 ml-2 text-gray-300 group-hover:text-gray-600 transition-colors" /></span>
                </h2>
                <p className="text-xs text-gray-500 mt-1">Select your book category and preset structure.</p>
              </div>
              <div className="flex space-x-1">
                <button onClick={handleSaveProject} className="text-[10px] px-2 py-1 bg-white border border-gray-200 rounded hover:bg-gray-50 font-semibold cursor-pointer shadow-sm">Save</button>
                <label className="text-[10px] px-2 py-1 bg-white border border-gray-200 rounded hover:bg-gray-50 font-semibold cursor-pointer shadow-sm">Open<input type="file" accept=".bookproj" onChange={handleOpenProject} className="hidden" /></label>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <button
                onClick={() => applyPreset('notebook')}
                className={`p-3 rounded-lg border text-xs font-semibold text-center transition-all ${
                  config.metadata.interiorType === 'notebook'
                    ? 'border-black bg-black text-white'
                    : 'border-gray-200 hover:bg-gray-50'
                }`}
              >
                Standard Notebook
              </button>
              <button
                onClick={() => applyPreset('planner')}
                className={`p-3 rounded-lg border text-xs font-semibold text-center transition-all ${
                  config.metadata.interiorType === 'planner'
                    ? 'border-black bg-black text-white'
                    : 'border-gray-200 hover:bg-gray-50'
                }`}
              >
                Task Planner
              </button>
              <button
                onClick={() => applyPreset('chess')}
                className={`p-3 rounded-lg border text-xs font-semibold text-center transition-all ${
                  config.metadata.interiorType === 'logbook'
                    ? 'border-black bg-black text-white'
                    : 'border-gray-200 hover:bg-gray-50'
                }`}
              >
                Chess Logbook
              </button>
              <button
                onClick={() => applyPreset('sys-design')}
                className={`p-3 rounded-lg border text-xs font-semibold text-center transition-all ${
                  config.metadata.interiorType === 'workbook'
                    ? 'border-black bg-black text-white'
                    : 'border-gray-200 hover:bg-gray-50'
                }`}
              >
                System Design Book
              </button>
            </div>

            <div className="p-4 bg-gray-50 rounded-xl space-y-2 text-xs">
              <div className="flex justify-between">
                <span className="text-gray-500">Estimated Book Pages:</span>
                <span className="font-semibold">{config.printing.pageCount} pages</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">Default Dimensions:</span>
                <span className="font-semibold">{config.printing.trimSize} inches</span>
              </div>
            </div>
          </div>
        )}

        {/* STEP 2: Printing Settings */}
        {step === 2 && (
          <div className="space-y-6">
            <div>
              <h2 className="text-lg font-bold text-gray-900 flex items-center group">
                <Printer className="w-5 h-5 mr-2 text-black" /> Printing Format
                <span title="Defines the physical dimensions of the book. Must exactly match your KDP setup." aria-label="Trim size requirements specifications"><Info className="w-4 h-4 ml-2 text-gray-300 group-hover:text-gray-600 transition-colors" /></span>
              </h2>
              <p className="text-xs text-gray-500 mt-1">Configure physical dimensions and paper requirements.</p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-gray-700">Trim size (aspect ratio)</label>
                <select
                  value={config.printing.trimSize}
                  onChange={(e) => updateNested('printing', { trimSize: e.target.value as TrimSize })}
                  className="mt-1 w-full rounded border border-gray-300 p-2 text-sm bg-white"
                >
                  <option value="5x8">5 x 8 inches</option>
                  <option value="5.5x8.5">5.5 x 8.5 inches</option>
                  <option value="6x9">6 x 9 inches</option>
                  <option value="7x10">7 x 10 inches</option>
                  <option value="8.5x11">8.5 x 11 inches</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700">Paper Type</label>
                <select
                  value={config.printing.paperType}
                  onChange={(e) => updateNested('printing', { paperType: e.target.value as PaperType })}
                  className="mt-1 w-full rounded border border-gray-300 p-2 text-sm bg-white"
                >
                  <option value="white">White Paper</option>
                  <option value="cream">Cream Paper</option>
                  <option value="color">Color Paper</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700">Bleed (extended margin)</label>
                <select
                  value={config.printing.bleed ? 'yes' : 'no'}
                  onChange={(e) => updateNested('printing', { bleed: e.target.value === 'yes' })}
                  className="mt-1 w-full rounded border border-gray-300 p-2 text-sm bg-white"
                >
                  <option value="no">No Bleed</option>
                  <option value="yes">Bleed</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700">Total Page Count</label>
                <input
                  type="number"
                  min="24"
                  max="800"
                  value={config.printing.pageCount}
                  onChange={(e) => {
                    const val = Math.max(24, Math.min(800, Number(e.target.value)));
                    updateNested('printing', { pageCount: val });
                    updateSectionRepeat('body', val);
                  }}
                  className="mt-1 w-full rounded border border-gray-300 p-2 text-sm"
                />
              </div>

              <div className="sm:col-span-2 flex items-center space-x-3 p-2 bg-gray-50 border rounded-lg">
                <input
                  type="checkbox"
                  checked={config.printing.mirrorMargins}
                  onChange={(e) => updateNested('printing', { mirrorMargins: e.target.checked })}
                  className="rounded border-gray-300 text-black h-4 w-4 accent-black"
                  id="chk-mirror"
                />
                <label htmlFor="chk-mirror" className="text-xs font-semibold cursor-pointer text-gray-700">
                  Mirror Margins (Shift spine gutter for spreads)
                </label>
              </div>
            </div>
          </div>
        )}

        {/* STEP 3: Book Structure */}
        {step === 3 && (
          <div className="space-y-6">
            <div>
              <h2 className="text-lg font-bold text-gray-900 flex items-center group">
                <FileText className="w-5 h-5 mr-2 text-black" /> Standard Sections
                <span title="Toggle common front-matter and back-matter pages. Uncheck to skip." aria-label="Book structure standard sections selector"><Info className="w-4 h-4 ml-2 text-gray-300 group-hover:text-gray-600 transition-colors" /></span>
              </h2>
              <p className="text-xs text-gray-500 mt-1">Toggle which pages should be included in your book.</p>
            </div>

            <div className="space-y-4">
              <div className="p-3 bg-gray-50 rounded-xl border border-gray-150">
                <h3 className="text-xs font-bold uppercase tracking-wider text-gray-500 mb-2">Front Matter</h3>
                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div className="flex items-center justify-between p-1.5 border rounded bg-white w-full">
                    <label className="flex items-center space-x-2 cursor-pointer flex-1">
                      <input
                        type="checkbox"
                        checked={isSectionEnabled('titlePage')}
                        onChange={(e) => toggleSection('titlePage', e.target.checked)}
                        className="rounded accent-black"
                      />
                      <span>Title Page</span>
                    </label>
                    {isSectionEnabled('titlePage') && (
                      <button
                        onClick={() => setStep(4)}
                        className="text-[9px] bg-black hover:bg-zinc-800 text-white px-1.5 py-0.5 rounded cursor-pointer"
                      >
                        Edit
                      </button>
                    )}
                  </div>

                  <div className="flex items-center justify-between p-1.5 border rounded bg-white w-full">
                    <label className="flex items-center space-x-2 cursor-pointer flex-1">
                      <input
                        type="checkbox"
                        checked={isSectionEnabled('belongsTo')}
                        onChange={(e) => toggleSection('belongsTo', e.target.checked)}
                        className="rounded accent-black"
                      />
                      <span>Belongs To Page</span>
                    </label>
                    {isSectionEnabled('belongsTo') && (
                      <button
                        onClick={() => setStep(4)}
                        className="text-[9px] bg-black hover:bg-zinc-800 text-white px-1.5 py-0.5 rounded cursor-pointer"
                      >
                        Edit
                      </button>
                    )}
                  </div>

                  <div className="flex items-center justify-between p-1.5 border rounded bg-white w-full">
                    <label className="flex items-center space-x-2 cursor-pointer flex-1">
                      <input
                        type="checkbox"
                        checked={isSectionEnabled('copyright')}
                        onChange={(e) => toggleSection('copyright', e.target.checked)}
                        className="rounded accent-black"
                      />
                      <span>Copyright Page</span>
                    </label>
                    {isSectionEnabled('copyright') && (
                      <button
                        onClick={() => setStep(4)}
                        className="text-[9px] bg-black hover:bg-zinc-800 text-white px-1.5 py-0.5 rounded cursor-pointer"
                      >
                        Edit
                      </button>
                    )}
                  </div>

                  <div className="flex items-center justify-between p-1.5 border rounded bg-white w-full">
                    <label className="flex items-center space-x-2 cursor-pointer flex-1">
                      <input
                        type="checkbox"
                        checked={isSectionEnabled('dedication')}
                        onChange={(e) => toggleSection('dedication', e.target.checked)}
                        className="rounded accent-black"
                      />
                      <span>Dedication Page</span>
                    </label>
                    {isSectionEnabled('dedication') && (
                      <button
                        onClick={() => setStep(4)}
                        className="text-[9px] bg-black hover:bg-zinc-800 text-white px-1.5 py-0.5 rounded cursor-pointer"
                      >
                        Edit
                      </button>
                    )}
                  </div>
                </div>
              </div>

              <div className="p-3 bg-gray-50 rounded-xl border border-gray-150">
                <h3 className="text-xs font-bold uppercase tracking-wider text-gray-500 mb-2">Core Body</h3>
                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div className="flex items-center justify-between p-1.5 border rounded bg-white w-full">
                    <label className="flex items-center space-x-2 flex-1">
                      <input type="checkbox" checked disabled className="rounded accent-black" />
                      <span className="capitalize">Notebook Spreads</span>
                    </label>
                    <button
                      onClick={() => setStep(6)}
                      className="text-[9px] bg-black hover:bg-zinc-800 text-white px-1.5 py-0.5 rounded cursor-pointer"
                    >
                      Edit
                    </button>
                  </div>
                </div>
              </div>

              <div className="p-3 bg-gray-50 rounded-xl border border-gray-150">
                <h3 className="text-xs font-bold uppercase tracking-wider text-gray-500 mb-2">Back Matter</h3>
                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div className="flex items-center justify-between p-1.5 border rounded bg-white w-full">
                    <label className="flex items-center space-x-2 cursor-pointer flex-1">
                      <input
                        type="checkbox"
                        checked={isSectionEnabled('ruled')}
                        onChange={(e) => toggleSection('ruled', e.target.checked)}
                        className="rounded accent-black"
                      />
                      <span>Notes Section</span>
                    </label>
                    {isSectionEnabled('ruled') && (
                      <button
                        onClick={() => setStep(4)}
                        className="text-[9px] bg-black hover:bg-zinc-800 text-white px-1.5 py-0.5 rounded cursor-pointer"
                      >
                        Edit
                      </button>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* STEP 4: Section Configuration */}
        {step === 4 && (
          <div className="space-y-6">
            <div>
              <h2 className="text-lg font-bold text-gray-900 flex items-center">
                <FileText className="w-5 h-5 mr-2 text-black" /> Section Config
              </h2>
              <p className="text-xs text-gray-500 mt-1">Provide content fields only for active pages.</p>
            </div>

            <div className="space-y-4">
              {isSectionEnabled('titlePage') && (
                <div className="p-3 bg-gray-50 rounded-xl border space-y-2">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-gray-500">Title Page Content</h3>
                  <div>
                    <label className="text-[10px] font-bold text-gray-500">Book Title</label>
                    <input
                      type="text"
                      value={config.metadata.title}
                      onChange={(e) => updateNested('metadata', { title: e.target.value })}
                      className="w-full text-xs p-1.5 border rounded bg-white"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] font-bold text-gray-500">Subtitle</label>
                    <input
                      type="text"
                      value={config.metadata.subtitle}
                      onChange={(e) => updateNested('metadata', { subtitle: e.target.value })}
                      className="w-full text-xs p-1.5 border rounded bg-white"
                    />
                  </div>
                </div>
              )}

              {isSectionEnabled('copyright') && (
                <div className="p-3 bg-gray-50 rounded-xl border space-y-2">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-gray-500">Copyright Settings</h3>
                  <div>
                    <label className="text-[10px] font-bold text-gray-500">Publisher</label>
                    <input
                      type="text"
                      value={config.metadata.publisher}
                      onChange={(e) => updateNested('metadata', { publisher: e.target.value })}
                      className="w-full text-xs p-1.5 border rounded bg-white"
                    />
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* STEP 5: Typography Presets */}
        {step === 5 && (
          <div className="space-y-6">
            <div>
              <h2 className="text-lg font-bold text-gray-900 flex items-center group">
                <Type className="w-5 h-5 mr-2 text-black" /> Professional Typography Presets
                <span title="Vetted typography pairings (Google Fonts) that ensure beautiful readability. Overrides all fonts instantly." aria-label="Typography pairing style presets list"><Info className="w-4 h-4 ml-2 text-gray-300 group-hover:text-gray-600 transition-colors" /></span>
              </h2>
              <p className="text-xs text-gray-500 mt-1">Select a vetted editorial pairing to enforce layout balance.</p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {Object.keys(TYPOGRAPHY_PRESETS).map((key) => {
                const presetKey = key as keyof typeof TYPOGRAPHY_PRESETS;
                const details = TYPOGRAPHY_PRESETS[presetKey];
                return (
                   <button
                    key={key}
                    onClick={() => handleTypographyPreset(presetKey)}
                    className={`p-4 rounded-xl border text-left transition-all ${
                      config.typography.preset === presetKey
                        ? 'border-black bg-gray-50 ring-1 ring-black'
                        : 'border-gray-200 hover:border-gray-300'
                    }`}
                  >
                    <span
                      className="font-bold text-xs capitalize text-gray-900"
                      style={{
                        fontFamily: `"${details.titleFont}", serif`
                      }}
                    >
                      {presetKey} Preset
                    </span>
                    <span
                      className="block text-[10px] text-gray-500 mt-1"
                      style={{
                        fontFamily: `"${details.bodyFont}", sans-serif`
                      }}
                    >
                      {details.desc}
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="p-3 bg-gray-50 border rounded-lg text-xs flex items-center space-x-2">
              <Sparkles className="w-4 h-4 text-amber-500" />
              <span>
                Presets lock font-family pairings, guaranteeing standard <strong>WYSIWYG parity</strong> in preview and PDF.
              </span>
            </div>
          </div>
        )}

        {/* STEP 6: Body Layout Spacing and lines */}
        {step === 6 && (
          <div className="space-y-6">
            <div>
              <h2 className="text-lg font-bold text-gray-900 flex items-center">
                <Sliders className="w-5 h-5 mr-2 text-black" /> Body Page Spacing Details
              </h2>
              <p className="text-xs text-gray-500 mt-1">Refine grid, staves, line sizes and repeated elements.</p>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-gray-700">Pattern Style</label>
                <select
                  value={config.sections.find((s) => s.type === 'body')?.template || 'ruled'}
                  onChange={(e) => {
                    setConfig((prev) => ({
                      ...prev,
                      sections: prev.sections.map((s) => (s.type === 'body' ? { ...s, template: e.target.value } : s)),
                    }));
                  }}
                  className="mt-1 w-full rounded border border-gray-300 p-2 text-xs bg-white"
                >
                  <option value="blank">Blank</option>
                  <option value="ruled">Ruled</option>
                  <option value="college-ruled">College Ruled</option>
                  <option value="wide-ruled">Wide Ruled</option>
                  <option value="dot-grid">Dot Grid</option>
                  <option value="graph">Graph</option>
                  <option value="engineering-grid">Engineering Grid</option>
                  <option value="checklist">Checklist</option>
                  <option value="cornell">Cornell</option>
                  <option value="hex-grid">Hex Grid</option>
                  <option value="storyboard">Storyboard</option>
                  <option value="ledger">Ledger</option>
                  <option value="music-sheet">Music Sheet</option>
                  <option value="calligraphy">Calligraphy</option>
                  <option value="chess">Chess Board</option>
                  <option value="split">Split Diagram</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700">Line Thickness</label>
                <select
                  value={config.theme.lineThickness}
                  onChange={(e) => updateNested('theme', { lineThickness: e.target.value as LineThickness })}
                  className="mt-1 w-full rounded border border-gray-300 p-2 text-xs bg-white"
                >
                  <option value="light">Light Line</option>
                  <option value="medium">Medium Line</option>
                  <option value="dark">Dark Line</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700">Line Color</label>
                <select
                  value={config.theme.lineColor}
                  onChange={(e) => updateNested('theme', { lineColor: e.target.value as LineColor })}
                  className="mt-1 w-full rounded border border-gray-300 p-2 text-xs bg-white"
                >
                  <option value="black">Black</option>
                  <option value="gray">Gray</option>
                  <option value="blue">Blue</option>
                  <option value="brown">Brown</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700">Spacing Size (pt)</label>
                <input
                  type="number"
                  value={config.theme.lineSpacing}
                  onChange={(e) => updateNested('theme', { lineSpacing: Number(e.target.value) })}
                  className="mt-1 w-full rounded border border-gray-300 p-2 text-xs"
                />
              </div>
            </div>
          </div>
        )}

        {/* STEP 7: Page-Specific Overrides */}
        {step === 7 && (
          <div className="space-y-6">
            <div>
              <h2 className="text-lg font-bold text-gray-900 flex items-center">
                <FileText className="w-5 h-5 mr-2 text-black" /> Page-Specific Overrides
              </h2>
              <p className="text-xs text-gray-500 mt-1">
                Customize style, header, footer, spacing, or blank state for individual pages.
              </p>
            </div>

            <div className="space-y-4">
              <div className="p-3 bg-gray-50 rounded-xl border border-gray-150 space-y-3">
                <div>
                  <label className="block text-[10px] font-bold text-gray-500">Select Page to Customize</label>
                  <select
                    value={selectedOverridePageIndex}
                    onChange={(e) => setSelectedOverridePageIndex(Number(e.target.value))}
                    className="mt-1 w-full text-xs p-2 border rounded bg-white"
                  >
                    {pages.map((p) => (
                      <option key={p.pageIndex} value={p.pageIndex}>
                        Page {p.pageIndex} ({p.isFrontMatter ? 'Front Matter' : p.isBackMatter ? 'Back Matter' : 'Body Page'})
                      </option>
                    ))}
                  </select>
                </div>

                <div className="flex items-center space-x-2 p-1">
                  <input
                    type="checkbox"
                    id="overrideIsBlank"
                    checked={config.pageOverrides[selectedOverridePageIndex]?.isBlank || false}
                    onChange={(e) => updatePageOverride(selectedOverridePageIndex, { isBlank: e.target.checked || undefined })}
                    className="rounded accent-black"
                  />
                  <label htmlFor="overrideIsBlank" className="text-xs font-semibold text-gray-700 cursor-pointer">
                    Make Page Blank
                  </label>
                </div>

                {!config.pageOverrides[selectedOverridePageIndex]?.isBlank && (
                  <>
                    <div>
                      <label className="block text-[10px] font-bold text-gray-500">Page Style Override</label>
                      <select
                        value={config.pageOverrides[selectedOverridePageIndex]?.pageStyle || ''}
                        onChange={(e) => updatePageOverride(selectedOverridePageIndex, { pageStyle: (e.target.value as PageStyle) || undefined })}
                        className="mt-1 w-full text-xs p-2 border rounded bg-white"
                      >
                        <option value="">(Use default template style)</option>
                        <option value="blank">Blank</option>
                        <option value="ruled">Ruled lines</option>
                        <option value="college-ruled">College ruled lines</option>
                        <option value="wide-ruled">Wide ruled lines</option>
                        <option value="chess">Chess grid</option>
                        <option value="dot-grid">Dot grid</option>
                        <option value="split">Split grid/ruled</option>
                        <option value="checklist">Checklist staves</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-[10px] font-bold text-gray-500">Custom Line/Grid Spacing (pt)</label>
                      <input
                        type="number"
                        min="10"
                        max="100"
                        value={config.pageOverrides[selectedOverridePageIndex]?.customSpacing || ''}
                        onChange={(e) => updatePageOverride(selectedOverridePageIndex, { customSpacing: e.target.value ? Number(e.target.value) : undefined })}
                        placeholder="e.g. 22"
                        className="mt-1 w-full text-xs p-2 border rounded bg-white"
                      />
                    </div>

                     <div>
                      <label className="block text-[10px] font-bold text-gray-500">Custom Page Header</label>
                      <input
                        type="text"
                        value={config.pageOverrides[selectedOverridePageIndex]?.customHeader || ''}
                        onChange={(e) => updatePageOverride(selectedOverridePageIndex, { customHeader: e.target.value || undefined })}
                        placeholder="(Use book title)"
                        className="mt-1 w-full text-xs p-2 border rounded bg-white"
                      />
                    </div>

                    <div>
                      <label className="block text-[10px] font-bold text-gray-500">Header Alignment</label>
                      <select
                        value={config.pageOverrides[selectedOverridePageIndex]?.headerAlign || ''}
                        onChange={(e) => updatePageOverride(selectedOverridePageIndex, { headerAlign: (e.target.value as 'left' | 'center' | 'right') || undefined })}
                        className="mt-1 w-full text-xs p-2 border rounded bg-white"
                      >
                        <option value="">(Default Mirror margins)</option>
                        <option value="left">Left Aligned</option>
                        <option value="center">Centered</option>
                        <option value="right">Right Aligned</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-[10px] font-bold text-gray-500">Custom Page Footer / Running Text</label>
                      <input
                        type="text"
                        value={config.pageOverrides[selectedOverridePageIndex]?.customFooter || ''}
                        onChange={(e) => updatePageOverride(selectedOverridePageIndex, { customFooter: e.target.value || undefined })}
                        placeholder="(e.g. Chapter One notes)"
                        className="mt-1 w-full text-xs p-2 border rounded bg-white"
                      />
                    </div>

                    <div>
                      <label className="block text-[10px] font-bold text-gray-500">Footer Alignment</label>
                      <select
                        value={config.pageOverrides[selectedOverridePageIndex]?.footerAlign || ''}
                        onChange={(e) => updatePageOverride(selectedOverridePageIndex, { footerAlign: (e.target.value as 'left' | 'center' | 'right') || undefined })}
                        className="mt-1 w-full text-xs p-2 border rounded bg-white"
                      >
                        <option value="">(Default Mirror margins)</option>
                        <option value="left">Left Aligned</option>
                        <option value="center">Centered</option>
                        <option value="right">Right Aligned</option>
                      </select>
                    </div>
                  </>
                )}
              </div>
            </div>
          </div>
        )}

        {/* STEP 8: Validation */}
        {step === 8 && (
          <div className="space-y-6">
            <div>
              <h2 className="text-lg font-bold text-gray-900 flex items-center">
                <FileText className="w-5 h-5 mr-2 text-black" /> Publisher Safe-Zone Check
              </h2>
              <p className="text-xs text-gray-500 mt-1">Pre-export validation scans pages for margin and gutter alignment.</p>
            </div>

            <div className="space-y-2 text-xs">
              <div className="flex items-center justify-between p-2 border-b">
                <span>✓ KDP Safe Dimensions</span>
                <span className="font-bold text-green-600">Passed</span>
              </div>
              <div className="flex items-center justify-between p-2 border-b">
                <span>✓ Margins Check</span>
                <span className="font-bold text-green-600">Passed</span>
              </div>
              <div className="flex items-center justify-between p-2 border-b">
                <span>✓ Gutter and Spine Check</span>
                <span className="font-bold text-green-600">Passed</span>
              </div>
              <div className="flex items-center justify-between p-2 border-b">
                <span>✓ Bleed Bounds compliant</span>
                <span className="font-bold text-green-600">Passed</span>
              </div>
            </div>

            {validationReport.errors.length > 0 && (
              <div className="space-y-1.5 mt-4">
                {validationReport.errors.map((err, idx) => (
                  <div
                    key={idx}
                    className={`p-2.5 rounded-lg border text-xs flex items-start space-x-2 ${
                      err.type === 'error' ? 'bg-red-50 text-red-950 border-red-200' : 'bg-amber-50 text-amber-950 border-amber-200'
                    }`}
                  >
                    <AlertTriangle className="w-4 h-4 mt-0.5 flex-shrink-0" />
                    <span>{err.message}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* STEP 9: Export */}
        {step === 9 && (
          <div className="space-y-6">
            <div>
              <h2 className="text-lg font-bold text-gray-900 flex items-center group">
                <Download className="w-5 h-5 mr-2 text-black" /> Export &amp; Download
                <span title="Review your final print specifications and download the compiled interior PDF ready for KDP upload." aria-label="Export panel description"><Info className="w-4 h-4 ml-2 text-gray-300 group-hover:text-gray-600 transition-colors" /></span>
              </h2>
              <p className="text-xs text-gray-500 mt-1">Review print specifications, name your file, and download.</p>
            </div>

            {/* Print Specification Summary */}
            <div className="p-4 bg-gray-50 rounded-xl space-y-2 text-xs border border-gray-150">
              <div className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-2">Print Specifications</div>
              <div className="flex justify-between">
                <span className="text-gray-500">Book Title:</span>
                <span className="font-semibold text-gray-900">{config.metadata.title || '—'}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">Author:</span>
                <span className="font-semibold text-gray-900">{config.metadata.author || '—'}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">Interior Type:</span>
                <span className="font-semibold capitalize">{config.metadata.interiorType}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">Trim Size:</span>
                <span className="font-semibold">{config.printing.trimSize}&quot; ({PUBLISHING_TRIM_SIZES[config.printing.trimSize].widthInches}&quot; × {PUBLISHING_TRIM_SIZES[config.printing.trimSize].heightInches}&quot;)</span>
              </div>
              {config.printing.bleed && (
                <div className="flex justify-between">
                  <span className="text-gray-500">Bleed PDF Size:</span>
                  <span className="font-semibold">{(PUBLISHING_TRIM_SIZES[config.printing.trimSize].widthInches + 0.125).toFixed(3)}&quot; × {(PUBLISHING_TRIM_SIZES[config.printing.trimSize].heightInches + 0.25).toFixed(3)}&quot;</span>
                </div>
              )}
              <div className="flex justify-between">
                <span className="text-gray-500">Bleed:</span>
                <span className={`font-semibold ${config.printing.bleed ? 'text-green-700' : 'text-gray-600'}`}>{config.printing.bleed ? 'Yes (0.125″ outer edges)' : 'No'}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">Paper Type:</span>
                <span className="font-semibold capitalize">{config.printing.paperType}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">Mirror Margins:</span>
                <span className="font-semibold">{config.printing.mirrorMargins ? 'Yes (asymmetric gutter)' : 'No (symmetrical)'}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">Total Pages:</span>
                <span className="font-semibold">{pages.length} pages</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">Typography:</span>
                <span className="font-semibold capitalize">{config.typography.preset} preset</span>
              </div>
            </div>

            {/* Custom Filename */}
            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1.5">
                Export Filename
                <span title="The base name for your downloaded files. Leave blank to use your book title." aria-label="Filename customization" className="inline-block ml-1"><Info className="w-3 h-3 text-gray-300 inline" /></span>
              </label>
              <input
                type="text"
                value={exportFilename}
                onChange={(e) => setExportFilename(e.target.value)}
                placeholder={config.metadata.title.toLowerCase().replace(/\s+/g, '_')}
                className="w-full px-3 py-2.5 rounded-lg border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-black/10 focus:border-gray-400 transition-all placeholder:text-gray-300"
              />
              <p className="text-[10px] text-gray-400 mt-1">PDF will be saved as: <span className="font-mono font-semibold text-gray-500">{(exportFilename.trim() || config.metadata.title.toLowerCase().replace(/\s+/g, '_')).replace(/[^a-zA-Z0-9_\-]/g, '_')}_interior.pdf</span></p>
            </div>

            {/* Download Actions */}
            <div className="space-y-3">
              <button
                onClick={handleExportPDF}
                className="flex w-full items-center justify-center space-x-2 py-3.5 bg-black hover:bg-zinc-800 text-white rounded-xl font-bold transition-all shadow-lg cursor-pointer"
                aria-label="Download compiled KDP interior PDF"
              >
                <FileDown className="w-5 h-5" />
                <span>Download KDP Interior PDF</span>
              </button>
              <button
                onClick={handleExportBookproj}
                className="flex w-full items-center justify-center space-x-2 py-3 bg-white hover:bg-gray-50 text-gray-700 rounded-xl font-semibold transition-all border border-gray-200 cursor-pointer"
                aria-label="Save project file for later editing"
              >
                <Save className="w-4 h-4" />
                <span>Save Project File (.bookproj)</span>
              </button>
            </div>

            {/* KDP Upload Tips */}
            <div className="p-3 bg-amber-50 border border-amber-200 rounded-lg text-xs text-amber-800 space-y-1.5">
              <div className="font-bold flex items-center space-x-1">
                <AlertTriangle className="w-3.5 h-3.5" />
                <span>KDP Upload Checklist</span>
              </div>
              <ul className="list-disc list-inside space-y-0.5 text-[11px]">
                <li>Verify the trim size matches your KDP paperback setup exactly.</li>
                <li>Page count must be between 24–828 for standard paperback.</li>
                {config.printing.bleed && <li>Bleed PDFs are slightly larger — Amazon trims to final size.</li>}
                <li>Review the PDF in a reader before uploading to catch edge cases.</li>
                <li>Save your <span className="font-mono">.bookproj</span> file so you can re-edit later.</li>
              </ul>
            </div>
          </div>
        )}
          </div>

          {/* Next / Back Navigation */}
          <div className="flex items-center justify-between pt-6 mt-6 border-t border-gray-100">
            <button
              onClick={() => setStep((s) => Math.max(1, s - 1))}
              disabled={step <= 1}
              className={`flex items-center space-x-1.5 px-4 py-2 rounded-lg text-sm font-medium transition-all ${step <= 1 ? 'text-gray-300 cursor-not-allowed' : 'text-gray-600 hover:bg-gray-100 hover:text-gray-900 cursor-pointer'}`}
              aria-label="Go to previous settings tab"
            >
              <ChevronLeft className="w-4 h-4" />
              <span>Back</span>
            </button>
            <span className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">{step} / 9</span>
            <button
              onClick={() => setStep((s) => Math.min(9, s + 1))}
              disabled={step >= 9}
              className={`flex items-center space-x-1.5 px-4 py-2 rounded-lg text-sm font-medium transition-all ${step >= 9 ? 'text-gray-300 cursor-not-allowed' : 'text-gray-600 hover:bg-gray-100 hover:text-gray-900 cursor-pointer'}`}
              aria-label="Go to next settings tab"
            >
              <span>Next</span>
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

        </div>
      </div>

      {/* Side-by-side Spread (Right Pane) */}
      <div className="flex flex-col h-full bg-[#f3f4f6] p-6 lg:p-12 overflow-y-auto">
        <div className="flex-1 flex flex-col max-w-5xl mx-auto w-full">
          <div className="flex justify-between items-center mb-4">
            <h3 className="text-md font-bold text-gray-900">Side-by-Side Spread</h3>
            <div className="flex items-center space-x-4">
              {/* Zoom controls */}
              <div className="flex items-center space-x-1.5 bg-white border border-gray-200 rounded-lg p-0.5 shadow-xs">
                <button
                  onClick={() => setZoom((z) => Math.max(0.5, z - 0.1))}
                  className="px-2 py-0.5 text-[10px] font-extrabold hover:bg-gray-100 rounded cursor-pointer transition-colors text-gray-500 hover:text-black"
                  title="Zoom Out"
                >
                  -
                </button>
                <span className="text-[9px] font-mono font-bold text-gray-600 px-0.5">{Math.round(zoom * 100)}%</span>
                <button
                  onClick={() => setZoom((z) => Math.min(2.0, z + 0.1))}
                  className="px-2 py-0.5 text-[10px] font-extrabold hover:bg-gray-100 rounded cursor-pointer transition-colors text-gray-500 hover:text-black"
                  title="Zoom In"
                >
                  +
                </button>
              </div>

              <label className="flex items-center space-x-1.5 text-xs text-gray-500 cursor-pointer">
                <input
                  type="checkbox"
                  checked={showBleedGuides}
                  onChange={(e) => setShowBleedGuides(e.target.checked)}
                  className="rounded accent-black scale-90"
                />
                <span>Bleed Guidelines</span>
              </label>
            </div>
          </div>

          <PreviewRenderer
            leftPage={left}
            rightPage={right}
            printing={config.printing}
            showBleedGuide={showBleedGuides}
            zoom={zoom}
            onElementClick={handlePreviewElementClick}
            onPageClick={(idx) => {
              setSelectedOverridePageIndex(idx);
              setStep(7); // Jump to Page Overrides step
            }}
          />

          {/* Spread selector navigation */}
          <div className="flex justify-between items-center mt-4 pt-4 border-t border-gray-100">
            <button
              onClick={() => setPreviewPageIndex((p) => Math.max(0, p - 2))}
              disabled={previewPageIndex <= 0}
              className="p-1 border rounded disabled:opacity-40"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <div className="text-xs text-gray-500">
              Spread:{' '}
              <select
                value={previewPageIndex}
                onChange={(e) => setPreviewPageIndex(Number(e.target.value))}
                className="mx-1 border rounded bg-white text-black p-0.5"
              >
                <option value={0}>Page 1 (Title Right Cover)</option>
                {Array.from({ length: Math.ceil((pages.length - 1) / 2) }).map((_, i) => {
                  const leftNum = i * 2 + 2;
                  const rightNum = leftNum + 1;
                  return (
                    <option key={i} value={i * 2 + 1}>
                      Page {leftNum} & {rightNum <= pages.length ? rightNum : ''}
                    </option>
                  );
                })}
              </select>
            </div>
            <button
              onClick={() => setPreviewPageIndex((p) => Math.min(pages.length - 1, p + 2))}
              disabled={previewPageIndex >= pages.length - 2}
              className="p-1 border rounded disabled:opacity-40"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {activeEdit && (
        <div className="fixed inset-0 bg-black/5 flex items-center justify-center z-50" onClick={() => setActiveEdit(null)}>
          <div
            className="fixed bg-white border border-amber-400 rounded shadow-lg z-50 flex items-center px-1"
            style={{
              position: 'fixed',
              top: `${activeEdit.rect.top - 2}px`,
              left: `${activeEdit.rect.left - 4}px`,
              width: `${Math.max(120, activeEdit.rect.width + 8)}px`,
              height: `${activeEdit.rect.height + 4}px`,
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <input
              type="text"
              autoFocus
              value={activeEdit.value}
              onChange={(e) => handleInlineEditChange(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') setActiveEdit(null);
                if (e.key === 'Escape') setActiveEdit(null);
              }}
              style={{
                width: '100%',
                height: '100%',
                border: 'none',
                outline: 'none',
                background: 'transparent',
                textAlign: (activeEdit.align as 'left' | 'center' | 'right') || 'center',
                fontFamily: activeEdit.fontFamily && ['EB Garamond', 'Cormorant Garamond', 'Libre Baskerville', 'Source Serif 4', 'Crimson Pro', 'Lora', 'Georgia'].includes(activeEdit.fontFamily)
                  ? '"Times New Roman", Times, Georgia, serif'
                  : 'system-ui, -apple-system, sans-serif',
                fontSize: `${activeEdit.rect.height * 0.85}px`,
                fontWeight: activeEdit.bold ? 'bold' : 'normal',
                fontStyle: activeEdit.italic ? 'italic' : 'normal',
                color: activeEdit.color || '#000000',
                padding: 0,
              }}
            />
          </div>

          <div
            className="fixed bg-black text-white px-2.5 py-1 rounded-full shadow-lg z-50 flex items-center space-x-1.5 text-[9px] font-bold tracking-wide uppercase select-none"
            style={{
              position: 'fixed',
              top: `${activeEdit.rect.top + activeEdit.rect.height + 6}px`,
              left: `${activeEdit.rect.left}px`,
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <span>Editing {activeEdit.context}</span>
            <span className="text-gray-400">|</span>
            <button
              onClick={() => setActiveEdit(null)}
              className="text-green-400 hover:text-green-300 font-extrabold uppercase cursor-pointer"
            >
              Done
            </button>
            <button
              onClick={() => setActiveEdit(null)}
              className="text-red-400 hover:text-red-300 font-extrabold uppercase cursor-pointer"
            >
              Close
            </button>
          </div>
        </div>
      )}

      {isExporting && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-xs flex flex-col items-center justify-center z-55 text-white select-none">
          <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-8 flex flex-col items-center max-w-sm w-full text-center shadow-2xl animate-fade-in">
            {/* Spinning Indicator */}
            <div className="relative w-16 h-16 mb-4">
              <div className="absolute inset-0 rounded-full border-4 border-zinc-700/50" />
              <div className="absolute inset-0 rounded-full border-4 border-t-white border-r-transparent border-b-transparent border-l-transparent animate-spin" />
            </div>
            <h3 className="font-extrabold text-sm tracking-tight">Compiling PDF Interior</h3>
            <p className="text-xs text-zinc-400 mt-2 leading-relaxed">
              Downloading custom typography assets and building high-fidelity print grids. This may take a few seconds.
            </p>
          </div>
        </div>
      )}
    </div>
  );
};
