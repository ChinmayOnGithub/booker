import { jsPDF } from 'jspdf';
import { TemplateConfig, TRIM_SIZES } from '../types';

export function generateKDPInteriorPDF(config: TemplateConfig): jsPDF {
  const trimDetails = TRIM_SIZES[config.trimSize];
  const { widthPt, heightPt, margins } = trimDetails;

  // Initialize jsPDF with points and exact trim size
  const doc = new jsPDF({
    orientation: widthPt > heightPt ? 'landscape' : 'portrait',
    unit: 'pt',
    format: [widthPt, heightPt],
    compress: true,
  });

  let currentPage = 1;

  // --- Title Page ---
  if (config.features.titlePage) {
    drawTitlePage(doc, config, widthPt, heightPt, margins);
    currentPage++;
  }

  // --- Content Pages ---
  const remainingPages = config.pageCount - (config.features.titlePage ? 1 : 0);
  for (let i = 0; i < remainingPages; i++) {
    if (i > 0 || config.features.titlePage) {
      doc.addPage();
    }
    drawContentPage(doc, config, currentPage, widthPt, heightPt, margins);
    currentPage++;
  }

  return doc;
}

function drawTitlePage(
  doc: jsPDF,
  config: TemplateConfig,
  w: number,
  h: number,
  margins: typeof TRIM_SIZES['6x9']['margins']
) {
  // Title page is page 1, gutter is on the left (right-hand page)
  const leftMargin = margins.inner;
  const rightMargin = margins.outer;
  const contentWidth = w - leftMargin - rightMargin;
  const centerX = leftMargin + contentWidth / 2;

  doc.setFont('Helvetica', 'normal');
  doc.setDrawColor(180, 180, 180);
  doc.setLineWidth(1);

  // Decorative border
  doc.rect(leftMargin + 10, margins.top + 10, contentWidth - 20, h - margins.top - margins.bottom - 20);

  // Title
  doc.setFont('Helvetica', 'bold');
  doc.setFontSize(28);
  const titleLines = doc.splitTextToSize(config.content.title, contentWidth - 60);
  doc.text(titleLines, centerX, h * 0.3, { align: 'center' });

  // Subtitle
  if (config.features.subtitle && config.content.subtitle) {
    doc.setFont('Helvetica', 'normal');
    doc.setFontSize(16);
    doc.setTextColor(80, 80, 80);
    const subtitleLines = doc.splitTextToSize(config.content.subtitle, contentWidth - 60);
    doc.text(subtitleLines, centerX, h * 0.38, { align: 'center' });
  }

  // Instructions
  if (config.content.instructionsText) {
    doc.setFont('Helvetica', 'normal');
    doc.setFontSize(10);
    doc.setTextColor(100, 100, 100);
    const instrLines = doc.splitTextToSize(config.content.instructionsText, contentWidth - 80);
    doc.text(instrLines, centerX, h * 0.55, { align: 'center' });
  }

  // Author Name
  if (config.features.authorName && config.content.author) {
    doc.setFont('Helvetica', 'bold');
    doc.setFontSize(12);
    doc.setTextColor(40, 40, 40);
    doc.text(config.content.author, centerX, h * 0.8, { align: 'center' });
  }

  // QR Code on title page if enabled
  if (config.features.qrCode && config.content.qrCodeUrl) {
    drawQRCodePlaceholder(doc, centerX - 30, h * 0.65, 60);
  }
}

