import { jsPDF } from 'jspdf';
import { PageDefinition, TrimSize, PUBLISHING_TRIM_SIZES, VisualElement } from '../types/publishing';
import { PUBLISHING_TOKENS } from '../types/tokens';

export function renderPDF(pages: PageDefinition[], trimSize: TrimSize): jsPDF {
  const trimDetails = PUBLISHING_TRIM_SIZES[trimSize];
  const { widthPt, heightPt } = trimDetails;

  const doc = new jsPDF({
    orientation: widthPt > heightPt ? 'landscape' : 'portrait',
    unit: 'pt',
    format: [widthPt, heightPt],
    compress: true,
  });

  pages.forEach((page, idx) => {
    if (idx > 0) {
      doc.addPage();
    }
    
    if (page.isBlank) {
      // Draw a very tiny, subtle identifier if needed, otherwise leave completely white for printing
      return;
    }

    page.elements.forEach((el) => {
      drawVisualElement(doc, el);
    });
  });

  return doc;
}

function drawVisualElement(doc: jsPDF, el: VisualElement) {
  switch (el.type) {
    case 'text': {
      let resolvedFont = 'helvetica';
      const fontName = el.font || '';
      if (['EB Garamond', 'Cormorant Garamond', 'Libre Baskerville', 'Source Serif 4', 'Crimson Pro', 'Lora', 'Georgia', 'times', 'Times New Roman'].includes(fontName)) {
        resolvedFont = 'times';
      } else if (['courier', 'Courier New', 'monospace', 'IBM Plex Mono', 'JetBrains Mono'].includes(fontName)) {
        resolvedFont = 'courier';
      }
      doc.setFont(resolvedFont, el.italic ? 'italic' : el.bold ? 'bold' : 'normal');
      doc.setFontSize(el.size);
      if (el.color) {
        const hex = el.color.replace('#', '');
        const r = parseInt(hex.substring(0, 2), 16);
        const g = parseInt(hex.substring(2, 4), 16);
        const b = parseInt(hex.substring(4, 6), 16);
        doc.setTextColor(r, g, b);
      } else {
        doc.setTextColor(0, 0, 0);
      }
      
      const align = el.align || 'left';
      doc.text(el.text, el.x, el.y, { align });
      break;
    }

    case 'line':
      doc.setDrawColor(el.color);
      doc.setLineWidth(el.thickness);
      doc.line(el.x1, el.y1, el.x2, el.y2);
      break;

    case 'rect':
      doc.setDrawColor(el.color);
      doc.setLineWidth(el.thickness || 1);
      if (el.fill) {
        doc.setFillColor(el.color);
        doc.rect(el.x, el.y, el.w, el.h, 'F');
      } else {
        doc.rect(el.x, el.y, el.w, el.h, 'S');
      }
      break;

    case 'circle':
      doc.setDrawColor(el.color);
      if (el.fill) {
        doc.setFillColor(el.color);
        doc.circle(el.x, el.y, el.r, 'FD');
      } else {
        doc.circle(el.x, el.y, el.r, 'S');
      }
      break;

    case 'pattern':
      drawPattern(doc, el);
      break;

    case 'qr':
      drawQR(doc, el.x, el.y, el.size);
      break;
  }
}

