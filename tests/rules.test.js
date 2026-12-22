// One rule at a time.
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import * as G from '../game/rules.js'
import * as W from '../game/words.js'
import { clockIn, momentIn, nextAt, dayTimes, suggestFinale, aboutHowLong, clockTime, spans, HOUR, MIN, SEC, SHOW } from '../game/clock.js'
import { table, maybe, dice, T0 } from './table.js'

// ---------- one rule at a time ----------
// everybody saves somebody, the last ten seconds run out, and whoever's up gets to beg
const saveAll = (t, how) => { for (const [who, x] of Object.entries(how)) t.act(who, { t: 'save', who: x }); if (t.room.stage === 'save') t.due(); if (t.room.stage === 'knife') t.later(SHOW + 10 * SEC) }
function set3(t, up) { const r = G.now3(t.room); t.room.trash = G.living(t.room).filter((x) => !up.includes(x)); r.up = up } // put these three up

test('most saves gets the Knife and cuts one of the other two', () => {
  const t = table(5); t.go(); const [a, b, c, d, e] = t.ids; set3(t, [a, b, c])
  assert.throws(() => t.act(a, { t: 'save', who: a }), /yourself/); assert.throws(() => t.act(a, { t: 'save', who: d }), /odd/)
  t.act(d, { t: 'got', to: b, text: '' }); t.ctx.now += 500; t.act(e, { t: 'got', to: b, text: '' })
  saveAll(t, { [a]: b, [b]: a, [c]: a, [d]: a, [e]: b })
  assert.equal(t.room.stage, 'knife'); assert.equal(G.now3(t.room).knife, a)
  const v = G.view(t.room, b, t.ctx); assert.deepEqual(v.gotYou, { said: [d, e], meant: 1 }); assert.deepEqual(v.risk.sort(), [b, c].sort())
  assert.throws(() => t.act(a, { t: 'cut', who: d }), /odd/); assert.throws(() => t.act(b, { t: 'cut', who: c }), /late/)
  t.act(a, { t: 'cut', who: b }); assert.equal(t.room.stage, 'after'); assert.ok(!G.living(t.room).includes(b))
  const dead = G.view(t.room, b, t.ctx); assert.equal(dead.trueThings[0].who, d, 'the person who lied to you comes first'); assert.deepEqual(dead.trueThings[0].broke, [b])
  assert.equal(G.view(t.room, c, t.ctx).trueThings, undefined)
  t.act(b, { t: 'words', fact: dead.trueThings[0].id }); assert.equal(G.view(t.room, c, t.ctx).round.words.who, d)
  assert.throws(() => t.act(b, { t: 'words', fact: 'none' }), /once/)
  t.act(b, { t: 'pick', who: e }); assert.throws(() => t.act(c, { t: 'pick', who: e }), /alive/)
  t.later(24 * SEC); const r = G.now3(t.room); assert.equal(r.pick, e); assert.ok(r.up.includes(e)); assert.equal(r.n, 2)
})

const tieUp = (n = 6) => { const t = table(n); t.go(); const [a, b, c, d, e, f] = t.ids; set3(t, [a, b, c]); saveAll(t, { [a]: b, [b]: a, [c]: a, [d]: b, [e]: a, [f]: b }); assert.equal(t.room.stage, 'floor'); return t }
test('a tie: both leave it and the third one is cut', () => {
  const t = tieUp(), [a, b, c, d] = t.ids
  assert.throws(() => t.act(a, { t: 'tap', v: 'leave' }), /talk/); t.later(SHOW + 16 * SEC)
  assert.throws(() => t.act(c, { t: 'tap', v: 'leave' }), /odd/)
  t.act(a, { t: 'tap', v: 'leave' }); assert.equal(G.view(t.room, b, t.ctx).round.tie.taps, null); t.act(b, { t: 'tap', v: 'leave' })
  const r = G.now3(t.room); assert.equal(r.cut, c); assert.equal(r.how, 'floor'); assert.equal(r.by, null)
})
test('a tie: one grabs it and gets the Knife', () => { const t = tieUp(), [a, b, c] = t.ids; t.later(SHOW + 16 * SEC); t.act(a, { t: 'tap', v: 'leave' }); t.act(b, { t: 'tap', v: 'grab' }); assert.equal(t.room.stage, 'knife'); assert.throws(() => t.act(b, { t: 'cut', who: a }), /beg/, 'they get ten seconds to beg'); assert.equal(G.now3(t.room).knife, b); assert.deepEqual(G.options(t.room).sort(), [a, c].sort()) })
test('a tie: both grab it, nobody is dead yet, and the raccoon picks any of the three', () => {
  const seen = new Set()
  for (let seed = 1; seed < 40; seed++) { const t = tieUp(); t.ctx.rnd = dice(seed); t.later(SHOW + 16 * SEC); t.act(t.ids[0], { t: 'tap', v: 'grab' }); t.act(t.ids[1], { t: 'tap', v: 'grab' }); const r = G.now3(t.room); assert.equal(r.how, 'raccoon'); assert.ok(r.up.includes(r.cut)); seen.add(r.cut) }
  assert.equal(seen.size, 3)
})
test('nobody taps: that counts as leaving it', () => { const t = tieUp(); t.due(); assert.equal(G.now3(t.room).cut, t.ids[2]) })
test('three tied: only one grab gets it, anything else is the raccoon\'s', () => {
  for (const [taps, how] of [[['grab', 'leave', 'leave'], 'one'], [['leave', 'leave', 'leave'], 'raccoon'], [['grab', 'grab', 'leave'], 'raccoon']]) {
    const t = table(3); t.go(); const [a, b, c] = t.ids; saveAll(t, { [a]: b, [b]: c, [c]: a }); assert.equal(t.room.stage, 'floor'); assert.equal(G.now3(t.room).tie.third, null)
    t.later(SHOW + 16 * SEC); t.ids.forEach((x, i) => t.act(x, { t: 'tap', v: taps[i] })); assert.equal(G.now3(t.room).tie.how, how)
  }
})
test('handing the Knife to the raccoon: the dead say who, and it can be you', () => {
  const t = table(5); t.go(); let [a, b, c, d, e] = t.ids; set3(t, [a, b, c]); saveAll(t, { [a]: b, [b]: a, [c]: a, [d]: a, [e]: b }); t.act(a, { t: 'cut', who: b }); t.act(b, { t: 'words', fact: 'none' }); t.act(b, { t: 'pick', who: a }); t.later(25 * SEC)
  const up = G.now3(t.room).up; assert.ok(up.includes(a)); const others = t.ids.filter((x) => x !== a), x = {}; for (const o of others) x[o] = a; x[a] = up.find((u) => u !== a); saveAll(t, x)
  assert.equal(G.now3(t.room).knife, a); t.act(a, { t: 'hand' }); assert.equal(t.room.stage, 'raccoon')
  assert.ok(G.view(t.room, b, t.ctx).risk.includes(a)); assert.throws(() => t.act(c, { t: 'order', who: a }), /alive/)
  assert.equal(G.view(t.room, c, t.ctx).orders, undefined)
  t.act(b, { t: 'order', who: a }); assert.equal(G.now3(t.room).cut, a); assert.equal(G.now3(t.room).how, 'raccoon')
})
test('never using the Knife hands it to the raccoon', () => { const t = table(4); t.go(); const [a, b, c, d] = t.ids; set3(t, [a, b, c]); saveAll(t, { [a]: b, [b]: a, [c]: a, [d]: a }); t.due(); const r = G.now3(t.room); assert.equal(r.unused, a); assert.equal(r.how, 'raccoon') })

