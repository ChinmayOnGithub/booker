import React from 'react';
import { useBooker } from '../../context/BookerContext';
import { useBookCompiler } from '../../hooks/useBookCompiler';
import { FileText, Info } from 'lucide-react';

export const SectionsPanel: React.FC = React.memo(() => {
  const { config, draggedIndex, dispatch } = useBooker();
  const { pages } = useBookCompiler();

  const isSectionEnabled = (template: string) => {
    return config.sections.some((s) => s.template === template && s.enabled);
  };

  const toggleSection = (template: string, enabled: boolean) => {
    if (!enabled) {
      const targetSection = config.sections.find((s) => s.template === template);
      if (targetSection) {
        const hasOverrides = pages.some(
          (p) => p.sectionId === targetSection.id && config.pageOverrides[p.pageIndex] !== undefined
        );
        if (hasOverrides) {
          const confirmDisable = typeof window !== 'undefined' && window.confirm(
            `Warning: Disabling the "${targetSection.name}" section will permanently delete all customized page overrides within it. Do you want to proceed?`
          );
          if (!confirmDisable) return;
        }
      }
    }
    dispatch({ type: 'TOGGLE_SECTION', template, enabled });
  };

  const handleDragStart = (index: number) => {
    dispatch({ type: 'SET_DRAGGED_INDEX', payload: index });
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
  };

  const handleDrop = (index: number) => {
    dispatch({ type: 'DROP_SECTION', index });
  };

  const moveSection = (index: number, direction: 'up' | 'down') => {
    dispatch({ type: 'MOVE_SECTION', index, direction });
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-lg font-bold text-gray-900 flex items-center group">
          <FileText className="w-5 h-5 mr-2 text-black" /> Standard Sections
          <span title="Toggle common front-matter and back-matter pages. Uncheck to skip." aria-label="Book structure standard sections selector">
            <Info className="w-4 h-4 ml-2 text-gray-300 group-hover:text-gray-600 transition-colors" />
          </span>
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
                  onClick={() => dispatch({ type: 'SET_STEP', payload: 4 })}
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
                  onClick={() => dispatch({ type: 'SET_STEP', payload: 4 })}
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
                  onClick={() => dispatch({ type: 'SET_STEP', payload: 4 })}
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
                  onClick={() => dispatch({ type: 'SET_STEP', payload: 4 })}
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
                onClick={() => dispatch({ type: 'SET_STEP', payload: 6 })}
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
                  onClick={() => dispatch({ type: 'SET_STEP', payload: 4 })}
                  className="text-[9px] bg-black hover:bg-zinc-800 text-white px-1.5 py-0.5 rounded cursor-pointer"
                >
                  Edit
                </button>
              )}
            </div>
          </div>
        </div>

        <div className="p-3 bg-zinc-50 rounded-xl border border-zinc-200">
          <h3 className="text-xs font-bold uppercase tracking-wider text-gray-500 mb-2">Arrange Compilation Order</h3>
          <p className="text-[10px] text-gray-400 mb-3">
            Drag and drop sections or use the arrows to set their compilation order in the final book.
          </p>
          <div className="space-y-1.5">
            {config.sections.map((sec, idx) => (
              <div
                key={sec.id}
                draggable
                onDragStart={() => handleDragStart(idx)}
                onDragOver={handleDragOver}
                onDrop={() => handleDrop(idx)}
                className={`flex items-center justify-between p-2 border rounded bg-white text-xs shadow-sm transition-all cursor-move select-none ${
                  !sec.enabled ? 'opacity-40 border-dashed border-gray-200 bg-gray-50' : 'border-zinc-200 hover:border-black'
                } ${draggedIndex === idx ? 'bg-zinc-100 ring-2 ring-black scale-95 border-solid' : ''}`}
              >
                <div className="flex items-center space-x-2">
                  <div className="flex flex-col space-y-0.5 text-gray-300">
                    <span className="text-[7px]">⚎</span>
                  </div>
                  <span className="font-semibold text-zinc-800">
                    {idx + 1}. {sec.name}
                  </span>
                  <span className="text-[9px] px-1 bg-gray-100 rounded text-gray-500 font-mono">
                    {sec.template}
                  </span>
                </div>
                <div className="flex items-center space-x-1">
                  <button
                    type="button"
                    onClick={() => moveSection(idx, 'up')}
                    disabled={idx === 0}
                    className="px-1.5 py-1 border rounded hover:bg-gray-100 disabled:opacity-30 disabled:cursor-not-allowed font-bold"
                    title="Move up"
                  >
                    ▲
                  </button>
                  <button
                    type="button"
                    onClick={() => moveSection(idx, 'down')}
                    disabled={idx === config.sections.length - 1}
                    className="px-1.5 py-1 border rounded hover:bg-gray-100 disabled:opacity-30 disabled:cursor-not-allowed font-bold"
                    title="Move down"
                  >
                    ▼
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const clone = { ...sec, id: `sec-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`, name: `${sec.name} (Copy)` };
                      dispatch({
                        type: 'SET_CONFIG',
                        payload: {
                          ...config,
                          sections: [...config.sections.slice(0, idx + 1), clone, ...config.sections.slice(idx + 1)],
                        },
                      });
                    }}
                    className="px-1.5 py-1 border rounded hover:bg-gray-100 text-[9px] font-bold"
                    title="Duplicate section"
                    aria-label={`Duplicate ${sec.name} section`}
                  >
                    ⧉
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
});

SectionsPanel.displayName = 'SectionsPanel';
