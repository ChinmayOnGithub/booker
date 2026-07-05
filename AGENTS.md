<!-- BEGIN:nextjs-agent-rules -->
# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` before writing any code. Heed deprecation notices.
<!-- END:nextjs-agent-rules -->

# Engine Architecture Constraints

- **Unified State**: The application MUST rely exclusively on the `BookProject` format (`.bookproj` schema defined in `src/types/publishing.ts`) as the single source of truth.
- **WYSIWYG Parity**: Drawing logic is strictly prohibited in exporters. The preview and exporters must consume identical `PageDefinition` elements from `src/utils/layoutEngine.ts`.
- **Design Tokens**: Do not use magic numbers for padding, colors, margins, or weights. Reference token values in `src/types/tokens.ts`.
- **Spread Virtualization**: The rendering pipeline must only mount active/adjacent spreads in the DOM to ensure fast operation for books exceeding 1,000 pages.
- **Validation**: Any modifications to book structures must pass validation tests in `src/utils/validationEngine.ts`.

# Clean Code & Professional Industry Standards

- **TypeScript Strictness**: Avoid using `any` casts. Ensure complete and exact type descriptions for interfaces and state models.
- **Robust Error Handling**: Wrap network requests, file reads, and JSON parsing operations in `try-catch` blocks with user-facing alerts and graceful fallbacks.
- **Performance & Virtualization**: Avoid heavy DOM updates. Only mount active/adjacent pages and spreads. Asynchronous blocks that calculate coordinates or parse fonts must offer immediate UI loading status (e.g., progress spinners).
- **Accessibility (a11y)**: All custom controls, text buttons, and hover tooltips (`Info` elements) must include descriptive attributes (such as `aria-label`, `role`, or native `title`) to remain screen-reader accessible.
- **Test Parity**: Ensure any changes to compiler core math or layout coordinates are covered by corresponding unit test updates inside `*.test.ts` suites.
- **Zero Debug Remnants**: Remove all temporary logging (`console.log`) or dry-run scripts before completing tasks.
