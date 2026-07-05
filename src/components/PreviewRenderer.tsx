import React from 'react';
import { PageDefinition, TrimSize, PUBLISHING_TRIM_SIZES, VisualElement, PrintingConfig } from '../types/publishing';
import { PUBLISHING_TOKENS } from '../types/tokens';

/** Round to 2 decimal places to prevent sub-pixel drift (Task 28) */
const round2 = (n: number): number => Math.round(n * 100) / 100;

interface PreviewRendererProps {
  leftPage: PageDefinition | null;
  rightPage: PageDefinition | null;
  printing: PrintingConfig;
  showBleedGuide: boolean;
  zoom?: number;
  onElementClick?: (el: VisualElement, pageIndex: number, clientRect: DOMRect) => void;
  onPageClick?: (pageIndex: number) => void;
}

export const PreviewRenderer = React.memo<PreviewRendererProps>(({
  leftPage,
  rightPage,
  printing,
  showBleedGuide,
  zoom = 1,
  onElementClick,
  onPageClick,
}) => {
  const trimDetails = PUBLISHING_TRIM_SIZES[printing.trimSize];
  let widthPt = trimDetails.widthPt;
  let heightPt = trimDetails.heightPt;
  
  if (printing.bleed) {
    widthPt += 9;
    heightPt += 18;
  }

  const aspectRatio = `${widthPt} / ${heightPt}`;

  const renderSinglePage = (page: PageDefinition | null, isLeft: boolean) => {
    if (!page) {
      return (
        <div
          className="flex-1 bg-gray-100 border border-dashed border-gray-300 flex items-center justify-center text-xs text-gray-400 select-none"
          style={{ aspectRatio }}
        >
          [ End of Book ]
        </div>
      );
    }

    const margins = printing.marginType === 'automatic'
      ? trimDetails.defaultMargins
      : printing.customMargins;

    let leftMargin = printing.mirrorMargins ? (page.isRightPage ? margins.inner : margins.outer) : margins.inner;
    let rightMargin = printing.mirrorMargins ? (page.isRightPage ? margins.outer : margins.inner) : margins.outer;
    let topMargin = margins.top;
    let bottomMargin = margins.bottom;

    if (printing.bleed) {
      topMargin += 9;
      bottomMargin += 9;
      if (page.isRightPage) {
        rightMargin += 9;
      } else {
        leftMargin += 9;
      }
    }

    const pctLeft = (leftMargin / widthPt) * 100;
    const pctRight = (rightMargin / widthPt) * 100;
    const pctTop = (topMargin / heightPt) * 100;
    const pctBottom = (bottomMargin / heightPt) * 100;

    return (
      <div
        onClick={() => onPageClick?.(page.pageIndex)}
        className="relative flex-1 bg-white border border-gray-300 shadow-lg overflow-hidden text-black transition-all cursor-pointer hover:border-zinc-800 hover:shadow-xl"
        style={{ aspectRatio }}
      >
        {/* Margin Guide Overlays */}
        {showBleedGuide && (
          <div className="absolute inset-0 pointer-events-none z-10 flex flex-col">
            {/* Top Bleed Zone */}
            <div className="w-full bg-red-400/20 relative" style={{ height: `${pctTop}%` }}>
              <span className="absolute top-1 left-2 text-[6px] font-bold text-red-600/70 uppercase tracking-widest">Out of Live / Bleed Area</span>
            </div>
            
            <div className="flex-1 flex w-full">
              {/* Left Bleed Zone */}
              <div className="h-full bg-red-400/20 relative" style={{ width: `${pctLeft}%` }}>
                {page.isRightPage === false && (
                   <span className="absolute bottom-2 left-2 text-[6px] font-bold text-red-600/70 uppercase tracking-widest origin-bottom-left -rotate-90">Trim Edge</span>
                )}
              </div>
              
              {/* Safe Live Area (Transparent with Dashed Border) */}
              <div className="flex-1 border border-dashed border-red-500 relative">
                 <span className="absolute bottom-1 right-2 text-[6px] font-bold text-red-500/50 uppercase tracking-widest">Safe Live Area</span>
              </div>
              
              {/* Right Bleed Zone */}
              <div className="h-full bg-red-400/20 relative" style={{ width: `${pctRight}%` }}>
                 {page.isRightPage === true && (
                   <span className="absolute bottom-2 right-2 text-[6px] font-bold text-red-600/70 uppercase tracking-widest origin-bottom-right rotate-90">Trim Edge</span>
                )}
              </div>
            </div>
            
            {/* Bottom Bleed Zone */}
            <div className="w-full bg-red-400/20" style={{ height: `${pctBottom}%` }} />
          </div>
        )}

        {/* SVG Drawing Layer */}
        <svg
          viewBox={`0 0 ${widthPt} ${heightPt}`}
          className="absolute inset-0 w-full h-full select-none"
        >
          {page.isBlank ? (
            <text
              x={widthPt / 2}
              y={heightPt / 2}
              textAnchor="middle"
              className="fill-gray-300 text-[10px] font-sans italic"
            >
              [ Blank Page ]
            </text>
          ) : (
            page.elements.map((el, idx) => renderSvgElement(el, idx, page.pageIndex, onElementClick, onPageClick))
          )}
        </svg>

        {/* Spine Gutter highlight tag for the developer/user */}
        <div
          className={`absolute top-0 bottom-0 w-1 bg-gray-50 opacity-40 pointer-events-none ${
            isLeft ? 'right-0 border-l border-gray-200' : 'left-0 border-r border-gray-200'
          }`}
        />
      </div>
    );
  };

  return (
    <div className="flex flex-col items-center w-full overflow-auto max-h-[70vh] custom-scrollbar p-2">
      {/* Side-by-side Spread Container */}
      <div 
        className="flex space-x-2 bg-gray-50 p-4 rounded-xl border border-gray-200 shadow-inner transition-all duration-100 ease-out"
        style={{
          width: `${zoom * 100}%`,
          minWidth: '100%',
        }}
      >
        {renderSinglePage(leftPage, true)}
        {renderSinglePage(rightPage, false)}
      </div>

      <div className="mt-3 text-xs text-gray-400 italic flex justify-between w-full">
        <span>
          Spreads: Page {leftPage?.pageIndex || 'N/A'} (Left) &middot; Page {rightPage?.pageIndex || 'N/A'} (Right)
        </span>
        {showBleedGuide && <span>Red guidelines show print safe-zones</span>}
      </div>
    </div>
  );
});

