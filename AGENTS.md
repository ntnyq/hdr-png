# Repository Guidelines

## Project Structure

`hdr-png` converts SDR images to HDR PNGs in the browser. Keep the package free of runtime dependencies.

- `src/index.ts` exports the public API. `src/core.ts` coordinates conversion, `src/color.ts` handles color transforms, and `src/png.ts` encodes PNGs.
- `src/profile.ts` embeds the compressed Rec. 2100 PQ ICC profile. Follow the steps in `README.md` to regenerate it.
- `tests/index.test.ts` verifies conversion through the public API. The build writes generated files to `dist/`. Avoid editing them by hand.

## Development and Build Commands

Use the latest Node.js LTS release and the pnpm version pinned in `package.json`. Run these commands from the repository root.

| Command                          | Purpose                                                               |
| -------------------------------- | --------------------------------------------------------------------- |
| `pnpm install --frozen-lockfile` | Install dependencies from the lockfile.                               |
| `pnpm run dev`                   | Run tsdown in watch mode to rebuild on changes.                       |
| `pnpm run build`                 | Generate the ES module and TypeScript declarations.                   |
| `pnpm run format`                | Format files with Oxfmt.                                              |
| `pnpm run release:check`         | Check formatting, run Oxlint, check types, and run tests in sequence. |

## Coding Style and Naming

Use two-space indentation, single quotes, trailing commas, and LF line endings in TypeScript. Omit semicolons. Oxfmt targets an 80-character line width.

Use camelCase for functions (`toHdrPng`), PascalCase for types (`HdrPngOptions`), and UPPER_SNAKE_CASE for constants (`HDR_MODE`).

## Testing Guidelines

Name test files `tests/*.test.ts`. Run `pnpm run test` to execute the full Vitest suite once. The project has no configured coverage threshold.

Reuse `image()` to create small pixel samples and `parse()` to validate PNG chunks and their CRCs. For color changes, assert the decoded pixel values. Include a regression test that reproduces each bug you fix.

## Commits and Pull Requests

Follow the English `type: summary` format used in `chore: init commit`. For example, use `fix: preserve alpha in HDR output`.

Run `pnpm run release:check` and `pnpm run build` before opening a pull request against `main`. Describe behavior changes, report local check results, and link related issues. For visible changes, include a sample input and before-and-after images when practical.

## Agent Rules

Run type-check scripts such as `pnpm run typecheck` and TypeScript compiler commands directly. Preserve their original output and exit status.

When adding or modifying source code or dotenv files, follow the [comment guidelines](.agents/rules/comments.md) and use the global `$add-comments` skill before final checks.
