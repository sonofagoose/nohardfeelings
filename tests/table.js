// A table of pretend phones for the tests: random hands that only look at their own screen.
import assert from 'node:assert/strict'
import * as G from '../game/rules.js'
import * as C from '../game/cast.js'
import { happened, forPhone, askFor } from '../game/practice.js'
import { clockIn, momentIn, nextAt, dayTimes, suggestFinale, aboutHowLong, HOUR, MIN, DAY, SEC } from '../game/clock.js'

export const dice = (seed) => { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296 } }
export const T0 = Date.UTC(2027, 0, 5, 2, 0) // Monday January 4, 8 PM in Chicago

// flat: no sides whatever the head count, the way it was before there were any
export function table(n, { seed = 1, apart = false, start = T0, heard = true, far = [], flat = false } = {}) {
  const ctx = { now: start, rnd: dice(seed), online: null }
  const room = G.create({ code: 'SOUPTAXI', now: ctx.now, tz: 'America/Chicago' }); room.flat = flat
  const ids = Array.from({ length: n }, (_, i) => G.arrive(room, { name: 'P' + (i + 1), tz: 'America/Chicago' }, ctx).seat)
  for (const s of room.seats) s.heard = heard
  const act = (id, a) => G.act(room, id, a, ctx)
  if (apart) act(ids[0], { t: 'where', apart: true })
  for (const i of far) act(ids[i], { t: 'far', v: true })
  return { room, ctx, ids, act, go: () => act(ids[0], { t: 'go' }), later: (ms) => { ctx.now += ms; G.tick(room, ctx) }, due: () => { ctx.now = Math.max(ctx.now, G.nextAlarm(room) ?? ctx.now); G.tick(room, ctx) } }
}
export const pick = (rnd, a) => a[Math.floor(rnd() * a.length)]

// One random thing each person might do, looking only at their own phone.
export function maybe(v, rnd) {
  const r = v.round, me = v.you.id, mine = v.people.find((p) => p.id === me).favor, at = v.you.alive && v.you.side, sided = r?.kind === 'sides'
  const elsewhere = () => v.people.filter((p) => p.alive && p.id !== me && p.side !== at).map((p) => p.id), ours = (x) => x === me || (v.you.alive && x === at)
  if (v.you.light && rnd() < 0.5) return { t: 'shine', n: pick(rnd, v.rounds.filter((x) => x.tally)).n }
  // Anytime Afterparty Receipt drop
  if (v.you.canLeak && v.receipts?.length && rnd() < 0.25) return { t: 'leak', fact: pick(rnd, v.receipts).id }
  // a favor, now and then, for whoever comes to hand. Some of them get told no, and that's fine.
  if (mine && !mine.used && !mine.lost && v.you.alive && ['save', 'knife', 'floor', 'raccoon', 'after'].includes(v.stage) && r && ['cut', 'back', 'sides'].includes(r.kind) && rnd() < 0.06) return { t: 'favor', to: pick(rnd, mine.k === 'mitt' && r.kind !== 'back' ? r.up : v.people.map((p) => p.id)) }
  const canVote = r && (r.kind === 'last' ? !v.you.alive : r.kind === 'back' ? true : r.flipped ? !v.you.alive : v.you.alive && (!r.side || at === r.side))
  if (v.stage === 'save' && !canVote) return v.you.alive && rnd() < 0.1 ? { t: 'note', to: 'dead', text: 'secret ' + me } : undefined
  if (v.stage === 'save' && canVote) {
    const three = r.up.filter((x) => !ours(x))
    if (rnd() < 0.4) {
      const target = sided ? pick(rnd, elsewhere()) : pick(rnd, three)
      if (target) return { t: 'got', to: target, text: 'Like a cold.' }
    }
    if (!v.mine.save || rnd() < 0.1) return { t: 'save', who: pick(rnd, three) }
  }
  if (v.stage === 'floor' && r.tie.who.some(ours) && !v.mine.tap && v.now >= v.opens) return { t: 'tap', v: pick(rnd, ['grab', 'leave']) }
  if (v.stage === 'read') return v.reader === me ? { t: rnd() < 0.2 ? 'pass' : 'read' } : undefined
  if (v.stage === 'knife' && ours(r.knife) && !v.mine.chop && !(v.now < v.opens) && !(r.aside && v.now < r.aside.until)) return rnd() < 0.15 ? { t: 'hand' } : { t: 'cut', who: pick(rnd, v.can) }
  if (v.stage === 'raccoon' && !v.you.alive && !v.mine.order) return { t: 'order', who: pick(rnd, v.can) }
  if (v.stage === 'after' && v.canPick && !v.mine.pick) return { t: 'pick', who: pick(rnd, v.canPick) }
  if (v.stage === 'after' && v.duel && !v.ready.includes(me)) return { t: 'next' }
  if (rnd() < 0.1 && v.people.length > 1) return { t: 'note', to: pick(rnd, v.people.filter((p) => p.id !== me)).id, text: 'secret ' + me }
}

