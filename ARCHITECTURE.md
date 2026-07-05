# Publishing Engine - Architecture Guide

This document describes the design principles, pipeline steps, and directory layout of the browser-based publishing engine.

---

## 1. Directory Structure

To keep the codebase modular, decoupled, and scalable, we follow this folder structure:

```text
booker/
├── book-specification.md      # Book Object & Schema rules contract
├── ARCHITECTURE.md            # System blueprints and layout architecture
├── AGENTS.md                  # Strict developer validation rules
├── src/
│   ├── types/
│   │   ├── publishing.ts      # .bookproj schemas, page definitions
│   │   └── tokens.ts          # Centralized Design Tokens (colors, lines, spacing)
│   ├── utils/
│   │   ├── layoutEngine.ts    # Concurrently expands sections and overrides
│   │   ├── pdfEngine.ts       # Prints PageDefinitions to PDF (using jsPDF)
│   │   └── validationEngine.ts# Evaluates project variables against KDP rules
│   ├── components/
│   │   ├── PreviewRenderer.tsx# Alternating double-spread SVG viewer
│   │   └── Wizard.tsx         # User workspace wizard and JSON loader
│   └── data/
│       └── templates.ts       # Section patterns configuration values
```

---

## 2. Dynamic Rendering Pipeline

The engine separates configuration from visual rendering:

```text
BookProject (.bookproj JSON)
           │
           ▼
     Layout Engine
 (Expands Section Repetitions & Applies Overrides)
           │
           ▼
   [Virtual Pages] (PageDefinition / VisualElement Arrays)
           │
     ┌─────┴─────┐
     ▼           ▼
SVG Preview   PDF Exporter
```

1. **BookProject**: Serializable representation of the document structure (no computed coordinates).
2. **Layout Engine**: Iterates over enabled sections, handles odd/even start boundaries, resolves design tokens, and parses specific page overrides to output a series of `PageDefinition` elements.
3. **SVG Preview**: Uses direct SVG node mapping. Perfect WYSIWYG match.
4. **PDF Exporter**: Translates coordinates to vector shapes via `jsPDF`. No rendering logic is duplicated between preview and compiler.

---

## 3. Scale-Up Guidelines

- **New Templates**: Do not write drawing code. Add new style keywords to `PageStyle` inside `src/types/publishing.ts`, add parameters to `src/data/templates.ts`, and map the drawing loops inside `src/components/PreviewRenderer.tsx` and `src/utils/pdfEngine.ts`.
- **New Exporters**: Exporters (e.g., EPUB, HTML, SVG, DOCX) should directly consume the `PageDefinition[]` array returned by `compileBook(project)` to guarantee visual output equivalence.
