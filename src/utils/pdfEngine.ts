import { jsPDF } from 'jspdf';
import { PageDefinition, TrimSize, PUBLISHING_TRIM_SIZES, VisualElement, BookProject } from '../types/publishing';
import { PUBLISHING_TOKENS } from '../types/tokens';

/** Round to 2 decimal places to prevent sub-pixel drift (Task 28) */
const round2 = (n: number): number => Math.round(n * 100) / 100;

// Keep track of registered fonts in VFS to map them dynamically
const registeredFonts = new Set<string>();

export async function renderPDF(pages: PageDefinition[], trimSize: TrimSize, project: BookProject): Promise<jsPDF> {
  const trimDetails = PUBLISHING_TRIM_SIZES[trimSize];
  let widthPt = trimDetails.widthPt;
  let heightPt = trimDetails.heightPt;

  // Match the layout engine: bleed adds 0.125" (9pt) to width and 0.25" (18pt) to height
  if (project.printing.bleed) {
    widthPt += 9;
    heightPt += 18;
  }

  const doc = new jsPDF({
    orientation: widthPt > heightPt ? 'landscape' : 'portrait',
    unit: 'pt',
    format: [widthPt, heightPt],
    compress: true,
  });

  // Enforce CMYK color intent metadata catalog subscription for KDP preflight (Task 08)
  (doc as any).internal.events.subscribe('putCatalog', () => {
    (doc as any).internal.out('/OutputIntents [<< /Type /OutputIntent /S /GTS_PDFX /OutputConditionIdentifier (US Web Coated SWOP v2) /RegistryName (http://www.color.org) /Info (US Web Coated SWOP v2) >>]');
  });

  // Enforce BleedBox and TrimBox headers for KDP preflight trim verification (Task 27)
  const trimW = trimDetails.widthPt;
  const trimH = trimDetails.heightPt;
  (doc as any).internal.events.subscribe('putPage', (info: { pageNumber: number }) => {
    if (project.printing.bleed) {
      const isRight = info.pageNumber % 2 !== 0;
      const trimX = isRight ? 0 : 9;
      const trimY = 9;
      (doc as any).internal.out(`/BleedBox [0 0 ${widthPt} ${heightPt}] /TrimBox [${trimX} ${trimY} ${trimX + trimW} ${trimY + trimH}]`);
    } else {
      (doc as any).internal.out(`/BleedBox [0 0 ${widthPt} ${heightPt}] /TrimBox [0 0 ${widthPt} ${heightPt}]`);
    }
  });

  // Map Task 7: Set document properties
  doc.setProperties({
    title: project.metadata.title,
    author: project.metadata.author,
    subject: project.metadata.subtitle || '',
    creator: 'KDP Interior Generator',
  });

  // Collect all unique fonts used in the project elements
  const fontDemands = new Set<string>();
  pages.forEach((page) => {
    if (page.isBlank) return;
    page.elements.forEach((el) => {
      if (el.type === 'text' && el.font) {
        const style = el.italic ? 'italic' : el.bold ? 'bold' : 'normal';
        fontDemands.add(JSON.stringify({ family: el.font, style }));
      }
    });
  });

  // Fetch and register custom Google Fonts asynchronously (Task 1 & 6)
  const fontLoads = Array.from(fontDemands).map(async (demandStr) => {
    const { family, style } = JSON.parse(demandStr);
    // Don't fetch standard core fonts
    if (['helvetica', 'times', 'courier', 'Helvetica', 'Times', 'Courier'].includes(family)) return;
    
    await fetchAndRegisterFont(doc, family, style);
  });

  await Promise.all(fontLoads);

  for (let idx = 0; idx < pages.length; idx++) {
    const page = pages[idx];
    if (idx > 0) {
      doc.addPage();
    }
    
    if (!page.isBlank) {
      page.elements.forEach((el) => {
        drawVisualElement(doc, el);
      });
    }

    // Yield control back to event loop to keep the UI responsive and let GC execute
    if (idx % 5 === 0) {
      await new Promise((resolve) => setTimeout(resolve, 0));
    }
  }

  return doc;
}

async function fetchAndRegisterFont(doc: jsPDF, fontFamily: string, fontStyle: 'normal' | 'italic' | 'bold') {
  const cacheKey = `${fontFamily}-${fontStyle}`;
  if (registeredFonts.has(cacheKey)) return;

  const googleFontName = fontFamily.replace(/\s+/g, '+');
  let weight = '400';
  if (fontStyle === 'bold') weight = '700';
  
  // Build Google Fonts CSS url
  const cssUrl = `https://fonts.googleapis.com/css2?family=${googleFontName}:ital,wght@${fontStyle === 'italic' ? '1' : '0'},${weight}&display=swap`;
  
  try {
    const controller = new AbortController();
    const id = setTimeout(() => controller.abort(), 3500);
    const cssResponse = await fetch(cssUrl, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
      },
      signal: controller.signal
    });
    clearTimeout(id);
    const cssText = await cssResponse.text();
    
    // Parse the TTF URL
    const ttfUrlMatch = cssText.match(/url\((https:\/\/fonts\.gstatic\.com\/[^)]+\.ttf)\)/);
    if (!ttfUrlMatch) return;
    
    const ttfUrl = ttfUrlMatch[1];
    const ttfController = new AbortController();
    const ttfId = setTimeout(() => ttfController.abort(), 3500);
    const fontResponse = await fetch(ttfUrl, { signal: ttfController.signal });
    clearTimeout(ttfId);
    const arrayBuffer = await fontResponse.arrayBuffer();
    
    // Convert to Base64
    const base64 = arrayBufferToBase64(arrayBuffer);
    
    // Add file to VFS
    const fontFileName = `${fontFamily.replace(/\s+/g, '')}-${fontStyle}.ttf`;
    doc.addFileToVFS(fontFileName, base64);
    doc.addFont(fontFileName, fontFamily, fontStyle);
    
    registeredFonts.add(cacheKey);
  } catch (error) {
    console.warn(`Failed to dynamically load custom font ${fontFamily} (${fontStyle}):`, error);
  }
}

