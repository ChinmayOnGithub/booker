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
  let widthPt = trimDetails.widthPt;
  let heightPt = trimDetails.heightPt;
  
  if (project.printing.bleed) {
    widthPt += 9;  // +0.125" on outer edge
    heightPt += 18; // +0.125" top and +0.125" bottom
  }

  const { defaultMargins } = trimDetails;

  // Resolve margins
  const margins =
    project.printing.marginType === 'automatic'
      ? defaultMargins
      : project.printing.customMargins;

  // Track page counter
  let pageCounter = 1;

  // Helper: Create empty page skeleton
  const createPageSkeleton = (isFront: boolean, isBack: boolean, isBlank: boolean, sectionId?: string, sectionRepeatIndex?: number): PageDefinition => {
    const isRightPage = pageCounter % 2 !== 0;
    const page: PageDefinition = {
      pageIndex: pageCounter,
      isRightPage,
      isFrontMatter: isFront,
      isBackMatter: isBack,
      isBlank,
      elements: [],
      sectionId,
      sectionRepeatIndex,
    };
    pageCounter++;
    return page;
  };

  // Helper: Get layout bounding boxes (resolved mirror margins)
  const getPageBounds = (p: PageDefinition) => {
    const isRight = p.isRightPage;
    const useMirror = project.printing.mirrorMargins;

    let leftMargin = useMirror ? (isRight ? margins.inner : margins.outer) : margins.inner;
    let rightMargin = useMirror ? (isRight ? margins.outer : margins.inner) : margins.outer;
    let topMargin = margins.top;
    let bottomMargin = margins.bottom;

    if (project.printing.bleed) {
      topMargin += 9;
      bottomMargin += 9;
      if (isRight) {
        rightMargin += 9; // outer edge bleed on right page
      } else {
        leftMargin += 9;  // outer edge bleed on left page
      }
    }

    return {
      x: leftMargin,
      y: topMargin,
      w: widthPt - leftMargin - rightMargin,
      h: heightPt - topMargin - bottomMargin,
    };
  };

  // Helper: Add Headers / Footers to virtual page
  const addHeaderFooter = (p: PageDefinition) => {
    if (p.isBlank) return;

    const bounds = getPageBounds(p);
    const headerY = bounds.y + project.typography.headerSize;
    const footerY = bounds.y + bounds.h - 12;

    const override = project.pageOverrides[p.pageIndex];

    // Draw header rule or text
    const headerText = override?.customHeader !== undefined ? override.customHeader : project.metadata.title;
    if (headerText) {
      let align: 'left' | 'center' | 'right' = p.isRightPage ? 'right' : 'left';
      if (override?.headerAlign) {
        align = override.headerAlign;
      }

      let headerX = bounds.x;
      if (align === 'center') {
        headerX = bounds.x + bounds.w / 2;
      } else if (align === 'right') {
        headerX = bounds.x + bounds.w;
      }

      p.elements.push({
        type: 'text',
        text: headerText.toUpperCase(),
        x: headerX,
        y: headerY,
        size: project.typography.headerSize,
        font: project.typography.headerFont,
        align,
        bold: true,
        color: COLOR_MAP.gray,
        context: 'header',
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
      context: 'footer',
    });

    // 1. Draw page number
    let pageNumText = `${p.pageIndex}`;
    if (project.typography.startPageNumberAtBody) {
      const frontMatterCount = pages.filter((prevPage) => prevPage.isFrontMatter).length;
      pageNumText = `${p.pageIndex - frontMatterCount}`;
    }
    const pageNumAlign: 'left' | 'center' | 'right' = p.isRightPage ? 'right' : 'left';
    let pageNumX = bounds.x;
    if (pageNumAlign === 'right') {
      pageNumX = bounds.x + bounds.w;
    }
    p.elements.push({
      type: 'text',
      text: pageNumText,
      x: pageNumX,
      y: footerY + 6,
      size: project.typography.pageNumberSize,
      font: project.typography.pageNumberFont,
      align: pageNumAlign,
      bold: false,
      color: COLOR_MAP.black,
      context: 'page-number',
    });

    // 2. Draw custom footer override if defined
    if (override?.customFooter) {
      let footerAlign: 'left' | 'center' | 'right' = 'center';
      if (override.footerAlign) {
        footerAlign = override.footerAlign;
      }

      let footerX = bounds.x + bounds.w / 2;
      if (footerAlign === 'left') {
        footerX = bounds.x;
      } else if (footerAlign === 'right') {
        footerX = bounds.x + bounds.w;
      }

      p.elements.push({
        type: 'text',
        text: override.customFooter,
        x: footerX,
        y: footerY + 6,
        size: project.typography.footerSize || 8,
        font: project.typography.footerFont || project.typography.headerFont,
        align: footerAlign,
        bold: false,
        color: COLOR_MAP.gray,
        context: 'footer',
      });
    }
  };

  // Compile active sections
  project.sections.forEach((sec: BookSection) => {
    if (!sec.enabled) return;

    // Check parity alignment before body starts (must start on a right-hand odd page)
    if (sec.type === 'body' && pages.length % 2 !== 0) {
      // If the current page count is odd, the next page would be even (left-hand).
      // Insert a blank page to push the body start to the next right-hand page.
      pages.push(createPageSkeleton(true, false, true, `parity-${sec.id}`, 0));
    }

    for (let r = 0; r < sec.repeatCount; r++) {
      const isBlank = sec.template === 'blank';
      const page = createPageSkeleton(sec.type === 'front', sec.type === 'back', isBlank, sec.id, r);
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
          // Title Page Layout — all coordinates relative to safe live area (bounds)
          const centerX = bounds.x + bounds.w / 2;
          page.elements.push({
            type: 'text',
            text: project.metadata.title,
            x: centerX,
            y: bounds.y + bounds.h * 0.30,
            size: project.typography.titleSize,
            font: project.typography.titleFont,
            align: 'center',
            bold: true,
            context: 'title',
          });

          if (project.metadata.subtitle) {
            page.elements.push({
              type: 'text',
              text: project.metadata.subtitle,
              x: centerX,
              y: bounds.y + bounds.h * 0.40,
              size: project.typography.subtitleSize,
              font: project.typography.subtitleFont,
              align: 'center',
              italic: true,
              context: 'subtitle',
            });
          }

          if (project.metadata.author) {
            page.elements.push({
              type: 'text',
              text: `By ${project.metadata.author}`,
              x: centerX,
              y: bounds.y + bounds.h * 0.62,
              size: project.typography.bodySize,
              font: project.typography.bodyFont,
              align: 'center',
              context: 'author',
            });
          }
        } else if (sec.template === 'belongsTo' && r === 0) {
          // Belongs-to Page — centred within live area
          const centerX = bounds.x + bounds.w / 2;
          page.elements.push({
            type: 'text',
            text: 'This book belongs to:',
            x: centerX,
            y: bounds.y + bounds.h * 0.38,
            size: project.typography.subtitleSize,
            font: project.typography.titleFont,
            align: 'center',
            bold: true,
            context: 'belongsTo',
          });
          page.elements.push({
            type: 'line',
            x1: bounds.x + bounds.w * 0.15,
            y1: bounds.y + bounds.h * 0.50,
            x2: bounds.x + bounds.w * 0.85,
            y2: bounds.y + bounds.h * 0.50,
            thickness: THICKNESS_MAP.medium,
            color: COLOR_MAP.black,
            context: 'belongsTo',
          });
        } else if (sec.template === 'copyright' && r === 0) {
          // Copyright page — positioned within safe live area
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
              context: 'copyright',
            },
            {
              type: 'text',
              text: `Copyright © ${project.metadata.publicationYear} ${project.metadata.author}`,
              x: bounds.x,
              y: bounds.y + 60,
              size: 9,
              font: project.typography.bodyFont,
              align: 'left',
              context: 'copyright',
            },
            {
              type: 'text',
              text: `All rights reserved. Published by ${project.metadata.publisher}.`,
              x: bounds.x,
              y: bounds.y + 80,
              size: 9,
              font: project.typography.bodyFont,
              align: 'left',
              context: 'copyright',
            }
          );
        } else if (sec.template === 'dedication' && r === 0) {
          // Dedication Page — centred within live area
          const dedicationText = typeof sec.settings.dedicationText === 'string' && sec.settings.dedicationText.trim()
            ? sec.settings.dedicationText
            : '"Dedicated to the pursuit of curiosity."';
          page.elements.push({
            type: 'text',
            text: dedicationText,
            x: bounds.x + bounds.w / 2,
            y: bounds.y + bounds.h * 0.42,
            size: project.typography.bodySize + 1,
            font: project.typography.bodyFont,
            align: 'center',
            italic: true,
            context: 'dedication',
          });
        } else if (sec.type === 'body') {
          // Draw standard pattern layout components
          const style = (override?.pageStyle || sec.template || 'blank') as PageStyle;
          
          // Shrink template drawing zone vertically to make room for header and footer and prevent overlapping
          const headerText = override?.customHeader !== undefined ? override.customHeader : project.metadata.title;
          const hasHeader = !!headerText;
          const hasFooter = true; // page numbers are always drawn in the footer bounds
          
          const patternY = bounds.y + (hasHeader ? 28 : 0);
          const patternH = bounds.h - (hasHeader ? 28 : 0) - (hasFooter ? 28 : 0);

          page.elements.push({
            type: 'pattern',
            style,
            x: bounds.x,
            y: patternY,
            w: bounds.w,
            h: patternH,
            spacing: override?.customSpacing || project.theme.lineSpacing || 22,
            thickness: THICKNESS_MAP[project.theme.lineThickness] || THICKNESS_MAP.light,
            color: COLOR_MAP[project.theme.lineColor] || COLOR_MAP.gray,
            context: 'body-style',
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

  // Pass 2: Handle dynamic Table of Contents (TOC) page content (Task 30 & 88)
  const sectionStarts: { name: string; pageNumber: number }[] = [];
  const processedSecIds = new Set<string>();

  pages.forEach((p) => {
    if (p.sectionId && !processedSecIds.has(p.sectionId)) {
      processedSecIds.add(p.sectionId);
      const section = project.sections.find((s) => s.id === p.sectionId);
      if (
        section &&
        section.enabled &&
        !['titlePage', 'copyright', 'belongsTo', 'toc'].includes(section.template)
      ) {
        sectionStarts.push({
          name: section.name,
          pageNumber: p.pageIndex + 1,
        });
      }
    }
  });

  pages.forEach((page) => {
    const section = page.sectionId ? project.sections.find((s) => s.id === page.sectionId) : null;
    const isTOCPage = section && section.template === 'toc';
    if (isTOCPage) {
      // getPageBounds is defined at line 56 inside compileBook
      const bounds = getPageBounds(page);
      page.elements = []; // Clear skeleton elements for this page

      // 1. Draw Title
      page.elements.push({
        type: 'text',
        text: 'Table of Contents',
        x: bounds.x + bounds.w / 2,
        y: bounds.y + 40,
        size: project.typography.titleSize - 2,
        font: project.typography.titleFont,
        align: 'center',
        bold: true,
        context: 'toc-title',
      });

      // 2. Draw Table Entries
      let currY = bounds.y + 80;
      sectionStarts.forEach((entry) => {
        if (currY > bounds.y + bounds.h - 40) return; // Prevent layout overflow

        // Section name on the left (clickable)
        page.elements.push({
          type: 'text',
          text: entry.name,
          x: bounds.x,
          y: currY,
          size: project.typography.bodySize,
          font: project.typography.bodyFont,
          align: 'left',
          linkPageNumber: entry.pageNumber,
        });

        // Page number on the right (clickable)
        page.elements.push({
          type: 'text',
          text: String(entry.pageNumber),
          x: bounds.x + bounds.w,
          y: currY,
          size: project.typography.bodySize,
          font: project.typography.bodyFont,
          align: 'right',
          linkPageNumber: entry.pageNumber,
        });

        // Dot leaders in between
        const nameEstimateWidth = entry.name.length * 5.2;
        const numEstimateWidth = String(entry.pageNumber).length * 5.5;
        const lineStartX = bounds.x + nameEstimateWidth + 8;
        const lineEndX = bounds.x + bounds.w - numEstimateWidth - 8;
        if (lineEndX > lineStartX) {
          page.elements.push({
            type: 'line',
            x1: lineStartX,
            y1: currY - 1.5,
            x2: lineEndX,
            y2: currY - 1.5,
            thickness: 0.5,
            color: '#888888',
            context: 'toc-leader',
          });
        }

        currY += 24; // Row vertical padding
      });
    }
  });

  return pages;
}

export function migratePageOverrides(project: BookProject, newSections: BookSection[]): Record<number, PageOverride> {
  const oldPages = compileBook(project);
  const newProject = { ...project, sections: newSections };
  const newPages = compileBook(newProject);

  const overrideMap = new Map<string, PageOverride>();
  oldPages.forEach((page) => {
    const override = project.pageOverrides[page.pageIndex];
    if (override && page.sectionId !== undefined && page.sectionRepeatIndex !== undefined) {
      const key = `${page.sectionId}:${page.sectionRepeatIndex}`;
      overrideMap.set(key, override);
    }
  });

  const newOverrides: Record<number, PageOverride> = {};
  newPages.forEach((page) => {
    if (page.sectionId !== undefined && page.sectionRepeatIndex !== undefined) {
      const key = `${page.sectionId}:${page.sectionRepeatIndex}`;
      const override = overrideMap.get(key);
      if (override) {
        newOverrides[page.pageIndex] = override;
      }
    }
  });

  return newOverrides;
}
