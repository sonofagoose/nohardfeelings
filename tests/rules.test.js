// One rule at a time.
import test from 'node:test'
import assert from 'node:assert/strict'
import * as G from '../game/rules.js'
import { clockIn, momentIn, nextAt, dayTimes, suggestFinale, HOUR, MIN, SEC } from '../game/clock.js'
import { table, maybe, dice, T0 } from './table.js'

// ---------- one rule at a time ----------
const saveAll = (t, how) => { for (const [who, x] of Object.entries(how)) t.act(who, { t: 'save', who: x }); t.later(3 * SEC) }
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
  t.later(15 * SEC); const r = G.now3(t.room); assert.equal(r.pick, e); assert.ok(r.up.includes(e)); assert.equal(r.n, 2)
})

const tieUp = (n = 6) => { const t = table(n); t.go(); const [a, b, c, d, e, f] = t.ids; set3(t, [a, b, c]); saveAll(t, { [a]: b, [b]: a, [c]: a, [d]: b, [e]: a, [f]: b }); assert.equal(t.room.stage, 'floor'); return t }
test('a tie: both leave it and the third one is cut', () => {
  const t = tieUp(), [a, b, c, d] = t.ids
  assert.throws(() => t.act(a, { t: 'tap', v: 'leave' }), /talk/); t.later(16 * SEC)
  assert.throws(() => t.act(c, { t: 'tap', v: 'leave' }), /odd/)
  t.act(a, { t: 'tap', v: 'leave' }); assert.equal(G.view(t.room, b, t.ctx).round.tie.taps, null); t.act(b, { t: 'tap', v: 'leave' })
  const r = G.now3(t.room); assert.equal(r.cut, c); assert.equal(r.how, 'floor'); assert.equal(r.by, null)
})
test('a tie: one grabs it and gets the Knife', () => { const t = tieUp(), [a, b, c] = t.ids; t.later(16 * SEC); t.act(a, { t: 'tap', v: 'leave' }); t.act(b, { t: 'tap', v: 'grab' }); assert.equal(t.room.stage, 'knife'); assert.equal(G.now3(t.room).knife, b); assert.deepEqual(G.options(t.room).sort(), [a, c].sort()) })
test('a tie: both grab it, nobody is dead yet, and the raccoon picks any of the three', () => {
  const seen = new Set()
  for (let seed = 1; seed < 40; seed++) { const t = tieUp(); t.ctx.rnd = dice(seed); t.later(16 * SEC); t.act(t.ids[0], { t: 'tap', v: 'grab' }); t.act(t.ids[1], { t: 'tap', v: 'grab' }); const r = G.now3(t.room); assert.equal(r.how, 'raccoon'); assert.ok(r.up.includes(r.cut)); seen.add(r.cut) }
  assert.equal(seen.size, 3)
})
test('nobody taps: that counts as leaving it', () => { const t = tieUp(); t.due(); assert.equal(G.now3(t.room).cut, t.ids[2]) })
test('three tied: only one grab gets it, anything else is the raccoon\'s', () => {
  for (const [taps, how] of [[['grab', 'leave', 'leave'], 'one'], [['leave', 'leave', 'leave'], 'raccoon'], [['grab', 'grab', 'leave'], 'raccoon']]) {
    const t = table(3); t.go(); const [a, b, c] = t.ids; saveAll(t, { [a]: b, [b]: c, [c]: a }); assert.equal(t.room.stage, 'floor'); assert.equal(G.now3(t.room).tie.third, null)
    t.later(16 * SEC); t.ids.forEach((x, i) => t.act(x, { t: 'tap', v: taps[i] })); assert.equal(G.now3(t.room).tie.how, how)
  }
})
test('handing the Knife to the raccoon: the dead say who, and it can be you', () => {
  const t = table(5); t.go(); let [a, b, c, d, e] = t.ids; set3(t, [a, b, c]); saveAll(t, { [a]: b, [b]: a, [c]: a, [d]: a, [e]: b }); t.act(a, { t: 'cut', who: b }); t.act(b, { t: 'words', fact: 'none' }); t.act(b, { t: 'pick', who: a }); t.later(20 * SEC)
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
  const round = (x, y) => { t.later(16 * SEC); t.act(a, { t: 'tap', v: x }); t.act(b, { t: 'tap', v: y }); if (t.room.stage === 'after') { t.act(a, { t: 'next' }); t.act(b, { t: 'next' }) } }
  round('leave', 'leave'); assert.deepEqual(t.room.duel.score, { [a]: 1, [b]: 1, raccoon: 0 }); round('grab', 'grab'); assert.equal(t.room.duel.score.raccoon, 1); round('leave', 'leave'); round('grab', 'leave'); assert.equal(t.room.result.how, 'one'); assert.deepEqual(t.room.result.who, [a])
})
test('the same person can\'t be picked by the dead twice in a row', () => {
  const t = table(7); t.go(); const [a, b, c, d] = t.ids; set3(t, [a, b, c]); saveAll(t, Object.fromEntries(t.ids.map((x) => [x, x === a ? b : a]))); t.act(a, { t: 'cut', who: b }); t.act(b, { t: 'words', fact: 'none' }); t.act(b, { t: 'pick', who: d }); t.later(20 * SEC)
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
    t.act(who, { t: 'cut', who: v.risk[0] }); assert.equal(t.room.trash.length, G.living(t.room).length)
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
  t.due(); assert.ok(G.now3(t.room).counted)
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
  const d = dayTimes(tz, momentIn(tz, 2027, 1, 5, 20), false, null); assert.deepEqual([d.count, d.floor, d.knife, d.raccoon, d.names].map((x) => { const c = clockIn(tz, x); return c.h + c.min / 60 }), [12, 14, 18, 19.5, 20])
  assert.equal(clockIn(tz, suggestFinale(tz, T0, 20)).h, 20)
})
