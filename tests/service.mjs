// The room service for real, on this machine, with a pretend phone company to deliver the taps and one browser page.
//   npm run build && node tests/service.mjs
import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { createServer } from 'node:http'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { createRequire } from 'node:module'
import { b64, un64 } from '../server/push.js'
const { chromium } = createRequire(import.meta.url)('playwright')
const port = 8790, at = `http://127.0.0.1:${port}`, enc = new TextEncoder(), curve = { name: 'ECDH', namedCurve: 'P-256' }, wait = (ms) => new Promise((r) => setTimeout(r, ms))

const srv = spawn('npx', ['wrangler', 'dev', '--port', String(port), '--ip', '127.0.0.1', '--inspector-port', '0', '--var', 'TEST_CLOCK:1', '--persist-to', mkdtempSync(join(tmpdir(), 'nhf-'))], { env: { ...process.env, CI: '1', WRANGLER_SEND_METRICS: 'false' }, detached: true })
let noise = ''; srv.stdout.on('data', (d) => (noise += d)); srv.stderr.on('data', (d) => (noise += d))
const got = [], status = {}, company = createServer((q, s) => { const b = []; q.on('data', (d) => b.push(d)).on('end', () => { got.push({ to: q.url.slice(1), h: q.headers, body: Buffer.concat(b) }); s.statusCode = status[q.url.slice(1)] || 201; s.end() }) }).listen(8791, '127.0.0.1')
let browser; const done = async (code) => { await browser?.close().catch(() => {}); company.close(); try { process.kill(-srv.pid, 'SIGTERM') } catch {} process.exit(code) }
setTimeout(() => { console.log('took too long\n' + noise.slice(-1500)); done(1) }, 100e3)
for (const k of ['unhandledRejection', 'uncaughtException']) process.on(k, (e) => { console.log(e, '\n', noise.slice(-1500)); done(1) })
for (let i = 0; i < 100; i++) { try { if ((await fetch(at)).ok) break } catch {} await wait(300) }

const call = async (path, body, key) => (await fetch(`${at}/api/${path}`, { method: body ? 'POST' : 'GET', headers: { 'content-type': 'application/json', ...(key ? { authorization: 'Bearer ' + key } : {}) }, body: body && JSON.stringify(body) })).json()
// a phone's own lock and key, and how it opens what we send it
async function phone(name) {
  const pair = await crypto.subtle.generateKey(curve, true, ['deriveBits']), pub = new Uint8Array(await crypto.subtle.exportKey('raw', pair.publicKey)), auth = crypto.getRandomValues(new Uint8Array(16))
  const hk = async (salt, key, info, n) => new Uint8Array(await crypto.subtle.deriveBits({ name: 'HKDF', hash: 'SHA-256', salt, info }, await crypto.subtle.importKey('raw', key, 'HKDF', false, ['deriveBits']), n * 8))
  return { to: { endpoint: `http://127.0.0.1:8791/${name}`, p256dh: b64(pub), auth: b64(auth) }, async read(m) {
    const u = new Uint8Array(m.body), salt = u.slice(0, 16), n = u[20], theirs = u.slice(21, 21 + n), box = u.slice(21 + n)
    const shared = await crypto.subtle.deriveBits({ name: 'ECDH', public: await crypto.subtle.importKey('raw', theirs, curve, false, []) }, pair.privateKey, 256), key = await hk(auth, shared, new Uint8Array([...enc.encode('WebPush: info\0'), ...pub, ...theirs]), 32)
    const text = new Uint8Array(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: await hk(salt, key, enc.encode('Content-Encoding: nonce\0'), 12) }, await crypto.subtle.importKey('raw', await hk(salt, key, enc.encode('Content-Encoding: aes128gcm\0'), 16), 'AES-GCM', false, ['decrypt']), box))
    assert.equal(text[text.length - 1], 2); return JSON.parse(new TextDecoder().decode(text.slice(0, -1)))
  } }
}
const until = async (f, what) => { for (let i = 0; i < 60; i++) { if (f()) return; await wait(100) } assert.fail('never happened: ' + what) }

