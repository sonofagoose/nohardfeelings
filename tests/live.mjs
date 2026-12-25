// Is the real one up, and does it work? Opens the page the way a phone would, makes a room, gets two people into it, and plays them to the end.
// It only sends what phones send, and then both of them leave. The one thing it can't see is the live connection, because that needs two real phones.
//   node tests/live.mjs https://nohardfeelings.ampactor.dev
import assert from 'node:assert/strict'
const at = (process.argv[2] || 'https://nohardfeelings.ampactor.dev').replace(/\/$/, ''), wait = (ms) => new Promise((r) => setTimeout(r, ms))
const get = (p, o) => fetch(at + p, { redirect: 'manual', ...o }), post = async (p, body, key) => { const r = await get('/api/' + p, { method: 'POST', headers: { 'content-type': 'application/json', ...(key ? { authorization: 'Bearer ' + key } : {}) }, body: JSON.stringify(body) }); return { status: r.status, ...(await r.json()) } }

const home = await get('/'), html = await home.text(); assert.equal(home.status, 200); assert.match(html, /No Hard Feelings/)
const parts = [...html.matchAll(/(?:src|href)="(\/[^"]+\.(?:js|css|webmanifest|png))"/g)].map((m) => m[1]); assert.ok(parts.some((p) => p.endsWith('.js')) && parts.some((p) => p.endsWith('.css')))
for (const p of [...new Set([...parts, '/sw.js'])]) { const r = await get(p); assert.equal(r.status, 200, p); assert.ok(!/html/.test(r.headers.get('content-type') || ''), p + ' came back as a page') }
console.log(`ok  the page and all ${new Set(parts).size} of its parts`)
for (const [h, want] of [['x-content-type-options', /nosniff/], ['content-security-policy', /default-src/], ['referrer-policy', /./]]) assert.match(home.headers.get(h) || '', want, h)
const link = await get('/soup-taxi'); assert.equal(link.status, 200); assert.match(await link.text(), /No Hard Feelings/); console.log('ok  a link somebody sent opens, and strangers’ pages are kept out')
assert.equal((await post('r/NOTAROOMATALL/in', { name: 'Nobody' })).no, 'nocode')

const a = await post('new', { name: 'Test One', tz: 'America/Chicago' }); assert.ok(a.code && a.key, 'made a room: ' + JSON.stringify(a).slice(0, 80))
const b = await post(`r/${a.code}/in`, { name: 'Test Two', tz: 'America/Chicago' }); assert.ok(b.key, 'got in: ' + JSON.stringify(b).slice(0, 80)); console.log('ok  a room, and two people in it')
assert.equal((await post(`r/${a.code}/do`, { a: { t: 'wave' } }, 'not-a-key')).status, 401)
const act = (who, x) => post(`r/${a.code}/do`, { a: x, id: Math.random().toString(36).slice(2) }, who.key); let v = (await act(a, { t: 'go' })).view; assert.equal(v.stage, 'floor')
for (let i = 0; i < 8 && v.stage !== 'over'; i++) {
  await wait(Math.max(0, v.opens - v.now) + 400)
  await act(a, { t: 'tap', v: 'leave' }); v = (await act(b, { t: 'tap', v: 'leave' })).view; assert.ok(v.round.tie.how, 'both tapped, and both see it')
  if (v.stage === 'after') { await act(a, { t: 'next' }); v = (await act(b, { t: 'next' })).view }
}
assert.equal(v.stage, 'over'); assert.equal(v.result.how, 'both'); console.log(`ok  they played it to the end: ${Object.values(v.duel.score).slice(0, 2).join(' to ')}, and they both won`)
const line = await get(`/api/r/${a.code}/live`); assert.equal(line.status, 426, 'the live line’s there, and it’s waiting for a phone')
await act(a, { t: 'bye' }); await act(b, { t: 'bye' }); console.log('all good')
