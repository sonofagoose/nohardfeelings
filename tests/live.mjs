// Is the real one up, and does it work? Opens the page the way a phone would, makes a room, gets two people into it, and plays them to the end.
// Then somebody practices by themselves with four pretend people. It only sends what phones send, and everyone leaves when they're done. Both phones keep a live line open the whole time, like real ones do, and one of them
// drops and comes back. Some networks only let ordinary web pages through (NO_LINE=1, or a proxy), so there it does everything except that part.
//   node tests/live.mjs https://nohardfeelings.ampactor.dev
import assert from 'node:assert/strict'
const at = (process.argv[2] || 'https://nohardfeelings.ampactor.dev').replace(/\/$/, ''), wait = (ms) => new Promise((r) => setTimeout(r, ms))
const get = (p, o) => fetch(at + p, { redirect: 'manual', ...o }), post = async (p, body, key) => { const r = await get('/api/' + p, { method: 'POST', headers: { 'content-type': 'application/json', ...(key ? { authorization: 'Bearer ' + key } : {}) }, body: JSON.stringify(body) }); return { status: r.status, ...(await r.json()) } }

// One phone's live line. until() waits for it to be told something, without ever asking.
const NO_LINE = !!process.env.NO_LINE || (/^https/.test(at) && !!(process.env.HTTPS_PROXY || process.env.https_proxy))
function phone(code, key) {
  const ws = new WebSocket(`${at.replace(/^http/, 'ws')}/api/r/${code}/live`), heard = []; let look = () => {}, shut = ''
  ws.onopen = () => ws.send(JSON.stringify({ hello: 1, key, here: true, m: 0 }))
  ws.onmessage = (e) => { heard.push(e.data === 'pong' ? 'pong' : JSON.parse(e.data)); look() }
  ws.onclose = (e) => { shut = `closed ${e.code} ${e.reason}`; look() }
  return { ws, until: (f, what, ms = 10000) => new Promise((ok, bad) => { const t = setTimeout(() => bad(new Error(`its phone was never told ${what}`)), ms); look = () => { const m = heard.find(f); if (m) { clearTimeout(t); ok(m) } else if (shut) { clearTimeout(t); bad(new Error(`its line ${shut} before it was told ${what}`)) } }; look() }) }
}

const home = await get('/'), html = await home.text(); assert.equal(home.status, 200); assert.match(html, /No Hard Feelings/)
const parts = [...html.matchAll(/(?:src|href)="(\/[^"]+\.(?:js|css|webmanifest|png))"/g)].map((m) => m[1]); assert.ok(parts.some((p) => p.endsWith('.js')) && parts.some((p) => p.endsWith('.css')))
for (const p of [...new Set([...parts, '/sw.js'])]) { const r = await get(p); assert.equal(r.status, 200, p); assert.ok(!/html/.test(r.headers.get('content-type') || ''), p + ' came back as a page') }
console.log(`ok  the page and all ${new Set(parts).size} of its parts`)
for (const [h, want] of [['x-content-type-options', /nosniff/], ['content-security-policy', /default-src/], ['referrer-policy', /./]]) assert.match(home.headers.get(h) || '', want, h)
const link = await get('/soup-taxi'); assert.equal(link.status, 200); assert.match(await link.text(), /No Hard Feelings/); console.log('ok  a link somebody sent opens, and strangers’ pages are kept out')
assert.equal((await post('r/NOTAROOMATALL/in', { name: 'Nobody' })).no, 'nocode')

