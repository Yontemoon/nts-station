### Typescript

- **General:**
  - Prefer kebab case for ALL TS and TSX files.
  - Comments explain **why**, not what. No comments that just describing the code.
- **Exports:**
  - Prefer a single export list at the bottom of the file (`export { fetchEpisode, fetchTracklist }`) over `export` on each declaration. Exported types go in a matching `export type { ... }` list. See `server/src/lib/constant.ts`.
  - Exception: TanStack Router route files keep `export const Route = createFileRoute(...)`, because the route generator looks for that exact form.
- **Types & declarations:**
  - Prefer `types` over `interface`

### Frontend

- New or changed components in `frontend/src/renderer/src/components/ui/` must also be shown in `frontend/src/renderer/src/routes/_authed/playground.tsx`. See `components/ui/CLAUDE.md` for the full conventions.
