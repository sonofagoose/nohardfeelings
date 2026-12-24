// The whole game, as one plain object and the things that can happen to it.
// It has no clock, no network and no luck of its own. Whoever runs it passes in the time,
// the dice and who has the page open: { now, rnd, online }.

import { SEC, MIN, HOUR, SHOW, spans, dayTimes, nextAt, suggestFinale, goodZone, LIVE } from './clock.js'

export const MOST = 20
export const MAGNETS = 24
export const TO = 3 // two people: first to three

// Something a player can't do. The word is looked up in words.js.
export class Nope extends Error {}
const nope = (key) => { throw new Nope(key) }

const clean = (s, max) => [...String(s ?? '').normalize('NFC').replace(/[\p{Cc}\p{Cf}\p{Co}\p{Cn}\p{Zl}\p{Zp}]/gu, (c) => (c === '\u200d' ? c : ' ')).replace(/\s+/g, ' ').trim()].slice(0, max).join('')
const same = (a, b) => a.localeCompare(b, 'en', { sensitivity: 'base' }) === 0
export const seatOf = (room, id) => room.seats.find((s) => s.id === id)
export const living = (room) => room.seats.filter((s) => s.alive).map((s) => s.id)
export const dead = (room) => room.seats.filter((s) => !s.alive).map((s) => s.id)
export const now3 = (room) => room.rounds[room.rounds.length - 1] || null
const cur = now3
const one = (list, ctx) => list[Math.min(list.length - 1, Math.floor(ctx.rnd() * list.length))]
const draw = (list, n, ctx) => { const a = list.slice(), out = []; while (out.length < n && a.length) out.push(a.splice(a.indexOf(one(a, ctx)), 1)[0]); return out }
const online = (ctx, id) => !ctx.online || ctx.online.has(id)
const gone = (s) => s.left || s.missed >= 2
// Can they hear the rest of you? In a normal game that's everybody, so nobody's asked. Somebody at work says so themselves.
// A game over days guesses you're all wherever you are, until the last night, when it asks.
export const isFar = (room, s) => s.far ?? room.apart
const near = (room) => room.seats.filter((s) => !s.left && !isFar(room, s))
const tell = (room, k, to, more) => room.out.push({ k, to, ...more })
const feed = (room, ctx, k, more) => room.feed.push({ at: ctx.now, n: room.rounds.length, k, ...more })

// ---------- before the game ----------

export function create({ code, now, tz }) {
  return { v: 1, code, made: now, touched: now, tz: goodZone(tz), host: null, stage: 'lobby', game: 0, ids: 0, apart: false, days: false, brisk: false, finale: null, stake: null, seats: [], doors: [], claims: [], mail: [], feed: [], rounds: [], trash: [], reader: null, passed: [], back: null, gaps: 0, duel: null, result: null, due: null, opens: null, warn: null, soon: [], hold: null, out: [] }
}

export function goodName(room, raw, but) {
  const name = clean(raw, 14)
  if (!name) nope('noname')
  if (/^(the )?(raccoon|dead|knife|trash)$/i.test(name)) nope('raccoon')
  if (/^(you|everybody|everyone|nobody)$/i.test(name)) nope('oddname')
  if (room.seats.some((s) => s.id !== but && same(s.name, name))) nope('taken')
  return name
}

function sit(room, { id, name, tz, sent }, ctx, late) {
  const free = Array.from({ length: MAGNETS }, (_, i) => i).filter((i) => !room.seats.some((s) => s.magnet === i))
  const s = { id: id || 's' + ++room.ids, name, magnet: one(free, ctx), tz: goodZone(tz || room.tz), alive: !late, died: late ? { n: room.rounds.length, how: 'late' } : null, late: !!late, heard: false, left: false, missed: 0, knows: late ? 'all' : 0, again: false, far: null, ask: !!sent, favor: null, extra: 0, tape: false, light: false, lit: [] }
  room.seats.push(s)
  if (!room.host) room.host = s.id
  return s
}

// Somebody with the code. Before the game they're in. Once it's going, somebody inside has to open the door.
// If they came by a link somebody sent them, they might be anywhere, so their phone asks.
export function arrive(room, { name, tz, sent }, ctx) {
  room.touched = ctx.now
  if (room.seats.length + room.doors.length >= MOST) nope('full')
  const good = goodName(room, name)
  if (room.doors.some((d) => same(d.name, good))) nope('taken')
  if (room.stage === 'lobby') { const s = sit(room, { name: good, tz, sent }, ctx, false); return { seat: s.id } }
  if (room.doors.length >= 5) nope('crowd')
  const d = { id: 's' + ++room.ids, name: good, tz: goodZone(tz || room.tz), sent: !!sent, at: ctx.now }
  room.doors.push(d)
  tell(room, 'door', room.seats.filter((s) => !s.left).map((s) => s.id), { name: good })
  return { door: d.id }
}

// Somebody on a new phone who says they're one of us.
export function claim(room, { name, by = null }, ctx) {
  const s = room.seats.find((x) => same(x.name, clean(name, 14)))
  if (!s) return null
  if (by === s.id) nope('odd')
  if (by && !canSay(room, { seat: s.id, by }).length) nope('charger')
  if (room.claims.length >= 5) nope('crowd')
  room.claims = room.claims.filter((c) => c.seat !== s.id)
  const c = { id: 'c' + ++room.ids, seat: s.id, by, at: ctx.now, yes: [] }
  room.claims.push(c)
  tell(room, 'claim', room.seats.filter((x) => !x.left && x.id !== by).map((x) => x.id), { name: s.name, seat: s.id })
  return { claim: c.id, seat: s.id }
}
// Two other people have to say yes, or one if that's all there is. Not whoever's asking.
const canSay = (room, c) => room.seats.filter((s) => !s.left && s.id !== c.seat && s.id !== c.by)
export const claimNeeds = (room, c) => (room.stage === 'lobby' ? 1 : Math.min(2, Math.max(1, canSay(room, c).length)))

// ---------- the round ----------

export function paceOf(room, now) {
  if (room.days && now < room.finale) return 'days'
  if (!room.days && living(room).length > 12 && !room.brisk) return 'slow'
  // one person typing slows it down for everybody, but only while they're alive
  return !room.duel && room.seats.some((s) => s.alive && !s.left && isFar(room, s)) ? 'finale' : 'fast'
}
function until(room, ctx, stage) {
  const p = paceOf(room, ctx.now), r = cur(room)
  if (p === 'days' && r.times) return Math.max(ctx.now + 20 * MIN, r.times[stage === 'knife' && r.tie ? 'late' : stage] ?? 0)
  const s = spans(p, living(room).length)
  let t = ctx.now + s[stage]
  if (p === 'slow' && stage === 'save') t = Math.ceil(t / (5 * MIN)) * 5 * MIN
  return t
}
// Over days, whoever's holding everybody up hears about it an hour before it's too late.
const nudge = (room, ctx) => { room.warn = cur(room).times && room.due - HOUR > ctx.now ? room.due - HOUR : null }
export const holdingUp = (room) => { const r = cur(room), l = room.seats.filter((s) => !s.left).map((s) => s.id); return l.filter((id) => (room.stage === 'save' ? !r.saves[id] : room.stage === 'floor' ? r.tie.who.includes(id) && !r.tie.taps[id] : room.stage === 'knife' && r.knife === id)) }
const soon = (room, t) => { if (room.due && t < room.due) room.due = t }
const quick = (room, ctx) => ['fast', 'finale'].includes(paceOf(room, ctx.now))

