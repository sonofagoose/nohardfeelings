// The whole game, as one plain object and the things that can happen to it.
// It has no clock, no network and no luck of its own. Whoever runs it passes in the time,
// the dice and who has the page open: { now, rnd, online }.

import { SEC, MIN, HOUR, SHOW, spans, dayTimes, nextAt, suggestFinale, goodZone, LIVE } from './clock.js'
import { PEOPLE } from './people.js'

export const MOST = 24
export const MAGNETS = 24
export const TO = 3 // two people: first to three
// Nine or more of you and the raccoon picks sides: three of them. Eight or fewer and there aren't any.
export const SPLIT = 9
export const SIDES = ['T0', 'T1', 'T2']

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
// Somebody pretend has a name and a seat, and no phone. They follow the same rules as everybody else, and whoever runs the room plays them.
// One real person and nobody else but pretend ones is practice, so there's nobody to wait for and it goes a bit quicker.
export const real = (room) => room.seats.filter((s) => !s.pretend)
export const solo = (room) => real(room).length === 1 && room.seats.length > 1
export const spareName = (room, ctx) => one(PEOPLE.map((p) => p[0]).filter((n) => !room.seats.some((s) => same(s.name, n))), ctx)
const tell = (room, k, to, more) => room.out.push({ k, to, ...more })
const feed = (room, ctx, k, more) => room.feed.push({ at: ctx.now, n: room.rounds.length, k, ...more })

// ---------- sides ----------
// It's the same round, one size up. Three sides are up. Everybody saves one, and never their own. The side with the most
// saves gets the Knife and cuts one of the other two. A side that's cut has to cut one of its own, the same way, and only
// that side and the dead have a say in it. A side decides things by most taps.
export const isSide = (id) => SIDES.includes(id)
export const sitting = (room, t) => room.seats.filter((s) => s.alive && s.side === t).map((s) => s.id)
// everybody a name stands for: a side's whoever's on it, and a person's just them
export const folks = (room, ids) => ids.flatMap((x) => (isSide(x) ? sitting(room, x) : [x]))
// Halfway through, the table flips: the Afterparty takes over the votes.
export const flipPoint = (room) => Math.floor((room.startCount || room.seats.length) / 2)
export const isDeadVote = (r) => r.kind === 'last' || (!!r.flipped && r.kind !== 'back')
// Whose business a round is: before the Flip, the living (or the cut side); after the Flip and at the end, the Afterparty.
// On a Wrong Trash Can round, everyone gets a vote so the three dead candidates aren't stuck voting only for each other.
const voters = (room, r = cur(room)) => (r.kind === 'back' ? room.seats.filter((s) => !s.left).map((s) => s.id) : isDeadVote(r) ? room.seats.filter((s) => !s.alive && !s.left).map((s) => s.id) : r.side ? sitting(room, r.side) : living(room))
export const mayVote = (r, s) => (r.kind === 'back' ? true : isDeadVote(r) ? !s.alive : s.alive && (!r.side || s.side === r.side))
const crowd = (room) => { const r = cur(room); return r?.side ? sitting(room, r.side).length : living(room).length }
// Did they do what they put in writing? With sides up, "I got your back, twin" is about the side you're on.
const kept = (r, id, to) => r.saves[id] === (r.kind === 'sides' ? r.sat[to] : to)
// What one of you did to another, all game. When there are two of you left and somebody's got to pick, this is what it comes down to.
// cut: with the Knife, by leaving it on the floor, or by handing it to the raccoon. lied: in writing. saved: trusted them with the Knife when they were up.
export function between(room, a, b) {
  const d = { cut: null, lied: 0, saved: 0 }
  for (const r of room.rounds) {
    if (r.cut === b) d.cut = (r.by === a ? 'knife' : r.how === 'floor' && r.tie?.who.includes(a) ? 'floor' : r.how === 'raccoon' && r.handed === a ? 'handed' : null) || d.cut
    if (!r.counted || r.kind === 'last') continue
    if ((r.told[a] || []).includes(b) && !kept(r, a, b)) d.lied++
    if (r.saves[a] === b) d.saved++
  }
  return d
}

// ---------- before the game ----------

export function create({ code, now, tz }) {
  return { v: 1, code, made: now, touched: now, tz: goodZone(tz), host: null, stage: 'lobby', game: 0, ids: 0, startCount: 0, flipped: false, flipRound: null, apart: false, days: false, trial: false, finale: null, stake: null, seats: [], doors: [], claims: [], mail: [], feed: [], leaks: [], rounds: [], trash: [], reader: null, passed: [], back: null, gaps: 0, duel: null, result: null, due: null, opens: null, warn: null, soon: [], hold: null, out: [], sides: 0 }
}

function goodName(room, raw) {
  const name = clean(raw, 14)
  if (!name) nope('noname')
  if (/^(the )?(raccoon|dead|knife|trash|afterparty)$/i.test(name)) nope('raccoon')
  if (/^(you|everybody|everyone|nobody)$/i.test(name)) nope('oddname')
  // Pretend people go when somebody real joins, so nobody has to work around their names. Unless they're in the middle of a game with somebody else.
  const has = [...room.seats, ...room.doors].find((s) => same(s.name, name) && !(s.pretend && (room.stage === 'lobby' || solo(room))))
  if (has) nope(has.pretend ? 'raccoon' : 'taken')
  return name
}

function sit(room, { id, name, tz, sent, pretend }, ctx, late) {
  const free = Array.from({ length: MAGNETS }, (_, i) => i).filter((i) => !room.seats.some((s) => s.magnet === i))
  const s = { id: id || 's' + ++room.ids, name, magnet: one(free, ctx), tz: goodZone(tz || room.tz), alive: !late, died: late ? { n: room.rounds.length, how: 'late' } : null, late: !!late, pretend: !!pretend, heard: !!pretend, left: false, missed: 0, knows: late ? 'all' : 0, receiptUsed: false, again: false, far: null, ask: !!sent, favor: null, extra: 0, tape: false, light: false, lit: [], side: null }
  room.seats.push(s)
  if (!room.host) room.host = s.id
  return s
}
// Somebody real joins before it's started. The pretend people were only there because nobody else was, so they go.
function join(room, who, ctx) { room.seats = real(room); return sit(room, who, ctx, false) }
// And somebody goes, as if they'd never sat down. If that was the last real person, the pretend ones go too.
function unseat(room, gone) {
  room.seats = room.seats.filter((s) => !gone(s)); if (!real(room).length) room.seats = []
  room.trash = room.trash.filter((x) => seatOf(room, x))
  if (!seatOf(room, room.host)) room.host = real(room)[0]?.id || null
}

// Somebody with the code. Before the game they're in. Once it's going, somebody inside has to open the door.
// If they came by a link somebody sent them, they might be anywhere, so their phone asks.
export function arrive(room, { name, tz, sent }, ctx, pretend = false) {
  room.touched = ctx.now
  if ((room.stage === 'lobby' ? real(room) : room.seats).length + room.doors.length >= MOST) nope('full')
  const good = goodName(room, name)
  if (room.stage === 'lobby') return { seat: join(room, { name: good, tz, sent }, ctx).id }
  if (room.doors.length >= 5) nope('crowd')
  const d = { id: 's' + ++room.ids, name: good, tz: goodZone(tz || room.tz), sent: !!sent, pretend, at: ctx.now }
  room.doors.push(d)
  tell(room, 'door', room.seats.filter((s) => !s.left).map((s) => s.id), { name: good })
  return { door: d.id }
}

