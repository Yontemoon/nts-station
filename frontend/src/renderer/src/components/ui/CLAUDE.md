### UI components

Thin React wrappers around DaisyUI 5 classes. Match the existing files (`button.tsx`, `input.tsx`, `range.tsx`) when adding one.

- **Playground:** every component added or changed here must also be shown in `routes/_authed/playground.tsx`, covering all its variants, sizes, shapes and states (disabled, loading, etc.). Add any new variant to the page's typed lists.
- **Class names:** write out full DaisyUI class names (`'btn-primary'`), never interpolate them (`` `btn-${variant}` ``). Tailwind scans the source for literal class names and drops any it can't find.
- **Variants and sizes:** keep them in `as const` maps (`VARIANTS`, `SIZES`, `SHAPES`) and type the props as `keyof typeof VARIANTS`. Use `''` for the `default` entry.
- **Props:** extend the native element's attributes (`ButtonHTMLAttributes<HTMLButtonElement>`, etc.) and spread the rest onto the element, so callers can pass any normal attribute. If a prop replaces a native one (e.g. `size` on `<input>`), `Omit` it from the base type.
- **Class merging:** build the class list as an array, `.filter(Boolean).join(' ')`, with the caller's `className` last.
- **Sub-components:** parts that only make sense inside a parent (e.g. `CardTitle`, `FieldsetLegend`) live in the parent's file.
- **No app logic:** no stores, `window.api` or routing here. These components must render on their own, e.g. in the playground or a future Storybook.