function die(room, id, how, ctx) {
  const s = seatOf(room, id)
  s.alive = false; s.died = { n: room.rounds.length, at: ctx.now, ...how }; s.knows = 'all'; s.light = false
  if (s.favor && !s.favor.used) s.favor.lost = true
  room.trash = room.trash.filter((x) => x !== id)
  const p = cur(room)?.picks || {}; for (const k in p) if (p[k] === id) delete p[k] // no use picking them now
}

function start(room, ctx) {
  const ids = room.seats.map((s) => s.id)
  if (ids.length < 2) nope('alone')
  Object.assign(room, { game: room.game + 1, rounds: [], feed: [], mail: [], back: null, gaps: 0, result: null, hold: null, trash: ids.slice(), duel: null })
  for (const s of room.seats) Object.assign(s, { alive: true, died: null, late: false, left: false, missed: 0, knows: 0, again: false, favor: null, extra: 0, tape: false, light: false, lit: [] })
  if (ids.length > 2) dealFavors(room, ctx)
  if (ids.length === 2) room.duel = { score: Object.fromEntries([...ids, 'raccoon'].map((x) => [x, 0])) }
  room.days = room.apart && ids.length > LIVE
  if (room.days && (!room.finale || room.finale < ctx.now + 12 * HOUR)) room.finale = suggestFinale(room.tz, ctx.now, ids.length)
  if (!room.days) room.finale = null
  soonAt(room, ctx)
  // In one place, one person tells everybody the rules. Only if somebody there hasn't heard them.
  const here = near(room)
  if (room.days || room.duel || here.length < 2 || here.every((s) => s.heard)) return begin(room, ctx)
  room.stage = 'read'; room.passed = []; room.reader = null; room.due = ctx.now + 2 * MIN; room.opens = null; room.warn = null
  nextReader(room, ctx)
}
// ---------- favors ----------
// Everybody gets one, and everybody can see whose is whose. You can't do yourself a favor: it only works on somebody else.
// One a game. If you're cut with it still in your pocket, it's gone.
export const FAVORS = ['mitt', 'light', 'magnet', 'glue', 'pantry', 'butter', 'tape']
// They're dealt from a shuffle of their own, made from the code, the game and the minute. So the names the raccoon pulls
// come out the same with favors as they did without.
function dealFavors(room, ctx) {
  let a = 2166136261; for (const c of `${room.code}:${room.game}:${ctx.now}`) a = Math.imul(a ^ c.charCodeAt(0), 16777619)
  const rnd = () => { a = (a + 0x6d2b79f5) >>> 0; let x = Math.imul(a ^ (a >>> 15), a | 1); x ^= x + Math.imul(x ^ (x >>> 7), x | 61); return ((x ^ (x >>> 14)) >>> 0) / 4294967296 }
  const mix = (l) => l.map((x) => [rnd(), x]).sort((p, q) => p[0] - q[0]).map((x) => x[1])
  // one of each before there's two of anything
  let pile = []
  for (const s of mix(room.seats)) { if (!pile.length) pile = mix(FAVORS); s.favor = { k: pile.pop(), used: null, lost: false } }
}
// Whoever's taped can't write to anybody. And while two people are in the pantry, nobody else can slip the one with the Knife a note.
function quiet(room, me, to, ctx) {
  if (me.tape) nope('tape')
  const a = cur(room)?.aside
  if (a && ctx.now < a.until && to === a.with && me.id !== a.who) nope('pantry')
}

// Everybody has to be there for the last night, so it says so the evening before, and again an hour before.
function soonAt(room, ctx) { room.soon = room.days ? [room.finale - 26 * HOUR, room.finale - HOUR].filter((t) => t > ctx.now + HOUR) : [] }
// Whoever started it, unless it's them who hasn't heard it and somebody else has.
function nextReader(room, ctx) {
  const here = near(room).filter((s) => !room.passed.includes(s.id)), good = [(s) => online(ctx, s.id) && s.heard, (s) => online(ctx, s.id), () => true]
  const from = good.map((f) => here.filter(f)).find((l) => l.length) || []
  if (!from.length || near(room).length < 2) return haveRead(room, ctx)
  room.reader = (from.find((s) => s.id === room.host) || one(from, ctx)).id
}
function haveRead(room, ctx) {
  for (const s of room.seats) if (!s.left) s.heard = true
  room.reader = null; begin(room, ctx)
}

// What comes after this cut: the last two, somebody from the wrong trash, all three of you, or three names.
// The raccoon gets the wrong trash once a game. Over days he does it again for everybody who wandered off,
// so there are still enough people for the last night.
export function whatsNext(room) {
  const on = living(room).length, prev = cur(room)
  if (on < 3) return 'last'
  const enough = room.seats.filter((s) => !s.alive && !gone(s)).length >= 3
  if (enough && ((!room.back && room.trash.length < 3) || (room.gaps > 0 && prev && prev.kind !== 'back'))) return 'back'
  return on === 3 ? 'three' : 'pick'
}

const mostOf = (taps, ctx) => {
  const n = {}
  for (const x of Object.values(taps)) n[x] = (n[x] || 0) + 1
  const top = Math.max(0, ...Object.values(n))
  return top ? one(Object.keys(n).filter((x) => n[x] === top), ctx) : null
}

// Whoever's still here and dead has said enough: nobody else's tap could change it.
function settled(room, taps, ctx) {
  const n = {}, left = dead(room).filter((id) => !taps[id] && !gone(seatOf(room, id)) && online(ctx, id)).length
  for (const x of Object.values(taps)) n[x] = (n[x] || 0) + 1
  const [a = 0, b = 0] = Object.values(n).sort((x, y) => y - x)
  return !left || a - b > left
}

