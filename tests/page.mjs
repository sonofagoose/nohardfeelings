// One phone in a browser that can be shown any moment of any game. look.mjs takes pictures of it and says.mjs reads it.
import { createRequire } from 'node:module'
import { mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'
import { build } from 'vite'
const { chromium } = createRequire(import.meta.url)('playwright')

export async function onePhone(w = 390, h = 844) {
  const out = mkdtempSync(join(tmpdir(), 'nhf-lookb-'))
  writeFileSync(join(out, 'index.html'), '')
  await build({ configFile: false, logLevel: 'error', root: process.cwd(), base: './', esbuild: { jsx: 'automatic', jsxImportSource: 'preact' }, build: { outDir: out, emptyOutDir: true, assetsInlineLimit: 0, rollupOptions: { input: 'tests/look.jsx', output: { entryFileNames: 'look.js', assetFileNames: '[name][extname]' } } } })
  const types = { js: 'text/javascript', css: 'text/css', html: 'text/html', woff2: 'font/woff2', woff: 'font/woff' }
  const srv = createServer(async (q, s) => { const f = q.url === '/' ? null : q.url.slice(1).split('?')[0]; if (!f) { s.setHeader('content-type', 'text/html'); return s.end('<!doctype html><meta name=viewport content="width=device-width,initial-scale=1"><meta name=theme-color><link rel=stylesheet href=look.css><div id=app></div><script type=module src=look.js></script>') } try { s.setHeader('content-type', types[f.split('.').pop()] || 'text/plain'); s.end(await readFile(join(out, f))) } catch { s.statusCode = 404; s.end() } }).listen(0, '127.0.0.1')
  await new Promise((f) => srv.once('listening', f))
  const browser = await chromium.launch(), page = await (await browser.newContext({ viewport: { width: w, height: h }, hasTouch: true, isMobile: true, timezoneId: 'America/Chicago' })).newPage(), bad = []
  page.on('pageerror', (e) => bad.push(e.message)); page.on('console', (m) => m.type() === 'error' && !/404/.test(m.text()) && bad.push(m.text()))
  await page.goto(`http://127.0.0.1:${srv.address().port}/`); await page.waitForFunction(() => window.show)
  return { page, bad, close: async () => { await browser.close(); srv.close() } }
}
