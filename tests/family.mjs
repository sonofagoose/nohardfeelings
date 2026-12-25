// A family game, from the very first tap to the end, on the real room service. Two of them are real pages the size of an iPhone:
// whoever starts it, and somebody who pointed a camera at their phone. The rest only send what their phones would.
//   npm run build && node tests/family.mjs [how many people] [folder for pictures]
import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { mkdirSync, mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { createRequire } from 'node:module'
import { move } from './thumbs.mjs'
import { maybe, dice } from './table.js'
const { chromium } = createRequire(import.meta.url)('playwright')
const N = Number(process.argv[2] || 6), shots = process.argv[3], port = 8792, at = `http://127.0.0.1:${port}`, wait = (ms) => new Promise((r) => setTimeout(r, ms)), rnd = dice(Number(process.env.SEED || 7))
if (shots) mkdirSync(shots, { recursive: true })

const srv = spawn('npx', ['wrangler', 'dev', '--port', String(port), '--ip', '127.0.0.1', '--inspector-port', '0', '--var', 'TEST_CLOCK:1', '--persist-to', mkdtempSync(join(tmpdir(), 'nhf-'))], { env: { ...process.env, CI: '1', WRANGLER_SEND_METRICS: 'false' }, detached: true })
let noise = '', browser; srv.stdout.on('data', (d) => (noise += d)); srv.stderr.on('data', (d) => (noise += d))
const done = async (code) => { await browser?.close().catch(() => {}); try { process.kill(-srv.pid, 'SIGTERM') } catch {} process.exit(code) }
setTimeout(() => { console.log('took too long\n' + noise.slice(-900)); done(1) }, 115e3)
for (const k of ['unhandledRejection', 'uncaughtException']) process.on(k, (e) => { console.log(e, '\n', noise.slice(-900)); done(1) })
for (let i = 0; i < 100; i++) { try { if ((await fetch(at)).ok) break } catch {} await wait(300) }
const call = async (path, body, key) => (await fetch(`${at}/api/${path}`, { method: 'POST', headers: { 'content-type': 'application/json', ...(key ? { authorization: 'Bearer ' + key } : {}) }, body: JSON.stringify(body) })).json()

browser = await chromium.launch(); const bad = []
const phone = async () => { const p = await (await browser.newContext({ viewport: { width: 390, height: 664 }, hasTouch: true, isMobile: true })).newPage(); p.on('pageerror', (e) => bad.push(e.message)); p.on('console', (m) => m.type() === 'error' && bad.push(m.text())); return p }
let n = 0; const shot = async (p, name) => { if (shots) { await p.waitForTimeout(450); await p.screenshot({ path: join(shots, String(++n).padStart(2, '0') + '-' + name + '.png') }) } }
const big = (p) => p.evaluate(() => (document.querySelector('.end') ? 'END ' : '') + (document.querySelector('h1.big')?.textContent || '')), btn = (p, name) => p.getByRole('button', { name }).first()

// somebody opens the page, starts a game and says who they are
const A = await phone(); await A.goto(at); await shot(A, 'home'); await btn(A, 'Start a game').click(); await A.fill('#name', 'Gloria'); await shot(A, 'name'); await A.locator('button[type=submit]').click(); await A.waitForSelector('.codeletters'); await shot(A, 'alone')
const code = (await A.getAttribute('.codeletters', 'aria-label')).replace(/\W/g, '').toUpperCase()
// somebody points a camera at it. The square's the address, in capitals.
const B = await phone(); await B.goto(`${at}/${(await A.getAttribute('.codeletters', 'aria-label')).trim().replace(/\s+/g, '-').toUpperCase()}`); await B.waitForSelector('#name'); await shot(B, 'scanned'); await B.fill('#name', 'Ray'); await B.locator('button[type=submit]').click(); await B.waitForFunction(() => /You’re in/.test(document.querySelector('h1.big')?.textContent || '')); await shot(B, 'in')
const seats = []; for (const name of ['Bea', 'Jonah', 'Hollis', 'Theo', 'Ren', 'Dom', 'Priya', 'Wes'].slice(0, N - 2)) seats.push(await call(`r/${code}/in`, { name, tz: 'America/Chicago' }))
assert.ok(seats.every((s) => s.key), 'everybody got in'); await A.waitForFunction((k) => document.querySelectorAll('.door li').length === k, N); await shot(A, 'everybody')
await btn(A, 'Start').click(); await A.waitForFunction(() => /Tell everybody/.test(document.querySelector('h1.big')?.textContent || '')); await shot(A, 'rules'); await shot(B, 'got-the-rules'); await btn(A, 'Done. Pull three names').click()

const heads = { A: [], B: [] }, t0 = Date.now(); let v, idle = 0
for (let i = 0; i < 2000; i++) {
  for (const s of seats) { v = (await call(`r/${code}/do`, { a: { t: 'wave' } }, s.key)).view; if (v.stage === 'over') break; const a = maybe(v, rnd); if (a) await call(`r/${code}/do`, { a }, s.key) }
  let busy = false
  for (const [k, p] of [['A', A], ['B', B]]) { const h = await big(p); if (h && h !== heads[k].at(-1)) { heads[k].push(h); if (k === 'A') await shot(p, 'a') } if (await move(p)) busy = true; if (await p.locator('.foot > .btn.wide:disabled').count()) busy = true }
  if (v.stage === 'over' && heads.A.at(-1)?.startsWith('END') && heads.B.at(-1)?.startsWith('END')) break
  // nobody's doing anything, and nothing's playing on either page: on to the next thing that happens
  idle = busy ? 0 : idle + 1; if (idle > 1 && v.stage !== 'over') await call(`r/${code}/skip`, { ms: 6000 }, seats[0].key)
  await wait(60)
}
const nm = (id) => v.people.find((p) => p.id === id).name, winner = v.result.who.map(nm)
console.log('Gloria: ' + heads.A.join(' | ')); console.log('Ray: ' + heads.B.join(' | '))
assert.equal(v.stage, 'over'); for (const [k, me] of [['A', 'Gloria'], ['B', 'Ray']]) { const h = heads[k].at(-1); assert.ok(h.startsWith('END'), `${me}’s phone never got to the end`); if (v.result.how !== 'dead' && winner.length === 1) assert.ok(winner[0] === me ? /You win/.test(h) : h.includes(winner[0]), `${me}’s phone says ${h}, and it was ${winner}`) }
assert.deepEqual(bad, []); console.log(`ok  ${N} people, ${v.rounds.length} rounds, ${v.result.how === 'saved' ? `the dead picked ${winner[0]}, ${v.result.saves.join(' to ')}` : `it was a tie, and then ${v.result.how}: ${winner.join(' and ')}`}. ${Math.round((Date.now() - t0) / 1000)}s, no errors`)
await done(0)