function begin(room, ctx) {
  const prev = cur(room), lost = []
  if (!room.duel) for (const s of room.seats) if (s.alive && (s.left || s.missed >= 2)) { const how = s.left ? 'bye' : 'wander'; die(room, s.id, { how }, ctx); feed(room, ctx, how, { who: s.id }); lost.push(s.id); if (paceOf(room, ctx.now) === 'days') room.gaps++ }
  const on = living(room), early = paceOf(room, ctx.now) === 'days'
  if (on.length < 2) return over(room, ctx, on.length ? { how: 'alone', who: on } : { how: 'nobody', who: dead(room) })
  const next = room.duel ? 'duel' : whatsNext(room)
  // nearly everybody wandered off: the last night comes sooner
  if (early && on.length <= 3 && next !== 'back') {
    room.finale = Math.min(room.finale, nextAt(room.tz, ctx.now + 20 * HOUR, 20))
    room.stage = 'rest'; room.due = room.finale; room.warn = null; soonAt(room, ctx)
    feed(room, ctx, 'sooner', {}); return tell(room, 'sooner', room.seats.filter((s) => !s.left).map((s) => s.id), { at: room.finale })
  }
  const r = { n: room.rounds.length + 1, kind: { duel: 'duel', last: 'last', back: 'back' }[next] || 'cut', at: ctx.now, up: [], pick: null, saves: {}, told: {}, deals: {}, tally: null, tie: null, knife: null, handed: null, unused: null, orders: {}, cut: null, by: null, how: null, words: null, picks: {}, times: null, lost, mitts: [], glued: {}, aside: null, favors: [], twice: null, floors: 0 }
  if (next === 'duel' || next === 'last') r.up = on
  else if (next === 'back') {
    r.picks = { ...prev.picks } // if the dead had already picked a name, it keeps for the round after
    // Whoever hasn't had a go in it yet comes first, same as the other trash.
    const been = new Set(room.rounds.filter((x) => x.kind === 'back').flatMap((x) => x.up)), here = room.seats.filter((s) => !s.alive && !gone(s)).map((s) => s.id)
    r.up = draw(here.filter((x) => !been.has(x)), 3, ctx); if (r.up.length < 3) r.up.push(...draw(here.filter((x) => been.has(x)), 3 - r.up.length, ctx))
    if (room.back || room.trash.length >= 3) room.gaps = Math.max(0, room.gaps - 1)
    if (room.trash.length < 3) room.back ||= { n: r.n, who: null }
  }
  else if (next === 'three') r.up = on
  else {
    const want = prev && prev.picks ? mostOf(prev.picks, ctx) : null, pull = () => { r.up.push(...draw(room.trash.filter((x) => !r.up.includes(x)), 3 - r.up.length, ctx)); room.trash = room.trash.filter((x) => !r.up.includes(x)) }
    if (want && on.includes(want)) r.up.push(r.pick = want)
    // Whoever hasn't been up yet comes out first. Once it's empty, everybody who's alive goes back in.
    pull(); if (r.up.length < 3) { room.trash = on.slice(); pull() }
    r.up = draw(r.up, 3, ctx)
  }
  room.rounds.push(r)
  // the first live round of a last night: who's actually turned up, and who's at work?
  const tonight = room.days && !early && !!prev?.times
  if (tonight) for (const s of room.seats) { s.far = null; s.ask = true }
  if (early) r.times = dayTimes(room.tz, ctx.now, r.n === 1, room.finale)
  if (r.kind === 'duel' || r.kind === 'last') { feed(room, ctx, r.kind === 'last' ? 'last' : 'duel', { up: r.up }); return toFloor(room, r.up, ctx) }
  room.stage = 'save'; room.opens = null
  room.due = r.times ? r.times.count : until(room, ctx, 'save')
  // the first live round of a last night waits a little longer, because somebody's always parking
  if (tonight) room.due += 6 * MIN
  room.warn = r.times ? r.times.count - 2 * HOUR : paceOf(room, ctx.now) === 'slow' ? room.due - 5 * MIN : null
  feed(room, ctx, r.kind === 'back' ? 'wrong' : 'names', { up: r.up, pick: r.pick })
  tell(room, r.kind === 'back' ? 'wrong' : 'names', room.seats.filter((s) => !s.left).map((s) => s.id), { up: r.up, pick: r.pick, first: r.n === 1, tonight })
}

// The dead count, but nobody waits for them. Somebody always goes off to watch TV.
function savedAll(room) {
  const r = cur(room)
  return living(room).every((id) => r.saves[id] || seatOf(room, id).left)
}
// Everybody's in: ten more seconds, out loud, to change somebody's mind. And never before there's been time to talk.
function allIn(room, ctx) {
  if (quick(room, ctx) && savedAll(room)) soon(room, room.brisk ? ctx.now + 3 * SEC : Math.max(ctx.now + 10 * SEC, cur(room).at + 45 * SEC))
}

// Everybody's yelling and nobody's looking at their phone. The raccoon gives them one more minute, once a round.
function stalled(room, ctx) {
  const r = cur(room), on = living(room)
  return quick(room, ctx) && !r.sigh && on.filter((id) => !r.saves[id]).length * 2 > on.length && (r.sigh = true)
}

function count(room, ctx) {
  const r = cur(room)
  r.tally = Object.fromEntries(r.up.map((x) => [x, 0]))
  for (const [id, x] of Object.entries(r.saves)) { const s = seatOf(room, id), k = 1 + (s?.extra || 0); r.tally[x] += k; if (k > 1) { (r.twice ||= {})[id] = k; s.extra = 0 } }
  for (const s of room.seats) s.missed = r.saves[s.id] ? 0 : s.missed + 1
  const top = Math.max(...Object.values(r.tally)), lead = r.up.filter((x) => r.tally[x] === top)
  r.lead = lead; r.counted = ctx.now; room.warn = null
  if (r.kind === 'back') {
    const id = one(lead, ctx), s = seatOf(room, id)
    s.alive = true; s.back = r.n; s.knows = r.n - 1; s.missed = 0; delete r.picks[id]; if (room.back && room.back.n === r.n) room.back.who = id
    feed(room, ctx, 'back', { who: id, lead })
    tell(room, 'back', room.seats.filter((x) => !x.left).map((x) => x.id), { who: id })
    return toKnife(room, id, ctx)
  }
  if (lead.length > 1) return toFloor(room, lead, ctx)
  toKnife(room, lead[0], ctx)
}

function toFloor(room, who, ctx, dropped) {
  const r = cur(room), s = spans(paceOf(room, ctx.now) === 'days' ? 'finale' : paceOf(room, ctx.now), living(room).length)
  const end = r.kind === 'last' || r.kind === 'duel'
  r.tie = { who, third: !end && who.length === 2 ? r.up.find((x) => !who.includes(x)) : null, taps: {}, how: null, i: ++r.floors, dropped: dropped || null }
  room.stage = 'floor'
  room.opens = ctx.now + (r.kind === 'last' ? s.lastLock : s.lock) + (r.counted === ctx.now ? SHOW : 0)
  // over days, a Knife somebody dropped stays down for at least an hour, so nobody loses it for being at work
  room.due = r.times ? Math.max(ctx.now + (dropped ? HOUR : 20 * MIN), r.times.floor) : ctx.now + (r.kind === 'last' ? s.last : s.floor); nudge(room, ctx)
  if (!end) { if (!dropped) feed(room, ctx, 'tie', { who }); tell(room, 'tie', r.up, { who, dropped: dropped || null }) } else if (r.kind === 'last') tell(room, 'last', room.seats.filter((x) => !x.left).map((x) => x.id), { who })
  for (const id of who) if (seatOf(room, id).left) r.tie.taps[id] = 'leave'
}