// Somebody on a new phone who says they're one of us.
export function claim(room, { name, by = null }, ctx) {
  const s = real(room).find((x) => same(x.name, clean(name, 14)))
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
const canSay = (room, c) => real(room).filter((s) => !s.left && s.id !== c.seat && s.id !== c.by)
export const claimNeeds = (room, c) => (room.stage === 'lobby' ? 1 : Math.min(2, Math.max(1, canSay(room, c).length)))

// ---------- the round ----------

export function paceOf(room, now) {
  if (room.days && now < room.finale) return 'days'
  if (!room.days && living(room).length > 12 && !solo(room)) return 'slow'
  // one person typing slows it down for everybody, but only while they're alive
  return !room.duel && room.seats.some((s) => s.alive && !s.left && isFar(room, s)) ? 'finale' : 'fast'
}
function until(room, ctx, stage) {
  const p = paceOf(room, ctx.now), r = cur(room)
  if (p === 'days' && r.times) return Math.max(ctx.now + 20 * MIN, r.times[stage === 'knife' && r.tie ? 'late' : stage] ?? 0)
  const s = spans(p, crowd(room), !!r.side)
  let t = ctx.now + s[stage]
  if (p === 'slow' && stage === 'save') t = Math.ceil(t / (5 * MIN)) * 5 * MIN
  return t
}
// Over days, whoever's holding everybody up hears about it an hour before it's too late.
const nudge = (room, ctx) => { room.warn = cur(room).times && room.due - HOUR > ctx.now ? room.due - HOUR : null }
export const holdingUp = (room) => {
  const r = cur(room), here = (id) => !seatOf(room, id).left
  if (room.stage === 'save') return room.seats.filter((s) => !s.left && !r.saves[s.id] && mayVote(r, s)).map((s) => s.id)
  if (room.stage === 'floor') return folks(room, r.tie.who).filter((id) => here(id) && !r.tie.taps[id])
  if (room.stage === 'knife') return isSide(r.knife) ? sitting(room, r.knife).filter((id) => here(id) && !r.chops[id]) : r.knife && r.knife !== 'raccoon' && here(r.knife) ? [r.knife] : []
  return []
}
export const soon = (room, t) => { if (room.due && t < room.due) room.due = t }
const quick = (room, ctx) => ['fast', 'finale'].includes(paceOf(room, ctx.now))

function die(room, id, how, ctx) {
  const s = seatOf(room, id)
  s.alive = false; s.died = { n: room.rounds.length, at: ctx.now, ...how }; s.knows = 'all'; s.light = false
  if (how.how !== 'wander' && how.how !== 'bye') s.missed = 0
  if (s.favor && !s.favor.used) s.favor.lost = true
  room.trash = room.trash.filter((x) => x !== id)
  const p = cur(room)?.picks || {}; for (const k in p) if (p[k] === id) delete p[k] // no use picking them now
}

function start(room, ctx) {
  const ids = room.seats.map((s) => s.id)
  if (ids.length < 2) nope('alone')
  Object.assign(room, { game: room.game + 1, startCount: ids.length, flipped: false, flipRound: null, rounds: [], feed: [], mail: [], leaks: [], back: null, gaps: 0, result: null, hold: null, trash: ids.slice(), duel: null, sides: 0 })
  for (const s of room.seats) Object.assign(s, { alive: true, died: null, late: false, left: false, missed: 0, knows: 0, receiptUsed: false, again: false, favor: null, extra: 0, tape: false, light: false, lit: [], side: null })
  if (ids.length > 2) dealFavors(room, ctx)
  dealSides(room, ctx)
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
export const LATE = ['magnet', 'glue', 'tape'] // the ones that still work when there are only two of you left
// They're dealt from a shuffle of their own, made from the code, the game and the minute. So the names the raccoon pulls
// come out the same with favors as they did without.
const dice = (seed) => { let a = 2166136261; for (const c of seed) a = Math.imul(a ^ c.charCodeAt(0), 16777619); return () => { a = (a + 0x6d2b79f5) >>> 0; let x = Math.imul(a ^ (a >>> 15), a | 1); x ^= x + Math.imul(x ^ (x >>> 7), x | 61); return ((x ^ (x >>> 14)) >>> 0) / 4294967296 } }
const mix = (l, rnd) => l.map((x) => [rnd(), x]).sort((p, q) => p[0] - q[0]).map((x) => x[1])
function dealFavors(room, ctx) {
  const rnd = dice(`${room.code}:${room.game}:${ctx.now}`)
  // one of each before there's two of anything
  let pile = []
  for (const s of mix(room.seats, rnd)) { if (!pile.length) pile = mix(FAVORS, rnd); s.favor = { k: pile.pop(), used: null, lost: false } }
}
// Nine or more of you is three sides, as even as they'll go. Who's on which is luck, from a shuffle of its own.
// (room.flat means no sides, whatever the head count. It's how the games from before there were sides get replayed.)
function dealSides(room, ctx) {
  for (const s of room.seats) s.side = null
  room.sides = !room.flat && room.seats.length >= SPLIT ? 1 : 0
  if (!room.sides) return
  const rnd = dice(`${room.code}:${room.game}:${ctx.now}:sides`)
  mix(room.seats, rnd).forEach((s, i) => { s.side = SIDES[i % 3] })
}
// For a game somebody's written down move by move: these people are on these sides.
export function seatAt(room, map) { for (const s of room.seats) if (map[s.id]) s.side = map[s.id]; const r = cur(room); if (r?.sat) for (const id of Object.keys(r.sat)) r.sat[id] = seatOf(room, id).side }
// Before three more are up: are there still sides? Three sides need three people each. So with eight of you left there aren't any,
// and when one side's down to two, the raccoon makes somebody from the biggest one switch.
function seatUp(room, ctx) {
  if (!room.sides) return
  const on = living(room)
  if (on.length < SPLIT) { room.sides = 0; room.trash = on.slice(); feed(room, ctx, 'push', {}); return }
  for (;;) {
    const by = SIDES.map((t) => sitting(room, t)), small = by.reduce((a, b) => (b.length < a.length ? b : a)), big = by.reduce((a, b) => (b.length > a.length ? b : a))
    if (small.length >= 3) return
    const id = one(big, ctx), from = seatOf(room, id).side, to = SIDES[by.indexOf(small)]
    seatOf(room, id).side = to
    feed(room, ctx, 'moved', { who: id, from, to }); tell(room, 'moved', [id], { from, to })
  }
}
// Whoever's taped can't write to anybody. And while two people are in the pantry, nobody else can slip the one with the Knife a note.
function quiet(room, me, to, ctx) {
  if (me.tape) nope('tape')
  const a = cur(room)?.aside, t = seatOf(room, to)
  // with a whole side holding the Knife, that's everybody on it. They can still whisper to each other.
  if (a && ctx.now < a.until && me.id !== a.who && (to === a.with || (isSide(a.with) && t?.alive && t.side === a.with && !(me.alive && me.side === a.with)))) nope('pantry')
}

// Everybody has to be there for the last night, so it says so the evening before, and again an hour before.
function soonAt(room, ctx) { room.soon = room.days ? [room.finale - 26 * HOUR, room.finale - HOUR].filter((t) => t > ctx.now + HOUR) : [] }
// Whoever started it, unless it's them who hasn't heard it and somebody else has.
function nextReader(room, ctx) {
  const here = near(room).filter((s) => !s.pretend && !room.passed.includes(s.id)), good = [(s) => online(ctx, s.id) && s.heard, (s) => online(ctx, s.id), () => true]
  const from = good.map((f) => here.filter(f)).find((l) => l.length) || []
  if (!from.length || near(room).length < 2) return haveRead(room, ctx)
  room.reader = (from.find((s) => s.id === room.host) || one(from, ctx)).id
}
function haveRead(room, ctx) {
  for (const s of room.seats) if (!s.left) s.heard = true
  room.reader = null; begin(room, ctx)
}

// What comes after this cut: the real thing, if that was a practice round. Otherwise it's the last two, somebody from the wrong trash, all three of you, or three names.
// The raccoon gets the wrong trash once a game. Over days he does it again for everybody who wandered off,
// so there are still enough people for the last night.
export function whatsNext(room) {
  if (room.trial && cur(room)) return 'real'
  const on = living(room).length, prev = cur(room), sides = !!room.sides && on >= SPLIT
  if (on < 3) return 'last'
  const enough = room.seats.filter((s) => !s.alive && !gone(s)).length >= 3
  // the wrong trash waits until there aren't sides any more
  if (enough && ((!sides && !room.sides && !room.back && room.trash.length < 3) || (room.gaps > 0 && prev && prev.kind !== 'back'))) return 'back'
  if (sides) return 'sides'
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

// into: the side that's just been cut, and has to cut one of its own
function begin(room, ctx, into) {
  const prev = cur(room), lost = []
  // That was only practice. Everybody's back, it's a new deal, and from here on it counts.
  if (room.trial && prev && !into) { toLobby(room); return room.seats.length > 1 ? start(room, ctx) : undefined }
  if (!into) {
    if (!room.duel) for (const s of room.seats) if (s.alive && (s.left || s.missed >= 2)) { const how = s.left ? 'bye' : 'wander'; die(room, s.id, { how }, ctx); feed(room, ctx, how, { who: s.id }); lost.push(s.id); if (paceOf(room, ctx.now) === 'days') room.gaps++ }
    if (living(room).length >= 2) seatUp(room, ctx)
  }
  const on = living(room), early = paceOf(room, ctx.now) === 'days'
  if (on.length < 2) return over(room, ctx, on.length ? { how: 'alone', who: on } : { how: 'nobody', who: dead(room) })
  const next = into ? 'inner' : room.duel ? 'duel' : whatsNext(room)
  // nearly everybody wandered off: the last night comes sooner
  if (!into && early && on.length <= 3 && next !== 'back') {
    room.finale = Math.min(room.finale, nextAt(room.tz, ctx.now + 20 * HOUR, 20))
    room.stage = 'rest'; room.due = room.finale; room.warn = null; soonAt(room, ctx)
    feed(room, ctx, 'sooner', {}); return tell(room, 'sooner', room.seats.filter((s) => !s.left).map((s) => s.id), { at: room.finale })
  }
  // Halfway-point Flip: once half the starting table is dead (and there's a real round ahead), the Afterparty takes over the votes.
  const deadHere = room.seats.some((s) => !s.alive && !s.left)
  const flipNow = !into && !room.duel && !room.trial && !room.flipped && deadHere && on.length > 2 && !['back', 'last', 'duel'].includes(next) && flipPoint(room) > 0 && dead(room).length >= flipPoint(room)
  if (flipNow) {
    room.flipped = true; room.flipRound = room.rounds.length + 1
    feed(room, ctx, 'flip', { dead: dead(room).length })
    tell(room, 'flip', room.seats.filter((s) => !s.left).map((s) => s.id), { dead: dead(room).length })
  }
  const r = { n: room.rounds.length + 1, kind: { duel: 'duel', last: 'last', back: 'back', sides: 'sides' }[next] || 'cut', flipped: !!(room.flipped && deadHere && next !== 'back' && next !== 'duel'), at: ctx.now, up: [], pick: null, saves: {}, told: {}, deals: {}, tally: null, tie: null, knife: null, handed: null, unused: null, dropped: null, orders: {}, cut: null, by: null, how: null, words: null, picks: {}, times: null, lost, mitts: [], glued: {}, aside: null, favors: [], twice: null, floors: 0,
    // side: the one this round is inside of. outer: the round that sent the Knife in. sat: who was on which side when three sides were up. chops: what each of the side with the Knife tapped.
    side: into || null, outer: into ? prev.n : null, sat: null, chops: {}, chopped: null }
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
  else if (next === 'sides') {
    // All three sides are up, every time. Whoever the dead picked keeps for the side that gets cut.
    r.up = SIDES.slice(); r.sat = Object.fromEntries(on.map((id) => [id, seatOf(room, id).side])); r.picks = { ...(prev?.picks || {}) }
  }
  else {
    // three names: out of everybody, or out of the side that's just been cut
    const from = into ? sitting(room, into) : on, want = prev && prev.picks ? mostOf(prev.picks, ctx) : null
    const pull = () => { r.up.push(...draw(room.trash.filter((x) => from.includes(x) && !r.up.includes(x)), 3 - r.up.length, ctx)); room.trash = room.trash.filter((x) => !r.up.includes(x)) }
    if (want && from.includes(want)) r.up.push(r.pick = want)
    // Whoever hasn't been up yet comes out first. Once it's empty, everybody who's alive goes back in.
    pull(); if (r.up.length < 3) { room.trash = [...room.trash.filter((x) => !from.includes(x)), ...from]; pull() }
    r.up = draw(r.up, 3, ctx)
  }
  room.rounds.push(r)
  // the first live round of a last night: who's actually turned up, and who's at work?
  const tonight = room.days && !early && !!prev?.times
  if (tonight) for (const s of room.seats) { s.far = s.pretend ? false : null; s.ask = !s.pretend }
  if (early) r.times = dayTimes(room.tz, ctx.now, r.n === 1, room.finale, next === 'sides' ? 'outer' : into ? 'inner' : null)
  if (r.kind === 'duel') { feed(room, ctx, 'duel', { up: r.up }); return toFloor(room, r.up, ctx) }
  // The last two. It's a round like any other, except that it's the dead who vote, and whoever gets the most votes wins the whole thing.
  // Nobody dead's still here to ask? Then it's just the two of them and the Knife. (So is a game from before the dead got to pick, room.oldEnd.)
  if (r.kind === 'last') {
    feed(room, ctx, 'last', { up: r.up })
    if (room.oldEnd || !voters(room).length) return toFloor(room, r.up, ctx)
    room.stage = 'save'; room.opens = null; room.warn = null; room.due = ctx.now + spans(paceOf(room, ctx.now), 2).pick
    return tell(room, 'last', room.seats.filter((s) => !s.left).map((s) => s.id), { who: r.up })
  }
  room.stage = 'save'; room.opens = null
  room.due = r.times ? r.times.count : until(room, ctx, 'save')
  // the first live round of a last night waits a little longer, because somebody's always parking
  if (tonight) room.due += 6 * MIN
  room.warn = r.times ? r.times.count - 2 * HOUR : paceOf(room, ctx.now) === 'slow' ? room.due - 5 * MIN : null
  feed(room, ctx, r.kind === 'back' ? 'wrong' : 'names', { up: r.up, pick: r.pick, ...(into ? { side: into } : {}) })
  tell(room, r.kind === 'back' ? 'wrong' : 'names', room.seats.filter((s) => !s.left && (mayVote(r, s) || r.up.includes(s.id))).map((s) => s.id), { up: r.up, pick: r.pick, first: r.n === 1, tonight })
}

// Before the Flip, living voters decide. After the Flip (and at the end), the Afterparty decides—waiting on active ghosts, not ones who went AFK.
function savedAll(room, ctx) {
  const r = cur(room)
  if (isDeadVote(r)) {
    const wait = asked(room, ctx)
    return wait.length > 0 && wait.every((id) => r.saves[id])
  }
  if (r.kind === 'back') return living(room).every((id) => r.saves[id] || seatOf(room, id).left)
  return voters(room).every((id) => r.saves[id] || seatOf(room, id).left)
}
// Everybody in the Afterparty who's still about. Whoever it's waiting for, everybody's phone says so.
const asked = (room, ctx) => voters(room).filter((id) => online(ctx, id) || !seatOf(room, id).missed)
// Everybody's in: ten more seconds, out loud, to change somebody's mind. And never before there's been time to talk.
function allIn(room, ctx) {
  const last = cur(room).kind === 'last' // two people have to talk the Afterparty round, so that gets a minute at least
  if (quick(room, ctx) && savedAll(room, ctx)) soon(room, solo(room) ? Math.max(ctx.now + 3 * SEC, last ? cur(room).at + 20 * SEC : 0) : Math.max(ctx.now + 10 * SEC, cur(room).at + (last ? 60 : 45) * SEC))
}

// Everybody's yelling and nobody's looking at their phone. The raccoon gives them one more minute, once a round.
function stalled(room, ctx) {
  const r = cur(room), on = isDeadVote(r) ? asked(room, ctx) : r.kind === 'back' ? living(room) : voters(room)
  return quick(room, ctx) && !r.sigh && on.filter((id) => !r.saves[id]).length * 2 > on.length && (r.sigh = true)
}

function count(room, ctx) {
  const r = cur(room)
  r.tally = Object.fromEntries(r.up.map((x) => [x, 0]))
  for (const [id, x] of Object.entries(r.saves)) { const s = seatOf(room, id), k = 1 + (s?.extra || 0); r.tally[x] += k; if (k > 1) { (r.twice ||= {})[id] = k; s.extra = 0 } }
  for (const s of room.seats) if (mayVote(r, s) && !(r.kind === 'back' && !s.alive)) s.missed = r.saves[s.id] ? 0 : s.missed + 1
  const top = Math.max(...Object.values(r.tally)), lead = r.up.filter((x) => r.tally[x] === top)
  r.lead = lead; r.counted = ctx.now; room.warn = null
  // The dead have picked. If they're split, or nobody said, it's a tie, and a tie goes on the floor like it always does.
  if (r.kind === 'last') return lead.length > 1 ? toFloor(room, lead, ctx) : over(room, ctx, { how: 'saved', who: lead, saves: [r.tally[lead[0]], r.tally[r.up.find((x) => x !== lead[0])]] })
  if (r.kind === 'back') {
    const id = one(lead, ctx), s = seatOf(room, id)
    s.alive = true; s.back = r.n; s.knows = r.n - 1; s.missed = 0; delete r.picks[id]; if (room.back && room.back.n === r.n) room.back.who = id
    // with sides still going, they join the smallest one
    if (room.sides) s.side = SIDES.map((x) => [sitting(room, x).filter((y) => y !== id).length, x]).sort((a, b) => a[0] - b[0])[0][1]
    feed(room, ctx, 'back', { who: id, lead })
    tell(room, 'back', room.seats.filter((x) => !x.left).map((x) => x.id), { who: id })
    return toKnife(room, id, ctx)
  }
  if (lead.length > 1) return toFloor(room, lead, ctx)
  toKnife(room, lead[0], ctx)
}

function toFloor(room, who, ctx, dropped) {
  const r = cur(room), s = spans(paceOf(room, ctx.now) === 'days' ? 'finale' : paceOf(room, ctx.now), crowd(room), !!r.side)
  const end = r.kind === 'last' || r.kind === 'duel'
  r.tie = { who, third: !end && who.length === 2 ? r.up.find((x) => !who.includes(x)) : null, taps: {}, how: null, i: ++r.floors, dropped: dropped || null }
  r.chops = {}
  room.stage = 'floor'
  room.opens = ctx.now + (r.kind === 'last' ? s.lastLock : s.lock) + (r.counted === ctx.now ? SHOW : 0)
  // over days, a Knife somebody dropped stays down for at least an hour, so nobody loses it for being at work
  room.due = r.times ? Math.max(ctx.now + (dropped ? HOUR : 20 * MIN), r.times.floor) : ctx.now + (r.kind === 'last' ? s.last : s.floor); nudge(room, ctx)
  if (!end) { if (!dropped) feed(room, ctx, 'tie', { who }); tell(room, 'tie', folks(room, r.up), { who, dropped: dropped || null }) }
  else if (r.kind === 'last') { const all = room.seats.filter((x) => !x.left).map((x) => x.id); if (r.counted) { feed(room, ctx, 'tie', { who }); tell(room, 'tie', all, { who }) } else tell(room, 'last', all, { who }) }
  for (const id of folks(room, who)) if (seatOf(room, id).left) r.tie.taps[id] = 'leave'
}

function floor(room, ctx) {
  const r = cur(room), t = r.tie
  for (const id of folks(room, t.who)) if (!t.taps[id]) t.taps[id] = 'leave'
  // a side grabs it if more of them grabbed it than left it. Everybody sees how many. Nobody sees who.
  const hands = (x) => folks(room, [x]).filter((id) => t.taps[id] === 'grab').length
  if (isSide(t.who[0])) { t.grabs = Object.fromEntries(t.who.map((x) => [x, hands(x)])); t.of = Object.fromEntries(t.who.map((x) => [x, sitting(room, x).length])) }
  const grab = t.who.filter((x) => hands(x) * 2 > folks(room, [x]).length), two = t.who.length === 2
  t.how = grab.length === 1 ? 'one' : two && !grab.length ? 'both' : 'raccoon'
  t.grab = grab; t.at = ctx.now
  // If they both leave it, it's the third one who gets cut. Somebody in an oven mitt can't be, so then it's the raccoon's.
  t.mitt = t.how === 'both' && !!t.third && !options(room).includes(t.third)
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
  feed(room, ctx, 'floor', { who: t.who, grab, how: t.how, third: t.third, ...(t.mitt ? { mitt: 1 } : {}) })
  if (r.kind === 'last') return over(room, ctx, t.how === 'one' ? { how: 'one', who: grab } : t.how === 'both' ? { how: 'both', who: t.who } : { how: 'dead', who: dead(room) })
  if (t.how === 'one') return toKnife(room, grab[0], ctx)
  if (t.how === 'both' && !t.mitt) return cut(room, t.third, { how: 'floor' }, ctx)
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
  r.knife = id; r.chops = {}; room.stage = 'knife'; room.due = until(room, ctx, 'knife'); nudge(room, ctx)
  // whoever might get cut gets to beg first
  room.opens = r.times ? null : ctx.now + SHOW + spans(paceOf(room, ctx.now), crowd(room), !!r.side).beg
  feed(room, ctx, 'knife', { who: id, ...(['cut', 'sides'].includes(r.kind) && !r.tie ? { most: 1 } : {}) })
  tell(room, 'knife', folks(room, [id]), { risk: options(room) })
  tell(room, 'risk', folks(room, options(room)), { who: id, risk: options(room) })
  if (folks(room, [id]).every((x) => seatOf(room, x).left)) toRaccoon(room, ctx)
}

// A side with the Knife decides by most taps. It's done once nobody who's still to tap could change it, or when time's up.
// If they're split, or nobody tapped, they couldn't do it, and the raccoon's got it. Everybody sees the count. Nobody sees who.
function chop(room, ctx, late) {
  const r = cur(room), here = sitting(room, r.knife).filter((id) => !seatOf(room, id).left), ok = [...options(room), 'raccoon'], n = {}
  for (const id of here) { if (!ok.includes(r.chops[id])) delete r.chops[id]; else n[r.chops[id]] = (n[r.chops[id]] || 0) + 1 }
  const left = here.filter((id) => !r.chops[id]).length, [a, b] = Object.entries(n).sort((x, y) => y[1] - x[1])
  if (!late && left && !(a && a[1] - (b ? b[1] : 0) > left)) return
  r.chopped = n
  if (a && (!b || a[1] > b[1]) && a[0] !== 'raccoon') return cut(room, a[0], { how: 'knife', by: r.knife }, ctx)
  if (a && (!b || a[1] > b[1])) { r.handed = r.knife; feed(room, ctx, 'handed', { who: r.knife }) } else { r.unused = r.knife; feed(room, ctx, 'unused', { who: r.knife, split: !!a }) }
  toRaccoon(room, ctx)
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
  // A side that's cut has to cut one of its own. The Knife goes inside, and it's the same thing again, one size down.
  if (isSide(id)) {
    feed(room, ctx, 'cut', { who: id, how: how.how, by: how.by || null, handed: r.handed, unused: r.unused, chance: !!r.chance })
    tell(room, 'tcut', room.seats.filter((s) => !s.left).map((s) => s.id), { who: id, by: how.by || null, how: how.how })
    return begin(room, ctx, id)
  }
  for (const s of room.seats) s.tape = false
  die(room, id, how, ctx)
  feed(room, ctx, 'cut', { who: id, how: how.how, by: how.by || null, handed: r.handed, unused: r.unused, chance: !!r.chance })
  tell(room, 'cut', room.seats.filter((s) => !s.left).map((s) => s.id), { who: id, by: how.by || null, how: how.how })
  room.stage = 'after'; room.opens = null; room.warn = null
  const p = paceOf(room, ctx.now), sp = spans(p, crowd(room), !!r.side)
  room.due = r.times ? Math.max(ctx.now + 20 * MIN, r.times.names) : ctx.now + sp.after + (picking(room) ? sp.slowDead : 0)
}

// The Afterparty picks one name for the cutting board next round, unless it's already decided.
export const picking = (room) => ['pick', 'sides'].includes(whatsNext(room)) && dead(room).length > 0
export const canPick = (room) => living(room).filter((x) => x !== cur(room).pick)

function wrapUp(room, ctx) {
  const r = cur(room), p = paceOf(room, ctx.now)
  if (p === 'days' || !r.cutAt) return
  const s = spans(p, crowd(room), !!r.side), waiting = picking(room) && !settled(room, r.picks, ctx)
  room.due = Math.max(ctx.now + 1.5 * SEC, r.cutAt + s.after + (waiting ? s.slowDead : 0) + (r.more || []).length * MIN)
}

function over(room, ctx, result) {
  room.stage = 'over'; room.result = { ...result, at: ctx.now }; room.due = null; room.opens = null; room.warn = null; room.soon = []; room.doors = room.doors.filter((d) => !d.pretend)
  feed(room, ctx, 'over', result)
  tell(room, 'over', room.seats.filter((s) => !s.left).map((s) => s.id), result)
}

// ---------- time ----------

export const nextAlarm = (room) => (room.hold ? null : [room.due, room.warn, room.soon?.[0]].filter(Boolean).sort((a, b) => a - b)[0] || null)

// Whatever was due by now. Says whether anything was.
export function tick(room, ctx) {
  let did = false
  for (let i = 0; i < 60; i++) {
    if (room.hold || room.stage === 'lobby' || room.stage === 'over') return did
    if (room.soon?.length && ctx.now >= room.soon[0]) { did = true; room.soon.shift(); if (paceOf(room, ctx.now) === 'days') tell(room, 'soon', room.seats.filter((s) => !s.left).map((s) => s.id), {}) }
    if (room.warn && ctx.now >= room.warn) {
      const r = cur(room); room.warn = null; did = true
      tell(room, 'hurry', holdingUp(room), { up: r.up, at: room.stage })
    }
    if (!room.due || ctx.now < room.due) return did
    did = true
    // playing live, and every page is closed: wait for somebody to come back
    if (ctx.online && !ctx.online.size && quick(room, ctx)) { room.hold = { by: null, at: ctx.now }; return did }
    // if the clock slept, catch up one step at a time, at the times things were due
    const at = { ...ctx, now: room.days ? room.due : ctx.now }
    if (room.stage === 'save' && stalled(room, ctx)) room.due = ctx.now + MIN
    else if (room.stage === 'save') count(room, at)
    else if (room.stage === 'floor') floor(room, at)
    else if (room.stage === 'knife' && isSide(cur(room).knife)) chop(room, at, true)
    else if (room.stage === 'knife') { const r = cur(room); r.unused = r.knife; feed(room, at, 'unused', { who: r.knife }); toRaccoon(room, at) }
    else if (room.stage === 'raccoon') raccoon(room, at)
    else if (room.stage === 'after' || room.stage === 'rest') begin(room, at)
    else if (room.stage === 'read') haveRead(room, at)
  }
  return did
}

// ---------- Receipts ----------
// Who each person actually trusted with the Knife, and whether they broke a written "I got your back, twin."

export function facts(room, id) {
  const s = seatOf(room, id), out = []
  for (const r of room.rounds) {
    if (!r.counted || r.kind === 'last' || (s.knows !== 'all' && r.n > s.knows) || !r.saves) continue
    for (const x of room.seats) {
      const saved = r.saves[x.id] || null, told = r.told[x.id] || []
      if (!saved && (x.id === id || !told.length)) continue
      out.push({ id: r.n + ':' + x.id, n: r.n, who: x.id, saved, broke: told.filter((t) => !kept(r, x.id, t)) })
    }
  }
  return out
}
const leakedAlready = (room) => new Set((room.leaks || []).map((l) => l.id))

// Best Receipts first for an Afterparty member considering dropping their one verified Receipt:
// written betrayals against you, written betrayals against anyone, recent rounds, living voters, and proving you trusted the person who stabbed you.
export function receiptList(room, id) {
  const used = leakedAlready(room), latest = cur(room)?.n || room.rounds.length
  const seats = new Map(room.seats.map((s) => [s.id, s]))
  const killer = seats.get(id)?.died?.by || null
  const wasUp = new Set()
  for (const r of room.rounds) if (r.up.includes(id) || r.sat?.[id]) wasUp.add(r.n)
  const scored = []
  for (const f of facts(room, id)) {
    if (used.has(f.id)) continue
    let s
    if (f.who === id) s = killer && f.saved === killer ? 400 + f.n : f.n - 1e5
    else {
      const forMe = f.saved === id || (isSide(f.saved) && room.rounds[f.n - 1]?.sat?.[id] === f.saved)
      s = (f.broke.includes(id) ? 1000 : 0) + (f.broke.length ? 300 + 20 * f.broke.length : 0) + (forMe ? 260 : wasUp.has(f.n) ? 200 : 0) + (f.n === latest ? 120 : 0) - 35 * (latest - f.n) + (seats.get(f.who)?.alive ? 250 : 0)
    }
    scored.push([s, f])
  }
  scored.sort((a, b) => b[0] - a[0])
  return scored.map((x) => x[1])
}
export const lastWordsList = receiptList

// ---------- what people do ----------

const acts = {
  // before
  magnet(room, me, a) { if (room.stage !== 'lobby') nope('late'); const m = Number(a.m); if (!Number.isInteger(m) || m < 0 || m >= MAGNETS) nope('odd'); if (room.seats.some((s) => s.id !== me.id && s.magnet === m)) nope('magnet'); me.magnet = m },
  where(room, me, a, ctx) { if (room.stage !== 'lobby') nope('late'); if (me.id !== room.host) nope('host'); room.apart = !!a.apart; if (!room.apart) room.finale = null },
  finale(room, me, a, ctx) { if (room.stage !== 'lobby') nope('late'); if (me.id !== room.host) nope('host'); const t = Number(a.at); if (!Number.isFinite(t) || t < ctx.now + 12 * HOUR || t > ctx.now + 21 * 24 * HOUR) nope('finale'); room.finale = t },
  stake(room, me, a) { if (room.stage !== 'lobby') nope('late'); room.stake = clean(a.text, 40) || null },
  // in the room with everybody else, or not. Anybody can say so about themselves, any time.
  far(room, me, a, ctx) { me.far = !!a.v; me.ask = false; if (room.stage === 'read' && me.far && room.reader === me.id) nextReader(room, ctx) },
  kick(room, me, a) { if (room.stage !== 'lobby') nope('late'); if (me.id !== room.host) nope('host'); if (a.id === me.id) nope('odd'); if (!seatOf(room, a.id)) nope('odd'); unseat(room, (s) => s.id === a.id); tell(room, 'kicked', [], { who: a.id }) },
  // How many pretend people. They fill empty seats, so you can try it by yourself, or make up the numbers.
  pretend(room, me, a, ctx) {
    if (room.stage !== 'lobby') nope('late'); if (me.id !== room.host) nope('host')
    const n = Number(a.n), those = room.seats.filter((s) => s.pretend)
    if (!Number.isInteger(n) || n < 0 || real(room).length + n > MOST) nope('odd')
    room.seats = [...real(room), ...those.slice(0, n)]
    for (let i = those.length; i < n; i++) sit(room, { name: spareName(room, ctx), pretend: true }, ctx, false)
  },
  go(room, me, a, ctx) { if (room.stage !== 'lobby') nope('late'); if (me.id !== room.host && room.seats.some((s) => s.id === room.host && online(ctx, s.id))) nope('host'); start(room, ctx) },

  // the rules, out loud
  // Or they'd rather try a round first that doesn't count.
  read(room, me, a, ctx) { if (room.stage !== 'read' || me.id !== room.reader) nope('late'); room.trial = !!a.trial && !solo(room); haveRead(room, ctx) },
  pass(room, me, a, ctx) {
    if (room.stage !== 'read' || me.id !== room.reader) nope('late')
    if (near(room).filter((s) => !s.pretend && !room.passed.includes(s.id)).length < 2) nope('onlyyou')
    room.passed.push(me.id); nextReader(room, ctx)
  },

  // talk
  got(room, me, a, ctx) {
    const r = cur(room)
    if (room.stage !== 'save') nope('late')
    // with three sides up, it goes to somebody on another side, and it's about their side
    const to = seatOf(room, a.to)
    if (r.kind === 'sides' ? !to || !to.alive || a.to === me.id || (me.alive && to.side === me.side) : !r.up.includes(a.to) || a.to === me.id) nope('odd')
    if (!mayVote(r, me)) nope(isDeadVote(r) ? 'nosave' : !me.alive ? 'waitflip' : 'theirs')
    quiet(room, me, a.to, ctx)
    const mine = (r.told[me.id] ||= [])
    if (!mine.includes(a.to)) mine.push(a.to)
    post(room, me, { to: a.to, k: 'got', text: a.text, made: a.made }, ctx)
  },
  // The other thing you can put in writing: "I won't cut you." Only somebody who's up can, and only to somebody they could cut.
  // Also free, also not always true.
  deal(room, me, a, ctx) {
    const r = cur(room)
    if (room.stage !== 'save' || r.kind === 'last') nope('late')
    if (r.kind === 'sides') { const to = seatOf(room, a.to); if (!me.alive || !to || !to.alive || to.side === me.side) nope('odd') }
    else {
      if (!r.up.includes(me.id) || a.to === me.id || !seatOf(room, a.to)) nope('odd')
      if (!(r.kind === 'back' ? living(room) : r.up).includes(a.to)) nope('odd')
    }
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
    if (me.alive && isSide(a.who) && a.who === me.side) nope('yourside')
    // before the Flip, living players vote (or the cut side). After the Flip and at the end, the Afterparty votes.
    if (!mayVote(r, me)) nope(isDeadVote(r) ? 'nosave' : !me.alive ? 'waitflip' : 'theirs')
    if (r.glued[me.id] && r.saves[me.id]) nope('glued')
    r.saves[me.id] = a.who
    allIn(room, ctx)
  },
  tap(room, me, a, ctx) {
    const r = cur(room)
    if (room.stage !== 'floor') nope('late')
    const in_ = folks(room, r.tie.who)
    if (!in_.includes(me.id)) nope('odd')
    if (!['grab', 'leave'].includes(a.v)) nope('odd')
    if (ctx.now < room.opens) nope('talk')
    r.tie.taps[me.id] = a.v
    if (in_.every((x) => r.tie.taps[x])) floor(room, ctx)
  },
  cut(room, me, a, ctx) {
    const r = cur(room), ours = room.stage === 'knife' && isSide(r.knife) && me.alive && me.side === r.knife
    if (room.stage !== 'knife' || (r.knife !== me.id && !ours)) nope('late')
    if (!options(room).includes(a.who)) nope('odd')
    if (r.aside && ctx.now < r.aside.until) nope('pantryCut')
    if (room.opens && ctx.now < room.opens) nope('beg')
    // your side's got it: that's your tap, and you can change it until the side's decided
    if (ours) { r.chops[me.id] = a.who; return chop(room, ctx) }
    cut(room, a.who, { how: 'knife', by: me.id }, ctx)
  },
  hand(room, me, a, ctx) {
    const r = cur(room), ours = room.stage === 'knife' && isSide(r.knife) && me.alive && me.side === r.knife
    if (room.stage !== 'knife' || (r.knife !== me.id && !ours)) nope('late')
    if (r.aside && ctx.now < r.aside.until) nope('pantryCut')
    if (room.opens && ctx.now < room.opens) nope('beg')
    if (ours) { r.chops[me.id] = 'raccoon'; return chop(room, ctx) }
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
    // With two left there's nobody to cut, so it's only the ones that work on the dead while they pick, and tape. That works on anybody.
    const last = r?.kind === 'last' && st === 'save' && LATE.includes(f.k)
    if (!r || !(last || ['cut', 'back', 'sides'].includes(r.kind)) || !['save', 'knife', 'floor', 'raccoon', 'after'].includes(st)) nope('notnow')
    const k = f.k, holder = st === 'knife' && r.knife !== 'raccoon' ? r.knife : null, sided = r.kind === 'sides'
    // butter's always for whoever's holding the Knife, so there's nobody to choose
    const to = k === 'butter' ? holder : a.to, t = to && !isSide(to) ? seatOf(room, to) : null
    if ((k === 'butter' || k === 'pantry') && !holder) nope('noknife')
    // A favor works on whatever's up. With three sides up, the oven mitt goes on a side, and the butter on a side's fingers.
    if (isSide(to) ? !(sided && (k === 'mitt' || k === 'butter')) : !t || t.left) nope('odd')
    if (to === me.id || (isSide(to) && to === me.side)) nope('selfish')
    if (last && k !== 'tape' && t.alive) nope('odd') // the other one hasn't got a vote to do anything to
    if (k === 'mitt') {
      if (sided ? !isSide(to) || to === r.knife : st === 'after' || !t.alive || to === r.knife || (r.kind === 'cut' && !r.up.includes(to))) nope('nomitt')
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
      if (!mayVote(r, t)) nope('odd')
      if (r.glued[to]) nope('twice')
      r.glued[to] = true
    } else if (k === 'pantry') {
      if (to === holder || (isSide(holder) && t.alive && t.side === holder)) nope('noknife')
      // The next twenty seconds are theirs, and the Knife can't move till they're out. Over days it's an hour, if there's an hour left.
      // Keep the pantry timer separate from room.opens so the begging clock never gets reset or tangled up with it.
      const until = r.times ? Math.min(room.due - MIN, ctx.now + HOUR) : ctx.now + 20 * SEC
      if (until <= ctx.now) nope('notnow')
      r.aside = { who: to, with: holder, until, by: me.id }
      if (!r.times && room.due < until + 25 * SEC) room.due = until + 25 * SEC
    } else if (k === 'butter') {
      if (!['cut', 'sides', 'back'].includes(r.kind)) nope('notnow')
    } else if (k === 'tape') {
      if (t.tape) nope('twice')
      t.tape = true
    }
    f.used = { n: r.n, to, at: ctx.now }
    r.favors.push({ by: me.id, k, to, at: ctx.now })
    const butterBack = k === 'butter' && r.kind === 'back'
    feed(room, ctx, 'favor', { who: me.id, f: k, to, ...(butterBack ? { back: 1 } : {}) })
    tell(room, 'favor', room.seats.filter((s) => !s.left && s.id !== me.id).map((s) => s.id), { by: me.id, f: k, to, ...(butterBack ? { back: 1 } : {}) })
    // they drop it: on a normal round it hits the floor between the other two; on Wrong Trash Can, the raccoon grabs it.
    if (k === 'butter') {
      r.knife = null; r.aside = null
      if (butterBack) { r.dropped = holder; toRaccoon(room, ctx) }
      else toFloor(room, r.up.filter((x) => x !== holder), ctx, holder)
    }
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
  // The Afterparty's nuclear option: drop one verified Receipt onto every phone, any time (unless duct-taped).
  leak(room, me, a, ctx) {
    const r = cur(room)
    if (!r || !['save', 'knife', 'floor', 'raccoon', 'after'].includes(room.stage)) nope('late')
    if (me.alive) nope('alive')
    if (me.receiptUsed) nope('once')
    if (me.tape) nope('tape')
    const f = receiptList(room, me.id).find((x) => x.id === a.fact)
    if (!f) nope('odd')
    const item = { id: f.id, n: f.n, who: f.who, saved: f.saved, broke: f.broke, by: me.id, at: ctx.now, round: r.n }
    room.leaks.push(item)
    me.receiptUsed = true
    feed(room, ctx, 'leak', { who: me.id, leak: item })
    tell(room, 'leak', room.seats.filter((s) => !s.left && s.id !== me.id).map((s) => s.id), { by: me.id, leak: item })
  },
  // not done yelling: a minute more before the next three names, once each
  more(room, me, a, ctx) {
    const r = cur(room)
    if (room.stage !== 'after' || room.duel || !quick(room, ctx)) nope('late')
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
  unhold(room, me, a, ctx) { if (!room.hold) return; const d = ctx.now - room.hold.at; room.hold = null; for (const k of ['due', 'opens', 'warn']) if (room[k]) room[k] += d; const r = cur(room); if (r?.aside) r.aside.until += d },
  bye(room, me, a, ctx) {
    if (solo(room)) toLobby(room) // there's nobody left to play it
    if (room.stage === 'lobby') return unseat(room, (s) => s === me)
    if (room.stage === 'over') { me.left = true; return }
    if (room.stage === 'read') { // nothing's happened yet, so it's as if they never sat down
      unseat(room, (s) => s === me)
      if (room.seats.length < 3) return toLobby(room)
      dealSides(room, ctx)
      if (room.reader === me.id) nextReader(room, ctx)
      return
    }
    me.left = true
    const r = cur(room)
    if (room.duel) return over(room, ctx, { how: 'alone', who: r.up.filter((x) => x !== me.id) })
    // one of the last two goes home while the dead are still making up their minds
    if (r.kind === 'last' && room.stage === 'save' && me.alive) { die(room, me.id, { how: 'bye' }, ctx); feed(room, ctx, 'bye', { who: me.id }); return over(room, ctx, { how: 'alone', who: living(room) }) }
    if (room.stage === 'knife' && r.knife === me.id) return toRaccoon(room, ctx)
    if (room.stage === 'knife' && isSide(r.knife) && me.side === r.knife && me.alive) return chop(room, ctx)
    if (room.stage === 'floor' && folks(room, r.tie.who).includes(me.id) && !r.tie.taps[me.id]) { r.tie.taps[me.id] = 'leave'; if (folks(room, r.tie.who).every((x) => r.tie.taps[x])) floor(room, ctx) }
    if (room.stage === 'save') allIn(room, ctx)
    if (room.stage === 'after') wrapUp(room, ctx)
  },
  wave(room, me) { me.left = false; me.missed = 0 }, // came back after saying bye, or after wandering off
  again(room, me, a, ctx) {
    if (room.stage !== 'over') nope('late')
    me.again = true
    const here = real(room).filter((s) => !s.left && online(ctx, s.id))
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
  // somebody real, and everybody else in here is pretend: that's the end of practicing
  if (room.duel || room.stage === 'over' || (!d.pretend && solo(room))) toLobby(room)
  if (room.stage === 'lobby') return void join(room, d, ctx)
  // still typing their name when somebody tapped Start: nobody's been counted yet, so they're in
  const r = cur(room)
  if (!r || (r.n === 1 && ['cut', 'sides'].includes(r.kind) && !r.counted)) {
    const s = sit(room, d, ctx, false); room.trash.push(d.id)
    if (room.sides) { s.side = SIDES.map((x) => [sitting(room, x).length, x]).sort((a, b) => a[0] - b[0])[0][1]; if (r?.sat) r.sat[s.id] = s.side }
    return feed(room, ctx, 'joined', { who: d.id })
  }
  sit(room, d, ctx, true)
  feed(room, ctx, 'late', { who: d.id }); tell(room, 'late', [d.id], {})
}

function toLobby(room) {
  Object.assign(room, { stage: 'lobby', due: null, opens: null, warn: null, hold: null, duel: null, reader: null, days: false, finale: null, soon: [], sides: 0, trial: false, startCount: 0, flipped: false, flipRound: null, leaks: [], doors: room.doors.filter((d) => !d.pretend) })
  unseat(room, (s) => s.left || (s.pretend && s.late))
  for (const s of room.seats) Object.assign(s, { alive: true, died: null, late: false, again: false, missed: 0, side: null, receiptUsed: false }, room.apart ? { far: null, ask: false } : {})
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
  for (const r of room.rounds) if (r.counted && r.n <= upTo) for (const t of r.told[id] || []) { said++; if (kept(r, id, t)) meant++ }
  return { said, meant }
}

export function mailFor(room, id, from = 0) {
  const me = seatOf(room, id)
  return room.mail.slice(Math.max(0, from)).filter((m) => m.from === id || m.to === id || m.to === 'all' || (m.to === 'dead' && me && !me.alive))
}

const openRound = (r) => ({ n: r.n, kind: r.kind, flipped: !!r.flipped, lost: r.lost, sigh: !!r.sigh, up: r.up, pick: r.pick, tally: r.tally, lead: r.lead || null, knife: r.knife, handed: r.handed, unused: r.unused, dropped: r.dropped || null, chance: !!r.chance, cut: r.cut, by: r.by, how: r.how, words: r.words, more: r.more || [],
  // with sides on the floor, everybody sees how many of each grabbed it, and nobody sees who
  tie: r.tie && { who: r.tie.who, third: r.tie.third, how: r.tie.how, taps: r.tie.how && !isSide(r.tie.who[0]) ? r.tie.taps : null, grab: r.tie.how ? r.tie.grab : null, grabs: r.tie.how ? r.tie.grabs || null : null, of: r.tie.how ? r.tie.of || null : null, mitt: !!r.tie.mitt, i: r.tie.i || 1, dropped: r.tie.dropped || null },
  // side: the one this round is inside of. sat: who was on which side. chopped: how the side with the Knife split.
  side: r.side || null, outer: r.outer || null, sat: r.sat || null, chopped: r.chopped || null,
  // favors are done in front of everybody: who's in a mitt, whose magnet is glued down where everybody can see it, who's in the pantry
  mitts: r.mitts || [], glued: Object.fromEntries(Object.keys(r.glued || {}).map((id) => [id, r.saves[id] || null])), aside: r.aside || null, favors: r.favors || [], twice: r.counted ? r.twice || null : null })
const truth = (r) => ({ n: r.n, kind: r.kind, up: r.up, knife: r.knife, cut: r.cut, saves: r.saves, told: r.told, dealt: r.deals, orders: r.stageDone || r.cut ? r.orders : undefined, sat: r.sat || undefined, side: r.side || undefined, chops: r.chopped ? r.chops : undefined, taps: r.tie?.how && isSide(r.tie.who[0]) ? r.tie.taps : undefined })

export function view(room, id, ctx) {
  const me = seatOf(room, id), r = cur(room), on = living(room), pace = paceOf(room, ctx.now), st = room.stage
  const canDropStage = !me.alive && !me.receiptUsed && !me.tape && ['save', 'knife', 'floor', 'raccoon', 'after'].includes(st)
  const receipts = canDropStage ? receiptList(room, id).slice(0, 60) : null
  const canLeak = !!(receipts && receipts.length)
  const v = {
    code: room.code, now: ctx.now, stage: st, game: room.game, you: { id: me.id, name: me.name, alive: me.alive, late: me.late, host: room.host === id, back: me.back || null, died: me.died, again: me.again, light: !!me.light, side: me.side || null, far: isFar(room, me), ask: me.ask && pace !== 'days' && !(st === 'lobby' && room.apart), receiptUsed: !!me.receiptUsed, canLeak },
    apart: room.apart, days: room.days, trial: !!room.trial, pace, tz: room.tz, finale: room.finale, stake: room.stake, due: room.due, opens: room.opens, hold: room.hold, living: on.length,
    flipped: !!room.flipped, flipPoint: flipPoint(room), flipRound: room.flipRound, leaks: room.leaks || [],
    people: room.seats.map((s) => ({ id: s.id, name: s.name, magnet: s.magnet, alive: s.alive, died: s.died, late: s.late, back: s.back || null, left: s.left, away: st !== 'lobby' && s.missed >= 2, trash: s.alive && room.trash.includes(s.id), here: online(ctx, s.id), far: isFar(room, s), host: s.id === room.host, pretend: !!s.pretend, favor: s.favor ? { k: s.favor.k, used: !!s.favor.used, lost: !!s.favor.lost } : null, tape: !!s.tape, extra: s.extra || 0, side: s.side || null })),
    doors: room.doors.map((d) => ({ id: d.id, name: d.name, ends: !d.pretend && solo(room) })), claims: room.claims.map((c) => ({ id: c.id, seat: c.seat, by: c.by || null, yes: c.yes.length, need: claimNeeds(room, c), mine: c.yes.includes(id) })),
    feed: room.feed, rounds: room.rounds.filter((x) => x.counted || x.tie?.how || x === r).map(openRound), round: r ? openRound(r) : null, backDone: !!room.back, duel: room.duel, result: room.result, sides: !!room.sides,
  }
  if (st === 'read') { v.reader = room.reader; v.fresh = room.game > 1 ? room.seats.filter((s) => !s.heard).map((s) => s.id) : [] }
  if (!r || st === 'lobby') return v
  const mine = { save: r.saves[id] || null, told: r.told[id] || [], tap: r.tie?.taps[id] || null, order: r.orders[id] || null, pick: r.picks[id] || null, deals: r.deals[id] || {}, chop: r.chops?.[id] || null }
  v.mine = mine
  // how many of a side have tapped, never what
  if (st === 'knife' && isSide(r.knife)) v.tapped = { [r.knife]: sitting(room, r.knife).filter((x) => r.chops[x]).length }
  if (st === 'floor' && isSide(r.tie.who[0])) v.tapped = Object.fromEntries(r.tie.who.map((x) => [x, sitting(room, x).filter((y) => r.tie.taps[y]).length]))
  if (st === 'save') {
    v.waiting = isDeadVote(r) ? asked(room, ctx).filter((x) => !r.saves[x]) : room.seats.filter((s) => !r.saves[s.id] && !s.left && s.alive && mayVote(r, s)).map((s) => s.id)
    // Two left. What's between you and each of the people picking, or what each of the two did to you. The dead can see everything anyway, and the last two know what they did.
    if (r.kind === 'last') v.past = Object.fromEntries((me.alive ? voters(room) : r.up).map((x) => [x, me.alive ? between(room, id, x) : between(room, x, id)]))
    v.closing = v.waiting.length === 0
    if (room.days && !r.times && room.rounds[r.n - 2]?.times) v.tonight = true // the first live round of the last night
  }
  // everybody who was up finds out how many people meant it, and not who
  const heard = (x) => { const who = room.seats.filter((s) => (x.told[s.id] || []).includes(id)).map((s) => s.id); return { said: who, meant: who.filter((y) => kept(x, y, id)).length } }
  if (r.counted && (r.up.includes(id) || r.sat?.[id])) v.gotYou = heard(r)
  v.heard = Object.fromEntries(room.rounds.filter((x) => x.counted && (x.up.includes(id) || x.sat?.[id])).map((x) => [x.n, heard(x)]))
  // what the people who are up have promised you about the Knife
  v.offers = Object.fromEntries(Object.entries(r.deals).filter(([, d]) => d[id]).map(([x, d]) => [x, d[id]]))
  // v.risk is who the Knife's pointing at. v.can is who can really be cut: somebody in a mitt can't.
  if (st === 'knife' || st === 'raccoon') { v.risk = atRisk(room); v.can = options(room) }
  if (st === 'floor' && ['cut', 'sides'].includes(r.kind)) v.can = options(room)
  // What the flashlight showed you, in the rounds you got to look at: who everybody trusted with the Knife, and, when it was sides,
  // who on a side tapped what. That's the one thing nobody alive can see any other way.
  if (me.alive && me.lit?.length) v.lit = room.rounds.filter((x) => x.counted && me.lit.includes(x.n)).map((x) => ({ n: x.n, up: x.up, cut: x.cut, did: x.saves, ...(x.sat ? { sat: x.sat } : {}), ...(x.chopped ? { tapped: x.chops } : {}), ...(x.tie?.how && isSide(x.tie.who[0]) ? { hands: x.tie.taps } : {}) }))
  if (st === 'after' && !room.duel) { v.next = whatsNext(room); v.push = !!room.sides && on.length < SPLIT; v.picking = picking(room); if (!me.alive && v.picking) v.canPick = canPick(room) }
  if (st === 'after' && room.duel) v.ready = Object.keys(r.picks)
  if (receipts) v.receipts = receipts
  // the Afterparty knows what everybody really did, and so does somebody who came back from the dead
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
  const cuts = {}; for (const r of room.rounds) if (r.by && !isSide(r.by)) cuts[r.by] = (cuts[r.by] || 0) + 1
  const most = Math.max(0, ...Object.values(cuts)), knife = Object.keys(cuts).filter((x) => cuts[x] === most)
  const liar = t.slice().sort((a, b) => b.broke - a.broke)[0]
  return {
    anySaid: t.some((x) => x.said > 0),
    leaks: (room.leaks || []).length,
    liar: liar && liar.broke >= 3 ? liar : null,
    honest: t.filter((x) => x.said >= 2 && !x.broke).map((x) => x.id).slice(0, 3),
    quiet: room.rounds.length > 1 && !room.duel && t.some((x) => x.said > 0) ? t.filter((x) => !x.said && !seatOf(room, x.id).late && !seatOf(room, x.id).left).map((x) => x.id).slice(0, 3) : [],
    knife: most > 1 && knife.length <= 3 ? { who: knife, n: most } : null, raccoon: room.rounds.filter((r) => r.how === 'raccoon').length,
    // whoever got cut, or got to the end, with a favor they never did anybody
    grave: room.seats.filter((s) => s.favor && !s.favor.used && !s.late).map((s) => ({ id: s.id, k: s.favor.k })).slice(0, 4),
    ...crushes(room),
  }
}
// Who saved somebody every single time they were up, wrong trash can and all, and who got lied to the most. Anybody who got cut for it goes first,
// then whoever had a whole gang doing it, then somebody who did it for a person who didn't always do it back.
function crushes(room) {
  const c = room.rounds.filter((r) => r.counted && ['cut', 'back'].includes(r.kind)), all = [], lied = {}
  for (const a of room.seats) for (const b of room.seats) {
    if (a.id === b.id) continue
    const up = c.filter((r) => r.up.includes(b.id) && r.saves[a.id])
    if (up.length >= 2 && up.every((r) => r.saves[a.id] === b.id)) all.push({ id: a.id, to: b.id, n: up.length, cut: room.rounds.some((r) => r.cut === a.id && r.by === b.id) })
  }
  for (const r of room.rounds) if (r.counted) for (const [from, to] of Object.entries(r.told)) for (const x of to) if (!kept(r, from, x)) lied[x] = (lied[x] || 0) + 1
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