// nine people a long way apart: a round a day
const NAMES = ['Ren', 'Tasha', 'Theo', 'Wes', 'Priya', 'Odell', 'Kelsey', 'Dom', 'Gloria'], first = await call('new', { name: 'Ren', tz: 'America/Chicago' }), code = first.code, seats = [first]
for (const name of NAMES.slice(1)) seats.push(await call(`r/${code}/in`, { name, tz: 'America/Chicago' }))
const stamp = (await call('tap')).key; assert.equal(un64(stamp).length, 65); assert.equal((await call('tap')).key, stamp)
const tasha = await phone('tasha'), theo = await phone('theo')
assert.deepEqual(await call(`r/${code}/tap`, { to: { ...tasha.to, endpoint: 'https://example.com/x' } }, seats[1].key), { no: 'cant' })
assert.deepEqual(await call(`r/${code}/tap`, { to: tasha.to }), { no: 'nobody' })
assert.deepEqual(await call(`r/${code}/tap`, { to: tasha.to, first: 1 }, seats[1].key), { ok: 1 })
await until(() => got.length === 1, 'the first tap'); const hi = await tasha.read(got[0]); assert.equal(hi.web_push, 8030); assert.match(hi.notification.body, /Like this/); assert.match(hi.notification.navigate, /^https?:\/\/[^/]+\/[a-z]+-[a-z]+$/)
const [t, k] = got[0].h.authorization.replace('vapid t=', '').split(', k='); assert.equal(k, stamp); assert.equal(JSON.parse(new TextDecoder().decode(un64(t.split('.')[1]))).aud, 'http://127.0.0.1:8791'); assert.ok(got[0].h.ttl && got[0].h.topic && got[0].h['content-encoding'] === 'aes128gcm')
console.log('ok  the first tap:', hi.notification.title, '/', hi.notification.body)

await call(`r/${code}/tap`, { to: theo.to }, seats[2].key); status.theo = 410
await call(`r/${code}/do`, { a: { t: 'where', apart: true } }, first.key); await call(`r/${code}/do`, { a: { t: 'go' } }, first.key)
const clock = Object.fromEntries(new Intl.DateTimeFormat('en-US', { timeZone: 'America/Chicago', hour: 'numeric', minute: 'numeric', hourCycle: 'h23' }).formatToParts(new Date()).map((x) => [x.type, Number(x.value)])), night = clock.hour >= 22 || clock.hour < 8
// on to five past eight, and no further: with sides the first count's at nine
if (night) { await call(`r/${code}/skip`, { ms: ((8 * 60 + 5 - clock.hour * 60 - clock.minute + 1440) % 1440) * 60e3 }, first.key); console.log('ok  it’s the middle of the night in Chicago, so it waited until 8') }
await until(() => got.some((x, i) => i && x.to === 'tasha') && got.some((x) => x.to === 'theo'), 'three names')
const names = await tasha.read(got.filter((x) => x.to === 'tasha')[1]); assert.match(names.notification.title, /^(Three sides are up|The Knife’s on the floor|Save one|You’re up|You haven’t saved anybody)\.$/); console.log('ok  three sides:', names.notification.title, '/', names.notification.body)
const n = got.length; await wait(300); await call(`r/${code}/do`, { a: { t: 'note', to: seats.length && (await call(`r/${code}/do`, { a: { t: 'wave' } }, first.key)).view.people[2].id, text: 'hi', k: 'note' } }, first.key); await wait(700)
assert.equal(got.slice(n).filter((x) => x.to === 'theo').length, 0); console.log('ok  a phone that’s gone doesn’t get knocked on again')

// the iPhone's Home Screen copy, and a page with no signal
const link = at + new URL(hi.notification.navigate).pathname, man = await (await fetch(`${at}/api/r/${code}/app.webmanifest?me=${seats[1].key}`)).json()
assert.equal(new URL(man.start_url, at).href, `${link}?me=${seats[1].key}`); assert.equal((await fetch(`${at}/api/r/${code}/app.webmanifest?me=nope`)).status, 404)
browser = await chromium.launch(); const ctx = await browser.newContext({ viewport: { width: 390, height: 780 } }), page = await ctx.newPage(), bad = []; page.on('pageerror', (e) => bad.push(e.message))
await page.goto(at + man.start_url); await page.waitForFunction(() => /./.test(document.querySelector('h1.big')?.textContent || '') && !/seat/.test(document.querySelector('h1.big').textContent)); assert.equal(page.url(), link)
await page.getByRole('button', { name: 'Got it' }).click().catch(() => {}); console.log('ok  opened from the Home Screen, straight into the seat:', await page.textContent('h1.big'))
// nine people is three sides: after how it works, the next thing on a phone is which side you're on
const okay = async (p) => { for (let i = 0; i < 2; i++) { await p.getByRole('button', { name: 'Okay', exact: true }).click({ timeout: 2500 }).catch(() => {}); await p.waitForTimeout(400) } }
await okay(page)
await page.evaluate(() => navigator.serviceWorker.ready); await page.reload(); await page.waitForSelector('.bar'); await page.waitForTimeout(600)
await ctx.setOffline(true); await page.reload(); await page.waitForSelector('.peeker, .raccoon', { timeout: 12000 }); await page.waitForTimeout(3500); console.log('ok  no signal, and it still opens:', (await page.innerText('#app')).split('\n')[0])
await ctx.setOffline(false); await page.waitForSelector('.bar', { timeout: 12000 }); console.log('ok  signal’s back, and so is the game')