function floor(room, ctx) {
  const r = cur(room), t = r.tie
  for (const id of t.who) if (!t.taps[id]) t.taps[id] = 'leave'
  const grab = t.who.filter((x) => t.taps[x] === 'grab'), two = t.who.length === 2
  t.how = grab.length === 1 ? 'one' : two && !grab.length ? 'both' : 'raccoon'
  t.grab = grab; t.at = ctx.now
  if (r.kind === 'duel') {
    const sc = room.duel.score
    if (t.how === 'one') sc[grab[0]]++
    else if (t.how === 'both') for (const id of t.who) sc[id]++
    else sc.raccoon++
    feed(room, ctx, 'point', { how: t.how, who: grab, score: { ...sc } })
    const done = Object.keys(sc).filter((x) => sc[x] >= TO)
    if (done.length) return over(room, ctx, done.length > 1 ? { how: 'both', who: done } : done[0] === 'raccoon' ? { how: 'dead', who: [] } : { how: 'one', who: done })
    room.stage = 'after'; room.opens = null; room.due = ctx.now + 30 * SEC
    return
  }
  feed(room, ctx, 'floor', { who: t.who, grab, how: t.how, third: t.third })
  if (r.kind === 'last') return over(room, ctx, t.how === 'one' ? { how: 'one', who: grab } : t.how === 'both' ? { how: 'both', who: t.who } : { how: 'dead', who: dead(room) })
  if (t.how === 'one') return toKnife(room, grab[0], ctx)
  if (t.how === 'both') return cut(room, t.third, { how: 'floor' }, ctx)
  toRaccoon(room, ctx)
}

// Who the Knife's pointing at right now.
export function atRisk(room) {
  const r = cur(room)
  if (r.kind === 'back') return living(room).filter((x) => x !== r.knife)
  return r.up.filter((x) => x !== r.knife)
}
// And who can really be cut. Not somebody in an oven mitt, unless everybody it could be is wearing one. Then mitts don't count.
export function options(room) {
  const all = atRisk(room), open = all.filter((x) => !cur(room).mitts.includes(x))
  return open.length ? open : all
}

function toKnife(room, id, ctx) {
  const r = cur(room)
  r.knife = id; room.stage = 'knife'; room.due = until(room, ctx, 'knife'); nudge(room, ctx)
  // whoever might get cut gets to beg first
  room.opens = r.times ? null : ctx.now + SHOW + spans(paceOf(room, ctx.now), living(room).length).beg
  feed(room, ctx, 'knife', { who: id, ...(r.kind === 'cut' && !r.tie ? { most: 1 } : {}) })
  tell(room, 'knife', [id], { risk: options(room) })
  tell(room, 'risk', options(room), { who: id, risk: options(room) })
  if (seatOf(room, id).left) toRaccoon(room, ctx)
}

function toRaccoon(room, ctx) {
  const r = cur(room), who = dead(room)
  r.knife = 'raccoon'; room.opens = null; room.warn = null
  if (!who.length) { r.chance = true; return cut(room, one(options(room), ctx), { how: 'raccoon' }, ctx) }
  room.stage = 'raccoon'; room.due = until(room, ctx, 'raccoon')
  tell(room, 'raccoon', who, { risk: options(room) })
}
function raccoon(room, ctx) {
  const r = cur(room), said = mostOf(r.orders, ctx)
  r.chance = !said
  cut(room, said || one(options(room), ctx), { how: 'raccoon' }, ctx)
}

function cut(room, id, how, ctx) {
  const r = cur(room)
  r.cut = id; r.how = how.how; r.by = how.by || null; r.cutAt = ctx.now; r.aside = null
  for (const s of room.seats) s.tape = false
  die(room, id, how, ctx)
  feed(room, ctx, 'cut', { who: id, how: how.how, by: how.by || null, handed: r.handed, unused: r.unused, chance: !!r.chance })
  tell(room, 'cut', room.seats.filter((s) => !s.left).map((s) => s.id), { who: id, by: how.by || null, how: how.how })
  room.stage = 'after'; room.opens = null; room.warn = null
  room.due = r.times ? Math.max(ctx.now + 20 * MIN, r.times.names) : until(room, ctx, 'after')
  if (seatOf(room, id).left) { r.words = { none: true, at: ctx.now }; wrapUp(room, ctx) }
}

// The dead have to pick a name for next round, unless it's already decided.
export const picking = (room) => whatsNext(room) === 'pick' && dead(room).length > 0
export const canPick = (room) => living(room).filter((x) => x !== cur(room).pick)

function wrapUp(room, ctx) {
  const r = cur(room), p = paceOf(room, ctx.now)
  if (p === 'days' || !r.words) return
  const s = spans(p, living(room).length), waiting = picking(room) && !settled(room, r.picks, ctx)
  room.due = Math.max(ctx.now + 1.5 * SEC, r.words.at + (r.words.none ? s.afterWords / 2 : s.afterWords) + (waiting ? s.slowDead : 0) + (r.more || []).length * MIN)
}

function over(room, ctx, result) {
  room.stage = 'over'; room.result = { ...result, at: ctx.now }; room.due = null; room.opens = null; room.warn = null; room.soon = []
  feed(room, ctx, 'over', result)
  tell(room, 'over', room.seats.filter((s) => !s.left).map((s) => s.id), result)
}

// ---------- time ----------

export const nextAlarm = (room) => (room.hold ? null : [room.due, room.warn, room.soon?.[0]].filter(Boolean).sort((a, b) => a - b)[0] || null)

export function tick(room, ctx) {
  for (let i = 0; i < 60; i++) {
    if (room.hold || room.stage === 'lobby' || room.stage === 'over') return
    if (room.soon?.length && ctx.now >= room.soon[0]) { room.soon.shift(); if (paceOf(room, ctx.now) === 'days') tell(room, 'soon', room.seats.filter((s) => !s.left).map((s) => s.id), {}) }
    if (room.warn && ctx.now >= room.warn) {
      const r = cur(room); room.warn = null
      tell(room, 'hurry', holdingUp(room), { up: r.up, at: room.stage })
    }
    if (!room.due || ctx.now < room.due) return
    // playing live, and every page is closed: wait for somebody to come back
    if (ctx.online && !ctx.online.size && quick(room, ctx)) { room.hold = { by: null, at: ctx.now }; return }
    // if the clock slept, catch up one step at a time, at the times things were due
    const at = { ...ctx, now: room.days ? room.due : ctx.now }
    if (room.stage === 'save' && stalled(room, ctx)) room.due = ctx.now + MIN
    else if (room.stage === 'save') count(room, at)
    else if (room.stage === 'floor') floor(room, at)
    else if (room.stage === 'knife') { const r = cur(room); r.unused = r.knife; feed(room, at, 'unused', { who: r.knife }); toRaccoon(room, at) }
    else if (room.stage === 'raccoon') raccoon(room, at)
    else if (room.stage === 'after' || room.stage === 'rest') begin(room, at)
    else if (room.stage === 'read') haveRead(room, at)
  }
}

// ---------- what a true thing looks like ----------
// Who somebody really saved, and who they'd told "I got you."

export function facts(room, id) {
  const s = seatOf(room, id), out = []
  for (const r of room.rounds) {
    if (!r.counted || (s.knows !== 'all' && r.n > s.knows) || !r.saves) continue
    for (const x of room.seats) {
      const saved = r.saves[x.id] || null, told = r.told[x.id] || []
      if (!saved && (x.id === id || !told.length)) continue
      out.push({ id: r.n + ':' + x.id, n: r.n, who: x.id, saved, broke: told.filter((t) => t !== saved) })
    }
  }
  return out
}
const shownAlready = (room) => new Set(room.rounds.map((r) => r.words && r.words.fact).filter(Boolean))

