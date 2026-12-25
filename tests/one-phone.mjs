// One real page, playing. The quick way to see that the screens and the game agree.
//   npm run build:practice && node tests/one-phone.mjs 7 [days] [folder for pictures]
import { createRequire } from 'node:module'
import { createServer } from 'node:http'
import { mkdirSync } from 'node:fs'
import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { move } from './thumbs.mjs'
const { chromium } = createRequire(import.meta.url)('playwright')
const N = Number(process.argv[2] || 7), days = process.argv[3] === 'days', shots = process.argv[days ? 4 : 3]
const [W, H] = (process.env.SIZE || '390x780').split('x').map(Number)
if (shots) mkdirSync(shots, { recursive: true })
const types = { js: 'text/javascript', css: 'text/css', html: 'text/html', woff2: 'font/woff2', woff: 'font/woff', png: 'image/png', webmanifest: 'application/json' }
const srv = createServer(async (q, s) => { const f = q.url === '/' ? 'index.html' : q.url.slice(1).split('?')[0]; try { const b = await readFile(join('dist', f)); s.setHeader('content-type', types[f.split('.').pop()] || 'text/plain'); s.end(b) } catch { s.statusCode = 404; s.end() } }).listen(0, '127.0.0.1')
await new Promise((f) => srv.once('listening', f))
const browser = await chromium.launch(), page = await (await browser.newContext({ viewport: { width: W, height: H }, hasTouch: true, isMobile: true })).newPage(), bad = []
page.on('pageerror', (e) => bad.push(e.message)); page.on('console', (m) => m.type() === 'error' && bad.push(m.text()))
await page.goto(`http://127.0.0.1:${srv.address().port}/`)
await page.getByRole('button', { name: 'Practice with pretend people' }).click(); await page.fill('#name', 'Kid')
for (let i = 7; i !== N; i += Math.sign(N - 7)) await page.getByRole('button', { name: N > 7 ? 'More' : 'Fewer' }).click()
if (days) await page.getByRole('button', { name: 'One round a day' }).click()
await page.locator('button[type=submit]').click()
const t0 = Date.now(), heads = []; let idle = 0, n = 0
while (Date.now() - t0 < 200e3) {
  const did = await move(page), show = await page.locator('.foot > .btn.wide:disabled').count(), h = await page.evaluate(() => (document.querySelector('.end') ? 'END ' : '') + (document.querySelector('h1.big')?.textContent || ''))
  if (h !== heads[heads.length - 1]) { heads.push(h); if (shots) { await page.waitForTimeout(500); await page.screenshot({ path: join(shots, String(++n).padStart(3, '0') + '.png') }) } }
  if (h.startsWith('END ')) break
  idle = did || show ? 0 : idle + 1; if (idle > 4) { await page.getByRole('button', { name: 'Skip ahead' }).click().catch(() => {}); idle = 0 }
  await page.waitForTimeout(120)
}
const wide = await page.evaluate(() => document.scrollingElement.scrollWidth - innerWidth)
console.log(heads.join(' | ')); console.log(`${heads.length} screens in ${Math.round((Date.now() - t0) / 1000)}s. ${wide > 0 ? `Too wide by ${wide}. ` : ''}${bad.length ? 'ERRORS: ' + [...new Set(bad)].slice(0, 6).join(' | ') : 'No errors.'}`)
await browser.close(); srv.close()
