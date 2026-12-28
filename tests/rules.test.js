// One rule at a time.
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import * as G from '../game/rules.js'
import * as W from '../game/words.js'
import { know } from '../app/know.js'
import { clockIn, momentIn, nextAt, dayTimes, suggestFinale, aboutHowLong, clockTime, spans, HOUR, MIN, SEC, SHOW } from '../game/clock.js'
import { table, maybe, dice, T0 } from './table.js'

// ---------- one rule at a time ----------
// everybody eligible votes, the last ten seconds run out, and whoever's up gets their half a minute
const saveAll = (t, how) => { for (const [who, x] of Object.entries(how)) t.act(who, { t: 'save', who: x }); if (t.room.stage === 'save') t.due(); if (t.room.stage === 'knife') t.later(SHOW + 30 * SEC) }
// somebody it's theirs to vote for: respects Flip, sides, and no self-voting
const anyUp = (t, id) => { const r = G.now3(t.room), s = G.seatOf(t.room, id); return !G.mayVote(r, s) ? null : r.up.find((x) => x !== id && !(s.alive && x === s.side)) }
function set3(t, up) { const r = G.now3(t.room); t.room.trash = G.living(t.room).filter((x) => !up.includes(x)); r.up = up } // put these three up

test('most votes gets the Knife and cuts one of the other two', () => {
  const t = table(5); t.go(); const [a, b, c, d, e] = t.ids; set3(t, [a, b, c])
  assert.throws(() => t.act(a, { t: 'save', who: a }), /yourself/); assert.throws(() => t.act(a, { t: 'save', who: d }), /odd/)
  t.act(d, { t: 'got', to: b, text: '' }); t.ctx.now += 500; t.act(e, { t: 'got', to: b, text: '' })
  saveAll(t, { [a]: b, [b]: a, [c]: a, [d]: a, [e]: b })
  assert.equal(t.room.stage, 'knife'); assert.equal(G.now3(t.room).knife, a)
  const v = G.view(t.room, b, t.ctx); assert.deepEqual(v.gotYou, { said: [d, e], meant: 1 }); assert.deepEqual(v.risk.sort(), [b, c].sort())
  assert.throws(() => t.act(a, { t: 'cut', who: d }), /odd/); assert.throws(() => t.act(b, { t: 'cut', who: c }), /late/)
  t.act(a, { t: 'cut', who: b }); assert.equal(t.room.stage, 'after'); assert.ok(!G.living(t.room).includes(b))
  const dead = G.view(t.room, b, t.ctx); assert.equal(dead.receipts[0].who, d, 'the person who lied to you comes first'); assert.deepEqual(dead.receipts[0].broke, [b])
  assert.equal(G.view(t.room, c, t.ctx).receipts, undefined)
  t.act(b, { t: 'leak', fact: dead.receipts[0].id }); assert.equal(G.view(t.room, c, t.ctx).leaks[0].who, d)
  assert.throws(() => t.act(b, { t: 'leak', fact: dead.receipts[1].id }), /once/)
  t.act(b, { t: 'pick', who: e }); assert.throws(() => t.act(c, { t: 'pick', who: e }), /alive/)
  t.later(35 * SEC); const r = G.now3(t.room); assert.equal(r.pick, e); assert.ok(r.up.includes(e)); assert.equal(r.n, 2)
})

const tieUp = (n = 6) => { const t = table(n); t.go(); const [a, b, c, d, e, f] = t.ids; set3(t, [a, b, c]); saveAll(t, { [a]: b, [b]: a, [c]: a, [d]: b, [e]: a, [f]: b }); assert.equal(t.room.stage, 'floor'); return t }
test('a tie: both leave it and the third one is cut', () => {
  const t = tieUp(), [a, b, c] = t.ids
  assert.throws(() => t.act(a, { t: 'tap', v: 'leave' }), /talk/); t.later(SHOW + 16 * SEC)
  assert.throws(() => t.act(c, { t: 'tap', v: 'leave' }), /odd/)
  t.act(a, { t: 'tap', v: 'leave' }); assert.equal(G.view(t.room, b, t.ctx).round.tie.taps, null); t.act(b, { t: 'tap', v: 'leave' })
  const r = G.now3(t.room); assert.equal(r.cut, c); assert.equal(r.how, 'floor'); assert.equal(r.by, null)
})
test('a tie: one grabs it and gets the Knife', () => { const t = tieUp(), [a, b, c] = t.ids; t.later(SHOW + 16 * SEC); t.act(a, { t: 'tap', v: 'leave' }); t.act(b, { t: 'tap', v: 'grab' }); assert.equal(t.room.stage, 'knife'); assert.throws(() => t.act(b, { t: 'cut', who: a }), /beg/, 'they get time to beg'); assert.equal(G.now3(t.room).knife, b); assert.deepEqual(G.options(t.room).sort(), [a, c].sort()) })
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
  const t = table(5); t.go(); let [a, b, c, d, e] = t.ids; set3(t, [a, b, c]); saveAll(t, { [a]: b, [b]: a, [c]: a, [d]: a, [e]: b }); t.act(a, { t: 'cut', who: b }); t.act(b, { t: 'pick', who: a }); t.later(35 * SEC)
  const up = G.now3(t.room).up; assert.ok(up.includes(a)); const others = G.living(t.room).filter((x) => x !== a), x = {}; for (const o of others) x[o] = a; x[a] = up.find((u) => u !== a); saveAll(t, x)
  assert.equal(G.now3(t.room).knife, a); t.act(a, { t: 'hand' }); assert.equal(t.room.stage, 'raccoon')
  assert.ok(G.view(t.room, b, t.ctx).risk.includes(a)); assert.throws(() => t.act(c, { t: 'order', who: a }), /alive/)
  assert.equal(G.view(t.room, c, t.ctx).orders, undefined)
  t.act(b, { t: 'order', who: a }); assert.equal(G.now3(t.room).cut, a); assert.equal(G.now3(t.room).how, 'raccoon')
})
test('never using the Knife hands it to the raccoon', () => { const t = table(4); t.go(); const [a, b, c, d] = t.ids; set3(t, [a, b, c]); saveAll(t, { [a]: b, [b]: a, [c]: a, [d]: a }); t.due(); const r = G.now3(t.room); assert.equal(r.unused, a); assert.equal(r.how, 'raccoon') })