function lastTwo() {
  const t = table(3); t.go(); const [a, b, c] = t.ids; saveAll(t, { [a]: b, [b]: a, [c]: a }); t.act(a, { t: 'cut', who: c }); t.act(c, { t: 'words', fact: 'none' }); t.later(15 * SEC)
  assert.equal(G.now3(t.room).kind, 'last'); assert.equal(t.room.stage, 'floor'); t.later(41 * SEC); return t
}
test('the end: both leave it and both win, one grabs and wins alone, both grab and the dead win', () => {
  for (const [x, y, how, who] of [['leave', 'leave', 'both', [0, 1]], ['grab', 'leave', 'one', [0]], ['leave', 'grab', 'one', [1]], ['grab', 'grab', 'dead', [2]]]) {
    const t = lastTwo(); t.act(t.ids[0], { t: 'tap', v: x }); t.act(t.ids[1], { t: 'tap', v: y }); assert.equal(t.room.result.how, how); assert.deepEqual(t.room.result.who, who.map((i) => t.ids[i]))
  }
})
test('two people: same three lines, first to three', () => {
  const t = table(2); t.go(); const [a, b] = t.ids
  const round = (x, y) => { t.later(SHOW + 16 * SEC); t.act(a, { t: 'tap', v: x }); t.act(b, { t: 'tap', v: y }); if (t.room.stage === 'after') { t.act(a, { t: 'next' }); t.act(b, { t: 'next' }) } }
  round('leave', 'leave'); assert.deepEqual(t.room.duel.score, { [a]: 1, [b]: 1, raccoon: 0 }); round('grab', 'grab'); assert.equal(t.room.duel.score.raccoon, 1); round('leave', 'leave'); round('grab', 'leave'); assert.equal(t.room.result.how, 'one'); assert.deepEqual(t.room.result.who, [a])
})
test('the same person can\'t be picked by the dead twice in a row', () => {
  const t = table(7); t.go(); const [a, b, c, d] = t.ids; set3(t, [a, b, c]); saveAll(t, Object.fromEntries(t.ids.map((x) => [x, x === a ? b : a]))); t.act(a, { t: 'cut', who: b }); t.act(b, { t: 'words', fact: 'none' }); t.act(b, { t: 'pick', who: d }); t.later(25 * SEC)
  const r = G.now3(t.room); assert.equal(r.pick, d); saveAll(t, Object.fromEntries(t.ids.map((x) => [x, x === d ? r.up.find((u) => u !== d) : d]))); t.act(d, { t: 'cut', who: r.up.find((u) => u !== d) })
  assert.throws(() => t.act(b, { t: 'pick', who: d }), /again/)
})
test('somebody comes back from the dead once, has the Knife, and can cut anybody living', () => {
  let seen = 0
  for (let seed = 1; seed <= 10; seed++) {
    const t = table(9, { seed }), rnd = dice(seed); t.go()
    while (t.room.stage !== 'over' && !(G.now3(t.room).kind === 'back' && t.room.stage === 'knife')) { for (const id of t.ids) { const a = maybe(G.view(t.room, id, t.ctx), rnd); if (a) try { t.act(id, a) } catch (e) { if (!(e instanceof G.Nope)) throw e } } t.later(5 * SEC) }
    if (t.room.stage === 'over') continue
    seen++; const r = G.now3(t.room), who = r.knife, v = G.view(t.room, who, t.ctx)
    assert.ok(v.you.alive && v.you.back === r.n); assert.equal(v.risk.length, G.living(t.room).length - 1)
    assert.ok(v.truth && v.truth.every((x) => x.n < r.n), 'they still know what they saw, and nothing newer')
    const left = t.room.trash.filter((x) => x !== v.risk[0]); t.later(SHOW + 10 * SEC); t.act(who, { t: 'cut', who: v.risk[0] }); assert.deepEqual(t.room.trash, left, 'whoever hasn\'t been up yet is still next')
  }
  assert.ok(seen >= 8)
})
test('miss two counts in a row and you wander off, but you can still do dead things', () => {
  const t = table(6); t.go(); const z = t.ids[5], rnd = dice(3)
  for (let i = 0; i < 4000 && G.seatOf(t.room, z).alive && t.room.stage !== 'over'; i++) { for (const id of t.ids.slice(0, 5)) { const a = maybe(G.view(t.room, id, t.ctx), rnd); if (a) try { t.act(id, a) } catch (e) { if (!(e instanceof G.Nope)) throw e } } t.later(4 * SEC) }
  const d = G.seatOf(t.room, z).died; assert.ok(['wander', 'knife', 'raccoon', 'floor'].includes(d.how))
})
test('coming late means you\'re dead, you know everything, and somebody has to open the door', () => {
  const t = table(5); t.go()
  const early = G.arrive(t.room, { name: 'Marcus' }, t.ctx).door; t.act(t.ids[0], { t: 'door', id: early, ok: true })
  assert.equal(G.seatOf(t.room, early).alive, true, 'still typing your name when it starts: nobody was counted yet, so you\'re in'); assert.ok(t.room.trash.includes(early))
  while (!G.now3(t.room).counted) t.due()
  const { door } = G.arrive(t.room, { name: 'Fern' }, t.ctx)
  assert.equal(G.view(t.room, t.ids[1], t.ctx).doors[0].name, 'Fern'); t.act(t.ids[1], { t: 'door', id: door, ok: true })
  const v = G.view(t.room, door, t.ctx); assert.equal(v.you.alive, false); assert.equal(v.you.late, true); assert.ok(v.truth); while (t.room.stage !== 'save') t.due(); t.act(door, { t: 'save', who: G.now3(t.room).up[0] })
  const no = G.arrive(t.room, { name: 'Stranger' }, t.ctx); t.act(t.ids[2], { t: 'door', id: no.door, ok: false }); assert.equal(G.seatOf(t.room, no.door), undefined)
})
test('a new phone needs two people who say it\'s really you, one no stops it, and your old phone can answer alone', () => {
  const t = table(5); t.go(); const [a, b, c] = t.ids; t.room.out.length = 0
  let k = G.claim(t.room, { name: 'p1' }, t.ctx); assert.equal(k.seat, a); t.act(b, { t: 'claim', id: k.claim, ok: true }); t.act(b, { t: 'claim', id: k.claim, ok: true }); assert.ok(!t.room.out.some((e) => e.k === 'claimed')); t.act(c, { t: 'claim', id: k.claim, ok: true }); assert.ok(t.room.out.some((e) => e.k === 'claimed' && e.seat === a))
  t.room.out.length = 0; k = G.claim(t.room, { name: 'P1' }, t.ctx); t.act(b, { t: 'claim', id: k.claim, ok: true }); t.act(c, { t: 'claim', id: k.claim, ok: false }); assert.equal(t.room.claims.length, 0); assert.ok(t.room.out.some((e) => e.k === 'noclaim'))
  k = G.claim(t.room, { name: 'P1' }, t.ctx); t.act(a, { t: 'claim', id: k.claim, ok: true }); assert.ok(t.room.out.some((e) => e.k === 'claimed'))
})
test('a friend\'s phone: whoever asks can\'t be the one who says yes, and with two people you find a charger', () => {
  const t = table(4); t.go(); const [a, b, c, d] = t.ids
  G.claim(t.room, { name: 'P2', by: a }, t.ctx); const v = G.view(t.room, c, t.ctx).claims[0]; assert.equal(v.by, a); assert.equal(v.need, 2)
  assert.throws(() => t.act(a, { t: 'claim', id: v.id, ok: true }), /odd/); t.act(c, { t: 'claim', id: v.id, ok: true }); assert.equal(t.room.claims.length, 1); t.act(d, { t: 'claim', id: v.id, ok: true }); assert.equal(t.room.claims.length, 0); assert.ok(t.room.out.some((e) => e.k === 'claimed' && e.seat === b))
  const three = table(3); three.go(); G.claim(three.room, { name: 'P2', by: three.ids[0] }, three.ctx); assert.equal(G.view(three.room, three.ids[2], three.ctx).claims[0].need, 1)
  const two = table(2); two.go(); assert.throws(() => G.claim(two.room, { name: 'P2', by: two.ids[0] }, two.ctx), /charger/); assert.throws(() => G.claim(two.room, { name: 'P1', by: two.ids[0] }, two.ctx), /odd/)
})
test('hold on stops the clock and keep going gives the time back', () => { const t = table(4); t.go(); const due = t.room.due; t.act(t.ids[2], { t: 'hold' }); t.ctx.now += 10 * MIN; G.tick(t.room, t.ctx); assert.equal(t.room.stage, 'save'); assert.throws(() => t.act(t.ids[1], { t: 'save', who: G.now3(t.room).up.find((x) => x !== t.ids[1]) }), /hold/); t.act(t.ids[1], { t: 'unhold' }); assert.equal(t.room.due, due + 10 * MIN) })
test('every page closed in a live game: the game waits', () => { const t = table(4); t.go(); t.ctx.online = new Set(); t.ctx.now += HOUR; G.tick(t.room, t.ctx); assert.ok(t.room.hold && t.room.hold.by === null); assert.equal(t.room.stage, 'save') })
test('having to go: you\'re dead by the next round, and with two people the other one wins', () => {
  const t = table(6); t.go(); const z = t.ids.find((x) => !G.now3(t.room).up.includes(x)); t.act(z, { t: 'bye' }); const rnd = dice(5)
  while (G.now3(t.room).n === 1 && t.room.stage !== 'over') { for (const id of t.ids.filter((x) => x !== z)) { const a = maybe(G.view(t.room, id, t.ctx), rnd); if (a) try { t.act(id, a) } catch (e) { if (!(e instanceof G.Nope)) throw e } } t.later(4 * SEC) }
  assert.equal(G.seatOf(t.room, z).alive, false); assert.equal(G.seatOf(t.room, z).died.how, 'bye')
  const d = table(2); d.go(); d.act(d.ids[0], { t: 'bye' }); assert.deepEqual(d.room.result, { how: 'alone', who: [d.ids[1]], at: d.ctx.now })
})
test('names are cleaned, can\'t repeat, and twenty is the most', () => {
  const t = table(2); assert.throws(() => G.arrive(t.room, { name: ' p1 ' }, t.ctx), /taken/); assert.throws(() => G.arrive(t.room, { name: 'The Raccoon' }, t.ctx), /raccoon/); assert.throws(() => G.arrive(t.room, { name: '   ' }, t.ctx), /noname/)
  const s = G.arrive(t.room, { name: '<b>Zoë\u202e\u0000 the very long' }, t.ctx).seat; assert.equal([...G.seatOf(t.room, s).name].length <= 14, true); assert.ok(!/[\u202e\u0000]/.test(G.seatOf(t.room, s).name))
  while (t.room.seats.length < 20) G.arrive(t.room, { name: 'Q' + t.room.seats.length }, t.ctx); assert.throws(() => G.arrive(t.room, { name: 'One More' }, t.ctx), /full/)
})
test('nonsense from a phone is refused and changes nothing', () => {
  const t = table(4); t.go(); const before = JSON.stringify(t.room)
  for (const a of [null, 5, 'save', {}, { t: '__proto__' }, { t: 'constructor' }, { t: 'save' }, { t: 'save', who: '__proto__' }, { t: 'save', who: ['s1'] }, { t: 'cut', who: 's1' }, { t: 'order', who: 's1' }, { t: 'pick', who: 's2' }, { t: 'words', fact: 'x' }, { t: 'go' }, { t: 'note', to: 'nobody', text: 'x' }, { t: 'note', to: 's2', text: '   ' }, { t: 'got', to: 'zz' }, { t: 'finale', at: 'x' }]) assert.throws(() => t.act(t.ids[0], a), G.Nope, JSON.stringify(a))
  assert.equal(JSON.stringify(t.room), before)
})
test('the clock knows about time zones and the night the clocks change', () => {
  const tz = 'America/Chicago', t = momentIn(tz, 2027, 3, 13, 20); assert.equal(clockIn(tz, t).h, 20); assert.equal(clockIn(tz, nextAt(tz, t, 20)).h, 20); assert.equal(nextAt(tz, t, 20) - t, 23 * HOUR)
  const d = dayTimes(tz, momentIn(tz, 2027, 1, 5, 20), false, null); assert.deepEqual([d.count, d.floor, d.knife, d.late, d.raccoon, d.names].map((x) => { const c = clockIn(tz, x); return c.h + c.min / 60 }), [12, 17, 18, 18.5, 19.5, 20])
  assert.equal(clockIn(tz, suggestFinale(tz, T0, 20)).h, 20)
})