const SECRET = ['saves', 'dealt', 'orders', 'picks', 'truth', 'liars', 'receipts', 'canPick', 'chops']
export function checkSecrets(t, everDead) {
  for (const id of t.ids) {
    const v = G.view(t.room, id, t.ctx), s = JSON.stringify(v)
    if (['over', 'lobby', 'read'].includes(v.stage)) continue
    if (!everDead.has(id)) for (const k of SECRET) assert.ok(!s.includes(`"${k}"`), `${id} is alive and was sent ${k}`)
    const r = v.round
    if (r.tie && !r.tie.how) assert.equal(r.tie.taps, null, 'nobody sees a tap before both have')
    if (v.stage === 'save') { assert.equal(r.tally, null); if (v.truth) assert.ok(v.truth.every((x) => x.n < r.n), 'the dead see saves only after the count') }
    for (const m of G.mailFor(t.room, id)) assert.ok(m.from === id || m.to === id || m.to === 'all' || (m.to === 'dead' && !v.you.alive), 'somebody else\'s note')
  }
}

export function playOut(n, opt) {
  const t = table(n, opt), rnd = dice((opt?.seed || 1) * 7919 + n), start = t.ctx.now, everDead = new Set()
  t.go()
  let steps = 0
  while (t.room.stage !== 'over') {
    assert.ok(++steps < 20000, `${n} people never finished`)
    if (opt?.keen) for (const p of t.room.seats) p.missed = 0 // nobody wanders off
    G.dead(t.room).forEach((x) => everDead.add(x))
    const r = G.now3(t.room)
    if (r && ['cut', 'back', 'sides'].includes(r.kind)) { assert.equal(r.up.length, 3); assert.equal(new Set(r.up).size, 3) }
    // with sides picked, there are three of them and every one has three people on it when its turn comes
    if (r?.kind === 'sides' && !r.counted) for (const x of G.SIDES) assert.ok(G.sitting(t.room, x).length >= 3, 'a side needs three')
    if (r?.side) assert.ok(r.up.every((x) => G.seatOf(t.room, x).side === r.side), 'three names from the side that was cut')
    if (t.room.sides) assert.ok(G.living(t.room).length >= G.SPLIT || t.room.stage === 'after' || r?.side, 'eight left and there are no sides')
    if (steps % 11 === 0) checkSecrets(t, everDead)
    const id = pick(rnd, t.ids.filter((x) => rnd() > (opt?.lazy || 0) || x === t.ids[0])), a = maybe(G.view(t.room, id, t.ctx), rnd)
    if (a) { try { t.act(id, a) } catch (e) { if (!(e instanceof G.Nope)) throw e; assert.ok(['fast', 'late', 'counted', 'talk', 'again', 'onlyyou', 'beg', 'pantryCut', 'glued', 'tape', 'pantry', 'selfish', 'nomitt', 'twice', 'seesall', 'dark', 'noknife', 'notnow', 'nofavor', 'odd', 'theirs', 'yourside', 'waitflip', 'nosave'].includes(e.message), e.message) } }
    if (rnd() < 0.5) t.later(rnd() * (t.room.days && G.paceOf(t.room, t.ctx.now) === 'days' ? 40 * MIN : 3 * SEC))
    if (rnd() < 0.02) t.due()
  }
  G.dead(t.room).forEach((x) => everDead.add(x))
  return { ...t, took: t.ctx.now - start, steps }
}

// Practice, the way the room service runs it: one real person tapping at random, and everybody else pretend.
// hands: 'taps' all the way through, 'skips' with Skip ahead a lot of the time, or 'nothing' for somebody who only watches.
export function practice(n, { seed = 1, games = 1, hands = 'taps', wish = null, each = () => {} } = {}) {
  const ctx = { now: T0 + seed * 61e3, rnd: dice(seed), online: null }, rnd = dice(seed * 7919 + n), room = G.create({ code: 'SOUPTAXI', now: ctx.now, tz: 'America/Chicago' }), cast = C.newCast(), out = []
  const me = G.arrive(room, { name: 'Kid' }, ctx).seat, act = (a) => { try { G.act(room, me, a, ctx) } catch (e) { if (!(e instanceof G.Nope)) throw e } C.catchUp(room, cast) }
  act({ t: 'pretend', n: n - 1 })
  for (let g = 0; g < games; g++) {
    act({ t: g ? 'again' : 'go' }); if (g) act({ t: 'go' }); if (wish && !g) askFor(room, cast, wish)
    const start = ctx.now, lines = []
    for (let i = 0; room.stage !== 'over'; i++) {
      assert.ok(i < 20000, `${n} people, seed ${seed}: it got stuck at ${room.stage}`)
      ctx.now += SEC; const x = C.turns(room, cast, ctx); if (x.aloud) lines.push(x.aloud)
      G.tick(room, ctx); C.catchUp(room, cast); each(room, ctx, x)
      if (hands === 'skips' && rnd() < 0.25) { ctx.now += C.skipAhead(room, cast, ctx); C.catchUp(room, cast) }
      if (hands !== 'nothing' && rnd() < 0.4 && room.stage !== 'over') { const a = maybe(G.view(room, me, ctx), rnd); if (a) act(a) }
      for (const d of room.doors.slice()) if (rnd() < 0.3) act({ t: 'door', id: d.id, ok: true })
    }
    const { list, shown } = forPhone(room, cast); out.push({ n: happened(room), left: list.filter((k) => !shown.includes(k)), took: ctx.now - start, lines, how: room.result.how })
  }
  return { room, cast, ctx, me, act, out }
}
