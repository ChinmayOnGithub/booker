import React from 'react';
import { useBooker } from '../../context/BookerContext';
import { useBookCompiler } from '../../hooks/useBookCompiler';
import { FileText } from 'lucide-react';
import { PageStyle } from '../../types/publishing';

export const OverridesPanel: React.FC = React.memo(() => {
  const { config, selectedOverridePageIndex, previewPageIndex, dispatch } = useBooker();
  const { pages } = useBookCompiler();

  const handlePageOverrideChange = (updates: any) => {
    dispatch({ type: 'UPDATE_PAGE_OVERRIDE', pageIndex: selectedOverridePageIndex, updates });
  };

  const handleSyncPreview = () => {
    const curIdx = Math.max(1, Math.min(pages.length, previewPageIndex + 1));
    dispatch({ type: 'SET_SELECTED_OVERRIDE_PAGE_INDEX', payload: curIdx });
  };

  const currentPageOverride = config.pageOverrides[selectedOverridePageIndex] || {};

  return (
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
          <div className="space-y-1.5">
            <label className="block text-[10px] font-bold text-gray-500">Customized Page Number</label>
            <div className="flex items-center space-x-2">
              <button
                type="button"
                onClick={() => dispatch({ type: 'SET_SELECTED_OVERRIDE_PAGE_INDEX', payload: Math.max(1, selectedOverridePageIndex - 1) })}
                disabled={selectedOverridePageIndex <= 1}
                className="px-2.5 py-2 border border-gray-200 rounded-lg hover:bg-gray-100 disabled:opacity-30 disabled:cursor-not-allowed text-sm font-semibold transition-colors bg-white"
                title="Previous page"
              >
                &larr;
              </button>
              <input
                type="number"
                min={1}
                max={pages.length}
                value={selectedOverridePageIndex}
                onChange={(e) => {
                  const val = Math.max(1, Math.min(pages.length, Number(e.target.value) || 1));
                  dispatch({ type: 'SET_SELECTED_OVERRIDE_PAGE_INDEX', payload: val });
                }}
                className="w-20 text-center px-3 py-2 border rounded-lg text-sm bg-white"
              />
              <span className="text-xs text-gray-400">/ {pages.length} pages</span>
              <button
                type="button"
                onClick={() => dispatch({ type: 'SET_SELECTED_OVERRIDE_PAGE_INDEX', payload: Math.min(pages.length, selectedOverridePageIndex + 1) })}
                disabled={selectedOverridePageIndex >= pages.length}
                className="px-2.5 py-2 border border-gray-200 rounded-lg hover:bg-gray-100 disabled:opacity-30 disabled:cursor-not-allowed text-sm font-semibold transition-colors bg-white"
                title="Next page"
              >
                &rarr;
              </button>
              <button
                type="button"
                onClick={handleSyncPreview}
                className="px-3 py-2 border border-gray-200 rounded-lg hover:bg-gray-100 text-xs font-semibold transition-colors bg-white text-zinc-600 cursor-pointer ml-auto"
              >
                Sync Preview
              </button>
            </div>
            <p className="text-[10px] text-gray-400 mt-1">
              Currently editing: <strong className="text-gray-600">Page {selectedOverridePageIndex}</strong> ({pages[selectedOverridePageIndex - 1]?.isFrontMatter ? 'Front Matter' : pages[selectedOverridePageIndex - 1]?.isBackMatter ? 'Back Matter' : 'Body Page'})
            </p>
          </div>

          <div className="flex items-center space-x-2 p-1">
            <input
              type="checkbox"
              id="overrideIsBlank"
              checked={currentPageOverride.isBlank || false}
              onChange={(e) => handlePageOverrideChange({ isBlank: e.target.checked || undefined })}
              className="rounded accent-black"
            />
            <label htmlFor="overrideIsBlank" className="text-xs font-semibold text-gray-700 cursor-pointer">
              Make Page Blank
            </label>
          </div>

          {!currentPageOverride.isBlank && (
            <>
              <div>
                <label className="block text-[10px] font-bold text-gray-500">Page Style Override</label>
                <select
                  value={currentPageOverride.pageStyle || ''}
                  onChange={(e) => handlePageOverrideChange({ pageStyle: (e.target.value as PageStyle) || undefined })}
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
                  <option value="sketchbook">Sketchbook Frame</option>
                  <option value="checklist">Checklist staves</option>
                </select>
              </div>

              <div>
                <label className="block text-[10px] font-bold text-gray-500">Custom Line/Grid Spacing (pt)</label>
                <input
                  type="number"
                  min="10"
                  max="100"
                  value={currentPageOverride.customSpacing || ''}
                  onChange={(e) => {
                    const rawVal = e.target.value;
                    if (rawVal === '') {
                      handlePageOverrideChange({ customSpacing: undefined });
                    } else {
                      const num = Number(rawVal);
                      const clamped = Math.max(5, Math.min(150, isNaN(num) ? 22 : num));
                      handlePageOverrideChange({ customSpacing: clamped });
                    }
                  }}
                  placeholder="e.g. 22"
                  className="mt-1 w-full text-xs p-2 border rounded bg-white"
                />
              </div>

              <div>
                <label className="block text-[10px] font-bold text-gray-500">Custom Page Header</label>
                <input
                  type="text"
                  maxLength={64}
                  value={currentPageOverride.customHeader || ''}
                  onChange={(e) => handlePageOverrideChange({ customHeader: e.target.value || undefined })}
                  placeholder="(Use book title)"
                  className="mt-1 w-full text-xs p-2 border rounded bg-white"
                />
                <span className="text-[9px] text-gray-400 block mt-0.5">
                  {(currentPageOverride.customHeader || '').length}/64 characters
                </span>
              </div>

              <div>
                <label className="block text-[10px] font-bold text-gray-500">Header Alignment</label>
                <select
                  value={currentPageOverride.headerAlign || ''}
                  onChange={(e) => handlePageOverrideChange({ headerAlign: (e.target.value as 'left' | 'center' | 'right') || undefined })}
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
                  maxLength={64}
                  value={currentPageOverride.customFooter || ''}
                  onChange={(e) => handlePageOverrideChange({ customFooter: e.target.value || undefined })}
                  placeholder="(e.g. Chapter One notes)"
                  className="mt-1 w-full text-xs p-2 border rounded bg-white"
                />
                <span className="text-[9px] text-gray-400 block mt-0.5">
                  {(currentPageOverride.customFooter || '').length}/64 characters
                </span>
              </div>

              <div>
                <label className="block text-[10px] font-bold text-gray-500">Footer Alignment</label>
                <select
                  value={currentPageOverride.footerAlign || ''}
                  onChange={(e) => handlePageOverrideChange({ footerAlign: (e.target.value as 'left' | 'center' | 'right') || undefined })}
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
  );
});

OverridesPanel.displayName = 'OverridesPanel';
