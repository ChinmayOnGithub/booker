# Book Specification Blueprint

This document acts as the formal contract for the printable book publishing engine. Every feature, template, and rendering block must fit this specification.

---

## 1. Unified Book Object Schema

The entire application state revolves around a single `Book` object. All UI forms edit this object. No state is stored independently.

```typescript
interface Book {
  id: string;
  name: string;
  metadata: {
    title: string;
    subtitle: string;
    author: string;
    publisher: string;
    edition: string;
    language: string;
    publicationYear: string;
    interiorType: string; // e.g. "notebook", "planner", "journal", "workbook", "chess", "custom"
  };
  printing: {
    trimSize: '5x8' | '5.5x8.5' | '6x9' | '7x10' | '8.5x11';
    paperType: 'white' | 'cream' | 'color';
    bleed: boolean;
    marginType: 'automatic' | 'custom';
    mirrorMargins: boolean;
    customMargins: { top: number; bottom: number; inner: number; outer: number };
    pageCount: number;
  };
  sections: {
    frontMatter: {
      titlePage: boolean;
      copyrightPage: boolean;
      dedication: boolean;
      instructions: boolean;
      belongsTo: boolean;
      // ... content texts ...
    };
    body: {
      category: string;
      pageStyle: string; // "ruled", "dot-grid", "checklist", etc.
    };
    backMatter: {
      notes: boolean;
      notesPageCount: number;
      thankYou: boolean;
    };
  };
  typography: {
    preset: 'classic' | 'modern' | 'minimal' | 'academic' | 'technical' | 'elegant';
    fontSize: {
      title: number;
      subtitle: number;
      header: number;
      footer: number;
      body: number;
      pageNumber: number;
    };
  };
}
```

---

## 2. Document Generation Pipeline

High-level sections compile into abstract components. The rendering engines draw those components without knowing the high-level book details.

```text
Book Config ──> Layout Engine ──> [Virtual Page Definitions] ──> Render Output (SVG Preview / jsPDF)
```

### Component Definition Blocks:
- **Header/Footer**: Repeated text elements aligned to margins.
- **Ruled Area**: Horizontal lines drawn with exact thickness and colors.
- **Dot Grid Area**: Tiny dots drawn in offset coordinate systems.
- **Checklist Slots**: Checkbox shapes and line rows.
- **Storyboard Frames**: Outlined rectangular boxes.
- **Chess Board Matrix**: 8x8 checkerboard diagrams.
- **Text Paragraphs**: Multi-line strings with font size, bold/italic styles.

---

## 3. The 8-Step Wizard Flow

1. **Book Type**: Select the base preset (Journal, Chess Book, Lab Notes, etc.) and view initial parameters.
2. **Printing**: Customize KDP specifications (Trim size, page count, cream/white paper, margins).
3. **Book Structure**: Set page order checkboxes across Front, Body, and Back Matter.
4. **Section Config**: Input content fields only for active Front/Back pages (e.g. Dedication text).
5. **Typography**: Select one of the 7 professional pairings (e.g. Classic = EB Garamond + Inter) to prevent style clashes.
6. **Body Style**: Tweak lines, margins, header text, and page numbering settings.
7. **Validation**: Check margin parameters, parity limits, and bleed lines against KDP standards.
8. **Export**: Preview full book statistics and download the compiled print PDF.

---

## 4. 100% WYSIWYG Font & Spread Parity

To ensure that what the user sees in the browser matches the printed output, we enforce two rules:
- **Double Page Spread**: The preview shows both left (even) and right (odd) pages side-by-side. This visualizes mirrored margins (gutters) correctly.
- **Standard Font Families**: Fonts are mapped to PDF-native fonts in both Preview and PDF compilers.
  - Serif presets (`EB Garamond`, `Baskerville`, `Georgia`) map to `times` (Times New Roman).
  - Sans-serif presets (`Inter`, `Source Sans`, `IBM Plex Sans`) map to `helvetica`.
  - Monospace presets map to `courier`.
This ensures line-wrapping, spacing, and sizing matches exactly between SVG previews and exported PDFs.
