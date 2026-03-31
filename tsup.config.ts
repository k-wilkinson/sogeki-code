import { defineConfig } from 'tsup';

export default defineConfig({
  entry: ['index.ts'],
  format: ['esm'],
  platform: 'node',
  target: 'node18',
  outDir: 'dist',
  splitting: false,
  bundle: true,
  // Keep npm packages external — Node resolves them natively.
  // Only bundle our own TS source files.
  noExternal: [],
  external: [
    // All non-relative imports are external
    /^[^./]/,
  ],
});
