# Existing Issues and Cleanup Tasks

This document tracks current bugs, type-safety gaps, and legacy code remaining in the project.

---

## 1. Core Architecture Bugs

### Bug 1: Wizard Core Page Count Update Failures [RESOLVED]
- **Symptom**: When changing the page count in Step 2, the wizard calls `updateSectionRepeat('ruled', val)`. However, if the current layout preset is Chess Logbook, Planner, or System Design, the body section's template is not `'ruled'` (it's `'chess'`, `'checklist'`, or `'split'`).
- **Impact**: The page count of the core body section fails to update, and instead the Notes section (which uses `'ruled'`) is modified.
- **Fix**: Update the body section repeat count using its type (`type === 'body'`) or section ID (`id === 'sec-body'`), rather than matching the template name. *Resolved by updating updateSectionRepeat to match type OR template dynamically.*

### Bug 2: Hardcoded Preset Configs in Wizard [RESOLVED]
- **Symptom**: Presets for Chess, System Design, and Planners are hardcoded in the `applyPreset` method of `Wizard.tsx`.
- **Impact**: Violates Rule 5 (Convert templates into config files).
- **Fix**: Refactor `src/data/templates.ts` to export structured presets conforming to the `.bookproj` format, and load them in `Wizard.tsx`. *Resolved by moving chess, planner, system design presets to BOOK_PRESETS map inside templates.ts config file.*

---

## 2. Legacy Code & Types Cleanup

### Task 1: Remove Obsolete `src/types/index.ts` [RESOLVED]
- **Symptom**: The old type file contains obsolete definitions (`TemplateConfig`, `TrimDetails` with old structure) that are no longer used by the refactored engine.
- **Impact**: Code confusion.
- **Fix**: Delete `src/types/index.ts` once `src/data/templates.ts` is refactored. *Resolved: src/types/index.ts has been deleted from the workspace.*