test('a deal: only the three who are up can make one, only the person it\'s made to hears it, and nothing makes you keep it', () => {
  const t = table(6); t.go(); const [a, b, c, d, e] = t.ids; set3(t, [a, b, c])
  assert.throws(() => t.act(d, { t: 'deal', to: a, cut: b }), /odd/, 'you\'re not up'); assert.throws(() => t.act(a, { t: 'deal', to: d }), /odd/, 'you couldn\'t cut them anyway'); assert.throws(() => t.act(a, { t: 'deal', to: b, cut: b }), /odd/)
  t.act(a, { t: 'deal', to: d, cut: b }); t.later(SEC); t.act(a, { t: 'deal', to: b }); t.later(SEC)
  const see = (x) => G.view(t.room, x, t.ctx); assert.deepEqual(see(d).offers, { [a]: b }); assert.deepEqual(see(b).offers, { [a]: 'spare' }); assert.deepEqual(see(e).offers, {}); assert.ok(!JSON.stringify(see(e)).includes('spare')); assert.deepEqual(see(a).mine.deals, { [d]: b, [b]: 'spare' })
  saveAll(t, { [a]: b, [b]: a, [c]: a, [d]: a, [e]: a, [t.ids[5]]: a }); t.act(a, { t: 'cut', who: b }); assert.equal(see(b).offers[a], 'spare'); assert.equal(see(b).truth[0].dealt[a][d], b)
})

