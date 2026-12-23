# `@app/tsconfig`

Shared strict TypeScript configuration presets consumed by all `@app/*` workspace packages.

## Presets

- `@app/tsconfig/base.json` — Strict baseline compiler options shared across environments.
- `@app/tsconfig/library.json` — Preset for framework-agnostic library packages.
- `@app/tsconfig/preact.json` — Preset for Preact / browser applications.
- `@app/tsconfig/node.json` — Preset for Node.js scripts and CLI tooling.

## Usage

```json
{
  "extends": "../tsconfig/library.json",
  "compilerOptions": {
    "rootDir": "src",
    "outDir": "dist",
    "noEmit": true
  },
  "include": ["src/**/*.ts"]
}
```

## Scripts

```bash
npm run test --workspace=@app/tsconfig
npm run typecheck --workspace=@app/tsconfig
```