function drawContentPage(
  doc: jsPDF,
  config: TemplateConfig,
  pageNum: number,
  w: number,
  h: number,
  margins: typeof TRIM_SIZES['6x9']['margins']
) {
  // Odd pages = Right side (Gutter on LEFT)
  // Even pages = Left side (Gutter on RIGHT)
  const isRightPage = pageNum % 2 !== 0;
  const leftMargin = isRightPage ? margins.inner : margins.outer;
  const rightMargin = isRightPage ? margins.outer : margins.inner;
  const contentWidth = w - leftMargin - rightMargin;

  const topY = margins.top;
  const bottomY = h - margins.bottom;

  doc.setFont('Helvetica', 'normal');
  doc.setTextColor(0, 0, 0);

  // --- 1. Header ---
  let contentStartY = topY;
  if (config.features.header) {
    doc.setFontSize(9);
    doc.setFont('Helvetica', 'bold');
    if (config.content.headerText) {
      doc.text(config.content.headerText.toUpperCase(), leftMargin, topY - 10);
    }
    if (config.content.repeatedLabel) {
      doc.setFont('Helvetica', 'normal');
      doc.text(config.content.repeatedLabel, leftMargin + contentWidth - 10, topY - 10, { align: 'right' });
    }
    // Draw header line
    doc.setDrawColor(180, 180, 180);
    doc.setLineWidth(0.75);
    doc.line(leftMargin, topY - 4, leftMargin + contentWidth, topY - 4);
    contentStartY = topY + 15;
  }

  // --- 2. Footer ---
  let contentEndY = bottomY;
  if (config.features.footer) {
    contentEndY = bottomY - 15;
    doc.setDrawColor(180, 180, 180);
    doc.setLineWidth(0.75);
    doc.line(leftMargin, contentEndY + 4, leftMargin + contentWidth, contentEndY + 4);

    doc.setFontSize(8);
    doc.setFont('Helvetica', 'normal');
    doc.setTextColor(120, 120, 120);
    if (config.content.footerText) {
      doc.text(config.content.footerText, leftMargin + contentWidth / 2, contentEndY + 14, { align: 'center' });
    }
  }

  // --- 3. Page Numbers ---
  if (config.features.pageNumbers) {
    doc.setFontSize(9);
    doc.setFont('Helvetica', 'normal');
    doc.setTextColor(100, 100, 100);
    const pText = `${pageNum}`;
    // Alternate sides for professional book layout
    if (isRightPage) {
      doc.text(pText, leftMargin + contentWidth, bottomY + 20, { align: 'right' });
    } else {
      doc.text(pText, leftMargin, bottomY + 20, { align: 'left' });
    }
  }

  // --- 4. Notes Section & Signature (Reserved Space from bottom) ---
  let mainContentBottomY = contentEndY;

  if (config.features.signatureLine) {
    mainContentBottomY -= 30;
    doc.setDrawColor(180, 180, 180);
    doc.setLineWidth(0.75);
    doc.setFontSize(9);
    doc.setFont('Helvetica', 'normal');
    
    // Draw signature line
    const sigLineW = contentWidth * 0.4;
    doc.line(leftMargin + contentWidth - sigLineW, mainContentBottomY + 15, leftMargin + contentWidth, mainContentBottomY + 15);
    doc.text('Authorized Signature', leftMargin + contentWidth - sigLineW, mainContentBottomY + 26);
  }

  if (config.features.notesArea) {
    const notesHeight = 80;
    mainContentBottomY -= notesHeight;
    
    doc.setDrawColor(180, 180, 180);
    doc.setLineWidth(0.75);
    doc.rect(leftMargin, mainContentBottomY, contentWidth, notesHeight - 10);
    
    doc.setFontSize(8);
    doc.setFont('Helvetica', 'bold');
    doc.text('NOTES', leftMargin + 8, mainContentBottomY + 12);
  }

  // --- 5. Main Layout Render ---
  const usableHeight = mainContentBottomY - contentStartY;

  if (config.pageStyle === 'ruled') {
    doc.setDrawColor(200, 200, 200);
    doc.setLineWidth(0.5);
    let y = contentStartY + config.lineSpacing;
    while (y <= mainContentBottomY) {
      doc.line(leftMargin, y, leftMargin + contentWidth, y);
      y += config.lineSpacing;
    }
  } else if (config.pageStyle === 'dotted') {
    doc.setFillColor(150, 150, 150);
    const spacing = config.lineSpacing;
    for (let x = leftMargin; x <= leftMargin + contentWidth; x += spacing) {
      for (let y = contentStartY; y <= mainContentBottomY; y += spacing) {
        doc.circle(x, y, 0.75, 'F');
      }
    }
  } else if (config.pageStyle === 'grid') {
    doc.setDrawColor(220, 220, 220);
    doc.setLineWidth(0.5);
    const spacing = config.lineSpacing;
    // Verticals
    for (let x = leftMargin; x <= leftMargin + contentWidth; x += spacing) {
      doc.line(x, contentStartY, x, mainContentBottomY);
    }
    // Horizontals
    for (let y = contentStartY; y <= mainContentBottomY; y += spacing) {
      doc.line(leftMargin, y, leftMargin + contentWidth, y);
    }
  } else if (config.pageStyle === 'checklist') {
    doc.setDrawColor(200, 200, 200);
    doc.setLineWidth(0.5);
    let y = contentStartY + config.lineSpacing;
    while (y <= mainContentBottomY) {
      // Draw checkbox box
      doc.rect(leftMargin, y - 8, 8, 8);
      // Draw text line
      doc.line(leftMargin + 15, y, leftMargin + contentWidth, y);
      y += config.lineSpacing;
    }
  } else if (config.pageStyle === 'chess') {
    // Left: Move columns. Right: Chessboard diagram.
    const colWidth = contentWidth * 0.25;
    const boardSize = Math.min(contentWidth * 0.45, usableHeight - 10);
    const boardX = leftMargin + contentWidth - boardSize;
    const boardY = contentStartY + (usableHeight - boardSize) / 2;

    // Draw Chessboard (8x8)
    doc.setDrawColor(100, 100, 100);
    doc.setLineWidth(1);
    doc.rect(boardX, boardY, boardSize, boardSize);
    const sqSize = boardSize / 8;

    for (let row = 0; row < 8; row++) {
      for (let col = 0; col < 8; col++) {
        const isDark = (row + col) % 2 === 1;
        if (isDark) {
          doc.setFillColor(230, 230, 230);
          doc.rect(boardX + col * sqSize, boardY + row * sqSize, sqSize, sqSize, 'F');
        }
      }
    }

    // Grid labels
    doc.setFontSize(7);
    doc.setFont('Helvetica', 'normal');
    doc.setTextColor(100, 100, 100);
    const files = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];
    for (let i = 0; i < 8; i++) {
      // Bottom letters
      doc.text(files[i], boardX + i * sqSize + sqSize / 2, boardY + boardSize + 8, { align: 'center' });
      // Left numbers
      doc.text(`${8 - i}`, boardX - 6, boardY + i * sqSize + sqSize / 2 + 2, { align: 'center' });
    }

    // Move fields: White / Black. Up to 30 moves, divided into 2 columns (1-15 and 16-30)
    doc.setFontSize(8);
    doc.setTextColor(0, 0, 0);
    doc.setDrawColor(200, 200, 200);
    doc.setLineWidth(0.5);

    const movesPerCol = 15;
    const rowHeight = usableHeight / movesPerCol;
    
    // Draw columns
    for (let i = 0; i < movesPerCol; i++) {
      const y = contentStartY + (i * rowHeight) + 12;
      
      // Column 1 (Moves 1-15)
      const moveNum1 = i + 1;
      doc.setFont('Helvetica', 'bold');
      doc.text(`${moveNum1}.`, leftMargin, y);
      doc.line(leftMargin + 14, y + 2, leftMargin + colWidth - 5, y + 2); // White
      doc.line(leftMargin + colWidth + 5, y + 2, leftMargin + colWidth * 2 - 10, y + 2); // Black

      // Column 2 (Moves 16-30)
      const moveNum2 = i + 16;
      const col2Start = leftMargin + colWidth * 2;
      doc.text(`${moveNum2}.`, col2Start, y);
      doc.line(col2Start + 18, y + 2, col2Start + colWidth - 5, y + 2); // White
      doc.line(col2Start + colWidth + 5, y + 2, col2Start + colWidth * 2 - 10, y + 2); // Black
    }
  } else if (config.pageStyle === 'split') {
    // Top 55% = Drawing Grid
    const splitRatio = 0.55;
    const gridH = usableHeight * splitRatio;
    const gridBottom = contentStartY + gridH;

    // Draw Grid
    doc.setDrawColor(230, 230, 230);
    doc.setLineWidth(0.5);
    const spacing = 18;
    for (let x = leftMargin; x <= leftMargin + contentWidth; x += spacing) {
      doc.line(x, contentStartY, x, gridBottom);
    }
    for (let y = contentStartY; y <= gridBottom; y += spacing) {
      doc.line(leftMargin, y, leftMargin + contentWidth, y);
    }

    // Outer boundary for Diagram
    doc.setDrawColor(180, 180, 180);
    doc.setLineWidth(1);
    doc.rect(leftMargin, contentStartY, contentWidth, gridH);

    // Bottom 45% = Lines for Specifications
    doc.setDrawColor(210, 210, 210);
    doc.setLineWidth(0.5);
    let y = gridBottom + 20;
    while (y <= mainContentBottomY) {
      doc.line(leftMargin, y, leftMargin + contentWidth, y);
      y += config.lineSpacing;
    }
  }
}

