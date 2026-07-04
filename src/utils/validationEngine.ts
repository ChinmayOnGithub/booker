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

  // 2. Too-Small Margins
  if (margins.inner < 30) {
    errors.push({
      type: 'error',
      step: 2,
      message: `Inner margin (${margins.inner} pt) is too small. KDP requires at least 0.375 inches (27 pt) to 0.5 inches (36 pt) to prevent binding issues.`,
    });
  }
  if (margins.outer < 18 || margins.top < 18 || margins.bottom < 18) {
    errors.push({
      type: 'error',
      step: 2,
      message: 'Top, bottom, or outer margins are below KDP minimum requirements of 0.25 inches (18 pt).',
    });
  }

  // 3. Gutter vs Outer Margin parity
  if (margins.inner <= margins.outer && config.printing.mirrorMargins) {
    errors.push({
      type: 'warning',
      step: 2,
      message: 'Gutter (inner margin) is less than or equal to the outer margin. Inner margins should be larger to accommodate the spine binding.',
    });
  }

  // 4. Page numbering check (parity page limits)
  if (pages.length % 2 !== 0) {
    errors.push({
      type: 'warning',
      step: 2,
      message: 'The book has an odd number of compiled pages. KDP print interiors must have an even number of pages.',
    });
  }

  // 5. Font sizes too small
  if (config.typography.bodySize < 7) {
    errors.push({
      type: 'warning',
      step: 5,
      message: `Body font size (${config.typography.bodySize} pt) is very small. Content may be difficult to read in print.`,
    });
  }

  // 6. Content bounds check (printable area validation)
  let clipCount = 0;
  pages.forEach((p) => {
    if (p.isBlank) return;
    const innerMargin = p.isRightPage ? margins.inner : margins.outer;
    const outerMargin = p.isRightPage ? margins.outer : margins.inner;
    const xMin = innerMargin;
    const xMax = trimDetails.widthPt - outerMargin;
    const yMin = margins.top;
    const yMax = trimDetails.heightPt - margins.bottom;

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
      step: 7,
      message: `${clipCount} visual element(s) fall outside the designated KDP margins. They might get clipped during KDP trim processing.`,
    });
  }

  return {
    isValid: !errors.some((e) => e.type === 'error'),
    errors,
  };
}
