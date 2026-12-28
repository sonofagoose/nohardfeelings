// Practice is one real person, with everybody else pretend. It's the same game with the same rules, so there's nothing about the rules in here.
// What practice adds is a list of everything that can happen, so you can see what you've seen, and pretend people who go along with
// whatever hasn't come up yet. Left to luck you could play ten games and never see half of it.
// cast is what gets kept from one game to the next (cast.js): what you've seen, and what you've asked to see.
import { now3, living, seatOf, sitting, isSide, options, atRisk, mayVote, receiptList, real, FAVORS, SPLIT, MOST } from './rules.js'
import { SEC } from './clock.js'

// Everything that can happen with this many people. The words for each are in words.js.
const ROUND = ['most', 'one', 'leave', 'grabs', 'handed'] // the ways an ordinary round can go
export const could = (n) => (n === 2 ? ['share', 'take', 'clash'] : [
  ...(n >= SPLIT ? ['sideknife', 'sidecut', 'sidetie', ...(n > SPLIT ? ['moved'] : []), 'push'] : []),
  ...ROUND, 'mine', 'cutyou', ...(n >= 5 ? ['flip'] : []), 'leak', ...(n > 4 ? ['pick'] : []), ...(n > 4 ? ['back'] : []), ...(n < MOST ? ['late'] : []), 'vote', 'votetie', ...FAVORS])
const list = (room) => could(room.seats.filter((s) => !s.late).length)

// What's happened so far in this game, and how many times. All of it's stuff that everybody at the table saw.
export function happened(room) {
  const n = {}, you = real(room)[0]?.id, did = (k, yes = true) => { if (yes && k) n[k] = (n[k] || 0) + 1 }
  for (const e of room.feed) {
    if (e.k === 'favor') did(e.f)
    if (['back', 'late', 'moved', 'push', 'flip', 'leak'].includes(e.k)) did(e.k)
    if (e.k === 'knife') did(isSide(e.who) ? 'sideknife' : e.who === you && 'mine')
    if (e.k === 'handed') did('handed', !isSide(e.who))
    if (e.k === 'cut') did('cutyou', e.who === you)
  }
  for (const r of room.rounds) {
    const how = r.tie?.how
    if (r.kind === 'duel') did({ both: 'share', one: 'take', raccoon: 'clash' }[how])
    if (r.kind === 'sides') did('sidetie', !!how)
    if (r.kind === 'last' && r.counted) { did('vote'); did('votetie', !!r.tie) }
    if (r.kind !== 'cut') continue
    did({ both: 'leave', one: 'one', raccoon: 'grabs' }[how]); did('most', !how && r.how === 'knife'); did('pick', !!r.pick); did('sidecut', !!r.side && !!r.cut)
  }
  return n
}
// Ticks off what's happened. If you asked for something and it's just come up, that's done with too.
export function tickOff(room, cast) {
  const n = happened(room), w = cast.wish
  for (const k in n) if (!cast.shown.includes(k)) cast.shown.push(k)
  if (w && (n[w.k] || 0) > (w.game === room.game ? w.had : 0)) cast.wish = null
}
export const askFor = (room, cast, k) => { if (!list(room).includes(k)) return false; cast.wish = cast.wish?.k === k ? null : { k, game: room.game, had: happened(room)[k] || 0 }; return true }
export const forPhone = (room, cast) => ({ list: list(room), shown: cast.shown, wish: cast.wish?.k || null })
const unseenIn = (cast) => (k) => cast.wish?.k === k || !cast.shown.includes(k)

// With fewer than seven of you some of the favors aren't in the game, so the pretend people get the ones you haven't seen.
export function deal(room, cast) {
  const unseen = unseenIn(cast), left = FAVORS.filter((k) => unseen(k) && !room.seats.some((s) => s.favor?.k === k))
  for (const s of room.seats) if (left.length && s.pretend && s.favor && !unseen(s.favor.k)) s.favor.k = left.shift()
}

// Somebody pretend turns up late, once a game, so there's somebody to let in. They count as dead, so with six or more of you
// they wait until the raccoon's opened the wrong trash can, or he'd open it before you've had a chance to be in it.
// With five of you there aren't enough dead people for that unless somebody does turn up.
export function someoneLate(room, cast, ctx) {
  if (room.stage !== 'save' || now3(room).n < 2 || ctx.now < cast.since + 6 * SEC || room.doors.length || room.seats.length >= MOST) return false
  if (cast.wish?.k === 'late') return true
  const todo = list(room).filter(unseenIn(cast)), five = room.seats.length < 6
  return cast.knocked !== room.game && (todo.includes('late') || (five && todo.includes('back'))) && (five || !!room.back)
}

