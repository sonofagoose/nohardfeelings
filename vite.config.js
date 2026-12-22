import { defineConfig } from 'vite'

export default defineConfig(({ mode }) => ({
  root: 'app',
  // the practice copy lives in a folder of somebody else's website; the real one has its own
  base: mode === 'practice' ? './' : '/',
  esbuild: { jsx: 'automatic', jsxImportSource: 'preact' },
  // "practice" is the copy without a room service behind it: pretend people only
  define: { __SERVER__: JSON.stringify(mode !== 'practice') },
  // Somebody's always got a phone from 2019 that's never been updated. Anything older gets told so, by public/old.js.
  build: { outDir: '../dist', emptyOutDir: true, target: ['chrome73', 'safari12.1', 'ios12.2', 'firefox68', 'edge79'], assetsInlineLimit: 0 },
}))
