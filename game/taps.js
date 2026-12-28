// What your phone says while it's in your pocket: what just happened, and what to do about it.
// It's going to be on a lock screen, so if you're in the room with everybody it never says what somebody wrote.
import * as W from './words.js'
import { seatOf, now3, options, paceOf, isFar, isSide, folks, mayVote } from './rules.js'
import { dayTime, clockIn, nextAt, SEC, MIN, HOUR, DAY } from './clock.js'

const TURN = ['names', 'wrong', 'flip', 'hurry', 'tie', 'last', 'knife', 'risk', 'raccoon', 'tcut'] // things you can still do something about in the morning

export function tapFor(room, id, e, now) {
  const me = seatOf(room, id), r = now3(room), p = paceOf(room, now), long = p === 'days' || p === 'slow', far = me && (p === 'days' || isFar(room, me))
  if (!me || me.left) return null
  // right there in the room, playing fast: only when it's about you or a big table-wide shock. Gone quiet for days: only the big things.
  if (!long && !far && !e.tonight && !['tie', 'last', 'knife', 'risk', 'raccoon', 'moved', 'flip', 'leak'].includes(e.k) && !(e.k === 'tcut' && me.alive && e.who === me.side)) return null
  if (me.missed >= 4 && !['mail', 'claim', 'soon', 'sooner', 'last', 'over'].includes(e.k)) return null
  // a side's name is its name. Mine is whatever's me, or the side I'm sitting at.
  const name = (x) => W.SIDE[x] || seatOf(room, x)?.name || 'Someone', N = (x, cap) => (x === id ? (cap ? 'You' : 'you') : name(x)), mine = (x) => x === id || (me.alive && x === me.side), others = (l) => l.filter((x) => !mine(x)).map(name), at = (t) => dayTime(t, now, me.tz)
  const when = long && room.due ? at(room.due) : null, T = !!r && (r.kind === 'sides')
  // by the time a tap goes out, the round can have moved on. Then there's nothing left to say about it.
  if ((e.k === 'tie' && !r?.tie) || (e.k === 'last' && r?.kind !== 'last')) return null
  if (['knife', 'risk'].includes(e.k) && (!r?.knife || r.knife === 'raccoon')) return null
  const say = {
    flip: () => W.push.flip(),
    leak: () => (e.leak ? W.push.leak(name(e.by), W.fact(e.leak, N), e.leak.who === id) : null),
    names: () => (e.tonight ? W.push.tonight(r.up.includes(id)) : T ? W.push.sides(others(r.up), when) : W.push.names(r.up.includes(id), others(r.up), when, !!r.flipped)),
    tcut: () => { const o = room.rounds[r.outer - 1]; return o ? W.push.tcut(o.how === 'knife' ? W.sides.cut.knife(name(o.by), name(o.cut)) : o.how === 'floor' ? W.sides.cut.floor(name(o.cut), false) : W.sides.cut.raccoon(name(o.cut), o.chance), mine(o.cut)) : null },
    moved: () => W.push.moved(name(e.to)),
    wrong: () => W.push.wrong(r.up.includes(id), others(r.up)),
    hurry: () => (e.at === 'floor' ? W.push.hurryFloor(others(r.tie.who), when) : e.at === 'knife' ? W.push.hurryKnife(options(room).map(name), when) : W.push.hurry(when)),
    tie: () => (r.kind === 'last' && me.id !== r.up[0] && me.id !== r.up[1] ? W.push.lastTie(r.tie.who.map(name)) : T ? (r.tie.who.some(mine) ? W.push.tieT(others(r.tie.who), when, e.dropped && name(e.dropped)) : options(room).includes(me.side) ? W.push.thirdT(r.tie.who.map(name)) : null) : r.tie.who.includes(id) ? W.push.tie(others(r.tie.who), when, e.dropped && name(e.dropped)) : options(room).includes(id) ? W.push.third(r.tie.who.map(name)) : null),
    favor: () => W.push.favor(W.favor.did(e.f, N(e.by, true), N(e.to), e.f === 'pantry' && r.aside ? (r.aside.with === e.by ? N(e.by, true) : N(r.aside.with)) : null), W.favor.then(e.f, N(e.to), r?.kind === 'last', !!r?.times, !!e.back)),
    shine: () => W.push.shine(W.favor.light.saw(name(e.who), e.round)),
    last: () => W.push.last(r.up.map(name), r.up.includes(id) && others(r.up)[0], !!r.tie),
    back: () => W.push.back(name(e.who), e.who === id),
    knife: () => (r.kind === 'back' ? W.push.back(me.name, true) : T ? W.push.knifeT(options(room).map(name), when, !!r.tie) : W.push.knife(options(room).map(name), when, !!r.tie)),
    risk: () => (T ? W.push.riskT(name(r.knife), others(options(room)), !!r.tie) : W.push.risk(name(r.knife), others(options(room)), !!r.tie)),
    raccoon: () => W.push.raccoon(when),
    cut: () => (r.cut && !isSide(r.cut) ? W.push.cut(W.cutLine(r, id, name, N), r.cut === id, name(r.cut)) : null),
    over: () => W.push.over(W.winLine(room.result, false, N, id)),
    soon: () => W.push.soon(at(room.finale)), sooner: () => W.push.sooner(at(room.finale)),
    late: () => W.push.late, door: () => W.push.door(e.name), claim: () => W.push.claim(e.name, e.seat === id),
    mail: () => {
      const m = room.mail[e.m]; if (!m) return null
      // the Afterparty talks all day. Only somebody living writing to them is news.
      if (m.to === 'dead') return seatOf(room, m.from)?.alive ? W.push.lid(name(m.from), m.text) : null
      return far ? W.push.mail(name(m.from), (m.k === 'got' ? 'I got your back, twin. ' : '') + m.text) : W.push.note(name(m.from))
    },
  }[e.k]?.()
  if (!say) return null
  const left = room.due ? room.due - now : 0
  return { title: say[0], body: say[1], tag: e.k === 'mail' ? 'mail ' + (room.mail[e.m].to === 'dead' ? 'lid ' : '') + room.mail[e.m].from : ['door', 'claim', 'late'].includes(e.k) ? 'door' : ['soon', 'sooner'].includes(e.k) ? 'soon' : 'game', turn: TURN.includes(e.k), ttl: Math.round(Math.min(DAY, Math.max(MIN, TURN.includes(e.k) && left ? left : 12 * HOUR)) / SEC) }
}

