// The taps on your phone: locked right, carried by somebody we know, and never saying more than you're allowed to hear.
import test from 'node:test'
import assert from 'node:assert/strict'
import * as P from '../server/push.js'
import * as G from '../game/rules.js'
import * as W from '../game/words.js'
import { taps, todo, asleep } from '../game/taps.js'
import { clockIn, SEC, MIN, HOUR, DAY } from '../game/clock.js'
import { table, maybe, dice } from './table.js'

test('a message is locked exactly like the worked example in RFC 8291', async () => {
  const pub = 'BP4z9KsN6nGRTbVYI_c7VJSPQTBtkgcy27mlmlMoZIIgDll6e3vCYLocInmYWAmS6TlzAC8wEqKK6PBru3jl7A8', raw = P.un64(pub), curve = { name: 'ECDH', namedCurve: 'P-256' }
  const jwk = { kty: 'EC', crv: 'P-256', d: 'yfWPiYE-n46HLnH0KqZOF1fJJU3MYrct3AELtAQ-oRw', x: P.b64(raw.slice(1, 33)), y: P.b64(raw.slice(33)), ext: true }
  const pair = { privateKey: await crypto.subtle.importKey('jwk', jwk, curve, true, ['deriveBits']), publicKey: await crypto.subtle.importKey('raw', raw, curve, true, []) }
  const got = await P.lock('When I grow up, I want to be a watermelon', { p256dh: 'BCVxsr7N_eNgVRqvHtD0zTZsEc6-VV-JvLexhqUzORcxaOzi6-AYWXvTBHm4bjyPjs7Vd8pZGH6SRpkNtoIAiw4', auth: 'BTBZMqHH6r4Tts7J_aSIgg' }, { pair, salt: P.un64('DGv6ra1nlYgDCS1FRnbzlw') })
  assert.equal(P.b64(got), 'DGv6ra1nlYgDCS1FRnbzlwAAEABBBP4z9KsN6nGRTbVYI_c7VJSPQTBtkgcy27mlmlMoZIIgDll6e3vCYLocInmYWAmS6TlzAC8wEqKK6PBru3jl7A_yl95bQpu6cVPTpK4Mqgkf1CXztLVBSt2Ks3oZwbuwXPXLWyouBWLVWGNWQexSgSxsj_Qulcy4a-fN')
})
test('the pass is signed by us, for one carrier, for less than a day', async () => {
  const pair = await P.newPair(), now = Date.now(), [t, k] = (await P.pass(pair, 'https://web.push.apple.com', 'https://nohardfeelings.ampactor.dev', now)).replace('vapid t=', '').split(', k='), [h, c, s] = t.split('.')
  const claim = JSON.parse(new TextDecoder().decode(P.un64(c))); assert.equal(k, pair.pub); assert.equal(claim.aud, 'https://web.push.apple.com'); assert.match(claim.sub, /^https:/); assert.ok(claim.exp * 1000 - now < DAY && claim.exp * 1000 > now)
  assert.ok(await crypto.subtle.verify({ name: 'ECDSA', hash: 'SHA-256' }, await crypto.subtle.importKey('raw', P.un64(k), { name: 'ECDSA', namedCurve: 'P-256' }, false, ['verify']), P.un64(s), new TextEncoder().encode(h + '.' + c)))
})
test('a phone can\'t send us knocking on just any door', () => {
  const k = { p256dh: P.b64(new Uint8Array(65)), auth: P.b64(new Uint8Array(16)) }, ok = (endpoint, more) => !!P.goodPlace({ endpoint, ...k, ...more })
  for (const u of ['https://fcm.googleapis.com/fcm/send/abc:def', 'https://updates.push.services.mozilla.com/wpush/v2/x', 'https://web.push.apple.com/QX', 'https://wns2-by3p.notify.windows.com/w/?token=x']) assert.ok(ok(u), u)
  for (const u of ['http://fcm.googleapis.com/x', 'https://evil.com/fcm.googleapis.com', 'https://fcm.googleapis.com.evil.com/x', 'https://evilgoogleapis.com/', 'https://a:b@fcm.googleapis.com/x', 'https://fcm.googleapis.com:8443/x', 'http://127.0.0.1/x', 'https://169.254.169.254/', 'nonsense', null]) assert.ok(!ok(u), String(u))
  assert.ok(!ok('https://web.push.apple.com/x', { p256dh: 'AAAA' })); assert.ok(!ok('https://web.push.apple.com/x', { auth: {} })); assert.equal(P.goodPlace(null), null)
})

