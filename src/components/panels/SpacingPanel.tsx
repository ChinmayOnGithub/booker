import React from 'react';
import { useBooker } from '../../context/BookerContext';
import { Sliders } from 'lucide-react';
import { LineThickness, LineColor } from '../../types/publishing';
import { migratePageOverrides } from '../../utils/layoutEngine';

export const SpacingPanel: React.FC = React.memo(() => {
  const { config, dispatch } = useBooker();

  const handlePatternChange = (val: string) => {
    const newSections = config.sections.map((s) => (s.type === 'body' ? { ...s, template: val } : s));
    dispatch({
      type: 'SET_CONFIG',
      payload: {
        ...config,
        sections: newSections,
        pageOverrides: migratePageOverrides(config, newSections),
      },
    });
  };

  return (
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
            onChange={(e) => handlePatternChange(e.target.value)}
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
            <option value="sketchbook">Sketchbook Frame</option>
            <option value="split">Split Diagram</option>
          </select>
        </div>

        <div>
          <label className="block text-xs font-bold text-gray-700">Line Thickness</label>
          <select
            value={config.theme.lineThickness}
            onChange={(e) => dispatch({ type: 'UPDATE_NESTED', section: 'theme', updates: { lineThickness: e.target.value as LineThickness } })}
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
            onChange={(e) => dispatch({ type: 'UPDATE_NESTED', section: 'theme', updates: { lineColor: e.target.value as LineColor } })}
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
            onChange={(e) => {
              const rawVal = e.target.value;
              if (rawVal === '') {
                dispatch({ type: 'UPDATE_NESTED', section: 'theme', updates: { lineSpacing: 22 } });
              } else {
                const num = Number(rawVal);
                const clamped = Math.max(5, Math.min(150, isNaN(num) ? 22 : num));
                dispatch({ type: 'UPDATE_NESTED', section: 'theme', updates: { lineSpacing: clamped } });
              }
            }}
            className="mt-1 w-full rounded border border-gray-300 p-2 text-xs"
          />
        </div>
      </div>
    </div>
  );
});

SpacingPanel.displayName = 'SpacingPanel';
