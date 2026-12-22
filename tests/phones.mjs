// The whole thing for real: the room service on this machine and as many phones as you like, each its own browser.
//   npm run build && node tests/phones.mjs 7 [folder for pictures]
import { spawn } from 'node:child_process'
import { mkdtempSync, mkdirSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { createRequire } from 'node:module'
const { chromium } = createRequire(import.meta.url)('playwright')

const N = Number(process.argv[2] || 7), shots = process.argv[3], port = 8800 + N, at = `http://127.0.0.1:${port}`
const NAMES = ['Ren', 'Tasha', 'Theo', 'Wes', 'Priya', 'Odell', 'Kelsey', 'Dom', 'Gloria', 'Hollis', 'Mina', 'Bea', 'Ray', 'Simone', 'Greg', 'Imani', 'Fern', 'Sam', 'Lorna', 'Christopher J']
if (shots) mkdirSync(shots, { recursive: true })
const srv = spawn('npx', ['wrangler', 'dev', '--port', String(port), '--ip', '127.0.0.1', '--inspector-port', '0', '--var', 'TEST_CLOCK:1', '--persist-to', mkdtempSync(join(tmpdir(), 'nhf-'))], { env: { ...process.env, CI: '1', WRANGLER_SEND_METRICS: 'false' }, detached: true })
let noise = ''; srv.stdout.on('data', (d) => (noise += d)); srv.stderr.on('data', (d) => (noise += d))
const wait = (ms) => new Promise((r) => setTimeout(r, ms)), pick = (a) => a[Math.floor(Math.random() * a.length)]
const problems = [], done = async (code) => { await browser?.close().catch(() => {}); try { process.kill(-srv.pid, 'SIGTERM') } catch {} process.exit(code) }
let browser
setTimeout(() => { console.log('took too long'); done(1) }, 9 * 60e3)
for (let i = 0; i < 100; i++) { try { if ((await fetch(at)).ok) break } catch {} await wait(300); if (i === 99) { console.log(noise.slice(-1500)); await done(1) } }
browser = await chromium.launch()

async function phone(name) {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 780 }, hasTouch: true, isMobile: true }), page = await ctx.newPage(), p = { name, page, ctx, bytes: 0, most: 0, full: 0 }
  page.on('pageerror', (e) => problems.push(`${name}: ${e.message}`)); page.on('console', (m) => m.type() === 'error' && problems.push(`${name}: ${m.text()}`))
  page.on('websocket', (ws) => ws.on('framereceived', (f) => { const n = String(f.payload).length; p.bytes += n; p.most = Math.max(p.most, n); if (String(f.payload).includes('"full":1')) p.full++ }))
  return p
}
const tap = (p, text) => p.page.getByRole('button', { name: text, exact: false }).first().click({ timeout: 8000 })
async function join_(p, code) { await p.page.goto(at + '/' + (Math.random() < 0.5 ? code : '')); if (await p.page.getByRole('button', { name: 'I’ve got a code' }).count()) { await tap(p, 'I’ve got a code'); await p.page.fill('#code', code.replace('-', ' ')); await tap(p, 'Next') } await p.page.fill('#name', p.name); await tap(p, 'I’m in') }

// what somebody with thumbs does next
const move = (page) => page.evaluate(() => {
  const all = (s) => [...document.querySelectorAll(s)].filter((x) => !x.disabled), any = (a) => a[Math.floor(Math.random() * a.length)], say = (e, w) => { e.click(); return w }, spot = document.body.dataset.spot
  if (document.querySelector('.hold')) return say(any(all('.hold .btn')), 'carry on')
  const line = all('.sheet .bubble'); if (line.length) return say(any(line), 'said something')
  if (document.querySelector('.sheet')) return say(document.querySelector('.sheet .x'), 'closed it')
  const ask = all('.ask .btn.ink'); if (ask.length) return say(any(ask), 'let them in')
  const things = all('.thing'); if (things.length) return say(things[0], 'last words')
  const sure = all('.sure .btn.red'); if (sure.length) return say(sure[0], 'cut')
  const chop = all('.cutme'); if (chop.length) return document.querySelector('.cutting') ? null : say(any(chop), 'the Knife')
  const ok = all('.foot > .btn').find((b) => /^(Okay|Fine|Go again)$/.test(b.textContent)); if (ok) return say(ok, 'okay')
  const saves = all('.row .btn.go'); if (saves.length) return Math.random() < 0.3 ? say(any(all('.gotbtn')), 'told') : say(any(saves), 'saved')
  const floor = all('.floor .pair:not(.small) .btn, .floorish .pair:not(.small) .btn').filter((b) => /^(Grab it|Leave it)$/.test(b.textContent)); if (floor.length) return say(any(floor), 'tapped')
  const pk = all('.scene .picks .btn'); if (pk.length && !pk.some((b) => b.getAttribute('aria-pressed') === 'true')) return say(any(pk), 'picked')
  return null
})
const seen = new Set()
async function shoot(p) {
  if (!shots) return
  const k = await p.page.evaluate(() => (document.querySelector('.sheet:not(.hold *)') ? null : document.body.dataset.spot + ' ' + (document.querySelector('h1.big')?.textContent || 'x').replace(/[A-Z][a-z]+( J)?/g, 'N').slice(0, 26)))
  if (!k || seen.has(k)) return; seen.add(k); await wait(900); await p.page.screenshot({ path: join(shots, `${String(seen.size).padStart(2, '0')}-${p.name}.png`) }).catch(() => {})
}