// Best ones first: people who lied to you in writing, then anybody else who did, then whoever tried to save you, then whoever let you get cut.
// Most lies in a room get told out loud, and no phone hears those. So if you were up and somebody saved somebody else, it's near the top too.
// Fresh lies beat old ones, and a lie by somebody who's still alive beats a lie by somebody who isn't.
// What you did yourself goes last, unless you saved the very person who cut you. That's always second.
export function lastWordsList(room, id) {
  const used = shownAlready(room), { n, by } = cur(room), wasUp = new Set(room.rounds.filter((r) => r.up.includes(id)).map((r) => r.n))
  const score = (f) => (f.who === id ? f.n - 1e5 : (f.broke.includes(id) ? 1000 : 0) + (f.broke.length ? 300 + 20 * f.broke.length : 0) + (f.saved === id ? 260 : wasUp.has(f.n) ? 200 : 0) + (f.n === n ? 60 : 0) - 40 * (n - f.n) + (seatOf(room, f.who).alive ? 250 : 0))
  const list = facts(room, id).filter((f) => !used.has(f.id)).sort((a, b) => score(b) - score(a))
  const i = by ? list.findIndex((f) => f.who === id && f.saved === by) : -1
  if (i > 1) list.splice(1, 0, ...list.splice(i, 1))
  return list
}

// ---------- what people do ----------