// Nobody's phone goes off in the middle of their night. Unless it's the last night, and then it's their own fault.
export const asleep = (room, s, now) => { if (paceOf(room, now) !== 'days') return false; const { h } = clockIn(s.tz, now); return h % 24 >= 22 || h < 8 }
// What somebody still has to do, for when they wake up.
export function todo(room, id) {
  const r = now3(room), s = seatOf(room, id), st = room.stage
  if (!r || !s || s.left) return null
  if (st === 'save' && r.kind === 'last') return s.alive || r.saves[id] ? null : { k: 'last' }
  if (st === 'save') return r.saves[id] || !mayVote(r, s) ? null : { k: r.kind === 'back' ? 'wrong' : 'names' }
  if (st === 'floor') return folks(room, r.tie.who).includes(id) && !r.tie.taps[id] ? { k: r.kind === 'last' ? 'last' : 'tie' } : null
  if (st === 'knife') return isSide(r.knife) ? (folks(room, [r.knife]).includes(id) ? (r.chops[id] ? null : { k: 'knife' }) : folks(room, options(room)).includes(id) ? { k: 'risk' } : null) : r.knife === id ? { k: 'knife' } : options(room).includes(id) ? { k: 'risk' } : null
  return st === 'raccoon' && !s.alive && !r.orders[id] ? { k: 'raccoon' } : null
}

// Everything that just happened, for everybody whose page is closed: one line about the game,
// and one for each person who wrote to them. Whoever's asleep and has something to do hears about it at 8.
export function taps(room, out, here, now, mornings) {
  const by = {}
  for (const e of out) for (const id of e.to || []) {
    const s = seatOf(room, id); if (here.has(id) || s?.pretend) continue
    const n = tapFor(room, id, e, now); if (!n) continue
    if (asleep(room, s, now)) { if (n.turn) mornings[id] = nextAt(s.tz, now, 8); continue }
    ;(by[id] ||= {})[n.tag] = n
  }
  return by
}