const all = []; for (let i = 0; i < N; i++) all.push(await phone(NAMES[i]))
const t0 = Date.now(), host = all[0]
await host.page.goto(at); if (shots) await host.page.screenshot({ path: join(shots, '00-home.png') })
await tap(host, 'Start a game'); await host.page.fill('#name', host.name); await tap(host, 'Make the room'); await host.page.waitForURL(/\/\w+-\w+$/); const code = host.page.url().split('/').pop()
await Promise.all(all.slice(1).map((p) => join_(p, code)))
await host.page.waitForFunction((n) => document.querySelectorAll('.door li').length === n, N, { timeout: 15000 })
await wait(400); await shoot(host); if (N > 1) await shoot(all[1])
console.log(`${N} phones in ${code.toUpperCase()} after ${((Date.now() - t0) / 1000).toFixed(1)}s`)
await host.page.locator('.btn.go').click()
let last = '', idle = 0, loops = 0, extra = N >= 6 ? ['late', 'reload', 'newphone', 'offline'] : ['reload'], tried = 0
const skip = (ms) => host.page.evaluate(async ([c, ms]) => { const k = JSON.parse(localStorage.getItem('nhf.games'))[c]; await fetch(`/api/r/${c}/skip`, { method: 'POST', headers: { 'content-type': 'application/json', authorization: 'Bearer ' + k.key }, body: JSON.stringify({ ms }) }) }, [code.replace('-', '').toUpperCase(), ms])
for (;;) {
  loops++
  const did = (await Promise.all(all.map(async (p) => { await shoot(p); return move(p.page).catch(() => null) }))).filter(Boolean)
  const now = await host.page.evaluate(() => (document.querySelector('.end') ? 'END ' : '') + (document.querySelector('h1.big')?.textContent || ''))
  if (now !== last && process.env.STORY) console.log('  ' + now); last = now
  if (now.startsWith('END ')) break
  idle = did.length ? 0 : idle + 1
  if (idle >= 2) { await skip(6000); idle = 0 }
  if (loops === 12 * (tried + 1) && extra[tried]) {
    const what = extra[tried++]
    if (what === 'reload') { await all[1].page.reload(); await all[1].page.waitForSelector('.bar', { timeout: 8000 }); console.log('  reloaded a phone: still in') }
    if (what === 'late') { const p = await phone('Marcus'); await join_(p, code); all.push(p); await wait(300); for (const q of all.slice(1, 3)) await move(q.page); await p.page.waitForSelector('.bar', { timeout: 15000 }).then(() => console.log('  somebody came late: they’re in')).catch(() => problems.push('the latecomer never got in')) }
    if (what === 'newphone') { const old = all[2], p = await phone(old.name); await p.page.goto(at + '/' + code); await p.page.fill('#name', old.name); await tap(p, 'I’m in'); await tap(p, 'Yes, that’s me'); await wait(600); for (const q of [all[3], all[4], all[5]]) await move(q.page); await p.page.waitForSelector('.bar', { timeout: 15000 }).then(() => console.log('  a new phone took over a seat')).catch(() => problems.push('the new phone never got in')); all[2] = p; await wait(300); if (!(await old.page.textContent('body')).includes('another phone')) problems.push('the old phone is still in') ; await old.ctx.close() }
    if (what === 'offline') { await all[4].ctx.setOffline(true); await wait(3500); const s = await all[4].page.locator('.strip').count(); await all[4].ctx.setOffline(false); await wait(5000); console.log(`  no signal for a bit: ${s ? 'said so' : 'said nothing'}, ${(await all[4].page.locator('.strip').count()) ? 'still out' : 'back in'}`) }
  }
  await wait(120)
}
for (let i = 0; i < 12; i++) { for (const p of all) await move(p.page).catch(() => {}); await wait(300) }
for (const p of all) await shoot(p)
const ends = await Promise.all(all.map((p) => p.page.evaluate(() => document.querySelector('.end')?.textContent || document.body.innerText.slice(0, 60))))
console.log('ended:', [...new Set(ends)].join(' | '), `in ${Math.round((Date.now() - t0) / 1000)}s of real time`)
console.log('each phone was sent', Math.round(all.reduce((a, p) => a + p.bytes, 0) / all.length / 1024), 'KB; biggest single message', Math.round(Math.max(...all.map((p) => p.most)) / 1024), 'KB; whole-game sends per phone', Math.max(...all.map((p) => p.full)))
await tap(host, 'Again'); for (const p of all.slice(1)) await p.page.getByRole('button', { name: 'Again', exact: true }).click({ timeout: 1500 }).catch(() => {})
await host.page.waitForSelector('.door', { timeout: 8000 }).then(() => console.log('again: back on the fridge together')).catch(() => problems.push('Again went nowhere'))
const errs = noise.split('\n').filter((l) => /error|exception/i.test(l)).slice(0, 5)
console.log(problems.length || errs.length ? 'PROBLEMS:\n' + [...new Set(problems)].slice(0, 12).join('\n') + '\n' + errs.join('\n') : 'no errors on any phone or in the service')
await done(problems.length ? 1 : 0)