function drawPattern(doc: jsPDF, el: VisualElement & { type: 'pattern' }) {
  const { x, y, w, h, spacing, thickness, color, dotSize, dotOpacity } = el;
  doc.setDrawColor(color);
  doc.setLineWidth(thickness);

  switch (el.style) {
    case 'blank':
      break;

    case 'ruled':
    case 'college-ruled':
    case 'wide-ruled': {
      let currY = y + spacing;
      while (currY <= y + h) {
        doc.line(x, currY, x + w, currY);
        currY += spacing;
      }
      break;
    }

    case 'dot-grid': {
      const r = dotSize || 0.75;
      const opacity = dotOpacity !== undefined ? dotOpacity / 100 : 1;
      
      // Calculate dot rgb color
      const hex = color.replace('#', '');
      const baseR = parseInt(hex.substring(0, 2), 16);
      const baseG = parseInt(hex.substring(2, 4), 16);
      const baseB = parseInt(hex.substring(4, 6), 16);

      // Blending with white background for opacity simulation
      const rVal = Math.round(baseR + (255 - baseR) * (1 - opacity));
      const gVal = Math.round(baseG + (255 - baseG) * (1 - opacity));
      const bVal = Math.round(baseB + (255 - baseB) * (1 - opacity));
      
      doc.setFillColor(rVal, gVal, bVal);
      doc.setDrawColor(rVal, gVal, bVal);

      for (let currX = x; currX <= x + w; currX += spacing) {
        for (let currY = y; currY <= y + h; currY += spacing) {
          doc.circle(currX, currY, r, 'FD');
        }
      }
      break;
    }

    case 'graph':
    case 'engineering-grid': {
      // Verticals
      for (let currX = x; currX <= x + w; currX += spacing) {
        doc.line(currX, y, currX, y + h);
      }
      // Horizontals
      for (let currY = y; currY <= y + h; currY += spacing) {
        doc.line(x, currY, x + w, currY);
      }
      break;
    }

    case 'checklist': {
      let currY = y + spacing;
      while (currY <= y + h) {
        // Draw checkbox box
        doc.rect(x, currY - 8, 8, 8, 'S');
        // Draw line
        doc.line(x + 15, currY, x + w, currY);
        currY += spacing;
      }
      break;
    }

    case 'cornell': {
      const leftColW = w * 0.28;
      const bottomRowH = h * 0.2;
      const mainColX = x + leftColW;
      const bodyBottomY = y + h - bottomRowH;

      // Draw vertical divider
      doc.line(mainColX, y, mainColX, bodyBottomY);
      // Draw horizontal bottom divider
      doc.line(x, bodyBottomY, x + w, bodyBottomY);

      // Label texts
      doc.setFont('Helvetica', 'bold');
      doc.setFontSize(8);
      doc.setTextColor(100, 100, 100);
      doc.text('CUES / KEYWORDS', x + 5, y + 10);
      doc.text('NOTES', mainColX + 8, y + 10);
      doc.text('SUMMARY', x + 5, bodyBottomY + 12);

      // Lines in Notes area
      let currY = y + 25;
      while (currY <= bodyBottomY - 10) {
        doc.line(mainColX + 8, currY, x + w, currY);
        currY += spacing;
      }

      // Lines in Summary area
      currY = bodyBottomY + 25;
      while (currY <= y + h) {
        doc.line(x, currY, x + w, currY);
        currY += spacing;
      }
      break;
    }

    case 'hex-grid': {
      const size = spacing * 0.6; // hexagon radius
      const wHex = size * Math.sqrt(3);
      const hHex = size * 2;
      
      doc.setLineWidth(thickness * 0.7);

      for (let currY = y; currY < y + h; currY += hHex * 0.75) {
        const offset = Math.round(currY / (hHex * 0.75)) % 2 === 0 ? 0 : wHex / 2;
        for (let currX = x - offset; currX < x + w + wHex; currX += wHex) {
          drawHexagon(doc, currX, currY, size);
        }
      }
      break;
    }

    case 'storyboard': {
      const frameW = w * 0.46;
      const frameH = h * 0.24;
      const cols = [x, x + w * 0.54];
      const rows = [y + 10, y + h * 0.35, y + h * 0.68];

      for (let r = 0; r < 3; r++) {
        for (let c = 0; c < 2; c++) {
          const fx = cols[c];
          const fy = rows[r];

          // Draw Frame border
          doc.rect(fx, fy, frameW, frameH, 'S');

          // Caption label
          doc.setFont('Helvetica', 'normal');
          doc.setFontSize(7);
          doc.text(`Frame: ${r * 2 + c + 1}`, fx + 3, fy - 3);

          // Lines below frame for description
          doc.line(fx, fy + frameH + 10, fx + frameW, fy + frameH + 10);
          doc.line(fx, fy + frameH + 20, fx + frameW, fy + frameH + 20);
        }
      }
      break;
    }

    case 'ledger': {
      // Columns: Date (12%), Description (55%), Debit (16.5%), Credit (16.5%)
      const col1 = x + w * 0.12;
      const col2 = col1 + w * 0.55;
      const col3 = col2 + w * 0.165;

      // Draw columns vertical rules
      doc.line(col1, y, col1, y + h);
      doc.line(col2, y, col2, y + h);
      doc.line(col3, y, col3, y + h);

      // Ledger headers
      doc.setFont('Helvetica', 'bold');
      doc.setFontSize(8);
      doc.text('DATE', x + 5, y + 10);
      doc.text('DESCRIPTION', col1 + 8, y + 10);
      doc.text('DEBIT', col2 + 5, y + 10);
      doc.text('CREDIT', col3 + 5, y + 10);

      // Draw header double line
      doc.line(x, y + 15, x + w, y + 15);
      doc.line(x, y + 17, x + w, y + 17);

      // Rows
      let currY = y + 32;
      while (currY <= y + h) {
        doc.line(x, currY, x + w, currY);
        currY += spacing;
      }
      break;
    }

    case 'music-sheet': {
      const staveSpacing = 40;
      let currStaveY = y + 15;
      while (currStaveY <= y + h - staveSpacing) {
        // Draw 5 parallel staff lines
        for (let i = 0; i < 5; i++) {
          const ly = currStaveY + i * 5;
          doc.line(x, ly, x + w, ly);
        }
        currStaveY += staveSpacing + 20;
      }
      break;
    }

    case 'calligraphy': {
      let currY = y + 20;
      while (currY <= y + h - 30) {
        // Draw 3 lines forming lettering guides
        doc.setLineWidth(thickness * 0.7);
        doc.line(x, currY, x + w, currY); // Top guide
        
        doc.setLineWidth(thickness * 0.4);
        doc.line(x, currY + 6, x + w, currY + 6); // Middle guide
        
        doc.setLineWidth(thickness * 0.7);
        doc.line(x, currY + 14, x + w, currY + 14); // Bottom guide

        // Slanted lines (55 degrees guides)
        const slantXStep = 24;
        doc.setLineWidth(thickness * 0.25);
        for (let sx = x; sx <= x + w; sx += slantXStep) {
          doc.line(sx, currY + 14, sx + 8, currY);
        }

        currY += spacing + 12;
      }
      break;
    }

    // Specialized bodies
    case 'chess': {
      const colWidth = w * 0.25;
      const boardSize = Math.min(w * 0.45, h - 10);
      const boardX = x + w - boardSize;
      const boardY = y + (h - boardSize) / 2;

      // Draw Chessboard (8x8)
      doc.setDrawColor(color);
      doc.setLineWidth(1);
      doc.rect(boardX, boardY, boardSize, boardSize);
      const sqSize = boardSize / 8;

      for (let row = 0; row < 8; row++) {
        for (let col = 0; col < 8; col++) {
          const isDark = (row + col) % 2 === 1;
          if (isDark) {
            const hex = PUBLISHING_TOKENS.colors.chessDarkSquare.replace('#', '');
            const r = parseInt(hex.substring(0, 2), 16);
            const g = parseInt(hex.substring(2, 4), 16);
            const b = parseInt(hex.substring(4, 6), 16);
            doc.setFillColor(r, g, b);
            doc.rect(boardX + col * sqSize, boardY + row * sqSize, sqSize, sqSize, 'F');
          }
        }
      }

      // Chess labels
      doc.setFont('Helvetica', 'normal');
      doc.setFontSize(7);
      doc.setTextColor(120, 120, 120);
      const files = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];
      for (let i = 0; i < 8; i++) {
        doc.text(files[i], boardX + i * sqSize + sqSize / 2, boardY + boardSize + 8, { align: 'center' });
        doc.text(`${8 - i}`, boardX - 6, boardY + i * sqSize + sqSize / 2 + 2, { align: 'center' });
      }

      // 15 move rows per column, 2 columns total (30 moves)
      doc.setFontSize(8);
      doc.setTextColor(0, 0, 0);
      const movesPerCol = 15;
      const rowHeight = h / movesPerCol;
      for (let i = 0; i < movesPerCol; i++) {
        const my = y + (i * rowHeight) + 12;
        
        const moveNum1 = i + 1;
        doc.setFont('Helvetica', 'bold');
        doc.text(`${moveNum1}.`, x, my);
        doc.line(x + 14, my + 2, x + colWidth - 5, my + 2); // White
        doc.line(x + colWidth + 5, my + 2, x + colWidth * 2 - 10, my + 2); // Black

        const moveNum2 = i + 16;
        const col2Start = x + colWidth * 2;
        doc.text(`${moveNum2}.`, col2Start, my);
        doc.line(col2Start + 18, my + 2, col2Start + colWidth - 5, my + 2); // White
        doc.line(col2Start + colWidth + 5, my + 2, col2Start + colWidth * 2 - 10, my + 2); // Black
      }
      break;
    }

    case 'split': {
      const splitRatio = 0.55;
      const gridH = h * splitRatio;
      const gridBottom = y + gridH;

      // Draw Top grid block
      for (let currX = x; currX <= x + w; currX += 16) {
        doc.line(currX, y, currX, gridBottom);
      }
      for (let currY = y; currY <= gridBottom; currY += 16) {
        doc.line(x, currY, x + w, currY);
      }

      // Border outline for drawing
      doc.rect(x, y, w, gridH, 'S');

      // Notes separator lines below
      let currY = gridBottom + 20;
      while (currY <= y + h) {
        doc.line(x, currY, x + w, currY);
        currY += spacing;
      }
      break;
    }
  }
}