// Theo's battery died, so Theo plays on Tasha's phone. Tasha can't just say so: two other people have to.
const shots = process.argv[2], shot = async (name) => { if (shots) { await page.waitForTimeout(700); await page.screenshot({ path: join(shots, name + '.png') }) } }, btn = (name) => page.getByRole('button', { name, exact: false }).first()
await shot('1-save'); await btn('Menu').click(); await shot('2-menu'); await btn('How it works').click(); await page.locator('summary').first().click(); await shot('3-how'); await page.keyboard.press('Escape'); await btn('Menu').click()
await btn('Somebody’s phone died').click(); await shot('4-whose'); await page.locator('.sheet .picks').getByRole('button', { name: 'Theo' }).click(); await page.waitForSelector('.asking'); await shot('5-asking')
const view = async (i) => (await call(`r/${code}/do`, { a: { t: 'wave' } }, seats[i].key)).view, c = (await view(3)).claims[0]; assert.ok(c.by && c.need === 2)
assert.deepEqual(await call(`r/${code}/do`, { a: { t: 'claim', id: c.id, ok: true } }, seats[1].key), { no: 'odd' })
for (const i of [3, 4]) await call(`r/${code}/do`, { a: { t: 'claim', id: c.id, ok: true } }, seats[i].key)
await page.locator('.peekbar').getByRole('button', { name: 'Theo' }).click(); await shot('6-give'); await btn('I’m Theo').click(); await okay(page); await page.waitForSelector('.bar'); await shot('7-theo')
assert.equal((await page.locator('.peekbar button[aria-pressed=true]').textContent()).replace('!', ''), 'Theo'); console.log('ok  Theo’s playing on Tasha’s phone, once Wes and Priya said so')
await page.reload(); await page.waitForSelector('.peekbar button'); assert.equal((await page.locator('.peekbar button[aria-pressed=true]').textContent()).replace('!', ''), 'Tasha')
const again = await call(`r/${code}/me`, { name: 'Theo' }); for (const i of [3, 4]) await call(`r/${code}/do`, { a: { t: 'claim', id: (await view(i)).claims[0].id, ok: true } }, seats[i].key)
await page.waitForFunction(() => !document.querySelector('.peekbar')); await shot('8-back'); assert.ok((await call(`r/${code}/do`, { a: { t: 'wave' } }, again.key)).ok); console.log('ok  Theo’s phone came back, and Tasha’s let go of the seat')
await page.goto(at + '/rules'); await page.waitForSelector('.rulespage'); await shot('9-rules')

// "Tap me when it's my turn," once you've saved somebody. On an iPhone that means the Home Screen first.
const saveOne = async (p) => { await okay(p); await p.locator('.row .btn.go').first().click(); await p.waitForSelector('.tapme') }
await ctx.addInitScript(() => Object.defineProperty(Notification, 'permission', { get: () => 'default' })) // a browser with no window says no to everything
await page.goto(link); await page.waitForSelector('.bar'); await saveOne(page); await shot('a-tapme'); assert.match(await page.textContent('.tapme .btn'), /Tap me/)
const ios = await browser.newContext({ viewport: { width: 390, height: 780 }, userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.5 Mobile/15E148 Safari/604.1' }); await ios.addInitScript(() => { delete window.PushManager })
const ip = await ios.newPage(); ip.on('pageerror', (e) => bad.push(e.message)); await ip.goto(`${link}?me=${seats[4].key}`); await ip.waitForSelector('.bar', { state: 'attached' }); await saveOne(ip); if (shots) await ip.screenshot({ path: join(shots, 'b-iphone.png') })
await ip.getByRole('button', { name: 'Home Screen' }).click(); await ip.waitForSelector('.steps'); await ip.waitForFunction(() => location.search.includes('me=')); if (shots) { await ip.waitForTimeout(500); await ip.screenshot({ path: join(shots, 'c-steps.png') }) }
assert.equal(ip.url(), `${link}?me=${seats[4].key}`); assert.match(await ip.evaluate(() => document.querySelector('link[rel=manifest]').href), /app\.webmanifest\?me=/)
await ip.getByRole('button', { name: 'Close' }).click(); await ip.waitForFunction(() => !location.search); assert.equal(ip.url(), link); console.log('ok  the iPhone steps carry your seat along, and put the address back after')
assert.deepEqual(bad, []); console.log('all good'); await done(0)