// Where everybody pretend would have to put their magnet for the count to come out right, or null if there's no way.
// They keep the one they've got, or the one they'd have picked anyway, unless that spoils it. some: a few of them can leave it blank.
function arrange(room, cast, ctx, right, some) {
  const r = now3(room), t = Object.fromEntries(r.up.map((x) => [x, 0])), who = [], no = new Set()
  for (const s of room.seats) {
    if (s.left || !mayVote(r, s)) continue
    const had = r.saves[s.id], n = 1 + (s.extra || 0)
    if (!s.pretend || (had && r.glued[s.id])) { if (had) t[had] += n; continue }
    const like = had || cast.minds[s.id]?.round?.plan?.who, ok = r.up.filter((x) => x !== s.id && !(s.alive && x === s.side)).map((x) => [x === like ? -1 : ctx.rnd(), x]).sort((a, b) => a[0] - b[0]).map((x) => x[1])
    who.push({ id: s.id, n, ok, had })
  }
  who.sort((a, b) => !a.had - !b.had) // whoever hasn't picked yet is the one who bends
  const go = (i) => {
    if (i === who.length) return right(t) ? {} : null
    const k = i + ' ' + r.up.map((x) => t[x]); if (no.has(k)) return null
    const { id, n, ok, had } = who[i]
    for (const x of ok) { t[x] += n; const got = go(i + 1); t[x] -= n; if (got) return { ...got, [id]: x } }
    if (some && !had) { const got = go(i + 1); if (got) return { ...got, [id]: null } }
    no.add(k); return null
  }
  return go(0)
}

