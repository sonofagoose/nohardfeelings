// The real room service, on this machine, for as long as one check needs it, and phones to point at it.
// Every check that plays through the service starts here. They each have a port of their own, so they can run side by side.
import { spawn } from 'node:child_process'
import { mkdirSync, mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { createRequire } from 'node:module'
const { chromium } = createRequire(import.meta.url)('playwright')
export const wait = (ms) => new Promise((r) => setTimeout(r, ms))

// limit: give up after this many seconds. shots: a folder for pictures, if you want any.
export async function server(port, limit, shots) {
  const at = `http://127.0.0.1:${port}`, bad = []; let noise = '', browser, n = 0
  if (shots) mkdirSync(shots, { recursive: true })
  const srv = spawn('npx', ['wrangler', 'dev', '--port', String(port), '--ip', '127.0.0.1', '--inspector-port', '0', '--var', 'TEST_CLOCK:1', '--persist-to', mkdtempSync(join(tmpdir(), 'nhf-'))], { env: { ...process.env, CI: '1', WRANGLER_SEND_METRICS: 'false' }, detached: true })
  srv.stdout.on('data', (d) => (noise += d)); srv.stderr.on('data', (d) => (noise += d))
  const done = async (code = 0) => { await browser?.close().catch(() => {}); try { process.kill(-srv.pid, 'SIGTERM') } catch {} process.exit(code) }
  const stop = (e) => { console.log(e, '\n' + noise.split('\n').filter((l) => !/ 200 OK| 101 /.test(l)).join('\n').slice(-1500)); done(1) }
  setTimeout(() => stop('took too long'), limit * 1e3)
  for (const k of ['unhandledRejection', 'uncaughtException']) process.on(k, stop)
  for (let i = 0; i < 100; i++) { try { if ((await fetch(at)).ok) break } catch {} await wait(300) }
  return {
    at, bad, done,
    // what a phone would send
    call: async (path, body, key) => (await fetch(`${at}/api/${path}`, { method: body ? 'POST' : 'GET', headers: { 'content-type': 'application/json', ...(key ? { authorization: 'Bearer ' + key } : {}) }, body: body && JSON.stringify(body) })).json(),
    // a page the size of somebody's phone. Anything that goes wrong on it ends up in bad. quiet: it's meant to lose its signal, so don't count that.
    async phone({ quiet, ...o } = {}) {
      browser ||= await chromium.launch()
      const p = await (await browser.newContext({ viewport: { width: 390, height: 664 }, hasTouch: true, isMobile: true, ...o })).newPage()
      p.on('pageerror', (e) => bad.push(e.message)); if (!quiet) p.on('console', (m) => m.type() === 'error' && bad.push(m.text()))
      return p
    },
    async shot(p, name) { if (shots) { await p.waitForTimeout(450); await p.screenshot({ path: join(shots, String(++n).padStart(3, '0') + '-' + name + '.png') }) } },
  }
}
// The big line on somebody's screen. It says END once the game's over.
export const big = (p) => p.evaluate(() => (document.querySelector('.end') ? 'END ' : '') + (document.querySelector('h1.big')?.textContent || ''))
// Something's playing out by itself, and there's nothing to tap until it's done.
export const showing = (p) => p.locator('.foot > .btn.wide:disabled:not(.quiet)').count()
export const btn = (p, name) => p.getByRole('button', { name }).first()
// From the front page to a game of your own with nobody else in it yet. Says what the code is, the way the address has it.
export async function begin(s, p, name) {
  await p.goto(s.at); await s.shot(p, 'home'); await btn(p, 'Start a game').click(); await p.fill('#name', name); await s.shot(p, 'name'); await p.locator('button[type=submit]').click(); await p.waitForSelector('.codeletters'); await s.shot(p, 'alone')
  return (await p.getAttribute('.codeletters', 'aria-label')).trim().replace(/\s+/g, '-').toUpperCase()
}
// Somebody points a camera at it. The square's the address, in capitals.
export async function scan(s, p, code, name) { await p.goto(`${s.at}/${code}`); await p.waitForSelector('#name'); await s.shot(p, 'scanned'); await p.fill('#name', name); await p.locator('button[type=submit]').click() }
export const inLobby = (p, n) => p.waitForFunction((k) => document.querySelectorAll('.door li').length === k, n)