test('whoever the last words are about says one thing back, and everybody sees it', () => {
  const t = table(6); t.go(); const [a, b, c, d, e, f] = t.ids; set3(t, [a, b, c]); t.act(d, { t: 'got', to: b }); saveAll(t, { [a]: c, [b]: a, [c]: a, [d]: a, [e]: a, [f]: a }); t.act(a, { t: 'cut', who: b })
  assert.throws(() => t.act(d, { t: 'explain', text: 'wait' }), /late/); t.act(b, { t: 'words', fact: '1:' + d }); assert.throws(() => t.act(e, { t: 'explain', text: 'not mine' }), /late/)
  t.act(d, { t: 'explain', text: 'Ask me WHY I lied.' }); assert.throws(() => t.act(d, { t: 'explain', text: 'and another thing' }), /once/)
  assert.equal(G.view(t.room, e, t.ctx).round.words.reply, 'Ask me WHY I lied.'); assert.equal(G.view(t.room, b, t.ctx).heard[1].meant, 0); assert.equal(G.view(t.room, b, t.ctx).heard[1].said[0], d)
})

test('you can prove you saved the person who cut you, and they have to say something about it', () => {
  const t = table(6); t.go(); const [a, b, c, d, e, f] = t.ids; set3(t, [a, b, c]); for (const x of [d, e]) t.act(x, { t: 'got', to: b }); saveAll(t, { [a]: c, [b]: a, [c]: a, [d]: a, [e]: a, [f]: a }); t.act(a, { t: 'cut', who: b })
  const list = G.view(t.room, b, t.ctx).trueThings; assert.equal(list[1].who, b, 'right after the best lie'); assert.equal(list[1].saved, a); assert.equal(list.filter((x) => x.who === b).length, 1)
  t.act(b, { t: 'words', fact: '1:' + b }); const w = G.view(t.room, e, t.ctx).round.words; assert.equal(w.about, a); assert.equal(W.fact(w, (x) => x), `${b} tried to save ${a}.`)
  assert.throws(() => t.act(b, { t: 'explain', text: 'told you' }), /late/); t.act(a, { t: 'explain', text: 'Well, now I feel weird.' }); assert.equal(G.view(t.room, d, t.ctx).round.words.reply, 'Well, now I feel weird.')
})

