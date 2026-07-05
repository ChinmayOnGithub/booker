import React from 'react';
import { useBooker } from '../../context/BookerContext';
import { Printer, Info } from 'lucide-react';
import { TrimSize, PaperType } from '../../types/publishing';

export const TrimPaperPanel: React.FC = React.memo(() => {
  const { config, dispatch } = useBooker();

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-lg font-bold text-gray-900 flex items-center group">
          <Printer className="w-5 h-5 mr-2 text-black" /> Printing Format
          <span title="Defines the physical dimensions of the book. Must exactly match your KDP setup." aria-label="Trim size requirements specifications">
            <Info className="w-4 h-4 ml-2 text-gray-300 group-hover:text-gray-600 transition-colors" />
          </span>
        </h2>
        <p className="text-xs text-gray-500 mt-1">Configure physical dimensions and paper requirements.</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label className="block text-xs font-bold text-gray-700">Trim size (aspect ratio)</label>
          <select
            value={config.printing.trimSize}
            onChange={(e) => dispatch({ type: 'UPDATE_NESTED', section: 'printing', updates: { trimSize: e.target.value as TrimSize } })}
            className="mt-1 w-full rounded border border-gray-300 p-2 text-sm bg-white"
          >
            <option value="5x8">5 x 8 inches</option>
            <option value="5.5x8.5">5.5 x 8.5 inches</option>
            <option value="6x9">6 x 9 inches</option>
            <option value="7x10">7 x 10 inches</option>
            <option value="7.5x9.75">7.5 x 9.75 inches (Composition)</option>
            <option value="8.5x11">8.5 x 11 inches</option>
          </select>
        </div>

        <div>
          <label className="block text-xs font-bold text-gray-700">Paper Type</label>
          <select
            value={config.printing.paperType}
            onChange={(e) => dispatch({ type: 'UPDATE_NESTED', section: 'printing', updates: { paperType: e.target.value as PaperType } })}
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
            onChange={(e) => dispatch({ type: 'UPDATE_NESTED', section: 'printing', updates: { bleed: e.target.value === 'yes' } })}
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
              const rawVal = e.target.value;
              const num = rawVal === '' ? 80 : Number(rawVal);
              const val = Math.max(24, Math.min(828, isNaN(num) ? 80 : num));
              dispatch({ type: 'UPDATE_NESTED', section: 'printing', updates: { pageCount: val } });
              
              const bodySec = config.sections.find((s) => s.type === 'body');
              if (bodySec) {
                const otherPages = config.sections
                  .filter((s) => s.id !== bodySec.id && s.enabled)
                  .reduce((acc, s) => acc + s.repeatCount, 0);
                const bodyRepeat = Math.max(4, val - otherPages);
                dispatch({ type: 'UPDATE_SECTION_REPEAT', typeOrTemplate: bodySec.id, repeatCount: bodyRepeat });
              }
            }}
            className="mt-1 w-full rounded border border-gray-300 p-2 text-sm"
          />
        </div>

        <div className="sm:col-span-2 flex items-center space-x-3 p-2 bg-gray-50 border rounded-lg">
          <input
            type="checkbox"
            checked={config.printing.mirrorMargins}
            onChange={(e) => dispatch({ type: 'UPDATE_NESTED', section: 'printing', updates: { mirrorMargins: e.target.checked } })}
            className="rounded border-gray-300 text-black h-4 w-4 accent-black"
            id="chk-mirror"
          />
          <label htmlFor="chk-mirror" className="text-xs font-semibold cursor-pointer text-gray-700">
            Mirror Margins (Shift spine gutter for spreads)
          </label>
        </div>
      </div>
    </div>
  );
});

TrimPaperPanel.displayName = 'TrimPaperPanel';
