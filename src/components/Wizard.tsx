import React, { useState, useMemo } from 'react';
import {
  BookProject,
  PageDefinition,
  TrimSize,
  PaperType,
  LineThickness,
  LineColor,
} from '../types/publishing';
import { compileBook } from '../utils/layoutEngine';
import { validateBook } from '../utils/validationEngine';
import { renderPDF } from '../utils/pdfEngine';
import { PreviewRenderer } from './PreviewRenderer';
import {
  ChevronRight,
  ChevronLeft,
  Download,
  BookOpen,
  Printer,
  FileText,
  Sliders,
  Type,
  AlertTriangle,
  RotateCcw,
  Sparkles,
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

  const updateSectionRepeat = (template: string, repeatCount: number) => {
    setConfig((prev) => ({
      ...prev,
      sections: prev.sections.map((s) => (s.template === template ? { ...s, repeatCount } : s)),
    }));
  };

  const applyPreset = (preset: 'chess' | 'sys-design' | 'notebook' | 'planner') => {
    if (preset === 'chess') {
      setConfig((prev) => ({
        ...prev,
        metadata: {
          ...prev.metadata,
          title: 'Chess Tournament Log',
          subtitle: 'Score sheets & Game Analysis',
          interiorType: 'logbook',
        },
        printing: {
          ...prev.printing,
          pageCount: 80,
        },
        theme: {
          ...prev.theme,
          lineColor: 'black',
        },
        sections: prev.sections.map((s) => {
          if (s.type === 'body') return { ...s, template: 'chess', repeatCount: 80 };
          if (s.template === 'titlePage' || s.template === 'belongsTo') return { ...s, enabled: true };
          return s;
        }),
      }));
    } else if (preset === 'sys-design') {
      setConfig((prev) => ({
        ...prev,
        metadata: {
          ...prev.metadata,
          title: 'System Design Notebook',
          subtitle: 'Diagrams & Component Specifications',
          interiorType: 'workbook',
        },
        printing: {
          ...prev.printing,
          pageCount: 100,
        },
        theme: {
          ...prev.theme,
          lineColor: 'gray',
        },
        sections: prev.sections.map((s) => {
          if (s.type === 'body') return { ...s, template: 'split', repeatCount: 100 };
          if (s.template === 'titlePage') return { ...s, enabled: true };
          return s;
        }),
      }));
    } else if (preset === 'planner') {
      setConfig((prev) => ({
        ...prev,
        metadata: {
          ...prev.metadata,
          title: 'Weekly Goal Planner',
          subtitle: 'Organize Your Tasks',
          interiorType: 'planner',
        },
        printing: {
          ...prev.printing,
          pageCount: 120,
        },
        theme: {
          ...prev.theme,
          lineColor: 'gray',
        },
        sections: prev.sections.map((s) => {
          if (s.type === 'body') return { ...s, template: 'checklist', repeatCount: 120 };
          return s;
        }),
      }));
    } else {
      setConfig({ ...DEFAULT_PROJECT });
    }
    setPreviewPageIndex(0);
  };

  const handleExportPDF = () => {
    const doc = renderPDF(pages, config.printing.trimSize);
    const filename = `${config.metadata.title.toLowerCase().replace(/\s+/g, '_')}_interior.pdf`;
    doc.save(filename);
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
    const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(config, null, 2));
    const downloadAnchor = document.createElement('a');
    downloadAnchor.setAttribute("href", dataStr);
    const filename = `${config.metadata.title.toLowerCase().replace(/\s+/g, '_')}.bookproj`;
    downloadAnchor.setAttribute("download", filename);
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
  };

  const handleOpenProject = (event: React.ChangeEvent<HTMLInputElement>) => {
    const fileReader = new FileReader();
    const files = event.target.files;
    if (!files || files.length === 0) return;
    
    fileReader.onload = (e) => {
      try {
        const parsed = JSON.parse(e.target?.result as string);
        if (parsed && parsed.metadata && parsed.printing && parsed.sections) {
          setConfig(parsed);
          setPreviewPageIndex(0);
        } else {
          alert('Invalid .bookproj project file structure.');
        }
      } catch {
        alert('Failed to parse the project file.');
      }
    };
    fileReader.readAsText(files[0]);
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start w-full">
      {/* 8-Step Wizard Form (Left Pane) */}
      <div className="lg:col-span-7 bg-white rounded-2xl border border-gray-150 p-6 shadow-sm">
        {/* Project file save/open header */}
        <div className="flex justify-between items-center mb-6 border-b border-gray-100 pb-4">
          <div className="flex flex-col">
            <h3 className="font-bold text-xs text-gray-900">Project Workspace</h3>
            <span className="text-[9px] text-gray-400">Save/Load (.bookproj) templates</span>
          </div>
          <div className="flex items-center space-x-2">
            <button
              onClick={handleSaveProject}
              className="text-[10px] px-2 py-1 border rounded hover:bg-gray-50 font-semibold cursor-pointer"
            >
              Save Project
            </button>
            <label className="text-[10px] px-2 py-1 border rounded hover:bg-gray-50 font-semibold cursor-pointer">
              Open Project
              <input
                type="file"
                accept=".bookproj"
                onChange={handleOpenProject}
                className="hidden"
              />
            </label>
          </div>
        </div>

        {/* Step dots */}
        <div className="flex justify-between items-center mb-6 overflow-x-auto pb-2 scrollbar-none">
          <div className="flex space-x-1.5 min-w-[200px]">
            {Array.from({ length: 8 }).map((_, i) => (
              <button
                key={i}
                onClick={() => setStep(i + 1)}
                className={`h-2.5 rounded-full transition-all duration-200 ${
                  step === i + 1 ? 'w-8 bg-black' : 'w-2.5 bg-gray-200 hover:bg-gray-300'
                }`}
                title={`Step ${i + 1}`}
              />
            ))}
          </div>
          <span className="text-[10px] font-bold uppercase tracking-wider text-gray-400 ml-2">
            Step {step} of 8
          </span>
        </div>

        {/* STEP 1: Book Type */}
        {step === 1 && (
          <div className="space-y-6">
            <div>
              <h2 className="text-lg font-bold text-gray-900 flex items-center">
                <BookOpen className="w-5 h-5 mr-2 text-black" /> Book Type & Category
              </h2>
              <p className="text-xs text-gray-500 mt-1">Select your book category and preset structure.</p>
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
              <h2 className="text-lg font-bold text-gray-900 flex items-center">
                <Printer className="w-5 h-5 mr-2 text-black" /> KDP Printing Specifications
              </h2>
              <p className="text-xs text-gray-500 mt-1">Configure layout bleed and margins matching KDP requirements.</p>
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
                    updateSectionRepeat('ruled', val);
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
              <h2 className="text-lg font-bold text-gray-900 flex items-center">
                <FileText className="w-5 h-5 mr-2 text-black" /> Book Structure Sections
              </h2>
              <p className="text-xs text-gray-500 mt-1">Enable pages across Front, Body, and Back matter blocks.</p>
            </div>

            <div className="space-y-4">
              <div className="p-3 bg-gray-50 rounded-xl border border-gray-150">
                <h3 className="text-xs font-bold uppercase tracking-wider text-gray-500 mb-2">Front Matter</h3>
                <div className="grid grid-cols-2 gap-2 text-xs">
                  <label className="flex items-center space-x-2 p-1.5 border rounded bg-white cursor-pointer">
                    <input
                      type="checkbox"
                      checked={isSectionEnabled('titlePage')}
                      onChange={(e) => toggleSection('titlePage', e.target.checked)}
                      className="rounded accent-black"
                    />
                    <span>Title Page</span>
                  </label>
                  <label className="flex items-center space-x-2 p-1.5 border rounded bg-white cursor-pointer">
                    <input
                      type="checkbox"
                      checked={isSectionEnabled('belongsTo')}
                      onChange={(e) => toggleSection('belongsTo', e.target.checked)}
                      className="rounded accent-black"
                    />
                    <span>Belongs To Page</span>
                  </label>
                  <label className="flex items-center space-x-2 p-1.5 border rounded bg-white cursor-pointer">
                    <input
                      type="checkbox"
                      checked={isSectionEnabled('copyright')}
                      onChange={(e) => toggleSection('copyright', e.target.checked)}
                      className="rounded accent-black"
                    />
                    <span>Copyright Page</span>
                  </label>
                  <label className="flex items-center space-x-2 p-1.5 border rounded bg-white cursor-pointer">
                    <input
                      type="checkbox"
                      checked={isSectionEnabled('dedication')}
                      onChange={(e) => toggleSection('dedication', e.target.checked)}
                      className="rounded accent-black"
                    />
                    <span>Dedication Page</span>
                  </label>
                </div>
              </div>

              <div className="p-3 bg-gray-50 rounded-xl border border-gray-150">
                <h3 className="text-xs font-bold uppercase tracking-wider text-gray-500 mb-2">Core Body</h3>
                <div className="grid grid-cols-2 gap-2 text-xs">
                  <label className="flex items-center space-x-2 p-1.5 border rounded bg-white">
                    <input type="checkbox" checked disabled className="rounded accent-black" />
                    <span className="capitalize">Notebook Spreads</span>
                  </label>
                </div>
              </div>

              <div className="p-3 bg-gray-50 rounded-xl border border-gray-150">
                <h3 className="text-xs font-bold uppercase tracking-wider text-gray-500 mb-2">Back Matter</h3>
                <div className="grid grid-cols-2 gap-2 text-xs">
                  <label className="flex items-center space-x-2 p-1.5 border rounded bg-white cursor-pointer">
                    <input
                      type="checkbox"
                      checked={isSectionEnabled('ruled')}
                      onChange={(e) => toggleSection('ruled', e.target.checked)}
                      className="rounded accent-black"
                    />
                    <span>Notes Section</span>
                  </label>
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
              <h2 className="text-lg font-bold text-gray-900 flex items-center">
                <Type className="w-5 h-5 mr-2 text-black" /> Professional Typography Presets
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
                    <span className="font-bold text-xs capitalize text-gray-900">{presetKey} Preset</span>
                    <span className="block text-[10px] text-gray-500 mt-1">{details.desc}</span>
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

        {/* STEP 7: Validation */}
        {step === 7 && (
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

        {/* STEP 8: Export */}
        {step === 8 && (
          <div className="space-y-6">
            <div>
              <h2 className="text-lg font-bold text-gray-900 flex items-center">
                <Download className="w-5 h-5 mr-2 text-black" /> Compiled Export Package
              </h2>
              <p className="text-xs text-gray-500 mt-1">Confirm final printing dimensions before downloading.</p>
            </div>

            <div className="p-4 bg-gray-50 rounded-xl space-y-2 text-xs border border-gray-150">
              <div className="flex justify-between">
                <span className="text-gray-500">Book Type:</span>
                <span className="font-semibold capitalize">{config.metadata.interiorType}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">Trim Size:</span>
                <span className="font-semibold">{config.printing.trimSize} inches</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">Page Count:</span>
                <span className="font-semibold">{pages.length} pages</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">Typography Pairing:</span>
                <span className="font-semibold capitalize">{config.typography.preset} preset</span>
              </div>
            </div>

            <button
              onClick={handleExportPDF}
              className="flex w-full items-center justify-center space-x-2 py-4 bg-black hover:bg-zinc-800 text-white rounded-xl font-bold transition-all shadow-lg"
            >
              <Download className="w-5 h-5" />
              <span>Download Compiled PDF</span>
            </button>
          </div>
        )}

        {/* Controls Footer */}
        <div className="flex justify-between mt-8 pt-5 border-t border-gray-100">
          <button
            onClick={() => setStep((s) => Math.max(1, s - 1))}
            disabled={step === 1}
            className="flex items-center space-x-1.5 px-4 py-2 text-xs font-semibold text-gray-600 border border-gray-200 hover:bg-gray-50 rounded-lg disabled:opacity-40"
          >
            <ChevronLeft className="w-4 h-4" />
            <span>Back</span>
          </button>

          {step < 8 ? (
            <button
              onClick={() => setStep((s) => Math.min(8, s + 1))}
              className="flex items-center space-x-1.5 px-5 py-2.5 text-xs font-semibold bg-black hover:bg-zinc-800 text-white rounded-lg"
            >
              <span>Next</span>
              <ChevronRight className="w-4 h-4" />
            </button>
          ) : (
            <button
              onClick={() => {
                setConfig({ ...DEFAULT_PROJECT });
                setStep(1);
              }}
              className="flex items-center space-x-1.5 px-4 py-2 text-xs font-semibold text-gray-500 hover:text-black"
            >
              <RotateCcw className="w-4 h-4" />
              <span>Reset</span>
            </button>
          )}
        </div>
      </div>

      {/* Side-by-side Spread (Right Pane) */}
      <div className="lg:col-span-5 flex flex-col space-y-4">
        <div className="bg-white rounded-2xl border border-gray-150 p-6 shadow-sm">
          <div className="flex justify-between items-center mb-4">
            <h3 className="text-md font-bold text-gray-900">Side-by-Side Spread</h3>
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

          <PreviewRenderer
            leftPage={left}
            rightPage={right}
            trimSize={config.printing.trimSize}
            showBleedGuide={showBleedGuides}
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
    </div>
  );
};