const acts = {
  // before
  magnet(room, me, a) { if (room.stage !== 'lobby') nope('late'); const m = Number(a.m); if (!Number.isInteger(m) || m < 0 || m >= MAGNETS) nope('odd'); if (room.seats.some((s) => s.id !== me.id && s.magnet === m)) nope('magnet'); me.magnet = m },
  where(room, me, a, ctx) { if (room.stage !== 'lobby') nope('late'); if (me.id !== room.host) nope('host'); room.apart = !!a.apart; if (!room.apart) room.finale = null },
  finale(room, me, a, ctx) { if (room.stage !== 'lobby') nope('late'); if (me.id !== room.host) nope('host'); const t = Number(a.at); if (!Number.isFinite(t) || t < ctx.now + 12 * HOUR || t > ctx.now + 21 * 24 * HOUR) nope('finale'); room.finale = t },
  stake(room, me, a) { if (room.stage !== 'lobby') nope('late'); room.stake = clean(a.text, 40) || null },
  // in the room with everybody else, or not. Anybody can say so about themselves, any time.
  far(room, me, a, ctx) { me.far = !!a.v; me.ask = false; if (room.stage === 'read' && me.far && room.reader === me.id) nextReader(room, ctx) },
  kick(room, me, a) { if (room.stage !== 'lobby') nope('late'); if (me.id !== room.host) nope('host'); if (a.id === me.id) nope('odd'); if (!seatOf(room, a.id)) nope('odd'); room.seats = room.seats.filter((s) => s.id !== a.id); tell(room, 'kicked', [], { who: a.id }) },
  go(room, me, a, ctx) { if (room.stage !== 'lobby') nope('late'); if (me.id !== room.host && room.seats.some((s) => s.id === room.host && online(ctx, s.id))) nope('host'); start(room, ctx) },

  // the rules, out loud
  read(room, me, a, ctx) { if (room.stage !== 'read' || me.id !== room.reader) nope('late'); haveRead(room, ctx) },
  pass(room, me, a, ctx) {
    if (room.stage !== 'read' || me.id !== room.reader) nope('late')
    if (near(room).filter((s) => !room.passed.includes(s.id)).length < 2) nope('onlyyou')
    room.passed.push(me.id); nextReader(room, ctx)
  },

  // talk
  got(room, me, a, ctx) {
    const r = cur(room)
    if (room.stage !== 'save') nope('late')
    if (!r.up.includes(a.to) || a.to === me.id) nope('odd')
    quiet(room, me, a.to, ctx)
    const mine = (r.told[me.id] ||= [])
    if (!mine.includes(a.to)) mine.push(a.to)
    post(room, me, { to: a.to, k: 'got', text: a.text, made: a.made }, ctx)
  },
  // The other thing you can put in writing: "I won't cut you." Only somebody who's up can, and only to somebody they could cut.
  // Also free, also not always true.
  deal(room, me, a, ctx) {
    const r = cur(room)
    if (room.stage !== 'save') nope('late')
    if (!r.up.includes(me.id) || a.to === me.id || !seatOf(room, a.to)) nope('odd')
    if (!(r.kind === 'back' ? living(room) : r.up).includes(a.to)) nope('odd')
    quiet(room, me, a.to, ctx)
    ;(r.deals[me.id] ||= {})[a.to] = 'spare'
    post(room, me, { to: a.to, k: 'deal', text: a.text, made: a.made }, ctx)
  },
  note(room, me, a, ctx) {
    if (room.stage === 'lobby') nope('early')
    const to = a.to
    if (to === 'all') { if (!room.days && !room.seats.some((s) => !s.left && isFar(room, s))) nope('odd') } else if (to !== 'dead') { if (to === me.id || !seatOf(room, to)) nope('odd') }
    if (!clean(a.text, 240)) nope('empty')
    quiet(room, me, to, ctx)
    post(room, me, { to, k: 'note', text: a.text }, ctx)
  },

  // the round
  save(room, me, a, ctx) {
    const r = cur(room)
    if (room.stage !== 'save') nope('counted')
    if (!r.up.includes(a.who)) nope('odd')
    if (a.who === me.id) nope('yourself')
    if (r.glued[me.id] && r.saves[me.id]) nope('glued')
    r.saves[me.id] = a.who
    allIn(room, ctx)
  },
  tap(room, me, a, ctx) {
    const r = cur(room)
    if (room.stage !== 'floor') nope('late')
    if (!r.tie.who.includes(me.id)) nope('odd')
    if (!['grab', 'leave'].includes(a.v)) nope('odd')
    if (ctx.now < room.opens) nope('talk')
    r.tie.taps[me.id] = a.v
    if (r.tie.who.every((x) => r.tie.taps[x])) floor(room, ctx)
  },
  cut(room, me, a, ctx) {
    const r = cur(room)
    if (room.stage !== 'knife' || r.knife !== me.id) nope('late')
    if (!options(room).includes(a.who)) nope('odd')
    if (room.opens && ctx.now < room.opens) nope('beg')
    cut(room, a.who, { how: 'knife', by: me.id }, ctx)
  },
  hand(room, me, a, ctx) {
    const r = cur(room)
    if (room.stage !== 'knife' || r.knife !== me.id) nope('late')
    if (room.opens && ctx.now < room.opens) nope('beg')
    r.handed = me.id; feed(room, ctx, 'handed', { who: me.id })
    toRaccoon(room, ctx)
  },
  order(room, me, a, ctx) {
    const r = cur(room)
    if (room.stage !== 'raccoon') nope('late')
    if (me.alive) nope('alive')
    if (!options(room).includes(a.who)) nope('odd')
    r.orders[me.id] = a.who
    if (quick(room, ctx) ? settled(room, r.orders, ctx) : dead(room).every((id) => r.orders[id] || gone(seatOf(room, id)))) raccoon(room, ctx)
  },
  // One favor, for somebody else, once. Everybody hears about it.
  favor(room, me, a, ctx) {
    const r = cur(room), f = me.favor, st = room.stage
    if (!f || f.used || f.lost || !me.alive) nope('nofavor')
    if (!r || !['cut', 'back'].includes(r.kind) || !['save', 'knife', 'floor', 'raccoon', 'after'].includes(st)) nope('notnow')
    const k = f.k, holder = st === 'knife' && r.knife !== 'raccoon' ? r.knife : null
    // butter's always for whoever's holding the Knife, so there's nobody to choose
    const to = k === 'butter' ? holder : a.to, t = to && seatOf(room, to)
    if ((k === 'butter' || k === 'pantry') && !holder) nope('noknife')
    if (!t || t.left) nope('odd')
    if (to === me.id) nope('selfish')
    if (k === 'mitt') {
      if (st === 'after' || !t.alive || to === r.knife || (r.kind === 'cut' && !r.up.includes(to))) nope('nomitt')
      if (r.mitts.includes(to)) nope('twice')
      r.mitts.push(to)
    } else if (k === 'light') {
      if (!t.alive) nope('seesall')
      if (!room.rounds.some((x) => x.counted)) nope('dark')
      if (t.light) nope('twice')
      t.light = true
    } else if (k === 'magnet') t.extra = (t.extra || 0) + 1
    else if (k === 'glue') {
      if (st !== 'save') nope('counted')
      if (r.glued[to]) nope('twice')
      r.glued[to] = true
    } else if (k === 'pantry') {
      if (to === holder) nope('noknife')
      // The next twenty seconds are theirs, and the Knife can't move till they're out. Over days it's an hour, if there's an hour left.
      const until = r.times ? Math.min(room.due - MIN, ctx.now + HOUR) : ctx.now + 20 * SEC
      if (until <= ctx.now) nope('notnow')
      r.aside = { who: to, with: holder, until }; room.opens = Math.max(room.opens || 0, until); if (room.due < room.opens + 20 * SEC) room.due = room.opens + 20 * SEC
    } else if (k === 'butter') {
      if (r.kind !== 'cut') nope('notnow')
    } else if (k === 'tape') {
      if (t.tape) nope('twice')
      t.tape = true
    }
    f.used = { n: r.n, to, at: ctx.now }
    r.favors.push({ by: me.id, k, to, at: ctx.now })
    feed(room, ctx, 'favor', { who: me.id, f: k, to })
    tell(room, 'favor', room.seats.filter((s) => !s.left && s.id !== me.id).map((s) => s.id), { by: me.id, f: k, to })
    // they drop it, and it's on the floor between the other two
    if (k === 'butter') { r.knife = null; r.aside = null; toFloor(room, r.up.filter((x) => x !== holder), ctx, holder) }
  },
  // Somebody handed you the flashlight. Which round do you want to look at?
  shine(room, me, a, ctx) {
    if (!me.light || !me.alive) nope('late')
    const x = room.rounds.find((y) => y.n === Number(a.n) && y.counted)
    if (!x) nope('odd')
    me.light = false; if (!me.lit.includes(x.n)) me.lit.push(x.n)
    feed(room, ctx, 'shine', { who: me.id, round: x.n })
    tell(room, 'shine', room.seats.filter((s) => !s.left && s.id !== me.id).map((s) => s.id), { who: me.id, round: x.n })
  },
  words(room, me, a, ctx) {
    const r = cur(room)
    if (room.stage !== 'after' || r.cut !== me.id) nope('late')
    if (r.words) nope('once')
    if (a.fact === 'none') r.words = { none: true, at: ctx.now }
    else {
      const f = lastWordsList(room, me.id).find((x) => x.id === a.fact)
      if (!f) nope('odd')
      // who has to say something about it: whoever it's about, or, if you saved the person who cut you, them
      const about = f.who !== me.id ? f.who : r.by && f.saved === r.by ? r.by : null
      r.words = { fact: f.id, n: f.n, who: f.who, saved: f.saved, broke: f.broke, about, by: me.id, at: ctx.now }
      tell(room, 'words', room.seats.filter((s) => !s.left && s.id !== me.id).map((s) => s.id), { by: me.id, words: r.words })
    }
    feed(room, ctx, 'words', { who: me.id, words: r.words })
    wrapUp(room, ctx)
  },
  // whoever the last words put on the spot gets to say one thing back, to everybody
  explain(room, me, a) {
    const r = room.stage === 'after' ? cur(room) : room.stage === 'save' ? room.rounds[room.rounds.length - 2] : null
    if (!r || !r.words || !r.words.fact || r.words.about !== me.id) nope('late')
    if (r.words.reply) nope('once')
    if (me.tape) nope('tape')
    const text = clean(a.text, 140); if (!text) nope('empty')
    r.words.reply = text
  },
  // not done yelling: a minute more before the next three names, once each
  more(room, me, a, ctx) {
    const r = cur(room)
    if (room.stage !== 'after' || room.duel || !quick(room, ctx) || !r.words) nope('late')
    if ((r.more ||= []).includes(me.id)) nope('once')
    r.more.push(me.id); wrapUp(room, ctx)
  },
  pick(room, me, a, ctx) {
    const r = cur(room)
    if (room.stage !== 'after' || room.duel) nope('late')
    if (me.alive) nope('alive')
    if (!picking(room)) nope('late')
    if (a.who === r.pick) nope('again')
    if (!canPick(room).includes(a.who)) nope('odd')
    r.picks[me.id] = a.who
    wrapUp(room, ctx)
  },
  next(room, me, a, ctx) { // two people, between rounds
    const r = cur(room)
    if (room.stage !== 'after' || !room.duel) nope('late')
    r.picks[me.id] = 'next'
    if (Object.keys(r.picks).length >= 2) begin(room, ctx)
  },

  // real life
  hold(room, me, a, ctx) { if (['lobby', 'over'].includes(room.stage) || paceOf(room, ctx.now) === 'days') nope('odd'); if (!room.hold) room.hold = { by: me.id, at: ctx.now } },
  unhold(room, me, a, ctx) { if (!room.hold) return; const d = ctx.now - room.hold.at; room.hold = null; for (const k of ['due', 'opens', 'warn']) if (room[k]) room[k] += d },
  bye(room, me, a, ctx) {
    if (room.stage === 'lobby') { room.seats = room.seats.filter((s) => s.id !== me.id); if (room.host === me.id) room.host = room.seats[0]?.id || null; return }
    if (room.stage === 'over') { me.left = true; return }
    if (room.stage === 'read') { // nothing's happened yet, so it's as if they never sat down
      room.seats = room.seats.filter((s) => s.id !== me.id); room.trash = room.trash.filter((x) => x !== me.id)
      if (room.host === me.id) room.host = room.seats[0]?.id || null
      if (room.seats.length < 3) return toLobby(room)
      if (room.reader === me.id) nextReader(room, ctx)
      return
    }
    me.left = true
    const r = cur(room)
    if (room.duel) return over(room, ctx, { how: 'alone', who: r.up.filter((x) => x !== me.id) })
    if (room.stage === 'knife' && r.knife === me.id) return toRaccoon(room, ctx)
    if (room.stage === 'floor' && r.tie.who.includes(me.id) && !r.tie.taps[me.id]) { r.tie.taps[me.id] = 'leave'; if (r.tie.who.every((x) => r.tie.taps[x])) floor(room, ctx) }
    if (room.stage === 'save') allIn(room, ctx)
    if (room.stage === 'after' && r.cut === me.id && !r.words) { r.words = { none: true, at: ctx.now }; wrapUp(room, ctx) }
  },
  wave(room, me) { me.left = false; me.missed = 0 }, // came back after saying bye, or after wandering off
  again(room, me, a, ctx) {
    if (room.stage !== 'over') nope('late')
    me.again = true
    const here = room.seats.filter((s) => !s.left && online(ctx, s.id))
    if (here.filter((s) => s.again).length >= Math.max(1, Math.ceil(here.length / 2))) toLobby(room)
  },
  door(room, me, a, ctx) {
    const d = room.doors.find((x) => x.id === a.id)
    if (!d) nope('late')
    room.doors = room.doors.filter((x) => x !== d)
    if (!a.ok) return tell(room, 'nodoor', [], { door: d.id })
    letIn(room, d, ctx)
  },
  claim(room, me, a, ctx) {
    const c = room.claims.find((x) => x.id === a.id)
    if (!c) nope('late')
    if (!a.ok) { room.claims = room.claims.filter((x) => x !== c); return tell(room, 'noclaim', [], { claim: c.id }) }
    if (c.by === me.id) nope('odd')
    if (!c.yes.includes(me.id)) c.yes.push(me.id)
    if (c.seat === me.id || c.yes.length >= claimNeeds(room, c)) {
      room.claims = room.claims.filter((x) => x !== c)
      const s = seatOf(room, c.seat), by = c.by && seatOf(room, c.by); s.left = false; s.missed = 0; if (by) { s.far = by.far; s.ask = false } // on a friend's phone, so wherever the friend is
      feed(room, ctx, 'phone', { who: c.seat }); tell(room, 'claimed', [], { claim: c.id, seat: c.seat })
    }
  },
}

