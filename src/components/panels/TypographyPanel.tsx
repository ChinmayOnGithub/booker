import React from 'react';
import { useBooker } from '../../context/BookerContext';
import { Type, Info, Sparkles } from 'lucide-react';
import { TYPOGRAPHY_PRESETS } from '../../data/defaults';

export const TypographyPanel: React.FC = React.memo(() => {
  const { config, dispatch } = useBooker();

  const handleTypographyPreset = (preset: keyof typeof TYPOGRAPHY_PRESETS) => {
    if (Object.keys(config.pageOverrides).length > 0) {
      const confirmChange = typeof window !== 'undefined' && window.confirm(
        'Warning: Changing the typography preset will apply new fonts globally. This will keep your customized page overrides, but text alignment and width calculations might shift. Do you want to proceed?'
      );
      if (!confirmChange) return;
    }

    dispatch({ type: 'APPLY_TYPOGRAPHY_PRESET', preset });
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-lg font-bold text-gray-900 flex items-center group">
          <Type className="w-5 h-5 mr-2 text-black" /> Professional Typography Presets
          <span title="Vetted typography pairings (Google Fonts) that ensure beautiful readability. Overrides all fonts instantly." aria-label="Typography pairing style presets list">
            <Info className="w-4 h-4 ml-2 text-gray-300 group-hover:text-gray-600 transition-colors" />
          </span>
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
                  fontFamily: `"${details.titleFont}", serif`,
                }}
              >
                {presetKey} Preset
              </span>
              <span
                className="block text-[10px] text-gray-500 mt-1"
                style={{
                  fontFamily: `"${details.bodyFont}", sans-serif`,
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
      
      <div className="flex items-center space-x-3 p-3 bg-gray-50 border border-gray-150 rounded-lg">
        <input
          type="checkbox"
          checked={config.typography.startPageNumberAtBody ?? false}
          onChange={(e) => dispatch({ type: 'UPDATE_NESTED', section: 'typography', updates: { startPageNumberAtBody: e.target.checked } })}
          className="rounded border-gray-300 text-black h-4 w-4 accent-black"
          id="chk-pagenum-body"
        />
        <div>
          <label htmlFor="chk-pagenum-body" className="text-xs font-bold cursor-pointer text-gray-700 block">
            Start Page Numbering at Body Page 1
          </label>
          <span className="text-[10px] text-gray-400 block mt-0.5">
            Suppresses page index count on front matter sections (Standard publishing practice).
          </span>
        </div>
      </div>
    </div>
  );
});

TypographyPanel.displayName = 'TypographyPanel';