function arrayBufferToBase64(buffer: ArrayBuffer): string {
  let binary = '';
  const bytes = new Uint8Array(buffer);
  const len = bytes.byteLength;
  for (let i = 0; i < len; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  if (typeof btoa !== 'undefined') {
    return btoa(binary);
  }
  return Buffer.from(bytes).toString('base64');
}

function drawVisualElement(doc: jsPDF, el: VisualElement) {
  switch (el.type) {
    case 'text': {
      const fontName = el.font || 'Helvetica';
      const fontStyle = el.italic ? 'italic' : el.bold ? 'bold' : 'normal';
      const cacheKey = `${fontName}-${fontStyle}`;

      if (registeredFonts.has(cacheKey)) {
        doc.setFont(fontName, fontStyle);
      } else {
        // Fallback to standard standardFonts
        let resolvedFont = 'helvetica';
        if (['EB Garamond', 'Cormorant Garamond', 'Libre Baskerville', 'Source Serif 4', 'Crimson Pro', 'Lora', 'Georgia', 'times', 'Times New Roman'].includes(fontName)) {
          resolvedFont = 'times';
        } else if (['courier', 'Courier New', 'monospace', 'IBM Plex Mono', 'JetBrains Mono'].includes(fontName)) {
          resolvedFont = 'courier';
        }
        doc.setFont(resolvedFont, fontStyle);
      }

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
      const textLines = el.text.split('\n');
      doc.text(textLines, el.x, el.y, { align });

      if (el.linkPageNumber) {
        textLines.forEach((lineText, lineIdx) => {
          const leading = el.size * 1.15;
          const textWidth = doc.getTextWidth(lineText);
          let startX = el.x;
          if (align === 'center') {
            startX = el.x - textWidth / 2;
          } else if (align === 'right') {
            startX = el.x - textWidth;
          }
          const currentY = el.y + (lineIdx * leading);
          doc.link(startX, currentY - el.size + 2, textWidth, el.size, { pageNumber: el.linkPageNumber });
        });
      }

      if (el.underline || el.strikethrough) {
        // Line spacing multiplier in jsPDF for doc.text array is 1.15 by default
        const leading = el.size * 1.15;
        
        textLines.forEach((lineText, lineIdx) => {
          const textWidth = doc.getTextWidth(lineText);
          let startX = el.x;
          if (align === 'center') {
            startX = el.x - textWidth / 2;
          } else if (align === 'right') {
            startX = el.x - textWidth;
          }
          const endX = startX + textWidth;
          const currentY = el.y + (lineIdx * leading);

          if (el.color) {
            const hex = el.color.replace('#', '');
            const r = parseInt(hex.substring(0, 2), 16);
            const g = parseInt(hex.substring(2, 4), 16);
            const b = parseInt(hex.substring(4, 6), 16);
            doc.setDrawColor(r, g, b);
          } else {
            doc.setDrawColor(0, 0, 0);
          }

          const thickness = Math.max(0.35, el.size * 0.05);
          doc.setLineWidth(thickness);

          if (el.underline) {
            const underlineY = currentY + Math.max(1, el.size * 0.1);
            doc.line(startX, underlineY, endX, underlineY);
          }

          if (el.strikethrough) {
            const strikeY = currentY - el.size * 0.3;
            doc.line(startX, strikeY, endX, strikeY);
          }
        });
      }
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
  if (spacing <= 0) return;
  doc.setDrawColor(color);
  doc.setLineWidth(thickness);

  switch (el.style) {
    case 'blank':
      break;

    case 'sketchbook': {
      doc.rect(x, y, w, h);
      doc.rect(x + 3, y + 3, w - 6, h - 6);
      break;
    }

    case 'ruled':
    case 'college-ruled':
    case 'wide-ruled': {
      let currY = round2(y + spacing);
      while (currY <= round2(y + h)) {
        doc.line(round2(x), currY, round2(x + w), currY);
        currY = round2(currY + spacing);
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

      for (let currX = round2(x); currX <= round2(x + w); currX = round2(currX + spacing)) {
        for (let currY = round2(y); currY <= round2(y + h); currY = round2(currY + spacing)) {
          doc.circle(currX, currY, r, 'FD');
        }
      }
      break;
    }

    case 'graph':
    case 'engineering-grid': {
      // Verticals
      for (let currX = round2(x); currX <= round2(x + w); currX = round2(currX + spacing)) {
        doc.line(currX, round2(y), currX, round2(y + h));
      }
      // Horizontals
      for (let currY = round2(y); currY <= round2(y + h); currY = round2(currY + spacing)) {
        doc.line(round2(x), currY, round2(x + w), currY);
      }
      break;
    }

    case 'checklist': {
      let currY = round2(y + spacing);
      while (currY <= round2(y + h)) {
        // Draw checkbox box
        doc.rect(round2(x), round2(currY - 8), 8, 8, 'S');
        // Draw line
        doc.line(round2(x + 15), currY, round2(x + w), currY);
        currY = round2(currY + spacing);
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