// What practice would like each pretend person to do right now, if it'd like anything: { save, tap, cut, hand, order, pick, favor, leak }.
// hurry means you've tapped "Skip ahead", so nobody waits for you.
export function cues(room, cast, ctx, hurry) {
  const out = {}, r = now3(room), st = room.stage, you = real(room)[0], me = you.id, wish = cast.wish?.k, unseen = unseenIn(cast)
  const them = room.seats.filter((s) => s.pretend && !s.left), cue = (id, x) => { if (them.some((s) => s.id === id)) Object.assign((out[id] ||= {}), x) }
  const next = (l) => (l.includes(wish) ? wish : l.find(unseen)), goal = next(ROUND), alive = living(room).length, n = room.seats.length
  // You have to be cut once, to see what it's like being in the Afterparty. Not before you've had a couple of rounds, and early enough that somebody can bring you back.
  const time = you.alive && (wish === 'cutyou' || (unseen('cutyou') && (n < 5 ? !unseen('mine') : n - alive >= 2 && alive <= 6)))
  const spent = (id) => { const f = seatOf(room, id)?.favor; return !f || f.used || f.lost || !unseen(f.k) }
  // Who it'd better be: you, if it's time, and never you before that. And not somebody whose favor you haven't seen yet.
  const handy = (can) => { if (time && can.includes(me)) return [me]; const ok = can.filter((x) => x !== me || !unseen('cutyou')), done = ok.filter(spent); return done.length ? done : ok.length ? ok : undefined }
  const isUp = r.up.includes(me), rest = r.up.filter((x) => x !== me)

  if (st === 'save') {
    const leads = (l) => (t) => l.some((x) => r.up.every((y) => y === x || t[y] < t[x])), clear = leads(r.up)
    const without = (z) => (t) => { const [x, y] = r.up.filter((x) => x !== z); return t[x] === t[y] && !(t[z] >= t[x]) } // a tie, and z's the one who isn't in it
    let ways = []
    if (r.kind === 'last') { const k = next(['votetie', 'vote']); if (k) ways = [k === 'vote' ? clear : without(null)] }
    else if (r.kind === 'back') ways = isUp ? [leads([me])] : []
    else if (r.kind === 'sides') {
      const k = next(['sideknife', 'sidetie']), mine = you.alive ? you.side : null, small = r.up.slice().sort((x, y) => sitting(room, x).length - sitting(room, y).length)[0]
      if (k === 'sidetie') ways = r.up.filter((x) => x !== mine).map(without)
      else if (k) ways = [...(mine ? [leads([mine])] : []), clear]
      else if (unseen('moved')) ways = [leads(r.up.filter((x) => x !== small))]
    }
    else if (['one', 'leave', 'grabs'].includes(goal)) {
      // Who's left out of the tie. If they're both going to leave it, that's whoever gets cut.
      const out3 = !isUp ? [...r.up.filter(spent), ...r.up] : goal === 'grabs' || time ? [me, ...rest] : goal === 'leave' || unseen('mine') ? rest : [...rest, me]
      ways = out3.map(without)
    }
    else if (isUp && time) ways = [leads(rest)]
    else if (isUp && goal !== 'handed' && unseen('mine')) ways = [leads([me])]
    else if (goal) ways = [leads(rest)]
    for (const right of ways) { const a = arrange(room, cast, ctx, right, r.kind === 'last'); if (a) { for (const id in a) cue(id, { save: a[id] }); break } }
  }

  if (st === 'floor' && r.kind !== 'last' && !isSide(r.tie.who[0]) && r.tie.who.length === 2) {
    const two = r.tie.who, name = r.kind === 'duel' ? { both: 'share', one: 'take', raccoon: 'clash' } : { one: 'one', both: 'leave', raccoon: 'grabs' }, ways = Object.values(name)
    const early = r.tie.third === me && !time && unseen('cutyou') // if they both leave it now, you're cut, and it's too soon for that
    const how = next(ways.filter((k) => !(early && k === 'leave'))) || (early ? 'one' : null)
    if (two.includes(me)) {
      // It's you and them. They wait to see what you do, and then make it whichever way you haven't seen.
      const it = two.find((x) => x !== me), yours = r.tie.taps[me] || (hurry || room.due - ctx.now < 5 * SEC ? 'leave' : null)
      const leave = yours === 'grab' ? name.one : name.both, grab = yours === 'grab' ? name.raccoon : name.one
      if (!yours) cue(it, { tap: 'wait' }); else { const k = next(ways.filter((x) => x === leave || x === grab)); if (k) cue(it, { tap: k === grab ? 'grab' : 'leave' }) }
    }
    else if (how) two.forEach((x, i) => cue(x, { tap: how === name.raccoon || (how === name.one && !i) ? 'grab' : 'leave' }))
  }

  if (st === 'knife' && isSide(r.knife)) {
    if (unseen('moved') && !unseen('sideknife')) { const small = options(room).sort((x, y) => sitting(room, x).length - sitting(room, y).length)[0]; for (const id of sitting(room, r.knife)) cue(id, { cut: [small] }) }
  }
  else if (st === 'knife') cue(r.knife, goal === 'handed' && r.kind === 'cut' ? { hand: true } : { cut: handy(options(room)) })
  if (st === 'raccoon') for (const s of them) cue(s.id, { order: handy(options(room)) })
  if (st === 'after') for (const s of them) cue(s.id, { pick: time || unseen('mine') ? [me] : unseen('cutyou') ? living(room).filter((x) => x !== me) : undefined })

  // If the player hasn't seen an Afterparty Receipt drop yet, have a dead bot drop one mid-round.
  if ((wish === 'leak' || unseen('leak')) && ['save', 'knife', 'floor', 'raccoon', 'after'].includes(st) && ctx.now > cast.since + 3 * SEC) {
    const ghost = them.find((x) => !x.alive && !x.receiptUsed && !x.tape)
    const picks = ghost && receiptList(room, ghost.id)
    if (picks && picks.length) cue(ghost.id, { leak: picks[0].id })
  }

  // Favors, one before the count and one after it, with a breather in between. Whoever's got one you haven't seen saves it for the right moment, and it's for you if it can be.
  for (const s of them) if (s.favor && unseen(s.favor.k)) cue(s.id, { favor: null })
  const last = r.favors[r.favors.length - 1]
  if (ctx.now > cast.since + 4 * SEC && (FAVORS.includes(wish) || r.favors.length < (st === 'save' ? 1 : 2)) && !(last && ctx.now < last.at + 9 * SEC)) {
    const order = ['magnet', 'butter', 'pantry', 'light', 'glue', 'mitt', 'tape'].filter(unseen).sort((a, b) => (b === wish) - (a === wish))
    for (const k of order) {
      const s = them.find((x) => x.alive && x.favor?.k === k && !x.favor.used && !x.favor.lost), to = s && aim(k, s)
      if (to) { cue(s.id, { favor: { to } }); break }
    }
  }
  return out

  // Who a favor would go to, if now's a good time for it.
  function aim(k, s) {
    const fits = (l, ok) => [me, ...l].find((x) => x !== s.id && l.includes(x) && ok(seatOf(room, x), x)), all = room.seats.filter((x) => !x.left).map((x) => x.id), end = r.kind === 'last'
    const holder = st === 'knife' && !isSide(r.knife) && r.knife !== s.id ? r.knife : null
    if (st === 'save') {
      if (k === 'magnet') return fits(all, (x) => (r.flipped || end ? !x.alive : mayVote(r, x)))
      if (k === 'glue') return fits(all, (x) => mayVote(r, x) && !(end && x.alive) && !r.glued[x.id])
    }
    if (k === 'tape' && ['save', 'after'].includes(st)) return fits(all, (x) => x.alive && !x.tape)
    if (k === 'mitt' && ['save', 'knife'].includes(st) && r.kind === 'cut') return fits(time && isUp ? rest : r.up, (x, id) => id !== r.knife && !r.mitts.includes(id))
    if (k === 'light' && !end && ['save', 'after'].includes(st) && room.rounds.some((x) => x.counted)) return fits(living(room), (x) => !x.light)
    if (k === 'pantry' && holder) return holder === me ? atRisk(room).find((x) => x !== s.id) : fits(all, (x, id) => id !== holder)
    // The butter puts the Knife back on the floor (or gives it to the raccoon on Wrong Trash Can).
    if (k === 'butter' && holder && ['cut', 'back'].includes(r.kind) && (k === wish || !(['most', 'handed'].includes(goal) || (holder === me && !room.rounds.some((x) => x.by === me))))) return holder
  }
}