function renderSvgElement(
  el: VisualElement,
  key: number,
  pageIndex: number,
  onElementClick?: (el: VisualElement, pageIndex: number, clientRect: DOMRect) => void,
  onPageClick?: (pageIndex: number) => void
) {
  const linkPageNumber = el.type === 'text' ? el.linkPageNumber : undefined;

  const clickHandler = linkPageNumber
    ? (e: React.MouseEvent) => {
        e.preventDefault();
        e.stopPropagation();
        onPageClick?.(linkPageNumber - 1);
      }
    : el.context
    ? (e: React.MouseEvent) => {
        e.preventDefault();
        e.stopPropagation();
        onElementClick?.(el, pageIndex, e.currentTarget.getBoundingClientRect());
      }
    : undefined;

  const interactiveProps = clickHandler ? {
    onClick: clickHandler,
    className: `cursor-pointer hover:opacity-60 transition-all duration-150 ${
      linkPageNumber
        ? 'hover:stroke-blue-600 hover:fill-blue-600 underline'
        : 'hover:stroke-amber-600 hover:fill-amber-600'
    }`,
  } : {};

  switch (el.type) {
    case 'text': {
      const fontStyle = el.italic ? 'italic' : 'normal';
      const fontWeight = el.bold ? 'bold' : 'normal';
      const variant = el.smallCaps ? 'small-caps' : 'normal';

      const alignMap = {
        left: 'start',
        center: 'middle',
        right: 'end',
        justify: 'start',
      };

      // Map beautiful fonts to basic web-safe fonts in the preview
      let resolvedFont = 'Helvetica, Arial, sans-serif';
      if (['EB Garamond', 'Cormorant Garamond', 'Libre Baskerville', 'Source Serif 4', 'Crimson Pro', 'Lora', 'Georgia'].includes(el.font)) {
        resolvedFont = '"Times New Roman", Times, serif';
      }

      return (
        <text
          key={key}
          x={el.x}
          y={el.y}
          textAnchor={alignMap[el.align || 'left'] as "start" | "middle" | "end"}
          style={{
            fontFamily: resolvedFont,
            fontSize: el.size,
            fontStyle,
            fontWeight,
            fontVariant: variant,
            textDecoration: el.underline && el.strikethrough
              ? 'underline line-through'
              : el.underline
              ? 'underline'
              : el.strikethrough
              ? 'line-through'
              : 'none',
            fill: el.color || '#000000',
          }}
          {...interactiveProps}
        >
          {el.text.split('\n').map((line, lineIdx) => (
            <tspan
              key={lineIdx}
              x={el.x}
              dy={lineIdx === 0 ? 0 : '1.2em'}
            >
              {line}
            </tspan>
          ))}
        </text>
      );
    }

    case 'line':
      return (
        <line
          key={key}
          x1={el.x1}
          y1={el.y1}
          x2={el.x2}
          y2={el.y2}
          stroke={el.color}
          strokeWidth={el.thickness}
          {...interactiveProps}
        />
      );

    case 'rect':
      return (
        <rect
          key={key}
          x={el.x}
          y={el.y}
          width={el.w}
          height={el.h}
          stroke={el.color}
          strokeWidth={el.thickness || 1}
          fill={el.fill ? el.color : 'transparent'}
          {...interactiveProps}
        />
      );

    case 'circle':
      return (
        <circle
          key={key}
          cx={el.x}
          cy={el.y}
          r={el.r}
          stroke={el.color}
          fill={el.fill ? el.color : 'transparent'}
          {...interactiveProps}
        />
      );

    case 'pattern':
      return (
        <g key={key} {...interactiveProps}>
          {renderSvgPattern(el, key)}
        </g>
      );

    case 'qr':
      return (
        <g key={key} transform={`translate(${el.x}, ${el.y})`} {...interactiveProps}>
          <rect x={0} y={0} width={el.size} height={el.size} stroke="#000000" fill="#ffffff" strokeWidth="1.5" />
          <rect x={0} y={0} width={el.size * 0.25} height={el.size * 0.25} stroke="#000000" fill="none" strokeWidth="1" />
          <rect x={el.size * 0.75} y={0} width={el.size * 0.25} height={el.size * 0.25} stroke="#000000" fill="none" strokeWidth="1" />
          <rect x={0} y={el.size * 0.75} width={el.size * 0.25} height={el.size * 0.25} stroke="#000000" fill="none" strokeWidth="1" />
          <rect x={el.size * 0.4} y={el.size * 0.4} width={el.size * 0.2} height={el.size * 0.2} fill="#000000" />
        </g>
      );

    default:
      return null;
  }
}

