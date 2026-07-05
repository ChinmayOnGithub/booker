import React from 'react';
import { useBooker } from '../../context/BookerContext';
import { BookOpen, Info } from 'lucide-react';
import { BookProject } from '../../types/publishing';

const isValidProject = (obj: unknown): obj is BookProject => {
  if (!obj || typeof obj !== 'object') return false;
  const p = obj as Record<string, unknown>;
  return (
    p.format === 'bookproj' &&
    typeof p.metadata === 'object' && p.metadata !== null &&
    typeof (p.metadata as Record<string, unknown>).title === 'string' &&
    typeof p.printing === 'object' && p.printing !== null &&
    typeof (p.printing as Record<string, unknown>).pageCount === 'number' &&
    typeof (p.printing as Record<string, unknown>).trimSize === 'string' &&
    typeof p.typography === 'object' && p.typography !== null &&
    typeof p.theme === 'object' && p.theme !== null &&
    Array.isArray(p.sections) &&
    (p.sections as unknown[]).every(
      (s) => typeof s === 'object' && s !== null && typeof (s as Record<string, unknown>).id === 'string'
    )
  );
};

export const ProfilePanel: React.FC = React.memo(() => {
  const { config, exportFilename, dispatch } = useBooker();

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

  const handleOpenProject = (event: React.ChangeEvent<HTMLInputElement>) => {
    const fileReader = new FileReader();
    const files = event.target.files;
    if (!files || files.length === 0) return;
    
    fileReader.onload = (e) => {
      try {
        const parsed = JSON.parse(e.target?.result as string);
        if (isValidProject(parsed)) {
          dispatch({ type: 'SET_CONFIG', payload: parsed });
          dispatch({ type: 'SET_PREVIEW_PAGE_INDEX', payload: 0 });
        } else {
          alert('Invalid .bookproj project file structure: missing required metadata or printing settings.');
        }
      } catch {
        alert('Failed to parse the project file. Ensure it is a valid JSON document.');
      }
    };
    fileReader.readAsText(files[0]);
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-start">
        <div>
          <h2 className="text-lg font-bold text-gray-900 flex items-center group">
            <BookOpen className="w-5 h-5 mr-2 text-black" /> Book Type & Category
            <span title="Presets load standard layouts for typical KDP book genres." aria-label="Book genre presets description">
              <Info className="w-4 h-4 ml-2 text-gray-300 group-hover:text-gray-600 transition-colors" />
            </span>
          </h2>
          <p className="text-xs text-gray-500 mt-1">Select your book category and preset structure.</p>
        </div>
        <div className="flex space-x-1">
          <button
            onClick={handleExportBookproj}
            className="text-[10px] px-2 py-1 bg-white border border-gray-200 rounded hover:bg-gray-50 font-semibold cursor-pointer shadow-sm"
          >
            Save
          </button>
          <label className="text-[10px] px-2 py-1 bg-white border border-gray-200 rounded hover:bg-gray-50 font-semibold cursor-pointer shadow-sm">
            Open
            <input type="file" accept=".bookproj" onChange={handleOpenProject} className="hidden" />
          </label>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <button
          onClick={() => dispatch({ type: 'APPLY_PRESET', preset: 'notebook' })}
          className={`p-3 rounded-lg border text-xs font-semibold text-center transition-all ${
            config.metadata.interiorType === 'notebook' && config.printing.trimSize !== '7.5x9.75'
              ? 'border-black bg-black text-white'
              : 'border-gray-200 hover:bg-gray-50'
          }`}
        >
          Standard Notebook
        </button>
        <button
          onClick={() => dispatch({ type: 'APPLY_PRESET', preset: 'composition' })}
          className={`p-3 rounded-lg border text-xs font-semibold text-center transition-all ${
            config.printing.trimSize === '7.5x9.75'
              ? 'border-black bg-black text-white'
              : 'border-gray-200 hover:bg-gray-50'
          }`}
        >
          Composition Book (7.5″ x 9.75″)
        </button>
        <button
          onClick={() => dispatch({ type: 'APPLY_PRESET', preset: 'planner' })}
          className={`p-3 rounded-lg border text-xs font-semibold text-center transition-all ${
            config.metadata.interiorType === 'planner'
              ? 'border-black bg-black text-white'
              : 'border-gray-200 hover:bg-gray-50'
          }`}
        >
          Task Planner
        </button>
        <button
          onClick={() => dispatch({ type: 'APPLY_PRESET', preset: 'chess' })}
          className={`p-3 rounded-lg border text-xs font-semibold text-center transition-all ${
            config.metadata.interiorType === 'logbook'
              ? 'border-black bg-black text-white'
              : 'border-gray-200 hover:bg-gray-50'
          }`}
        >
          Chess Logbook
        </button>
        <button
          onClick={() => dispatch({ type: 'APPLY_PRESET', preset: 'sys-design' })}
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
  );
});

ProfilePanel.displayName = 'ProfilePanel';
