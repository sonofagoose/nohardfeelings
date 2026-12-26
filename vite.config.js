import { defineConfig } from 'vite'

export default defineConfig({
  root: 'app',
  esbuild: { jsx: 'automatic', jsxImportSource: 'preact' },
  // Somebody's always got a phone from 2019 that's never been updated. Anything older gets told so, by public/old.js.
  build: { outDir: '../dist', emptyOutDir: true, target: ['chrome73', 'safari12.1', 'ios12.2', 'firefox68', 'edge79'], assetsInlineLimit: 0 },
})
