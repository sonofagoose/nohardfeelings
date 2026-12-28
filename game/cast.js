// Everybody pretend at one table. Whoever runs the room calls turns() every second or so and passes on what comes back.
// What one of them thinks is in pretend.js, what practice wants from them is in practice.js, and the rules don't know any of it.
import { act, arrive, view, mailFor, tick, soon, holdingUp, seatOf, now3, real, solo, paceOf, spareName, Nope } from './rules.js'
import { PEOPLE } from './people.js'
import { think } from './pretend.js'
import { cues, deal, someoneLate, tickOff } from './practice.js'
import { SEC, MIN, HOUR, SHOW } from './clock.js'

// minds: what each of them is like, what they think of everybody and what they remember, from the start of a game to the end. used: what's been said lately. busy: when whoever's talking will be done.
// shown and wish: what you've seen in practice, and what you asked to see.
export const newCast = () => ({ minds: {}, used: [], busy: 0, since: 0, place: '', game: 0, shown: [], wish: null, knocked: 0 })
const about = (room) => room.seats.some((s) => s.pretend && !s.left) && !room.hold && !['lobby', 'read', 'rest', 'over'].includes(room.stage)
export const live = (room, now) => !['slow', 'days'].includes(paceOf(room, now))
// Anything you'd look up for. It's also where "Skip ahead" stops.
const place = (room) => { const r = now3(room); return [room.game, room.stage, room.rounds.length, r?.favors.length, r?.tie?.i, (room.leaks || []).length, room.flipped ? 1 : 0, room.doors.length].join() }
// Nobody talks over the raccoon while he's counting, or while everybody's watching what happened on the floor.
const watching = (room, now) => { const r = now3(room); return now < Math.max(r.counted || 0, r.tie?.at || 0, r.side ? r.at : 0) + SHOW }

function mind(cast, s) {
  if (cast.minds[s.id]) return cast.minds[s.id]
  const [, lie, soft, grab, talk] = PEOPLE.find((p) => p[0] === s.name) || PEOPLE[0]
  return (cast.minds[s.id] = { lie, soft, grab, talk, next: 0, like: {}, read: 0, seen: 0, lit: [], owe: null, round: null })
}

// After anything happens at all, before the phones hear about it.
export function catchUp(room, cast) {
  const fresh = cast.game !== room.game
  if (fresh) Object.assign(cast, { game: room.game, minds: {}, busy: 0, since: 0, place: '' })
  if (!solo(room)) return
  if (fresh) deal(room, cast)
  tickOff(room, cast)
}

// Everybody pretend whose turn it is to look at their phone looks at it, and does one thing. away: seats that somebody real is playing for the moment.
export function turns(room, cast, ctx, { away, hurry } = {}) {
  const out = { did: false }, now = ctx.now; if (!about(room)) return out
  const at = place(room), alone = solo(room), here = live(room, now)
  if (cast.place !== at) { cast.place = at; cast.since = now }
  const go = (id, x, when = now) => { try { act(room, id, x, { ...ctx, now: when }); return (out.did = true) } catch (e) { if (!(e instanceof Nope)) throw e } }
  let plan = alone ? cues(room, cast, ctx, hurry) : {}
  // The raccoon's about to count, so in practice everybody's magnet has to be where it's supposed to be.
  if (alone && room.stage === 'save' && (hurry || now > room.due - 1.5 * SEC)) for (const id in plan) if (plan[id].save && now3(room).saves[id] !== plan[id].save && !away?.has(id)) go(id, { t: 'save', who: plan[id].save }, Math.min(now, room.due - 1))
  if (alone && someoneLate(room, cast, ctx)) { cast.knocked = room.game; arrive(room, { name: spareName(room, ctx) }, ctx, true); out.did = true }
  for (const s of room.seats.slice()) {
    if (!about(room)) break
    if (!s.pretend || s.left || away?.has(s.id)) continue
    const b = mind(cast, s); if (!hurry && now < b.next) continue
    b.next = now + (here ? 700 + ctx.rnd() * (alone ? 1400 : 2600) : paceOf(room, now) === 'slow' ? (15 + ctx.rnd() * 40) * SEC : (8 + ctx.rnd() * 25) * MIN)
    if (alone && place(room) !== at) plan = cues(room, cast, ctx, hurry)
    const x = think(view(room, s.id, ctx), mailFor(room, s.id), b, { rnd: ctx.rnd, free: !here || (now > cast.busy && !watching(room, now)), lull: now > cast.busy + (here ? 8 * SEC : 2 * HOUR), used: cast.used, cue: plan[s.id] })
    if (!x) continue
    if (x.do) go(s.id, x.do)
    if ('over' in x) out.over = x.over
    if (x.say) {
      cast.busy = now + 1600 + x.say.length * 42; const heard = cast.minds[x.to]; if (heard) heard.like[s.id] = (heard.like[s.id] ?? 0) + (x.got ? 0.35 : 0.05)
      out.aloud = { by: s.id, to: x.to === 'all' || (x.to === 'dead' && !s.alive) ? null : x.to, text: x.say, dead: !s.alive }
    }
  }
  // Practice can want a few of them to leave it blank at the end, and nobody should have to sit there waiting for that.
  if (alone && room.stage === 'save' && holdingUp(room).every((id) => plan[id]?.save === null)) soon(room, Math.max(now + 3 * SEC, now3(room).at + 20 * SEC))
  cast.used.splice(0, cast.used.length - 30)
  return out
}

// When the next one of them picks up their phone.
export const nextLook = (room, cast, now) => (about(room) ? Math.max(now + 900, Math.min(...room.seats.filter((s) => s.pretend && !s.left).map((s) => cast.minds[s.id]?.next || 0))) : Infinity)

// On to the next thing that happens, with everybody pretend living through the time in between. Says how much time went by.
export function skipAhead(room, cast, ctx, away) {
  const was = place(room), t = room.hold ? null : room.due, step = Math.max(900, (t - ctx.now) / 40)
  let gone = 0
  for (let i = 0; t && i < 60 && place(room) === was; i++) { turns(room, cast, { ...ctx, now: ctx.now + gone }, { away, hurry: true }); if (place(room) !== was) break; gone += step; tick(room, { ...ctx, now: ctx.now + gone }) }
  for (const s of real(room)) s.missed = 0 // skipping isn't the same as wandering off
  return gone
}