// Down to the last two. Every round, whoever's first out of the trash gets the Knife and cuts whoever's last.
function lastTwo(n = 4, opt) {
  const t = table(n, opt); t.go()
  while (G.living(t.room).length > 2) {
    const r = G.now3(t.room), [x, , y] = r.up
    for (const id of t.ids) if (G.mayVote(r, G.seatOf(t.room, id))) t.act(id, { t: 'save', who: id === x ? y : x })
    t.due(); t.later(SHOW + 30 * SEC); t.act(x, { t: 'cut', who: y }); t.later(MIN)
  }
  const r = G.now3(t.room); assert.equal(r.kind, 'last'); return { t, r, two: r.up, dead: G.dead(t.room) }
}
test('the end: the dead pick who wins, by most votes, and the last two don\'t get a say', () => {
  const { t, r, two: [a, b], dead: [x, y, z] } = lastTwo(5)
  assert.equal(t.room.stage, 'save'); assert.deepEqual(G.view(t.room, a, t.ctx).waiting.sort(), [x, y, z].sort())
  assert.throws(() => t.act(a, { t: 'save', who: b }), /nosave/); assert.throws(() => t.act(a, { t: 'save', who: a }), /yourself/); assert.throws(() => t.act(a, { t: 'got', to: b, text: '' }), /nosave/); assert.throws(() => t.act(a, { t: 'deal', to: b, text: '' }), /late/)
  t.act(x, { t: 'got', to: a, text: '' }); t.act(x, { t: 'save', who: b }); t.act(y, { t: 'save', who: a }); t.act(z, { t: 'save', who: a }); t.act(z, { t: 'save', who: b }) // changed their mind
  assert.equal(t.room.stage, 'save'); t.later(30 * SEC); assert.equal(t.room.stage, 'save', 'the last two get a minute to talk, however fast everybody picks'); assert.ok(!JSON.stringify(G.view(t.room, a, t.ctx)).includes('"saves"'))
  t.later(31 * SEC); assert.equal(t.room.stage, 'over'); assert.deepEqual([t.room.result.how, t.room.result.who, t.room.result.saves], ['saved', [b], [2, 1]])
  // and then everybody sees whose was whose, and who said something else
  const v = G.view(t.room, a, t.ctx), last = v.truth.at(-1); assert.deepEqual(last.saves, { [x]: b, [y]: a, [z]: b }); assert.deepEqual(last.told[x], [a]); assert.equal(r.tie, null)
})
test('three people: whoever got cut decides it alone', () => {
  const { t, two: [a, b], dead } = lastTwo(3); assert.equal(dead.length, 1); t.act(dead[0], { t: 'save', who: a }); t.later(61 * SEC); assert.deepEqual([t.room.result.how, t.room.result.who, t.room.result.saves], ['saved', [a], [1, 0]]); void b
})
test('the end: the dead are split, so it\'s a tie, and the Knife\'s on the floor with the same three lines', () => {
  for (const [x, y, how, who] of [['leave', 'leave', 'both', [0, 1]], ['grab', 'leave', 'one', [0]], ['leave', 'grab', 'one', [1]], ['grab', 'grab', 'dead', null]]) {
    const { t, r, two, dead } = lastTwo(4); t.act(dead[0], { t: 'save', who: two[0] }); t.act(dead[1], { t: 'save', who: two[1] }); t.later(61 * SEC)
    assert.equal(t.room.stage, 'floor'); assert.deepEqual(r.tie.who, two); assert.equal(r.tie.third, null); assert.throws(() => t.act(two[0], { t: 'tap', v: 'leave' }), /talk/); assert.equal(G.view(t.room, two[0], t.ctx).truth, undefined, 'it isn\'t over, so who picked who is still a secret')
    t.later(SHOW + 41 * SEC); t.act(two[0], { t: 'tap', v: x }); t.act(two[1], { t: 'tap', v: y }); assert.equal(t.room.result.how, how); assert.deepEqual(t.room.result.who, who ? who.map((i) => two[i]) : dead)
  }
})
test('the end: nobody picks anybody, and that\'s a tie too. Nobody dead to ask, and it\'s straight to the floor', () => {
  const { t, r } = lastTwo(4); t.due(); assert.equal(t.room.stage, 'save', 'one more minute first'); t.due(); assert.equal(t.room.stage, 'floor'); assert.deepEqual(Object.values(r.tally), [0, 0])
  const q = table(3); q.go(); const [a, b, c] = q.ids; saveAll(q, { [a]: b, [b]: a, [c]: a }); q.act(a, { t: 'cut', who: c }); q.act(c, { t: 'bye' }); q.later(MIN); assert.equal(G.now3(q.room).kind, 'last'); assert.equal(q.room.stage, 'floor')
  const o = table(3); o.room.oldEnd = true; o.go(); const [d, e, f] = o.ids; saveAll(o, { [d]: e, [e]: d, [f]: d }); o.act(d, { t: 'cut', who: f }); o.later(MIN); assert.equal(o.room.stage, 'floor', 'a game from before the dead got to pick still ends the way it did')
})
test('the end: it waits for the dead who are there, and not for the ones who went to bed', () => {
  const { t, two: [a], dead: [x, y, z] } = lastTwo(5); t.ctx.online = new Set([x]); G.seatOf(t.room, y).missed = 0; G.seatOf(t.room, z).missed = 1
  assert.deepEqual(G.view(t.room, a, t.ctx).waiting.sort(), [x, y].sort(), 'and everybody\'s phone says who it\'s waiting for')
  t.act(x, { t: 'save', who: a }); t.later(2 * MIN); assert.equal(t.room.stage, 'save', 'y voted last time, so their phone\'s only in their pocket'); t.act(y, { t: 'save', who: a }); t.later(11 * SEC); assert.equal(t.room.result.how, 'saved')
})
test('the end: what\'s between the two of you, on both your phones', () => {
  const t = table(4); t.go(); const [a, b, c, d] = t.ids; set3(t, [a, b, c]); t.act(a, { t: 'got', to: c, text: '' }); saveAll(t, { [a]: b, [b]: a, [c]: a, [d]: a }); t.act(a, { t: 'cut', who: c }); t.later(MIN)
  const r = G.now3(t.room); assert.deepEqual([...r.up].sort(), [a, b, d].sort()); saveAll(t, { [a]: d, [b]: a, [d]: a }) // 3 living vote pre-Flip: a gets 2, d gets 1
  assert.equal(r.knife, a); t.act(a, { t: 'hand' }); t.act(c, { t: 'order', who: d }); t.later(MIN); assert.equal(G.now3(t.room).kind, 'last')
  assert.deepEqual(G.view(t.room, a, t.ctx).past, { [c]: { cut: 'knife', lied: 1, saved: 0 }, [d]: { cut: 'handed', lied: 0, saved: 1 } })
  assert.deepEqual(G.view(t.room, c, t.ctx).past, { [a]: { cut: 'knife', lied: 1, saved: 0 }, [b]: { cut: null, lied: 0, saved: 0 } })
  assert.equal(W.save.last.did({ cut: 'knife', lied: 2, saved: 1 }), 'You stabbed them, lied to them in writing twice and trusted them with the Knife once.'); assert.equal(W.save.last.toYou({ cut: 'floor', lied: 0, saved: 2 }), 'Called a truce on the floor and left you for the raccoon. Also trusted you with the Knife twice.'); assert.equal(W.save.last.toYou({}), 'Never gave you the Knife.')
})
test('one of the last two goes home while the dead are making up their minds', () => { const { t, two: [a, b] } = lastTwo(4); t.act(a, { t: 'bye' }); assert.equal(t.room.stage, 'over'); assert.deepEqual([t.room.result.how, t.room.result.who], ['alone', [b]]) })
test('two people: same three lines, first to three', () => {
  const t = table(2); t.go(); const [a, b] = t.ids
  const round = (x, y) => { t.later(SHOW + 16 * SEC); t.act(a, { t: 'tap', v: x }); t.act(b, { t: 'tap', v: y }); if (t.room.stage === 'after') { t.act(a, { t: 'next' }); t.act(b, { t: 'next' }) } }
  round('leave', 'leave'); assert.deepEqual(t.room.duel.score, { [a]: 1, [b]: 1, raccoon: 0 }); round('grab', 'grab'); assert.equal(t.room.duel.score.raccoon, 1); round('leave', 'leave'); round('grab', 'leave'); assert.equal(t.room.result.how, 'one'); assert.deepEqual(t.room.result.who, [a])
})
test('the same person can\'t be picked by the dead twice in a row', () => {
  const t = table(7); t.go(); const [a, b, c, d] = t.ids; set3(t, [a, b, c]); saveAll(t, Object.fromEntries(t.ids.map((x) => [x, x === a ? b : a]))); t.act(a, { t: 'cut', who: b }); t.act(b, { t: 'pick', who: d }); t.later(35 * SEC)
  const r = G.now3(t.room); assert.equal(r.pick, d); saveAll(t, Object.fromEntries(G.living(t.room).map((x) => [x, x === d ? r.up.find((u) => u !== d) : d]))); t.act(d, { t: 'cut', who: r.up.find((u) => u !== d) })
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
    const left = t.room.trash.filter((x) => x !== v.risk[0]); t.later(SHOW + 30 * SEC); t.act(who, { t: 'cut', who: v.risk[0] }); assert.deepEqual(t.room.trash, left, 'whoever hasn\'t been up yet is still next')
  }
  assert.ok(seen >= 8)
})
test('miss two counts in a row and you wander off, but you can still do dead things', () => {
  const t = table(6); t.go(); const z = t.ids[5], rnd = dice(3)
  for (let i = 0; i < 4000 && G.seatOf(t.room, z).alive && t.room.stage !== 'over'; i++) { for (const id of t.ids.slice(0, 5)) { const a = maybe(G.view(t.room, id, t.ctx), rnd); if (a) try { t.act(id, a) } catch (e) { if (!(e instanceof G.Nope)) throw e } } t.later(4 * SEC) }
  const d = G.seatOf(t.room, z).died; assert.ok(['wander', 'knife', 'raccoon', 'floor'].includes(d.how))
})
test('coming late means you\'re in the Afterparty, you know everything, and somebody has to open the door', () => {
  const t = table(6); t.go()
  const early = G.arrive(t.room, { name: 'Marcus' }, t.ctx).door; t.act(t.ids[0], { t: 'door', id: early, ok: true })
  assert.equal(G.seatOf(t.room, early).alive, true, 'still typing your name when it starts: nobody was counted yet, so you\'re in'); assert.ok(t.room.trash.includes(early))
  t.act(t.ids[0], { t: 'save', who: anyUp(t, t.ids[0]) })
  while (!G.now3(t.room).counted) t.due()
  const { door } = G.arrive(t.room, { name: 'Fern' }, t.ctx)
  assert.equal(G.view(t.room, t.ids[1], t.ctx).doors[0].name, 'Fern'); t.act(t.ids[1], { t: 'door', id: door, ok: true })
  const v = G.view(t.room, door, t.ctx); assert.equal(v.you.alive, false); assert.equal(v.you.late, true); assert.ok(v.truth); assert.ok(v.you.canLeak)
  while (t.room.stage !== 'save') t.due()
  // Before the Flip (2 dead out of 6, flipPoint=3), the latecomer can't vote yet, but CAN drop a Receipt!
  assert.throws(() => t.act(door, { t: 'save', who: G.now3(t.room).up[0] }), /waitflip/)
  const rec = G.view(t.room, door, t.ctx).receipts[0]; t.act(door, { t: 'leak', fact: rec.id }); assert.equal(t.room.leaks.length, 1)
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
test('names are cleaned, can\'t repeat, and twenty-four is the most', () => {
  const t = table(2); assert.throws(() => G.arrive(t.room, { name: ' p1 ' }, t.ctx), /taken/); assert.throws(() => G.arrive(t.room, { name: 'The Raccoon' }, t.ctx), /raccoon/); assert.throws(() => G.arrive(t.room, { name: 'Afterparty' }, t.ctx), /raccoon/); assert.throws(() => G.arrive(t.room, { name: '   ' }, t.ctx), /noname/)
  const s = G.arrive(t.room, { name: '<b>Zoë\u202e\u0000 the very long' }, t.ctx).seat; assert.equal([...G.seatOf(t.room, s).name].length <= 14, true); assert.ok(!/[\u202e\u0000]/.test(G.seatOf(t.room, s).name))
  while (t.room.seats.length < 24) G.arrive(t.room, { name: 'Q' + t.room.seats.length }, t.ctx); assert.throws(() => G.arrive(t.room, { name: 'One More' }, t.ctx), /full/)
})
test('nonsense from a phone is refused and changes nothing', () => {
  const t = table(4); t.go(); const before = JSON.stringify(t.room)
  for (const a of [null, 5, 'save', {}, { t: '__proto__' }, { t: 'constructor' }, { t: 'save' }, { t: 'save', who: '__proto__' }, { t: 'save', who: ['s1'] }, { t: 'cut', who: 's1' }, { t: 'order', who: 's1' }, { t: 'pick', who: 's2' }, { t: 'leak', fact: 'x' }, { t: 'go' }, { t: 'note', to: 'nobody', text: 'x' }, { t: 'note', to: 's2', text: '   ' }, { t: 'got', to: 'zz' }, { t: 'finale', at: 'x' }]) assert.throws(() => t.act(t.ids[0], a), G.Nope, JSON.stringify(a))
  assert.equal(JSON.stringify(t.room), before)
})
test('the clock knows about time zones and the night the clocks change', () => {
  const tz = 'America/Chicago', t = momentIn(tz, 2027, 3, 13, 20); assert.equal(clockIn(tz, t).h, 20); assert.equal(clockIn(tz, nextAt(tz, t, 20)).h, 20); assert.equal(nextAt(tz, t, 20) - t, 23 * HOUR)
  const d = dayTimes(tz, momentIn(tz, 2027, 1, 5, 20), false, null); assert.deepEqual([d.count, d.floor, d.knife, d.late, d.raccoon, d.names].map((x) => { const c = clockIn(tz, x); return c.h + c.min / 60 }), [12, 17, 18, 18.5, 19.5, 20])
  assert.equal(clockIn(tz, suggestFinale(tz, T0, 20)).h, 20)
})

test('"I won\'t cut you": only the three who are up can put it in writing, only the person it\'s for sees it, and nothing makes you keep it', () => {
  const t = table(6); t.go(); const [a, b, c, d, e] = t.ids; set3(t, [a, b, c])
  assert.throws(() => t.act(d, { t: 'deal', to: a }), /odd/, 'you\'re not up'); assert.throws(() => t.act(a, { t: 'deal', to: d }), /odd/, 'you couldn\'t cut them anyway')
  t.act(a, { t: 'deal', to: b }); t.later(SEC); t.act(a, { t: 'deal', to: c }); t.later(SEC)
  const see = (x) => G.view(t.room, x, t.ctx); assert.deepEqual(see(b).offers, { [a]: 'spare' }); assert.deepEqual(see(e).offers, {}); assert.ok(!JSON.stringify(see(e)).includes('spare')); assert.deepEqual(see(a).mine.deals, { [b]: 'spare', [c]: 'spare' })
  assert.deepEqual(W.deal.yours(see(a).mine.deals, (x) => x.toUpperCase()), `You put in writing to both ${b.toUpperCase()} and ${c.toUpperCase()}: “I won’t cut you.”`)
  saveAll(t, { [a]: b, [b]: a, [c]: a, [d]: a, [e]: a, [t.ids[5]]: a }); t.act(a, { t: 'cut', who: b }); assert.equal(see(b).offers[a], 'spare'); assert.equal(see(b).truth[0].dealt[a][c], 'spare')
})

test('Afterparty Drop a Receipt: 1-use anytime bomb, duct-tape blocked, rejects duplicates, prioritizes betrayals & self-trust-of-killer', () => {
  const t = table(6); t.go(); const [a, b, c, d, e, f] = t.ids; set3(t, [a, b, c])
  t.act(d, { t: 'got', to: b }); t.later(SEC); t.act(e, { t: 'got', to: b })
  saveAll(t, { [a]: c, [b]: a, [c]: a, [d]: a, [e]: a, [f]: a }); t.act(a, { t: 'cut', who: b })
  // Receipts prioritize written betrayal against b, and b trusting their own killer (a)
  const list = G.view(t.room, b, t.ctx).receipts
  assert.equal(list[0].broke.includes(b), true)
  assert.ok(list.some((x) => x.who === b && x.saved === a))
  assert.equal(G.view(t.room, c, t.ctx).receipts, undefined, 'living players never receive receipts list')
  assert.throws(() => t.act(c, { t: 'leak', fact: '1:' + d }), /alive/)
  // Duct tape blocks Drop a Receipt!
  hand(t, c, 'tape'); t.act(c, { t: 'favor', to: b })
  assert.equal(G.view(t.room, b, t.ctx).you.canLeak, false)
  assert.throws(() => t.act(b, { t: 'leak', fact: '1:' + d }), /tape/)
  // Advance to round 2; b stays taped until someone gets cut, then untaped and drops mid-round!
  t.due(); const r2 = G.now3(t.room)
  assert.equal(t.room.stage, 'save')
  assert.equal(G.seatOf(t.room, b).tape, true)
  const [x, y] = r2.up; saveAll(t, Object.fromEntries(G.living(t.room).map((id) => [id, id === x ? y : x]))); t.act(x, { t: 'cut', who: y })
  assert.equal(G.seatOf(t.room, b).tape, false)
  assert.equal(G.view(t.room, b, t.ctx).you.canLeak, true)
  // Advance to round 3 save stage so b drops mid-vote!
  t.due(); assert.equal(t.room.stage, 'save')
  t.act(b, { t: 'leak', fact: '1:' + d })
  assert.equal(t.room.leaks.length, 1); assert.equal(t.room.leaks[0].who, d); assert.equal(t.room.leaks[0].by, b)
  assert.equal(G.view(t.room, b, t.ctx).you.receiptUsed, true)
  assert.throws(() => t.act(b, { t: 'leak', fact: '1:' + e }), /once/)
  // Rap Sheet (app/know.js): living player c now sees the leaked Receipt about d, and does NOT see unleaked vote of e!
  const vc = G.view(t.room, c, t.ctx), N = (id) => G.seatOf(t.room, id)?.name || id
  const sheetD = know(vc, G.mailFor(t.room, c), d, N), sheetE = know(vc, G.mailFor(t.room, c), e, N)
  assert.ok(sheetD.some((row) => row.leaked && row.text.includes('Receipt dropped by')), 'leaked Receipt stamped into living Rap Sheet')
  assert.ok(!sheetE.some((row) => row.leaked), 'unleaked vote stays private on living Rap Sheet')
  // Another dead player (y) cannot drop the exact same already-leaked Receipt
  assert.throws(() => t.act(y, { t: 'leak', fact: '1:' + d }), /odd/)
  t.act(y, { t: 'leak', fact: '1:' + e }); assert.equal(t.room.leaks.length, 2)
})

test('whoever’s phone it is comes first when it lists people', () => {
  const N = (x, cap) => (x === 'me' ? (cap ? 'You' : 'you') : x)
  assert.equal(W.winLine({ how: 'both', who: ['Ray', 'me'] }, false, N, 'me'), 'You and Ray both win!')
  assert.equal(W.fact({ who: 'Theo', saved: 'Ray', broke: ['Kelsey', 'me'] }, N), 'Theo wrote “I got your back, twin” to you and Kelsey, then trusted Ray with the Knife.')
  assert.equal(W.story({ k: 'wrong', up: ['Theo', 'me', 'Ren'] }, N), 'The raccoon cracked open the wrong trash can: you, Theo and Ren fell out.')
  assert.equal(W.story({ k: 'knife', who: 'Theo', most: 1 }, N), 'Theo got the most votes and took the Knife.'); assert.equal(W.story({ k: 'knife', who: 'me', most: 1 }, N), 'You got the most votes and took the Knife.')
})

test('whoever cut the most people is only named when it isn’t half the room', () => {
  const room = { seats: ['a', 'b', 'c', 'd'].map((id) => ({ id })), mail: [], leaks: [], rounds: ['a', 'b', 'a', 'b'].map((by) => ({ by, kind: 'cut', up: [], saves: {}, told: {}, deals: {} })) }
  assert.deepEqual(G.awards(room).knife, { who: ['a', 'b'], n: 2 })
  assert.equal(W.end.knife(['Theo', 'Ren'], 2), 'Theo and Ren racked up 2 stabs each.')
  room.rounds.push(...['c', 'c', 'd', 'd'].map((by) => ({ ...room.rounds[0], by })))
  assert.equal(G.awards(room).knife, null)
})

test('at the end it names whoever trusted somebody every time: cut for it first, then a gang, then one nobody noticed', () => {
  const round = (n, up, saves, x = {}) => ({ n, kind: 'cut', counted: true, up: up.split(''), saves: Object.fromEntries(saves.split(' ').map((s) => s.split(''))), told: {}, ...x })
  const room = { seats: 'abcdefg'.split('').map((id) => ({ id })), mail: [], leaks: [], rounds: [round(1, 'bex', 'ab ce de fe ge eb'), round(2, 'bgy', 'ab cb dg fg eb'), round(3, 'egz', 'ce de fg gz ae'), round(4, 'xyz', 'ax bx')] }
  assert.deepEqual(G.awards(room).loyal.map((x) => [x.who.join(''), x.to, x.cut]), [['ae', 'b', false], ['c', 'e', false]])
  room.rounds[1].cut = 'a'; room.rounds[1].by = 'b'
  assert.deepEqual(G.awards(room).loyal.map((x) => [x.who.join(''), x.to, x.cut]), [['a', 'b', true], ['cd', 'e', false]])
  // picking somebody else out of the wrong trash can means it wasn't every time
  room.rounds.push(round(5, 'bxy', 'ax cx dx', { kind: 'back' }))
  assert.deepEqual(G.awards(room).loyal.map((x) => [x.who.join(''), x.to, x.cut]), [['cd', 'e', false], ['e', 'b', false]])
  assert.equal(W.end.loyal(['Ann'], 'Bo', true), 'Ann trusted Bo with the Knife every single time, and Bo stabbed them anyway.'); assert.equal(W.end.loyal(['Ann'], 'Bo'), 'Ann trusted Bo with the Knife every single time.')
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
  const t = table(6); t.go(); const [a, b, c, d, e, f] = t.ids; set3(t, [a, b, c]); saveAll(t, { [a]: b, [b]: a, [c]: a, [d]: a, [e]: a, [f]: a }); t.act(a, { t: 'cut', who: b })
  t.act(b, { t: 'pick', who: d }); const due = t.room.due; t.act(c, { t: 'more' }); assert.equal(t.room.due, due + MIN); assert.throws(() => t.act(c, { t: 'more' }), /once/); t.act(e, { t: 'more' }); assert.equal(t.room.due, due + 2 * MIN)
})

test('the rulebook says what the phones say', () => {
  const book = readFileSync(new URL('../RULEBOOK.md', import.meta.url), 'utf8')
  const box = book.split('\n').filter((l) => l.startsWith('> ')).map((l) => l.slice(2)).filter(Boolean)
  assert.deepEqual(box, W.reading, 'whoever explains it has the same words in both')
  // and the one more line for nine or more, which goes in straight after the third
  assert.deepEqual(W.readingFor(8), W.reading); assert.equal(W.readingFor(9).length, 9); assert.ok(book.includes(`“${W.readingFor(11)[3]}”`)); assert.deepEqual(W.readingFor(9).filter((_, i) => i !== 3), W.reading)
  // the table of how long it takes, against the game's own numbers
  const words = { 'half an hour': 30, 'an hour': 60, 'an hour and a half': 85, 'an hour and three quarters': 105, 'three hours': 180, 'five hours': 305, 'a whole day': 765, 'a day and a night': 1390 }
  for (const [, n, t] of book.matchAll(/^\| (\d+) \| (.+?) \|$/gm)) assert.equal(words[t] ?? Number(t.split(' ')[0]), aboutHowLong(Number(n)), `${n} people: ${t}`)
  const d = dayTimes('America/Chicago', T0, false, null), at = (t) => clockTime(t, 'America/Chicago')
  assert.deepEqual([d.names, d.count, d.floor, d.knife, d.raccoon].map(at), ['8 PM', 'noon', '5 PM', '6 PM', '7:30 PM'].map((x) => x.replace(' ', '\u00a0')))
  assert.equal(at(d.late), '6:30\u00a0PM')
  // with sides, which is every game over days, there are two counts: nine and five
  const o = dayTimes('America/Chicago', T0, false, null, 'outer'), i = dayTimes('America/Chicago', o.knife, false, null, 'inner')
  assert.deepEqual([o.count, o.knife, i.count, i.knife, i.names].map(at), ['9 AM', 'noon', '5 PM', '7 PM', '8 PM'].map((x) => x.replace(' ', '\u00a0')))
  assert.match(book, /The three sides are up at 8 at night, and those votes get counted at 9 in the morning\. The side with the Knife has until noon to use it\. The side that got cut does its own round that afternoon, with the count at 5 and the cut by 7, and then all three sides are up again at 8/)
  assert.equal(spans('fast', 7).beg, 30 * SEC); assert.match(book, /half a minute first, to talk their way out of it/); assert.equal(spans('slow', 14).beg, 2 * MIN); assert.match(book, /two minutes to beg/)
  assert.equal(G.TO, 3); assert.match(book, /First to three/); assert.equal(G.MOST, 24); assert.match(book, /2 to 24 people/)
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
  // three sides. The first one gets the Knife every time and cuts the second, so whoever wanders off on the third is left alone long enough to do it.
  G.seatAt(t.room, Object.fromEntries(t.ids.map((id, i) => [id, G.SIDES[i % 3]])))
  const been = []; let kept = 0, lazy = null
  for (let i = 0; i < 400 && t.room.stage !== 'over' && t.room.stage !== 'rest'; i++) {
    const r = G.now3(t.room), rounds = t.room.rounds.length
    if (rounds === 8) lazy ||= G.sitting(t.room, G.SIDES[2])[0] // somebody stops answering in the middle of the first week
    if (t.room.stage === 'knife' && G.isSide(r.knife)) for (const id of G.sitting(t.room, r.knife)) if (!r.cut && G.options(t.room).includes(G.SIDES[1])) t.act(id, { t: 'cut', who: G.SIDES[1] })
    if (t.room.stage === 'save') for (const id of t.ids) if (id !== lazy && !r.saves[id] && anyUp(t, id) && !(r.kind === 'last' && r.up.includes(id))) t.act(id, { t: 'save', who: anyUp(t, id) })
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
  set3(t, [a, b, c]); saveAll(t, Object.fromEntries(t.ids.map((x) => [x, x === b ? c : b]))); t.later(16 * SEC); t.act(b, { t: 'cut', who: a }); assert.equal(G.paceOf(t.room, t.ctx.now), 'fast', 'dead, so nobody waits for them to type')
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
  assert.ok(read(t).includes(`${name(t, a)} got the most votes and took the Knife.`))
  const f = tieUp(), [x, y] = f.ids; f.later(SHOW + 16 * SEC); f.act(x, { t: 'tap', v: 'grab' }); f.act(y, { t: 'tap', v: 'leave' })
  assert.ok(read(f).includes(`${name(f, x)} took the Knife.`)); assert.ok(!read(f).some((l) => l.includes('most votes')))
})

// ---------- favors ----------
// give somebody a particular favor, whatever they were dealt
const hand = (t, id, k) => { G.seatOf(t.room, id).favor = { k, used: null, lost: false } }
const toKnife = (t, n = 6) => { const [a, b, c, d, e, f] = t.ids; set3(t, [a, b, c]); const how = { [a]: b, [b]: a, [c]: a, [d]: a, [e]: a, [f]: b }; for (const k of Object.keys(how)) if (!t.ids.slice(0, n).includes(k)) delete how[k]; for (const [who, x] of Object.entries(how)) t.act(who, { t: 'save', who: x }); t.due(); assert.equal(t.room.stage, 'knife'); assert.equal(G.now3(t.room).knife, a) }

test('everybody gets one favor, it\'s one of each before there\'s two of anything, and two people get none', () => {
  for (const n of [3, 5, 7, 8, 14, 20]) {
    const t = table(n); t.go(); const got = {}; for (const s of t.room.seats) { assert.ok(G.FAVORS.includes(s.favor.k)); got[s.favor.k] = (got[s.favor.k] || 0) + 1 }
    assert.ok(Math.max(...Object.values(got)) <= Math.ceil(n / 7), `${n} people: ${JSON.stringify(got)}`); if (n >= 7) assert.equal(Object.keys(got).length, 7)
    assert.deepEqual(G.view(t.room, t.ids[0], t.ctx).people.map((p) => p.favor.k), t.room.seats.map((s) => s.favor.k), 'everybody can see whose is whose')
  }
  const two = table(2); two.go(); assert.ok(two.room.seats.every((s) => !s.favor))
  // the raccoon pulls the same three names whether or not anybody's dealt a favor
  const x = table(7, { seed: 5 }), y = table(7, { seed: 5 }); let calls = 0; const r = y.ctx.rnd; y.ctx.rnd = () => { calls++; return r() }; x.go(); y.go(); assert.deepEqual(G.now3(x.room).up, G.now3(y.room).up); assert.ok(calls < 12)
})

test('you can\'t do yourself a favor, you only get one, and it\'s gone if you\'re cut with it in your pocket', () => {
  const t = table(6); t.go(); const [a, b, c, d] = t.ids; hand(t, d, 'tape'); hand(t, b, 'magnet'); hand(t, c, 'tape')
  assert.throws(() => t.act(d, { t: 'favor', to: d }), /selfish/)
  t.act(d, { t: 'favor', to: b }); assert.ok(G.view(t.room, a, t.ctx).people.find((p) => p.id === b).tape); assert.ok(G.view(t.room, a, t.ctx).people.find((p) => p.id === d).favor.used)
  assert.throws(() => t.act(d, { t: 'favor', to: c }), /nofavor/)
  assert.deepEqual(G.view(t.room, c, t.ctx).round.favors.map((f) => [f.by, f.k, f.to]), [[d, 'tape', b]], 'everybody sees it')
  toKnife(t); t.later(SHOW + 30 * SEC); t.act(a, { t: 'cut', who: b })
  assert.ok(G.seatOf(t.room, b).favor.lost, 'it went in the trash with them'); assert.throws(() => t.act(b, { t: 'favor', to: c }), /nofavor/)
  assert.deepEqual(G.awards(t.room).grave.map((x) => x.id).includes(b), true)
})

test('duct tape: not a word in writing until somebody\'s cut', () => {
  const t = table(6); t.go(); const [a, b, c, d] = t.ids; hand(t, d, 'tape'); set3(t, [a, b, c]); t.act(d, { t: 'favor', to: b })
  assert.throws(() => t.act(b, { t: 'note', to: a, text: 'mmf' }), /tape/); assert.throws(() => t.act(b, { t: 'got', to: a, text: '' }), /tape/); assert.throws(() => t.act(b, { t: 'deal', to: a }), /tape/)
  t.act(b, { t: 'save', who: a }) // they can still vote
  assert.throws(() => t.act(d, { t: 'favor', to: b }), /nofavor/)
  toKnife(t); t.later(SHOW + 30 * SEC); t.act(a, { t: 'cut', who: c }); assert.ok(!G.seatOf(t.room, b).tape); t.act(b, { t: 'note', to: a, text: 'finally' })
})

test('the oven mitt: whoever\'s wearing it can\'t be cut, unless everybody who could be is wearing one', () => {
  const t = table(7); t.go(); const [a, b, c, d, e] = t.ids; hand(t, d, 'mitt'); hand(t, e, 'mitt'); toKnife(t, 7)
  assert.throws(() => t.act(d, { t: 'favor', to: a }), /nomitt/, 'not whoever has the Knife'); assert.throws(() => t.act(d, { t: 'favor', to: e }), /nomitt/, 'not somebody who isn\'t up')
  t.act(d, { t: 'favor', to: b }); let v = G.view(t.room, a, t.ctx); assert.deepEqual(v.risk.sort(), [b, c].sort()); assert.deepEqual(v.can, [c]); assert.deepEqual(v.round.mitts, [b])
  t.later(SHOW + 30 * SEC); assert.throws(() => t.act(a, { t: 'cut', who: b }), /odd/)
  t.act(e, { t: 'favor', to: c }); v = G.view(t.room, a, t.ctx); assert.deepEqual(v.can.sort(), [b, c].sort(), 'both in mitts, so mitts don\'t count')
  t.act(a, { t: 'cut', who: b }); assert.ok(!G.living(t.room).includes(b))
  // and if the Knife goes to the raccoon, he can't cut them either
  const q = table(7); q.go(); const [k, l, m, n] = q.ids; hand(q, n, 'mitt'); toKnife(q, 7); q.act(n, { t: 'favor', to: l }); q.later(SHOW + 30 * SEC); q.act(k, { t: 'hand' })
  assert.notEqual(G.now3(q.room).cut, l, 'nobody was dead to ask, so the raccoon picked. Any of the three, except the one in the mitt.'); assert.deepEqual(G.options(q.room).sort(), [k, m].sort())
  // A tie, and the third one's in a mitt. If they both leave it, the raccoon gets it, and it's one of those two.
  const f = tieUp(), [x, y, z, w] = f.ids; hand(f, w, 'mitt'); f.act(w, { t: 'favor', to: z }); assert.deepEqual(G.view(f.room, z, f.ctx).can.sort(), [x, y].sort()); f.later(SHOW + 16 * SEC); f.act(x, { t: 'tap', v: 'leave' }); f.act(y, { t: 'tap', v: 'leave' })
  let end = G.now3(f.room); assert.equal(end.how, 'raccoon'); assert.ok([x, y].includes(end.cut)); assert.match(f.room.feed.filter((m) => m.k === 'floor').map((m) => W.story(m, (id) => (id === z ? 'you' : G.seatOf(f.room, id).name)))[0], /Truce on the floor, but you had an oven mitt on—the raccoon took it\./)
  // unless all three are wearing one, and then none of them counts
  const all = tieUp(), [l1, l2, l3, m1, m2, m3] = all.ids; for (const [by, to] of [[m1, l1], [m2, l2], [m3, l3]]) { hand(all, by, 'mitt'); all.act(by, { t: 'favor', to }) } all.later(SHOW + 16 * SEC); all.act(l1, { t: 'tap', v: 'leave' }); all.act(l2, { t: 'tap', v: 'leave' }); end = G.now3(all.room); assert.equal(end.how, 'floor'); assert.equal(end.cut, l3)
})

test('a second magnet: their next vote counts twice, and carries over to the Afterparty after the Flip', () => {
  const t = table(5); t.go(); const [a, b, c, d, e] = t.ids; hand(t, d, 'magnet'); set3(t, [a, b, c])
  t.act(d, { t: 'favor', to: e }); assert.equal(G.view(t.room, a, t.ctx).people.find((p) => p.id === e).extra, 1)
  // without it: a has 3, b has 2. With e's magnet on b: a has 3, b has 3 -> wait: let's make b win 4-2!
  saveAll(t, { [a]: b, [b]: a, [c]: b, [d]: a, [e]: b }); const r = G.now3(t.room); assert.deepEqual(r.tally, { [a]: 2, [b]: 4, [c]: 0 }); assert.equal(r.knife, b); assert.deepEqual(G.view(t.room, a, t.ctx).round.twice, { [e]: 2 })
  assert.equal(G.seatOf(t.room, e).extra, 0)
  // given to c before c dies: c holds the extra magnet through R2 and spends it once the Flip triggers in R3!
  hand(t, e, 'magnet'); t.act(e, { t: 'favor', to: c }); t.act(b, { t: 'cut', who: c }); t.later(MIN)
  const r2 = G.now3(t.room); assert.equal(r2.n, 2); assert.equal(r2.flipped, false)
  const [x, y] = r2.up; saveAll(t, Object.fromEntries(G.living(t.room).map((id) => [id, id === x ? y : x]))); t.act(x, { t: 'cut', who: y }); t.later(MIN)
  const r3 = G.now3(t.room); assert.equal(r3.n, 3); assert.equal(r3.flipped, true, 'at 5p with 2 dead, Flip triggers in R3')
  // Afterparty (c and y) votes; c has extra magnet so c's vote counts twice (total = 3)!
  t.act(c, { t: 'save', who: r3.up[0] }); t.act(y, { t: 'save', who: r3.up[1] }); t.due()
  assert.equal(r3.twice[c], 2); assert.equal(r3.tally[r3.up[0]], 2); assert.equal(r3.tally[r3.up[1]], 1)
})

test('superglue: everybody sees who an active voter picked, and they can\'t change it', () => {
  const t = table(6); t.go(); const [a, b, c, d, e] = t.ids; hand(t, d, 'glue'); hand(t, e, 'glue'); set3(t, [a, b, c])
  t.act(e, { t: 'save', who: a }); t.act(d, { t: 'favor', to: e })
  assert.equal(G.view(t.room, b, t.ctx).round.glued[e], a, 'it\'s on everybody\'s phone'); assert.throws(() => t.act(e, { t: 'save', who: b }), /glued/)
  // glued before they've voted: the first one sticks
  t.act(e, { t: 'favor', to: d }); assert.equal(G.view(t.room, b, t.ctx).round.glued[d], null); t.act(d, { t: 'save', who: c }); assert.equal(G.view(t.room, b, t.ctx).round.glued[d], c); assert.throws(() => t.act(d, { t: 'save', who: a }), /glued/)
  // nobody else's vote shows
  assert.deepEqual(Object.keys(G.view(t.room, b, t.ctx).round.glued).sort(), [d, e].sort()); assert.ok(!JSON.stringify(G.view(t.room, b, t.ctx)).includes('"saves"'))
  for (const id of [a, b, c, t.ids[5]]) t.act(id, { t: 'save', who: id === a ? b : a }); t.due(); assert.equal(t.room.stage, 'knife'); assert.throws(() => { hand(t, b, 'glue'); t.act(b, { t: 'favor', to: c }) }, /counted/)
})

test('the flashlight: one living person looks at one round, and everybody knows which', () => {
  const t = table(6); t.go(); const [a, b, c, d, e] = t.ids; hand(t, d, 'light')
  assert.throws(() => t.act(d, { t: 'favor', to: e }), /dark/, 'nothing\'s been counted yet')
  toKnife(t); t.act(d, { t: 'favor', to: e }); assert.ok(G.view(t.room, e, t.ctx).you.light); assert.ok(!G.view(t.room, d, t.ctx).you.light)
  assert.throws(() => t.act(d, { t: 'shine', n: 1 }), /late/); assert.throws(() => t.act(e, { t: 'shine', n: 2 }), /odd/)
  t.act(e, { t: 'shine', n: 1 }); const v = G.view(t.room, e, t.ctx)
  assert.deepEqual(v.lit, [{ n: 1, up: [a, b, c], cut: null, did: G.now3(t.room).saves }]); assert.equal(v.truth, undefined); assert.ok(!v.you.light)
  assert.equal(G.view(t.room, d, t.ctx).lit, undefined, 'only whoever\'s holding it'); assert.equal(t.room.feed.at(-1).k, 'shine'); assert.equal(t.room.feed.at(-1).round, 1)
  // somebody dead can see everything already
  t.later(SHOW + 30 * SEC); t.act(a, { t: 'cut', who: b }); hand(t, c, 'light'); assert.throws(() => t.act(c, { t: 'favor', to: b }), /seesall/)
})

test('the pantry: isolated timer (never resets beg clock), blocks cut with pantryCut, and shifts cleanly across hold/unhold', () => {
  const t = table(6); t.go(); const [a, b, c, d, e] = t.ids; hand(t, d, 'pantry'); hand(t, e, 'pantry')
  assert.throws(() => t.act(d, { t: 'favor', to: b }), /noknife/)
  toKnife(t); assert.throws(() => t.act(d, { t: 'favor', to: a }), /noknife/, 'not the one holding it')
  // early on, pantry keeps room.opens completely untouched and records sender (by)
  const opens = t.room.opens; t.act(d, { t: 'favor', to: b }); assert.equal(t.room.opens, opens)
  assert.deepEqual(G.view(t.room, c, t.ctx).round.aside, { who: b, with: a, until: t.ctx.now + 20 * SEC, by: d })
  assert.throws(() => t.act(a, { t: 'cut', who: b }), /pantryCut/)
  assert.throws(() => t.act(a, { t: 'hand' }), /pantryCut/)
  assert.throws(() => t.act(c, { t: 'note', to: a, text: 'me too' }), /pantry/); t.act(b, { t: 'note', to: a, text: 'listen' }); t.later(SEC); t.act(c, { t: 'note', to: b, text: 'what are you saying' })
  // Pausing during pantry shifts aside.until cleanly on unhold!
  const beforeHold = G.now3(t.room).aside.until
  t.act(c, { t: 'hold' }); t.ctx.now += 15 * SEC; t.act(c, { t: 'unhold' })
  assert.equal(G.now3(t.room).aside.until, beforeHold + 15 * SEC)
  t.later(20 * SEC); t.act(c, { t: 'note', to: a, text: 'me too' })
  // AFTER beg clock expires, Pantry fires without resetting room.opens, blocks cut with pantryCut, and unlocks cleanly after 20s
  t.later(SHOW + 20 * SEC); assert.ok(t.ctx.now > t.room.opens)
  const oldOpens = t.room.opens
  t.act(e, { t: 'favor', to: c }); assert.equal(t.room.opens, oldOpens, 'pantry never mutates expired beg clock')
  assert.throws(() => t.act(a, { t: 'cut', who: c }), /pantryCut/)
  t.later(20 * SEC); t.act(a, { t: 'cut', who: c })
})

test('butter: whoever\'s holding the Knife drops it, and it\'s on the floor between the other two', () => {
  const t = table(6); t.go(); const [a, b, c, d] = t.ids; hand(t, d, 'butter'); hand(t, a, 'butter'); hand(t, c, 'butter')
  assert.throws(() => t.act(d, { t: 'favor' }), /noknife/)
  toKnife(t); assert.throws(() => t.act(a, { t: 'favor' }), /selfish/, 'not your own fingers')
  t.act(d, { t: 'favor' }); let r = G.now3(t.room); assert.equal(t.room.stage, 'floor'); assert.equal(r.knife, null); assert.deepEqual(r.tie.who.sort(), [b, c].sort()); assert.equal(r.tie.third, a); assert.equal(r.tie.dropped, a); assert.equal(r.tie.i, 1)
  t.later(SHOW + 16 * SEC); t.act(b, { t: 'tap', v: 'grab' }); t.act(c, { t: 'tap', v: 'leave' }); assert.equal(t.room.stage, 'knife'); assert.equal(r.knife, b); assert.deepEqual(G.options(t.room).sort(), [a, c].sort())
  // and again, by one of the two it could be
  t.act(c, { t: 'favor' }); r = G.now3(t.room); assert.equal(r.tie.i, 2); assert.equal(r.tie.third, b); t.later(16 * SEC); t.act(a, { t: 'tap', v: 'leave' }); t.act(c, { t: 'tap', v: 'leave' })
  assert.equal(r.cut, b, 'they both left it, so the one who dropped it is cut'); assert.equal(r.how, 'floor')
})

test('butter on Wrong Trash Can: revived player drops the Knife straight to the raccoon, putting every living player (including them!) at risk', () => {
  const t = table(6, { seed: 2 }); t.go()
  // Play 3 cuts so Wrong Trash Can triggers in round 4
  for (let i = 0; i < 3; i++) {
    const r = G.now3(t.room), [x, , y] = r.up
    for (const id of t.ids) if (G.mayVote(r, G.seatOf(t.room, id))) t.act(id, { t: 'save', who: id === x ? y : x })
    t.due(); t.later(SHOW + 30 * SEC); t.act(x, { t: 'cut', who: y }); t.later(MIN)
  }
  const r = G.now3(t.room); assert.equal(r.kind, 'back', 'Wrong Trash Can triggers at 3 living / 3 dead')
  // Everyone (living + dead) can vote on Wrong Trash Can!
  const target = r.up[0], livingIds = G.living(t.room), deadIds = G.dead(t.room)
  for (const id of [...livingIds, ...deadIds]) if (id !== target) t.act(id, { t: 'save', who: target })
  t.act(target, { t: 'save', who: r.up[1] }); t.due()
  assert.equal(t.room.stage, 'knife'); assert.equal(r.knife, target); assert.equal(G.seatOf(t.room, target).alive, true)
  const butterer = livingIds[0]; hand(t, butterer, 'butter')
  t.act(butterer, { t: 'favor' })
  assert.equal(t.room.stage, 'raccoon', 'Knife goes straight to the raccoon on Wrong Trash Can')
  assert.equal(r.dropped, target)
  const risk = G.view(t.room, butterer, t.ctx).can
  assert.ok(risk.includes(target), 'the butter-fingered revived player is now at risk from the raccoon!')
  assert.equal(risk.length, G.living(t.room).length)
  // Afterparty orders the raccoon to maul the revived player right back into the Afterparty!
  for (const d of G.dead(t.room)) if (t.room.stage === 'raccoon') t.act(d, { t: 'order', who: target })
  assert.equal(r.cut, target); assert.equal(r.how, 'raccoon'); assert.equal(G.seatOf(t.room, target).alive, false)
})

test('with two left, a favor only works on the dead while they pick, or it\'s duct tape. The dead can\'t do any', () => {
  const { t, two: [a, b], dead: [x, y] } = lastTwo(4); for (const id of [a, b]) assert.ok(!G.seatOf(t.room, id).favor.lost)
  G.seatOf(t.room, x).favor.lost = true; assert.throws(() => t.act(x, { t: 'favor', to: a }), /nofavor/)
  for (const k of ['mitt', 'light', 'pantry', 'butter']) { hand(t, a, k); assert.throws(() => t.act(a, { t: 'favor', to: x }), /notnow/) }
  hand(t, a, 'magnet'); assert.throws(() => t.act(a, { t: 'favor', to: b }), /odd/); t.act(a, { t: 'favor', to: x }) // a bribe, in front of everybody
  hand(t, b, 'glue'); t.act(b, { t: 'favor', to: y }); t.act(y, { t: 'save', who: b }); assert.equal(G.view(t.room, a, t.ctx).round.glued[y], b); assert.throws(() => t.act(y, { t: 'save', who: a }), /glued/)
  t.act(x, { t: 'save', who: a }); t.later(61 * SEC); assert.deepEqual([t.room.result.how, t.room.result.who, t.room.result.saves], ['saved', [a], [2, 1]])
  const u = lastTwo(4); hand(u.t, u.two[0], 'tape'); u.t.act(u.two[0], { t: 'favor', to: u.two[1] }); assert.throws(() => u.t.act(u.two[1], { t: 'note', to: u.dead[0], text: 'please' }), /tape/)
})

test('over days: a dropped Knife stays on the floor at least an hour, and the pantry is an hour with nobody else writing in', () => {
  // twelve people apart is three sides: the first one gets the Knife and cuts the second, and it's inside that side that this happens
  const t = table(12, { apart: true }); t.go(); const o = G.now3(t.room), [A, B] = o.up
  for (const id of t.ids) t.act(id, { t: 'save', who: G.seatOf(t.room, id).side === A ? B : A }); while (t.room.stage === 'save') t.due()
  assert.equal(o.knife, A); for (const id of G.sitting(t.room, A)) if (!o.cut) t.act(id, { t: 'cut', who: B })
  const r = G.now3(t.room), [a, b, c] = r.up, rest = t.ids.filter((x) => !r.up.includes(x)); assert.equal(r.side, B)
  for (const id of G.sitting(t.room, B)) t.act(id, { t: 'save', who: id === a ? b : a }); while (t.room.stage === 'save') t.due()
  assert.equal(t.room.stage, 'knife'); assert.equal(r.knife, a); assert.equal(G.paceOf(t.room, t.ctx.now), 'days')
  hand(t, rest[0], 'pantry'); hand(t, rest[1], 'butter')
  const now = t.ctx.now; t.act(rest[0], { t: 'favor', to: b }); assert.equal(r.aside.until, Math.min(t.room.due - MIN, now + HOUR)); assert.throws(() => t.act(a, { t: 'cut', who: c }), /pantryCut/); assert.throws(() => t.act(c, { t: 'note', to: a, text: 'hey' }), /pantry/)
  t.ctx.now = t.room.due - 10 * MIN; t.act(rest[1], { t: 'favor' }); assert.equal(t.room.stage, 'floor'); assert.ok(t.room.due >= t.ctx.now + HOUR, 'an hour, even this late in the day')
})

// ---------- sides ----------
// Nine or more of you is three sides. It's the same round, one size up.
function sided(n = 12, opt) { const t = table(n, opt); t.go(); G.seatAt(t.room, Object.fromEntries(t.ids.map((id, i) => [id, G.SIDES[i % 3]]))); return t }
const at = (t, T) => G.sitting(t.room, T)
const saveSides = (t, how) => { const r = G.now3(t.room); for (const id of t.ids) if (G.mayVote(r, G.seatOf(t.room, id)) && how(id)) t.act(id, { t: 'save', who: how(id) }); if (t.room.stage === 'save') t.due(); if (t.room.stage === 'knife') t.later(SHOW + 30 * SEC) }
function sideRound(t, K, X) {
  saveSides(t, (id) => { const s = G.seatOf(t.room, id); return !s.alive ? K : s.side === K ? X : K })
  const o = G.now3(t.room); for (const id of at(t, K)) if (!o.cut) t.act(id, { t: 'cut', who: X })
  const r = G.now3(t.room), [a, b] = r.up; for (const id of t.ids) if (G.mayVote(r, G.seatOf(t.room, id))) t.act(id, { t: 'save', who: id === a ? b : a }); t.due(); t.later(SHOW + 30 * SEC)
  t.act(a, { t: 'cut', who: b }); t.later(MIN); return b
}

test('nine or more of you is three sides, as even as they go, and eight or fewer is one', () => {
  for (let n = 3; n <= 24; n++) {
    const t = table(n); t.go(); const sizes = G.SIDES.map((x) => at(t, x).length), r = G.now3(t.room)
    if (n < 9) { assert.equal(t.room.sides, 0); assert.deepEqual(sizes, [0, 0, 0]); assert.equal(r.kind, 'cut'); continue }
    assert.equal(t.room.sides, 1); assert.equal(sizes.reduce((a, b) => a + b), n); assert.ok(Math.max(...sizes) - Math.min(...sizes) <= 1, `${n}: ${sizes}`)
    assert.equal(r.kind, 'sides'); assert.deepEqual(r.up, G.SIDES); assert.equal(Object.keys(r.sat).length, n)
  }
})

test('three sides are up: vote for one that is not yours, most votes gets the Knife, and the side that is cut cuts one of its own', () => {
  const t = sided(), [C, S, D] = G.SIDES, c = at(t, C), s = at(t, S), d = at(t, D), r = G.now3(t.room)
  assert.equal(G.view(t.room, c[0], t.ctx).sides, true); assert.equal(G.view(t.room, c[0], t.ctx).you.side, C)
  assert.throws(() => t.act(c[0], { t: 'save', who: C }), /yourside/); assert.throws(() => t.act(c[0], { t: 'save', who: s[0] }), /odd/)
  saveSides(t, (id) => (c.includes(id) || d.includes(id) ? S : s.indexOf(id) < 2 ? C : D)) // Checks and Dots all vote Stripes
  assert.equal(t.room.stage, 'knife'); assert.equal(r.knife, S); assert.deepEqual(r.tally, { [C]: 2, [S]: 8, [D]: 2 })
  // the Knife is the whole side's, and most taps does it
  assert.throws(() => t.act(c[0], { t: 'cut', who: D }), /late/); assert.throws(() => t.act(s[0], { t: 'cut', who: S }), /odd/)
  t.act(s[0], { t: 'cut', who: C }); assert.equal(t.room.stage, 'knife'); assert.equal(G.view(t.room, s[1], t.ctx).tapped[S], 1); assert.equal(G.view(t.room, s[1], t.ctx).mine.chop, null, 'nobody sees what somebody else tapped')
  t.act(s[1], { t: 'cut', who: D }); t.act(s[1], { t: 'cut', who: C }) // changed their mind
  assert.equal(r.cut, null); t.act(s[2], { t: 'cut', who: C }) // three of four, and the fourth can't change it
  const x = G.now3(t.room); assert.equal(r.cut, C); assert.equal(r.by, S); assert.deepEqual(r.chopped, { [C]: 3 }); assert.equal(x.n, 2); assert.equal(x.kind, 'cut'); assert.equal(x.side, C); assert.equal(x.outer, 1)
  assert.ok(x.up.every((id) => c.includes(id))); assert.equal(t.room.stage, 'save'); assert.equal(G.living(t.room).length, 12, 'cutting a side kills nobody yet')
  // now it's up to Checks. Nobody else gets a say, and nobody's dead yet.
  assert.throws(() => t.act(s[0], { t: 'save', who: x.up[0] }), /theirs/); assert.throws(() => t.act(s[0], { t: 'got', to: x.up[0], text: '' }), /theirs/)
  assert.deepEqual(G.view(t.room, s[0], t.ctx).waiting.sort(), c.slice().sort())
  const [a, b, e] = x.up, f = c.find((id) => !x.up.includes(id))
  for (const [who, to] of [[a, b], [b, a], [e, a], [f, a]]) t.act(who, { t: 'save', who: to }); t.due(); t.later(SHOW + 30 * SEC)
  assert.equal(x.knife, a); t.act(a, { t: 'cut', who: b }); assert.ok(!G.living(t.room).includes(b)); assert.equal(at(t, C).length, 3)
  // and then it's three sides again; before the Flip, dead player b sits in the Afterparty and waits for the Flip
  t.later(MIN); const y = G.now3(t.room); assert.equal(y.kind, 'sides'); assert.throws(() => t.act(b, { t: 'save', who: C }), /waitflip/)
  assert.equal(G.seatOf(t.room, s[3]).missed, 0, 'nobody at another side missed a count that was not theirs')
})

test('a side that cannot decide has given the Knife to the raccoon, and then it could be them', () => {
  const t = sided(), [C, S, D] = G.SIDES, s = at(t, S), r = G.now3(t.room)
  saveSides(t, (id) => (s.includes(id) ? C : S))
  t.act(s[0], { t: 'cut', who: C }); t.act(s[1], { t: 'cut', who: C }); t.act(s[2], { t: 'cut', who: D }); t.act(s[3], { t: 'cut', who: D })
  assert.equal(r.unused, S); assert.deepEqual(r.chopped, { [C]: 2, [D]: 2 }); assert.equal(r.knife, 'raccoon')
  assert.ok(G.isSide(r.cut)); assert.equal(r.how, 'raccoon'); assert.equal(G.now3(t.room).side, r.cut) // nobody's dead, so it was luck, out of all three
  // most of a side can hand it over on purpose
  const u = sided(12, { seed: 2 }), q = G.now3(u.room), z = at(u, S); saveSides(u, (id) => (z.includes(id) ? C : S))
  u.act(z[0], { t: 'hand' }); u.act(z[1], { t: 'hand' }); u.act(z[2], { t: 'hand' }); assert.equal(q.handed, S); assert.equal(q.knife, 'raccoon')
  // and when time runs out, it's whoever bothered
  const w = sided(12, { seed: 3 }), p = G.now3(w.room), y = at(w, S); saveSides(w, (id) => (y.includes(id) ? C : S))
  w.act(y[0], { t: 'cut', who: D }); assert.equal(p.cut, null); w.due(); assert.equal(p.cut, D); assert.equal(p.by, S); assert.deepEqual(p.chopped, { [D]: 1 })
})

test('two sides tie and the Knife is on the floor: a side grabs it if more of them grab it than leave it', () => {
  const tie = (seed) => { const t = sided(12, { seed }), [C, S, D] = G.SIDES, c = at(t, C), s = at(t, S), d = at(t, D); saveSides(t, (id) => (c.includes(id) ? S : s.includes(id) ? C : d.indexOf(id) < 2 ? C : S)); return { t, c, s, d, r: G.now3(t.room) } }
  const [C, S, D] = G.SIDES, { t, c, s, d, r } = tie(1)
  assert.equal(t.room.stage, 'floor'); assert.deepEqual(r.tie.who, [C, S]); assert.equal(r.tie.third, D)
  assert.throws(() => t.act(c[0], { t: 'tap', v: 'grab' }), /talk/); t.later(SHOW + 16 * SEC); assert.throws(() => t.act(d[0], { t: 'tap', v: 'grab' }), /odd/)
  for (const id of c) t.act(id, { t: 'tap', v: c.indexOf(id) < 2 ? 'grab' : 'leave' }) // two and two isn't more
  assert.equal(G.view(t.room, d[0], t.ctx).tapped[C], 4); assert.equal(G.view(t.room, d[0], t.ctx).round.tie.taps, null)
  for (const id of s) t.act(id, { t: 'tap', v: s.indexOf(id) < 3 ? 'grab' : 'leave' })
  assert.deepEqual(r.tie.grab, [S]); assert.deepEqual(r.tie.grabs, { [C]: 2, [S]: 3 }); assert.equal(r.knife, S); assert.equal(t.room.stage, 'knife')
  const v = G.view(t.room, d[0], t.ctx); assert.equal(v.round.tie.taps, null, 'everybody sees how many, and nobody alive sees who'); assert.deepEqual(v.round.tie.grabs, { [C]: 2, [S]: 3 }); assert.deepEqual(v.round.tie.of, { [C]: 4, [S]: 4 })
  // they both leave it, and the third side's cut
  const b = tie(2); b.t.later(SHOW + 16 * SEC); for (const id of [...b.c, ...b.s]) b.t.act(id, { t: 'tap', v: 'leave' })
  assert.equal(b.r.cut, D); assert.equal(b.r.how, 'floor'); assert.equal(G.now3(b.t.room).side, D)
  // they both grab it, and the raccoon's got it: nobody's dead, so it's luck
  const g = tie(3); g.t.later(SHOW + 16 * SEC); for (const id of [...g.c, ...g.s]) g.t.act(id, { t: 'tap', v: 'grab' })
  assert.equal(g.r.tie.how, 'raccoon'); assert.equal(g.r.how, 'raccoon'); assert.ok(G.isSide(g.r.cut))
})

test('a side needs three, so the raccoon moves somebody over from the biggest one, and eight of you is one side', () => {
  const t = sided(10), [C, S, D] = G.SIDES // four, three and three
  sideRound(t, C, S); assert.equal(G.living(t.room).length, 9)
  const moved = t.room.feed.find((e) => e.k === 'moved'); assert.ok(moved && moved.from === C && moved.to === S); assert.deepEqual(G.SIDES.map((x) => at(t, x).length), [3, 3, 3])
  assert.equal(G.now3(t.room).sat[moved.who], S); assert.equal(t.room.sides, 1)
  sideRound(t, C, D); assert.equal(t.room.sides, 0); assert.ok(t.room.feed.some((e) => e.k === 'push'))
  const r = G.now3(t.room); assert.equal(r.kind, 'cut'); assert.equal(r.side, null); assert.equal(G.living(t.room).length, 8); assert.equal(t.room.trash.length, 5, 'everybody alive went back in the trash, and three came out')
  assert.equal(G.view(t.room, G.living(t.room)[0], t.ctx).sides, false); assert.equal(G.view(t.room, r.up[0], t.ctx).waiting.length, 8)
  assert.ok(G.view(t.room, r.up[0], t.ctx).people.every((p) => p.side), 'everybody still knows which side everybody was at')
})

test('a favor works on whatever is up: an oven mitt on a side, butter on a side\'s fingers, and never your own side', () => {
  const t = sided(), [C, S, D] = G.SIDES, c = at(t, C), s = at(t, S), d = at(t, D), r = G.now3(t.room)
  hand(t, c[0], 'mitt'); hand(t, d[0], 'butter'); hand(t, d[1], 'mitt'); hand(t, c[1], 'pantry')
  assert.throws(() => t.act(c[0], { t: 'favor', to: C }), /selfish/); assert.throws(() => t.act(c[0], { t: 'favor', to: s[0] }), /nomitt/)
  saveSides(t, (id) => (s.includes(id) ? C : S)) // Stripes has the Knife
  assert.throws(() => t.act(c[1], { t: 'favor', to: s[0] }), /noknife/, 'they are already in there')
  t.act(c[1], { t: 'favor', to: d[2] }); assert.equal(r.aside.with, S); assert.throws(() => t.act(c[0], { t: 'note', to: s[0], text: 'psst' }), /pantry/); t.act(s[1], { t: 'note', to: s[0], text: 'us' }); t.act(d[2], { t: 'note', to: s[0], text: 'me' }); t.later(21 * SEC)
  t.act(d[1], { t: 'favor', to: C }); assert.deepEqual(G.options(t.room), [D]); assert.throws(() => t.act(s[0], { t: 'cut', who: C }), /odd/)
  t.act(c[0], { t: 'favor', to: D }); assert.deepEqual(G.options(t.room).sort(), [C, D].sort(), 'both in oven mitts, so mitts do not count')
  t.act(s[0], { t: 'cut', who: C }); t.act(d[0], { t: 'favor' }) // butter: the whole side drops it, and what they'd tapped goes with it
  assert.equal(t.room.stage, 'floor'); assert.deepEqual(r.tie.who, [C, D]); assert.equal(r.tie.dropped, S); assert.equal(r.tie.third, S); assert.deepEqual(r.chops, {})
})

test('with sides up, I got your back in writing is about their side, and the Afterparty sees the Receipt', () => {
  const t = sided(), [C, S, D] = G.SIDES, c = at(t, C), s = at(t, S), d = at(t, D), o = G.now3(t.room)
  assert.throws(() => t.act(c[0], { t: 'got', to: c[1], text: '' }), /odd/); assert.throws(() => t.act(c[0], { t: 'deal', to: c[1], text: '' }), /odd/)
  t.act(c[0], { t: 'got', to: s[0], text: '' }); t.act(c[1], { t: 'got', to: s[0], text: '' }); t.later(SEC); t.act(c[0], { t: 'deal', to: s[1], text: '' })
  saveSides(t, (id) => (id === c[0] ? D : s.includes(id) ? C : S)) // one of them said Stripes and voted Dots
  assert.deepEqual(G.view(t.room, s[0], t.ctx).gotYou, { said: [c[0], c[1]], meant: 1 }); assert.equal(G.view(t.room, s[1], t.ctx).offers[c[0]], 'spare')
  for (const id of s) if (!o.cut) t.act(id, { t: 'cut', who: D })
  const r = G.now3(t.room), [a, b] = r.up; for (const id of d) t.act(id, { t: 'save', who: id === a ? b : a }); t.due(); t.later(SHOW + 30 * SEC); t.act(a, { t: 'cut', who: b })
  const f = G.view(t.room, b, t.ctx).receipts.find((x) => x.who === c[0] && x.n === 1); assert.equal(f.saved, D); assert.deepEqual(f.broke, [s[0]])
  assert.equal(G.view(t.room, b, t.ctx).liars[c[0]].said, 1); assert.equal(G.view(t.room, b, t.ctx).liars[c[0]].meant, 0); assert.equal(G.view(t.room, b, t.ctx).liars[c[1]].meant, 1)
  assert.deepEqual(G.view(t.room, b, t.ctx).truth[0].chops, o.chops, 'and the dead see who at the side tapped what')
  // so does anybody alive who's handed a flashlight and points it at that round. Nobody else alive can.
  assert.equal(G.view(t.room, c[1], t.ctx).lit, undefined); hand(t, c[2], 'light'); t.act(c[2], { t: 'favor', to: c[1] }); t.act(c[1], { t: 'shine', n: 1 })
  assert.deepEqual(G.view(t.room, c[1], t.ctx).lit[0].tapped, o.chops); assert.equal(G.view(t.room, c[1], t.ctx).lit[0].did[c[0]], D)
})

test('whoever the dead pick is up if it is their side that gets cut', () => {
  const t = sided(), [C, S, D] = G.SIDES
  const dead = sideRound(t, C, S), want = at(t, D)[3]
  const again = sideRound(t, C, S), r = G.now3(t.room); assert.equal(r.kind, 'sides')
  void dead; void again
  saveSides(t, (id) => { const s = G.seatOf(t.room, id); return !s.alive ? C : s.side === C ? D : C })
  r.picks = { [dead]: want } // what the dead tapped between rounds keeps for whichever side's cut
  for (const id of at(t, C)) if (!r.cut) t.act(id, { t: 'cut', who: D })
  const x = G.now3(t.room); assert.equal(x.side, D); assert.equal(x.pick, want); assert.ok(x.up.includes(want))
})

test('over days with sides there are two counts a day: three sides at nine, the side that got cut at five, and three more sides at eight', () => {
  const tz = 'America/Chicago', t = sided(12, { apart: true }), [C, S, D] = G.SIDES, o = G.now3(t.room) // Monday, 8 PM
  assert.equal(G.paceOf(t.room, t.ctx.now), 'days'); assert.equal((t.room.finale - T0) / (24 * HOUR), 4, 'twelve people: four days, and the last night')
  assert.deepEqual([clockIn(tz, t.room.due).h, clockIn(tz, o.times.knife).h], [9, 12])
  for (const id of t.ids) t.act(id, { t: 'save', who: G.seatOf(t.room, id).side === C ? S : C }); while (t.room.stage === 'save') t.due(); assert.equal(t.room.stage, 'knife'); assert.equal(clockIn(tz, t.ctx.now).h, 9)
  assert.equal(clockIn(tz, t.room.due).h, 12); for (const id of at(t, C)) if (!o.cut) t.act(id, { t: 'cut', who: S })
  const r = G.now3(t.room), [a, b] = r.up; assert.equal(r.side, S); assert.deepEqual([clockIn(tz, t.room.due).h, clockIn(tz, r.times.knife).h, clockIn(tz, r.times.names).h], [17, 19, 20])
  for (const id of at(t, S)) t.act(id, { t: 'save', who: id === a ? b : a }); while (t.room.stage === 'save') t.due(); assert.equal(r.knife, a); assert.equal(clockIn(tz, t.ctx.now).h, 17)
  t.act(a, { t: 'cut', who: b }); while (t.room.stage === 'after') t.due()
  const n = G.now3(t.room); assert.equal(n.kind, 'sides'); assert.deepEqual([clockIn(tz, t.ctx.now).h, clockIn(tz, t.room.due).h], [20, 9]); assert.equal((t.ctx.now - T0) / (24 * HOUR), 1)
})

// ---------- Halfway-Point Flip ----------
test('Halfway-Point Flip: triggers at floor(start/2), flips vote power to Afterparty only, keeps Receipts private, and ratchets past revivals', () => {
  for (const n of [5, 6, 7, 8]) {
    const t = table(n, { seed: n + 10 }); t.go()
    const threshold = Math.floor(n / 2)
    assert.equal(G.flipPoint(t.room), threshold)
    let sawFlip = false, sawPreFlipDead = false
    while (G.living(t.room).length > 2) {
      const r = G.now3(t.room)
      const livingIds = G.living(t.room), deadIds = G.dead(t.room)
      if (r.kind === 'back') {
        // Everyone (living + dead) can vote on Wrong Trash Can!
        const [win, alt] = r.up
        for (const id of [...livingIds, ...deadIds]) t.act(id, { t: 'save', who: id === win ? alt : win })
        t.due(); t.later(SHOW + 30 * SEC)
        t.act(r.knife, { t: 'cut', who: G.options(t.room)[0] }); t.later(MIN)
        continue
      }
      if (!t.room.flipped) {
        assert.ok(deadIds.length < threshold, `${n}p: should flip once ${threshold} are dead`)
        if (deadIds.length > 0) {
          sawPreFlipDead = true
          assert.throws(() => t.act(deadIds[0], { t: 'save', who: r.up[0] }), /waitflip/, 'dead cannot vote pre-Flip')
        }
        const [x, , y] = r.up
        for (const id of livingIds) t.act(id, { t: 'save', who: id === x ? y : x })
      } else {
        sawFlip = true
        assert.equal(r.flipped, true)
        // Living players stripped of voting rights post-Flip; Receipts remain private to Afterparty!
        assert.throws(() => t.act(livingIds[0], { t: 'save', who: r.up.find((u) => u !== livingIds[0]) }), /nosave/)
        for (const lid of livingIds) {
          const lv = G.view(t.room, lid, t.ctx), seat = G.seatOf(t.room, lid)
          assert.equal(lv.receipts, undefined, 'living players never get Receipts vault')
          if (!seat.back) assert.equal(lv.truth, undefined, 'never-dead living players never see truth at Flip')
          else assert.ok(lv.truth.every((x) => x.n < seat.back), 'revived players only see truth from rounds while dead')
        }
        assert.deepEqual(G.view(t.room, livingIds[0], t.ctx).waiting.sort(), deadIds.slice().sort())
        // Glue works ONLY on active (dead) voters post-Flip!
        hand(t, livingIds[0], 'glue')
        assert.throws(() => t.act(livingIds[0], { t: 'favor', to: livingIds[1] }), /odd/)
        t.act(livingIds[0], { t: 'favor', to: deadIds[0] })
        const [x] = r.up
        for (const id of deadIds) t.act(id, { t: 'save', who: x })
      }
      t.due(); t.later(SHOW + 30 * SEC)
      t.act(r.knife, { t: 'cut', who: G.options(t.room)[0] }); t.later(MIN)
    }
    assert.ok(sawPreFlipDead, `${n}p saw pre-Flip Afterparty`)
    assert.ok(sawFlip, `${n}p triggered the Halfway-Point Flip`)
    assert.ok(t.room.feed.some((e) => e.k === 'flip'), `${n}p recorded flip in feed`)
  }
})

// The build makes new ways of writing things old again, but it doesn't add what an old phone hasn't got. One of these on the save screen, and somebody's iPhone dies in round one.
test('nothing on the phones that an iPhone from 2019 hasn\'t got', () => {
  for (const dir of ['app', 'game']) for (const f of readdirSync(new URL(`../${dir}/`, import.meta.url)).filter((x) => /\.jsx?$/.test(x))) {
    const code = readFileSync(new URL(`../${dir}/${f}`, import.meta.url), 'utf8').replace(/\/\/.*$/gm, '').replace(/\/\*[\s\S]*?\*\//g, '')
    const m = code.match(/Object\.hasOwn|structuredClone|\.at\(|\.replaceAll\(|\.findLast|\.to(Sorted|Reversed|Spliced)\(|randomUUID|AbortSignal\.(any|timeout)|withResolvers|\.groupBy|Promise\.any|allSettled|\(\?<[=!]|Intl\.(ListFormat|Segmenter)/)
    assert.equal(m?.[0], undefined, `${dir}/${f} uses ${m?.[0]}`)
  }
})