// Whole games with every page closed: read every tap everybody would have got.
function everyTap(n, seed, apart) {
  const t = table(n, { seed, apart }), rnd = dice(seed + 99), all = [], mornings = {}, closed = new Set()
  t.go(); t.room.out = []
  for (let i = 0; i < 9000 && t.room.stage !== 'over'; i++) {
    for (const p of t.room.seats) p.missed = 0
    const id = t.ids[Math.floor(rnd() * n)], v = G.view(t.room, id, t.ctx), a = maybe(v, rnd)
    if (a && !(rnd() < 0.2)) try { t.act(id, a) } catch (e) { if (!(e instanceof G.Nope)) throw e }
    if (rnd() < 0.25) t.due(); else t.later(5000)
    for (const [id, notes] of Object.entries(taps(t.room, t.room.out, closed, t.ctx.now, mornings))) for (const x of Object.values(notes)) all.push({ ...x, id, at: t.ctx.now, stage: t.room.stage, alive: G.seatOf(t.room, id).alive })
    t.room.out = []
  }
  assert.equal(t.room.stage, 'over'); return { all, t, mornings }
}
test('every tap is short, finished, and safe on a lock screen', () => {
  let n = 0
  for (const [people, apart] of [[7, false], [7, true], [15, false], [20, false], [20, true]]) for (let seed = 1; seed <= 4; seed++) {
    const { all, t } = everyTap(people, seed, apart)
    for (const x of all) {
      n++; const s = x.title + ' ' + x.body
      assert.ok(x.title && x.body && !/undefined|null|\{|\[object|NaN/.test(s), s); assert.ok(x.title.length <= 60 && x.body.length <= 300, s); assert.ok(x.ttl >= 60 && x.ttl <= 86400, s)
      if (!apart) assert.ok(!/secret/.test(s) || !x.alive, 'in one room, what somebody wrote you never shows: ' + s) // the pretend notes all say "secret"
    }
    if (people === 7 && !apart) assert.ok(all.every((x) => /Knife|raccoon|floor|who wins|FLIP|Receipt/i.test(x.title + x.body)), 'playing fast in one room, only when it\'s about you')
    assert.ok(all.length > 0); void t
  }
  assert.ok(n > 500)
})
test('over days, nobody\'s phone goes off at night, and they hear about it in the morning', () => {
  const t = table(20, { apart: true, seed: 5 }), london = G.seatOf(t.room, t.ids[4]); london.tz = 'Europe/London'; t.room.out = []; t.go()
  const mornings = {}, by = taps(t.room, t.room.out, new Set([t.ids[1]]), t.ctx.now, mornings) // 8 PM in Chicago
  assert.ok(by[t.ids[0]].game); assert.ok(!by[t.ids[1]], 'their page is open'); assert.ok(!by[london.id]); assert.equal(clockIn('Europe/London', mornings[london.id]).h, 8); assert.ok(mornings[london.id] - t.ctx.now < DAY)
  assert.deepEqual(todo(t.room, london.id), { k: 'names' }); const r = G.now3(t.room); t.act(london.id, { t: 'save', who: r.up.find((x) => x !== london.id) }); assert.equal(todo(t.room, london.id), null)
  assert.ok(asleep(t.room, G.seatOf(t.room, t.ids[0]), t.ctx.now + 3 * HOUR)); assert.ok(!asleep(t.room, G.seatOf(t.room, t.ids[0]), t.room.finale + 3 * HOUR), 'the last night, everybody stays up')
})
test('everybody hears about the last night, the evening before and an hour before', () => {
  const { all, t } = everyTap(12, 3, true), soon = all.filter((x) => x.title === W.push.soon('')[0]); void t
  assert.equal(new Set(soon.map((x) => x.id)).size, 12); assert.equal(soon.length, 24)
  assert.ok(soon.some((x) => /tomorrow at 8/.test(x.body)) && soon.some((x) => /^It’s at 8\sPM/.test(x.body)), soon.map((x) => x.body).join(' '))
})
test('behind the rest of the day, there\'s a nudge five minutes before the count', () => {
  const t = table(15, {}); t.go(); t.act(t.ids[0], { t: 'save', who: G.now3(t.room).up.find((x) => x !== G.seatOf(t.room, t.ids[0]).side) }); t.room.out = []; t.ctx.now = t.room.due - 5 * MIN; G.tick(t.room, t.ctx)
  const by = taps(t.room, t.room.out, new Set(), t.ctx.now, {}); assert.ok(!by[t.ids[0]]); assert.equal(by[t.ids[1]].game.title, W.push.hurry('x')[0])
})
test('one of you isn\'t in the room: their phone says what everybody wrote and what they\'re missing, and nobody else\'s does', () => {
  const t = table(7, { seed: 3 }), [a, b, c] = t.ids; t.act(a, { t: 'far', v: true }); t.room.out = []; t.go()
  let by = taps(t.room, t.room.out, new Set(), t.ctx.now, {}); assert.ok(by[a].game && !by[b], 'everybody else can hear the raccoon')
  t.room.out = []; t.act(c, { t: 'note', to: a, text: 'secret' }); t.later(SEC); t.act(c, { t: 'note', to: b, text: 'secret' }); by = taps(t.room, t.room.out, new Set(), t.ctx.now, {})
  assert.match(JSON.stringify(by[a]), /secret/); assert.ok(!/secret/.test(JSON.stringify(by[b] || {})))
})