function letIn(room, d, ctx) {
  if (room.days) d.sent = true // so the last night asks them too
  if (room.stage === 'lobby') { sit(room, d, ctx, false); return }
  if (room.duel || room.stage === 'over') { toLobby(room); sit(room, d, ctx, false); return }
  // still typing their name when somebody tapped Start: nobody's been counted yet, so they're in
  const r = cur(room)
  if (!r || (r.n === 1 && r.kind === 'cut' && !r.counted)) { sit(room, d, ctx, false); room.trash.push(d.id); return feed(room, ctx, 'joined', { who: d.id }) }
  sit(room, d, ctx, true)
  feed(room, ctx, 'late', { who: d.id }); tell(room, 'late', [d.id], {})
}

function toLobby(room) {
  room.stage = 'lobby'; room.due = null; room.opens = null; room.warn = null; room.hold = null; room.duel = null; room.reader = null; room.days = false; room.finale = null; room.soon = []
  room.seats = room.seats.filter((s) => !s.left)
  for (const s of room.seats) Object.assign(s, { alive: true, died: null, late: false, again: false, missed: 0 }, room.apart ? { far: null, ask: false } : {})
  if (!seatOf(room, room.host)) room.host = room.seats[0]?.id || null
}

function post(room, me, { to, k, text }, ctx) {
  const last = room.mail.filter((m) => m.from === me.id).slice(-1)[0]
  if (last && ctx.now - last.at < 400) nope('fast')
  if (room.mail.length >= 9000) nope('fullmail')
  room.mail.push({ i: room.mail.length, at: ctx.now, from: me.id, to, k, text: clean(text, 240), n: room.rounds.length })
  if (to !== 'all') tell(room, 'mail', to === 'dead' ? dead(room).filter((x) => x !== me.id) : [to], { m: room.mail.length - 1 })
}

export function act(room, id, a, ctx) {
  const me = seatOf(room, id)
  if (!me) nope('nobody')
  if (!a || typeof a !== 'object' || typeof a.t !== 'string' || !Object.prototype.hasOwnProperty.call(acts, a.t)) nope('odd')
  tick(room, ctx)
  if (room.hold && !['unhold', 'note', 'door', 'claim', 'bye', 'wave', 'far'].includes(a.t)) nope('hold')
  if (a.t !== 'bye' && a.t !== 'wave' && me.left) me.left = false
  room.touched = ctx.now
  acts[a.t](room, me, a, ctx)
}

// ---------- what one phone is allowed to know ----------

const total = (room, id, upTo = Infinity) => {
  let said = 0, meant = 0
  for (const r of room.rounds) if (r.counted && r.n <= upTo) for (const t of r.told[id] || []) { said++; if (r.saves[id] === t) meant++ }
  return { said, meant }
}

export function mailFor(room, id, from = 0) {
  const me = seatOf(room, id)
  return room.mail.slice(Math.max(0, from)).filter((m) => m.from === id || m.to === id || m.to === 'all' || (m.to === 'dead' && me && !me.alive))
}

const openRound = (r) => ({ n: r.n, kind: r.kind, lost: r.lost, sigh: !!r.sigh, up: r.up, pick: r.pick, tally: r.tally, lead: r.lead || null, knife: r.knife, handed: r.handed, unused: r.unused, chance: !!r.chance, cut: r.cut, by: r.by, how: r.how, words: r.words, more: r.more || [], tie: r.tie && { who: r.tie.who, third: r.tie.third, how: r.tie.how, taps: r.tie.how ? r.tie.taps : null, i: r.tie.i || 1, dropped: r.tie.dropped || null },
  // favors are done in front of everybody: who's in a mitt, whose magnet is glued down where everybody can see it, who's in the pantry
  mitts: r.mitts || [], glued: Object.fromEntries(Object.keys(r.glued || {}).map((id) => [id, r.saves[id] || null])), aside: r.aside || null, favors: r.favors || [], twice: r.counted ? r.twice || null : null })
const truth = (r) => ({ n: r.n, kind: r.kind, up: r.up, knife: r.knife, cut: r.cut, saves: r.saves, told: r.told, dealt: r.deals, orders: r.stageDone || r.cut ? r.orders : undefined })