test('proving you saved somebody who had nothing to do with it puts nobody on the spot', () => {
  const t = table(6); t.go(); const [a, b, c, d, e, f] = t.ids; set3(t, [a, b, c]); saveAll(t, { [a]: c, [b]: c, [c]: a, [d]: a, [e]: a, [f]: a }); t.act(a, { t: 'cut', who: b })
  const list = G.view(t.room, b, t.ctx).trueThings; assert.equal(list.at(-1).who, b); t.act(b, { t: 'words', fact: '1:' + b }); assert.equal(G.view(t.room, c, t.ctx).round.words.about, null)
  for (const x of t.ids) assert.throws(() => t.act(x, { t: 'explain', text: 'hm' }), /late/)
})

test('whoever’s phone it is comes first when it lists people', () => {
  const N = (x, cap) => (x === 'me' ? (cap ? 'You' : 'you') : x)
  assert.equal(W.winLine({ how: 'both', who: ['Ray', 'me'] }, false, N, 'me'), 'You and Ray both win.')
  assert.equal(W.fact({ who: 'Theo', saved: 'Ray', broke: ['Kelsey', 'me'] }, N), 'Theo tried to save Ray, after telling you and Kelsey “I got you.”')
  assert.equal(W.story({ k: 'wrong', up: ['Theo', 'me', 'Ren'] }, N), 'The raccoon got the wrong trash. You, Theo and Ren were in it.')
  assert.equal(W.story({ k: 'knife', who: 'Theo', most: 1 }, N), 'Theo got the most saves, so Theo got the Knife.'); assert.equal(W.story({ k: 'knife', who: 'me', most: 1 }, N), 'You got the most saves, so you got the Knife.')
})

test('whoever cut the most people is only named when it isn’t half the room', () => {
  const room = { seats: ['a', 'b', 'c', 'd'].map((id) => ({ id })), mail: [], rounds: ['a', 'b', 'a', 'b'].map((by) => ({ by, kind: 'cut', up: [], saves: {}, told: {}, deals: {} })) }
  assert.deepEqual(G.awards(room).knife, { who: ['a', 'b'], n: 2 })
  assert.equal(W.end.knife(['Theo', 'Ren'], 2), 'Theo and Ren cut 2 people each.')
  room.rounds.push(...['c', 'c', 'd', 'd'].map((by) => ({ ...room.rounds[0], by })))
  assert.equal(G.awards(room).knife, null)
})

