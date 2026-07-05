import React from 'react';
import { useBooker } from '../../context/BookerContext';
import { FileText } from 'lucide-react';

export const TitlePagePanel: React.FC = React.memo(() => {
  const { config, dispatch } = useBooker();

  const isSectionEnabled = (template: string) => {
    return config.sections.some((s) => s.template === template && s.enabled);
  };

  return (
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
                onChange={(e) => dispatch({ type: 'UPDATE_NESTED', section: 'metadata', updates: { title: e.target.value } })}
                className="w-full text-xs p-1.5 border rounded bg-white"
              />
            </div>
            <div>
              <label className="text-[10px] font-bold text-gray-500">Subtitle</label>
              <input
                type="text"
                value={config.metadata.subtitle}
                onChange={(e) => dispatch({ type: 'UPDATE_NESTED', section: 'metadata', updates: { subtitle: e.target.value } })}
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
                onChange={(e) => dispatch({ type: 'UPDATE_NESTED', section: 'metadata', updates: { publisher: e.target.value } })}
                className="w-full text-xs p-1.5 border rounded bg-white"
              />
            </div>
          </div>
        )}

        {isSectionEnabled('dedication') && (
          <div className="p-3 bg-gray-50 rounded-xl border space-y-2">
            <h3 className="text-xs font-bold uppercase tracking-wider text-gray-500">Dedication Page Content</h3>
            <div>
              <label className="text-[10px] font-bold text-gray-500">Dedication Text</label>
              <textarea
                value={
                  (config.sections.find(s => s.template === 'dedication')?.settings.dedicationText as string) || ''
                }
                onChange={(e) => {
                  dispatch({
                    type: 'SET_CONFIG',
                    payload: {
                      ...config,
                      sections: config.sections.map(s =>
                        s.template === 'dedication'
                          ? { ...s, settings: { ...s.settings, dedicationText: e.target.value } }
                          : s
                      ),
                    },
                  });
                }}
                placeholder='"Dedicated to the pursuit of curiosity."'
                className="w-full text-xs p-1.5 border rounded bg-white resize-none"
                rows={3}
                maxLength={300}
                aria-label="Dedication page text"
              />
              <span className="text-[9px] text-gray-400 mt-0.5 block">Leave blank for default text.</span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
});

TitlePagePanel.displayName = 'TitlePagePanel';
