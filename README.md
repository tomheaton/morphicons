# morphicons

Icons with variants, weights and motion, for every framework.
The goal is SF Symbols for the web and beyond: one icon set, with the same variants and animations in React, React Native, Vue, Svelte and plain HTML.

```tsx
import { sun } from "morphicons/icons";
import { MorphIcon } from "morphicons/react";

export default function Icons() {
  return (
    <>
      <MorphIcon icon={sun} />
      <MorphIcon icon={sun} enclosure="square" />
      <MorphIcon icon={sun} enclosure="circle" fill />
    </>
  );
}
```

## Repository

| Path                  | What it is                                                                                                         |
| --------------------- | ------------------------------------------------------------------------------------------------------------------ |
| `packages/core`       | The engine. Plain TypeScript with no DOM or framework dependency. Private, and bundled into `morphicons`.          |
| `packages/morphicons` | The published package, with entry points for the core, the icons and React.                                        |
| `packages/mcp`        | `morphicons-mcp`, an MCP server for searching icons. Runs over stdio from npm, or over HTTP at `/mcp` on the site. |
| `apps/www`            | Landing page and docs, built with [Fumadocs](https://fumadocs.dev) on Astro.                                       |
| `examples/react`      | A Vite and React 19 app for trying the package.                                                                    |

## Development

You need Node.js 26 and pnpm 12.

```bash
pnpm install
pnpm dev
```

| Command          | What it does                                                       |
| ---------------- | ------------------------------------------------------------------ |
| `pnpm dev`       | Rebuilds the package on change and runs the docs and example apps. |
| `pnpm build`     | Builds every package and app.                                      |
| `pnpm test`      | Runs the tests.                                                    |
| `pnpm typecheck` | Type-checks every package and app.                                 |
| `pnpm check`     | Lints and checks formatting with Biome. `pnpm fix` applies fixes.  |
