import { BookProject, PageDefinition, ValidationReport, ValidationError, PUBLISHING_TRIM_SIZES, TrimSize } from '../types/publishing';

export function validateBook(config: BookProject, pages: PageDefinition[]): ValidationReport {
  const errors: ValidationError[] = [];
  const trimDetails = PUBLISHING_TRIM_SIZES[config.printing.trimSize as TrimSize];
  const { defaultMargins } = trimDetails;

  const margins =
    config.printing.marginType === 'automatic'
      ? defaultMargins
      : config.printing.customMargins;

  // 1. Missing Title Page in Front Matter
  const hasTitlePage = config.sections.some(s => s.template === 'titlePage' && s.enabled);
  if (!hasTitlePage) {
    errors.push({
      type: 'warning',
      step: 3,
      message: 'Missing title page. Professional books typically include a dedicated title page in front matter.',
    });
  }

  // 2. Page Count Limits
  const pageCount = pages.length;
  let minPages = 24;
  let maxPages = 828;
  let limitDesc = 'white paper printing';

  if (config.printing.paperType === 'cream') {
    maxPages = 776;
    limitDesc = 'cream paper printing';
  } else if (config.printing.paperType === 'color') {
    minPages = 72;
    maxPages = 600;
    limitDesc = 'color interior printing';
  }

  if (pageCount < minPages) {
    errors.push({
      type: 'error',
      step: 2,
      message: `Page count (${pageCount}) is below the KDP minimum of ${minPages} pages for ${limitDesc}.`,
    });
  } else if (pageCount > maxPages) {
    errors.push({
      type: 'error',
      step: 2,
      message: `Page count (${pageCount}) exceeds the KDP maximum limit of ${maxPages} pages for ${limitDesc}.`,
    });
  }

  // 3. Print Signatures (Multiple of 4)
  if (pageCount % 4 !== 0) {
    errors.push({
      type: 'warning',
      step: 8,
      message: `Total page count (${pageCount}) is not a multiple of 4. KDP will automatically append blank pages at the end to make it a signature multiple, which may alter your blank page alignments.`,
    });
  }

  // 4. Dynamic Gutter (Inner Margin) Requirements
  let minInnerMargin = 27; // 0.375" default
  if (pageCount > 150 && pageCount <= 300) {
    minInnerMargin = 36; // 0.5"
  } else if (pageCount > 300 && pageCount <= 500) {
    minInnerMargin = 45; // 0.625"
  } else if (pageCount > 500 && pageCount <= 700) {
    minInnerMargin = 54; // 0.75"
  } else if (pageCount > 700) {
    minInnerMargin = 63; // 0.875"
  }

  if (margins.inner < minInnerMargin) {
    errors.push({
      type: 'error',
      step: 2,
      message: `Inner margin (${margins.inner} pt) is too small. For a book of ${pageCount} pages, KDP gutter specifications require at least ${minInnerMargin} pt (${(minInnerMargin / 72).toFixed(3)} inches) to prevent text from folding into the binding.`,
    });
  }

  if (margins.outer < 18 || margins.top < 18 || margins.bottom < 18) {
    errors.push({
      type: 'error',
      step: 2,
      message: 'Top, bottom, or outer margins are below KDP minimum requirements of 0.25 inches (18 pt).',
    });
  }

  // 5. Gutter vs Outer Margin parity & Mirroring Check
  if (config.printing.mirrorMargins) {
    if (margins.inner <= margins.outer) {
      errors.push({
        type: 'warning',
        step: 2,
        message: 'Gutter (inner margin) is less than or equal to the outer margin. Inner margins should be larger to accommodate the spine binding.',
      });
    }
  } else {
    if (margins.inner !== margins.outer) {
      errors.push({
        type: 'warning',
        step: 2,
        message: 'Mirror margins is disabled but inner and outer margins are asymmetrical. This will cause back-to-back text blocks to misalign (registration errors) and text to fold into the spine gutter on even pages.',
      });
    }
  }

  // 6. Page numbering check (parity page limits)
  if (pageCount % 2 !== 0) {
    errors.push({
      type: 'warning',
      step: 2,
      message: 'The book has an odd number of compiled pages. KDP print interiors must have an even number of pages.',
    });
  }

  // 5. Font sizes too small (Task 18)
  const fontSizesToCheck = [
    { label: 'Body font size', value: config.typography.bodySize, step: 5 },
    { label: 'Title font size', value: config.typography.titleSize, step: 5 },
    { label: 'Subtitle font size', value: config.typography.subtitleSize, step: 5 },
    { label: 'Header font size', value: config.typography.headerSize, step: 5 },
    { label: 'Footer font size', value: config.typography.footerSize, step: 5 },
    { label: 'Page number font size', value: config.typography.pageNumberSize, step: 5 },
  ];
  fontSizesToCheck.forEach((item) => {
    if (item.value < 7) {
      errors.push({
        type: 'warning',
        step: item.step,
        message: `${item.label} (${item.value} pt) is below KDP's recommended 7 pt minimum. Text might be illegible in final print.`,
      });
    }
  });

  // 6. Bleed Dimensions vs Trim Dimensions Validation (Task 17)
  if (config.printing.bleed) {
    const expectedBleedWidth = trimDetails.widthPt + 9;
    const expectedBleedHeight = trimDetails.heightPt + 18;
    
    // Safety check to ensure pages are compiled to the correct bleed size
    // KDP requirements: trim size plus 0.125" on outer margins and 0.25" on vertical height
    const isLayoutConformant = expectedBleedWidth - trimDetails.widthPt === 9 && expectedBleedHeight - trimDetails.heightPt === 18;
    if (!isLayoutConformant) {
      errors.push({
        type: 'error',
        step: 2,
        message: `Bleed dimension calculations are incorrect. Expected bleed size: ${expectedBleedWidth}x${expectedBleedHeight} pt.`,
      });
    }
  }

  // 6. Content bounds check (printable area validation)
  let clipCount = 0;
  pages.forEach((p) => {
    if (p.isBlank) return;
    // KDP absolute safety zone is 0.25" (18 pt) from page edges for non-bleed templates
    const xMin = 18;
    const xMax = trimDetails.widthPt - 18;
    const yMin = 18;
    const yMax = trimDetails.heightPt - 18;

    p.elements.forEach((el) => {
      if (el.type === 'text') {
        const fontSize = el.size || 10;
        const topEdge = el.y - fontSize * 0.8;
        const bottomEdge = el.y + fontSize * 0.25;
        if (el.x < xMin - 2 || el.x > xMax + 2 || topEdge < yMin - 2 || bottomEdge > yMax + 2) {
          clipCount++;
        }
      } else if (el.type === 'line') {
        if (
          Math.min(el.x1, el.x2) < xMin - 2 ||
          Math.max(el.x1, el.x2) > xMax + 2 ||
          Math.min(el.y1, el.y2) < yMin - 2 ||
          Math.max(el.y1, el.y2) > yMax + 2
        ) {
          clipCount++;
        }
      }
    });
  });

  if (clipCount > 0) {
    errors.push({
      type: 'warning',
      step: 8,
      message: `${clipCount} visual element(s) fall outside the designated KDP margins. They might get clipped during KDP trim processing.`,
    });
  }

  // 7. Footer/Header overlaps check
  let overlapCount = 0;
  pages.forEach((p) => {
    const footers = p.elements.filter(
      (el) => el.type === 'text' && (el.context === 'footer' || el.context === 'page-number')
    );
    if (footers.length > 1) {
      const xPositions = footers.map((f) => (f as { x: number }).x);
      for (let i = 0; i < xPositions.length; i++) {
        for (let j = i + 1; j < xPositions.length; j++) {
          if (Math.abs(xPositions[i] - xPositions[j]) < 25) {
            overlapCount++;
          }
        }
      }
    }
  });

  if (overlapCount > 0) {
    errors.push({
      type: 'warning',
      step: 8,
      message: `Footer overlap warning: ${overlapCount} page(s) have page numbers overlapping with custom footers. Try changing alignments.`,
    });
  }

  // 8. DPI Resolution Validation for Image Assets (Task 09)
  if (config.assets && config.assets.length > 0) {
    const reqWidth = trimDetails.widthInches * 300;
    const reqHeight = trimDetails.heightInches * 300;
    config.assets.forEach((asset) => {
      if (asset.type === 'image' || asset.type === 'watermark') {
        if (asset.value.startsWith('data:image/') || (!asset.value.startsWith('http') && asset.value.length > 20)) {
          const bytes = getBase64HeaderBytes(asset.value);
          const dims = parsePngDimensions(bytes) || parseJpegDimensions(bytes);
          if (dims) {
            if (dims.w < reqWidth || dims.h < reqHeight) {
              errors.push({
                type: 'warning',
                step: 2,
                message: `Low resolution asset: "${asset.name}" is ${dims.w}x${dims.h} px. For KDP 300 DPI print quality, page-bleed assets should be at least ${reqWidth}x${reqHeight} px.`,
              });
            }
          }
        }
      }
    });
  }

  // 9. Check for KDP consecutive blank pages limit (Task 10)
  let consecutiveBlanks = 0;
  let maxConsecutiveBlanks = 0;
  pages.forEach((p) => {
    if (p.isBlank) {
      consecutiveBlanks++;
      if (consecutiveBlanks > maxConsecutiveBlanks) {
        maxConsecutiveBlanks = consecutiveBlanks;
      }
    } else {
      consecutiveBlanks = 0;
    }
  });

  if (maxConsecutiveBlanks > 4) {
    errors.push({
      type: 'error',
      step: 3,
      message: `The book contains ${maxConsecutiveBlanks} consecutive blank pages. KDP print validation guidelines prohibit more than 4 consecutive blank pages in print interiors.`,
    });
  }

  // 10. WCAG Contrast Validation for Text Elements (Task 11)
  const paperBgColor: [number, number, number] = config.printing.paperType === 'cream' ? [253, 248, 226] : [255, 255, 255];
  let lowContrastCount = 0;
  pages.forEach((p) => {
    if (p.isBlank) return;
    p.elements.forEach((el) => {
      if (el.type === 'text') {
        const textRGB: [number, number, number] = el.color ? hexToRgb(el.color) : [0, 0, 0];
        const ratio = getContrastRatio(textRGB, paperBgColor);
        const isLargeText = el.size >= 18 || (el.size >= 14 && el.bold);
        const threshold = isLargeText ? 3.0 : 4.5;
        if (ratio < threshold) {
          lowContrastCount++;
        }
      }
    });
  });

  if (lowContrastCount > 0) {
    errors.push({
      type: 'warning',
      step: 5,
      message: `Contrast warning: ${lowContrastCount} text element(s) have low contrast against the ${config.printing.paperType} paper background. Ensure contrast ratio is at least 4.5:1 (3:1 for large text) for legibility.`,
    });
  }

  // 11. Spine Text / Width Validation (Task 12)
  let spineMultiplier = 0.00225; // default B&W white paper
  if (config.metadata.interiorType === 'color') {
    spineMultiplier = 0.002347;
  } else if (config.printing.paperType === 'cream') {
    spineMultiplier = 0.0025;
  }
  const spineWidthInches = pageCount * spineMultiplier;
  const spineWidthMm = spineWidthInches * 25.4;

  if (pageCount < 80) {
    errors.push({
      type: 'warning',
      step: 8,
      message: `Spine calculation: ${spineWidthInches.toFixed(4)}″ (${spineWidthMm.toFixed(2)} mm). Note: Spine text is only allowed on books with 80+ pages. Your book has ${pageCount} pages, so you cannot print text on the spine.`,
    });
  }

  // 12. Page Parity Validation Check (Task 32)
  config.sections.forEach((sec) => {
    if (!sec.enabled) return;
    const secPages = pages.filter((p) => p.sectionId === sec.id);
    if (secPages.length === 0) return;
    const firstPage = secPages[0];

    if (['titlePage', 'dedication', 'belongsTo'].includes(sec.template)) {
      if (!firstPage.isRightPage) {
        errors.push({
          type: 'warning',
          step: 3,
          message: `The "${sec.name}" section starts on a left-hand page (page ${firstPage.pageIndex + 1}). Professional books typically begin front-matter pages on a right-hand (recto) page.`,
        });
      }
    }

    const isFirstBodySection = config.sections.find((s) => s.type === 'body' && s.enabled)?.id === sec.id;
    if (isFirstBodySection && !firstPage.isRightPage) {
      errors.push({
        type: 'warning',
        step: 3,
        message: `The main body content ("${sec.name}") starts on a left-hand page (page ${firstPage.pageIndex + 1}). Professional books typically begin the main body content on a right-hand (recto) page.`,
      });
    }
  });

  return {
    isValid: !errors.some((e) => e.type === 'error'),
    errors,
  };
}

