// Playing by hand. For every round I write down what each person's going to do, whatever might happen, and then the
// real rules say what does. The plans are in playthroughs/by-hand, and this plays one of them again and says what happened.
//   node tests/hand.mjs playthroughs/by-hand/seven.json [only the last so many lines]
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import * as G from '../game/rules.js'
import * as W from '../game/words.js'
import { clockTime, dayTime, momentIn, SEC, MIN } from '../game/clock.js'

const TZ = 'America/Chicago'
export function playByHand(game) {
const S = { now: 0, dice: 0, log: [], room: null, stops: [], fed: 0 }
// a side goes by its name in a plan, the same as a person does
const SIDEID = Object.fromEntries(Object.entries(W.SIDE).map(([id, n]) => [n, id]))
// every moment worth looking at somebody's phone, for says.mjs
const stop = (what) => S.stops.push({ what: `${S.room.trial ? 'practice' : (S.room.duel ? 'go ' : 'round ') + S.room.rounds.length} ${what}`, now: S.now, room: structuredClone(S.room) })
const rnd = () => { let a = (S.dice = (S.dice + 0x6d2b79f5) >>> 0); let t = Math.imul(a ^ (a >>> 15), a | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296 }
const ctx = () => ({ now: S.now, rnd, online: null }), ID = (n) => SIDEID[n] || S.room.seats.find((s) => s.name === n)?.id, nm = (id) => (id === 'raccoon' ? 'the raccoon' : W.SIDE[id] || S.room.seats.find((s) => s.id === id)?.name)
const say = (...x) => S.log.push(x.join(' ').trimEnd()), at = () => (S.room.days ? new Intl.DateTimeFormat('en-US', { timeZone: TZ, weekday: 'short', hour: 'numeric', minute: '2-digit' }).format(S.now) : clockTime(S.now, TZ) + (S.now % MIN ? '' : ''))
const act = (n, a) => { try { G.act(S.room, ID(n), a, ctx()); return true } catch (e) { if (e instanceof G.Nope) { S.log.push(`   ! ${n} ${JSON.stringify(a)} -> ${e.message}`); return false } throw e } }
const later = (ms) => { S.now += ms; G.tick(S.room, ctx()) }, due = () => { S.now = Math.max(S.now, G.nextAlarm(S.room)); G.tick(S.room, ctx()) }
const names = (l) => W.list(l.map(nm)), r = () => G.now3(S.room), first = (l, ok) => (Array.isArray(l) ? l : [l]).find((n) => ok.includes(ID(n)))
// who's holding which favor: the plan can say, or it's however they were dealt
function holding(whose) {
  for (const [n, k] of Object.entries(whose || {})) S.room.seats.find((x) => x.name === n).favor = { k, used: null, lost: false }
  if (S.room.seats[0].favor) say(`   favors: ${S.room.seats.map((s) => `${s.name} has ${W.favor.name[s.favor.k].toLowerCase()}`).join(', ')}`)
}
function next() {
  const x = r(); if (S.room.stage === 'over') return say(`${at()}  THE END: ${W.winLine(S.room.result, !!S.room.duel, nm)}`, S.room.duel ? JSON.stringify(Object.fromEntries(Object.entries(S.room.duel.score).map(([k, v]) => [nm(k), v]))) : '')
  if (S.room.stage === 'rest') return say(`${at()}  everybody waits for the last night, ${dayTime(S.room.finale, S.now, TZ)}`)
  const lost = x.lost?.length ? ` (gone: ${names(x.lost)})` : ''
  // the raccoon made somebody switch sides, or there aren't any sides any more
  for (const e of S.room.feed.slice(S.fed)) if (e.k === 'moved') say(`${at()}  THE RACCOON MOVES ${nm(e.who)} from ${nm(e.from)} to ${nm(e.to)}: a side needs three`); else if (e.k === 'push') say(`${at()}  EIGHT LEFT: no more sides`)
  S.fed = S.room.feed.length
  if (x.kind === 'sides') return say(`${at()}  round ${x.n}, ${G.living(S.room).length} alive${lost}. THREE SIDES ARE UP. ${x.up.map((s) => `${nm(s)}: ${G.sitting(S.room, s).map(nm).join(', ')}`).join('. ')}. Counts by ${S.room.days ? dayTime(S.room.due, S.now, TZ) : clockTime(S.room.due, TZ)}`)
  if (x.kind === 'last' && S.room.stage === 'save') return say(`${at()}  THE LAST TWO: ${names(x.up)}${lost}. The dead pick: ${names(G.dead(S.room).filter((id) => !G.seatOf(S.room, id).left))}. Counts by ${clockTime(S.room.due, TZ)}`)
  if (x.kind === 'duel' || x.kind === 'last') return say(`${at()}  ${x.kind === 'last' ? 'THE LAST TWO' : `go ${x.n}`}: ${names(x.up)}, the Knife's on the floor${lost}`)
  say(`${at()}  round ${x.n}, ${G.living(S.room).length} alive${lost}. ${x.side ? `${nm(x.side).toUpperCase()} HAS TO CUT ONE OF ITS OWN. ` : ''}${x.kind === 'back' ? 'WRONG TRASH: ' : 'Up: '}${names(x.up)}${x.pick ? ` (the dead picked ${nm(x.pick)})` : ''}. Counts by ${S.room.days ? dayTime(S.room.due, S.now, TZ) : clockTime(S.room.due, TZ)}${x.kind === 'cut' ? `. Still in the trash: ${S.room.trash.map(nm).join(', ') || 'nobody'}` : ''}`)
}
{
  const [d, t] = game.when.split('T'), [y, m, dd] = d.split('-').map(Number), [h, mi] = t.split(':').map(Number)
  S.now = momentIn(TZ, y, m, dd, h, mi); S.dice = game.seed; S.room = G.create({ code: 'SOUPTAXI', now: S.now, tz: TZ })
  // a game from before there were sides plays the way it was played: everybody in one lot, whatever the head count
  if (game.flat) S.room.flat = true
  // and one from before the dead got to pick who wins ends with the last two and the Knife on the floor
  if (game.oldEnd) S.room.oldEnd = true
  for (const n of game.people) G.arrive(S.room, { name: n, tz: TZ }, ctx())
  const host = game.people[0]; if (game.apart) act(host, { t: 'where', apart: true })
  if (game.finale) { const [e, f] = game.finale.split('T'), [y, m, dd] = e.split('-').map(Number); act(host, { t: 'finale', at: momentIn(TZ, y, m, dd, Number(f.split(':')[0])) }) }
  if (game.stake) act(host, { t: 'stake', text: game.stake })
  act(host, { t: 'go' }); say(`${at()}  ${host} starts it. ${S.room.seats.length} people.`)
  // who's on which side: the plan can say, or it's however the raccoon picked
  if (game.sides) G.seatAt(S.room, Object.fromEntries(Object.entries(game.sides).flatMap(([s, l]) => l.map((n) => [ID(n), SIDEID[s]]))))
  holding(game.practice ? game.practice.holding : game.favors)
  if (S.room.stage === 'read') { stop('read'); for (const n of game.passes || []) act(n, { t: 'pass' }); const reader = nm(S.room.reader); later(50 * SEC); act(reader, { t: 'read', trial: !!game.practice }); say(`${at()}  ${reader} has read it out loud.${game.practice ? ' They want a practice round first.' : ''}`) }
  next()
}
// A plan can have a practice round in it. It goes first, and then everybody's back and holding something else.
for (const p of [...(game.practice ? [game.practice] : []), ...game.rounds]) {
  if (S.room.stage === 'over') break
  if (game.practice && p === game.rounds[0]) { say(`${at()}  that was the practice round. Everybody’s back.`); holding(game.favors); S.fed = S.room.feed.length }
  const x0 = r()
  const sleep = new Set(p.asleep || []), awake = (n) => !sleep.has(n)
  // favors, each at the moment its person would do it: when the names come out, in the middle of the talking, once everybody's saved, with the Knife out, on the floor, or after
  const favors = (when) => { for (const f of (p.favors || []).filter((x) => x.at === when && !x.done)) { f.done = 1; const k = S.room.seats.find((s) => s.name === f.by)?.favor?.k; later(2 * SEC); if (!act(f.by, { t: 'favor', to: f.to ? ID(f.to) : undefined })) continue; say(`${at()}  FAVOR: ${W.favor.did(k, f.by, f.to || nm(r().tie?.dropped) || '?', k === 'pantry' && r().aside ? nm(r().aside.with) : null)}`); stop('favor ' + f.by); if (k === 'light') { later(4 * SEC); const n = p.shine?.[f.to] || S.room.rounds.filter((x) => x.counted).pop().n; act(f.to, { t: 'shine', n }); say(`   ${f.to} looks at round ${n}`); stop('shine ' + f.to) } } }
  // who's actually in the room tonight
  if (p.here) for (const x of S.room.seats) act(x.name, { t: 'far', v: !p.here.includes(x.name) })
  for (const n of p.bye || []) { act(n, { t: 'bye' }); say(`${at()}  ${n} has to go`) }
  for (const n of p.late || []) { const d = G.arrive(S.room, { name: n, tz: TZ }, ctx()); act(S.room.seats[0].name, { t: 'door', id: d.door, ok: true }); say(`${at()}  ${n} comes late, ${G.seatOf(S.room, d.door).alive ? 'and is in' : 'so is dead'}`) }
  if (S.room.stage === 'save') {
    const x = r(), up = x.up, ends = (p.talk || 75) * SEC; later(3 * SEC); stop('names'); favors('names')
    for (const [n, l] of Object.entries(p.got || {})) for (const to of l) { later(500); act(n, { t: 'got', to: ID(to), text: '', made: 1 }) }
    // "I won't cut you" can go in writing. Who they'd cut, they say out loud, so there's nothing to tap.
    for (const [n, d] of Object.entries(p.deal || {})) for (const [to, cut] of Object.entries(d)) { if (cut) continue; later(500); act(n, { t: 'deal', to: ID(to), text: W.deal.spare }) }
    if (!x.times) later(ends)
    stop('talk'); favors('talk')
    // not yourself, not your own side, and nothing at all if it's another side sorting itself out
    // the last count gets read out in the order they picked, so at the end the plan's order matters
    const order = x.kind === 'last' ? [...Object.keys(p.save || {}).map((n) => S.room.seats.find((s) => s.name === n)), ...S.room.seats.filter((s) => !(s.name in (p.save || {})))] : S.room.seats
    for (const s of order) { if (!awake(s.name) || s.left || (x.side && s.alive && s.side !== x.side) || (x.kind === 'last' && s.alive)) continue; const n = s.name, ok = up.filter((y) => y !== s.id && !(s.alive && y === s.side)), want = first(p.save?.[n] ?? game.like?.[n] ?? [], ok) || nm(ok[Math.floor(rnd() * ok.length)]); act(n, { t: 'save', who: ID(want) }) }
    const say1 = Object.entries(x.told).filter(([, l]) => l.length).map(([a, l]) => `${nm(a)} to ${names(l)}`).join('; '), say2 = Object.entries(x.deals).map(([a, d]) => `${nm(a)} to ${names(Object.keys(d))}`).join('; ')
    if (say1) say(`   “I got you”: ${say1}`); if (say2) say(`   “I won’t cut you”: ${say2}`)
    favors('saved'); stop('saved'); while (S.room.stage === 'save') due()
    stop('count')
    const by = {}; for (const [a, b] of Object.entries(x.saves)) (by[b] ||= []).push(nm(a))
    say(`${at()}  the count: ${up.map((u) => `${nm(u)} ${x.tally[u]}${by[u] ? ` (${by[u].join(', ')})` : ''}`).join('; ')}${x.twice ? `. Counted twice: ${names(Object.keys(x.twice))}` : ''}`)
    if (x.kind === 'back') say(`   ${nm(x.knife)} is back from the dead`)
  }
  // The floor and the Knife can each come round more than once now, if somebody butters somebody's fingers.
  for (let go = 0; go < 6 && ['floor', 'knife'].includes(S.room.stage); go++) {
    if (S.room.stage === 'floor') {
      const x = r(), t = x.tie; if (x.kind === 'cut' || x.kind === 'sides' || x.counted) say(`   the Knife's on the floor: ${names(t.who)}${t.third ? `. If they both leave it, ${G.options(S.room).includes(t.third) ? `${nm(t.third)}'s cut` : `the raccoon gets it, because ${nm(t.third)}'s in a mitt`}` : ''}`)
      S.now = Math.max(S.now, S.room.opens) + (p.floorTalk || 20) * SEC; G.tick(S.room, ctx()); favors('floor'); stop(t.i > 1 ? 'floor again' : 'floor')
      const taps = (t.i > 1 && p.tap2) || p.tap
      // with sides on the floor, everybody on them taps: the plan can say it for one person, or for a whole side
      for (const id of G.folks(S.room, t.who)) { const v = taps?.[nm(id)] ?? taps?.[nm(G.seatOf(S.room, id).side)]; if (v && !t.how && awake(nm(id))) act(nm(id), { t: 'tap', v }) }
      while (S.room.stage === 'floor' && r() === x) due()
      stop(t.i > 1 ? 'hands again' : 'hands')
      say(`${at()}  ${t.who.map((id) => `${nm(id)} ${t.grab.includes(id) ? 'GRABBED it' : 'left it'}${t.grabs ? ` (${t.grabs[id]} of ${t.of[id]} grabbed)` : ''}`).join(', ')}`)
    } else {
      const x = r(), h = nm(x.knife), plan = p.knife?.[h]; say(`${at()}  ${h} has the Knife over ${G.atRisk(S.room).length > 3 ? 'everybody' : names(G.atRisk(S.room))}`)
      later(8 * SEC); stop('knife out'); favors('knife'); if (S.room.stage !== 'knife') continue
      const ok = G.options(S.room); if (ok.length < G.atRisk(S.room).length) say(`   in an oven mitt: ${names(G.atRisk(S.room).filter((y) => !ok.includes(y)))}`)
      // A side's got it: everybody on it taps, and most taps does it. The plan says a side for all of them, or who taps what.
      if (G.isSide(x.knife)) {
        S.now = Math.max(S.now, S.room.opens || 0) + (p.holdTalk || 12) * SEC; G.tick(S.room, ctx()); stop('knife')
        // whoever the plan names first taps first, because once most of a side agrees it's done
        const each = plan && typeof plan === 'object' && !Array.isArray(plan), on = G.sitting(S.room, x.knife)
        for (const id of each ? [...Object.keys(plan).map(ID).filter((y) => on.includes(y)), ...on.filter((y) => !(nm(y) in plan))] : on) { if (r() !== x || S.room.stage !== 'knife') break; const n = nm(id), mine = each ? plan[n] : plan; if (!awake(n) || !mine) continue; if (mine === 'hand') act(n, { t: 'hand' }); else act(n, { t: 'cut', who: ID(first(mine, ok)) }) }
        while (r() === x && S.room.stage === 'knife') due()
        say(`${at()}  ${h} tapped: ${Object.entries(x.chopped || {}).map(([k, v]) => `${k === 'raccoon' ? 'the raccoon' : nm(k)} ${v}`).join(', ') || 'nothing'} (${Object.entries(x.chops).map(([a, b]) => `${nm(a)}: ${b === 'raccoon' ? 'raccoon' : nm(b)}`).join(', ')})${x.unused ? '. They couldn’t decide' : x.handed ? '. They gave it to the raccoon' : ''}`)
        continue
      }
      if (awake(h) || plan) { S.now = Math.max(S.now, S.room.opens || 0) + (p.holdTalk || 12) * SEC; stop('knife'); if (plan === 'hand') { act(h, { t: 'hand' }); say(`${at()}  ${h} gives it to the raccoon`) } else act(h, { t: 'cut', who: ID(first(plan || [], ok) || nm(ok[Math.floor(rnd() * ok.length)])) }) } else { while (S.room.stage === 'knife') due(); say(`${at()}  ${h} never used it`) }
    }
  }
  if (S.room.stage === 'raccoon') {
    favors('raccoon'); const ok = G.options(S.room); say(`${at()}  the raccoon asks the dead: ${names(ok)}`); later(12 * SEC); stop('raccoon')
    for (const id of G.dead(S.room)) if (awake(nm(id)) && S.room.stage === 'raccoon' && r() === x0) { const w = first(p.order?.[nm(id)] || p.order?.all || [], ok); if (w) act(nm(id), { t: 'order', who: ID(w) }) }
    while (S.room.stage === 'raccoon' && r() === x0) due(); const o = {}; for (const [a, b] of Object.entries(x0.orders)) (o[nm(b)] ||= []).push(nm(a)); say(`   the dead say ${Object.entries(o).map(([a, l]) => `${a} (${l.join(', ')})`).join('; ') || 'nothing'}`)
  }
  // three sides were up, and one of them's been cut: the Knife goes inside, and that's the next thing in the plan
  if (x0.kind === 'sides' && x0.cut) { say(`${at()}  ${nm(x0.cut).toUpperCase()} IS CUT${x0.how === 'knife' ? ` by ${nm(x0.by)}` : x0.how === 'raccoon' ? ` by the raccoon${x0.chance ? ', by luck' : ''}` : ', because the other two both left it'}`); later(4 * SEC); stop('side cut') }
  else if (S.room.stage === 'after' && !S.room.duel) {
    const x = r(), d = nm(x.cut); say(`${at()}  ${d} IS CUT${x.how === 'knife' ? ` by ${nm(x.by)}` : x.how === 'raccoon' ? ` by the raccoon${x.chance ? ', by luck' : ''}` : ''}`)
    const things = G.lastWordsList(S.room, x.cut), about = p.words?.[d]
    say(`   what ${d} could show: ${things.slice(0, 6).map((f) => `[${f.id.split(':')[0]}] ${W.fact(f, (i) => nm(i))}`).join(' | ') || 'nothing'}`)
    later(15 * SEC); stop('cut'); const f = about === 'none' ? null : things.find((y) => !about || (nm(y.who) === (about.who || about) && (!about.n || about.n === y.n))) || things[0]
    act(d, { t: 'words', fact: f ? f.id : 'none' }); say(`${at()}  last words: ${f ? W.fact(f, (i) => nm(i)) : 'none'}`)
    for (const n of p.more ? [p.more].flat() : []) act(n, { t: 'more' })
    later(6 * SEC); stop('words'); favors('after')
    if (S.room.stage === 'after' && G.picking(S.room)) { for (const id of G.dead(S.room)) if (awake(nm(id))) { const w = first(p.pick?.[nm(id)] || p.pick?.all || [], G.canPick(S.room)); if (w) act(nm(id), { t: 'pick', who: ID(w) }) } const o = {}; for (const [a, b] of Object.entries(x.picks)) (o[nm(b)] ||= []).push(nm(a)); say(`   the dead pick: ${Object.entries(o).map(([a, l]) => `${a} (${l.join(', ')})`).join('; ') || 'nobody'}`) }
    const n = S.room.rounds.length; while (S.room.stage === 'after' && S.room.rounds.length === n) due()
  } else if (S.room.stage === 'after') { say(`   ${JSON.stringify(Object.fromEntries(Object.entries(S.room.duel.score).map(([k, v]) => [nm(k), v])))}`); later(20 * SEC); for (const s of S.room.seats) act(s.name, { t: 'next' }) }
  next(); if (S.room.stage === 'over') stop('end')
  if (S.room.stage === 'over' && !S.room.duel) { const a = G.awards(S.room), t = {}; if (a.grave.length) say('   ' + W.favor.grave(a.grave.map((x) => W.favor.has(nm(x.id), W.favor.short[x.k].toLowerCase())))); for (const s of S.room.seats) { let said = 0, meant = 0; for (const y of S.room.rounds) if (y.counted) for (const q of y.told[s.id] || []) { said++; if (y.saves[s.id] === (y.sat ? y.sat[q] : q)) meant++ } if (said) t[s.name] = `${meant}/${said}` } say('   kept/said:', JSON.stringify(t), a.loyal.map((x) => W.end.loyal(x.who.map(nm), nm(x.to), x.cut)).join(' ')) }
}
return S
}
if (process.argv[1] === fileURLToPath(import.meta.url)) console.log(playByHand(JSON.parse(readFileSync(process.argv[2], 'utf8'))).log.slice(-(Number(process.argv[3]) || 1e6)).join('\n'))