const room = async (name) => { const x = await post('new', { name, tz: 'America/Chicago' }); assert.ok(x.code && x.key, 'made a room: ' + JSON.stringify(x).slice(0, 80)); return x }
const act = (who, x) => post(`r/${who.code}/do`, { a: x, id: Math.random().toString(36).slice(2) }, who.key)
const a = await room('Test One'), b = { ...(await post(`r/${a.code}/in`, { name: 'Test Two', tz: 'America/Chicago' })), code: a.code }; assert.ok(b.key, 'got in: ' + JSON.stringify(b).slice(0, 80)); console.log('ok  a room, and two people in it')
assert.equal((await post(`r/${a.code}/do`, { a: { t: 'wave' } }, 'not-a-key')).status, 401)
let one, two
if (!NO_LINE) {
  one = phone(a.code, a.key); two = phone(a.code, b.key); const [x, y] = await Promise.all([one, two].map((p) => p.until((m) => m.full, 'who’s here')))
  assert.deepEqual([x, y].map((m) => m.view.people.length), [2, 2]); two.ws.send('ping'); await two.until((m) => m === 'pong', 'that its line’s still good')
}
const t0 = Date.now(); let v = (await act(a, { t: 'go' })).view; assert.equal(v.stage, 'floor')
if (!NO_LINE) {
  await two.until((m) => m.view?.stage === 'floor', 'the game started'); console.log(`ok  one phone started the game, and the other one heard about it by itself in ${Date.now() - t0} ms`)
  two.ws.close(); await wait(300); two = phone(a.code, b.key); assert.equal((await two.until((m) => m.full, 'where the game had got to')).view.stage, 'floor'); console.log('ok  a phone dropped out and came back, and it was caught up')
}
for (let i = 0; i < 8 && v.stage !== 'over'; i++) {
  await wait(Math.max(0, v.opens - v.now) + 400)
  await act(a, { t: 'tap', v: 'leave' }); v = (await act(b, { t: 'tap', v: 'leave' })).view; assert.ok(v.round.tie.how, 'both tapped, and both see it')
  if (v.stage === 'after') { await act(a, { t: 'next' }); v = (await act(b, { t: 'next' })).view }
}
assert.equal(v.stage, 'over'); assert.equal(v.result.how, 'both'); console.log(`ok  they played it to the end: ${Object.values(v.duel.score).slice(0, 2).join(' to ')}, and they both won`)
if (NO_LINE) console.log('--  didn’t try the live line between the phones, because this network doesn’t allow it')
else { for (const p of [one, two]) await p.until((m) => m.view?.stage === 'over', 'the game was over'); console.log('ok  both phones heard how it ended') }
const line = await get(`/api/r/${a.code}/live`); assert.equal(line.status, 426, 'the live line’s there, and it’s waiting for a phone')
await act(a, { t: 'bye' }); await act(b, { t: 'bye' }); one?.ws.close(); two?.ws.close()

// practice: one real person, and nobody else is
const c = await room('Test Three'); let own
await act(c, { t: 'pretend', n: 4 }); await act(c, { t: 'go' }); v = (await act(c, { t: 'read' })).view; assert.equal(v.stage, 'save'); assert.equal(v.people.filter((p) => p.pretend).length, 4)
if (!NO_LINE) { own = phone(c.code, c.key); await own.until((m) => m.full, 'who’s here'); const { aloud } = await own.until((m) => m.aloud, 'what the pretend people were saying', 25000); console.log(`ok  one person practicing with four pretend people, and one of them said “${aloud.text}”`) }
const them = v.people.find((p) => p.pretend), theirs = { code: c.code, ...(await post(`r/${c.code}/look`, { seat: them.id }, c.key)) }; assert.equal((await act(theirs, { t: 'wave' })).view.you.name, them.name)
for (let i = 0; i < 20 && v.rounds.length < 2; i++) { assert.ok((await post(`r/${c.code}/skip`, {}, c.key)).ok); v = (await act(c, { t: 'wave' })).view }
assert.equal(v.rounds.length, 2); assert.ok(v.practice.shown.length); console.log(`ok  they picked up ${them.name}’s phone, skipped to round 2, and ${v.practice.shown.length} of the ${v.practice.list.length} things on the list have happened`)
await act(c, { t: 'bye' }); own?.ws.close(); console.log('all good'); process.exit(0)