test('a line that only works with two names isn’t handed out when the Knife’s over everybody', () => {
  const back = W.linesFor('ghost', { h: 'Fern' }), two = W.linesFor('ghost', { h: 'Fern', a: 'Wes', b: 'Bea' })
  assert.ok(back.length >= 5); assert.ok(!back.some((l) => /those two|One of them|\{/.test(l))); assert.ok(two.some((l) => /those two/.test(l)))
})

test('at the end it names whoever saved somebody every time: cut for it first, then a gang, then one nobody noticed', () => {
  const round = (n, up, saves, x = {}) => ({ n, kind: 'cut', counted: true, up: up.split(''), saves: Object.fromEntries(saves.split(' ').map((s) => s.split(''))), told: {}, ...x })
  const room = { seats: 'abcdefg'.split('').map((id) => ({ id })), mail: [], rounds: [round(1, 'bex', 'ab ce de fe ge eb'), round(2, 'bgy', 'ab cb dg fg eb'), round(3, 'egz', 'ce de fg gz ae'), round(4, 'xyz', 'ax bx')] }
  assert.deepEqual(G.awards(room).loyal.map((x) => [x.who.join(''), x.to, x.cut]), [['ae', 'b', false], ['c', 'e', false]])
  room.rounds[1].cut = 'a'; room.rounds[1].by = 'b'
  assert.deepEqual(G.awards(room).loyal.map((x) => [x.who.join(''), x.to, x.cut]), [['a', 'b', true], ['cd', 'e', false]])
  assert.equal(W.end.loyal(['Ann'], 'Bo', true), 'Ann saved Bo every single time. Bo cut Ann.'); assert.equal(W.end.loyal(['Ann'], 'Bo'), 'Ann saved Bo every single time. Nobody noticed.')
})

test('in one place, one person reads the rules out loud first, and can make somebody else do it', () => {
  const t = table(5, { heard: false }); t.go(); const [a, b] = t.ids; assert.equal(t.room.stage, 'read'); assert.equal(t.room.reader, a); assert.equal(t.room.rounds.length, 0)
  assert.throws(() => t.act(b, { t: 'read' }), /late/); t.act(a, { t: 'pass' }); assert.notEqual(t.room.reader, a)
  const late = G.arrive(t.room, { name: 'Marcus' }, t.ctx).door; t.act(b, { t: 'door', id: late, ok: true }); assert.ok(G.seatOf(t.room, late).alive)
  t.act(t.room.reader, { t: 'read' }); assert.equal(t.room.stage, 'save'); assert.ok(t.room.seats.every((s) => s.heard))
  // next game: only if somebody new sat down, and then somebody who knows it reads it to them
  const again = () => { t.room.stage = 'over'; for (const id of t.ids) try { t.act(id, { t: 'again' }) } catch {} }
  again(); assert.equal(t.room.stage, 'lobby'); t.go(); assert.equal(t.room.stage, 'save')
  again(); const f = G.arrive(t.room, { name: 'Fern' }, t.ctx).seat; t.go(); assert.equal(t.room.stage, 'read'); assert.deepEqual(G.view(t.room, b, t.ctx).fresh, [f]); assert.notEqual(t.room.reader, f)
  for (const x of [table(2, { heard: false }), table(6, { heard: false, apart: true })]) { x.go(); assert.notEqual(x.room.stage, 'read') }
  const q = table(4, { heard: false }); q.go(); q.act(q.ids[0], { t: 'bye' }); assert.equal(q.room.stage, 'read'); assert.notEqual(q.room.reader, q.ids[0]); q.act(q.ids[1], { t: 'bye' }); assert.equal(q.room.stage, 'lobby')
  const z = table(4, { heard: false }); z.go(); z.due(); assert.equal(z.room.stage, 'save', 'nobody reads it: it starts anyway')
})
test('everybody\'s in: ten more seconds to change somebody\'s mind, and never before there\'s been time to talk', () => {
  const t = table(5); t.go(); const at = t.ctx.now, up = G.now3(t.room).up, s = (id) => t.act(id, { t: 'save', who: up.find((x) => x !== id) })
  t.ids.forEach(s); assert.equal(t.room.due, at + 45 * SEC); t.ctx.now = at + 40 * SEC; s(t.ids[0]); assert.equal(t.room.due, at + 45 * SEC)
  const q = table(5); q.go(); q.ctx.now += 90 * SEC; const u = G.now3(q.room).up; q.ids.forEach((id) => q.act(id, { t: 'save', who: u.find((x) => x !== id) })); assert.equal(q.room.due, q.ctx.now + 10 * SEC)
})
test('not done yelling: a minute more, once each', () => {
  const t = table(6); t.go(); const [a, b, c, d, e, f] = t.ids; set3(t, [a, b, c]); saveAll(t, { [a]: b, [b]: a, [c]: a, [d]: a, [e]: a, [f]: a }); t.act(a, { t: 'cut', who: b }); assert.throws(() => t.act(c, { t: 'more' }), /late/)
  t.act(b, { t: 'words', fact: 'none' }); t.act(b, { t: 'pick', who: d }); const due = t.room.due; t.act(c, { t: 'more' }); assert.equal(t.room.due, due + MIN); assert.throws(() => t.act(c, { t: 'more' }), /once/); t.act(e, { t: 'more' }); assert.equal(t.room.due, due + 2 * MIN)
})

test('the rulebook says what the phones say', () => {
  const book = readFileSync(new URL('../RULEBOOK.md', import.meta.url), 'utf8')
  const box = book.split('\n').filter((l) => l.startsWith('> ')).map((l) => l.slice(2)).filter(Boolean)
  assert.deepEqual(box, W.reading, 'whoever explains it has the same words in both')
  // the table of how long it takes, against the game's own numbers
  const words = { 'half an hour': 30, 'an hour': 60, 'an hour and three quarters': 105, 'under three hours': 165, 'four and a half hours': 270, 'a whole day': 690 }
  for (const [, n, t] of book.matchAll(/^\| (\d+) \| (.+?) \|$/gm)) assert.equal(words[t] ?? Number(t.split(' ')[0]), aboutHowLong(Number(n)), `${n} people: ${t}`)
  const d = dayTimes('America/Chicago', T0, false, null), at = (t) => clockTime(t, 'America/Chicago')
  assert.deepEqual([d.names, d.count, d.floor, d.knife, d.raccoon].map(at), ['8 PM', 'noon', '5 PM', '6 PM', '7:30 PM'].map((x) => x.replace(' ', '\u00a0')))
  assert.match(book, /three names at 8 at night, the count at noon, the floor by 5, the Knife by 6 \(6:30 if it was on the floor\), the raccoon by 7:30/); assert.equal(at(d.late), '6:30\u00a0PM')
  assert.equal(spans('fast', 7).beg, 10 * SEC); assert.match(book, /ten seconds first, to talk their way out of it/); assert.equal(spans('slow', 14).beg, 2 * MIN); assert.match(book, /two minutes to beg/)
  assert.equal(G.TO, 3); assert.match(book, /First to three/); assert.equal(G.MOST, 20); assert.match(book, /2 to 20 people/)
  assert.ok(!/\bvot(e|ing)\b/i.test(book), 'you save somebody, you never vote')
})

test('nobody comes out of the trash twice before everybody has come out once', () => {
  for (const n of [5, 7, 9, 12, 20]) for (let seed = 1; seed < 12; seed++) {
    const t = table(n, { seed }), seen = {}; t.go()
    for (let i = 0; i < 400 && t.room.stage !== 'over'; i++) {
      const r = G.now3(t.room)
      if (r.kind === 'cut' && t.room.stage === 'save' && !seen[r.n] && G.living(t.room).length > 3) { seen[r.n] = r.up; const on = G.living(t.room).filter((x) => !G.seatOf(t.room, x).back), k = (x) => Object.values(seen).filter((u) => u.includes(x)).length, c = on.map(k); assert.ok(Math.max(...c) - Math.min(...c) <= 1, `${n} people, round ${r.n}: ${c}`) }
      t.later(Math.max(1000, G.nextAlarm(t.room) - t.ctx.now))
    }
    assert.ok(Object.keys(seen).length >= 2)
  }
})

test('everybody talking and nobody saving gets one more minute, once', () => {
  const t = table(7); t.go(); const r = G.now3(t.room), due = t.room.due
  t.later(due - t.ctx.now + 1); assert.equal(t.room.stage, 'save'); assert.equal(r.sigh, true); assert.equal(G.view(t.room, t.ids[0], t.ctx).round.sigh, true)
  t.later(MIN - 1000); assert.equal(t.room.stage, 'save'); t.later(2000); assert.notEqual(t.room.stage, 'save')
  const u = table(7); u.go(); const q = G.now3(u.room); for (const id of u.ids.slice(0, 4)) u.act(id, { t: 'save', who: q.up.find((x) => x !== id) })
  u.later(u.room.due - u.ctx.now + 1); assert.notEqual(u.room.stage, 'save', 'most of them have, so it goes on without the rest')
})
test('nobody waits for the dead', () => {
  const t = table(5); t.go()
  for (let i = 0; i < 200 && !G.dead(t.room).length; i++) t.later(Math.max(1000, G.nextAlarm(t.room) - t.ctx.now))
  while (t.room.stage !== 'save') t.later(Math.max(1000, G.nextAlarm(t.room) - t.ctx.now))
  const r = G.now3(t.room), d = G.dead(t.room)[0]
  assert.ok(!G.view(t.room, t.ids[0], t.ctx).waiting.includes(d))
  for (const id of G.living(t.room)) t.act(id, { t: 'save', who: r.up.find((x) => x !== id) })
  assert.ok(t.room.due - t.ctx.now <= 45 * SEC); assert.equal(r.saves[d], undefined); assert.deepEqual(G.view(t.room, d, t.ctx).waiting, [])
})

test('wander off over the days and the wrong trash comes round again, with whoever has not been in it first, and what the dead picked keeps', () => {
  const t = table(14); t.act(t.ids[0], { t: 'where', apart: true }); t.act(t.ids[0], { t: 'finale', at: t.ctx.now + 12 * 24 * HOUR }); t.go()
  const been = []; let kept = 0, lazy = null
  for (let i = 0; i < 400 && t.room.stage !== 'over' && t.room.stage !== 'rest'; i++) {
    const r = G.now3(t.room), rounds = t.room.rounds.length
    if (rounds === 8) lazy ||= G.living(t.room).find((id) => !r.up.includes(id)) // somebody stops answering in the middle of the first week
    if (t.room.stage === 'save') for (const id of t.ids) if (id !== lazy && !r.saves[id]) t.act(id, { t: 'save', who: r.up.find((x) => x !== id) })
    if (t.room.stage === 'after' && !r.words) t.act(r.cut, { t: 'words', fact: 'none' })
    if (t.room.stage === 'after' && G.picking(t.room)) for (const id of G.dead(t.room)) t.act(id, { t: 'pick', who: G.canPick(t.room)[0] })
    const want = t.room.stage === 'after' ? { ...r.picks } : null
    t.later(Math.max(1000, G.nextAlarm(t.room) - t.ctx.now))
    const x = G.now3(t.room); if (t.room.rounds.length === rounds) continue
    if (x.kind === 'back') { const late = x.up.filter((id) => been.includes(id)), rest = t.room.seats.filter((s) => !s.alive && s.missed < 2 && !been.includes(s.id) && !x.up.includes(s.id)); assert.ok(!late.length || !rest.length, 'nobody goes twice while somebody dead has not been'); been.push(...x.up); if (want && Object.keys(want).length) { kept++; for (const [k, w] of Object.entries(want)) assert.equal(x.picks[k], G.seatOf(t.room, w).alive ? w : undefined) } }
  }
  assert.ok(been.length >= 3); assert.ok(kept >= 1)
})
test('one of you is at work: everybody gets longer while they\'re alive, and nobody asks them to read out loud', () => {
  const t = table(7, { heard: false }), [a, b, c, d] = t.ids; t.act(a, { t: 'far', v: true }); t.go()
  assert.equal(t.room.stage, 'read'); assert.notEqual(t.room.reader, a); assert.ok(G.view(t.room, b, t.ctx).people.find((p) => p.id === a).far); assert.ok(!G.view(t.room, b, t.ctx).you.far)
  for (let i = 0; i < 5; i++) t.act(t.room.reader, { t: 'pass' }); assert.throws(() => t.act(t.room.reader, { t: 'pass' }), /onlyyou/); assert.notEqual(t.room.reader, a)
  t.act(t.room.reader, { t: 'read' }); assert.equal(G.paceOf(t.room, t.ctx.now), 'finale'); t.act(b, { t: 'note', to: 'all', text: 'She can\'t hear us.' }) // there's a big chat, because one of you needs it
  set3(t, [a, b, c]); saveAll(t, Object.fromEntries(t.ids.map((x) => [x, x === b ? c : b]))); t.later(6 * SEC); t.act(b, { t: 'cut', who: a }); assert.equal(G.paceOf(t.room, t.ctx.now), 'fast', 'dead, so nobody waits for them to type')
  // they get home in the middle of it
  t.later(SEC); t.act(a, { t: 'far', v: false }); assert.ok(!G.view(t.room, d, t.ctx).people.find((p) => p.id === a).far); assert.throws(() => t.act(d, { t: 'note', to: 'all', text: 'hi' }), /odd/)
  // everybody somewhere else: nobody reads anything out loud
  const q = table(4, { heard: false }); q.ids.forEach((x) => q.act(x, { t: 'far', v: true })); q.go(); assert.equal(q.room.stage, 'save')
  // whoever's reading it says they're not there after all
  const z = table(4, { heard: false }); z.go(); const was = z.room.reader; z.act(was, { t: 'far', v: true }); assert.equal(z.room.stage, 'read'); assert.notEqual(z.room.reader, was)
})
test('came by a link somebody sent: your phone asks if you\'re in the room, and until you say it guesses you are', () => {
  const t = table(4), x = G.arrive(t.room, { name: 'Nadia', sent: true }, t.ctx).seat, you = () => G.view(t.room, x, t.ctx).you
  assert.ok(you().ask && !you().far); assert.ok(!G.view(t.room, t.ids[1], t.ctx).you.ask); t.act(x, { t: 'far', v: true }); assert.ok(!you().ask && you().far)
  const f = G.arrive(t.room, { name: 'Fern', sent: true }, t.ctx).seat; t.act(t.ids[0], { t: 'where', apart: true }); assert.ok(G.view(t.room, f, t.ctx).you.far && !G.view(t.room, f, t.ctx).you.ask, 'you\'re all somewhere else, so there\'s nothing to ask')
})
test('the last night asks everybody whether they turned up', () => {
  const t = table(12, { apart: true, seed: 4 }), rnd = dice(11); t.go(); const ask = () => t.ids.filter((x) => G.view(t.room, x, t.ctx).you.ask).length
  assert.equal(ask(), 0); for (let i = 0; i < 4000 && G.paceOf(t.room, t.ctx.now) === 'days'; i++) { for (const s of t.room.seats) s.missed = 0; const id = t.ids[Math.floor(rnd() * 12)], a = maybe(G.view(t.room, id, t.ctx), rnd); if (a && a.t !== 'note') try { t.act(id, a) } catch {} ; if (i % 40 === 0) t.due(); else t.later(SEC) }
  while (t.room.stage !== 'save' && t.room.stage !== 'floor') t.due()
  assert.equal(ask(), 12); assert.equal(G.paceOf(t.room, t.ctx.now), 'finale'); const on = G.living(t.room); for (const x of t.ids) t.act(x, { t: 'far', v: x === on[0] })
  assert.equal(ask(), 0); assert.equal(G.paceOf(t.room, t.ctx.now), 'finale'); t.act(on[0], { t: 'far', v: false }); assert.equal(G.paceOf(t.room, t.ctx.now), 'fast', 'all on the same couch, so talking\'s enough')
})
test('a friend\'s phone puts you wherever your friend is', () => {
  const t = table(5), [a, b, c, d] = t.ids; t.act(a, { t: 'far', v: true }); t.go(); const { claim } = G.claim(t.room, { name: 'P1', by: b }, t.ctx)
  t.act(c, { t: 'claim', id: claim, ok: true }); t.act(d, { t: 'claim', id: claim, ok: true }); assert.ok(!G.view(t.room, c, t.ctx).people.find((p) => p.id === a).far)
})
test('if you weren’t looking, you still get told how somebody got the Knife', () => {
  const read = (t) => t.room.feed.map((e) => W.story(e, (x) => G.seatOf(t.room, x).name, null)).filter(Boolean), name = (t, x) => G.seatOf(t.room, x).name
  const t = table(6); t.go(); const [a, b, c, ...rest] = t.ids; set3(t, [a, b, c]); saveAll(t, Object.fromEntries([[a, b], [b, a], [c, a], ...rest.map((x) => [x, a])]))
  assert.ok(read(t).includes(`${name(t, a)} got the most saves, so ${name(t, a)} got the Knife.`))
  const f = tieUp(), [x, y] = f.ids; f.later(SHOW + 16 * SEC); f.act(x, { t: 'tap', v: 'grab' }); f.act(y, { t: 'tap', v: 'leave' })
  assert.ok(read(f).includes(`${name(f, x)} got the Knife.`)); assert.ok(!read(f).some((l) => l.includes('most saves')))
})
