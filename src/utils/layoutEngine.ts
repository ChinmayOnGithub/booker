// Declarative Layout Engine for Publishing spreads and templates compile

import {
  BookProject,
  PageDefinition,
  PUBLISHING_TRIM_SIZES,
  BookSection,
  PageOverride,
  PageStyle,
} from '../types/publishing';
import { PUBLISHING_TOKENS } from '../types/tokens';

const COLOR_MAP = PUBLISHING_TOKENS.colors;
const THICKNESS_MAP = PUBLISHING_TOKENS.lineWeights;

export function compileBook(project: BookProject): PageDefinition[] {
  const pages: PageDefinition[] = [];
  const trimDetails = PUBLISHING_TRIM_SIZES[project.printing.trimSize];
  const { widthPt, heightPt, defaultMargins } = trimDetails;

  // Resolve margins
  const margins =
    project.printing.marginType === 'automatic'
      ? defaultMargins
      : project.printing.customMargins;

  // Track page counter
  let pageCounter = 1;

  // Helper: Create empty page skeleton
  const createPageSkeleton = (isFront: boolean, isBack: boolean, isBlank: boolean): PageDefinition => {
    const isRightPage = pageCounter % 2 !== 0;
    const page: PageDefinition = {
      pageIndex: pageCounter,
      isRightPage,
      isFrontMatter: isFront,
      isBackMatter: isBack,
      isBlank,
      elements: [],
    };
    pageCounter++;
    return page;
  };

  // Helper: Get layout bounding boxes (resolved mirror margins)
  const getPageBounds = (p: PageDefinition) => {
    const isRight = p.isRightPage;
    const useMirror = project.printing.mirrorMargins;

    const leftMargin = useMirror ? (isRight ? margins.inner : margins.outer) : margins.outer;
    const rightMargin = useMirror ? (isRight ? margins.outer : margins.inner) : margins.inner;

    return {
      x: leftMargin,
      y: margins.top,
      w: widthPt - leftMargin - rightMargin,
      h: heightPt - margins.top - margins.bottom,
    };
  };

  // Helper: Add Headers / Footers to virtual page
  const addHeaderFooter = (p: PageDefinition) => {
    if (p.isBlank) return;

    const bounds = getPageBounds(p);
    const headerY = margins.top - PUBLISHING_TOKENS.spacing.headerOffset;
    const footerY = heightPt - margins.bottom + PUBLISHING_TOKENS.spacing.footerOffset;

    // Draw header rule or text
    const headerText = project.metadata.title;
    if (headerText) {
      const align = p.isRightPage ? 'right' : 'left';
      p.elements.push({
        type: 'text',
        text: headerText.toUpperCase(),
        x: align === 'right' ? bounds.x + bounds.w : bounds.x,
        y: headerY,
        size: project.typography.headerSize,
        font: project.typography.headerFont,
        align,
        bold: true,
        color: COLOR_MAP.gray,
      });
    }

    // Draw footer line
    p.elements.push({
      type: 'line',
      x1: bounds.x,
      y1: footerY - 6,
      x2: bounds.x + bounds.w,
      y2: footerY - 6,
      thickness: THICKNESS_MAP.light,
      color: COLOR_MAP.gray,
    });

    // Draw page number
    const pageNumText = `${p.pageIndex}`;
    const align = p.isRightPage ? 'right' : 'left';
    p.elements.push({
      type: 'text',
      text: pageNumText,
      x: align === 'right' ? bounds.x + bounds.w : bounds.x,
      y: footerY + 6,
      size: project.typography.pageNumberSize,
      font: project.typography.pageNumberFont,
      align,
      bold: false,
      color: COLOR_MAP.black,
    });
  };

  // Compile active sections
  project.sections.forEach((sec: BookSection) => {
    if (!sec.enabled) return;

    // Check parity alignment before body starts
    if (sec.type === 'body' && pages.length % 2 === 0) {
      // If we need to start on an odd page, insert blank page
      pages.push(createPageSkeleton(true, false, true));
    }

    for (let r = 0; r < sec.repeatCount; r++) {
      const isBlank = sec.template === 'blank';
      const page = createPageSkeleton(sec.type === 'front', sec.type === 'back', isBlank);
      const bounds = getPageBounds(page);

      // Check for Page Overrides
      const override: PageOverride | undefined = project.pageOverrides[page.pageIndex];

      if (override?.isBlank) {
        page.isBlank = true;
        pages.push(page);
        continue;
      }

      // 1. Draw Section Templates
      if (!page.isBlank) {
        if (sec.template === 'titlePage' && r === 0) {
          // Title Page Layout
          page.elements.push({
            type: 'text',
            text: project.metadata.title,
            x: widthPt / 2,
            y: heightPt * 0.35,
            size: project.typography.titleSize,
            font: project.typography.titleFont,
            align: 'center',
            bold: true,
          });

          if (project.metadata.subtitle) {
            page.elements.push({
              type: 'text',
              text: project.metadata.subtitle,
              x: widthPt / 2,
              y: heightPt * 0.42,
              size: project.typography.subtitleSize,
              font: project.typography.subtitleFont,
              align: 'center',
              italic: true,
            });
          }

          if (project.metadata.author) {
            page.elements.push({
              type: 'text',
              text: `By ${project.metadata.author}`,
              x: widthPt / 2,
              y: heightPt * 0.65,
              size: project.typography.bodySize,
              font: project.typography.bodyFont,
              align: 'center',
            });
          }
        } else if (sec.template === 'belongsTo' && r === 0) {
          // Belongs to Page layout
          page.elements.push({
            type: 'text',
            text: 'This book belongs to:',
            x: widthPt / 2,
            y: heightPt * 0.4,
            size: project.typography.subtitleSize,
            font: project.typography.titleFont,
            align: 'center',
            bold: true,
          });
          page.elements.push({
            type: 'line',
            x1: widthPt * 0.25,
            y1: heightPt * 0.5,
            x2: widthPt * 0.75,
            y2: heightPt * 0.5,
            thickness: THICKNESS_MAP.medium,
            color: COLOR_MAP.black,
          });
        } else if (sec.template === 'copyright' && r === 0) {
          // Copyright page
          page.elements.push(
            {
              type: 'text',
              text: project.metadata.title,
              x: bounds.x,
              y: bounds.y + 40,
              size: 11,
              font: project.typography.titleFont,
              align: 'left',
              bold: true,
            },
            {
              type: 'text',
              text: `Copyright © ${project.metadata.publicationYear} ${project.metadata.author}`,
              x: bounds.x,
              y: bounds.y + 60,
              size: 9,
              font: project.typography.bodyFont,
              align: 'left',
            },
            {
              type: 'text',
              text: `All rights reserved. Published by ${project.metadata.publisher}.`,
              x: bounds.x,
              y: bounds.y + 80,
              size: 9,
              font: project.typography.bodyFont,
              align: 'left',
            }
          );
        } else if (sec.template === 'dedication' && r === 0) {
          // Dedication Page
          page.elements.push({
            type: 'text',
            text: '"Dedicated to the pursuit of curiosity."',
            x: widthPt / 2,
            y: heightPt * 0.45,
            size: project.typography.bodySize + 1,
            font: project.typography.bodyFont,
            align: 'center',
            italic: true,
          });
        } else if (sec.type === 'body') {
          // Draw standard pattern layout components
          const style = (override?.pageStyle || sec.template || 'blank') as PageStyle;
          page.elements.push({
            type: 'pattern',
            style,
            x: bounds.x,
            y: bounds.y,
            w: bounds.w,
            h: bounds.h,
            spacing: override?.customSpacing || project.theme.lineSpacing || 22,
            thickness: THICKNESS_MAP[project.theme.lineThickness] || THICKNESS_MAP.light,
            color: COLOR_MAP[project.theme.lineColor] || COLOR_MAP.gray,
          });
        }
      }

      // 2. Add header / footers
      if (sec.type === 'body') {
        addHeaderFooter(page);
      }

      // 3. Inject page overrides components if provided
      if (override?.components) {
        page.elements.push(...override.components);
      }

      pages.push(page);
    }
  });

  return pages;
}
