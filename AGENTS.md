# Agent Instructions

## Commands
- Test all (Next.js app + `functions/src/`): `npm test`
- Lint / format: `npm run lint` / `npm run lint:fix`
- Type-check app: `npx tsc --noEmit` (excludes `functions/**`)
- Type-check functions: `./functions/node_modules/.bin/tsc -p functions/tsconfig.json --noEmit`
- Build functions: `npm --prefix functions run build`

## Testing Conventions
- Co-locate Jest unit tests next to the tested file (`*.test.ts` / `*.test.tsx`).
- Import test APIs (`describe`, `test`, `expect`, `jest`, etc.) explicitly from `@jest/globals`.
- Write test names in `"should..."` format.
- **Next.js `page.tsx` constraint:** Never export non-route helpers/reducers from `page.tsx` files (`.next/types` typegen forbids extra named exports). Extract testable helpers into co-located modules instead.
- Modules importing `MediaGridItemCardLabels` pull in `next/font/google` (`Roboto_Mono`); mock `next/font/google` in Jest tests that load them.

## `functions/` Setup
- Tests and linting for `functions/src/` run via the root `npm test` and `npm run lint` (`functions/package.json` intentionally has no `test` or `lint` scripts; `jest.config.js` ignores `/functions/lib/`).
- `functions/tsconfig.json` includes `src/**/*.test.ts` for type-checking, while `functions/tsconfig.build.json` (used by `npm --prefix functions run build`) excludes them so test files are not emitted to `functions/lib/`.
- `igdb-api-node` pulls in ESM `apicalypse`; in Jest tests, mock `igdb-api-node` or `../services/igdb` directly instead of calling `jest.requireActual`.
