// A picture of every screen, without playing a whole game to get to it.
//   node tests/look.mjs folder [part of a name, or several with | between them]
// All of them takes a few minutes, so do it in parts, side by side: PART=1/4, PART=2/4 and so on.
import { mkdirSync, mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import * as G from '../game/rules.js'
import * as W from '../game/words.js'
import { SEC, MIN, HOUR } from '../game/clock.js'
import { forPhone } from '../game/practice.js'
import { table, maybe, dice, pick, practice } from './table.js'
import { onePhone } from './page.mjs'

const NAMES = ['Ren', 'Tasha', 'Theo', 'Wes', 'Priya', 'Kelsey', 'Dom', 'Odell', 'Gloria', 'Hollis', 'Mina', 'Bea', 'Ray', 'Simone', 'Greg', 'Imani', 'Fern', 'Sam', 'Lorna', 'Christopher J']
// Play at random until something's true, then stop the clock.
function until(n, when, opt = {}) {
  for (let seed = opt.seed || 1; seed < 900; seed++) {
    const t = table(n, { ...opt, seed }), rnd = dice(seed * 31 + n); t.room.seats.forEach((s, i) => (s.name = NAMES[i]))
    const names = (id) => t.room.seats.find((s) => s.id === id)?.name
    if (opt.lobby) return t
    t.go()
    for (let i = 0; i < 2600 && t.room.stage !== 'over'; i++) {
      const who = when(t.room, t); if (who) return { ...t, who: who === true ? t.ids[0] : who }
      const id = pick(rnd, t.ids), v = G.view(t.room, id, t.ctx), a = maybe(v, rnd)
      if (a?.t === 'got') a.text = ''
      if (a?.t === 'note') a.text = pick(rnd, ['cut the other one', 'who are you really saving?', 'I owe you one', 'don’t tell them I said this', 'put it in writing'])
      if (v.stage === 'save' && v.round.up.includes(id) && rnd() < 0.2) { try { t.act(id, { t: 'deal', to: pick(rnd, v.round.up.filter((x) => x !== id)), text: W.notes.spare }) } catch {} }
      if (a) { try { t.act(id, a) } catch (e) { if (!(e instanceof G.Nope)) throw e } }
      if (rnd() < 0.6) t.later(rnd() * { days: 50 * MIN, slow: 2 * MIN }[G.paceOf(t.room, t.ctx.now)] || rnd() * 5 * SEC)
    }
    const who = when(t.room, t); if (who) return { ...t, who: who === true ? t.ids[0] : who }
  }
  throw new Error('never happened')
}
const r = (room) => G.now3(room), not = (room, l, f = () => true) => room.seats.find((s) => !l.includes(s.id) && f(s))?.id
const at = (stage, f = () => true) => (room, t) => room.stage === stage && f(r(room), room, t)
const all = ['count', 'floor', 'wrong', 'deal', 'tcut']
const S = (x) => x.kind === 'sides', on = (room, s) => G.sitting(room, s)
const P = (room, f = () => true) => room.seats.find((s) => !s.alive && !s.left && f(s))?.id
// for the favor pictures: hand somebody a particular favor, and find somebody alive who isn't in the middle of it
const give = (t, id, k) => { G.seatOf(t.room, id).favor = { k, used: null, lost: false } }
const other = (t, but = []) => t.room.seats.find((s) => s.alive && s.id !== t.who && !but.includes(s.id)).id
// Two of them tied and both left it, but the third one's in an oven mitt. You're one of the two.
function bothLeft() {
  const t = wait(until(7, at('floor', (x) => x.kind === 'cut' && x.tie.third && x.n > 1 && x.tie.who[0])), 22 * SEC), { who, third } = r(t.room).tie, d = other(t, r(t.room).up)
  give(t, d, 'mitt'); t.act(d, { t: 'favor', to: third }); for (const x of who) t.act(x, { t: 'tap', v: 'leave' }); return t
}
const wait = (t, ms) => { t.ctx.now += ms; return t }
// the lobby, with some of them pretend
const fake = (n, k) => { const t = until(n, null, { lobby: 1 }); t.act(t.ids[0], { t: 'pretend', n: k }); return t }
// a practice game, stopped the first time something's true
const alone = (n, when, games = 1) => { let got; for (let seed = 1; !got && seed < 60; seed++) { try { practice(n, { seed, games, each(room, ctx, x) { if (x?.aloud) alone.said = x.aloud; const who = when(room, room.seats.find((s) => !s.pretend).id); if (who) { got = { room: structuredClone(room), ctx: { ...ctx, now: ctx.now }, ids: [room.seats[0].id], who: who === true ? room.seats.find((s) => !s.pretend).id : who, aloud: alone.said }; throw 0 } } }) } catch (e) { if (e) throw e } } return got }
const scenes = {
  'lobby, whoever started it': () => until(7, null, { lobby: 1 }),
  'lobby, everybody else': () => { const t = until(7, null, { lobby: 1 }); return { ...t, who: t.ids[3] } },
  'lobby, twelve': () => until(12, null, { lobby: 1 }),
  'lobby, two': () => until(2, null, { lobby: 1 }),
  'lobby, somebody sent you the link': () => { const t = until(5, null, { lobby: 1 }); t.room.seats[3].ask = true; return { ...t, who: t.ids[3] } },
  'lobby, one of you’s somewhere else': () => until(5, null, { lobby: 1, far: [3] }),
  'lobby, and it’s you': () => { const t = until(5, null, { lobby: 1, far: [3] }); return { ...t, who: t.ids[3] } },
  'lobby, just you': () => until(1, null, { lobby: 1 }),
  'lobby, practicing': () => fake(1, 6),
  'lobby, practicing with a lot of them': () => fake(1, 10),
  'lobby, four of you and three pretend': () => fake(4, 3),
  'lobby, more': () => ({ ...until(3, null, { lobby: 1 }), tap: ['.under .more:last-child'] }),
  'lobby, no phone': () => ({ ...until(3, null, { lobby: 1 }), tap: ['.under .more:last-child', '.menu .btn:has-text("doesn’t have a phone")'] }),
  'practice: the rules': () => { const t = fake(1, 6); t.room.seats[0].heard = false; t.go(); return t },
  'practice: first round': () => alone(7, (room) => room.stage === 'save' && r(room).n === 1 && Object.keys(r(room).saves).length > 2),
  'practice: you’ve got the Knife': () => alone(7, (room, me) => room.stage === 'knife' && r(room).knife === me),
  'practice: somebody else’s phone': () => alone(7, (room, me) => room.stage === 'save' && r(room).n === 2 && r(room).up.find((x) => x !== me)),
  'practice: somebody’s at the door': () => alone(7, (room) => room.doors.length > 0),
  'practice: somebody real’s at the door': () => { const t = alone(7, (room) => room.stage === 'save' && r(room).n === 2); G.arrive(t.room, { name: 'Bea' }, t.ctx); return t },
  'practice: what you’ve seen': () => ({ ...alone(7, (room) => room.stage === 'save' && r(room).n === 4), tap: ['.peekbar .seen'] }),
  'practice: it’s over': () => alone(7, (room) => room.stage === 'over'),
  'a practice round': () => { const t = until(6, at('read', (_, room) => room.reader), { heard: false }); t.act(t.room.reader, { t: 'read', trial: true }); return t },
  'a practice round, over': () => { const t = until(6, at('read', (_, room) => room.reader), { heard: false, seed: 4 }); t.act(t.room.reader, { t: 'read', trial: true }); for (let i = 0; i < 9 && !(t.room.stage === 'after' && r(t.room).words); i++) { if (t.room.stage === 'after') t.act(r(t.room).cut, { t: 'words', fact: 'none' }); else t.due() } return { ...t, who: t.room.seats.find((s) => s.alive).id } },
  'you’ve got the rules': () => until(7, at('read', (_, room) => room.reader), { heard: false }),
  'somebody else has the rules': () => until(7, at('read', (_, room) => not(room, [room.reader])), { heard: false }),
  'somebody else has the rules, and you’re somewhere else': () => until(7, at('read', (_, room) => room.seats[3].id), { heard: false, far: [3] }),
  'up, and one of you’s somewhere else': () => until(7, at('save', (x) => x.n === 2 && !x.up.includes('s4') && x.up[0]), { far: [3] }),
  'you’re somewhere else, might be cut': () => wait(until(7, at('knife', (x) => x.n === 2 && x.up.includes('s4') && x.knife !== 's4' && 's4'), { far: [3] }), 9 * SEC),
  'they’re caught, and they’re not here': () => wait(until(7, at('after', (x, room) => x.words?.broke?.length && x.words.who === 's4' && not(room, [x.cut, 's4'], (s) => s.alive)), { far: [3] }), 5 * SEC),
  'the last night, did you turn up': () => until(12, at('save', (x, room) => G.view(room, room.seats[2].id, { now: room.due - 5 * MIN }).tonight && not(room, x.up, (s) => s.alive)), { apart: true }),
  'up, first round': () => until(7, at('save', (x) => x.up[0])),
  'not up, first round': () => until(7, at('save', (x, room) => not(room, x.up))),
  'up, saved, second round': () => until(7, at('save', (x) => x.n === 2 && x.up.find((y) => x.saves[y]))),
  'saved, second round': () => until(7, at('save', (x, room) => x.n === 2 && not(room, x.up, (s) => s.alive && x.saves[s.id]))),
  'dead, saving': () => until(7, at('save', (x, room) => x.n === 3 && not(room, x.up, (s) => !s.alive))),
  'counting': () => ({ ...until(7, at('knife', (x, room) => x.n === 1 && not(room, x.up))), no: ['count'], ms: 1900 }),
  'counting, and it’s a tie': () => ({ ...until(7, at('floor', (x, room) => x.kind === 'cut' && x.tie.who.length === 2 && x.tie.who[1])), no: ['count'], ms: 4600 }),
  'counting, dead': () => ({ ...until(7, at('knife', (x, room) => x.n === 3 && x.kind === 'cut' && !x.tie && not(room, x.up, (s) => !s.alive))), no: ['count'], ms: 4600 }),
  'the Knife, waiting': () => wait(until(7, at('knife', (x) => x.n === 2 && !x.tie && x.knife)), 8 * SEC),
  'the Knife, go': () => wait(until(7, at('knife', (x) => x.n === 2 && !x.tie && x.knife)), 20 * SEC),
  'might be cut': () => wait(until(7, at('knife', (x) => x.n === 2 && x.up.find((y) => y !== x.knife))), 8 * SEC),
  'it’s over you': () => { const t = wait(until(7, at('knife', (x) => x.n === 2 && x.up.find((y) => y !== x.knife))), 20 * SEC); return { ...t, over: t.who } },
  'watching': () => wait(until(7, at('knife', (x, room) => x.n === 2 && not(room, x.up, (s) => s.alive))), 9 * SEC),
  'watching it move': () => { const t = wait(until(7, at('knife', (x, room) => x.n === 2 && not(room, x.up, (s) => s.alive))), 20 * SEC); return { ...t, over: G.options(t.room)[0] } },
  'watching, dead': () => wait(until(7, at('knife', (x, room) => x.n === 3 && not(room, x.up, (s) => !s.alive))), 20 * SEC),
  'just cut': () => until(7, at('after', (x) => x.n === 2 && !x.words && x.how === 'knife' && x.cut)),
  'you did it': () => until(7, at('after', (x) => x.n === 2 && !x.words && x.how === 'knife' && x.by)),
  'they did it': () => until(7, at('after', (x, room) => x.n === 2 && !x.words && x.how === 'knife' && not(room, x.up, (s) => s.alive))),
  'caught': () => wait(until(7, at('after', (x) => x.n === 2 && x.words?.broke?.length && x.words.who)), 5 * SEC),
  'caught being nice': () => wait(until(7, at('after', (x) => x.words?.fact && !x.words.broke.length && x.words.saved === x.cut && x.words.who)), 5 * SEC),
  'it says who you saved, and that’s all': () => wait(until(7, at('after', (x) => x.words?.fact && !x.words.broke.length && x.words.saved !== x.cut && x.words.who !== x.cut && x.words.who)), 5 * SEC),
  'it says who they saved, and that’s all': () => wait(until(7, at('after', (x, room) => x.words?.fact && !x.words.broke.length && x.words.saved !== x.cut && x.words.who !== x.cut && not(room, [x.cut, x.words.who], (s) => s.alive))), 5 * SEC),
  'somebody’s caught': () => wait(until(7, at('after', (x, room) => x.n === 2 && x.words?.broke?.length && not(room, [x.cut, x.words.who], (s) => s.alive))), 5 * SEC),
  'you could prove you saved them': () => until(7, at('after', (x, room) => !x.words && x.by && x.saves[x.cut] === x.by && G.lastWordsList(room, x.cut).length > 3 && x.cut)),
  'you cut somebody who saved you': () => wait(until(7, at('after', (x) => x.words?.fact && x.words.who === x.cut && x.words.about)), 5 * SEC),
  'they cut somebody who saved them': () => wait(until(7, at('after', (x, room) => x.words?.fact && x.words.who === x.cut && x.words.about && not(room, [x.cut, x.words.about], (s) => s.alive))), 5 * SEC),
  'newly dead': () => wait(until(7, at('after', (x) => x.n === 3 && x.words?.fact && x.cut)), 6 * SEC),
  'first one dead': () => wait(until(7, at('after', (x) => x.n === 1 && x.words?.fact && x.cut)), 6 * SEC),
  'on the floor, you': () => wait(until(7, at('floor', (x) => x.kind === 'cut' && x.tie.who.length === 2 && x.n > 1 && !x.tie.taps[x.tie.who[0]] && x.tie.who[0])), 8 * SEC),
  'on the floor, not you': () => until(7, at('floor', (x, room) => x.kind === 'cut' && x.tie.third && x.tie.third)),
  'on the floor, and the third one’s in a mitt': () => { const t = wait(until(7, at('floor', (x) => x.kind === 'cut' && x.tie.third && x.n > 1 && !x.tie.taps[x.tie.who[0]] && x.tie.who[0])), 8 * SEC), d = other(t, r(t.room).up); give(t, d, 'mitt'); t.act(d, { t: 'favor', to: r(t.room).tie.third }); return t },
  'on the floor, and you’re the third one, in a mitt': () => { const t = until(7, at('floor', (x) => x.kind === 'cut' && x.tie.third && x.tie.third)), d = other(t, r(t.room).up); give(t, d, 'mitt'); t.act(d, { t: 'favor', to: t.who }); return t },
  'they both left it, and the third one’s in a mitt': () => ({ ...bothLeft(), no: ['floor'], ms: 2600 }),
  'the raccoon’s got it, because they both left it': () => bothLeft(),
  'three on the floor': () => wait(until(6, at('floor', (x) => x.kind === 'cut' && x.tie.who.length === 3 && !x.tie.taps[x.tie.who[0]] && x.tie.who[0])), 25 * SEC),
  'hands up': () => ({ ...until(7, at('knife', (x, room) => x.tie?.how === 'one' && not(room, x.tie.who))), no: ['floor'], ms: 2300 }),
  'who do I cut, boss': () => until(7, at('raccoon', (x, room) => Object.keys(x.orders).length && not(room, x.up, (s) => !s.alive))),
  'be nice to the dead': () => until(7, at('raccoon', (x) => x.up[0])),
  'the wrong trash': () => ({ ...until(7, at('save', (x, room) => x.kind === 'back' && [...room.seats].filter((s) => !s.alive).sort((a, b) => b.died.at - a.died.at)[0].id)), no: ['wrong'] }),
  'wrong trash, saving': () => until(7, at('save', (x, room) => x.kind === 'back' && not(room, x.up, (s) => s.alive))),
  'back from the dead': () => wait(until(7, at('knife', (x) => x.kind === 'back' && x.knife)), 20 * SEC),
  // the last two, and the dead picking. P is somebody who's dead.
  'the last two, you': () => wait(until(7, at('save', (x) => x.kind === 'last' && x.up[0])), 9 * SEC),
  'the last two, dead': () => wait(until(7, at('save', (x, room) => x.kind === 'last' && P(room, (s) => !x.saves[s.id]))), 6 * SEC),
  'the last two, dead, and you’ve picked': () => wait(until(7, at('save', (x, room) => x.kind === 'last' && P(room, (s) => x.saves[s.id]))), 12 * SEC),
  'the last two, and there’s only you to ask': () => wait(until(3, at('save', (x, room) => x.kind === 'last' && P(room, (s) => !x.saves[s.id]))), 6 * SEC),
  'the last two, and you’ve got a second magnet to give': () => { const t = wait(until(7, at('save', (x) => x.kind === 'last' && x.up[0])), 9 * SEC); give(t, t.who, 'magnet'); return { ...t, tap: ['.tools .chip.fav'] } },
  'the last count, halfway': () => ({ ...until(7, (room) => room.stage === 'over' && room.result.how === 'saved' && room.result.saves[1] > 0 && P(room)), no: ['count'], ms: 3300 }),
  'the last count, all in': () => ({ ...until(7, (room) => room.stage === 'over' && room.result.how === 'saved' && room.result.saves[1] > 0 && room.result.who[0]), no: ['count'], ms: 10200 }),
  'the dead are split, and it’s you': () => wait(until(6, at('floor', (x) => x.kind === 'last' && x.counted && !x.tie.taps[x.up[0]] && x.up[0])), 48 * SEC),
  'the dead are split, and you’re one of them': () => wait(until(6, at('floor', (x, room) => x.kind === 'last' && x.counted && P(room))), 9 * SEC),
  'the dead picked you': () => until(7, (room) => room.stage === 'over' && room.result.how === 'saved' && room.result.who[0]),
  'the dead picked the other one': () => until(7, (room) => room.stage === 'over' && room.result.how === 'saved' && r(room).up.find((x) => x !== room.result.who[0])),
  'you win': () => until(6, (room) => room.stage === 'over' && room.result.how === 'one' && room.result.who[0]),
  'somebody else wins': () => until(6, (room) => room.stage === 'over' && room.result.how === 'one' && not(room, room.result.who)),
  'the dead win': () => until(6, (room) => room.stage === 'over' && room.result.how === 'dead' && room.result.who[0]),
  'two people': () => wait(until(2, at('floor', (x) => x.n === 3 && !x.tie.taps[x.up[0]] && x.up[0])), 20 * SEC),
  'days, reading it yourself': () => ({ ...until(12, at('save', (x, room) => not(room, x.up)), { apart: true }), rules: false }),
  'days, up': () => until(12, at('save', (x) => x.n === 4 && x.kind === 'cut' && x.up[0]), { apart: true }),
  'days, while you were gone': () => { const t = until(12, at('knife', (x, room) => x.n === 3 && not(room, x.up, (s) => s.alive)), { apart: true }); return { ...t, eyes: { game: 1, at: Date.now() - 9 * HOUR, i: t.room.feed.findIndex((e) => e.n === 2 && e.k === 'words') } } },
  'days, might be cut': () => until(12, at('knife', (x) => x.n === 4 && x.kind === 'cut' && x.up.find((y) => y !== x.knife)), { apart: true }),
  'days, after': () => wait(until(12, at('after', (x, room) => x.words?.broke?.length && not(room, [x.cut, x.words.who], (s) => s.alive)), { apart: true }), 5 * SEC),
  'twenty in one place, up': () => until(20, at('save', (x) => x.n === 2 && x.up[0])),
  'everybody, one somewhere else': () => ({ ...until(7, at('save', (x, room) => x.n === 3 && not(room, [...x.up, 's4'], (s) => s.alive)), { far: [3] }), tap: ['.tools .chip:not(.fav)'] }),
  'everybody': () => ({ ...until(7, at('save', (x, room) => x.n === 3 && not(room, x.up, (s) => s.alive))), tap: ['.tools .chip:not(.fav)'] }),
  'one person': () => ({ ...until(7, at('save', (x, room, t) => x.n === 4 && room.mail.filter((m) => m.k === 'got' && room.rounds.slice(0, 3).some((y) => y.up.includes(m.to)) && G.seatOf(room, m.to).alive).slice(-1)[0]?.to)), tap: ['.tools .chip:not(.fav)', '.people li:nth-child(3) button'] }),
  'what everybody did': () => ({ ...wait(until(7, at('knife', (x, room) => x.n === 3 && not(room, x.up, (s) => !s.alive))), 20 * SEC), tap: ['.foot .btn'] }),
  // ---- favors
  'your favor': () => ({ ...until(7, at('save', (x, room) => x.n === 2 && not(room, x.up, (s) => s.alive && s.favor && !s.favor.used))), tap: ['.tools .chip.fav'] }),
  'your favor, picked somebody': () => { const t = until(7, at('save', (x, room) => x.n === 2 && not(room, x.up, (s) => s.alive))); give(t, t.who, 'tape'); return { ...t, tap: ['.tools .chip.fav', '.favorsheet .picks .btn'] } },
  'butter, and nobody’s holding it yet': () => { const t = until(7, at('save', (x, room) => x.n === 2 && not(room, x.up, (s) => s.alive))); give(t, t.who, 'butter'); return { ...t, tap: ['.tools .chip.fav'] } },
  'glued, and you’ve saved': () => { const t = until(7, at('save', (x, room) => x.n === 2 && not(room, x.up, (s) => s.alive && x.saves[s.id]))), d = other(t); give(t, d, 'glue'); t.act(d, { t: 'favor', to: t.who }); return t },
  'somebody else is glued': () => { const t = until(7, at('save', (x, room) => x.n === 2 && not(room, x.up, (s) => s.alive && !x.saves[s.id]))), d = other(t), e = other(t, [d]); give(t, d, 'glue'); t.act(d, { t: 'favor', to: e }); try { t.act(e, { t: 'save', who: r(t.room).up.find((y) => y !== e) }) } catch {} give(t, e, 'magnet'); t.act(e, { t: 'favor', to: d }); return t },
  'taped shut': () => { const t = until(7, at('save', (x) => x.n === 2 && x.up[0])), d = other(t); give(t, d, 'tape'); t.act(d, { t: 'favor', to: t.who }); return t },
  'the Knife, and one of them’s in a mitt': () => { const t = wait(until(7, at('knife', (x) => x.n === 2 && !x.tie && x.knife)), 8 * SEC), d = other(t, r(t.room).up); give(t, d, 'mitt'); t.act(d, { t: 'favor', to: G.atRisk(t.room)[0] }); return wait(t, 30 * SEC) },
  'might be cut, and the other one’s in a mitt': () => { const t = wait(until(7, at('knife', (x) => x.n === 2 && !x.tie && x.up.find((y) => y !== x.knife))), 8 * SEC), d = other(t, r(t.room).up); give(t, d, 'mitt'); t.act(d, { t: 'favor', to: G.atRisk(t.room).find((y) => y !== t.who) }); return t },
  'in a mitt': () => { const t = wait(until(7, at('knife', (x) => x.n === 2 && !x.tie && x.up.find((y) => y !== x.knife))), 8 * SEC), d = other(t, r(t.room).up); give(t, d, 'mitt'); t.act(d, { t: 'favor', to: t.who }); return t },
  'watching, and one’s in a mitt': () => { const t = wait(until(7, at('knife', (x, room) => x.n === 2 && !x.tie && not(room, x.up, (s) => s.alive))), 9 * SEC), d = other(t, r(t.room).up); give(t, d, 'mitt'); t.act(d, { t: 'favor', to: G.atRisk(t.room)[0] }); return t },
  'in the pantry': () => { const t = wait(until(7, at('knife', (x) => x.n === 2 && !x.tie && x.up.find((y) => y !== x.knife))), 8 * SEC), d = other(t, r(t.room).up); give(t, d, 'pantry'); t.act(d, { t: 'favor', to: t.who }); return wait(t, 3 * SEC) },
  'they’re in the pantry': () => { const t = wait(until(7, at('knife', (x, room) => x.n === 2 && !x.tie && not(room, x.up, (s) => s.alive))), 8 * SEC), d = other(t, r(t.room).up); give(t, d, 'pantry'); t.act(d, { t: 'favor', to: G.atRisk(t.room)[0] }); return wait(t, 3 * SEC) },
  'buttered: it’s between you and them': () => { const t = wait(until(7, at('knife', (x) => x.n === 2 && !x.tie && x.up.find((y) => y !== x.knife))), 8 * SEC), d = other(t, r(t.room).up); give(t, d, 'butter'); t.act(d, { t: 'favor' }); return wait(t, 20 * SEC) },
  'buttered: you dropped it': () => { const t = wait(until(7, at('knife', (x) => x.n === 2 && !x.tie && x.knife)), 8 * SEC), d = other(t, r(t.room).up); give(t, d, 'butter'); t.act(d, { t: 'favor' }); return wait(t, 20 * SEC) },
  'handed the flashlight': () => { const t = until(7, at('save', (x, room) => x.n === 3 && not(room, x.up, (s) => s.alive))), d = other(t); give(t, d, 'light'); t.act(d, { t: 'favor', to: t.who }); return t },
  'the flashlight, pick a round': () => { const t = until(7, at('save', (x, room) => x.n === 3 && not(room, x.up, (s) => s.alive))), d = other(t); give(t, d, 'light'); t.act(d, { t: 'favor', to: t.who }); return { ...t, tap: ['.ask .btn'] } },
  'by flashlight': () => { const t = until(7, at('save', (x, room) => x.n === 3 && not(room, x.up, (s) => s.alive))), d = other(t); give(t, d, 'light'); t.act(d, { t: 'favor', to: t.who }); return { ...t, tap: ['.ask .btn', '.sheet .menu .btn:last-child'] } },
  'a second magnet lands': () => { const t = until(7, at('save', (x, room) => x.n === 2 && not(room, x.up, (s) => s.alive))), d = other(t), up = r(t.room).up; give(t, d, 'magnet'); t.act(d, { t: 'favor', to: t.who }); for (const id of G.living(t.room)) { try { t.act(id, { t: 'save', who: up.find((y) => y !== id) }) } catch {} } t.due(); return { ...t, no: ['count'], ms: 5200 } },
  'the end, with favors nobody did': () => until(6, (room) => room.stage === 'over' && room.result.how === 'saved' && G.awards(room).grave.length && room.result.who[0]),
  // ---- sides: eleven people in a living room
  'lobby, eleven': () => until(11, null, { lobby: 1 }),
  'sides: nine lines to tell everybody': () => until(11, at('read', (_, room) => room.reader), { heard: false }),
  'sides: the raccoon picked sides': () => ({ ...until(11, at('save', (x) => S(x) && x.n === 1)), no: ['deal'] }),
  'sides: save a side': () => until(11, at('save', (x) => S(x) && x.n === 1)),
  'sides: saved a side': () => until(11, at('save', (x, room) => S(x) && x.n === 3 && room.seats.find((s) => s.alive && x.saves[s.id])?.id)),
  'sides: dead, save a side': () => until(11, at('save', (x, room) => S(x) && x.n === 5 && room.seats.find((s) => !s.alive)?.id)),
  'sides: counting': () => ({ ...until(11, at('knife', (x, room) => S(x) && x.n === 3 && G.isSide(x.knife) && on(room, x.knife)[0])), no: ['count'], ms: 4800 }),
  'sides: your side’s got the Knife, and they’re begging': () => wait(until(11, at('knife', (x, room) => S(x) && x.n === 3 && G.isSide(x.knife) && on(room, x.knife)[0])), 12 * SEC),
  'sides: your side’s got the Knife, and you’ve tapped': () => { const t = wait(until(11, at('knife', (x, room) => S(x) && x.n === 3 && G.isSide(x.knife) && on(room, x.knife).length > 3 && on(room, x.knife)[0])), 40 * SEC); t.act(t.who, { t: 'cut', who: G.options(t.room)[0] }); return t },
  'sides: they might cut your side': () => wait(until(11, at('knife', (x, room) => S(x) && x.n === 3 && G.isSide(x.knife) && on(room, G.options(room)[0])[0])), 9 * SEC),
  'sides: your side’s in an oven mitt': () => { const t = wait(until(11, at('knife', (x, room) => S(x) && x.n === 3 && G.isSide(x.knife) && on(room, G.options(room)[0])[0])), 9 * SEC), d = on(t.room, r(t.room).knife)[0]; give(t, d, 'mitt'); t.act(d, { t: 'favor', to: G.seatOf(t.room, t.who).side }); return t },
  'sides: watching, dead': () => wait(until(11, at('knife', (x, room) => S(x) && x.n === 5 && G.isSide(x.knife) && room.seats.find((s) => !s.alive)?.id)), 9 * SEC),
  'sides: your favor’s an oven mitt, and it goes on a side': () => { const t = wait(until(11, at('knife', (x, room) => S(x) && x.n === 3 && G.isSide(x.knife) && on(room, x.knife)[0])), 9 * SEC); give(t, t.who, 'mitt'); return { ...t, tap: ['.tools .chip.fav'] } },
  'sides: they cut your side': () => ({ ...until(11, at('save', (x, room) => x.side && x.n === 2 && room.rounds[0].how === 'knife' && x.up[0])), no: ['tcut'] }),
  'sides: they cut somebody else’s side': () => ({ ...until(11, at('save', (x, room) => x.side && x.n === 2 && room.rounds[0].how === 'knife' && room.seats.find((s) => s.alive && s.side !== x.side)?.id)), no: ['tcut'] }),
  'sides: your side has to cut one of its own, and you’re up': () => until(11, at('save', (x) => x.side && x.n === 2 && x.up[0])),
  'sides: your side has to cut one of its own, and you’re not up': () => until(11, at('save', (x, room) => x.side && x.n === 2 && on(room, x.side).find((id) => !x.up.includes(id)))),
  'sides: somebody else’s side has to cut one of its own': () => until(11, at('save', (x, room) => x.side && x.n === 2 && room.seats.find((s) => s.alive && s.side !== x.side)?.id)),
  'sides: dead, and it’s somebody’s side': () => until(11, at('save', (x, room) => x.side && x.n === 4 && room.seats.find((s) => !s.alive)?.id)),
  'sides: on the floor, and it’s yours': () => wait(until(11, at('floor', (x, room) => S(x) && x.tie.who.length === 2 && on(room, x.tie.who[0]).find((id) => !x.tie.taps[id]))), 25 * SEC),
  'sides: on the floor, and you’ve tapped': () => { const t = wait(until(11, at('floor', (x, room) => S(x) && x.tie.who.length === 2 && on(room, x.tie.who[0]).length > 2 && !Object.keys(x.tie.taps).length && on(room, x.tie.who[0])[0])), 25 * SEC); t.act(t.who, { t: 'tap', v: 'leave' }); return t },
  'sides: on the floor, and you’re the third': () => wait(until(11, at('floor', (x, room) => S(x) && x.tie.third && on(room, x.tie.third)[0])), 9 * SEC),
  'sides: three sides on the floor': () => wait(until(12, at('floor', (x, room) => S(x) && x.tie.who.length === 3 && on(room, x.tie.who[0]).find((id) => !x.tie.taps[id]))), 25 * SEC),
  'sides: hands up': () => ({ ...until(11, at('knife', (x, room) => S(x) && x.tie?.how === 'one' && on(room, x.tie.third)[0])), no: ['floor'], ms: 2400 }),
  'sides: which side, boss': () => until(11, at('raccoon', (x, room) => S(x) && room.seats.find((s) => !s.alive)?.id)),
  'sides: the raccoon’s got it, and it could be your side': () => until(11, at('raccoon', (x, room) => S(x) && room.seats.find((s) => s.alive)?.id)),
  'sides: after, and it’s three sides again': () => wait(until(11, at('after', (x, room) => x.side && x.n === 2 && x.words && room.seats.find((s) => s.alive)?.id)), 5 * SEC),
  'sides: dead, pick somebody': () => wait(until(11, at('after', (x) => x.side && x.n === 2 && x.words && x.cut)), 5 * SEC),
  'sides: the raccoon made somebody switch': () => until(11, at('save', (x, room) => S(x) && room.feed.some((e) => e.k === 'moved' && e.n === x.n - 1) && room.seats.find((s) => s.alive && s.id !== room.feed.find((e) => e.k === 'moved' && e.n === x.n - 1).who)?.id)),
  'sides: eight left, no more sides': () => until(11, at('save', (x, room) => !x.side && x.kind === 'cut' && room.feed.some((e) => e.k === 'push' && e.n === x.n - 1) && not(room, x.up, (s) => s.alive))),
  'sides: everybody': () => ({ ...until(11, at('save', (x) => S(x) && x.n === 3)), tap: ['.tools .chip:not(.fav):not(.mycloth)'] }),
  'sides: somebody on another side': () => { const t = until(11, at('save', (x) => S(x) && x.n === 3)); return { ...t, tap: ['.tools .chip:not(.fav):not(.mycloth)', `.people li:nth-of-type(${G.seatOf(t.room, t.who).side === 'T0' ? 9 : 5}) button`] } },
  'sides: what everybody did': () => ({ ...wait(until(11, at('knife', (x, room) => S(x) && x.n === 5 && G.isSide(x.knife) && room.seats.find((s) => !s.alive)?.id)), 9 * SEC), tap: ['.foot .btn'] }),
  'sides: over days, save a side by nine': () => until(12, at('save', (x) => S(x) && x.n === 3), { apart: true }),
  'sides: over days, your side’s got till noon': () => until(12, at('knife', (x, room) => S(x) && x.n === 3 && G.isSide(x.knife) && on(room, x.knife)[0]), { apart: true }),
  'menu': () => ({ ...until(7, at('save', (x, room) => not(room, x.up))), tap: ['.tools .chip:last-child'] }),
  'how it works': () => ({ ...until(7, at('save', (x, room) => not(room, x.up))), tap: ['.tools .chip:last-child', '.menu .btn:has-text("How to play")'] }),
}

const folder = process.argv[2] || mkdtempSync(join(tmpdir(), 'nhf-look-')), only = process.argv[3], [w, h] = (process.env.SIZE || '390x844').split('x').map(Number), [part, of] = (process.env.PART || '1/1').split('/').map(Number)
mkdirSync(folder, { recursive: true })
const { page, bad, close } = await onePhone(w, h)
let i = 0; const report = []
for (const [title, make] of Object.entries(scenes)) {
  i++; if ((only && !new RegExp(only).test(title)) || i % of !== part % of) continue
  let t; try { t = make() } catch (e) { report.push(`${title}: ${e.message}`); continue }
  const who = t.who || t.ids[0], view = G.view(t.room, who, t.ctx), seen = { eyes: t.eyes }, before = bad.length
  if (G.solo(t.room)) view.practice = forPhone(t.room, t.cast || { shown: ['most', 'one', 'magnet', 'mine', 'late', 'pick', 'butter'], wish: { k: 'handed' } })
  // what a scene wants played is left unseen. A side getting cut belongs to the round before the one it's now inside of.
  for (const x of t.room.rounds) for (const k of all) if (!(t.no || []).includes(k) || x.n !== t.room.rounds.length - (k === 'tcut' ? 1 : 0)) seen[`${t.room.game}:${x.n}:${k}`] = 1
  if (t.rules === false) { await page.reload(); await page.waitForFunction(() => window.show) }
  await page.evaluate((s) => window.show(s), JSON.parse(JSON.stringify({ view, mail: G.mailFor(t.room, who), over: t.over, aloud: t.aloud, seen, rules: t.rules })))
  await page.waitForTimeout(t.ms || 900)
  for (const sel of t.tap || []) { await page.locator(sel).first().click({ timeout: 2000 }).catch((e) => bad.push(title + ': ' + e.message.split('\n')[0])); await page.waitForTimeout(350) }
  await page.screenshot({ path: join(folder, `${String(i).padStart(2, '0')}.png`) })
  const size = await page.evaluate(() => { const d = document.scrollingElement, foot = document.querySelector('.foot')?.getBoundingClientRect(); const small = [...document.querySelectorAll('#app *')].filter((e) => e.childNodes.length && [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim()) && parseFloat(getComputedStyle(e).fontSize) < 15 && !e.closest('.magnet')).map((e) => e.textContent.slice(0, 20)); return { tall: d.scrollHeight - innerHeight, wide: d.scrollWidth - innerWidth, small: [...new Set(small)].slice(0, 3), foot: foot ? Math.round(foot.height) : 0 } })
  report.push(`${String(i).padStart(2, '0')} ${title}${size.tall > 0 ? `  (scrolls ${size.tall})` : ''}${size.wide > 0 ? `  TOO WIDE by ${size.wide}` : ''}${size.small.length ? '  small text: ' + size.small.join(' / ') : ''}${bad.length > before ? '  ERROR ' + bad.slice(before).join(' | ').slice(0, 200) : ''}`)
}
console.log(report.join('\n')); console.log(bad.length ? bad.length + ' errors' : 'no errors'); await close()