function renderSvgPattern(el: VisualElement & { type: 'pattern' }, key: number) {
  const { x, y, w, h, spacing, thickness, color, dotSize, dotOpacity } = el;
  if (spacing <= 0) return null;

  switch (el.style) {
    case 'blank':
      return null;

    case 'sketchbook': {
      return (
        <g key={key}>
          <rect
            x={x}
            y={y}
            width={w}
            height={h}
            stroke={color}
            strokeWidth={thickness}
            fill="none"
          />
          <rect
            x={x + 3}
            y={y + 3}
            width={w - 6}
            height={h - 6}
            stroke={color}
            strokeWidth={thickness}
            fill="none"
          />
        </g>
      );
    }

    case 'ruled':
    case 'college-ruled':
    case 'wide-ruled': {
      const lines = [];
      let currY = round2(y + spacing);
      while (currY <= round2(y + h)) {
        lines.push(
          <line
            key={`l-${currY}`}
            x1={round2(x)}
            y1={currY}
            x2={round2(x + w)}
            y2={currY}
            stroke={color}
            strokeWidth={thickness}
          />
        );
        currY = round2(currY + spacing);
      }
      return <g key={key}>{lines}</g>;
    }

    case 'dot-grid': {
      const dots = [];
      const r = dotSize || 0.75;
      const opacity = dotOpacity !== undefined ? dotOpacity / 100 : 1;
      for (let currX = round2(x); currX <= round2(x + w); currX = round2(currX + spacing)) {
        for (let currY = round2(y); currY <= round2(y + h); currY = round2(currY + spacing)) {
          dots.push(
            <circle
              key={`d-${currX}-${currY}`}
              cx={currX}
              cy={currY}
              r={r}
              fill={color}
              opacity={opacity}
            />
          );
        }
      }
      return <g key={key}>{dots}</g>;
    }

    case 'graph':
    case 'engineering-grid': {
      const grid = [];
      for (let currX = round2(x); currX <= round2(x + w); currX = round2(currX + spacing)) {
        grid.push(<line key={`v-${currX}`} x1={currX} y1={round2(y)} x2={currX} y2={round2(y + h)} stroke={color} strokeWidth={thickness} />);
      }
      for (let currY = round2(y); currY <= round2(y + h); currY = round2(currY + spacing)) {
        grid.push(<line key={`h-${currY}`} x1={round2(x)} y1={currY} x2={round2(x + w)} y2={currY} stroke={color} strokeWidth={thickness} />);
      }
      return <g key={key}>{grid}</g>;
    }

    case 'checklist': {
      const items = [];
      let currY = round2(y + spacing);
      while (currY <= round2(y + h)) {
        items.push(
          <g key={`c-${currY}`}>
            <rect x={round2(x)} y={round2(currY - 8)} width={8} height={8} stroke={color} strokeWidth={thickness} fill="none" />
            <line x1={round2(x + 15)} y1={currY} x2={round2(x + w)} y2={currY} stroke={color} strokeWidth={thickness} />
          </g>
        );
        currY = round2(currY + spacing);
      }
      return <g key={key}>{items}</g>;
    }

    case 'cornell': {
      const leftColW = w * 0.28;
      const bottomRowH = h * 0.2;
      const mainColX = x + leftColW;
      const bodyBottomY = y + h - bottomRowH;
      const lines = [];

      let currY = y + 25;
      while (currY <= bodyBottomY - 10) {
        lines.push(<line key={`n-${currY}`} x1={mainColX + 8} y1={currY} x2={x + w} y2={currY} stroke={color} strokeWidth={thickness} />);
        currY += spacing;
      }

      currY = bodyBottomY + 25;
      while (currY <= y + h) {
        lines.push(<line key={`s-${currY}`} x1={x} y1={currY} x2={x + w} y2={currY} stroke={color} strokeWidth={thickness} />);
        currY += spacing;
      }

      return (
        <g key={key}>
          <line x1={mainColX} y1={y} x2={mainColX} y2={bodyBottomY} stroke={color} strokeWidth={thickness} />
          <line x1={x} y1={bodyBottomY} x2={x + w} y2={bodyBottomY} stroke={color} strokeWidth={thickness} />
          <text x={x + 5} y={y + 10} fontSize="8" fontWeight="bold" fill="#666666">CUES</text>
          <text x={mainColX + 8} y={y + 10} fontSize="8" fontWeight="bold" fill="#666666">NOTES</text>
          <text x={x + 5} y={bodyBottomY + 12} fontSize="8" fontWeight="bold" fill="#666666">SUMMARY</text>
          {lines}
        </g>
      );
    }

    case 'hex-grid': {
      const size = spacing * 0.6;
      const wHex = size * Math.sqrt(3);
      const hHex = size * 2;
      const hexes = [];
      let k = 0;
      for (let currY = y; currY < y + h; currY += hHex * 0.75) {
        const offset = Math.round(currY / (hHex * 0.75)) % 2 === 0 ? 0 : wHex / 2;
        for (let currX = x - offset; currX < x + w + wHex; currX += wHex) {
          const points = [];
          for (let i = 0; i < 6; i++) {
            const angle = (Math.PI / 3) * i;
            points.push(`${currX + size * Math.cos(angle)},${currY + size * Math.sin(angle)}`);
          }
          hexes.push(
            <polygon
              key={`h-${k++}`}
              points={points.join(' ')}
              stroke={color}
              strokeWidth={thickness * 0.7}
              fill="none"
            />
          );
        }
      }
      return <g key={key}>{hexes}</g>;
    }

    case 'storyboard': {
      const frameW = w * 0.46;
      const frameH = h * 0.24;
      const cols = [x, x + w * 0.54];
      const rows = [y + 10, y + h * 0.35, y + h * 0.68];
      const elements = [];

      for (let r = 0; r < 3; r++) {
        for (let c = 0; c < 2; c++) {
          const fx = cols[c];
          const fy = rows[r];

          elements.push(
            <g key={`sb-${r}-${c}`}>
              <rect x={fx} y={fy} width={frameW} height={frameH} stroke={color} strokeWidth={thickness} fill="none" />
              <text x={fx + 3} y={fy - 3} fontSize="7" fill="#666666">Frame {r * 2 + c + 1}</text>
              <line x1={fx} y1={fy + frameH + 10} x2={fx + frameW} y2={fy + frameH + 10} stroke={color} strokeWidth={thickness} />
              <line x1={fx} y1={fy + frameH + 20} x2={fx + frameW} y2={fy + frameH + 20} stroke={color} strokeWidth={thickness} />
            </g>
          );
        }
      }
      return <g key={key}>{elements}</g>;
    }

    case 'ledger': {
      const col1 = x + w * 0.12;
      const col2 = col1 + w * 0.55;
      const col3 = col2 + w * 0.165;
      const lines = [];

      let currY = y + 32;
      while (currY <= y + h) {
        lines.push(<line key={`lg-${currY}`} x1={x} y1={currY} x2={x + w} y2={currY} stroke={color} strokeWidth={thickness} />);
        currY += spacing;
      }

      return (
        <g key={key}>
          <line x1={col1} y1={y} x2={col1} y2={y + h} stroke={color} strokeWidth={thickness} />
          <line x1={col2} y1={y} x2={col2} y2={y + h} stroke={color} strokeWidth={thickness} />
          <line x1={col3} y1={y} x2={col3} y2={y + h} stroke={color} strokeWidth={thickness} />
          
          <line x1={x} y1={y + 15} x2={x + w} y2={y + 15} stroke={color} strokeWidth={thickness} />
          <line x1={x} y1={y + 17} x2={x + w} y2={y + 17} stroke={color} strokeWidth={thickness} />

          <text x={x + 5} y={y + 10} fontSize="8" fontWeight="bold" fill={color}>DATE</text>
          <text x={col1 + 8} y={y + 10} fontSize="8" fontWeight="bold" fill={color}>DESCRIPTION</text>
          <text x={col2 + 5} y={y + 10} fontSize="8" fontWeight="bold" fill={color}>DEBIT</text>
          <text x={col3 + 5} y={y + 10} fontSize="8" fontWeight="bold" fill={color}>CREDIT</text>
          {lines}
        </g>
      );
    }

    case 'music-sheet': {
      const staveSpacing = 40;
      let currStaveY = y + 15;
      const staves = [];
      let keyCounter = 0;
      while (currStaveY <= y + h - staveSpacing) {
        for (let i = 0; i < 5; i++) {
          const ly = currStaveY + i * 5;
          staves.push(<line key={`m-${keyCounter++}`} x1={x} y1={ly} x2={x + w} y2={ly} stroke={color} strokeWidth={thickness} />);
        }
        currStaveY += staveSpacing + 20;
      }
      return <g key={key}>{staves}</g>;
    }

    case 'calligraphy': {
      let currY = y + 20;
      const guides = [];
      let keyCounter = 0;
      while (currY <= y + h - 30) {
        guides.push(<line key={`cg-t-${keyCounter++}`} x1={x} y1={currY} x2={x + w} y2={currY} stroke={color} strokeWidth={thickness * 0.7} />);
        guides.push(<line key={`cg-m-${keyCounter++}`} x1={x} y1={currY + 6} x2={x + w} y2={currY + 6} stroke={color} strokeWidth={thickness * 0.4} />);
        guides.push(<line key={`cg-b-${keyCounter++}`} x1={x} y1={currY + 14} x2={x + w} y2={currY + 14} stroke={color} strokeWidth={thickness * 0.7} />);

        const slantXStep = 24;
        for (let sx = x; sx <= x + w; sx += slantXStep) {
          guides.push(<line key={`cg-s-${keyCounter++}`} x1={sx} y1={currY + 14} x2={sx + 8} y2={currY} stroke={color} strokeWidth={thickness * 0.25} />);
        }
        currY += spacing + 12;
      }
      return <g key={key}>{guides}</g>;
    }

    case 'chess': {
      const colWidth = w * 0.25;
      const boardSize = Math.min(w * 0.45, h - 10);
      const boardX = x + w - boardSize;
      const boardY = y + (h - boardSize) / 2;
      const sqSize = boardSize / 8;
      const chessboard = [];

      for (let row = 0; row < 8; row++) {
        for (let col = 0; col < 8; col++) {
          const isDark = (row + col) % 2 === 1;
          if (isDark) {
            chessboard.push(
              <rect
                key={`sq-${row}-${col}`}
                x={boardX + col * sqSize}
                y={boardY + row * sqSize}
                width={sqSize}
                height={sqSize}
                fill={PUBLISHING_TOKENS.colors.chessDarkSquare}
              />
            );
          }
        }
      }

      const files = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];
      for (let i = 0; i < 8; i++) {
        chessboard.push(
          <text key={`l-f-${i}`} x={boardX + i * sqSize + sqSize / 2} y={boardY + boardSize + 8} fontSize="7" textAnchor="middle" fill="#888888">{files[i]}</text>,
          <text key={`l-n-${i}`} x={boardX - 6} y={boardY + i * sqSize + sqSize / 2 + 2} fontSize="7" textAnchor="middle" fill="#888888">{8 - i}</text>
        );
      }

      const moves = [];
      const movesPerCol = 15;
      const rowHeight = h / movesPerCol;
      for (let i = 0; i < movesPerCol; i++) {
        const my = y + (i * rowHeight) + 12;
        moves.push(
          <g key={`mv-${i}`}>
            <text x={x} y={my} fontSize="8" fontWeight="bold">{i + 1}.</text>
            <line x1={x + 14} y1={my + 2} x2={x + colWidth - 5} y2={my + 2} stroke={color} strokeWidth={thickness} />
            <line x1={x + colWidth + 5} y1={my + 2} x2={x + colWidth * 2 - 10} y2={my + 2} stroke={color} strokeWidth={thickness} />

            <text x={x + colWidth * 2} y={my} fontSize="8" fontWeight="bold">{i + 16}.</text>
            <line x1={x + colWidth * 2 + 18} y1={my + 2} x2={x + colWidth * 2 + colWidth - 5} y2={my + 2} stroke={color} strokeWidth={thickness} />
            <line x1={x + colWidth * 2 + colWidth + 5} y1={my + 2} x2={x + colWidth * 2 + colWidth * 2 - 10} y2={my + 2} stroke={color} strokeWidth={thickness} />
          </g>
        );
      }

      return (
        <g key={key}>
          <rect x={boardX} y={boardY} width={boardSize} height={boardSize} stroke={color} strokeWidth="1" fill="none" />
          {chessboard}
          {moves}
        </g>
      );
    }

    case 'split': {
      const splitRatio = 0.55;
      const gridH = h * splitRatio;
      const gridBottom = y + gridH;
      const grid = [];

      for (let currX = x; currX <= x + w; currX += 16) {
        grid.push(<line key={`sv-${currX}`} x1={currX} y1={y} x2={currX} y2={gridBottom} stroke="#e5e7eb" strokeWidth="0.5" />);
      }
      for (let currY = y; currY <= gridBottom; currY += 16) {
        grid.push(<line key={`sh-${currY}`} x1={x} y1={currY} x2={x + w} y2={currY} stroke="#e5e7eb" strokeWidth="0.5" />);
      }

      const notesLines = [];
      let currY = gridBottom + 20;
      while (currY <= y + h) {
        notesLines.push(<line key={`sl-${currY}`} x1={x} y1={currY} x2={x + w} y2={currY} stroke={color} strokeWidth={thickness} />);
        currY += spacing;
      }

      return (
        <g key={key}>
          {grid}
          <rect x={x} y={y} width={w} height={gridH} stroke={color} strokeWidth="1" fill="none" />
          {notesLines}
        </g>
      );
    }
  }
}