function drawHexagon(doc: jsPDF, x: number, y: number, size: number) {
  const points: [number, number][] = [];
  for (let i = 0; i < 6; i++) {
    const angle = (Math.PI / 3) * i;
    points.push([
      x + size * Math.cos(angle),
      y + size * Math.sin(angle),
    ]);
  }
  
  // Draw six segments
  for (let i = 0; i < 6; i++) {
    const p1 = points[i];
    const p2 = points[(i + 1) % 6];
    doc.line(p1[0], p1[1], p2[0], p2[1]);
  }
}

function drawQR(doc: jsPDF, x: number, y: number, size: number) {
  doc.setDrawColor(0, 0, 0);
  doc.setLineWidth(1.5);
  doc.rect(x, y, size, size, 'S');

  // Finder patterns
  const fs = size * 0.25;
  doc.rect(x, y, fs, fs, 'S');
  doc.rect(x + size - fs, y, fs, fs, 'S');
  doc.rect(x, y + size - fs, fs, fs, 'S');

  doc.setFillColor(0, 0, 0);
  const cs = fs * 0.5;
  const co = fs * 0.25;
  doc.rect(x + co, y + co, cs, cs, 'F');
  doc.rect(x + size - fs + co, y + co, cs, cs, 'F');
  doc.rect(x + co, y + size - fs + co, cs, cs, 'F');

  // Internal patterns
  doc.rect(x + size * 0.4, y + size * 0.45, size * 0.15, size * 0.15, 'F');
  doc.rect(x + size * 0.65, y + size * 0.7, size * 0.1, size * 0.1, 'F');
}
