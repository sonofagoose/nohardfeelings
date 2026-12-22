import { defineConfig } from 'vite'

export default defineConfig(({ mode }) => ({
  root: 'app',
  // the practice copy lives in a folder of somebody else's website; the real one has its own
  base: mode === 'practice' ? './' : '/',
  esbuild: { jsx: 'automatic', jsxImportSource: 'preact' },
  // "practice" is the copy without a room service behind it: pretend people only
  define: { __SERVER__: JSON.stringify(mode !== 'practice') },
  build: { outDir: '../dist', emptyOutDir: true, target: 'es2020', assetsInlineLimit: 0 },
}))