function drawQRCodePlaceholder(doc: jsPDF, x: number, y: number, size: number) {
  // Styled vector QR placeholder
  doc.setDrawColor(0, 0, 0);
  doc.setLineWidth(1.5);
  doc.rect(x, y, size, size);

  // Three standard corner squares
  const finderSize = size * 0.25;
  doc.rect(x, y, finderSize, finderSize);
  doc.rect(x + size - finderSize, y, finderSize, finderSize);
  doc.rect(x, y + size - finderSize, finderSize, finderSize);

  // Tiny centers
  doc.setFillColor(0, 0, 0);
  const centerOffset = finderSize * 0.25;
  const centerSize = finderSize * 0.5;
  doc.rect(x + centerOffset, y + centerOffset, centerSize, centerSize, 'F');
  doc.rect(x + size - finderSize + centerOffset, y + centerOffset, centerSize, centerSize, 'F');
  doc.rect(x + centerOffset, y + size - finderSize + centerOffset, centerSize, centerSize, 'F');

  // Random internal dot clusters to simulate QR pixels
  doc.rect(x + size * 0.45, y + size * 0.45, size * 0.15, size * 0.15, 'F');
  doc.rect(x + size * 0.7, y + size * 0.7, size * 0.1, size * 0.1, 'F');
  doc.rect(x + size * 0.5, y + size * 0.75, size * 0.1, size * 0.15, 'F');
  doc.rect(x + size * 0.75, y + size * 0.45, size * 0.12, size * 0.12, 'F');
}