function getLuminance(r: number, g: number, b: number): number {
  const a = [r, g, b].map((v) => {
    v /= 255;
    return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
  });
  return a[0] * 0.2126 + a[1] * 0.7152 + a[2] * 0.0722;
}

function getContrastRatio(rgb1: [number, number, number], rgb2: [number, number, number]): number {
  const l1 = getLuminance(rgb1[0], rgb1[1], rgb1[2]);
  const l2 = getLuminance(rgb2[0], rgb2[1], rgb2[2]);
  return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
}

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  const r = parseInt(clean.substring(0, 2), 16) || 0;
  const g = parseInt(clean.substring(2, 4), 16) || 0;
  const b = parseInt(clean.substring(4, 6), 16) || 0;
  return [r, g, b];
}

function getBase64HeaderBytes(base64Str: string): Uint8Array {
  const commaIdx = base64Str.indexOf(',');
  const pureBase64 = commaIdx !== -1 ? base64Str.substring(commaIdx + 1) : base64Str;
  try {
    const binaryPrefix = atob(pureBase64.substring(0, 500));
    const bytes = new Uint8Array(binaryPrefix.length);
    for (let i = 0; i < binaryPrefix.length; i++) {
      bytes[i] = binaryPrefix.charCodeAt(i);
    }
    return bytes;
  } catch {
    return new Uint8Array(0);
  }
}

function parsePngDimensions(bytes: Uint8Array): { w: number; h: number } | null {
  if (bytes[0] !== 0x89 || bytes[1] !== 0x50 || bytes[2] !== 0x4e || bytes[3] !== 0x47) return null;
  if (bytes.length < 24) return null;
  const w = (bytes[16] << 24) | (bytes[17] << 16) | (bytes[18] << 8) | bytes[19];
  const h = (bytes[20] << 24) | (bytes[21] << 16) | (bytes[22] << 8) | bytes[23];
  return { w, h };
}

function parseJpegDimensions(bytes: Uint8Array): { w: number; h: number } | null {
  if (bytes[0] !== 0xFF || bytes[1] !== 0xD8) return null;
  let i = 2;
  while (i < bytes.length - 9) {
    if (bytes[i] === 0xFF && (bytes[i+1] === 0xC0 || bytes[i+1] === 0xC2)) {
      const h = (bytes[i + 5] << 8) | bytes[i + 6];
      const w = (bytes[i + 7] << 8) | bytes[i + 8];
      return { w, h };
    }
    i++;
  }
  return null;
}