export function view(room, id, ctx) {
  const me = seatOf(room, id), r = cur(room), on = living(room), pace = paceOf(room, ctx.now), st = room.stage
  const v = {
    code: room.code, now: ctx.now, stage: st, game: room.game, you: { id: me.id, name: me.name, alive: me.alive, late: me.late, host: room.host === id, back: me.back || null, died: me.died, again: me.again, light: !!me.light, far: isFar(room, me), ask: me.ask && pace !== 'days' && !(st === 'lobby' && room.apart) },
    apart: room.apart, days: room.days, pace, tz: room.tz, finale: room.finale, stake: room.stake, due: room.due, opens: room.opens, hold: room.hold, living: on.length,
    people: room.seats.map((s) => ({ id: s.id, name: s.name, magnet: s.magnet, alive: s.alive, died: s.died, late: s.late, back: s.back || null, left: s.left, away: st !== 'lobby' && s.missed >= 2, trash: s.alive && room.trash.includes(s.id), here: online(ctx, s.id), far: isFar(room, s), host: s.id === room.host, favor: s.favor ? { k: s.favor.k, used: !!s.favor.used, lost: !!s.favor.lost } : null, tape: !!s.tape, extra: s.extra || 0 })),
    doors: room.doors.map((d) => ({ id: d.id, name: d.name })), claims: room.claims.map((c) => ({ id: c.id, seat: c.seat, by: c.by || null, yes: c.yes.length, need: claimNeeds(room, c), mine: c.yes.includes(id) })),
    feed: room.feed, rounds: room.rounds.filter((x) => x.counted || x.tie?.how || x === r).map(openRound), round: r ? openRound(r) : null, backDone: !!room.back, duel: room.duel, result: room.result,
  }
  if (st === 'read') { v.reader = room.reader; v.fresh = room.game > 1 ? room.seats.filter((s) => !s.heard).map((s) => s.id) : [] }
  if (!r || st === 'lobby') return v
  const mine = { save: r.saves[id] || null, told: r.told[id] || [], tap: r.tie?.taps[id] || null, order: r.orders[id] || null, pick: r.picks[id] || null, deals: r.deals[id] || {} }
  v.mine = mine
  if (st === 'save') {
    v.waiting = room.seats.filter((s) => !r.saves[s.id] && !s.left && s.alive).map((s) => s.id)
    v.closing = v.waiting.length === 0
    if (room.days && !r.times && room.rounds[r.n - 2]?.times) v.tonight = true // the first live round of the last night
  }
  // everybody who was up finds out how many people meant it, and not who
  const heard = (x) => { const who = room.seats.filter((s) => (x.told[s.id] || []).includes(id)).map((s) => s.id); return { said: who, meant: who.filter((y) => x.saves[y] === id).length } }
  if (r.counted && r.up.includes(id)) v.gotYou = heard(r)
  v.heard = Object.fromEntries(room.rounds.filter((x) => x.counted && x.up.includes(id)).map((x) => [x.n, heard(x)]))
  // what the people who are up have promised you about the Knife
  v.offers = Object.fromEntries(Object.entries(r.deals).filter(([, d]) => d[id]).map(([x, d]) => [x, d[id]]))
  // v.risk is who the Knife's pointing at. v.can is who can really be cut: somebody in a mitt can't.
  if (st === 'knife' || st === 'raccoon') { v.risk = atRisk(room); v.can = options(room) }
  // what the flashlight showed you: who everybody saved in the rounds you got to look at
  if (me.alive && me.lit?.length) v.lit = room.rounds.filter((x) => x.counted && me.lit.includes(x.n)).map((x) => ({ n: x.n, up: x.up, cut: x.cut, did: x.saves }))
  if (st === 'after' && !room.duel) { v.next = whatsNext(room); v.picking = picking(room); if (!me.alive && v.picking) v.canPick = canPick(room) }
  if (st === 'after' && room.duel) v.ready = Object.keys(r.picks)
  if (st === 'after' && r.cut === id && !r.words) v.trueThings = lastWordsList(room, id).slice(0, 60)
  // the dead know what everybody really did, and so does somebody who used to be dead
  const upTo = me.knows === 'all' ? Infinity : me.knows
  if (upTo > 0 && st !== 'over') {
    v.truth = room.rounds.filter((x) => x.counted && x.n <= upTo).map(truth)
    v.liars = Object.fromEntries(room.seats.map((s) => [s.id, total(room, s.id, upTo)]))
  }
  if (!me.alive) {
    if (st === 'raccoon') v.orders = r.orders
    if (st === 'after' && !room.duel) v.picks = r.picks
  }
  if (st === 'over') { v.truth = room.rounds.filter((x) => x.counted || x.tie).map((x) => ({ ...truth(x), taps: x.tie?.taps })); v.liars = Object.fromEntries(room.seats.map((s) => [s.id, total(room, s.id)])); v.awards = awards(room) }
  return v
}

// ---------- afterwards ----------

export function awards(room) {
  const t = room.seats.map((s) => ({ id: s.id, ...total(room, s.id) })).map((x) => ({ ...x, broke: x.said - x.meant }))
  const cuts = {}; for (const r of room.rounds) if (r.by) cuts[r.by] = (cuts[r.by] || 0) + 1
  const most = Math.max(0, ...Object.values(cuts)), knife = Object.keys(cuts).filter((x) => cuts[x] === most)
  const liar = t.slice().sort((a, b) => b.broke - a.broke)[0]
  return {
    liar: liar && liar.broke >= 3 ? liar : null,
    honest: t.filter((x) => x.said >= 2 && !x.broke).map((x) => x.id).slice(0, 3),
    quiet: room.rounds.length > 1 && !room.duel ? t.filter((x) => !x.said && !seatOf(room, x.id).late && !seatOf(room, x.id).left).map((x) => x.id).slice(0, 3) : [],
    knife: most > 1 && knife.length <= 3 ? { who: knife, n: most } : null, raccoon: room.rounds.filter((r) => r.how === 'raccoon').length,
    // whoever got cut, or got to the end, with a favor they never did anybody
    grave: room.seats.filter((s) => s.favor && !s.favor.used && !s.late).map((s) => ({ id: s.id, k: s.favor.k })).slice(0, 4),
    ...crushes(room),
  }
}
// Who saved somebody every single time they were up, and who got lied to the most. Anybody who got cut for it goes first,
// then whoever had a whole gang doing it, then somebody who did it for a person who didn't always do it back.
function crushes(room) {
  const c = room.rounds.filter((r) => r.counted && r.kind === 'cut'), all = [], lied = {}
  for (const a of room.seats) for (const b of room.seats) {
    if (a.id === b.id) continue
    const up = c.filter((r) => r.up.includes(b.id) && r.saves[a.id])
    if (up.length >= 2 && up.every((r) => r.saves[a.id] === b.id)) all.push({ id: a.id, to: b.id, n: up.length, cut: room.rounds.some((r) => r.cut === a.id && r.by === b.id) })
  }
  for (const r of room.rounds) if (r.counted) for (const [from, to] of Object.entries(r.told)) for (const x of to) if (r.saves[from] !== x) lied[x] = (lied[x] || 0) + 1
  const most = Object.entries(lied).sort((a, b) => b[1] - a[1])[0], by = (f) => all.filter(f).sort((a, b) => b.n - a.n), one = (x) => ({ who: [x.id], to: x.to, n: x.n, cut: x.cut })
  const loyal = by((x) => x.cut).slice(0, 2).map(one)
  if (loyal.length < 2) {
    const gangs = {}; for (const x of by((x) => !x.cut)) { const g = (gangs[x.to] ||= { who: [], to: x.to, n: x.n, cut: false }); g.who.push(x.id) }
    const gang = Object.values(gangs).filter((g) => g.who.length > 1).sort((a, b) => b.n - a.n || b.who.length - a.who.length)[0]
    if (gang) loyal.push(gang)
  }
  if (loyal.length < 2) {
    const back = (x) => all.some((y) => y.id === x.to && y.to === x.id), in_ = (x) => loyal.some((g) => g.to === x.to && g.who.includes(x.id)), l = by((x) => !in_(x))
    const x = l.find((x) => !back(x) && x.n === l[0].n) || l[0]; if (x) loyal.push(one(x))
  }
  return { loyal, lied: most && most[1] >= 3 ? most : null }
}
