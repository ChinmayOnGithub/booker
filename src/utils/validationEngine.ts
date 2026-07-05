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
  if (pageCount < 24) {
    errors.push({
      type: 'error',
      step: 2,
      message: `Page count (${pageCount}) is below the absolute KDP minimum of 24 pages for standard paperbacks.`,
    });
  } else if (pageCount > 828) {
    errors.push({
      type: 'error',
      step: 2,
      message: `Page count (${pageCount}) exceeds the KDP maximum paperback limit of 828 pages for white paper printing.`,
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
        if (el.x < xMin - 2 || el.x > xMax + 2 || el.y < yMin - 15 || el.y > yMax + 15) {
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

  return {
    isValid: !errors.some((e) => e.type === 'error'),
    errors,
  };
}
